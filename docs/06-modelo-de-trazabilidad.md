# 06 — Modelo de trazabilidad

**Proyecto:** Bitácora Procesos — Analítica y Trazabilidad
**Módulo:** Trazabilidad de procesos clave a intervenir
**Persistencia:** `localStorage` (MVP) + exportación/importación JSON

---

## 1. Propósito

La trazabilidad responde, para cada proceso que Sistemas decide intervenir:

- **Qué** proceso se mejora y por qué.
- **Quién** lo ejecuta hoy y **quién** es el dueño.
- **En qué área o proyecto** se produce la mejora.
- **Qué** solución se propone y **cuánto** impacto/esfuerzo tiene.
- **En qué estado** va, con **qué compromisos** y **qué evidencia**.
- **Qué cambió**, cuándo y quién lo cambió.

Sin trazabilidad, el análisis se queda en un tablero. Con trazabilidad, se convierte en un plan de acción auditable.

---

## 2. Entidades

```mermaid
erDiagram
    AREA ||--o{ PROCESO : contiene
    PROCESO ||--o{ REGISTRO : evidencia
    PROCESO ||--o{ INICIATIVA : origina
    PERSONA ||--o{ REGISTRO : ejecuta
    PERSONA ||--o{ INICIATIVA : owner
    INICIATIVA ||--o{ HISTORIAL : registra
    INICIATIVA ||--o{ COMPROMISO : tiene
    INICIATIVA ||--o{ KPI : mide
```

| Entidad | Descripción | Fuente |
|---|---|---|
| **Área** | Área/proyecto normalizado. | Bitácora + mapa. |
| **Proceso** | Agrupación `área + categoría`. | Analítica. |
| **Registro** | Evidencia de tiempo/actividad. | Bitácora. |
| **Persona** | Quien ejecuta o es dueño. | Bitácora (nombre canónico). |
| **Iniciativa** | Unidad de mejora trazable. | Usuario. |
| **Historial** | Cambios y notas inmutables. | Usuario/sistema. |
| **Compromiso** | Fecha, responsable, estado. | Usuario. |
| **KPI** | Métrica actual/objetivo. | Usuario. |

---

## 3. Entidad `Iniciativa`

### 3.1 Campos

| Campo | Tipo | Obligatorio | Descripción | Ejemplo |
|---|---|---:|---|---|
| `id` | Texto | Sí | ID único. | `INI-2026-001` |
| `nombre` | Texto | Sí | Nombre corto de la iniciativa. | Automatizar consolidación de reportes |
| `descripcion` | Texto | Sí | Problema y alcance. | Hoy se descargan y cruzan 3 archivos manualmente... |
| `area` | Texto | Sí | Área/proyecto donde se mejora. | GC01 PROYECTO ALFA |
| `categoria` | Texto | Sí | Categoría de proceso. | Descarga y consolidación de reportes |
| `accion` | Texto | No | Acción principal. | Extraer |
| `subproceso` | Texto | No | Subproceso. | Archivos |
| `personasInvolucradas` | Array | No | Quienes ejecutan hoy. | `["NOMBRE APELLIDO EJEMPLO"]` |
| `duenoProceso` | Texto | Sí | Responsable del proceso de negocio. | Coordinador del proceso |
| `analistaResponsable` | Texto | Sí | Líder técnico/funcional en Sistemas. | Ana Pérez |
| `sponsor` | Texto | No | Patrocinador. | Gerencia de Operaciones |
| `estado` | Enum | Sí | Estado del ciclo de vida. | `En análisis` |
| `prioridad` | Enum | No | Calculada/Alta/Media/Baja. | `Alta` |
| `impacto` | Objeto | No | Métricas de impacto. | `{ horasMes, ahorroHorasMes, fte, personas }` |
| `esfuerzo` | Enum | No | Bajo/Medio/Alto. | `Medio` |
| `complejidadTecnica` | Enum | No | Baja/Media/Alta. | `Media` |
| `factibilidadDatos` | Enum | No | Baja/Media/Alta. | `Alta` |
| `solucionPropuesta` | Texto | No | Enfoque técnico. | ETL programado + tablero |
| `tecnologias` | Array | No | Herramientas. | `["Power Query", "Power BI"]` |
| `kpiActual` | Texto | No | Línea base. | 12 h/semana de consolidación |
| `kpiObjetivo` | Texto | No | Meta. | 2 h/semana |
| `fechaIdentificacion` | Fecha | Sí | Alta. | `2026-12-10` |
| `fechaCompromiso` | Fecha | No | Compromiso de entrega/piloto. | `2027-02-28` |
| `fechaCierre` | Fecha | No | Cierre real. | `2027-03-15` |
| `riesgos` | Texto | No | Riesgos/dependencias. | Acceso a API pendiente |
| `notas` | Texto | No | Notas generales. | Revisar con TI el SFTP |
| `procesosRelacionados` | Array | No | Otros procesos cubiertos. | `["Generación y envío de reportes"]` |
| `origenProceso` | Texto | No | ID del proceso analítico que origina la mejora (`área||categoría`). | `GC01 PROYECTO ALFA||reportes` |
| `procesoSnapshot` | Objeto | No | Resumen congelado del proceso de origen para conservar contexto si cambia el dataset. | `{ categoria, area, horasMes, ahorroMes, prioridad }` |
| `historial` | Array | Sí | Cambios inmutables. | Ver 3.3. |
| `creadoEn` | Fecha-hora | Sí | Alta. | `2026-12-10T09:00:00` |
| `actualizadoEn` | Fecha-hora | Sí | Último cambio. | `2026-12-11T10:30:00` |

### 3.2 Ejemplo

```json
{
  "id": "INI-2026-001",
  "nombre": "Automatizar consolidación de reportes",
  "descripcion": "Descarga manual de tres archivos, cruce en Excel y envío por correo.",
  "area": "GC01 PROYECTO ALFA",
  "categoria": "Descarga y consolidación de reportes",
  "accion": "Extraer",
  "subproceso": "Archivos",
  "personasInvolucradas": ["NOMBRE APELLIDO EJEMPLO"],
  "duenoProceso": "Coordinador del proceso",
  "analistaResponsable": "Analista de Sistemas",
  "sponsor": "Gerencia de Operaciones",
  "estado": "En análisis",
  "prioridad": "Alta",
  "impacto": {
    "horasMes": 120,
    "ahorroHorasMes": 60,
    "fte": 0.36,
    "personas": 2
  },
  "esfuerzo": "Medio",
  "complejidadTecnica": "Media",
  "factibilidadDatos": "Alta",
  "solucionPropuesta": "ETL programado con Power Query + tablero y envío automático.",
  "tecnologias": ["Power Query", "Power BI", "Power Automate"],
  "kpiActual": "12 h/semana de consolidación",
  "kpiObjetivo": "2 h/semana",
  "fechaIdentificacion": "2026-12-10",
  "fechaCompromiso": "2027-02-28",
  "fechaCierre": null,
  "riesgos": "Acceso a SFTP pendiente.",
  "notas": "Validar con el dueño antes de comprometer ahorro.",
  "procesosRelacionados": ["Generación y envío de reportes/informes"],
  "origenProceso": "GC01 PROYECTO ALFA||reportes",
  "procesoSnapshot": {
    "categoria": "Descarga y consolidación de reportes",
    "area": "GC01 PROYECTO ALFA",
    "horasMes": 120,
    "ahorroMes": 60,
    "prioridad": 84.8
  },
  "historial": [],
  "creadoEn": "2026-12-10T09:00:00",
  "actualizadoEn": "2026-12-10T09:00:00"
}
```

### 3.3 Historial

Cada entrada es inmutable y tiene:

```json
{
  "fecha": "2026-12-10T09:05:00",
  "usuario": "Analista",
  "tipo": "creacion | cambio | estado | nota | importacion | eliminacion",
  "campo": "estado",
  "anterior": "Identificado",
  "nuevo": "En análisis",
  "detalle": "Se validó con el dueño del proceso."
}
```

Reglas:
- No se edita ni se borra una entrada.
- Un cambio de estado siempre genera entrada.
- Una nota se agrega al final; no sobrescribe.
- La eliminación se registra en el historial global de la sesión (toast/confirmación) y en el respaldo, no en una entidad borrada.

### 3.4 Vínculo con el proceso de origen

- Al crear una iniciativa desde **Procesos**, **Priorización** o las oportunidades sugeridas, se guarda `origenProceso` con el ID del proceso analítico.
- `procesoSnapshot` conserva categoría, área, registros, horas/mes, ahorro/mes, prioridad y personas al momento de crear la iniciativa. Sirve de respaldo si el dataset se regenera o el proceso desaparece.
- La ficha de la iniciativa muestra una tarjeta **Proceso que origina la mejora** con esas métricas y un botón para abrir la ficha del proceso.
- La ficha del proceso muestra **Iniciativas vinculadas** con nombre, ID, dueño, estado y acceso directo a cada ficha.
- El tablero y la tabla de Trazabilidad muestran el nombre del proceso en cada iniciativa.
- Las iniciativas manuales pueden no tener proceso de origen; la interfaz las identifica como **Manual** sin romper la navegación.

---

## 4. Máquina de estados

```mermaid
stateDiagram-v2
    [*] --> Identificado
    Identificado --> EnAnalisis: Validar con dueño
    EnAnalisis --> Priorizado: Aprobado para portafolio
    EnAnalisis --> Descartado: No viable
    Priorizado --> EnDiseno: Definir solución
    Priorizado --> Descartado: Sin capacidad
    EnDiseno --> EnDesarrollo: Aprobado técnico
    EnDesarrollo --> EnPiloto: Entregable listo
    EnPiloto --> EnProduccion: Piloto exitoso
    EnPiloto --> EnDesarrollo: Ajustes
    EnProduccion --> Cerrado: KPI medido
    Identificado --> EnPausa
    EnAnalisis --> EnPausa
    Priorizado --> EnPausa
    EnDiseno --> EnPausa
    EnDesarrollo --> EnPausa
    EnPiloto --> EnPausa
    EnPausa --> Identificado: Reactivar
    EnPausa --> EnAnalisis: Reactivar
    EnPausa --> Priorizado: Reactivar
    EnPausa --> EnDiseno: Reactivar
    EnPausa --> EnDesarrollo: Reactivar
    EnPausa --> EnPiloto: Reactivar
    Descartado --> [*]
    Cerrado --> [*]
```

### Estados y criterios

| Estado | Significado | Criterio de entrada | Campos sugeridos |
|---|---|---|---|
| **Identificado** | Oportunidad detectada. | Hay datos y área. | Nombre, área, categoría, dueño. |
| **En análisis** | Se está validando el proceso. | Dueño asignado. | Personas, KPI actual, descripción. |
| **Priorizado** | Aprobado para el portafolio. | Impacto/esfuerzo revisados. | Prioridad, fecha compromiso. |
| **En diseño** | Se define la solución. | Requisitos claros. | Solución, tecnologías, riesgos. |
| **En desarrollo** | Se construye. | Diseño aprobado. | Fecha compromiso, analista. |
| **En piloto** | Se prueba con usuarios. | Entregable disponible. | KPI objetivo, notas. |
| **En producción** | En uso. | Piloto exitoso. | Fecha de puesta en marcha. |
| **Cerrado** | KPI medido y documentado. | Medición antes/después. | KPI real, fecha cierre, notas. |
| **En pausa** | Detenido temporalmente. | Bloqueo/dependencia. | Motivo en notas. |
| **Descartado** | No se hará. | No viable/sin capacidad. | Motivo obligatorio. |

### Reglas de transición

- No se puede pasar a **En producción** sin **fechaCompromiso** y **KPI objetivo**.
- No se puede cerrar sin **KPI actual** y **KPI objetivo** (o nota que justifique).
- **Descartado** y **En pausa** requieren motivo en `notas` o `historial`.
- El cambio de estado se registra con usuario y fecha.

---

## 5. Identificadores

- Formato: `INI-AAAA-NNN`.
- `AAAA` = año de creación.
- `NNN` = secuencial por año, con ceros a la izquierda.
- Si se importan iniciativas, se recalcula el máximo para evitar colisiones.
- No se reutilizan IDs.

---

## 6. Validaciones

| Campo | Regla |
|---|---|
| `nombre` | 5–120 caracteres. |
| `descripcion` | 10–2.000 caracteres. |
| `area` | Debe existir en el catálogo o ser “Otra”. |
| `categoria` | Debe existir en el catálogo. |
| `duenoProceso` | Obligatorio, 3–120 caracteres. |
| `analistaResponsable` | Obligatorio, 3–120 caracteres. |
| `estado` | Enum válido. |
| `impacto.*` | Números ≥ 0. |
| `fechaCompromiso` | Fecha válida; alertar si es pasada y el estado no es cerrado/descartado. |
| `fechaCierre` | No anterior a `fechaIdentificacion`. |
| `tecnologias` | Array de strings; máximo 20. |
| `historial` | Array; no editable directamente. |

---

## 7. Semilla de oportunidades

La app puede generar iniciativas iniciales a partir de los procesos con mayor prioridad:

- Toma los **8 procesos** con mayor `prioridad`.
- Estado inicial: `Identificado`.
- `nombre`: `Automatizar/Mejorar {categoría} en {área}`.
- `descripcion`: resumen generado con métricas (registros, horas/mes, personas).
- `personasInvolucradas`: top 5 personas del proceso.
- `impacto`: horas/mes, ahorro estimado, FTE, personas.
- `esfuerzo`: el de la categoría.
- `duenoProceso`: vacío (debe completarse).
- `analistaResponsable`: usuario actual.
- `historial`: entrada de creación con origen `semilla`.

> La semilla es un punto de partida; no reemplaza la validación con el dueño.

---

## 8. Exportación e importación

### JSON

```json
{
  "app": "bitacora-trazabilidad",
  "version": 1,
  "exportadoEn": "2026-12-10T10:00:00",
  "settings": {},
  "iniciativas": []
}
```

Validaciones al importar:
1. `app` y `version` presentes.
2. `iniciativas` es un array.
3. Cada iniciativa tiene `id`, `nombre`, `area`, `estado`.
4. IDs únicos.
5. Fechas válidas.
6. Tamaño máximo: 5 MB.

Si falla, no se modifica el estado actual.

### CSV

Columnas: `id`, `nombre`, `area`, `categoria`, `estado`, `prioridad`, `duenoProceso`, `analistaResponsable`, `ahorroHorasMes`, `fechaCompromiso`, `fechaCierre`, `actualizadoEn`.

Se neutralizan fórmulas al inicio de celda.

---

## 9. Gobierno del dato

| Actividad | Frecuencia | Responsable |
|---|---|---|
| Actualizar bitácora fuente | Mensual | Área de datos. |
| Regenerar dataset | Mensual | Analista de datos. |
| Revisar áreas no mapeadas | Mensual | Analista de datos. |
| Validar iniciativas con dueños | Quincenal | Sistemas + dueño. |
| Revisar portafolio | Mensual | Líder de Sistemas. |
| Exportar respaldo JSON | Semanal | Analista. |
| Revisar reglas y supuestos | Trimestral | Datos + Sistemas. |
| Auditar historial | Trimestral | Auditoría interna. |

---

## 10. Relación con la analítica

| Dato de la bitácora | Uso en trazabilidad |
|---|---|
| Área | Campo `area` de la iniciativa. |
| Categoría | Campo `categoria`. |
| Personas | `personasInvolucradas` y `duenoProceso` (candidatos). |
| Horas/mes | `impacto.horasMes`. |
| Ahorro estimado | `impacto.ahorroHorasMes`. |
| Frecuencia | Justificación y KPI. |
| Detalle | Evidencia para la descripción y el levantamiento. |
| Prioridad | `prioridad` y orden del portafolio. |

---

## 11. Fuera de alcance del MVP

- Historial global firmado o inmutable a nivel de base de datos.
- Roles y permisos.
- Notificaciones por correo.
- Adjuntos de documentos.
- Aprobaciones con flujo.
- Integración con herramientas de gestión (Jira, Azure DevOps).

Estos puntos están en el [roadmap](09-roadmap-y-backlog.md).
