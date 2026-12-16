# 03 — Diccionario de datos

**Proyecto:** Bitácora Procesos — Analítica y Trazabilidad
**Fuente:** `Bitacora Procesos.xlsx` → hoja `bitacora procesos`
**Registro analítico:** `app/data/registros.js`
**Metadatos:** `app/data/meta.js` / `app/data/meta.json`

> Los archivos de `app/data/` se generan localmente con el pipeline y **no se versionan** en el repositorio público porque contienen nombres reales y detalle operativo. Los valores de ejemplo de este documento son ficticios.

---

## 1. Resumen del dataset

Las cifras reales del dataset **no se publican** en el repositorio: cambian con cada actualización del Excel y el dataset generado (`app/data/`) no se versiona. La aplicación calcula y muestra los indicadores en **Panel** y **Calidad**.

Con la plantilla ficticia [`docs/plantilla-bitacora-ejemplo.xlsx`](plantilla-bitacora-ejemplo.xlsx), el pipeline produce este resumen de ejemplo:

| Indicador | Valor de ejemplo | Nota |
|---|---:|---|
| Registros | 8 | Filas de datos (sin encabezado). |
| Rango de fechas | 2026-11-02 a 2026-11-06 | Campo `Fecha entrada`. |
| Días cubiertos | 4,00 | Diferencia entre primera y última fecha. |
| Meses cubiertos | 0,1314 | Días / 30,4375. |
| Horas registradas | 7,33 | Suma de `Hora final − Hora inicio`. |
| Personas canónicas | 4 | Agrupadas por cédula. |
| Áreas normalizadas | 5 | Áreas ficticias del mapa de ejemplo. |

> La canonización por cédula unifica variantes de nombre de una misma persona y evita contar personas duplicadas; si un registro no trae cédula, se agrupa por nombre normalizado. La aplicación usa siempre la persona canónica.

---

## 2. Campos de origen

**Formato esperado del libro:** archivo `.xlsx` con una hoja llamada `bitacora procesos` (el nombre se puede cambiar con `--sheet`) y la **fila 1** con los 14 encabezados de la tabla, escritos exactamente así (se distinguen mayúsculas, tildes y espacios). El pipeline se detiene si falta la hoja o alguna columna; las columnas adicionales se ignoran. Las columnas `Duracion(min)` y `Fecha de actualización` deben existir en el encabezado aunque no se usen para el cálculo.

| # | Columna original | Tipo | Ejemplo | Nulos / observaciones |
|---:|---|---|---|---|
| 1 | `Cedula` | Texto/numérico | `00000000` *(ficticio)* | **No se incluye en la app** (privacidad). Se usa solo para canonizar personas en el pipeline. Si falta, la persona se agrupa por nombre normalizado. |
| 2 | `Nombre Completo` | Texto | `NOMBRE APELLIDO EJEMPLO` *(ficticio)* | Puede haber variantes de escritura por persona; se elige la más representativa por cédula. |
| 3 | `Tipo registro` | Categoría | `Tarea`, `Bloque` | Vacío → `Sin clasificar`. |
| 4 | `Proyecto/Area` | Texto | `GC01 PROYECTO ALFA`, `A G EJEMPLO` *(ficticios)* | El texto original puede traer espacios dobles, puntos y mayúsculas inconsistentes; el mapa normaliza las variantes. Vacío → `OTROS (TEXTO LIBRE)`. |
| 5 | `Tipo Actividad` | Categoría | `Gestion/Trabajo administrativo` | Vacío → `Sin clasificar`. |
| 6 | `Accion de la Actividad` | Categoría | `Gestionar`, `LLamar` | `LLamar` se normaliza a `Llamar`; `Trascribir` a `Transcribir`. Vacío → `Sin acción`. |
| 7 | `subproceso` | Categoría | `Correos`, `Archivos`, `Otros` | Vacío → `Sin subproceso`. |
| 8 | `Detalle` | Texto libre | `Revisión de correo del día` | Descripciones de 0 a miles de caracteres; puede contener `_x000D_`. Se recorta a 4.000 caracteres. |
| 9 | `Duracion(min)` | Numérico | `30` | **Obligatoria en el encabezado, pero se ignora** para el cálculo; se usa `Tiempo final − Tiempo Inicio`. |
| 10 | `Tiempo Inicio` | Fracción de día o texto | `0.375` / `09:00` | `0.375` = 09:00. Vacío → duración 0 y `sinHoras`. |
| 11 | `Tiempo final` | Fracción de día o texto | `0.395833` / `09:30` | `0.395833` = 09:30. Si es menor que el inicio, la duración es 0. |
| 12 | `ID Entrada` | Entero | `79521` | Identificador del formulario. |
| 13 | `Fecha entrada` | Serial Excel o fecha | `46328.375` | Fecha de diligenciamiento; se convierte a ISO (`YYYY-MM-DD`). |
| 14 | `Fecha de actualización` | Serial Excel o fecha | `46328.583333` | **Obligatoria en el encabezado, pero no se usa.** |

> Una fila de ejemplo ficticia para las 14 columnas sería: `00000000 | NOMBRE APELLIDO EJEMPLO | Tarea | GC01 PROYECTO ALFA | Gestion/Trabajo administrativo | Informar | Correos | Revisión de correo del día | 30 | 0.375 | 0.395833 | 79521 | 46328.375 | 46328.583333`. El detalle completo de encabezados y su uso también está en el [README](../README.md#formato-del-excel-de-entrada); para cambios de formato y adaptación del pipeline, ver [10 — Formato de entrada y adaptación](10-formato-de-entrada-y-adaptacion.md). Plantilla lista para copiar y llenar, con datos ficticios: [`plantilla-bitacora-ejemplo.xlsx`](plantilla-bitacora-ejemplo.xlsx).

### Conversiones

- **Fecha:** `DateTime.FromOADate(serial)` → `YYYY-MM-DD`.
- **Hora:** `fracción × 24` → `HH:mm`.
- **Duración:** `(horaFin − horaInicio) × 24`, redondeada a 2 decimales. Si falta alguna hora, duración = 0 y se marca `sinHoras`.
- **Mes:** `YYYY-MM` a partir de la fecha.
- **Texto:** se reemplaza `_x000D_`, se colapsan espacios y se recorta. Para clasificación se eliminan tildes y se pasa a minúsculas.

---

## 3. Modelo de registro en la aplicación

Cada elemento de `window.BITACORA_REGISTROS` tiene esta forma:

```json
{
  "id": 79521,
  "persona": "NOMBRE APELLIDO EJEMPLO",
  "area": "GC01 PROYECTO ALFA",
  "areaOriginal": "GC01 PROYECTO ALFA",
  "grupo": "Operación / Proyecto",
  "tipoProyecto": "GC",
  "tipoRegistro": "Tarea",
  "tipoActividad": "Gestión / Trabajo administrativo",
  "accion": "Informar",
  "subproceso": "Correos",
  "detalle": "Revisión de correo del día y respuesta a mensajes del equipo",
  "duracionMin": 30,
  "duracionHoras": 0.5,
  "horaInicio": "09:00",
  "horaFin": "09:30",
  "fecha": "2026-11-02",
  "mes": "2026-11",
  "calidad": {
    "sinHoras": false,
    "detalleCorto": false,
    "duracionAtipica": false
  }
}
```

### Diccionario de campos derivados

| Campo | Tipo | Descripción | Regla |
|---|---|---|---|
| `id` | Entero | ID de entrada. | Se conserva el original. |
| `persona` | Texto | Nombre canónico. | Se elige el nombre más frecuente/limpio por cédula. |
| `area` | Texto | Área normalizada. | `area-map.json` + fallback. |
| `areaOriginal` | Texto | Valor original. | Se conserva para auditoría y filtros. |
| `grupo` | Categoría | Agrupación de área. | `Administrativa (A.G)`, `Operación / Proyecto`, `Proyectos (PG)`, `Cartera`, `Otros`. |
| `tipoProyecto` | Categoría | Prefijo del proyecto. | `A.G`, `SCR`, `GC`, `PG`, `OC`, `OS`, `CARTERA`, `OTROS`. |
| `tipoRegistro` | Categoría | `Tarea` o `Bloque`. | Original. |
| `tipoActividad` | Categoría | Tipo de actividad normalizado. | Ver tabla de normalización. |
| `accion` | Categoría | Acción normalizada. | `LLamar`→`Llamar`; `Trascribir`→`Transcribir`. |
| `subproceso` | Categoría | Subproceso. | Original. |
| `detalle` | Texto | Descripción limpia. | `_x000D_`→espacio; espacios colapsados; máximo 4.000 caracteres. |
| `duracionMin` | Entero | Minutos. | `duracionHoras × 60`, redondeado. |
| `duracionHoras` | Decimal | Horas. | `horaFin − horaInicio`. |
| `horaInicio` | Hora | `HH:mm`. | Fracción de día. |
| `horaFin` | Hora | `HH:mm`. | Fracción de día. |
| `fecha` | Fecha | `YYYY-MM-DD`. | `Fecha entrada`. |
| `mes` | Texto | `YYYY-MM`. | Derivado de `fecha`. |
| `calidad.sinHoras` | Booleano | Falta inicio o fin. | `true` si falta. |
| `calidad.detalleCorto` | Booleano | Detalle < 15 caracteres. | `true` si aplica. |
| `calidad.duracionAtipica` | Booleano | Duración ≥ 9,5 h. | `true` si aplica. |

---

## 4. Normalización de áreas

El **mapa real de áreas es local y confidencial**: vive en `scripts/area-map.json`, está excluido de Git (`.gitignore`) y no se publica porque contiene nombres reales de proyectos y sus variantes de escritura. El repositorio incluye [`scripts/area-map.example.json`](../scripts/area-map.example.json) con áreas ficticias para probar el pipeline o usarlo como base. Reglas:

1. Se eliminan tildes, se pasa a mayúsculas, se colapsan espacios y se quitan puntos.
2. Se busca la clave normalizada en el mapa.
3. Si no existe, se conserva el valor limpio y se marca en `areasNoMapeadas` para revisión.
4. Las áreas con bajo volumen y denominaciones ambiguas se agrupan en `OTROS (TEXTO LIBRE)` desde el mapa, conservando `areaOriginal`.

**Ejemplo con áreas ficticias (plantilla de ejemplo):**

| Área canónica | Grupo | Registros |
|---|---|---:|
| GC01 PROYECTO ALFA | Operación / Proyecto | 2 |
| A.G EJEMPLO | Administrativa (A.G) | 2 |
| SCR02 PROYECTO BETA | Operación / Proyecto | 2 |
| PG01 PROYECTO GAMMA | Proyectos (PG) | 1 |
| CARTERA EJEMPLO | Cartera | 1 |
| **Total** | | **8** |

> Las cifras del dataset real se consultan localmente en la aplicación y no se publican en la documentación.

---

## 5. Normalización de tipos y acciones

### Tipos de actividad

| Original | Normalizado |
|---|---|
| `Gestion/Trabajo administrativo` | Gestión / Trabajo administrativo |
| `Gestion/Trabajo Operativo` | Gestión / Trabajo operativo |
| `Reunion de Trabajo` | Reunión de trabajo |
| `Atención al cliente/ Usuario` | Atención al cliente / usuario |
| `Gestion Informes/Análisis` | Gestión de informes / análisis |
| `Extraccion de Datos` | Extracción de datos |
| `Capacitación / Formación` | Capacitación / formación |
| `Desplazamiento / Traslado` | Desplazamiento / traslado |
| `Trabajo en Campo` | Trabajo en campo |
| *(vacío)* | Sin clasificar |

### Acciones

| Original | Normalizado |
|---|---|
| `LLamar` | Llamar |
| `Trascribir` | Transcribir |
| Las demás | Se conservan |

---

## 6. Calidad de datos

| Hallazgo | Método | Recomendación |
|---|---|---|
| Registros sin hora de inicio o fin | `ini` o `fin` nulos. | Hacer obligatorios ambos campos. |
| Duración cero | `horas = 0`. | Revisar los casos detectados. |
| Registros > 8 h | `horas > 8`. | Pedir registro por actividad, no por jornada. |
| Registros ≥ 9,5 h | `horas ≥ 9,5`. | Bloques de jornada completa; limitar a 4 h. |
| Detalles con menos de 15 caracteres | `len(detalle) < 15`. | Exigir descripción mínima. |
| Duplicados exactos | Misma persona, fecha, inicio, fin y detalle. | Validar en el formulario. |
| Persona-día con > 12 h | Suma de horas por persona y fecha. | Carga retroactiva/diferida; no usar para evaluación diaria. |
| Persona-día con > 24 h | Suma de horas por persona y fecha. | Caso extremo de carga diferida. |
| Áreas originales sin normalizar | Valores únicos de `Proyecto/Area` ausentes del mapa. | Lista desplegable en el formulario y mapa local actualizado. |
| Nombres únicos vs. personas canónicas | Valores únicos de `Nombre Completo` frente a cédulas normalizadas. | Canonizar por cédula. |
| Registros sin tipo de actividad | `tipoActividad = ''`. | Obligatorio. |
| Registros sin acción | `accion = ''`. | Obligatorio. |
| Registros sin clasificar por reglas | Categoría `Otros`. | Revisar texto. |

> La aplicación recalcula estos indicadores en la vista **Calidad** con el dataset cargado; los conteos reales no se publican en el repositorio.

### Limitaciones

- La bitácora es autodiligenciada: mide lo que la persona reporta, no necesariamente el tiempo real.
- `Fecha entrada` es la fecha de diligenciamiento; puede haber cargas retroactivas.
- Las descripciones largas mezclan varios pasos y se clasifican por la primera regla que coincide.
- Cuando un subproceso o un área concentra la mayoría de los registros, su desagregación aporta poco; conviene revisar el catálogo y el mapa local.
- Los ahorros son estimaciones basadas en supuestos, no mediciones.

---

## 7. Privacidad

- **No se incluye `Cedula`** en `registros.js`.
- El dataset generado (`app/data/`) y el mapa real de áreas (`scripts/area-map.json`) no se versionan; el repositorio solo incluye un mapa de ejemplo con áreas ficticias.
- Las cifras exactas del dataset no se publican en la documentación.
- Los nombres se muestran porque son necesarios para identificar quién ejecuta el proceso.
- El **modo privacidad** enmascara los nombres en todas las vistas (ej. `J. S. M.`).
- La aplicación no envía datos a internet.
- La trazabilidad se guarda en `localStorage`; para compartirla, exportar JSON y tratar el archivo como confidencial.
- Recomendación: usar la app en equipos corporativos autorizados y no adjuntar exportaciones en canales públicos.

---

## 8. Esquema de metadatos (`meta.json`)

```json
{
  "versionEsquema": 1,
  "generadoEn": "2026-12-10T10:00:00",
  "fuente": "docs/plantilla-bitacora-ejemplo.xlsx",
  "hoja": "bitacora procesos",
  "totalRegistros": 8,
  "personas": 4,
  "personasVariantes": 4,
  "areasOriginales": 5,
  "areasNormalizadas": 5,
  "fechaMin": "2026-11-02",
  "fechaMax": "2026-11-06",
  "mesesPeriodo": 0.1314,
  "horasTotal": 7.33,
  "catalogo": {
    "areas": ["..."],
    "grupos": ["..."],
    "tipos": ["..."],
    "acciones": ["..."],
    "subprocesos": ["..."]
  },
  "mapaAreas": { "GC01 PROYECTO ALFA": "GC01 PROYECTO ALFA" },
  "calidad": { "sinHoras": 0, "duplicadosExactos": 0 }
}
```

---

## 9. Glosario

| Término | Definición |
|---|---|
| **Registro** | Una fila de la bitácora: una actividad reportada por una persona. |
| **Proceso (analítico)** | Agrupación de registros por `área + categoría de proceso`. |
| **Categoría de proceso** | Clasificación temática derivada del detalle (ej. “Digitación”). |
| **Potencial** | Juicio de automatización: Alto, Medio, Bajo. |
| **Ahorro estimado** | `horas × % de ahorro base` de la categoría. |
| **FTE** | Equivalente a tiempo completo: horas/mes ÷ 168. |
| **Iniciativa** | Proyecto de mejora con trazabilidad, dueño, estado y KPI. |
| **Trazabilidad** | Registro cronológico de creación, cambios, notas y estado de una iniciativa. |
| **Persona canónica** | Nombre elegido por cédula para unificar variantes. |
| **Área normalizada** | Área/proyecto después del mapeo. |
