# 08 — Manual de usuario

**Aplicación:** Bitácora Procesos — Analítica y Trazabilidad
**Versión:** 1.0.0
**Requisito:** Chrome, Edge o Firefox actualizado. No requiere internet.

---

## 1. Abrir la aplicación

1. Verificar que existan `app/data/registros.js` y `app/data/meta.js` (se generan localmente con el Excel fuente; no se incluyen en el repositorio).
2. Abrir `app/index.html` con doble clic.
3. Esperar el panel principal.

> Si el navegador muestra una advertencia al abrir archivos locales, elegir “Abrir de todos modos”. La aplicación no envía datos a internet.

---

## 2. Navegación

La barra lateral tiene:

- **Panel:** resumen ejecutivo.
- **Explorador:** registros individuales.
- **Procesos:** análisis por área + categoría.
- **Priorización:** ranking impacto/esfuerzo.
- **Trazabilidad:** iniciativas y seguimiento.
- **Personas:** carga registrada.
- **Calidad:** hallazgos y reglas.
- **Documentación:** guías y metodología.

En la parte superior se muestra la fuente de datos, la fecha de generación y el botón de **modo privacidad**.

---

## 3. Panel

### Qué muestra
- Registros, horas, personas, áreas y ahorro potencial/mes.
- Distribución de horas por potencial.
- Top áreas y acciones.
- Tendencia mensual.
- Hallazgos automáticos.
- Top procesos por ahorro.

### Cómo usarlo
1. Revisar los hallazgos.
2. Identificar las áreas y procesos con mayor oportunidad.
3. Hacer clic en “Ver priorización” o en un proceso para profundizar.

### Interpretación
- **Alto/Medio/Bajo** es un juicio de automatización, no una medida absoluta.
- **Ahorro/mes** es una estimación; se valida con el dueño.
- **FTE** es el equivalente a jornadas completas liberadas.

---

## 4. Explorador

### Filtrar
1. Usar la barra de búsqueda para persona, área, detalle o categoría.
2. Elegir área, grupo, tipo, acción, subproceso, potencial y fechas.
3. Los contadores se actualizan.
4. “Limpiar” restaura el total.

### Ver detalle
- Hacer clic en una fila.
- Se abre la ficha con todos los campos, incluida la descripción completa.

### Exportar
- “Exportar CSV” descarga el resultado filtrado.
- Abrir en Excel; los acentos y comas se conservan.
- Las celdas que inician con `=`, `+`, `-` o `@` se neutralizan por seguridad.

---

## 5. Procesos

### Qué muestra
Cada fila es un proceso analítico: **área + categoría**. Incluye:
- registros, horas y horas/mes;
- personas involucradas;
- duración promedio;
- ahorro potencial/mes;
- potencial dominante;
- prioridad calculada;
- acciones y subprocesos principales.

### Cómo usarlo
1. Ordenar por ahorro, frecuencia o prioridad.
2. Filtrar por área o potencial.
3. Abrir un proceso para ver:
   - personas que lo ejecutan;
   - ejemplos de detalle con la persona, la fecha/hora y la duración de cada registro; al pasar el cursor o enfocar, se amplía el texto y **Ver registro** abre la ficha original;
   - acciones y subprocesos;
   - iniciativas vinculadas y su estado;
   - botón **Crear iniciativa**.

### Crear una iniciativa desde un proceso
1. Clic en **Crear iniciativa**.
2. El formulario se prellena con área, categoría, acción, subproceso, personas, horas/mes y ahorro.
3. Completar dueño, analista, estado y fecha.
4. Guardar.
5. Ir a **Trazabilidad** para verla.

> Al abrir la iniciativa, la sección **Proceso que origina la mejora** muestra el proceso, sus métricas y un botón para volver a su ficha. En la ficha del proceso, **Iniciativas vinculadas** permite regresar a la iniciativa.

> El nombre del proceso es una sugerencia; se puede editar.

---

## 6. Priorización

### Ajustar pesos
- Mover los controles de **Impacto** y **Esfuerzo**.
- La suma siempre es 100%.
- El ranking y los cuadrantes se recalculan.
- “Restablecer” vuelve a 65/35.

### Leer la matriz
- **Quick win:** alto impacto, bajo esfuerzo → ejecutar primero.
- **Estratégico:** alto impacto, alto esfuerzo → planificar.
- **Relleno:** bajo impacto, bajo esfuerzo → si hay capacidad.
- **Cuestionable:** bajo impacto, alto esfuerzo → no priorizar.

### Crear iniciativa
- Clic en **Crear iniciativa** en la fila del proceso.
- Se abre el mismo formulario prellenado.

---

## 7. Trazabilidad

### 7.1 Crear una iniciativa

1. Ir a **Trazabilidad**.
2. Clic en **Nueva iniciativa**.
3. Completar:
   - **Nombre** (obligatorio).
   - **Descripción** del problema y alcance.
   - **Área/proyecto** (obligatorio).
   - **Categoría** (obligatorio).
   - **Dueño del proceso** (obligatorio).
   - **Analista responsable** (obligatorio).
   - **Estado** inicial.
   - **Prioridad** (o dejar calculada).
   - **Impacto:** horas/mes, ahorro estimado, personas.
   - **Esfuerzo, complejidad y factibilidad.**
   - **Solución propuesta, tecnologías, KPI actual/objetivo.**
   - **Fecha compromiso, riesgos, notas.**
4. Guardar.
5. La iniciativa aparece en el tablero y en la tabla.

### 7.2 Cargar oportunidades sugeridas

1. En **Trazabilidad**, clic en **Cargar oportunidades sugeridas**.
2. Se crean las 8 iniciativas con mayor prioridad.
3. Revisar y completar dueño, analista y fecha.
4. Ajustar el estado.

> La semilla no reemplaza la validación con el dueño.

### 7.3 Cambiar de estado

- Desde la tarjeta del Kanban: usar el selector de estado.
- Desde la ficha: botón **Editar** → estado.
- El cambio queda en el historial.
- Si la fecha compromiso está vencida, la tarjeta se marca.

### 7.4 Ver ficha e historial

1. Clic en una tarjeta o fila.
2. Se abre el panel lateral con:
   - resumen;
   - **proceso que origina la mejora** (categoría, área, horas/mes, ahorro/mes y prioridad);
   - impacto;
   - responsables;
   - personas;
   - KPI;
   - riesgos;
   - historial cronológico.
3. **Ver ficha del proceso:** abre el proceso vinculado sin cerrar el panel; desde allí puede regresar a la iniciativa.
4. **Agregar nota:** escribe y guarda; queda en el historial.
5. **Editar:** modifica campos.
6. **Eliminar:** pide confirmación.

### 7.5 Exportar/importar

- **Exportar JSON:** respaldo completo (iniciativas + ajustes + historial).
- **Exportar CSV:** para Excel.
- **Importar JSON:** reemplaza el estado actual tras confirmación.
- **Reiniciar datos locales:** borra las iniciativas del navegador; exportar antes.

> Guardar el JSON en una carpeta corporativa segura. Contiene nombres y datos de procesos.

---

## 8. Personas

### Qué muestra
- Persona, área principal, registros, horas, % alto potencial, ahorro/mes.
- Categoría y acción principales.
- Última actividad.

### Cómo usarlo
1. Buscar por nombre o área.
2. Ordenar por horas o ahorro.
3. Abrir el detalle para ver procesos y acciones.
4. Usar el modo privacidad si se comparte pantalla.

> **Importante:** la carga es autodiligenciada y no es una evaluación de desempeño. Úsala para priorizar entrevistas y levantamiento de procesos.

---

## 9. Calidad

### Qué muestra
- Registros sin horas, duraciones atípicas, detalles cortos, duplicados.
- Áreas sin mapear y personas activas por mes.
- Semáforo y recomendación.
- Reglas de clasificación y supuestos.

### Cómo usarlo
1. Revisar los hallazgos rojos/amarillos.
2. Priorizar mejoras en el formulario de captura.
3. Revisar una muestra de registros por categoría.
4. Documentar ajustes en la siguiente actualización.

---

## 10. Documentación

- Índice de documentos del proyecto.
- Enlaces a los archivos Markdown.
- Resumen de fórmulas y supuestos.

---

## 11. Modo privacidad

- Botón en la barra superior.
- Enmascara nombres en todas las vistas.
- Las métricas no cambian.
- La preferencia se guarda en el navegador.
- No sustituye las políticas de tratamiento de datos.

---

## 12. Respaldo y recuperación

### Respaldo
1. Ir a **Trazabilidad**.
2. Clic en **Exportar JSON**.
3. Guardar el archivo con fecha: `bitacora-trazabilidad-2026-12-10.json`.

### Recuperación
1. Abrir la app en el equipo destino.
2. Ir a **Trazabilidad**.
3. **Importar JSON**.
4. Confirmar.
5. Verificar que las iniciativas e historial estén completos.

### Si se borra el navegador
- `localStorage` se pierde al limpiar datos del navegador.
- Por eso el respaldo JSON es obligatorio.

---

## 13. Preguntas frecuentes

**¿Necesito internet?**
No. Todo funciona localmente.

**¿Puedo trabajar en equipo?**
En el MVP, no en tiempo real. Cada persona puede trabajar en su equipo y compartir el JSON; para multiusuario se requiere la fase 3 (backend).

**¿Los datos se envían a algún servidor?**
No.

**¿Por qué no veo la cédula?**
Por privacidad. La app usa el nombre canónico.

**¿Por qué el ahorro es una estimación?**
Porque se basa en supuestos de automatización. Se valida con el dueño y se mide antes/después.

**¿Puedo cambiar la categoría de una iniciativa?**
Sí, al editarla. El cambio queda en el historial.

**¿Qué pasa si importo un JSON de otra versión?**
La app valida la versión. Si no es compatible, muestra un error y no modifica los datos.

**¿Cómo actualizo los datos de la bitácora?**
Ejecutar `python scripts/build_data.py` y recargar la app. Las iniciativas se conservan en `localStorage`.

---

## 14. Atajos y accesibilidad

- `Esc`: cerrar modal/panel.
- `Tab` / `Shift+Tab`: navegar.
- `Enter`: activar botón.
- Los gráficos tienen descripción textual y tablas equivalentes.
- Alto contraste y foco visible.

---

## 15. Soporte

- Revisar la consola del navegador (`F12`) ante un error.
- Verificar que `app/data/registros.js` exista; si falta, generar el dataset con `python scripts/build_data.py` (requiere el Excel fuente).
- Ejecutar `python scripts/verify_data.py`.
- Contactar al área de Sistemas/Analítica con:
  - captura del error;
  - navegador y versión;
  - pasos para reproducir;
  - archivo JSON de respaldo (si aplica).
