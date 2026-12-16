# 07 — Plan de pruebas

**Proyecto:** Bitácora Procesos — Analítica y Trazabilidad
**Versión:** 1.0.0
**Objetivo:** Verificar que los datos, los cálculos, la interfaz y la trazabilidad funcionan según los requisitos y son confiables para tomar decisiones.

---

## 1. Estrategia

| Nivel | Qué se prueba | Herramienta |
|---|---|---|
| **Datos** | Integridad, conteos, nulos, rangos, normalización. | `scripts/verify_data.py` |
| **Unitarias** | Funciones puras: normalización, clasificación, ahorro, priorización, CSV, IDs. | `app/tests/tests.html` |
| **Integración** | Carga de datos, filtros, render de vistas, CRUD, persistencia, import/export. | Navegador (manual/automatizable). |
| **UAT** | Casos reales con dueños de proceso y líderes. | Guion de aceptación. |
| **Accesibilidad** | Teclado, foco, etiquetas, contraste. | Revisión manual + axe DevTools (opcional). |
| **Rendimiento** | Carga y filtrado con el dataset completo local. | Cronómetro/Performance API. |
| **Seguridad** | XSS, CSV injection, importación inválida. | Casos dirigidos. |

> **Precondición:** las pruebas de datos, analítica y navegador requieren el dataset generado localmente (`python scripts/build_data.py`). Los archivos de `app/data/` y el mapa real de áreas no se versionan en el repositorio público; las verificaciones comparan contra la metadata generada en ese momento.

---

## 2. Casos de prueba

### CP-01 — Carga inicial

**Precondición:** `app/index.html` con datos generados.
**Pasos:** abrir en Chrome/Edge; esperar el panel.
**Esperado:**
- Se muestran todos los registros del dataset local.
- No hay errores en consola.
- El panel carga en ≤ 3 s.
- Los KPIs coinciden con `meta.json`.

### CP-02 — KPIs generales

**Pasos:** comparar tarjetas del panel con `meta.json`.
**Esperado:**
- Registros, horas, personas, áreas y ahorro/mes coinciden (±0,1 por redondeo).
- El % de horas por potencial suma 100%.

### CP-03 — Normalización de texto

**Entrada:** `"Revisión de correo _x000D_ del día"`.
**Esperado:** `"revision de correo del dia"` (sin tildes, sin `_x000D_`, espacios colapsados).

### CP-04 — Clasificación

| Entrada | Categoría esperada | Potencial |
|---|---|---|
| “Cuadre de caja y planilla” | Cuadre de caja | Alto |
| “Descargar reportes y consolidar” | Descarga y consolidación | Alto |
| “Reunión con el equipo” | Reuniones | Bajo |
| “Revisión de correos” | Revisión de correo | Medio |
| “Texto sin palabras clave” | Otros | Bajo |

**Esperado:** la primera regla que coincide gana; el fallback funciona.

### CP-05 — Filtros y búsqueda

**Pasos:** filtrar por un área del dataset local, potencial `Alto`, buscar “planilla”.
**Esperado:**
- La tabla solo muestra coincidencias.
- Los contadores se actualizan.
- Limpiar filtros restaura el total.
- No hay errores con tildes/mayúsculas.

### CP-06 — Exportación CSV

**Pasos:** filtrar, exportar, abrir en Excel.
**Esperado:**
- Una fila por registro filtrado.
- Columnas legibles.
- Acentos correctos.
- Celdas que inician con `=` se neutralizan con `'`.

### CP-07 — Procesos y personas

**Pasos:** abrir un proceso; revisar personas, acciones y subprocesos.
**Esperado:**
- La suma de registros del proceso coincide con el filtro del explorador.
- Las personas listadas son canónicas.
- El ahorro/mes coincide con la fórmula.
- Cada ejemplo de detalle indica persona, fecha/hora y duración; el hover/foco amplía el texto y “Ver registro” abre la ficha original.
- “Crear iniciativa” prellena los campos.

### CP-08 — Priorización

**Pasos:** cambiar pesos a 80/20 y luego 50/50.
**Esperado:**
- El orden y el score cambian.
- Los scores están entre 0 y 100.
- Los cuadrantes se recalculan.
- La fórmula visible coincide con el cálculo.

### CP-09 — Límites de priorización

**Entradas:** proceso con 0 horas, 1 registro, 1 persona.
**Esperado:**
- No hay `NaN`, `Infinity` ni división por cero.
- Score mínimo 0.

### CP-10 — Crear iniciativa

**Pasos:** desde un proceso, clic en “Crear iniciativa”; completar campos obligatorios; guardar.
**Esperado:**
- ID `INI-AAAA-NNN`.
- Aparece en el tablero.
- Historial con entrada de creación.
- Persistencia al recargar.
- Validación impide guardar sin nombre, área, dueño o analista.

### CP-11 — Editar iniciativa

**Pasos:** cambiar estado, prioridad, fecha y notas; guardar.
**Esperado:**
- Se actualiza la ficha.
- Cada campo modificado genera una entrada de historial.
- `actualizadoEn` cambia.
- No se puede editar el historial.

### CP-12 — Kanban y tabla

**Pasos:** cambiar de vista, filtrar, ordenar, mover una tarjeta.
**Esperado:**
- Ambos muestran las mismas iniciativas.
- El cambio de estado se refleja en la tabla.
- La tarjeta muestra alerta si la fecha está vencida.

### CP-13 — Historial

**Pasos:** crear, editar, cambiar estado, agregar nota, recargar.
**Esperado:**
- Entradas cronológicas.
- Usuario y fecha.
- Valores anterior/nuevo.
- No se pierde ninguna entrada.

### CP-14 — Notas y vencimientos

**Pasos:** agregar nota; crear iniciativa con fecha pasada.
**Esperado:**
- La nota aparece en el historial y en la ficha.
- La fecha vencida se marca visualmente.
- No se bloquea guardar, pero se advierte.

### CP-15 — Exportar/importar JSON

**Pasos:** exportar, borrar datos locales, importar.
**Esperado:**
- Se recuperan iniciativas, ajustes e historial.
- IDs únicos.
- Si el archivo es inválido, se muestra error y no se pierde el estado actual.

### CP-16 — Modo privacidad

**Pasos:** activar modo privacidad; navegar por todas las vistas.
**Esperado:**
- Los nombres se enmascaran.
- Las métricas no cambian.
- La preferencia persiste al recargar.
- Se puede desactivar.

### CP-17 — Calidad de datos

**Pasos:** abrir Calidad; comparar con `meta.json`.
**Esperado:**
- Muestra sin horas, >8 h, detalles cortos, duplicados, áreas sin mapear.
- Semáforo y recomendación.
- Usuarios activos por mes.

### CP-18 — Rendimiento

**Pasos:** medir carga y cambio de filtro en un equipo estándar.
**Esperado:**
- Carga ≤ 3 s.
- Filtro ≤ 300 ms.
- Sin bloqueos de UI perceptibles.

### CP-19 — Seguridad

**Pasos:** introducir en una nota `<img src=x onerror=alert(1)>`; exportar CSV con `=cmd`.
**Esperado:**
- El HTML se muestra como texto, no se ejecuta.
- El CSV neutraliza la fórmula.
- No hay errores de consola.

### CP-20 — Accesibilidad

**Pasos:** navegar solo con teclado; revisar foco; usar lector de pantalla básico.
**Esperado:**
- Todos los controles son alcanzables.
- El foco es visible.
- Los modales se cierran con Esc.
- Los gráficos tienen alternativa textual/tabla.

### CP-21 — Importación inválida

**Entradas:** JSON vacío, versión desconocida, iniciativa sin ID, IDs duplicados.
**Esperado:**
- Mensaje claro.
- No se modifica el estado.
- Se conserva el respaldo anterior.

### CP-22 — Vínculo proceso ↔ iniciativa

**Pasos:** crear una iniciativa desde un proceso; abrir su ficha; usar “Ver ficha del proceso”; volver a la iniciativa.
**Esperado:**
- La ficha de la iniciativa muestra categoría, área y métricas del proceso de origen.
- La ficha del proceso lista la iniciativa con dueño y estado.
- La navegación funciona en ambos sentidos sin cerrar el panel.
- Si el proceso ya no existe en el dataset, se usa `procesoSnapshot` y se informa la referencia guardada.
- Una iniciativa manual no muestra proceso y sigue siendo editable.

### CP-23 — Tipografía local offline

**Pasos:** abrir la app sin conexión y revisar títulos, cuerpo, cifras y tablas.
**Esperado:**
- Archivo se aplica a títulos/marca; Inter al texto y controles.
- Tildes, ñ y signos ¿¡ se ven correctamente.
- No hay solicitudes a dominios externos.
- Si una fuente no carga, se usa el respaldo del sistema sin romper el layout.

---

## 3. Datos de prueba

- **Fixture mínimo:** 5 registros con categorías y potenciales conocidos.
- **Fixture de borde:** 0 horas, 1 registro, 1 persona, texto vacío, texto con HTML.
- **Dataset real:** el generado localmente con el Excel fuente (no versionado).
- **Iniciativas:** 0, 1, 10 y 100 para probar rendimiento y paginación.

---

## 4. UAT — Guion con dueños de proceso

| Paso | Pregunta al usuario | Criterio |
|---|---|---|
| 1 | ¿El proceso y el área están bien identificados? | Sí/No + observación. |
| 2 | ¿Las personas listadas son quienes ejecutan? | Sí/No + ajuste. |
| 3 | ¿El ahorro estimado es razonable? | Rango aceptable. |
| 4 | ¿El esfuerzo y la solución son viables? | Comentario de Sistemas. |
| 5 | ¿El KPI actual/objetivo es medible? | Sí/No. |
| 6 | ¿La fecha compromiso es realista? | Sí/No. |
| 7 | ¿El historial refleja lo acordado? | Sí/No. |

**Cierre UAT:** el dueño firma (o confirma por correo) la ficha de la iniciativa.

---

## 5. Criterios de salida

- 100% de casos Must ejecutados.
- 0 defectos críticos abiertos.
- ≤ 2 defectos mayores con plan de mitigación.
- KPIs del panel coinciden con `meta.json`.
- Import/export probado con ida y vuelta.
- Manual de usuario actualizado.
- Respaldo JSON generado.

---

## 6. Registro de defectos

| Severidad | Definición | Tiempo objetivo |
|---|---|---|
| **Crítica** | Pérdida de datos, cálculo incorrecto grave, app no carga. | 24 h |
| **Mayor** | Función principal falla o bloquea al usuario. | 3 días |
| **Menor** | Error visual o texto. | 1 semana |
| **Trivial** | Mejora estética. | Backlog |

---

## 7. Evidencias

- Captura de `tests.html` con las 21 pruebas en verde.
- Salida de `verify_data.py` (37 comprobaciones).
- Salida de `smoke_test.js` (9 comprobaciones de analítica).
- `meta.json` con conteos.
- Capturas del panel, priorización y trazabilidad.
- Acta de UAT.
- Respaldo JSON de prueba.
