# 01 — Visión y alcance

**Proyecto:** Bitácora Procesos — Analítica y Trazabilidad
**Versión:** 1.0.0 (MVP)
**Fecha:** 2026-12-10
**Responsable:** Área de Sistemas / Analítica de datos
**Fuente:** `Bitacora Procesos.xlsx` — hoja `bitacora procesos`

---

## 1. Contexto

La organización registra la actividad diaria de su equipo en una bitácora de procesos. Cada registro indica:

- quién realizó la actividad;
- en qué área o proyecto;
- qué tipo de actividad y acción;
- el subproceso y una descripción libre;
- la duración y la fecha.

Las áreas y proyectos llegan escritos de múltiples formas (mayúsculas, espacios y nombres alternos), por lo que el pipeline los normaliza con un mapa local para poder compararlos. Las cifras exactas de volumen, horas y personas no se publican en el repositorio: se calculan localmente sobre el Excel fuente y se consultan en la aplicación.

La bitácora es valiosa, pero hoy se usa principalmente como control de diligenciamiento. No existe un sistema que:

1. consolide y limpie los datos de forma reproducible;
2. identifique procesos repetitivos y cuantifique su potencial;
3. priorice con un criterio transparente;
4. registre **quién es el dueño**, **quién ejecuta**, **en qué área se mejora** y **en qué estado va** cada iniciativa;
5. conserve la trazabilidad de decisiones, cambios y compromisos.

---

## 2. Problema

| Síntoma | Consecuencia |
|---|---|
| Datos en texto libre y hojas de cálculo | Análisis manual, lento y difícil de repetir. |
| Sin catálogo único de áreas/procesos | Múltiples variantes de escritura para un mismo proyecto; se pierde comparabilidad. |
| Sin priorización explícita | Se decide por intuición o por la iniciativa más visible. |
| Sin trazabilidad de iniciativas | No se sabe qué se aprobó, quién es responsable ni qué se cumplió. |
| Sin conexión entre dato y decisión | El análisis no se convierte en un plan de acción medible. |

---

## 3. Objetivo general

Convertir la bitácora de procesos en un **sistema de apoyo a la decisión** que permita analizar el tiempo invertido, identificar y priorizar oportunidades de automatización/sistematización y hacer seguimiento trazable a las iniciativas del área de Sistemas, con foco en procesos administrativos.

---

## 4. Objetivos específicos

1. **Consolidar y limpiar** la bitácora con un pipeline reproducible y documentado.
2. **Cuantificar** el tiempo, la frecuencia, las personas y las áreas involucradas por proceso.
3. **Clasificar** los registros por categoría de proceso y potencial de automatización, con reglas explícitas y auditables.
4. **Priorizar** oportunidades mediante un índice transparente de impacto y esfuerzo, ajustable por el analista.
5. **Registrar la trazabilidad** de cada iniciativa: proceso, área, personas, dueño, analista, estado, impacto, esfuerzo, KPI, riesgos, fechas e historial de cambios.
6. **Facilitar el levantamiento de procesos** con evidencia: descripciones repetidas, personas a entrevistar y áreas con mayor concentración.
7. **Dejar una base extensible** para una futura versión multiusuario con base de datos e integraciones.

---

## 5. Alcance

### 5.1 Incluido en el MVP

- Aplicación web **offline** (un solo archivo HTML + assets), sin servidor.
- Pipeline de datos en Python para transformar el `.xlsx` en un dataset limpio y reproducible.
- Panel con KPIs, hallazgos y visualizaciones.
- Explorador de registros con filtros, búsqueda, detalle y exportación CSV.
- Vista de procesos por **área + categoría** con métricas y personas.
- Modelo de priorización impacto/esfuerzo con pesos ajustables.
- Módulo de **trazabilidad** con:
  - creación, edición y eliminación de iniciativas;
  - estados y transiciones;
  - responsables (dueño del proceso, analista, sponsor);
  - impacto esperado, esfuerzo, complejidad, factibilidad;
  - KPI actual/objetivo, riesgos, dependencias y notas;
  - historial de cambios con fecha y usuario;
  - tablero Kanban y vista de tabla;
  - exportación/importación JSON y exportación CSV.
- Vista de personas con carga registrada y modo privacidad.
- Vista de calidad de datos y metodología.
- Documentación técnica y funcional.
- Pruebas unitarias en navegador y script de verificación de datos.

### 5.2 Fuera de alcance (por ahora)

- Backend, base de datos central y autenticación.
- Sincronización multiusuario en tiempo real.
- Integración automática con sistemas internos (ERP, gestor documental, correo).
- Extracción automática de la bitácora desde el formulario original.
- Cálculo de ahorro económico en pesos (se deja preparado el campo, pero no se asume costo/hora).
- Evaluación de desempeño individual. La carga por persona es una señal de levantamiento, **no un instrumento de evaluación**.
- Process mining avanzado o NLP generativo.
- Aplicación móvil nativa.

---

## 6. Interesados

| Interesado | Necesidad principal | Uso del sistema |
|---|---|---|
| **Área de Sistemas** | Priorizar y ejecutar automatizaciones con evidencia. | Panel, priorización, trazabilidad. |
| **Dueños de proceso** | Entender qué se va a cambiar y quién lo hace. | Ficha de iniciativa, métricas, historial. |
| **Líderes de área** | Ver carga, procesos críticos y compromisos. | Panel, personas, procesos. |
| **Analista de datos** | Reproducir el análisis y mantener la calidad. | Pipeline, calidad, documentación. |
| **Gerencia** | Ver avance, impacto y retorno esperado. | Tablero de iniciativas y KPIs. |
| **Talento humano** | Mejorar roles y cargas, sin evaluar personas. | Vista de personas (agregada). |

---

## 7. Métricas de éxito

| Métrica | Línea base | Meta MVP (3 meses) |
|---|---|---|
| Iniciativas registradas y con dueño | 0 | ≥ 10 |
| Iniciativas con KPI y fecha compromiso | 0 | ≥ 70% |
| Horas/mes de ahorro potencial priorizadas | 0 | ≥ 300 h/mes |
| Procesos con levantamiento documentado | 0 | ≥ 5 |
| Datos con área normalizada | Múltiples variantes sin unificar | 100% mapeado o marcado |
| Tiempo de generación del análisis | Manual | < 30 s con el pipeline |
| Satisfacción de dueños de proceso | — | ≥ 4/5 en UAT |

> Las metas de ahorro son **potenciales** hasta que se validen con medición antes/después.

---

## 8. Supuestos

- La bitácora es autodiligenciada y representa una aproximación del tiempo real.
- Las descripciones libres contienen suficiente información para clasificar y detectar patrones.
- Las áreas/proyectos pueden normalizarse con una tabla de mapeo mantenida por Sistemas.
- Los dueños de proceso están disponibles para validar oportunidades y comprometer fechas.
- El equipo de Sistemas usará la aplicación en un equipo con navegador moderno y Windows.
- No se requiere autenticación en el MVP porque el uso es local y controlado.

---

## 9. Restricciones

- El equipo de análisis cuenta con Python 3.11+ para ejecutar el pipeline; el producto entregable es HTML/CSS/JS puro y no requiere Python para operar.
- El archivo de origen puede cambiar de estructura; el pipeline debe fallar con un mensaje claro si no encuentra la hoja o las columnas.
- El navegador bloquea `fetch()` sobre `file://`; los datos deben cargarse como scripts JS.
- `localStorage` tiene límite de tamaño y no es multiusuario.
- Los nombres de personas son datos personales; se excluye la cédula y se ofrece modo privacidad.

---

## 10. Riesgos

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Datos autodiligenciados con errores u omisiones | Alta | Alto | Vista de calidad, reglas de validación, muestreo y validación con dueños. |
| Clasificación heurística imprecisa | Media | Medio | Reglas explícitas, revisión muestral, override manual en la iniciativa. |
| Baja participación en la bitácora | Media | Alto | Comunicación, catálogo cerrado, recordatorios y tablero de diligenciamiento. |
| Iniciativas sin dueño o sin fecha | Alta | Alto | Campos obligatorios y alertas de vencimiento. |
| Pérdida de datos locales | Media | Alto | Exportación JSON periódica y copia en carpeta de respaldo. |
| Scope creep | Media | Medio | MVP cerrado; mejoras a backlog fase 3/4. |
| Uso de la carga por persona como evaluación | Baja | Alto | Nota visible en la vista y en la documentación. |

---

## 11. Entregables

1. Documentación (visión, requerimientos, datos, metodología, arquitectura, trazabilidad, pruebas, manual, roadmap).
2. Pipeline de datos reproducible y verificable.
3. Aplicación offline con los ocho módulos.
4. Pruebas unitarias y de integridad.
5. Manual de usuario.
6. Backlog de evolución.

---

## 12. Fases

| Fase | Alcance | Estado |
|---|---|---|
| **0. Descubrimiento y documentación** | Entender datos, definir metodología y arquitectura. | Completada en este MVP. |
| **1. MVP offline** | Análisis + priorización + trazabilidad local. | En construcción. |
| **2. Piloto** | Validar con 2 áreas, medir antes/después, ajustar reglas. | Próxima. |
| **3. Multiusuario** | Backend, autenticación, base de datos, auditoría central. | Backlog. |
| **4. Integraciones** | Ingesta automática y conexión con aplicativos. | Backlog. |
| **5. Analítica avanzada** | Process mining, NLP, simulación. | Backlog. |
