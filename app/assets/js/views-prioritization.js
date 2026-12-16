/* =========================================================================
   views-prioritization.js — Ranking y matriz impacto / esfuerzo.
   ========================================================================= */
(function (global) {
  'use strict';

  var App = global.App;
  var A = App.analytics;
  var C = App.components;
  var Ch = App.charts;
  var U = App.utils;
  var esc = U.escapeHtml;
  var S = App.storage;

  var DEFAULT = { search: '', area: '', categoria: '' };

  function filters() {
    var s = App.state;
    if (!s.filters.priorizacion) { s.filters.priorizacion = Object.assign({}, DEFAULT); }
    return s.filters.priorizacion;
  }

  function weights() {
    return A.weights || App.config.priorizacionDefault;
  }

  function render() {
    var core = App.viewsCore;
    var m = A.meta || {};
    var f = filters();
    var w = weights();
    return '<div class="view-stack">' +
      '<section class="card weight-panel">' +
      '<div class="weight-head"><div><h2>Pesos de priorización</h2>' +
      '<p>La prioridad combina impacto y esfuerzo. Al mover un control, el otro se ajusta para sumar 100%.</p></div>' +
      '<div class="weight-badges"><span class="badge badge-info">Impacto ' + U.formatNumber(w.impacto, 0) + '%</span>' +
      '<span class="badge badge-neutral">Esfuerzo ' + U.formatNumber(w.esfuerzo, 0) + '%</span></div></div>' +
      '<div class="weight-grid">' +
      '<label class="weight-control"><span>Peso del impacto <b data-w-label="impacto">' + U.formatNumber(w.impacto, 0) + '%</b></span>' +
      '<input type="range" min="0" max="100" step="5" value="' + w.impacto + '" data-weight="impacto" aria-label="Peso del impacto"></label>' +
      '<label class="weight-control"><span>Peso del esfuerzo <b data-w-label="esfuerzo">' + U.formatNumber(w.esfuerzo, 0) + '%</b></span>' +
      '<input type="range" min="0" max="100" step="5" value="' + w.esfuerzo + '" data-weight="esfuerzo" aria-label="Peso del esfuerzo"></label>' +
      '</div>' +
      '<div class="formula-box"><code>prioridad = ' + U.formatNumber(w.impacto, 0) + '% × impacto + ' +
      U.formatNumber(w.esfuerzo, 0) + '% × (100 − esfuerzo)</code>' +
      '<span class="muted">Impacto = 50% ahorro/mes + 20% frecuencia + 15% personas + 15% potencial.</span>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-weight-reset>' + U.icon('refresh') + ' Restablecer 65/35</button></div>' +
      '<div class="filter-grid filter-grid-3 mt-16">' +
      '<label class="field"><span>Buscar proceso</span><input type="search" data-prio-filter="search" value="' + esc(f.search) + '" placeholder="Área o categoría…"></label>' +
      '<label class="field"><span>Área</span><select data-prio-filter="area">' + core.options((m.catalogo && m.catalogo.areas) || [], f.area, 'Todas') + '</select></label>' +
      '<label class="field"><span>Categoría</span><select data-prio-filter="categoria">' +
      core.options(App.config.categorias.map(function (c) { return { value: c.id, label: c.nombre }; }), f.categoria, 'Todas') + '</select></label>' +
      '</div></section>' +
      '<section id="prio-results" aria-live="polite"></section>' +
      '</div>';
  }

  function filtered() {
    var f = filters();
    var search = U.normalize(f.search).toLowerCase();
    return A.processes.filter(function (p) {
      if (f.area && p.area !== f.area) { return false; }
      if (f.categoria && p.categoriaId !== f.categoria) { return false; }
      if (search) {
        var hay = U.normalize(p.area + ' ' + p.categoria).toLowerCase();
        if (hay.indexOf(search) === -1) { return false; }
      }
      return true;
    });
  }

  function quadrantBadge(q) {
    var tone = q === 'Quick win' ? 'success' : (q === 'Estratégico' ? 'info' : (q === 'Relleno' ? 'warning' : 'danger'));
    return '<span class="badge badge-' + tone + '">' + esc(q) + '</span>';
  }

  function quadrantColor(q) {
    if (q === 'Quick win') { return '#0d9488'; }
    if (q === 'Estratégico') { return '#4f46e5'; }
    if (q === 'Relleno') { return '#d97706'; }
    return '#dc2626';
  }

  function refresh() {
    var host = document.getElementById('prio-results');
    if (!host) { return; }
    A.recomputePriorities(weights());
    var list = filtered();
    var perPage = 40;
    var page = Math.max(1, Math.min(App.state.pages.priorizacion || 1, Math.max(1, Math.ceil(list.length / perPage))));
    App.state.pages.priorizacion = page;
    var top = list.slice(0, 60);
    var quick = list.filter(function (p) { return p.cuadrante === 'Quick win'; }).length;
    var strategic = list.filter(function (p) { return p.cuadrante === 'Estratégico'; }).length;
    var topSaving = list.slice(0, 10).reduce(function (acc, p) { return acc + p.ahorroMes; }, 0);
    var best = list[0];

    var summary = '<div class="stat-row">' +
      C.statPill('Procesos', U.formatInt(list.length)) +
      C.statPill('Quick wins', U.formatInt(quick), '#0d9488') +
      C.statPill('Estratégicos', U.formatInt(strategic), '#4f46e5') +
      C.statPill('Ahorro top 10', U.formatHours(topSaving, 1), 'var(--primary)') +
      C.statPill('Mejor prioridad', best ? U.formatNumber(best.prioridad, 1) : '—', '#16a34a') +
      '</div>';

    var scatterPoints = top.map(function (p) {
      return {
        id: p.id,
        x: p.impacto,
        y: p.esfuerzo,
        registros: p.registros,
        color: quadrantColor(p.cuadrante),
        label: p.catCorto + ' · ' + p.area,
        meta: 'prioridad ' + U.formatNumber(p.prioridad, 1) + ', ahorro ' + U.formatHours(p.ahorroMes, 1) + '/mes'
      };
    });

    var matrix = '<div class="grid grid-2 grid-matrix">' +
      C.card('Matriz impacto / esfuerzo', 'Se muestran los ' + top.length + ' procesos con mayor prioridad. Clic en un punto para abrir la ficha.',
        Ch.scatter(scatterPoints, { ariaLabel: 'Matriz de impacto y esfuerzo de procesos' })) +
      C.card('Cómo leer la matriz', 'Decisión rápida',
        '<div class="quadrant-guide">' +
        '<div class="qg-item"><span class="qg-dot" style="background:#0d9488"></span><div><b>Quick win</b><p>Impacto alto, esfuerzo bajo. Ejecutar primero y medir.</p></div></div>' +
        '<div class="qg-item"><span class="qg-dot" style="background:#4f46e5"></span><div><b>Estratégico</b><p>Impacto alto, esfuerzo alto. Planificar con patrocinio y fases.</p></div></div>' +
        '<div class="qg-item"><span class="qg-dot" style="background:#d97706"></span><div><b>Relleno</b><p>Impacto bajo, esfuerzo bajo. Hacer si hay capacidad.</p></div></div>' +
        '<div class="qg-item"><span class="qg-dot" style="background:#dc2626"></span><div><b>Cuestionable</b><p>Impacto bajo, esfuerzo alto. Revisar si el problema está bien definido.</p></div></div>' +
        '</div>' +
        '<p class="muted small mt-12">El esfuerzo es una estimación base por categoría. Ajustarlo en la ficha de la iniciativa con el equipo técnico.</p>') +
      '</div>';

    var rows = list.slice((page - 1) * perPage, page * perPage).map(function (p, index) {
      var rank = (page - 1) * perPage + index + 1;
      return '<tr class="clickable" data-process="' + esc(p.id) + '" tabindex="0">' +
        '<td class="num muted">' + rank + '</td>' +
        '<td><div class="cell-main">' + esc(p.catCorto) + '</div><div class="cell-sub">' + esc(p.area) + '</div></td>' +
        '<td>' + C.potentialBadge(p.potencial) + '</td>' +
        '<td class="num">' + U.formatNumber(p.impacto, 1) + '</td>' +
        '<td class="num">' + U.formatNumber(p.esfuerzo, 0) + '</td>' +
        '<td class="num"><b class="score-strong">' + U.formatNumber(p.prioridad, 1) + '</b></td>' +
        '<td>' + quadrantBadge(p.cuadrante) + '</td>' +
        '<td class="num nowrap">' + U.formatHours(p.ahorroMes, 1) + '</td>' +
        '<td class="actions-cell"><button type="button" class="btn btn-primary btn-xs" data-create-process="' + esc(p.id) + '">' +
        U.icon('plus') + ' Iniciativa</button></td>' +
        '</tr>';
    }).join('');

    var table = list.length
      ? C.card('Ranking de procesos', 'Orden descendente por prioridad con los pesos actuales',
        '<div class="table-wrap"><table class="data"><caption class="sr-only">Ranking de procesos por prioridad</caption><thead><tr>' +
        '<th class="num">#</th><th>Proceso</th><th>Potencial</th><th class="num">Impacto</th><th class="num">Esfuerzo</th>' +
        '<th class="num">Prioridad</th><th>Cuadrante</th><th class="num">Ahorro/mes</th><th class="actions-cell">Acción</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
        C.pagination(list.length, page, perPage, 'prio-page'))
      : C.emptyState('Sin procesos para los filtros', 'Ajuste la búsqueda o limpie los filtros.', 'target');

    host.innerHTML = summary + matrix + table;
  }

  function persistWeights(impacto, esfuerzo) {
    try {
      S.updateSettings({ pesos: { impacto: impacto, esfuerzo: esfuerzo } });
    } catch (err) { /* la vista sigue funcionando en memoria */ }
  }

  function mount(root) {
    var s = App.state;
    var impact = root.querySelector('[data-weight="impacto"]');
    var effort = root.querySelector('[data-weight="esfuerzo"]');
    var labelI = root.querySelector('[data-w-label="impacto"]');
    var labelE = root.querySelector('[data-w-label="esfuerzo"]');
    var saveWeights = U.debounce(persistWeights, 500);
    var refreshDebounced = U.debounce(refresh, 90);

    function apply(source) {
      var vi = Number(impact.value);
      var ve = Number(effort.value);
      if (source === 'impacto') { ve = 100 - vi; effort.value = ve; }
      else { vi = 100 - ve; impact.value = vi; }
      labelI.textContent = vi + '%';
      labelE.textContent = ve + '%';
      A.recomputePriorities({ impacto: vi, esfuerzo: ve });
      saveWeights(vi, ve);
      refreshDebounced();
    }

    impact.addEventListener('input', function () { apply('impacto'); });
    effort.addEventListener('input', function () { apply('esfuerzo'); });

    root.querySelector('[data-weight-reset]').addEventListener('click', function () {
      var def = App.config.priorizacionDefault;
      S.updateSettings({ pesos: { impacto: def.impacto, esfuerzo: def.esfuerzo } });
      A.recomputePriorities(def);
      App.renderCurrent();
    });

    var search = root.querySelector('[data-prio-filter="search"]');
    search.addEventListener('input', U.debounce(function () {
      filters().search = search.value;
      s.pages.priorizacion = 1;
      refresh();
    }, 250));

    root.querySelectorAll('[data-prio-filter]').forEach(function (input) {
      if (input === search) { return; }
      input.addEventListener('change', function () {
        filters()[input.getAttribute('data-prio-filter')] = input.value;
        s.pages.priorizacion = 1;
        refresh();
      });
    });

    root.addEventListener('click', function (event) {
      var createBtn = event.target.closest('[data-create-process]');
      if (createBtn) {
        event.stopPropagation();
        var proc = A.getProcess(createBtn.getAttribute('data-create-process'));
        if (proc) { App.viewsCore.openInitiativeForm(App.viewsCore.prefillFromProcess(proc)); }
        return;
      }
      var pageBtn = event.target.closest('[data-prio-page]');
      if (pageBtn && !pageBtn.disabled) {
        s.pages.priorizacion = Number(pageBtn.getAttribute('data-prio-page'));
        refresh();
        return;
      }
      var point = event.target.closest('[data-process-id]');
      if (point) {
        App.viewsCore.openProcessDrawer(point.getAttribute('data-process-id'));
        return;
      }
      var row = event.target.closest('[data-process]');
      if (row) { App.viewsCore.openProcessDrawer(row.getAttribute('data-process')); }
    });

    root.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') { return; }
      var point = event.target.closest('[data-process-id]');
      if (point) {
        App.viewsCore.openProcessDrawer(point.getAttribute('data-process-id'));
        return;
      }
      var row = event.target.closest('[data-process]');
      if (row) { App.viewsCore.openProcessDrawer(row.getAttribute('data-process')); }
    });

    refresh();
  }

  App.views = App.views || {};
  App.views.priorizacion = {
    title: 'Priorización',
    subtitle: 'Ranking transparente según impacto, esfuerzo y potencial',
    render: render,
    mount: mount
  };
})(window);
