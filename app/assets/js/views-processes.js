/* =========================================================================
   views-processes.js — Análisis por proceso (área + categoría).
   ========================================================================= */
(function (global) {
  'use strict';

  var App = global.App;
  var A = App.analytics;
  var C = App.components;
  var U = App.utils;
  var esc = U.escapeHtml;

  var DEFAULT = { search: '', area: '', categoria: '', potencial: '' };

  function filters() {
    var s = App.state;
    if (!s.filters.procesos) { s.filters.procesos = Object.assign({}, DEFAULT); }
    return s.filters.procesos;
  }

  function render() {
    var core = App.viewsCore;
    var m = A.meta || {};
    var f = filters();
    var catalog = m.catalogo || {};
    return '<div class="view-stack">' +
      '<section class="filter-panel card">' +
      '<div class="filter-top">' +
      '<div class="search-box">' + U.icon('search') +
      '<input type="search" data-proc-filter="search" value="' + esc(f.search) + '" placeholder="Buscar área o categoría…" aria-label="Buscar procesos">' +
      '</div>' +
      '<div class="filter-actions">' +
      '<button type="button" class="btn btn-ghost" data-proc-clear>' + U.icon('refresh') + ' Limpiar</button>' +
      '</div></div>' +
      '<div class="filter-grid filter-grid-3">' +
      '<label class="field"><span>Área</span><select data-proc-filter="area">' + core.options(catalog.areas || [], f.area, 'Todas') + '</select></label>' +
      '<label class="field"><span>Categoría</span><select data-proc-filter="categoria">' +
      core.options(App.config.categorias.map(function (c) { return { value: c.id, label: c.nombre }; }), f.categoria, 'Todas') + '</select></label>' +
      '<label class="field"><span>Potencial</span><select data-proc-filter="potencial">' + core.options(['Alto', 'Medio', 'Bajo'], f.potencial, 'Todos') + '</select></label>' +
      '</div></section>' +
      '<section id="proc-results" aria-live="polite"></section>' +
      '</div>';
  }

  function potentialOrder(p) {
    return p === 'Alto' ? 3 : (p === 'Medio' ? 2 : 1);
  }

  function filtered() {
    var f = filters();
    var search = U.normalize(f.search).toLowerCase();
    var list = A.processes.filter(function (p) {
      if (f.area && p.area !== f.area) { return false; }
      if (f.categoria && p.categoriaId !== f.categoria) { return false; }
      if (f.potencial && p.potencial !== f.potencial) { return false; }
      if (search) {
        var hay = U.normalize(p.area + ' ' + p.categoria + ' ' + p.catCorto).toLowerCase();
        if (hay.indexOf(search) === -1) { return false; }
      }
      return true;
    });
    var sort = App.state.sort.procesos || { key: 'prioridad', dir: 'desc' };
    var getters = {
      area: function (p) { return p.area; },
      categoria: function (p) { return p.categoria; },
      potencial: function (p) { return potentialOrder(p.potencial); },
      registros: function (p) { return p.registros; },
      horas: function (p) { return p.horas; },
      horasMes: function (p) { return p.horasMes; },
      personasCount: function (p) { return p.personasCount; },
      ahorroMes: function (p) { return p.ahorroMes; },
      impacto: function (p) { return p.impacto; },
      esfuerzo: function (p) { return p.esfuerzo; },
      prioridad: function (p) { return p.prioridad; }
    };
    return U.sortBy(list, getters[sort.key] || getters.prioridad, sort.dir);
  }

  function sortTh(key, label, align) {
    var s = App.state.sort.procesos || { key: 'prioridad', dir: 'desc' };
    var active = s.key === key;
    var arrow = active ? (s.dir === 'asc' ? '↑' : '↓') : '↕';
    return '<th class="' + (align || '') + '"><button type="button" class="th-sort' + (active ? ' active' : '') +
      '" data-sort-proc="' + esc(key) + '">' + esc(label) + ' <span class="sort-arrow">' + arrow + '</span></button></th>';
  }

  function refresh() {
    var host = document.getElementById('proc-results');
    if (!host) { return; }
    var list = filtered();
    var perPage = 40;
    var page = Math.max(1, Math.min(App.state.pages.procesos || 1, Math.max(1, Math.ceil(list.length / perPage))));
    App.state.pages.procesos = page;
    var rows = list.slice((page - 1) * perPage, page * perPage);
    var totals = list.reduce(function (acc, p) {
      acc.registros += p.registros;
      acc.horas += p.horas;
      acc.ahorroMes += p.ahorroMes;
      if (p.cuadrante === 'Quick win') { acc.quickWins += 1; }
      return acc;
    }, { registros: 0, horas: 0, ahorroMes: 0, quickWins: 0 });

    var tableRows = rows.map(function (p) {
      return '<tr class="clickable" data-process="' + esc(p.id) + '" tabindex="0">' +
        '<td><div class="cell-main">' + esc(p.area) + '</div><div class="cell-sub">' + esc(p.tipoProyecto) + '</div></td>' +
        '<td><span class="color-dot" style="background:' + esc(p.color) + '"></span>' + esc(p.categoria) + '</td>' +
        '<td>' + C.potentialBadge(p.potencial) + '</td>' +
        '<td class="num">' + U.formatInt(p.registros) + '</td>' +
        '<td class="num nowrap">' + U.formatHours(p.horas, 1) + '</td>' +
        '<td class="num nowrap">' + U.formatHours(p.horasMes, 1) + '</td>' +
        '<td class="num">' + U.formatInt(p.personasCount) + '</td>' +
        '<td class="num nowrap"><b>' + U.formatHours(p.ahorroMes, 1) + '</b></td>' +
        '<td class="num"><div class="score"><b>' + U.formatNumber(p.prioridad, 1) + '</b>' +
        '<span class="score-bar"><i style="width:' + Math.max(2, p.prioridad).toFixed(1) + '%"></i></span></div></td>' +
        '<td class="actions-cell"><button type="button" class="btn btn-primary btn-xs" data-create-process="' + esc(p.id) + '">' + U.icon('plus') + ' Iniciativa</button></td>' +
        '</tr>';
    }).join('');

    var summary = '<div class="stat-row">' +
      C.statPill('Procesos', U.formatInt(list.length)) +
      C.statPill('Registros', U.formatInt(totals.registros)) +
      C.statPill('Horas', U.formatHours(totals.horas, 0)) +
      C.statPill('Ahorro/mes', U.formatHours(totals.ahorroMes, 1), 'var(--primary)') +
      C.statPill('Quick wins', U.formatInt(totals.quickWins), '#0d9488') +
      '</div>';

    var table = list.length
      ? '<div class="table-wrap"><table class="data"><caption class="sr-only">Procesos analíticos por área y categoría</caption><thead><tr>' +
      sortTh('area', 'Área') + sortTh('categoria', 'Categoría') + sortTh('potencial', 'Potencial') +
      sortTh('registros', 'Registros', 'num') + sortTh('horas', 'Horas', 'num') + sortTh('horasMes', 'Horas/mes', 'num') +
      sortTh('personasCount', 'Personas', 'num') + sortTh('ahorroMes', 'Ahorro/mes', 'num') + sortTh('prioridad', 'Prioridad', 'num') +
      '<th class="actions-cell">Acción</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>' +
      C.pagination(list.length, page, perPage, 'proc-page')
      : C.emptyState('Sin procesos para los filtros', 'Pruebe con otra área, categoría o limpia los filtros.', 'layers');

    host.innerHTML = summary + table +
      '<p class="muted small mt-12">Un proceso analítico agrupa registros por área y categoría. No reemplaza el proceso formal de negocio: es una unidad de priorización que debe validarse con el dueño.</p>';
  }

  function mount(root) {
    var s = App.state;
    var search = root.querySelector('[data-proc-filter="search"]');
    search.addEventListener('input', U.debounce(function () {
      filters().search = search.value;
      s.pages.procesos = 1;
      refresh();
    }, 250));

    root.querySelectorAll('[data-proc-filter]').forEach(function (input) {
      if (input === search) { return; }
      input.addEventListener('change', function () {
        filters()[input.getAttribute('data-proc-filter')] = input.value;
        s.pages.procesos = 1;
        refresh();
      });
    });

    root.querySelector('[data-proc-clear]').addEventListener('click', function () {
      s.filters.procesos = Object.assign({}, DEFAULT);
      s.pages.procesos = 1;
      App.renderCurrent();
    });

    root.addEventListener('click', function (event) {
      var sortBtn = event.target.closest('[data-sort-proc]');
      if (sortBtn) {
        var key = sortBtn.getAttribute('data-sort-proc');
        var sort = s.sort.procesos;
        if (sort.key === key) {
          sort.dir = sort.dir === 'asc' ? 'desc' : 'asc';
        } else {
          var textKeys = ['area', 'categoria'];
          sort.key = key;
          sort.dir = textKeys.indexOf(key) >= 0 ? 'asc' : 'desc';
        }
        refresh();
        return;
      }
      var createBtn = event.target.closest('[data-create-process]');
      if (createBtn) {
        event.stopPropagation();
        var proc = A.getProcess(createBtn.getAttribute('data-create-process'));
        if (proc) { App.viewsCore.openInitiativeForm(App.viewsCore.prefillFromProcess(proc)); }
        return;
      }
      var pageBtn = event.target.closest('[data-proc-page]');
      if (pageBtn && !pageBtn.disabled) {
        s.pages.procesos = Number(pageBtn.getAttribute('data-proc-page'));
        refresh();
        return;
      }
      var row = event.target.closest('[data-process]');
      if (row) { App.viewsCore.openProcessDrawer(row.getAttribute('data-process')); }
    });

    root.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') { return; }
      var row = event.target.closest('[data-process]');
      if (row) { App.viewsCore.openProcessDrawer(row.getAttribute('data-process')); }
    });

    refresh();
  }

  App.views = App.views || {};
  App.views.procesos = {
    title: 'Procesos',
    subtitle: 'Área + categoría: quién ejecuta, cuánto cuesta y qué se puede mejorar',
    render: render,
    mount: mount
  };
})(window);
