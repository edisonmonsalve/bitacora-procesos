#!/usr/bin/env python3
"""
Verifica la integridad del dataset generado contra la metadata.

Uso:
    python scripts/verify_data.py
    python scripts/verify_data.py --data app/data

Comprueba conteos, horas, fechas, catálogos, calidad, duplicados,
tareas repetitivas y consistencia del mapa de áreas. No modifica archivos.
"""

from __future__ import annotations

import argparse
import json
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DATA = ROOT / "app" / "data"
MESES_PROMEDIO = 30.4375


def normalize_key(value: Any) -> str:
    """Misma normalización que build_data.py (mayúsculas, sin tildes ni puntuación)."""
    text = str(value or "").upper()
    text = unicodedata.normalize("NFD", text)
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
    cleaned = "".join(ch if ch.isalnum() else " " for ch in text)
    return " ".join(cleaned.split())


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


def load_dataset(data_dir: Path) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    meta_path = data_dir / "meta.json"
    records_path = data_dir / "registros.js"
    if not meta_path.exists():
        raise SystemExit(f"ERROR: no existe {meta_path}")
    if not records_path.exists():
        raise SystemExit(f"ERROR: no existe {records_path}")

    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    text = records_path.read_text(encoding="utf-8")
    marker = "window.BITACORA_REGISTROS = "
    index = text.find(marker)
    if index < 0:
        raise SystemExit("ERROR: registros.js no contiene window.BITACORA_REGISTROS.")
    payload = text[index + len(marker):].strip()
    if payload.endswith(";"):
        payload = payload[:-1].rstrip()
    try:
        records = json.loads(payload)
    except json.JSONDecodeError as exc:
        raise SystemExit(f"ERROR: registros.js no es JSON válido: {exc}") from exc
    if not isinstance(records, list):
        raise SystemExit("ERROR: BITACORA_REGISTROS no es una lista.")
    return meta, records


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Verifica el dataset de la bitácora.")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA, help="Carpeta app/data.")
    args = parser.parse_args(argv)

    meta, records = load_dataset(args.data)
    errors: list[str] = []
    checks = 0

    def check(name: str, actual: Any, expected: Any) -> None:
        nonlocal checks
        checks += 1
        if actual != expected:
            errors.append(f"{name}: esperado {expected!r}, recibido {actual!r}")

    def check_close(name: str, actual: float, expected: float, tolerance: float) -> None:
        nonlocal checks
        checks += 1
        if abs(float(actual) - float(expected)) > tolerance:
            errors.append(f"{name}: esperado {expected} ± {tolerance}, recibido {actual}")

    # ------------------------------------------------------------------
    # Integridad básica
    # ------------------------------------------------------------------
    check("Total de registros", len(records), meta["totalRegistros"])
    check("Registros no vacíos", len(records) > 0, True)

    missing_keys = [i for i, r in enumerate(records) if not isinstance(r, dict) or "persona" not in r or "area" not in r]
    check("Registros con estructura mínima", len(missing_keys), 0)

    with_cedula = sum(1 for r in records if "cedula" in r or "Cedula" in r)
    check("Registros con cédula (debe ser 0)", with_cedula, 0)

    bad_hours = [r for r in records if not isinstance(r.get("duracionHoras"), (int, float))]
    check("Duraciones numéricas", len(bad_hours), 0)

    total_hours = round(sum(float(r["duracionHoras"]) for r in records), 2)
    check_close("Horas totales", total_hours, float(meta["horasTotal"]), 0.01)

    fechas = sorted(r["fecha"] for r in records if r.get("fecha"))
    check("Fecha mínima", fechas[0] if fechas else "", meta["fechaMin"])
    check("Fecha máxima", fechas[-1] if fechas else "", meta["fechaMax"])
    if fechas:
        span = (datetime.strptime(fechas[-1], "%Y-%m-%d") - datetime.strptime(fechas[0], "%Y-%m-%d")).days
        # La fecha original conserva la hora de diligenciamiento; el rango en días
        # puede variar hasta una jornada. Se usa una tolerancia de un día.
        check_close("Meses del periodo", round(span / MESES_PROMEDIO, 4), float(meta["mesesPeriodo"]), 0.04)

    personas = {r["persona"] for r in records}
    check("Personas canónicas", len(personas), meta["personas"])
    check("Sin nombre", sum(1 for r in records if r["persona"] == "Sin nombre"), meta["calidad"]["sinPersona"])

    areas = {r["area"] for r in records}
    check("Áreas normalizadas", len(areas), meta["areasNormalizadas"])
    check("Áreas en catálogo", sorted(areas), sorted(meta["catalogo"]["areas"]))

    originals = {r.get("areaOriginal", "") for r in records if r.get("areaOriginal", "")}
    check("Áreas originales", len(originals), meta["areasOriginales"])
    check("Áreas sin mapear", meta["areasNoMapeadas"], [])

    # ------------------------------------------------------------------
    # Catálogos y clasificaciones derivadas
    # ------------------------------------------------------------------
    check("Tipos de actividad", sorted({r["tipoActividad"] for r in records}), sorted(meta["catalogo"]["tipos"]))
    check("Acciones", sorted({r["accion"] for r in records}), sorted(meta["catalogo"]["acciones"]))
    check("Subprocesos", sorted({r["subproceso"] for r in records}), sorted(meta["catalogo"]["subprocesos"]))
    check("Grupos", sorted({r["grupo"] for r in records}), sorted(meta["catalogo"]["grupos"]))

    bad_grupo = sum(1 for r in records if r["grupo"] != get_grupo(r["area"]))
    check("Grupo consistente con el área", bad_grupo, 0)
    bad_tipo_proyecto = sum(1 for r in records if r["tipoProyecto"] != get_tipo_proyecto(r["area"]))
    check("Tipo de proyecto consistente con el área", bad_tipo_proyecto, 0)

    area_map = meta.get("mapaAreas", {})
    bad_area_map = []
    for r in records:
        raw = r.get("areaOriginal", "")
        key = normalize_key(raw)
        expected = area_map.get(key, "OTROS (TEXTO LIBRE)" if not key else None)
        if expected is None or expected != r["area"]:
            bad_area_map.append((raw, r["area"], expected))
            if len(bad_area_map) >= 5:
                break
    check("Mapa de áreas aplicado", len(bad_area_map), 0)

    # ------------------------------------------------------------------
    # Calidad del dato
    # ------------------------------------------------------------------
    quality = meta["calidad"]
    check("Sin horas", sum(1 for r in records if r["calidad"]["sinHoras"]), quality["sinHoras"])
    check("Duración cero", sum(1 for r in records if float(r["duracionHoras"]) == 0), quality["duracionCero"])
    check("Duración > 8 h", sum(1 for r in records if float(r["duracionHoras"]) > 8), quality["mayor8h"])
    check("Duración >= 9,5 h", sum(1 for r in records if float(r["duracionHoras"]) >= 9.5), quality["mayor95h"])
    check("Detalle < 15 caracteres", sum(1 for r in records if len(r["detalle"]) < 15), quality["detalleCorto"])
    check("Sin tipo de actividad", sum(1 for r in records if r["tipoActividad"] == "Sin clasificar"), quality["sinTipo"])
    check("Sin acción", sum(1 for r in records if r["accion"] == "Sin acción"), quality["sinAccion"])
    check("Sin área", sum(1 for r in records if r["area"] == "OTROS (TEXTO LIBRE)" and not r.get("areaOriginal")), quality["sinArea"])

    duplicate_counts = Counter(
        f"{r['persona']}|{r['fecha']}|{r['horaInicio']}|{r['horaFin']}|{r['detalle'].lower()}"
        for r in records
    )
    duplicated = sum(count - 1 for count in duplicate_counts.values() if count > 1)
    check("Duplicados exactos", duplicated, quality["duplicadosExactos"])

    person_day: dict[str, float] = defaultdict(float)
    for r in records:
        person_day[f"{r['persona']}|{r['fecha']}"] += float(r["duracionHoras"])
    check("Persona-día > 12 h", sum(1 for h in person_day.values() if h > 12), quality["personaDia12h"])
    check("Persona-día > 24 h", sum(1 for h in person_day.values() if h > 24), quality["personaDia24h"])

    repeated: dict[str, list[float]] = defaultdict(lambda: [0.0, 0.0])
    for r in records:
        key = normalize_key(r["detalle"])[:120]
        if key:
            repeated[key][0] += 1
            repeated[key][1] += float(r["duracionHoras"])
    rep_groups = sum(1 for count, _ in repeated.values() if count >= 5)
    rep_records = int(sum(count for count, _ in repeated.values() if count >= 5))
    rep_hours = round(sum(hours for count, hours in repeated.values() if count >= 5), 2)
    check("Grupos de tareas repetitivas", rep_groups, quality["repetidasGrupos"])
    check("Registros repetitivos", rep_records, quality["repetidasRegistros"])
    check_close("Horas repetitivas", rep_hours, float(quality["repetidasHoras"]), 0.01)

    # ------------------------------------------------------------------
    # Estadísticas mensuales
    # ------------------------------------------------------------------
    month_counts: Counter[str] = Counter()
    month_hours: dict[str, float] = defaultdict(float)
    month_users: dict[str, set[str]] = defaultdict(set)
    for r in records:
        month_counts[r["mes"]] += 1
        month_hours[r["mes"]] += float(r["duracionHoras"])
        month_users[r["mes"]].add(r["persona"])

    expected_months = [
        {
            "mes": month,
            "registros": int(month_counts[month]),
            "horas": round(month_hours[month], 2),
            "usuarios": len(month_users[month]),
        }
        for month in sorted(month_counts, key=lambda m: (m == "Sin fecha", m))
    ]
    check("Estadísticas mensuales", expected_months, meta["meses"])

    # ------------------------------------------------------------------
    # Reporte
    # ------------------------------------------------------------------
    print(f"Dataset: {args.data}")
    print(f"Registros: {len(records):,} · Horas: {total_hours:,.2f} · Personas: {len(personas):,} · Áreas: {len(areas):,}")
    print(f"Comprobaciones ejecutadas: {checks}")
    if errors:
        print(f"\n{len(errors)} ERROR(ES):", file=sys.stderr)
        for message in errors:
            print(f"  - {message}", file=sys.stderr)
        return 1
    print("Resultado: OK. Todas las comprobaciones coinciden con la metadata.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
