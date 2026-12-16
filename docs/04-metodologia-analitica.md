# 04 — Metodología analítica

**Proyecto:** Bitácora Procesos — Analítica y Trazabilidad
**Enfoque:** Analítica descriptiva → diagnóstica → prescriptiva, con validación humana.

---

## 1. Principios

1. **Transparencia:** toda métrica tiene fórmula, fuente y supuesto documentado.
2. **Reproducibilidad:** el pipeline transforma el `.xlsx` en el mismo dataset cada vez.
3. **Trazabilidad:** cada oportunidad se conecta con datos, personas, área, iniciativa e historial.
4. **Humildad estadística:** los ahorros son estimaciones; se validan con dueños de proceso y medición antes/después.
5. **Privacidad:** se excluye la cédula y se ofrece modo privacidad.
6. **Acción:** el análisis debe terminar en una iniciativa con dueño, estado y fecha.

---

## 2. Unidad de análisis

| Nivel | Definición | Uso |
|---|---|---|
| **Registro** | Una fila de la bitácora. | Explorador, calidad, evidencia. |
| **Proceso analítico** | Agrupación por `área normalizada + categoría de proceso`. | Vista Procesos, priorización, iniciativas. |
| **Categoría de proceso** | Clasificación temática derivada del detalle (12 categorías + Otros). | Comparar tipos de trabajo. |
| **Área / proyecto** | Área normalizada según el mapa local de áreas. | Responsabilidad y foco. |
| **Persona canónica** | Persona por cédula, con nombre unificado; si no hay cédula, por nombre normalizado. | Quién ejecuta el proceso. |
| **Iniciativa** | Proyecto de mejora con trazabilidad. | Seguimiento y gobierno. |

> Un “proceso” analítico no reemplaza el proceso de negocio formal. Es una **unidad de priorización** que el analista valida y puede renombrar al crear la iniciativa.

---

## 3. KPIs y fórmulas

### 3.1 Tiempo

| KPI | Fórmula | Nota |
|---|---|---|
| Horas del registro | `(horaFin − horaInicio) × 24` | Si falta una hora, 0. |
| Horas totales | `Σ horas` | Sobre el dataset local. |
| Horas del proceso | `Σ horas` de sus registros. | |
| Horas/mes del proceso | `horas / mesesPeriodo` | `mesesPeriodo = días cubiertos / 30,4375`. |
| Duración promedio | `horas × 60 / registros` | En minutos. |
| Mediana | Percentil 50 de duraciones. | Se calcula sobre el dataset local. |
| Percentil 90 | Percentil 90. | Se calcula sobre el dataset local. |
| Percentil 99 | Percentil 99. | Se calcula sobre el dataset local. |

### 3.2 Frecuencia y cobertura

| KPI | Fórmula |
|---|---|
| Frecuencia | `n registros` del proceso. |
| Personas involucradas | `n personas canónicas distintas`. |
| Áreas involucradas | `n áreas normalizadas distintas`. |
| Días con actividad | `n fechas distintas`. |
| Tasa de repetición | `registros / días con actividad`. |
| Registros por persona | `registros / personas`. |

### 3.3 Potencial y ahorro

| KPI | Fórmula |
|---|---|
| Horas de potencial Alto | `Σ horas` donde `potencial = Alto`. |
| % Alto | `horas Alto / horas totales`. |
| Ahorro del periodo | `Σ (horas_registro × pctAhorro_categoría / 100)`. |
| Ahorro mensual | `ahorroPeriodo / mesesPeriodo`. |
| FTE equivalente | `ahorroMensual / 168`. |
| Ahorro por persona | `ahorroMensual / personas`. |

**Supuesto de jornada:** 168 h/persona-mes (8 h × 21 días). Es configurable en la documentación y en futuras versiones.

### 3.4 Calidad

| KPI | Fórmula |
|---|---|
| % sin horas | `registros sin inicio/fin / total`. |
| % > 8 h | `registros con horas > 8 / total`. |
| % detalle corto | `registros con detalle < 15 caracteres / total`. |
| % duplicados | `duplicados exactos / total`. |
| % áreas sin mapear | `registros con área no mapeada / total`. |
| Usuarios activos/mes | Personas canónicas distintas con al menos un registro en el mes. |

---

## 4. Clasificación de procesos

### 4.1 Reglas

Se aplican en orden sobre el texto normalizado del `Detalle` (sin tildes, minúsculas). Gana la primera coincidencia. Si ninguna aplica, se usa el mapeo por acción/tipo.

| # | Categoría | Potencial | % ahorro base | Palabras clave (regex) |
|---:|---|---|---:|---|
| 1 | Reuniones, capacitación y traslados | Bajo | 0% | `reunion|capacitacion|pausa activa|desplazamiento|traslado|induccion|socializacion|comite` |
| 2 | Cuadre de caja, planillas y conciliación de pagos | Alto | 35% | `cuadre|planilla|consignacion|conciliacion|arqueo|comprobante` |
| 3 | Descarga y consolidación de reportes | Alto | 50% | `descarg|consolid|cargue|cargar en|extraer|extraccion|cruzar|cruce` |
| 4 | Generación y envío de reportes/informes | Alto | 60% | `reporte|informe|indicador|tabular|tabulacion|cierre del dia|produccion consolidada` |
| 5 | Cotización, facturación y liquidación de nómina | Alto | 30% | `cotiz|factura|facturacion|presupuesto|liquidacion|liquidar|nomina|prenomina|novedades de` |
| 6 | Digitación, transcripción y registro de datos | Alto | 40% | `digita|transcrib|transcrip|registro|registrar|ingreso de|ingresar|diligenci|creacion de|crear|actualizacion|actualizar|alimentar|bitacora` |
| 7 | Impresión y organización de documentos/archivo | Medio | 25% | `impresion|imprimir|escane|archivo fisico|archivar|carpeta|radicar|radicacion` |
| 8 | Asignación y programación de órdenes/rutas | Medio | 20% | `asignacion|asignar|programacion|programar|routing|reasign` |
| 9 | Atención de llamadas y consultas (gestores/usuarios/técnicos) | Medio | 15% | `llamad|atencion|atender|consulta|pqr` |
| 10 | Revisión de correo y comunicaciones | Medio | 10% | `correo|e-mail|email|wasap|whatsapp|mensaje|notificacion|notificar|comunicado` |
| 11 | Auditoría, verificación y control de calidad | Medio | 15% | `auditor|verificacion|verificar|validacion|validar|revision|revisar|control|legalizacion|inconsisten|seguimiento|monitoreo` |
| 12 | Análisis y gestión operativa (juicio experto) | Bajo | 5% | `analis|analiz|gestion|gestionar|planeacion|estrateg|supervis|coordin|desarroll|apoyo|solicitud|requerimiento|visita|inspeccion|campo` |
| 13 | Otros / sin clasificar | Bajo | 0% | Sin coincidencia. |

### 4.2 Fallback por acción

Si el detalle no coincide con ninguna regla:

| Acción | Categoría | Potencial | % |
|---|---|---|---:|
| Digitar, Transcribir, Tabular | Digitación | Alto | 40 |
| Extraer, Descargar | Descarga y consolidación | Alto | 50 |
| Informar, Enviar, Redactar | Generación y envío | Alto | 60 |
| Cotizar | Cotización | Alto | 30 |
| Llamar | Atención de llamadas | Medio | 15 |
| Asignar, Organizar | Asignación y programación | Medio | 20 |
| Reunir | Reuniones | Bajo | 0 |
| Analizar, Gestionar, Desarrollar | Análisis y gestión | Bajo | 5 |
| Otra | Otros | Bajo | 0 |

### 4.3 Advertencias

- La clasificación es **heurística**, no una verdad de negocio.
- Un detalle puede contener varias actividades; se clasifica por la primera regla.
- Los porcentajes de ahorro son **supuestos de referencia**, no mediciones.
- El analista puede cambiar la categoría al crear/editar una iniciativa; ese cambio queda en el historial.
- La vista **Calidad** muestra el número de registros sin clasificar y permite revisar ejemplos.

---

## 5. Modelo de priorización

### 5.1 Impacto (0–100)

Para cada proceso `p`:

```
impacto(p) =
    0,50 × percentil(ahorroMes(p))
  + 0,20 × percentil(frecuencia(p))
  + 0,15 × percentil(personas(p))
  + 0,15 × potencialScore(p)
```

Donde:

- `percentil(v)` = porcentaje de procesos con valor ≤ `v` (si todos son iguales, 50).
- `potencialScore`: Alto = 100, Medio = 60, Bajo = 20.
- `ahorroMes` = ahorro mensual estimado.
- `frecuencia` = número de registros.
- `personas` = personas canónicas distintas.

### 5.2 Esfuerzo (0–100)

Se asigna un esfuerzo base por categoría. Es una estimación inicial para discutir, no una medición:

| Categoría | Esfuerzo |
|---|---:|
| Revisión de correo y comunicaciones | 20 |
| Generación y envío de reportes/informes | 35 |
| Digitación, transcripción y registro | 40 |
| Descarga y consolidación de reportes | 45 |
| Impresión y organización de documentos | 45 |
| Cotización, facturación y nómina | 50 |
| Cuadre de caja, planillas y conciliación | 55 |
| Auditoría, verificación y control | 55 |
| Asignación y programación de órdenes/rutas | 65 |
| Atención de llamadas y consultas | 70 |
| Análisis y gestión operativa | 80 |
| Reuniones, capacitación y traslados | 95 |
| Otros / sin clasificar | 90 |

El analista puede ajustar el esfuerzo en la ficha de la iniciativa (`Bajo`, `Medio`, `Alto`).

### 5.3 Prioridad

```
prioridad(p) = pesoImpacto × impacto(p) + pesoEsfuerzo × (100 − esfuerzo(p))
```

- Por defecto: `pesoImpacto = 0,65`, `pesoEsfuerzo = 0,35`.
- Los pesos son ajustables en la vista **Priorización**; la suma siempre es 100%.
- Resultado entre 0 y 100. Mayor = más prioritario.

### 5.4 Cuadrantes

| Impacto | Esfuerzo | Cuadrante | Acción sugerida |
|---|---|---|---|
| ≥ 50 | < 50 | **Quick win** | Ejecutar primero; bajo esfuerzo y alto impacto. |
| ≥ 50 | ≥ 50 | **Estratégico** | Planificar con patrocinio y fases. |
| < 50 | < 50 | **Relleno** | Hacer si hay capacidad; impacto limitado. |
| < 50 | ≥ 50 | **Cuestionable** | No priorizar; revisar si el problema está bien definido. |

### 5.5 Ejemplo

Un proceso con:
- ahorro/mes en percentil 90 → 90 × 0,50 = 45
- frecuencia en percentil 70 → 70 × 0,20 = 14
- personas en percentil 60 → 60 × 0,15 = 9
- potencial Alto → 100 × 0,15 = 15

Impacto = 83. Si el esfuerzo es 45:
Prioridad = 0,65 × 83 + 0,35 × 55 = **73,2**.

---

## 6. Análisis de tareas repetitivas

1. Se normaliza el detalle: minúsculas, sin tildes, sin `_x000D_`, sin puntuación, espacios colapsados, primeros 120 caracteres como clave.
2. Se agrupan los registros por clave.
3. Se conservan grupos con `n ≥ 5`.
4. Se calcula: frecuencia, personas, áreas, horas totales, horas por ejecución y ahorro estimado.
5. Se ordena por horas totales.

**Uso:** identificar rutinas diarias copiadas y pegadas, candidatas a estandarización o automatización. No sustituye el levantamiento con el dueño.

---

## 7. Análisis por persona y área

- **Persona:** registros, horas, % alto potencial, ahorro/mes, área principal, categoría y acción principales.
- **Área:** registros, horas, % alto, ahorro/mes, FTE, personas, acciones y categorías principales.
- **Regla de interpretación:** la carga es **autoreportada** y puede incluir cargas retroactivas. No es una evaluación de desempeño.
- **Privacidad:** el modo privacidad enmascara nombres; las métricas agregadas se mantienen.

---

## 8. Umbrales de calidad

| Indicador | Verde | Amarillo | Rojo |
|---|---|---|---|
| Sin horas | < 0,5% | 0,5–2% | > 2% |
| Duración > 8 h | < 2% | 2–5% | > 5% |
| Detalle < 15 caracteres | < 2% | 2–5% | > 5% |
| Duplicados | < 0,5% | 0,5–2% | > 2% |
| Áreas sin mapear | 0% | < 1% | ≥ 1% |

La vista **Calidad** muestra el semáforo y la recomendación.

---

## 9. Validación y medición

### 9.1 Antes de comprometer un ahorro

1. Entrevistar al dueño del proceso y a las personas que lo ejecutan.
2. Documentar el flujo actual (pasos, entradas, salidas, sistemas).
3. Medir una muestra de ejecuciones reales (no solo la bitácora).
4. Validar la categoría y el % de ahorro con el dueño.
5. Estimar esfuerzo con Sistemas (semanas/persona, dependencias).
6. Definir KPI actual y objetivo.

### 9.2 Después de implementar

1. Medir el mismo KPI durante al menos 4 semanas.
2. Comparar antes/después con la misma definición.
3. Ajustar el ahorro real vs. estimado.
4. Registrar el resultado en la iniciativa y cerrar o escalar.

### 9.3 Muestreo recomendado

- 10 registros por categoría de proceso.
- 5 personas por área priorizada.
- 3 procesos por área con mayor ahorro.
- Revisión trimestral del mapa de áreas y reglas.

---

## 10. Supuestos y limitaciones

- `mesesPeriodo` se calcula con el rango de fechas (`días cubiertos / 30,4375`); si la bitácora cubre otro periodo, el pipeline lo recalcula.
- La jornada de 168 h/mes es un supuesto; ajustar si la empresa trabaja otra jornada.
- No se incluye costo/hora; el campo queda preparado para una fase posterior.
- Los porcentajes de ahorro son juicios de referencia; no son una promesa.
- La clasificación por palabras clave puede confundir actividades mixtas.
- La caída de participación en los últimos meses puede subestimar el tiempo real.
- La app no reemplaza un estudio de tiempos formal.

---

## 11. Referencias internas

- Reglas: `app/assets/js/config.js`. Mapa de ejemplo: [`scripts/area-map.example.json`](../scripts/area-map.example.json); el mapa real (`scripts/area-map.json`) es local y no se versiona.
- Cálculos: `app/assets/js/analytics.js`.
- Pruebas: `app/tests/tests.html`.
- Documento base del análisis: material interno de soporte (no incluido en el repositorio).
