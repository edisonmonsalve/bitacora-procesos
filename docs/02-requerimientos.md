# 02 — Requerimientos

**Proyecto:** Bitácora Procesos — Analítica y Trazabilidad
**Versión:** 1.0.0
**Metodología:** Historias de usuario + requisitos verificables + criterios de aceptación (Given/When/Then)

---

## 1. Personas (roles de usuario)

| Rol | Descripción | Necesidad |
|---|---|---|
| **Analista de datos** | Prepara datos, valida calidad y genera el análisis. | Pipeline reproducible, métricas confiables, exportación. |
| **Ingeniero de software / Sistemas** | Define la solución técnica y ejecuta automatizaciones. | Priorización, ficha técnica, esfuerzo, dependencias. |
| **Dueño de proceso** | Responsable del proceso de negocio. | Ver qué se cambiará, quién lo ejecuta, KPI y fechas. |
| **Líder de área** | Gestiona el equipo y la operación. | Carga por área, procesos críticos, compromisos. |
| **Sponsor / Gerencia** | Aprueba inversión y prioridades. | Impacto, avance, riesgos y retorno esperado. |

---

## 2. Historias de usuario

### US-01 — Panel ejecutivo

**Como** líder de Sistemas
**quiero** ver un panel con los indicadores clave de la bitácora
**para** entender dónde se concentra el tiempo y dónde están las oportunidades.

**Criterios de aceptación**
- [ ] Muestra total de registros, horas, personas, áreas y ahorro potencial/mes.
- [ ] Muestra distribución de horas por potencial (Alto/Medio/Bajo).
- [ ] Muestra top áreas, top acciones y tendencia mensual.
- [ ] Genera al menos 3 hallazgos automáticos en lenguaje natural.
- [ ] Carga en menos de 3 segundos en un equipo de oficina estándar.

### US-02 — Explorador de registros

**Como** analista
**quiero** filtrar y buscar registros individuales
**para** validar datos, encontrar evidencia y detectar casos atípicos.

**Criterios de aceptación**
- [ ] Filtros por área, grupo, tipo, acción, subproceso, potencial y rango de fechas.
- [ ] Búsqueda de texto libre en persona, área, detalle y categoría.
- [ ] Tabla paginada con detalle completo en modal.
- [ ] Contadores de registros, horas y personas para el filtro activo.
- [ ] Exportación CSV del resultado filtrado.
- [ ] Botón para limpiar filtros.

### US-03 — Análisis de procesos

**Como** ingeniero de Sistemas
**quiero** ver los procesos agrupados por área y categoría
**para** identificar cuáles intervienen más personas, consumen más tiempo y tienen mayor potencial.

**Criterios de aceptación**
- [ ] Agrupa por área normalizada + categoría de proceso.
- [ ] Muestra registros, horas, horas/mes, personas, duración promedio y ahorro potencial/mes.
- [ ] Permite ordenar por ahorro, horas, frecuencia, personas o prioridad.
- [ ] Al abrir un proceso, muestra personas involucradas, acciones, subprocesos y ejemplos de detalle con persona, fecha y duración; permite abrir el registro original.
- [ ] Permite crear una iniciativa de trazabilidad prellenada desde el proceso.

### US-04 — Priorización transparente

**Como** líder de Sistemas
**quiero** priorizar con un índice de impacto/esfuerzo ajustable
**para** decidir con criterios explícitos y no solo por intuición.

**Criterios de aceptación**
- [ ] Calcula impacto (0–100) con ahorro/mes, frecuencia, personas y potencial.
- [ ] Calcula esfuerzo (0–100) con una tabla base por categoría.
- [ ] Calcula prioridad = peso_impacto × impacto + peso_esfuerzo × (100 − esfuerzo).
- [ ] Permite ajustar los pesos y recalcula en tiempo real.
- [ ] Muestra matriz de cuadrantes: quick win, estratégico, relleno, cuestionable.
- [ ] Explica la fórmula y los supuestos en la interfaz.

### US-05 — Crear iniciativa desde una oportunidad

**Como** analista
**quiero** convertir un proceso priorizado en una iniciativa
**para** iniciar su trazabilidad sin volver a digitar los datos.

**Criterios de aceptación**
- [ ] El formulario se prellena con área, categoría, acción, subproceso, personas, horas/mes y ahorro estimado.
- [ ] Se asignan dueño, analista y estado inicial.
- [ ] Se genera un ID único con formato `INI-AAAA-NNN`.
- [ ] Se registra la creación en el historial.
- [ ] Se conserva el proceso de origen y la iniciativa muestra su nombre y métricas.
- [ ] La iniciativa aparece inmediatamente en el tablero.

### US-06 — Tablero de trazabilidad

**Como** dueño de proceso
**quiero** ver las iniciativas por estado y responsable
**para** saber qué está pendiente, en curso o cerrado.

**Criterios de aceptación**
- [ ] Vista Kanban con columnas por estado.
- [ ] Vista tabla con filtros y ordenamiento.
- [ ] Cada tarjeta muestra título, área, dueño, prioridad, ahorro/mes y fecha compromiso.
- [ ] Permite cambiar de estado desde la tarjeta o el detalle.
- [ ] Los cambios de estado quedan en el historial.
- [ ] Alerta visual para fechas vencidas.

### US-07 — Ficha e historial de la iniciativa

**Como** auditor o líder
**quiero** ver la ficha completa y el historial de cambios
**para** conocer la evidencia, los responsables y la evolución.

**Criterios de aceptación**
- [ ] La ficha muestra todos los campos del modelo de trazabilidad.
- [ ] La ficha muestra el proceso que origina la mejora y permite abrir su ficha; el proceso lista sus iniciativas vinculadas.
- [ ] El historial es cronológico, con fecha, usuario, tipo de cambio y detalle.
- [ ] Se pueden agregar notas sin sobrescribir el historial anterior.
- [ ] Se puede editar la iniciativa con validación.
- [ ] Se puede eliminar con confirmación y registro de la acción.

### US-08 — Personas y áreas

**Como** líder de área
**quiero** ver la carga registrada por persona y su área principal
**para** priorizar entrevistas y levantamiento de procesos.

**Criterios de aceptación**
- [ ] Tabla por persona con registros, horas, % alto potencial, ahorro/mes y área principal.
- [ ] Búsqueda y ordenamiento.
- [ ] Detalle con procesos y acciones principales.
- [ ] Modo privacidad que enmascara nombres.
- [ ] Nota visible: no es una evaluación de desempeño.

### US-09 — Calidad de datos

**Como** analista
**quiero** ver los hallazgos de calidad y las reglas aplicadas
**para** entender los límites del análisis y mejorar la captura.

**Criterios de aceptación**
- [ ] Muestra registros sin horas, duraciones atípicas, detalles cortos, duplicados y áreas sin mapear.
- [ ] Muestra personas activas por mes.
- [ ] Lista las reglas de clasificación y los supuestos de ahorro.
- [ ] Cada hallazgo incluye recomendación.

### US-10 — Respaldo y portabilidad

**Como** analista
**quiero** exportar e importar la trazabilidad
**para** respaldar el trabajo y moverlo entre equipos.

**Criterios de aceptación**
- [ ] Exporta un JSON versionado con todas las iniciativas y ajustes.
- [ ] Exporta CSV de iniciativas para Excel.
- [ ] Importa JSON con validación de esquema y confirmación.
- [ ] Si el archivo es inválido, muestra un error claro y no pierde datos.
- [ ] Permite reiniciar los datos locales con confirmación.

### US-11 — Privacidad

**Como** responsable de datos
**quiero** que la aplicación no exponga cédulas y permita ocultar nombres
**para** reducir el riesgo de tratamiento indebido de datos personales.

**Criterios de aceptación**
- [ ] El dataset de la app no contiene cédula.
- [ ] El modo privacidad oculta nombres en todas las vistas.
- [ ] La preferencia se guarda localmente.
- [ ] La documentación explica el tratamiento y las limitaciones.

### US-12 — Documentación integrada

**Como** nuevo integrante del equipo
**quiero** acceder a la metodología y a los documentos desde la aplicación
**para** entender cómo se calcula todo y cómo mantenerlo.

**Criterios de aceptación**
- [ ] Vista de documentación con índice y descripción.
- [ ] Enlaces a los archivos Markdown del proyecto.
- [ ] Resumen de fórmulas y supuestos en la interfaz.

---

## 3. Requisitos funcionales

| ID | Requisito | Prioridad | Historias |
|---|---|---|---|
| RF-001 | Cargar el dataset limpio al iniciar la app. | Must | US-01 |
| RF-002 | Calcular KPIs generales y por dimensión. | Must | US-01, US-03 |
| RF-003 | Clasificar cada registro por categoría y potencial. | Must | US-01, US-03 |
| RF-004 | Filtrar registros por 7 dimensiones y texto libre. | Must | US-02 |
| RF-005 | Paginar y ordenar la tabla de registros. | Must | US-02 |
| RF-006 | Exportar el resultado filtrado a CSV. | Must | US-02 |
| RF-007 | Agrupar procesos por área + categoría. | Must | US-03 |
| RF-008 | Mostrar personas involucradas por proceso. | Must | US-03, US-08 |
| RF-009 | Calcular índice de prioridad ajustable. | Must | US-04 |
| RF-010 | Mostrar matriz de cuadrantes. | Should | US-04 |
| RF-011 | Crear iniciativa prellenada desde proceso. | Must | US-05 |
| RF-012 | CRUD de iniciativas con validación. | Must | US-06, US-07 |
| RF-013 | Kanban por estado y vista tabla. | Must | US-06 |
| RF-014 | Historial inmutable de cambios. | Must | US-07 |
| RF-015 | Agregar notas con fecha y usuario. | Should | US-07 |
| RF-016 | Alertar fechas compromiso vencidas. | Should | US-06 |
| RF-017 | Exportar/importar JSON versionado. | Must | US-10 |
| RF-018 | Exportar iniciativas a CSV. | Should | US-10 |
| RF-019 | Modo privacidad persistente. | Should | US-11 |
| RF-020 | Vista de calidad de datos. | Must | US-09 |
| RF-021 | Vista de personas con métricas. | Must | US-08 |
| RF-022 | Documentación integrada y enlaces. | Should | US-12 |
| RF-023 | Búsqueda global (opcional en topbar). | Could | — |
| RF-024 | Imprimir/guardar ficha de iniciativa. | Could | US-07 |
| RF-025 | Seed de oportunidades sugeridas. | Should | US-05 |
| RF-026 | Reinicio controlado de datos locales. | Should | US-10 |
| RF-027 | Manejo de errores visible al usuario. | Must | Todos |
| RF-028 | Diseño responsive (escritorio/tablet). | Should | Todos |
| RF-029 | Atajos de teclado (Esc, búsqueda). | Could | — |
| RF-030 | Modo oscuro (opcional). | Won’t (MVP) | — |
| RF-031 | Mostrar procesos vinculados en la ficha de la iniciativa y las iniciativas vinculadas en la ficha del proceso. | Must | US-05, US-07 |

---

## 4. Requisitos no funcionales

| ID | Categoría | Requisito | Criterio |
|---|---|---|---|
| RNF-001 | Rendimiento | Carga inicial | ≤ 3 s para 24.000 registros en equipo estándar. |
| RNF-002 | Rendimiento | Filtrado | ≤ 300 ms por cambio de filtro. |
| RNF-003 | Portabilidad | Sin instalación | Abrir `index.html` con doble clic. |
| RNF-004 | Compatibilidad | Navegadores | Chrome/Edge ≥ 100, Firefox ≥ 100. |
| RNF-005 | Disponibilidad | Offline | 100% funcional sin internet. |
| RNF-006 | Seguridad | XSS | Todo texto de usuario se escapa antes de renderizar. |
| RNF-007 | Seguridad | CSV injection | Neutralizar celdas que inician con `= + - @`. |
| RNF-008 | Privacidad | Sin cédula | El dataset de la app no incluye cédula. |
| RNF-009 | Privacidad | Modo privacidad | Nombres enmascarados en todas las vistas. |
| RNF-010 | Accesibilidad | WCAG 2.1 AA | Contraste, foco visible, etiquetas, navegación por teclado. |
| RNF-011 | Mantenibilidad | Modularidad | Archivos JS separados por responsabilidad. |
| RNF-012 | Mantenibilidad | Documentación | Cada módulo y fórmula documentada. |
| RNF-013 | Testabilidad | Pruebas | Pruebas unitarias en navegador + verificación de datos. |
| RNF-014 | Persistencia | LocalStorage | Iniciativas y ajustes sobreviven al recargar. |
| RNF-015 | Persistencia | Respaldo | Exportación JSON con versión de esquema. |
| RNF-016 | Robustez | Importación inválida | No debe perder datos; mensaje claro. |
| RNF-017 | Usabilidad | Mensajes | Errores y confirmaciones claros, en español. |
| RNF-018 | Diseño | Responsive | Sidebar colapsable y tablas con scroll en móvil/tablet. |
| RNF-019 | Auditoría | Historial | Cada cambio guarda fecha, usuario, campo y valores. |
| RNF-020 | Escalabilidad | Futuro backend | La capa de datos está aislada para reemplazar localStorage por API. |
| RNF-021 | Identidad visual | Tipografía local | Archivo para títulos e Inter para texto; WOFF2 en el paquete, sin CDN, con tildes/ñ y fallback del sistema. |

---

## 5. Priorización MoSCoW

### Must (MVP)
- Pipeline de datos y dataset limpio.
- Panel, explorador, procesos, priorización y trazabilidad.
- CRUD de iniciativas, estados e historial.
- Exportación/importación JSON y exportación CSV.
- Calidad de datos y privacidad básica.
- Documentación y pruebas.

### Should
- Matriz de cuadrantes.
- Notas en la iniciativa.
- Alertas de vencimiento.
- Seed de oportunidades.
- Vista de personas.
- Responsive.

### Could
- Búsqueda global.
- Impresión de ficha.
- Atajos de teclado.
- Modo oscuro.

### Won’t (esta versión)
- Backend multiusuario.
- Autenticación.
- Integraciones automáticas.
- Costo/hora en pesos.
- App móvil nativa.

---

## 6. Matriz de trazabilidad requisito → prueba

| Requisito | Caso de prueba | Tipo |
|---|---|---|
| RF-001, RF-002 | CP-01, CP-02 | Integración |
| RF-003 | CP-03, CP-04 | Unitaria |
| RF-004, RF-005 | CP-05 | Integración |
| RF-006 | CP-06 | Unitaria/Integración |
| RF-007, RF-008 | CP-07 | Integración |
| RF-009, RF-010 | CP-08, CP-09 | Unitaria |
| RF-011, RF-012 | CP-10, CP-11 | Integración |
| RF-013, RF-014 | CP-12, CP-13 | Integración |
| RF-015, RF-016 | CP-14 | Integración |
| RF-017, RF-018 | CP-15 | Integración |
| RF-019 | CP-16 | Integración |
| RF-020, RF-021 | CP-17 | Integración |
| RF-031 | CP-22 | Integración |
| RNF-001 | CP-18 | Rendimiento |
| RNF-006, RNF-007 | CP-19 | Seguridad |
| RNF-010 | CP-20 | Accesibilidad |
| RNF-016 | CP-21 | Robustez |
| RNF-021 | CP-23 | Integración |

> El detalle de cada caso está en [07 — Plan de pruebas](07-plan-de-pruebas.md).

---

## 7. Criterios de aceptación globales (Definition of Done)

Una historia se considera terminada cuando:

1. Cumple todos sus criterios de aceptación.
2. Tiene validación de datos y mensajes de error.
3. Está documentada en el manual de usuario.
4. Pasa las pruebas unitarias y de integración aplicables.
5. No introduce errores de consola.
6. Es usable con teclado y en resolución de 1366×768.
7. Los textos están en español y sin datos sensibles innecesarios.
8. El cambio quedó registrado en el historial si afecta una iniciativa.

---

## 8. Restricciones de diseño de la información

- **Un proceso** se modela como la combinación `área normalizada + categoría de proceso`. Es una unidad de análisis, no una entidad de negocio perfecta; el analista puede renombrarla al crear la iniciativa.
- **Una iniciativa** puede cubrir uno o varios procesos; el campo `procesosRelacionados` es texto/array.
- **Una persona** se identifica por nombre en la app; la cédula se excluye.
- **Un cambio** de estado debe quedar en el historial; no se permite editar el historial.
- **Un ahorro** es una estimación; se marca como `estimado` hasta que se mida.
