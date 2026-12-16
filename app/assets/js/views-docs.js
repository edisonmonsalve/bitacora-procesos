/* =========================================================================
   views-docs.js — Documentación integrada y estado del sistema.
   ========================================================================= */
(function (global) {
  'use strict';

  var App = global.App;
  var A = App.analytics;
  var U = App.utils;
  var esc = U.escapeHtml;

  function docLink(file, title, description) {
    return '<a class="doc-link" href="../docs/' + esc(file) + '" target="_blank" rel="noopener">' +
      U.icon('file') + '<span><b>' + esc(title) + '</b><small>' + esc(description) + '</small></span>' +
      U.icon('external') + '</a>';
  }

  function render() {
    var m = A.meta || {};
    var state = A.state();
    var w = A.weights;
    return '<div class="view-stack">' +
      '<div class="grid grid-2">' +
      App.components.card('Documentación del proyecto', 'Diseño, metodología, operación y gobierno',
        '<div class="doc-list">' +
        docLink('01-vision-y-alcance.md', '01 · Visión y alcance', 'Contexto, objetivos, alcance y riesgos.') +
        docLink('02-requerimientos.md', '02 · Requerimientos', 'Historias de usuario, RF/RNF y criterios de aceptación.') +
        docLink('03-diccionario-de-datos.md', '03 · Diccionario de datos', 'Campos, normalización, calidad y privacidad.') +
        docLink('04-metodologia-analitica.md', '04 · Metodología analítica', 'KPIs, reglas de clasificación, ahorro y priorización.') +
        docLink('05-arquitectura.md', '05 · Arquitectura', 'Componentes, flujo de datos, seguridad y evolución.') +
        docLink('06-modelo-de-trazabilidad.md', '06 · Modelo de trazabilidad', 'Entidades, estados, validaciones e historial.') +
        docLink('07-plan-de-pruebas.md', '07 · Plan de pruebas', 'Casos, UAT, criterios de salida y defectos.') +
        docLink('08-manual-de-usuario.md', '08 · Manual de usuario', 'Guía paso a paso de cada vista.') +
        docLink('09-roadmap-y-backlog.md', '09 · Roadmap y backlog', 'Fases, KPIs, riesgos y deuda técnica.') +
        docLink('10-formato-de-entrada-y-adaptacion.md', '10 · Formato de entrada y adaptación', 'Columnas del Excel, qué usa el análisis y cómo adaptar el pipeline.') +
        docLink('adr/ADR-001-spa-offline.md', 'ADR-001 · SPA offline', 'Aplicación estática con scripts clásicos.') +
        docLink('adr/ADR-002-datos-embebidos.md', 'ADR-002 · Datos embebidos', 'window.BITACORA_* para evitar CORS.') +
        docLink('adr/ADR-003-localstorage-trazabilidad.md', 'ADR-003 · LocalStorage', 'Persistencia local y exportación JSON.') +
        docLink('adr/ADR-004-clasificacion-heuristica.md', 'ADR-004 · Clasificación', 'Reglas configurables con validación humana.') +
        '</div>',
        '<a class="btn btn-ghost btn-sm" href="../README.md" target="_blank" rel="noopener">README ' + U.icon('external') + '</a>') +

      App.components.card('Estado del sistema', 'Información de la carga actual',
        '<dl class="detail-list compact-list">' +
        '<div><dt>Versión de la app</dt><dd>' + esc(App.config.textos.version) + '</dd></div>' +
        '<div><dt>Esquema de datos</dt><dd>v' + esc(m.versionEsquema || 1) + '</dd></div>' +
        '<div><dt>Fuente</dt><dd>' + esc(m.fuente || '—') + '</dd></div>' +
        '<div><dt>Hoja</dt><dd>' + esc(m.hoja || '—') + '</dd></div>' +
        '<div><dt>Generado</dt><dd>' + esc(U.formatDateTime(m.generadoEn)) + '</dd></div>' +
        '<div><dt>Registros</dt><dd>' + U.formatInt(m.totalRegistros) + '</dd></div>' +
        '<div><dt>Horas</dt><dd>' + U.formatHours(m.horasTotal, 2) + '</dd></div>' +
        '<div><dt>Periodo</dt><dd>' + esc(U.formatDate(m.fechaMin)) + ' — ' + esc(U.formatDate(m.fechaMax)) + '</dd></div>' +
        '<div><dt>Meses del periodo</dt><dd>' + U.formatNumber(m.mesesPeriodo, 4) + '</dd></div>' +
        '<div><dt>Personas canónicas</dt><dd>' + U.formatInt(m.personas) + '</dd></div>' +
        '<div><dt>Áreas normalizadas</dt><dd>' + U.formatInt(m.areasNormalizadas) + ' de ' + U.formatInt(m.areasOriginales) + ' originales</dd></div>' +
        '<div><dt>Pesos actuales</dt><dd>Impacto ' + U.formatNumber(w.impacto, 0) + '% · Esfuerzo ' + U.formatNumber(w.esfuerzo, 0) + '%</dd></div>' +
        '<div><dt>Tiempo de análisis</dt><dd>' + U.formatInt(state.elapsedMs) + ' ms</dd></div>' +
        '</dl>') +
      '</div>' +

      '<div class="grid grid-2">' +
      App.components.card('Fórmulas clave', 'Transparencia para auditar cada cifra',
        '<div class="formula-list">' +
        '<div class="formula-box"><b>Horas del registro</b><code>(horaFin − horaInicio) × 24</code><span class="muted">Si falta una hora, el registro suma 0 y se marca en calidad.</span></div>' +
        '<div class="formula-box"><b>Ahorro del periodo</b><code>Σ (horas × % ahorro de la categoría / 100)</code><span class="muted">El % es un supuesto de referencia, no una medición.</span></div>' +
        '<div class="formula-box"><b>Ahorro mensual</b><code>ahorro del periodo / meses del periodo</code><span class="muted">Meses del periodo: ' + U.formatNumber(m.mesesPeriodo, 4) + '.</span></div>' +
        '<div class="formula-box"><b>FTE equivalente</b><code>ahorro mensual / ' + App.config.jornadaHorasMes + ' h</code><span class="muted">Jornada supuesta de 8 h × 21 días.</span></div>' +
        '<div class="formula-box"><b>Prioridad</b><code>' + U.formatNumber(w.impacto, 0) + '% × impacto + ' + U.formatNumber(w.esfuerzo, 0) + '% × (100 − esfuerzo)</code><span class="muted">Impacto = 50% ahorro/mes + 20% frecuencia + 15% personas + 15% potencial.</span></div>' +
        '</div>') +

      App.components.card('Cómo actualizar los datos', 'Pipeline reproducible en Python',
        '<p class="muted">Desde la raíz del repositorio:</p>' +
        '<pre class="code-block">python scripts/build_data.py\npython scripts/verify_data.py</pre>' +
        '<ol class="check-list numbered">' +
        '<li>Coloque <code>Bitacora Procesos.xlsx</code> en la carpeta padre del repositorio o use <code>--source</code>. La hoja debe llamarse <code>bitacora procesos</code> y tener los 14 encabezados del documento 10.</li>' +
        '<li>Ejecute el pipeline: limpia, normaliza, canoniza personas y genera <code>app/data/*.js</code>.</li>' +
        '<li>Ejecute la verificación: valida conteos, horas, áreas y calidad.</li>' +
        '<li>Recargue la aplicación. Las iniciativas se conservan en <code>localStorage</code>.</li>' +
        '<li>Exporte un respaldo JSON antes y después de cada actualización.</li>' +
        '</ol>' +
        '<p class="muted small">Requisitos: Python 3.11+ con <code>pandas</code> y <code>openpyxl</code>. Instale con <code>python -m pip install -r scripts/requirements.txt</code>. Plantilla con datos ficticios: <code>docs/plantilla-bitacora-ejemplo.xlsx</code>. Si el Excel cambia de formato, consulte <code>docs/10-formato-de-entrada-y-adaptacion.md</code>.</p>') +
      '</div>' +

      App.components.card('Privacidad, alcance y advertencias', 'Lo que la aplicación sí y no hace',
        '<div class="grid grid-2">' +
        '<ul class="check-list">' +
        '<li><b>No envía datos a internet.</b> Todo se ejecuta en el navegador.</li>' +
        '<li><b>No almacena la cédula.</b> Solo se usa en el pipeline para unificar nombres; no se escribe en la salida.</li>' +
        '<li><b>Modo privacidad:</b> enmascara nombres en pantalla con alias estables.</li>' +
        '<li><b>Sin backend:</b> las iniciativas viven en <code>localStorage</code> y en el respaldo JSON.</li>' +
        '</ul>' +
        '<ul class="check-list">' +
        '<li><b>No es una evaluación de desempeño.</b> La carga es autodiligenciada.</li>' +
        '<li><b>No promete ahorros.</b> Las cifras son estimaciones que deben validarse y medirse.</li>' +
        '<li><b>No reemplaza el proceso formal.</b> El proceso analítico es una unidad de priorización.</li>' +
        '<li><b>No es multiusuario.</b> Para trabajo concurrente se requiere la fase 3 del roadmap.</li>' +
        '</ul>' +
        '</div>') +

      App.components.card('Glosario rápido', 'Términos usados en la aplicación',
        '<div class="glossary">' +
        '<div><b>Registro</b><p>Una fila de la bitácora: persona, fecha, horas, detalle y clasificación.</p></div>' +
        '<div><b>Proceso analítico</b><p>Agrupación por área + categoría. Es la unidad de priorización.</p></div>' +
        '<div><b>Categoría</b><p>Clasificación temática derivada del detalle (13 categorías, incluida Otros).</p></div>' +
        '<div><b>Potencial</b><p>Juicio de automatización: Alto, Medio o Bajo, con un % de ahorro base.</p></div>' +
        '<div><b>Iniciativa</b><p>Unidad de mejora trazable, con dueño, estado, impacto e historial.</p></div>' +
        '<div><b>Quick win</b><p>Impacto alto y esfuerzo bajo. Se ejecuta primero y se mide.</p></div>' +
        '</div>') +
      '</div>';
  }

  App.views = App.views || {};
  App.views.documentacion = {
    title: 'Documentación',
    subtitle: 'Metodología, arquitectura, operación y gobierno',
    render: render,
    mount: function () {}
  };
})(window);
