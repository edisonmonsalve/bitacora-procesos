/* =========================================================================
   views-quality.js — Calidad del dato, reglas, supuestos y tareas repetitivas.
   ========================================================================= */
(function (global) {
  'use strict';

  var App = global.App;
  var A = App.analytics;
  var C = App.components;
  var U = App.utils;
  var cfg = App.config;
  var esc = U.escapeHtml;

  function semaforoLabel(value) {
    return value === 'verde' ? 'Aceptable' : (value === 'amarillo' ? 'Vigilar' : 'Crítico');
  }

  function semaforoDot(value) {
    return '<span class="semaforo ' + esc(value) + '" title="' + esc(semaforoLabel(value)) + '"></span>' +
      '<span class="semaforo-text">' + esc(semaforoLabel(value)) + '</span>';
  }

  function indicator(label, item, threshold, recommendation) {
    return '<tr><td><b>' + esc(label) + '</b></td>' +
      '<td class="num">' + U.formatInt(item.n) + '</td>' +
      '<td class="num">' + U.formatPct(item.pct, 2) + '</td>' +
      '<td class="muted">' + esc(threshold) + '</td>' +
      '<td>' + semaforoDot(item.semaforo) + '</td>' +
      '<td class="muted">' + esc(recommendation) + '</td></tr>';
  }

  function exampleTable(records) {
    if (!records || !records.length) { return '<p class="muted">Sin ejemplos.</p>'; }
    return '<div class="table-wrap"><table class="data compact"><thead><tr><th>Fecha</th><th>Persona</th><th>Área</th><th>Detalle</th><th class="num">Horas</th></tr></thead><tbody>' +
      records.map(function (r) {
        return '<tr><td class="nowrap">' + esc(U.formatDate(r.fecha)) + '</td>' +
          '<td class="nowrap">' + esc(App.viewsCore.displayPersona(r.persona)) + '</td>' +
          '<td>' + esc(r.area) + '</td>' +
          '<td class="cell-detail">' + esc(U.truncate(r.detalle || 'Sin detalle', 120)) + '</td>' +
          '<td class="num">' + U.formatNumber(r.duracionHoras, 2) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function render() {
    var core = App.viewsCore;
    var q = A.quality;
    var m = A.meta || {};
    var agg = A.agg;
    var months = m.meses || [];
    var repeated = A.repeated || [];
    var areasNoMapeadas = m.areasNoMapeadas || [];

    var indicators = '<div class="table-wrap"><table class="data"><caption class="sr-only">Indicadores de calidad del dato</caption><thead><tr>' +
      '<th>Indicador</th><th class="num">Registros</th><th class="num">%</th><th>Umbral verde/amarillo</th><th>Semáforo</th><th>Recomendación</th>' +
      '</tr></thead><tbody>' +
      indicator('Sin horas', q.sinHoras, '< 0,5% / 0,5–2%', 'Revisar registros sin hora de inicio o fin.') +
      indicator('Duración > 8 h', q.mayor8h, '< 2% / 2–5%', 'Validar si son jornadas reales o errores de digitación.') +
      indicator('Detalle < 15 caracteres', q.detalleCorto, '< 2% / 2–5%', 'Pedir descripciones más específicas en la captura.') +
      indicator('Duplicados exactos', q.duplicados, '< 0,5% / 0,5–2%', 'Revisar duplicados en el formulario o en la carga.') +
      '<tr><td><b>Áreas sin mapear</b></td><td class="num">' + U.formatInt(q.areasNoMapeadas) + '</td>' +
      '<td class="num">' + U.formatPct(q.areasNoMapeadasPct, 1) + '</td><td class="muted">0% / &lt; 1%</td>' +
      '<td>' + semaforoDot(q.semaforoAreas) + '</td><td class="muted">Actualizar el mapa local de áreas (scripts/area-map.json).</td></tr>' +
      '<tr><td><b>Sin clasificar (heurística)</b></td><td class="num">' + U.formatInt(q.sinClasificar) + '</td>' +
      '<td class="num">' + U.formatPct(q.sinClasificarPct, 2) + '</td><td class="muted">Informativo</td>' +
      '<td><span class="badge badge-neutral">Revisar muestra</span></td><td class="muted">Ajustar reglas o validar con el dueño del proceso.</td></tr>' +
      '</tbody></table></div>';

    var monthRows = months.map(function (x) {
      return '<tr><td class="nowrap">' + esc(x.mes) + '</td><td class="num">' + U.formatInt(x.registros) + '</td>' +
        '<td class="num">' + U.formatHours(x.horas, 1) + '</td><td class="num">' + U.formatInt(x.usuarios) + '</td></tr>';
    }).join('');

    var repeatedRows = repeated.slice(0, 30).map(function (t, index) {
      return '<tr><td class="num muted">' + (index + 1) + '</td>' +
        '<td class="cell-detail">' + esc(U.truncate(t.ejemplo, 150)) + '</td>' +
        '<td>' + esc(t.categoria) + '</td>' +
        '<td class="num">' + U.formatInt(t.registros) + '</td>' +
        '<td class="num">' + U.formatInt(t.personas) + '</td>' +
        '<td class="num">' + U.formatHours(t.horas, 1) + '</td>' +
        '<td class="num">' + U.formatHours(t.ahorro, 1) + '</td></tr>';
    }).join('');

    var dupRows = (q.duplicateGroups || []).slice(0, 10).map(function (d) {
      return '<tr><td class="num">' + U.formatInt(d.registros) + '</td><td class="nowrap">' + esc(U.formatDate(d.fecha)) + '</td>' +
        '<td>' + esc(App.viewsCore.displayPersona(d.persona)) + '</td>' +
        '<td class="cell-detail">' + esc(U.truncate(d.ejemplo || '', 140)) + '</td></tr>';
    }).join('');

    var rulesRows = cfg.categorias.map(function (c) {
      return '<tr><td><span class="color-dot" style="background:' + esc(c.color) + '"></span><b>' + esc(c.nombre) + '</b></td>' +
        '<td>' + C.potentialBadge(c.potencial) + '</td>' +
        '<td class="num">' + U.formatPct(c.pctAhorro, 0) + '</td>' +
        '<td class="num">' + U.formatInt(c.esfuerzo) + '</td></tr>';
    }).join('');

    var unclassified = (agg.unclassified || []).slice(0, 12);

    return '<div class="view-stack">' +
      '<div class="kpi-grid">' +
      C.kpi({ label: 'Sin horas', value: U.formatInt(q.sinHoras.n), hint: U.formatPct(q.sinHoras.pct, 2) + ' del total', icon: 'clock', tone: q.sinHoras.semaforo === 'rojo' ? 'danger' : '' }) +
      C.kpi({ label: 'Duración > 8 h', value: U.formatInt(q.mayor8h.n), hint: U.formatPct(q.mayor8h.pct, 2) + ' del total', icon: 'alert' }) +
      C.kpi({ label: 'Detalle corto', value: U.formatInt(q.detalleCorto.n), hint: U.formatPct(q.detalleCorto.pct, 2) + ' del total', icon: 'file' }) +
      C.kpi({ label: 'Duplicados exactos', value: U.formatInt(q.duplicados.n), hint: U.formatPct(q.duplicados.pct, 2) + ' del total', icon: 'layers' }) +
      C.kpi({ label: 'Persona-día > 12 h', value: U.formatInt(q.personaDia12h), hint: U.formatInt(q.personaDia24h) + ' superan 24 h', icon: 'users' }) +
      C.kpi({ label: 'Tareas repetitivas', value: U.formatInt(q.repetidas.grupos), hint: U.formatHours(q.repetidas.horas, 0) + ' en ' + U.formatInt(q.repetidas.registros) + ' registros', icon: 'refresh' }) +
      '</div>' +

      C.card('Indicadores de calidad', 'Semáforo calculado sobre ' + U.formatInt(q.total) + ' registros',
        indicators,
        '<button type="button" class="btn btn-ghost btn-sm" data-quality-export> ' + U.icon('download') + ' Exportar hallazgos</button>') +

      '<div class="grid grid-2">' +
      C.card('Participación por mes', 'Usuarios activos y registros. La caída puede deberse a menor diligenciamiento.',
        '<div class="table-wrap"><table class="data compact"><thead><tr><th>Mes</th><th class="num">Registros</th><th class="num">Horas</th><th class="num">Usuarios activos</th></tr></thead><tbody>' +
        (monthRows || '<tr><td colspan="4" class="muted">Sin datos.</td></tr>') + '</tbody></table></div>') +
      C.card('Áreas no mapeadas', 'Áreas del texto original que no están en el mapa canónico',
        areasNoMapeadas.length
          ? '<div class="chips">' + areasNoMapeadas.map(function (a) { return '<span class="chip">' + esc(a) + '</span>'; }).join('') + '</div>'
          : '<div class="success-box">' + U.icon('check') + '<div><b>Todas las áreas están mapeadas.</b><p>' +
          U.formatInt(m.areasOriginales) + ' denominaciones originales se normalizaron en ' + U.formatInt(m.areasNormalizadas) + ' áreas canónicas.</p></div></div>') +
      '</div>' +

      C.card('Tareas repetitivas', 'Grupos con 5 o más registros equivalentes (detalle normalizado). Ordenados por horas.',
        '<div class="table-wrap"><table class="data"><thead><tr><th class="num">#</th><th>Detalle representativo</th><th>Categoría</th><th class="num">Ejecuciones</th><th class="num">Personas</th><th class="num">Horas</th><th class="num">Ahorro</th></tr></thead><tbody>' +
        (repeatedRows || '<tr><td colspan="7" class="muted">Sin tareas repetitivas con el umbral actual.</td></tr>') + '</tbody></table></div>' +
        '<p class="muted small mt-8">Candidatas a estandarización o automatización. Requieren validación con el dueño antes de comprometer ahorro.</p>') +

      '<div class="grid grid-2">' +
      C.card('Reglas de clasificación y supuestos', 'La primera regla que coincide define la categoría.',
        '<div class="table-wrap"><table class="data compact"><thead><tr><th>Categoría</th><th>Potencial</th><th class="num">% ahorro base</th><th class="num">Esfuerzo</th></tr></thead><tbody>' +
        rulesRows + '</tbody></table></div>') +
      C.card('Supuestos y advertencias', 'Qué debe validarse antes de usar las cifras',
        '<ul class="check-list">' +
        '<li>El ahorro es una estimación: horas × % de ahorro de la categoría.</li>' +
        '<li>La jornada de ' + cfg.jornadaHorasMes + ' h/mes es un supuesto para calcular FTE.</li>' +
        '<li>La clasificación es heurística y puede confundir actividades mixtas.</li>' +
        '<li>El campo Fecha entrada es la fecha de diligenciamiento, no necesariamente la de ejecución.</li>' +
        '<li>La caída de participación en los últimos meses puede subestimar la carga real.</li>' +
        '<li>No se incluye costo/hora; el modelo queda preparado para una fase posterior.</li>' +
        '<li>Los nombres se canonizaron por cédula y la cédula no se almacena en la app.</li>' +
        '</ul>') +
      '</div>' +

      '<div class="grid grid-2">' +
      C.card('Ejemplos: registros sin horas', 'Máximo 10 ejemplos', '<details open>' + exampleTable(q.ejemplosSinHoras) + '</details>') +
      C.card('Ejemplos: duración mayor a 8 h', 'Máximo 10 ejemplos', exampleTable(q.ejemplosMayor8h)) +
      '</div>' +
      '<div class="grid grid-2">' +
      C.card('Ejemplos: detalle corto', 'Menos de 15 caracteres', exampleTable(q.ejemplosCortos)) +
      C.card('Duplicados exactos', 'Mismos datos de persona, fecha, horas y detalle',
        '<div class="table-wrap"><table class="data compact"><thead><tr><th class="num">Repeticiones</th><th>Fecha</th><th>Persona</th><th>Detalle</th></tr></thead><tbody>' +
        (dupRows || '<tr><td colspan="4" class="muted">Sin duplicados.</td></tr>') + '</tbody></table></div>') +
      '</div>' +
      C.card('Ejemplos sin clasificar', 'Registros que no coincidieron con ninguna regla (máximo 12)',
        exampleTable(unclassified)) +
      '</div>';
  }

  function exportQuality() {
    var q = A.quality;
    var columns = [
      { key: 'indicador', label: 'Indicador' },
      { key: 'registros', label: 'Registros' },
      { key: 'pct', label: '%' },
      { key: 'semaforo', label: 'Semáforo' },
      { key: 'umbral', label: 'Umbral verde/amarillo' }
    ];
    var rows = [
      { indicador: 'Sin horas', registros: q.sinHoras.n, pct: q.sinHoras.pct, semaforo: q.sinHoras.semaforo, umbral: '< 0,5% / 0,5–2%' },
      { indicador: 'Duración > 8 h', registros: q.mayor8h.n, pct: q.mayor8h.pct, semaforo: q.mayor8h.semaforo, umbral: '< 2% / 2–5%' },
      { indicador: 'Detalle < 15 caracteres', registros: q.detalleCorto.n, pct: q.detalleCorto.pct, semaforo: q.detalleCorto.semaforo, umbral: '< 2% / 2–5%' },
      { indicador: 'Duplicados exactos', registros: q.duplicados.n, pct: q.duplicados.pct, semaforo: q.duplicados.semaforo, umbral: '< 0,5% / 0,5–2%' },
      { indicador: 'Áreas sin mapear', registros: q.areasNoMapeadas, pct: q.areasNoMapeadasPct, semaforo: q.semaforoAreas, umbral: '0% / < 1%' }
    ];
    U.downloadFile('bitacora-calidad-' + U.todayIso() + '.csv', U.toCsv(columns, rows), 'text/csv');
    C.toast('Hallazgos de calidad exportados.', 'success');
  }

  function mount(root) {
    var btn = root.querySelector('[data-quality-export]');
    if (btn) { btn.addEventListener('click', exportQuality); }
  }

  App.views = App.views || {};
  App.views.calidad = {
    title: 'Calidad',
    subtitle: 'Hallazgos, reglas, supuestos y tareas repetitivas',
    render: render,
    mount: mount
  };
})(window);
