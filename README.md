# Bitácora Procesos — Analítica y Trazabilidad

![Panel principal de Bitácora Procesos con datos ficticios de la plantilla: período analizado, registros, horas, ahorro estimado y horas por potencial de automatización](image.png)

*Panel principal de la aplicación offline con los datos ficticios de la plantilla de ejemplo: período analizado, indicadores clave y hallazgos del análisis.*

Aplicación web **offline** para convertir la bitácora de procesos en un sistema de decisión: análisis de tiempos, priorización de oportunidades de automatización y **trazabilidad de las iniciativas** que el área de Sistemas decide intervenir.

> **Repositorio público de código y documentación.** El Excel fuente y el dataset generado (`app/data/`) **no se incluyen**, porque contienen nombres reales de personas y detalle operativo confidencial. Para ejecutar la app, regenere el dataset localmente (ver [Regenerar los datos](#regenerar-los-datos)).
>
> Fuente de datos: `Bitacora Procesos.xlsx` (hoja `bitacora procesos`, no incluida).
> La aplicación no requiere servidor, instalación ni conexión a internet.

---

## ¿Qué resuelve?

La bitácora registra **qué hace cada persona, en qué área/proyecto y cuánto tarda**, pero por sí sola no responde:

- ¿Dónde se concentran las horas y las tareas repetitivas?
- ¿Qué procesos tienen mayor potencial de automatización?
- ¿Quién ejecuta el proceso y en qué área se mejora?
- ¿Qué iniciativas están priorizadas, en qué estado van y qué evidencia las respalda?
- ¿Qué se prometió, quién es responsable y cuándo se cierra?

Esta aplicación responde esas preguntas y añade un **registro de trazabilidad** con historial de cambios, responsables, estado, impacto esperado y fechas compromiso.

---

## Módulos

| Módulo | Para qué sirve |
|---|---|
| **Panel** | KPIs, hallazgos automáticos y distribución del tiempo por potencial, área, acción y mes. |
| **Explorador** | Consulta registro a registro con filtros, búsqueda, detalle y exportación CSV. |
| **Procesos** | Agrupa la operación por área + categoría de proceso; muestra horas, personas, frecuencia y ahorro potencial. |
| **Priorización** | Calcula un índice transparente de impacto/esfuerzo, matriz de cuadrantes y permite ajustar pesos. |
| **Trazabilidad** | Tablero Kanban y tabla de iniciativas: estado, dueño, analista, impacto, esfuerzo, KPI, riesgos, notas e historial. |
| **Personas** | Carga registrada por persona, área principal, procesos y potencial (con modo privacidad). |
| **Calidad** | Hallazgos de calidad, reglas de clasificación, supuestos y limitaciones. |
| **Documentación** | Índice de la documentación del proyecto y metodología resumida. |

---

## Inicio rápido

> **Antes de empezar:** en un clon nuevo del repositorio no existe `app/data/`. Coloque el Excel fuente confidencial y ejecute el pipeline (ver [Regenerar los datos](#regenerar-los-datos)); los archivos generados quedan ignorados por Git. Si faltan, la app muestra un aviso indicando cómo generarlos.

1. Abrir `app/index.html` con doble clic en **Chrome, Edge o Firefox**.
2. La aplicación carga los datos locales de `app/data/` (`registros.js` y `meta.js`).
3. Ir a **Trazabilidad** y usar **“Cargar oportunidades sugeridas”** para crear las primeras iniciativas a partir del análisis.
4. Registrar dueño, analista, estado y fecha compromiso.
5. Exportar el respaldo JSON desde **Trazabilidad → Exportar**.

> **No se necesita internet.** Las librerías de gráficos son propias (SVG/CSS) y las tipografías Archivo e Inter se incluyen localmente, sin dependencias externas.

---

## Formato del Excel de entrada

El pipeline espera un libro `.xlsx` con una hoja llamada **`bitacora procesos`** (en minúsculas; se puede cambiar con `--sheet`) y la **fila 1** con estos 14 encabezados escritos exactamente así (se distinguen mayúsculas, tildes y espacios):

| # | Encabezado exacto | Tipo / ejemplo | Uso en el pipeline |
|---:|---|---|---|
| 1 | `Cedula` | Texto o número (`00000000`) | Solo para canonizar personas; **no se guarda** en la salida. |
| 2 | `Nombre Completo` | Texto (`NOMBRE APELLIDO EJEMPLO`) | Nombre visible; se elige la variante canónica por cédula. |
| 3 | `Tipo registro` | `Tarea` o `Bloque` | Se conserva como `tipoRegistro`. |
| 4 | `Proyecto/Area` | Texto (`GC01 PROYECTO ALFA`) | Se normaliza con el mapa local `scripts/area-map.json` (no versionado; ver `scripts/area-map.example.json`); se conserva `areaOriginal`. |
| 5 | `Tipo Actividad` | Texto (`Gestion/Trabajo administrativo`) | Se normaliza a una de las 9 categorías. |
| 6 | `Accion de la Actividad` | Texto (`Gestionar`, `LLamar`) | Se normaliza (`LLamar` → `Llamar`, `Trascribir` → `Transcribir`). |
| 7 | `subproceso` | Texto (`Correos`, `Otros`) | Se conserva; vacío → `Sin subproceso`. |
| 8 | `Detalle` | Texto libre | Descripción limpia (máximo 4.000 caracteres). |
| 9 | `Duracion(min)` | Número (`30`) | **No se usa** para calcular; debe existir en el encabezado. La duración sale de `Tiempo final − Tiempo Inicio`. |
| 10 | `Tiempo Inicio` | Hora de Excel o texto `HH:MM` | Inicio; vacío → duración 0 y se marca `sinHoras`. |
| 11 | `Tiempo final` | Hora de Excel o texto `HH:MM` | Fin; si es menor que el inicio, la duración se limita a 0. |
| 12 | `ID Entrada` | Entero (`79521`) | Identificador del registro. |
| 13 | `Fecha entrada` | Fecha de Excel, serial o texto | Se convierte a `YYYY-MM-DD`. |
| 14 | `Fecha de actualización` | Fecha/hora de Excel | **No se usa**; debe existir en el encabezado. |

- Si falta la hoja o alguna de las 14 columnas, el pipeline se detiene con un error indicando qué falta.
- Las columnas adicionales se ignoran. Las filas vacías o incompletas **no se eliminan**: se procesan con valores por defecto y se reflejan en **Calidad**; conviene limpiarlas antes de generar.
- Los valores de ejemplo son ficticios. Diccionario completo, conversiones y reglas de calidad: [03 — Diccionario de datos](docs/03-diccionario-de-datos.md#2-campos-de-origen).
- Qué datos usa el análisis y qué ajustar si el formato cambia en el futuro: [10 — Formato de entrada y adaptación](docs/10-formato-de-entrada-y-adaptacion.md).
- Plantilla lista para copiar y llenar, con la hoja, los 14 encabezados y 8 filas ficticias: [`docs/plantilla-bitacora-ejemplo.xlsx`](docs/plantilla-bitacora-ejemplo.xlsx) (incluye hoja `Instrucciones`). Para probarla sin reemplazar el dataset local, use `--area-map scripts/area-map.example.json --output` hacia una carpeta fuera del repositorio.
- El **mapa real de áreas** (`scripts/area-map.json`) es local y está en `.gitignore`: contiene nombres reales de proyectos y variantes de escritura. El repositorio solo incluye [`scripts/area-map.example.json`](scripts/area-map.example.json) con áreas ficticias.

---

## Regenerar los datos

Los archivos de `app/data/` son salidas del pipeline y están en `.gitignore`; **no se versionan**.

1. Si es la primera vez, copiar `scripts/area-map.example.json` a `scripts/area-map.json` y reemplazarlo por el mapa real de sus áreas. Ese archivo es local y está en `.gitignore`: no subirlo al repositorio.
2. Colocar el Excel fuente `Bitacora Procesos.xlsx` en la carpeta padre del repositorio, o indicar su ruta con `--source`. Debe cumplir el [formato descrito arriba](#formato-del-excel-de-entrada).
3. Desde la raíz del repositorio, ejecutar:

```bash
python scripts/build_data.py
# O bien, si el Excel está en otra ruta:
python scripts/build_data.py --source "ruta/Bitacora Procesos.xlsx"
# Si la hoja tiene otro nombre:
python scripts/build_data.py --sheet "nombre de la hoja"
# Para probar la plantilla ficticia sin tocar sus datos reales:
python scripts/build_data.py --source "docs/plantilla-bitacora-ejemplo.xlsx" --area-map "scripts/area-map.example.json" --output "ruta/fuera-del-repositorio"
```

Requisitos: Python 3.11+ con `pandas` y `openpyxl` (`pip install -r scripts/requirements.txt`).

El script:

1. Lee el `.xlsx` de origen (`Bitacora Procesos.xlsx`), hoja `bitacora procesos`.
2. Limpia textos, fechas, horas y duraciones.
3. Normaliza áreas con `scripts/area-map.json` (o `--area-map`), tipos, acciones y subprocesos.
4. Canoniza personas por cédula (la cédula **no** se escribe en la salida).
5. Genera `app/data/registros.js`, `app/data/meta.js` y `app/data/meta.json`.
6. Imprime un resumen de control.

Para verificar la integridad del dataset generado:

```bash
python scripts/verify_data.py
```

Para una verificación rápida de la analítica (sin navegador):

```bash
node scripts/smoke_test.js
```

Pruebas de datos, analítica, privacidad y persistencia en el navegador: abrir `app/tests/tests.html` con doble clic (21 pruebas, sin servidor).

> Las tres verificaciones requieren el dataset generado localmente. Sus conteos esperados corresponden a la versión actual del Excel fuente.

---

## Estructura del proyecto

```
bitacora-procesos/
├── .gitignore                   # Excluye datos generados, Excel (salvo la plantilla), mapa real de áreas y respaldos
├── app/
│   ├── index.html              # Aplicación (abrir con doble clic)
│   ├── assets/
│   │   ├── css/
│   │   │   ├── app.css          # Base, shell, tablas, formularios
│   │   │   └── views.css        # Vistas, kanban, gráficos, responsive
│   │   ├── fonts/                # Archivo e Inter (WOFF2 + licencias OFL)
│   │   └── js/
│   │       ├── config.js        # Constantes, categorías, supuestos
│   │       ├── utils.js         # Formato, escape, CSV, fechas
│   │       ├── analytics.js     # Clasificación, agregaciones, priorización
│   │       ├── storage.js       # Persistencia local + auditoría
│   │       ├── charts.js        # Gráficos SVG/CSS sin dependencias
│   │       ├── components.js    # UI reutilizable
│   │       ├── views-core.js    # Helpers, fichas y formularios compartidos
│   │       ├── views-*.js       # Una vista por módulo
│   │       └── app.js           # Router, estado y arranque
│   ├── data/                    # Generado localmente (ignorado por Git; no editar a mano)
│   └── tests/
│       ├── tests.html           # Pruebas en el navegador (doble clic)
│       └── tests.js
├── docs/                        # Documentación funcional y técnica + ADR + plantilla de ejemplo (.xlsx)
├── image.png                    # Captura del panel con datos ficticios para este README
├── scripts/
│   ├── build_data.py           # Pipeline de datos (Python + pandas)
│   ├── verify_data.py          # Verificación de integridad vs. metadata
│   ├── smoke_test.js           # Smoke test de la analítica en Node
│   ├── requirements.txt        # Dependencias del pipeline
│   └── area-map.example.json   # Mapa ficticio de ejemplo (el mapa real, area-map.json, es local y no se versiona)
└── README.md
```

---

## Documentación

| Documento | Contenido |
|---|---|
| [01 — Visión y alcance](docs/01-vision-y-alcance.md) | Problema, objetivos, alcance, interesados, riesgos y métricas de éxito. |
| [02 — Requerimientos](docs/02-requerimientos.md) | Historias de usuario, requisitos funcionales/no funcionales y criterios de aceptación. |
| [03 — Diccionario de datos](docs/03-diccionario-de-datos.md) | Campos, tipos, normalización, calidad y privacidad. |
| [04 — Metodología analítica](docs/04-metodologia-analitica.md) | KPIs, reglas de clasificación, supuestos de ahorro y modelo de priorización. |
| [05 — Arquitectura](docs/05-arquitectura.md) | Diseño de la solución, componentes, flujo de datos y decisiones técnicas. |
| [06 — Modelo de trazabilidad](docs/06-modelo-de-trazabilidad.md) | Entidades, estados, campos, historial y gobierno del dato. |
| [07 — Plan de pruebas](docs/07-plan-de-pruebas.md) | Estrategia, casos de prueba, UAT y criterios de aceptación. |
| [08 — Manual de usuario](docs/08-manual-de-usuario.md) | Uso paso a paso de cada módulo. |
| [09 — Roadmap y backlog](docs/09-roadmap-y-backlog.md) | Fases, backlog priorizado, riesgos y evolución. |
| [10 — Formato de entrada y adaptación](docs/10-formato-de-entrada-y-adaptacion.md) | Columnas exactas del Excel, qué datos usa el análisis y cómo adaptar el pipeline si el formato cambia. |
| [`plantilla-bitacora-ejemplo.xlsx`](docs/plantilla-bitacora-ejemplo.xlsx) | Plantilla `.xlsx` con la hoja, los 14 encabezados, 8 filas ficticias y hoja de instrucciones. |
| [ADR-001](docs/adr/ADR-001-spa-offline.md) | Aplicación estática offline para compatibilidad con `file://`. |
| [ADR-002](docs/adr/ADR-002-datos-embebidos.md) | Datos embebidos como JS para evitar CORS. |
| [ADR-003](docs/adr/ADR-003-localstorage-trazabilidad.md) | Persistencia local y exportación/importación como respaldo. |
| [ADR-004](docs/adr/ADR-004-clasificacion-heuristica.md) | Clasificación heurística configurable y validación humana. |

---

## Privacidad y seguridad

- **Este repositorio no contiene datos reales de la bitácora ni del negocio**: no incluye el Excel fuente, ni los archivos generados en `app/data/`, ni el mapa real de áreas (`scripts/area-map.json`), todos ignorados por `.gitignore`. Los documentos, la plantilla y el mapa de ejemplo usan datos y áreas ficticias; tampoco se publican métricas operativas exactas del dataset.
- La aplicación **no envía datos a ningún servidor**.
- No se incluye la cédula en el conjunto de datos de la aplicación; se usa el nombre para identificar a la persona que ejecuta el proceso.
- Existe un **modo privacidad** que enmascara los nombres en las vistas.
- La trazabilidad se guarda en `localStorage` del navegador; **no se sincroniza entre equipos**. Para respaldo o trabajo en equipo, exportar/importar JSON.
- Todo texto se escapa antes de renderizarse para prevenir XSS.
- Las exportaciones CSV neutralizan fórmulas maliciosas (`=`, `+`, `-`, `@`).

> Para uso multiusuario, autenticación, base de datos central y auditoría corporativa, ver la fase 3 del [roadmap](docs/09-roadmap-y-backlog.md).

---

## Estado del proyecto

**Versión 1.0.0 — MVP offline**

- [x] Documentación de visión, requerimientos, datos, metodología, arquitectura y pruebas.
- [x] Pipeline de datos reproducible.
- [x] Panel, explorador, procesos, priorización, personas y calidad.
- [x] Trazabilidad con historial, exportación/importación y respaldo local.
- [x] Pruebas unitarias en navegador.
- [x] Control de versiones con Git y publicación en GitHub (solo código y documentación).
- [ ] Backend multiusuario y autenticación (fase 3).
- [ ] Integración automática con sistemas internos (ERP, gestor documental, correo) (fase 4).

---

## Licencia y uso

- El código y la documentación se publican con fines de consulta y referencia; no se otorga una licencia explícita de reutilización. Para otros usos, contactar al autor.
- Los datos de la bitácora (Excel fuente, datasets generados y exportaciones) no forman parte del repositorio y son confidenciales de la empresa.
- Las tipografías **Archivo** e **Inter** se incluyen bajo SIL Open Font License 1.1 (ver `app/assets/fonts/OFL-*.txt`).
