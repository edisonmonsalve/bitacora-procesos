#!/usr/bin/env python3
"""
Genera el dataset limpio de la bitácora para la aplicación offline.

Uso:
    python scripts/build_data.py
    python scripts/build_data.py --source "ruta/Bitacora Procesos.xlsx"

Salidas:
    app/data/registros.js
    app/data/meta.js
    app/data/meta.json

La cédula se usa solo para canonizar personas; NO se escribe en la salida.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import date, datetime, time
from pathlib import Path
from typing import Any

import pandas as pd

# ---------------------------------------------------------------------------
# Rutas y constantes
# ---------------------------------------------------------------------------
ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = ROOT.parent / "Bitacora Procesos.xlsx"
DEFAULT_OUTPUT = ROOT / "app" / "data"
AREA_MAP_PATH = ROOT / "scripts" / "area-map.json"
AREA_MAP_EXAMPLE = ROOT / "scripts" / "area-map.example.json"
SHEET_NAME = "bitacora procesos"

EXPECTED_COLUMNS = [
    "Cedula",
    "Nombre Completo",
    "Tipo registro",
    "Proyecto/Area",
    "Tipo Actividad",
    "Accion de la Actividad",
    "subproceso",
    "Detalle",
    "Duracion(min)",
    "Tiempo Inicio",
    "Tiempo final",
    "ID Entrada",
    "Fecha entrada",
    "Fecha de actualización",
]

TIPO_MAP = {
    "GESTION TRABAJO ADMINISTRATIVO": "Gestión / Trabajo administrativo",
    "GESTION TRABAJO OPERATIVO": "Gestión / Trabajo operativo",
    "REUNION DE TRABAJO": "Reunión de trabajo",
    "ATENCION AL CLIENTE USUARIO": "Atención al cliente / usuario",
    "GESTION INFORMES ANALISIS": "Gestión de informes / análisis",
    "EXTRACCION DE DATOS": "Extracción de datos",
    "CAPACITACION FORMACION": "Capacitación / formación",
    "DESPLAZAMIENTO TRASLADO": "Desplazamiento / traslado",
    "TRABAJO EN CAMPO": "Trabajo en campo",
}

ACCION_MAP = {
    "LLAMAR": "Llamar",
    "TRASCRIBIR": "Transcribir",
}

MAX_DETAIL_LENGTH = 4000
MESES_PROMEDIO = 30.4375


# ---------------------------------------------------------------------------
# Utilidades de limpieza
# ---------------------------------------------------------------------------
def is_missing(value: Any) -> bool:
    """True si el valor es nulo/NaN/NaT."""
    if value is None:
        return True
    try:
        result = pd.isna(value)
    except (TypeError, ValueError):
        return False
    return bool(result) if isinstance(result, bool) else False


def clean_text(value: Any, max_length: int = MAX_DETAIL_LENGTH) -> str:
    """Normaliza espacios, saltos de línea y caracteres de control."""
    if is_missing(value):
        return ""
    text = str(value)
    text = re.sub(r"_x000d_", " ", text, flags=re.IGNORECASE)
    text = re.sub(r"[\r\n\t]+", " ", text)
    text = re.sub(r"[\x00-\x1f]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    if max_length and len(text) > max_length:
        text = text[:max_length] + "…"
    return text


def normalize_key(value: Any) -> str:
    """Mayúsculas, sin tildes, sin puntuación, espacios colapsados."""
    text = clean_text(value, max_length=0).upper()
    text = unicodedata.normalize("NFD", text)
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
    text = re.sub(r"[^A-Z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def normalize_id(value: Any) -> str:
    """Convierte cédulas numéricas a string sin .0."""
    if is_missing(value):
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return clean_text(value, max_length=40)


def parse_int(value: Any, default: int = 0) -> int:
    if is_missing(value):
        return default
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return default


def parse_date(value: Any) -> datetime | None:
    """Convierte datetime, date, serial Excel o texto a datetime."""
    if is_missing(value):
        return None
    if isinstance(value, pd.Timestamp):
        return value.to_pydatetime()
    if isinstance(value, datetime):
        return value
    if isinstance(value, date):
        return datetime.combine(value, time.min)
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        try:
            return (pd.Timestamp("1899-12-30") + pd.to_timedelta(float(value), unit="D")).to_pydatetime()
        except (ValueError, OverflowError):
            return None
    try:
        parsed = pd.to_datetime(value, errors="coerce")
        return None if pd.isna(parsed) else parsed.to_pydatetime()
    except (TypeError, ValueError):
        return None


def parse_time(value: Any) -> time | None:
    """Convierte time, datetime, fracción de día o texto HH:MM a time."""
    if is_missing(value):
        return None
    if isinstance(value, time):
        return value
    if isinstance(value, pd.Timestamp):
        return value.time()
    if isinstance(value, datetime):
        return value.time()
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        fraction = float(value) % 1
        minutes = int(round(fraction * 24 * 60))
        if minutes >= 1440:
            minutes = 1439
        return time(minutes // 60, minutes % 60)
    text = clean_text(value, max_length=40)
    for fmt in ("%H:%M:%S", "%H:%M", "%I:%M %p"):
        try:
            return datetime.strptime(text, fmt).time()
        except ValueError:
            continue
    return None


def duration_hours(start: time | None, end: time | None) -> float:
    if start is None or end is None:
        return 0.0
    start_minutes = start.hour * 60 + start.minute + start.second / 60 + start.microsecond / 60_000_000
    end_minutes = end.hour * 60 + end.minute + end.second / 60 + end.microsecond / 60_000_000
    return round(max(0.0, (end_minutes - start_minutes) / 60), 2)


def get_grupo(area: str) -> str:
    if area.startswith("A.G"):
        return "Administrativa (A.G)"
    if area.startswith("PG"):
        return "Proyectos (PG)"
    if area.startswith("CARTERA"):
        return "Cartera"
    if area.startswith(("OTROS", "PROYECTOS")):
        return "Otros"
    return "Operación / Proyecto"


def get_tipo_proyecto(area: str) -> str:
    for prefix in ("A.G", "SCR", "GC", "PG", "OC", "OS"):
        if area.startswith(prefix):
            return prefix
    if area.startswith("CARTERA"):
        return "CARTERA"
    return "OTROS"


def name_score(name: str, count: int) -> float:
    """Elige el nombre más representativo de una cédula."""
    tokens = len([t for t in name.split() if t])
    score = count * 10.0 + min(tokens, 5)
    if len(name) > 60:
        score -= 50
    if re.search(r"\d", name):
        score -= 20
    if re.search(r"(?i)reunion|socializ|revisi|compromiso|auditor|capacit|seguimiento", name):
        score -= 40
    return score


# ---------------------------------------------------------------------------
# Canonización de personas
# ---------------------------------------------------------------------------
def canonicalize_people(df: pd.DataFrame) -> tuple[dict[str, str], dict[str, Any]]:
    people: dict[str, Counter[str]] = defaultdict(Counter)
    names: set[str] = set()

    for cedula, nombre in df[["Cedula", "Nombre Completo"]].itertuples(index=False, name=None):
        ced = normalize_id(cedula)
        nom = clean_text(nombre, max_length=200)
        if not nom:
            continue
        key = f"CED:{ced}" if ced else f"NOM:{normalize_key(nom)}"
        people[key][nom] += 1
        names.add(nom)

    canonical: dict[str, str] = {}
    for key, variants in people.items():
        best_name, _ = max(
            variants.items(),
            key=lambda item: (name_score(item[0], item[1]), len(item[0]), item[0]),
        )
        canonical[key] = best_name or "Sin nombre"

    nombres_con_variantes = sum(1 for variants in people.values() if len(variants) > 1)
    stats = {
        "personas": len(canonical),
        "personas_variantes": len(names),
        "nombres_con_variantes": nombres_con_variantes,
        "variantes_de_nombre": max(0, len(names) - len(canonical)),
    }
    return canonical, stats


# ---------------------------------------------------------------------------
# Pipeline principal
# ---------------------------------------------------------------------------
def build_dataset(
    source: Path,
    output_dir: Path,
    sheet_name: str = SHEET_NAME,
    area_map_path: Path = AREA_MAP_PATH,
) -> dict[str, Any]:
    if not source.exists():
        raise FileNotFoundError(f"No se encontró el archivo de origen: {source}")
    if not area_map_path.exists():
        raise FileNotFoundError(
            f"No se encontró el mapa de áreas: {area_map_path}. "
            f"Copie {AREA_MAP_EXAMPLE.name} a scripts/area-map.json y ajústelo a sus áreas reales, "
            "o indique otro archivo con --area-map."
        )

    area_map: dict[str, str] = json.loads(area_map_path.read_text(encoding="utf-8"))

    try:
        df = pd.read_excel(source, sheet_name=sheet_name, engine="openpyxl", dtype=object)
    except ValueError as exc:
        available = pd.ExcelFile(source, engine="openpyxl").sheet_names
        raise ValueError(
            f"No se encontró la hoja '{sheet_name}'. Hojas disponibles: {', '.join(available)}"
        ) from exc

    missing_columns = [col for col in EXPECTED_COLUMNS if col not in df.columns]
    if missing_columns:
        raise ValueError(f"Faltan columnas obligatorias: {', '.join(missing_columns)}")

    df = df[EXPECTED_COLUMNS].copy()
    canonical, people_stats = canonicalize_people(df)

    records: list[dict[str, Any]] = []
    area_counts: Counter[str] = Counter()
    type_counts: Counter[str] = Counter()
    action_counts: Counter[str] = Counter()
    sub_counts: Counter[str] = Counter()
    area_raw_set: set[str] = set()
    unmapped_areas: set[str] = set()

    duplicates: dict[str, int] = defaultdict(int)
    person_day: dict[str, float] = defaultdict(float)
    repeated: dict[str, list[float]] = defaultdict(lambda: [0, 0.0])
    month_counts: Counter[str] = Counter()
    month_hours: dict[str, float] = defaultdict(float)
    month_users: dict[str, set[str]] = defaultdict(set)

    total_hours = 0.0
    sin_horas = 0
    duracion_cero = 0
    mayor_8h = 0
    mayor_95h = 0
    detalle_corto = 0
    sin_tipo = 0
    sin_accion = 0
    sin_area = 0
    sin_persona = 0
    fecha_min: datetime | None = None
    fecha_max: datetime | None = None

    for row in df.to_dict(orient="records"):
        cedula = normalize_id(row["Cedula"])
        nombre = clean_text(row["Nombre Completo"], max_length=200)
        person_key = f"CED:{cedula}" if cedula else f"NOM:{normalize_key(nombre)}"
        persona = canonical.get(person_key, nombre) or "Sin nombre"
        if not nombre:
            sin_persona += 1

        area_raw = clean_text(row["Proyecto/Area"], max_length=200)
        if area_raw:
            area_raw_set.add(area_raw)
        area_key = normalize_key(area_raw)
        if area_key and area_key in area_map:
            area = area_map[area_key]
        elif area_key:
            area = area_raw.upper()
            unmapped_areas.add(area_raw)
        else:
            area = "OTROS (TEXTO LIBRE)"
            sin_area += 1

        tipo_raw = clean_text(row["Tipo Actividad"], max_length=120)
        tipo_key = normalize_key(tipo_raw)
        if not tipo_key:
            tipo_actividad = "Sin clasificar"
            sin_tipo += 1
        else:
            tipo_actividad = TIPO_MAP.get(tipo_key, tipo_raw)

        accion_raw = clean_text(row["Accion de la Actividad"], max_length=120)
        accion_key = normalize_key(accion_raw)
        if not accion_key:
            accion = "Sin acción"
            sin_accion += 1
        else:
            accion = ACCION_MAP.get(accion_key, accion_raw)

        subproceso = clean_text(row["subproceso"], max_length=120) or "Sin subproceso"
        detalle = clean_text(row["Detalle"], max_length=MAX_DETAIL_LENGTH)

        start = parse_time(row["Tiempo Inicio"])
        end = parse_time(row["Tiempo final"])
        if start is None or end is None:
            sin_horas += 1
        hours = duration_hours(start, end)
        if hours == 0:
            duracion_cero += 1
        if hours > 8:
            mayor_8h += 1
        if hours >= 9.5:
            mayor_95h += 1
        if len(detalle) < 15:
            detalle_corto += 1

        fecha = parse_date(row["Fecha entrada"])
        fecha_str = fecha.strftime("%Y-%m-%d") if fecha else ""
        mes_str = fecha.strftime("%Y-%m") if fecha else "Sin fecha"
        if fecha:
            fecha_min = fecha if fecha_min is None or fecha < fecha_min else fecha_min
            fecha_max = fecha if fecha_max is None or fecha > fecha_max else fecha_max

        record = {
            "id": parse_int(row["ID Entrada"]),
            "persona": persona,
            "area": area,
            "areaOriginal": area_raw,
            "grupo": get_grupo(area),
            "tipoProyecto": get_tipo_proyecto(area),
            "tipoRegistro": clean_text(row["Tipo registro"], max_length=80) or "Sin clasificar",
            "tipoActividad": tipo_actividad,
            "accion": accion,
            "subproceso": subproceso,
            "detalle": detalle,
            "duracionMin": int(round(hours * 60)),
            "duracionHoras": hours,
            "horaInicio": start.strftime("%H:%M") if start else "",
            "horaFin": end.strftime("%H:%M") if end else "",
            "fecha": fecha_str,
            "mes": mes_str,
            "calidad": {
                "sinHoras": start is None or end is None,
                "detalleCorto": len(detalle) < 15,
                "duracionAtipica": hours >= 9.5,
            },
        }
        records.append(record)

        total_hours += hours
        area_counts[area] += 1
        type_counts[tipo_actividad] += 1
        action_counts[accion] += 1
        sub_counts[subproceso] += 1

        duplicate_key = f"{persona}|{fecha_str}|{record['horaInicio']}|{record['horaFin']}|{detalle.lower()}"
        duplicates[duplicate_key] += 1

        person_day[f"{persona}|{fecha_str}"] += hours

        detail_key = normalize_key(detalle)[:120]
        if detail_key:
            repeated[detail_key][0] += 1
            repeated[detail_key][1] += hours

        month_counts[mes_str] += 1
        month_hours[mes_str] += hours
        month_users[mes_str].add(persona)

    if not records:
        raise ValueError("No se encontraron registros de datos.")

    duplicados_exactos = sum(count - 1 for count in duplicates.values() if count > 1)
    persona_dia_12 = sum(1 for hours in person_day.values() if hours > 12)
    persona_dia_24 = sum(1 for hours in person_day.values() if hours > 24)

    repetidas_grupos = 0
    repetidas_registros = 0
    repetidas_horas = 0.0
    for count, hours in repeated.values():
        if count >= 5:
            repetidas_grupos += 1
            repetidas_registros += int(count)
            repetidas_horas += hours

    dias_periodo = 0.0
    if fecha_min and fecha_max:
        dias_periodo = (fecha_max - fecha_min).total_seconds() / 86400
    meses_periodo = round(dias_periodo / MESES_PROMEDIO, 4) if dias_periodo else 0.0

    month_stats = [
        {
            "mes": mes,
            "registros": int(month_counts[mes]),
            "horas": round(float(month_hours[mes]), 2),
            "usuarios": len(month_users[mes]),
        }
        for mes in sorted(month_counts.keys(), key=lambda m: (m == "Sin fecha", m))
    ]

    meta = {
        "versionEsquema": 1,
        "generadoEn": datetime.now().isoformat(timespec="seconds"),
        "fuente": source.name,
        "hoja": sheet_name,
        "totalRegistros": len(records),
        "personas": people_stats["personas"],
        "personasVariantes": people_stats["personas_variantes"],
        "nombresConVariantes": people_stats["nombres_con_variantes"],
        "variantesDeNombre": people_stats["variantes_de_nombre"],
        "areasOriginales": len(area_raw_set),
        "areasNormalizadas": len(area_counts),
        "fechaMin": fecha_min.strftime("%Y-%m-%d") if fecha_min else "",
        "fechaMax": fecha_max.strftime("%Y-%m-%d") if fecha_max else "",
        "mesesPeriodo": meses_periodo,
        "horasTotal": round(total_hours, 2),
        "catalogo": {
            "areas": sorted(area_counts.keys(), key=str.casefold),
            "grupos": sorted({record["grupo"] for record in records}, key=str.casefold),
            "tipos": sorted(type_counts.keys(), key=str.casefold),
            "acciones": sorted(action_counts.keys(), key=str.casefold),
            "subprocesos": sorted(sub_counts.keys(), key=str.casefold),
        },
        "mapaAreas": area_map,
        "areasNoMapeadas": sorted(unmapped_areas, key=str.casefold),
        "calidad": {
            "sinHoras": sin_horas,
            "duracionCero": duracion_cero,
            "mayor8h": mayor_8h,
            "mayor95h": mayor_95h,
            "detalleCorto": detalle_corto,
            "sinTipo": sin_tipo,
            "sinAccion": sin_accion,
            "sinArea": sin_area,
            "sinPersona": sin_persona,
            "duplicadosExactos": duplicados_exactos,
            "personaDia12h": persona_dia_12,
            "personaDia24h": persona_dia_24,
            "repetidasGrupos": repetidas_grupos,
            "repetidasRegistros": repetidas_registros,
            "repetidasHoras": round(repetidas_horas, 2),
        },
        "meses": month_stats,
    }

    output_dir.mkdir(parents=True, exist_ok=True)
    write_js(output_dir / "registros.js", "BITACORA_REGISTROS", records, pretty=False)
    write_js(output_dir / "meta.js", "BITACORA_META", meta, pretty=True)
    (output_dir / "meta.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2, allow_nan=False),
        encoding="utf-8",
    )

    return meta


def write_js(path: Path, variable: str, payload: Any, pretty: bool = False) -> None:
    if pretty:
        json_text = json.dumps(payload, ensure_ascii=False, indent=2, allow_nan=False)
    else:
        json_text = json.dumps(payload, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    content = (
        f"/* Generado por scripts/build_data.py — {datetime.now().isoformat(timespec='seconds')} */\n"
        f"window.{variable} = {json_text};\n"
    )
    path.write_text(content, encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Genera el dataset limpio de la bitácora.")
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE, help="Ruta del XLSX de origen.")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="Carpeta de salida.")
    parser.add_argument("--sheet", default=SHEET_NAME, help="Nombre de la hoja.")
    parser.add_argument(
        "--area-map",
        type=Path,
        default=AREA_MAP_PATH,
        help="Mapa de áreas (por defecto scripts/area-map.json, local y no versionado).",
    )
    args = parser.parse_args(argv)

    try:
        meta = build_dataset(args.source, args.output, args.sheet, args.area_map)
    except Exception as exc:  # noqa: BLE001 - mensaje claro para CLI
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print("")
    print("=== DATASET GENERADO ===")
    print(f"Registros:            {meta['totalRegistros']:,}")
    print(f"Personas canónicas:   {meta['personas']}")
    print(f"Variantes de nombre:  {meta['personasVariantes']}")
    print(f"Áreas normalizadas:   {meta['areasNormalizadas']}")
    print(f"Horas totales:        {meta['horasTotal']:,.2f}")
    print(f"Rango:                {meta['fechaMin']} a {meta['fechaMax']}")
    print(f"Meses del periodo:    {meta['mesesPeriodo']}")
    print(f"Salida:               {args.output}")
    print("")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
