# 10 — Formato de entrada y adaptación

**Proyecto:** Bitácora Procesos — Analítica y Trazabilidad
**Propósito:** documentar qué formato de Excel espera la aplicación, qué datos usa para su análisis y qué ajustar si el origen cambia en el futuro.

---

## 1. Contrato de entrada

| Requisito | Valor | Cómo cambiarlo |
|---|---|---|
| Archivo | Libro `.xlsx` (no `.xls` ni `.csv`). Por defecto `Bitacora Procesos.xlsx`. | `--source "ruta/archivo.xlsx"` |
| Hoja | `bitacora procesos` (minúsculas, con un espacio). | `--sheet "otro nombre"` o la constante `SHEET_NAME` en `scripts/build_data.py`. |
| Mapa de áreas | `scripts/area-map.json` (local, no versionado). Ejemplo ficticio en el repo: `scripts/area-map.example.json`. | `--area-map "ruta/area-map.json"` (ver secciones 1.3 y 3). |
| Encabezados | Fila 1 con los 14 nombres exactos de la tabla siguiente. | `EXPECTED_COLUMNS` en `scripts/build_data.py` (ver sección 3). |
| Datos | Una fila por registro, desde la fila 2. | — |
| Orden de columnas | Indiferente: se leen por nombre. | — |
| Columnas extra | Se ignoran. | — |

**Validaciones del pipeline:**

- Si el archivo no existe, se detiene con un error de ruta.
- Si no existe el mapa de áreas indicado, se detiene y recuerda copiar `scripts/area-map.example.json` a `scripts/area-map.json` o pasar `--area-map`.
- Si la hoja no existe, se detiene y muestra las hojas disponibles.
- Si falta alguno de los 14 encabezados, se detiene indicando las columnas faltantes.
- Si no hay filas de datos, se detiene.
- Las filas vacías o incompletas **no se eliminan**: se procesan con valores por defecto (`Sin nombre`, `Sin clasificar`, duración 0, etc.) y aparecen en **Calidad**. Conviene eliminarlas antes de generar.

### 1.1 Columnas de la hoja `bitacora procesos`

| # | Encabezado exacto | Valor esperado | Uso en el análisis | Campo en la app |
|---:|---|---|---|---|
| 1 | `Cedula` | Texto o número (`00000000`). Puede faltar. | Solo para canonizar personas: agrupa variantes de nombre por cédula. **No se guarda** en la salida. Si falta, la persona se agrupa por nombre normalizado. | — |
| 2 | `Nombre Completo` | Texto (`NOMBRE APELLIDO EJEMPLO`). | Nombre visible; se elige la variante más representativa por cédula. Si falta todo, `Sin nombre`. | `persona` |
| 3 | `Tipo registro` | `Tarea` o `Bloque`. | Se conserva y se muestra en la ficha del registro. Vacío → `Sin clasificar`. | `tipoRegistro` |
| 4 | `Proyecto/Area` | Texto (`GC01 PROYECTO ALFA`, `A G EJEMPLO`; ficticios). | Se normaliza con el mapa local `scripts/area-map.json` (ejemplo ficticio en `scripts/area-map.example.json`). Si no está en el mapa, conserva el texto en mayúsculas y se reporta como área sin mapear. Define `grupo` y `tipoProyecto` por prefijo. Vacío → `OTROS (TEXTO LIBRE)`. | `area`, `areaOriginal`, `grupo`, `tipoProyecto` |
| 5 | `Tipo Actividad` | Texto (`Gestion/Trabajo administrativo`). | Se normaliza con `TIPO_MAP`. Un valor desconocido se conserva tal cual; vacío → `Sin clasificar`. | `tipoActividad` |
| 6 | `Accion de la Actividad` | Texto (`Gestionar`, `LLamar`). | Se normaliza con `ACCION_MAP` (`LLamar` → `Llamar`, `Trascribir` → `Transcribir`). Un valor desconocido se conserva; vacío → `Sin acción`. También se usa como respaldo de clasificación. | `accion` |
| 7 | `subproceso` | Texto (`Correos`, `Archivos`, `Otros`). | Filtros y agrupaciones. Vacío → `Sin subproceso`. | `subproceso` |
| 8 | `Detalle` | Texto libre. | Es la base de la clasificación temática por palabras clave. Se limpia y se recorta a 4.000 caracteres; si queda con menos de 15 se marca `detalleCorto`. | `detalle` |
| 9 | `Duracion(min)` | Número (`30`). | **No se usa** para calcular. Debe existir en el encabezado, pero la duración sale de `Tiempo final − Tiempo Inicio`. | — |
| 10 | `Tiempo Inicio` | Hora de Excel, fracción de día (`0.375`) o texto `HH:MM`, `HH:MM:SS`, `hh:mm AM/PM`. | Inicio del cálculo de duración. Vacío o ilegible → 0 h y se marca `sinHoras`. | `horaInicio`, `duracionHoras`, `duracionMin` |
| 11 | `Tiempo final` | Igual que `Tiempo Inicio`. | Fin del cálculo. Si es menor que el inicio, la duración se limita a 0. | `horaFin` |
| 12 | `ID Entrada` | Entero (`79521`). | Identificador del registro para ejemplos, búsqueda y “Ver registro”. Si falta → `0`. Conviene que sea único. | `id` |
| 13 | `Fecha entrada` | Fecha de Excel, serial (`46328.375`) o texto convertible a fecha. | Período analizado, mes, tendencia, filtros, duplicados y persona-día. Vacío → fecha vacía y mes `Sin fecha`. | `fecha`, `mes` |
| 14 | `Fecha de actualización` | Fecha/hora de Excel. | **No se usa.** Debe existir en el encabezado. | — |

Los valores de ejemplo son ficticios. El diccionario completo de campos derivados, conversiones y reglas de calidad está en [03 — Diccionario de datos](03-diccionario-de-datos.md#2-campos-de-origen).

### 1.2 Ejemplo de fila ficticia

Copiable a Excel (separado por tabulaciones):

```tsv
Cedula	Nombre Completo	Tipo registro	Proyecto/Area	Tipo Actividad	Accion de la Actividad	subproceso	Detalle	Duracion(min)	Tiempo Inicio	Tiempo final	ID Entrada	Fecha entrada	Fecha de actualización
00000000	NOMBRE APELLIDO EJEMPLO	Tarea	GC01 PROYECTO ALFA	Gestion/Trabajo administrativo	Informar	Correos	Revisión de correo del día	30	0.375	0.395833	79521	46328.375	46328.583333
```

En ese ejemplo la app calcula una duración de **0,5 h** (09:00 → 09:30) e ignora `Duracion(min) = 30` y `Fecha de actualización`.

### 1.3 Plantilla de ejemplo

[`docs/plantilla-bitacora-ejemplo.xlsx`](plantilla-bitacora-ejemplo.xlsx) es un libro `.xlsx` listo para copiar y llenar:

- Hoja `bitacora procesos` con los 14 encabezados exactos, formato de hora/fecha, filtro y lista desplegable en `Tipo registro`.
- 8 filas ficticias (4 personas, 5 áreas ficticias: `GC01 PROYECTO ALFA`, `A.G EJEMPLO`, `SCR02 PROYECTO BETA`, `PG01 PROYECTO GAMMA` y `CARTERA EJEMPLO`) que cubren tareas, bloques, distintas acciones, tipos de actividad y grupos.
- Hoja `Instrucciones` con las reglas básicas de uso.

El **mapa real de áreas** vive en `scripts/area-map.json`, está en `.gitignore` y no se publica porque contiene nombres reales de proyectos. Para sus propios datos, copie `scripts/area-map.example.json` a `scripts/area-map.json` y reemplácelo por su mapa real. Para probar la plantilla **sin reemplazar** el dataset local, use el mapa de ejemplo y una salida alterna:

```bash
python scripts/build_data.py --source "docs/plantilla-bitacora-ejemplo.xlsx" --area-map "scripts/area-map.example.json" --output "ruta/fuera-del-repositorio"
python scripts/verify_data.py --data "ruta/fuera-del-repositorio"
```

Si omite `--output`, la salida se escribe en `app/data/` y reemplaza el dataset actual; en ese caso exporte antes su trazabilidad. No agregue datos reales a la plantilla ni suba a GitHub un Excel con información de personas.

---

## 2. Qué tiene en cuenta la aplicación

### 2.1 Recorrido del dato

```mermaid
flowchart LR
    X[Excel .xlsx] --> P[scripts/build_data.py]
    P --> D[app/data/registros.js + meta.js/json]
    D --> A[analytics.js en el navegador]
    A --> V[Panel, Explorador, Procesos, Priorización, Personas, Calidad]
    V --> T[Trazabilidad en localStorage]
```

1. **Pipeline (`scripts/build_data.py`):** lee la hoja, canoniza personas, normaliza área/tipo/acción, limpia textos, calcula duración y fecha, marca calidad y genera `registros.js`, `meta.js` y `meta.json`.
2. **Analítica en el navegador (`app/assets/js/analytics.js`):** clasifica cada registro por su `Detalle`, asigna categoría, potencial, ahorro estimado y esfuerzo, y calcula agregados, procesos, calidad, tareas repetitivas y priorización.
3. **Vistas:** muestran los agregados y permiten crear iniciativas de trazabilidad. Las iniciativas **no** vienen del Excel: viven en `localStorage` y se vinculan al proceso de origen mediante `origenProceso` y `procesoSnapshot`.

### 2.2 De dónde sale cada análisis

| Análisis / vista | Qué campos de la bitácora usa |
|---|---|
| Horas y duración | `Tiempo Inicio` y `Tiempo final`: `horas = max(0, fin − inicio)`, redondeado a 2 decimales. **No** usa `Duracion(min)`. |
| Período y tendencia mensual | `Fecha entrada`: fechas mínima y máxima, meses (`YYYY-MM`) y `mesesPeriodo = días / 30,4375`. |
| Personas | `Cedula` + `Nombre Completo` → persona canónica. La cédula no se guarda; el modo privacidad enmascara el nombre en pantalla. |
| Áreas y grupos | `Proyecto/Area` → normalización con el mapa local `scripts/area-map.json` (ejemplo ficticio en `scripts/area-map.example.json`); `grupo` y `tipoProyecto` se derivan del prefijo del área normalizada. |
| Tipos y acciones | `Tipo Actividad` y `Accion de la Actividad` normalizados; se usan en filtros, fichas y como respaldo de clasificación. |
| Categoría, potencial y ahorro | `Detalle` (texto normalizado) contra las reglas de `CATEGORIAS` en `app/assets/js/config.js`; si ninguna coincide, se usa `Accion de la Actividad`; si tampoco, `Otros`. El ahorro es `horas × pctAhorro / 100` (estimación). |
| Procesos y priorización | Agrupación `área + categoría`; impacto y esfuerzo según la metodología de [04 — Metodología analítica](04-metodologia-analitica.md). |
| Ejemplos de detalle y “Ver registro” | `ID Entrada`, `Detalle`, persona, fecha, hora, duración, acción y subproceso del registro. |
| Calidad | Reglas de la tabla siguiente; los registros nunca se eliminan, solo se marcan. |
| Tareas repetitivas | `Detalle` normalizado (primeros 120 caracteres) repetido 5 veces o más. |
| Trazabilidad | Datos creados por el usuario en el navegador, no derivados del Excel. |

### 2.3 Reglas de calidad que aplica

| Indicador | Regla | Efecto |
|---|---|---|
| Sin horas | Falta `Tiempo Inicio` o `Tiempo final` (o no se pudo interpretar). | La duración es 0 y el registro se marca `sinHoras`. |
| Duración cero | La duración calculada es 0 (incluye horas faltantes o fin ≤ inicio). | Se cuenta en Calidad. |
| Duración atípica | Duración ≥ 9,5 h. | Se marca `duracionAtipica`; también se reportan > 8 h y ≥ 9,5 h. |
| Detalle corto | `Detalle` con menos de 15 caracteres. | Se marca `detalleCorto`. |
| Duplicado exacto | Misma persona, fecha, hora de inicio, hora de fin y detalle (sin distinguir mayúsculas). | Se cuenta como duplicado; no se borra. |
| Persona-día > 12 h / > 24 h | Suma de horas de una persona en una fecha. | Alerta de carga retroactiva o diferida; no es evaluación de desempeño. |
| Área sin mapear | `Proyecto/Area` no existe en el mapa local `scripts/area-map.json`. | Se conserva en mayúsculas y se lista en Calidad; con el mapa real completo la suite de pruebas espera 0 áreas sin mapear. |
| Sin clasificar | Ninguna regla del `Detalle` ni el respaldo por acción coinciden. | Categoría `Otros / sin clasificar`, potencial Bajo. |
| Tarea repetitiva | Detalle normalizado (120 caracteres) con 5 o más repeticiones. | Se muestra en Calidad como candidata a estandarización. |

### 2.4 Lo que la aplicación no usa

- `Duracion(min)` y `Fecha de actualización` (deben existir en el encabezado, pero no afectan cálculos).
- Cualquier columna adicional.
- No mide tiempo real ni evalúa desempeño: la bitácora es autodiligenciada.
- Los ahorros son estimaciones basadas en supuestos; deben validarse y medirse antes/después.

---

## 3. Si el formato cambia en el futuro

### 3.1 Escenarios frecuentes

| Cambio en el Excel | Qué hacer | Dónde |
|---|---|---|
| Cambia el nombre o la ruta del archivo | Indicar la ruta al ejecutar el pipeline; no hay que tocar código. | `--source "ruta/archivo.xlsx"` |
| Cambia el nombre de la hoja | Indicar la hoja; si es permanente, cambiar el valor por defecto. | `--sheet "nombre"` o `SHEET_NAME` en `scripts/build_data.py`. |
| Reordenan columnas o agregan columnas extra | No hacer nada: se leen por nombre y las extra se ignoran. | — |
| Renombran un encabezado | Actualizar la lista de columnas esperadas y las lecturas `row["..."]` de `build_dataset`; alternativa: renombrar las columnas del DataFrame a los nombres canónicos antes de validar. | `EXPECTED_COLUMNS` y `build_dataset()` en `scripts/build_data.py`. |
| Eliminan una columna | Preferible: conservarla en el origen o llenarla en un paso previo. Si se elimina del contrato, quitarla de `EXPECTED_COLUMNS` y reemplazar sus lecturas en `build_dataset`. | `scripts/build_data.py` (ver consecuencias abajo). |
| Aparecen nuevas variantes de área | Agregar cada variante como clave normalizada en el mapa local, apuntando al área canónica. | `scripts/area-map.json` (local, no versionado) |
| Se crea un área canónica con otro grupo o tipo de proyecto | Ajustar la lógica de prefijos en ambos scripts. | `get_grupo()` y `get_tipo_proyecto()` en `scripts/build_data.py` **y** `scripts/verify_data.py`. |
| Aparecen nuevos tipos de actividad | Agregar la clave normalizada y su nombre para mostrar. Los valores desconocidos se conservan tal cual, pero no se unifican. | `TIPO_MAP` en `scripts/build_data.py`. |
| Aparecen nuevas acciones | Agregar la clave normalizada y su nombre. Si debe servir como respaldo de clasificación, agregarla también al fallback. | `ACCION_MAP` en `scripts/build_data.py`; `ACCION_FALLBACK` en `app/assets/js/config.js`. |
| Aparecen nuevos subprocesos | No requiere cambios: cualquier texto se conserva. Si hay variantes que deben unificarse, normalizarlas en el origen o agregar un mapa en el pipeline. | `scripts/build_data.py` |
| Cambian los formatos de fecha u hora | Ampliar los conversores. Hoy acepta fecha/hora nativa de Excel, serial, y texto de hora `HH:MM`, `HH:MM:SS` o `hh:mm AM/PM`. Un valor no reconocido se trata como faltante. | `parse_date()` y `parse_time()` en `scripts/build_data.py`. |
| Cambian palabras clave, categorías, potencial, % de ahorro o esfuerzo | Editar las reglas en orden (gana la primera coincidencia), los porcentajes y el esfuerzo; actualizar la documentación metodológica. | `CATEGORIAS` en `app/assets/js/config.js`; tabla en `docs/04-metodologia-analitica.md`. |
| Cambian los pesos por defecto de priorización | Ajustar los pesos por defecto; el usuario también puede cambiarlos en la vista Priorización. | `PRIORIZACION_DEFAULT` en `app/assets/js/config.js`. |
| La fuente deja de ser Excel (CSV, base de datos, API) | No está soportado de forma nativa. Lo más simple es convertirla a un `.xlsx` con la hoja y los 14 encabezados; o reemplazar la lectura con `pd.read_excel` por un lector que produzca esas mismas columnas. | `build_dataset()` en `scripts/build_data.py`. |

**Consecuencias si se elimina una columna del contrato**

| Columna eliminada | Consecuencia |
|---|---|
| `Cedula` | Las personas se agrupan por nombre normalizado; nombres iguales se fusionan y variantes de una misma persona se separan. |
| `Nombre Completo` | Todos los registros quedan como `Sin nombre`; se pierde la vista Personas. |
| `Proyecto/Area` | Todos los registros quedan en `OTROS (TEXTO LIBRE)`; se pierde el análisis por área. |
| `Tipo Actividad` / `Accion de la Actividad` | Quedan como `Sin clasificar` / `Sin acción`; se pierde el filtro y el respaldo de clasificación por acción. |
| `Detalle` | No hay clasificación por palabras clave: todo cae al respaldo por acción u `Otros`; no hay ejemplos de detalle. |
| `Tiempo Inicio` o `Tiempo final` | Todas las duraciones son 0; se pierden horas, ahorro y priorización. |
| `ID Entrada` | Todos los IDs son 0; “Ver registro” puede abrir el registro equivocado. |
| `Fecha entrada` | No hay fechas, período, tendencia mensual ni análisis por mes. |

### 3.2 Procedimiento recomendado ante un cambio

1. **Respaldar:** exportar el JSON de Trazabilidad (**Trazabilidad → Exportar**) y conservar una copia del Excel y de `app/data/` anterior.
2. **Ajustar** el mapeo o el pipeline según el escenario (sección 3.1).
3. **Regenerar** y revisar la salida:

   ```bash
   python scripts/build_data.py --source "ruta/Bitacora Procesos.xlsx" --sheet "bitacora procesos"
   ```

4. **Revisar `app/data/meta.json`:** `totalRegistros`, `fechaMin`, `fechaMax`, `horasTotal`, `areasNormalizadas`, `areasNoMapeadas`, `calidad` y `catalogo`.
5. **Validar** con las tres verificaciones:

   ```bash
   python scripts/verify_data.py
   node scripts/smoke_test.js
   ```

   y abrir `app/tests/tests.html` (21 pruebas). La suite espera 0 áreas sin mapear con el mapa local completo; si aparece una nueva variante, agregarla a `scripts/area-map.json` y regenerar.

6. **Abrir la app** y revisar Panel, Explorador, Procesos, Priorización, Personas y Calidad. Confirmar que los totales y el período coinciden con el Excel.
7. **No versionar** `app/data/`, el Excel ni los respaldos: ya están en `.gitignore`.

> Si cambian las áreas o categorías normalizadas, las iniciativas existentes conservan su `procesoSnapshot`, pero pueden perder el vínculo con el proceso actual (`origenProceso` se calcula como `area||categoria`). Por eso conviene exportar el respaldo antes de regenerar.

---

## 4. Mapa rápido de archivos

| Archivo | Qué contiene | Cuándo tocarlo |
|---|---|---|
| `scripts/build_data.py` | `SHEET_NAME`, `EXPECTED_COLUMNS`, `TIPO_MAP`, `ACCION_MAP`, `parse_date`, `parse_time`, canonización y generación de salidas. | Cambios de formato, normalización o contrato de entrada. |
| `scripts/area-map.json` | Mapa local de variantes normalizadas → área canónica. **No se versiona** (contiene nombres reales de proyectos). | Nuevas variantes de área. |
| `scripts/area-map.example.json` | Mapa ficticio de ejemplo que coincide con la plantilla. | Solo para probar el pipeline o como base; no agregar áreas reales. |
| `scripts/verify_data.py` | Verificación de integridad del dataset contra la metadata. | Si cambian las reglas de grupo/tipo de proyecto o la metadata. |
| `app/assets/js/config.js` | `CATEGORIAS` (regex, potencial, `pctAhorro`, esfuerzo), `ACCION_FALLBACK`, pesos de priorización y textos. | Cambios de clasificación, supuestos de ahorro o priorización. |
| `app/assets/js/analytics.js` | `classify()`, agregados, procesos, calidad, tareas repetitivas y prioridad. | Si cambia la lógica de análisis en el navegador. |
| `app/data/` | Salidas generadas (`registros.js`, `meta.js`, `meta.json`). | Nunca a mano; se regenera con el pipeline y no se versiona. |
| `docs/plantilla-bitacora-ejemplo.xlsx` | Hoja `bitacora procesos` con los 14 encabezados y 8 filas ficticias, más hoja `Instrucciones`. | Como base para una nueva bitácora o para probar el pipeline; nunca con datos reales. |
| `docs/03` y `docs/04` | Diccionario de datos y metodología analítica. | Mantenerlas sincronizadas con cualquier cambio. |

---

## 5. Limitaciones del formato actual

- Solo lee `.xlsx` con una hoja por ejecución (motor `openpyxl`).
- El mapa de áreas es local y debe mantenerse actualizado; el repo solo trae un mapa ficticio de ejemplo.
- La duración se calcula dentro del mismo día: si `Tiempo final` es menor que `Tiempo Inicio`, la duración es 0; no contempla turnos que cruzan medianoche.
- La duración se guarda en horas con 2 decimales; las horas se muestran como `HH:mm` (sin segundos).
- Límites de texto: `Detalle` 4.000 caracteres; nombre y área 200; tipo, acción y subproceso 120; tipo de registro 80.
- La clasificación es heurística: un detalle con varias actividades se asigna a la primera regla que coincide.
- Las filas vacías generan registros con valores por defecto; conviene limpiarlas antes de generar.
- `ID Entrada` no se valida como único; si se repite, “Ver registro” y los ejemplos pueden mostrar el primer registro con ese ID.
- Los ahorros son estimaciones basadas en supuestos, no mediciones reales.
