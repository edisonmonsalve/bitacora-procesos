/* =========================================================================
   views-dashboard.js — Panel ejecutivo.
   ========================================================================= */
(function (global) {
  'use strict';

  var App = global.App;
  var A = App.analytics;
  var C = App.components;
  var Ch = App.charts;
  var U = App.utils;
  var esc = U.escapeHtml;

  function render() {
    var core = App.viewsCore;
    var m = A.meta || {};
    var g = A.agg;
    var q = A.quality;
    var months = (g.byMes || []).filter(function (x) { return x.mes !== 'Sin fecha'; });
    var ahorroMes = A.safeDiv(g.totalAhorro, m.mesesPeriodo || 1);
    var fte = ahorroMes / App.config.jornadaHorasMes;
    var topAreas = g.byArea.slice(0, 8).map(function (a) {
      return { label: a.area, value: a.horas, color: 'var(--primary)' };
    });
    var topActions = g.byAccion.slice().sort(function (a, b) {
      return b.registros - a.registros;
    }).slice(0, 8).map(function (a) {
      return { label: a.nombre, value: a.registros, color: '#2563eb' };
    });
    var potentialSegments = [
      { label: 'Alto', value: g.potentialHours.Alto, color: '#dc2626' },
      { label: 'Medio', value: g.potentialHours.Medio, color: '#d97706' },
      { label: 'Bajo', value: g.potentialHours.Bajo, color: '#16a34a' }
    ];
    var topProcesses = A.processes.slice(0, 8);

    var insights = (A.insights || []).map(function (insight) {
      var href = '#/' + insight.vista;
      return '<li class="insight"><span class="insight-icon">' + U.icon(
        insight.tipo === 'calidad' ? 'alert' : (insight.tipo === 'proceso' ? 'target' : (insight.tipo === 'area' ? 'layers' : 'chart'))
      ) + '</span><div><h4>' + esc(insight.titulo) + '</h4><p>' + esc(insight.detalle) + '</p>' +
        '<a href="' + href + '" class="link">Explorar ' + U.icon('arrow') + '</a></div></li>';
    }).join('');

    var processRows = topProcesses.map(function (p) {
      return '<tr data-process="' + esc(p.id) + '" tabindex="0" class="clickable">' +
        '<td><div class="cell-main">' + esc(p.catCorto) + '</div><div class="cell-sub">' + esc(p.area) + '</div></td>' +
        '<td>' + C.potentialBadge(p.potencial) + '</td>' +
        '<td class="num">' + U.formatInt(p.registros) + '</td>' +
        '<td class="num">' + U.formatHours(p.horasMes, 1) + '</td>' +
        '<td class="num">' + U.formatHours(p.ahorroMes, 1) + '</td>' +
        '<td class="num"><b>' + U.formatNumber(p.prioridad, 1) + '</b></td>' +
        '</tr>';
    }).join('');

    var qualitySummary = '<div class="quality-mini">' +
      '<div class="quality-item"><span class="semaforo ' + q.sinHoras.semaforo + '"></span><div><b>' + U.formatInt(q.sinHoras.n) + '</b><span>sin horas</span></div></div>' +
      '<div class="quality-item"><span class="semaforo ' + q.mayor8h.semaforo + '"></span><div><b>' + U.formatInt(q.mayor8h.n) + '</b><span>&gt; 8 h</span></div></div>' +
      '<div class="quality-item"><span class="semaforo ' + q.detalleCorto.semaforo + '"></span><div><b>' + U.formatInt(q.detalleCorto.n) + '</b><span>detalle corto</span></div></div>' +
      '<div class="quality-item"><span class="semaforo ' + q.duplicados.semaforo + '"></span><div><b>' + U.formatInt(q.duplicados.n) + '</b><span>duplicados</span></div></div>' +
      '</div><a class="link" href="#/calidad">Revisar calidad del dato ' + U.icon('arrow') + '</a>';

    return '<div class="view-stack">' +
      '<section class="hero">' +
      '<div class="hero-main"><span class="eyebrow">Periodo analizado</span>' +
      '<h1>' + esc(U.formatDate(m.fechaMin)) + ' — ' + esc(U.formatDate(m.fechaMax)) + '</h1>' +
      '<p>' + U.formatInt(m.totalRegistros) + ' registros · ' + U.formatHours(m.horasTotal, 2) + ' · ' +
      U.formatNumber(m.mesesPeriodo, 2) + ' meses · Fuente: ' + esc(m.fuente || 'Bitacora Procesos.xlsx') + '</p></div>' +
      '<div class="hero-note">' + U.icon('info') + '<span>' + esc(App.config.textos.avisoEstimacion) + '</span></div>' +
      '</section>' +

      '<div class="kpi-grid">' +
      C.kpi({ label: 'Registros', value: U.formatInt(g.totalRegistros), hint: U.formatInt(m.personas) + ' personas · ' + U.formatInt(m.areasNormalizadas) + ' áreas', icon: 'database' }) +
      C.kpi({ label: 'Horas registradas', value: U.formatHours(g.totalHoras, 1), hint: U.formatHours(A.safeDiv(g.totalHoras, m.mesesPeriodo || 1), 1) + '/mes en promedio', icon: 'clock' }) +
      C.kpi({ label: 'Ahorro estimado/mes', value: U.formatHours(ahorroMes, 1), hint: 'Sobre ' + U.formatNumber(g.totalAhorro, 1) + ' h del periodo', icon: 'target', tone: 'accent' }) +
      C.kpi({ label: 'FTE potencial', value: U.formatNumber(fte, 1), hint: 'Jornada de ' + App.config.jornadaHorasMes + ' h/mes', icon: 'users' }) +
      C.kpi({ label: 'Horas alto potencial', value: U.formatPct(A.safeDiv(g.potentialHours.Alto, g.totalHoras) * 100, 1), hint: U.formatHours(g.potentialHours.Alto, 0) + ' automatizables', icon: 'chart', tone: 'danger' }) +
      C.kpi({ label: 'Procesos analíticos', value: U.formatInt(A.processes.length), hint: U.formatInt(A.processes.filter(function (p) { return p.impacto >= 50; }).length) + ' con impacto alto', icon: 'route' }) +
      '</div>' +

      '<div class="grid grid-2">' +
      C.card('Horas por potencial de automatización', 'Distribución de las ' + U.formatHours(g.totalHoras, 0) + ' registradas', Ch.donut(potentialSegments, {
        centerValue: U.formatInt(g.totalHoras),
        centerLabel: 'horas',
        format: function (v) { return U.formatHours(v, 0); }
      })) +
      C.card('Hallazgos del análisis', 'Lecturas automáticas para orientar la conversación', '<ul class="insight-list">' + insights + '</ul>') +
      '</div>' +

      C.card('Tendencia mensual', 'Horas registradas por mes. La caída de participación puede subestimar la carga real.', Ch.line(months.map(function (x) {
        return { label: x.mes.slice(5) + '/' + x.mes.slice(2, 4), value: x.horas };
      }), {
        format: function (v) { return U.formatHours(v, 0); },
        tickFormat: function (v) { return U.formatNumber(v, 0); },
        ariaLabel: 'Tendencia mensual de horas registradas'
      })) +

      '<div class="grid grid-2">' +
      C.card('Top áreas por horas', 'Ocho áreas con mayor carga registrada', Ch.bars(topAreas, {
        format: function (v) { return U.formatHours(v, 1); }
      })) +
      C.card('Top acciones', 'Acciones más frecuentes en la bitácora', Ch.bars(topActions, {
        format: function (v) { return U.formatInt(v) + ' reg.'; }
      })) +
      '</div>' +

      '<div class="grid grid-2 grid-wide-left">' +
      C.card('Procesos con mayor prioridad', 'Área + categoría. Clic para ver la ficha y crear una iniciativa.',
        '<div class="table-wrap"><table class="data"><thead><tr><th>Proceso</th><th>Potencial</th><th class="num">Registros</th><th class="num">Horas/mes</th><th class="num">Ahorro/mes</th><th class="num">Prioridad</th></tr></thead><tbody>' +
        (processRows || '<tr><td colspan="6" class="muted">Sin procesos.</td></tr>') + '</tbody></table></div>',
        '<a class="btn btn-ghost btn-sm" href="#/priorizacion">Ver ranking ' + U.icon('arrow') + '</a>') +
      C.card('Calidad del dato', 'Semáforo de los principales hallazgos', qualitySummary) +
      '</div>' +
      '</div>';
  }

  function mount(root) {
    root.addEventListener('click', function (event) {
      var row = event.target.closest('[data-process]');
      if (!row || event.target.closest('button, a')) { return; }
      App.viewsCore.openProcessDrawer(row.getAttribute('data-process'));
    });
    root.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') { return; }
      var row = event.target.closest('[data-process]');
      if (row) { App.viewsCore.openProcessDrawer(row.getAttribute('data-process')); }
    });
  }

  App.views = App.views || {};
  App.views.dashboard = {
    title: 'Panel',
    subtitle: 'Resumen ejecutivo de la bitácora y oportunidades',
    render: render,
    mount: mount
  };
})(window);
