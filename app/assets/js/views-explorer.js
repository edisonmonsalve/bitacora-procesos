/* =========================================================================
   views-explorer.js — Explorador de registros individuales.
   ========================================================================= */
(function (global) {
  'use strict';

  var App = global.App;
  var A = App.analytics;
  var C = App.components;
  var U = App.utils;
  var esc = U.escapeHtml;

  var DEFAULT = {
    search: '', area: '', grupo: '', tipoActividad: '', accion: '',
    potencial: '', categoria: '', desde: '', hasta: ''
  };

  function filters() {
    var s = App.state;
    if (!s.filters.explorador) { s.filters.explorador = Object.assign({}, DEFAULT); }
    return s.filters.explorador;
  }

  function render() {
    var core = App.viewsCore;
    var m = A.meta || {};
    var f = filters();
    var catalog = (m.catalogo) || {};
    var grupos = catalog.grupos || [];
    return '<div class="view-stack">' +
      '<section class="filter-panel card">' +
      '<div class="filter-top">' +
      '<div class="search-box">' + U.icon('search') +
      '<input type="search" data-exp-filter="search" value="' + esc(f.search) + '" placeholder="Buscar persona, área, detalle, categoría, acción…" aria-label="Buscar registros">' +
      '</div>' +
      '<div class="filter-actions">' +
      '<button type="button" class="btn btn-ghost" data-exp-clear>' + U.icon('refresh') + ' Limpiar</button>' +
      '<button type="button" class="btn btn-primary" data-exp-export>' + U.icon('download') + ' Exportar CSV</button>' +
      '</div></div>' +
      '<div class="filter-grid">' +
      '<label class="field"><span>Área</span><select data-exp-filter="area">' + core.options(catalog.areas || [], f.area, 'Todas') + '</select></label>' +
      '<label class="field"><span>Grupo</span><select data-exp-filter="grupo">' + core.options(grupos, f.grupo, 'Todos') + '</select></label>' +
      '<label class="field"><span>Categoría</span><select data-exp-filter="categoria">' +
      core.options(App.config.categorias.map(function (c) { return { value: c.id, label: c.nombre }; }), f.categoria, 'Todas') + '</select></label>' +
      '<label class="field"><span>Potencial</span><select data-exp-filter="potencial">' + core.options(['Alto', 'Medio', 'Bajo'], f.potencial, 'Todos') + '</select></label>' +
      '<label class="field"><span>Tipo de actividad</span><select data-exp-filter="tipoActividad">' + core.options(catalog.tipos || [], f.tipoActividad, 'Todos') + '</select></label>' +
      '<label class="field"><span>Acción</span><select data-exp-filter="accion">' + core.options(catalog.acciones || [], f.accion, 'Todas') + '</select></label>' +
      '<label class="field"><span>Desde</span><input type="date" data-exp-filter="desde" value="' + esc(f.desde) + '"></label>' +
      '<label class="field"><span>Hasta</span><input type="date" data-exp-filter="hasta" value="' + esc(f.hasta) + '"></label>' +
      '</div></section>' +
      '<section id="exp-results" aria-live="polite"></section>' +
      '</div>';
  }

  function sortFiltered(list) {
    var sort = App.state.sort.explorador || { key: 'fecha', dir: 'desc' };
    var getters = {
      fecha: function (r) { return (r.fecha || '') + ' ' + (r.horaInicio || ''); },
      persona: function (r) { return r.persona; },
      area: function (r) { return r.area; },
      horas: function (r) { return r.duracionHoras; },
      ahorro: function (r) { return r.ahorro; },
      categoria: function (r) { return r.catNombre; }
    };
    return U.sortBy(list, getters[sort.key] || getters.fecha, sort.dir);
  }

  function filtered() {
    return sortFiltered(A.filterRecords(filters()));
  }

  function refresh() {
    var host = document.getElementById('exp-results');
    if (!host) { return; }
    var list = filtered();
    App.state.cache.explorador = list;
    var perPage = 30;
    var page = Math.max(1, Math.min(App.state.pages.explorador || 1, Math.max(1, Math.ceil(list.length / perPage))));
    App.state.pages.explorador = page;
    var start = (page - 1) * perPage;
    var rows = list.slice(start, start + perPage);
    var hours = list.reduce(function (acc, r) { return acc + r.duracionHoras; }, 0);
    var saving = list.reduce(function (acc, r) { return acc + r.ahorro; }, 0);
    var alto = list.reduce(function (acc, r) { return acc + (r.potencial === 'Alto' ? r.duracionHoras : 0); }, 0);
    var sort = App.state.sort.explorador || { key: 'fecha', dir: 'desc' };

    var tableRows = rows.map(function (r, index) {
      var realIndex = start + index;
      return '<tr class="clickable" data-exp-row="' + realIndex + '" tabindex="0">' +
        '<td class="nowrap">' + esc(U.formatDate(r.fecha)) + '</td>' +
        '<td class="nowrap">' + esc(App.viewsCore.displayPersona(r.persona)) + '</td>' +
        '<td>' + esc(r.area) + '</td>' +
        '<td><span class="color-dot" style="background:' + esc(r.catColor) + '"></span>' +
        '<span title="' + esc(r.catNombre) + '">' + esc(r.catCorto) + '</span></td>' +
        '<td class="cell-detail">' + esc(U.truncate(r.detalle || 'Sin detalle', 110)) + '</td>' +
        '<td class="num nowrap">' + U.formatNumber(r.duracionHoras, 2) + ' h</td>' +
        '<td>' + C.potentialBadge(r.potencial) + '</td>' +
        '<td class="nowrap">' + esc(r.accion) + '</td>' +
        '</tr>';
    }).join('');

    var summary = '<div class="result-summary">' +
      '<span><b>' + U.formatInt(list.length) + '</b> registros</span>' +
      '<span><b>' + U.formatHours(hours, 1) + '</b> registradas</span>' +
      '<span><b>' + U.formatHours(saving, 1) + '</b> ahorro estimado</span>' +
      '<span><b>' + U.formatPct(A.safeDiv(alto, hours) * 100, 1) + '</b> alto potencial</span>' +
      '</div>';

    var toolbar = '<div class="table-toolbar">' +
      '<div class="toolbar-left">' + summary + '</div>' +
      '<label class="inline-field"><span>Ordenar por</span><select data-exp-sort>' +
      App.viewsCore.options([
        { value: 'fecha:desc', label: 'Fecha (reciente)' },
        { value: 'fecha:asc', label: 'Fecha (antigua)' },
        { value: 'horas:desc', label: 'Horas (mayor)' },
        { value: 'ahorro:desc', label: 'Ahorro estimado' },
        { value: 'persona:asc', label: 'Persona (A-Z)' },
        { value: 'area:asc', label: 'Área (A-Z)' },
        { value: 'categoria:asc', label: 'Categoría (A-Z)' }
      ], sort.key + ':' + sort.dir) + '</select></label></div>';

    var table = list.length
      ? '<div class="table-wrap"><table class="data"><caption class="sr-only">Registros de la bitácora filtrados</caption><thead><tr>' +
      '<th>Fecha</th><th>Persona</th><th>Área</th><th>Categoría</th><th>Detalle</th><th class="num">Duración</th><th>Potencial</th><th>Acción</th>' +
      '</tr></thead><tbody>' + tableRows + '</tbody></table></div>' +
      C.pagination(list.length, page, perPage, 'exp-page')
      : C.emptyState('Sin registros para los filtros', 'Ajuste la búsqueda o limpie los filtros para ver el total.', 'search');

    host.innerHTML = toolbar + table +
      '<p class="muted small mt-12">Haga clic en una fila para ver el detalle completo. El CSV exporta todo el resultado filtrado, no solo la página.</p>';
  }

  function exportCsv() {
    var list = filtered();
    var columns = [
      { key: 'fecha', label: 'Fecha' },
      { key: 'persona', label: 'Persona' },
      { key: 'area', label: 'Área' },
      { key: 'categoria', label: 'Categoría' },
      { key: 'tipoActividad', label: 'Tipo actividad' },
      { key: 'accion', label: 'Acción' },
      { key: 'subproceso', label: 'Subproceso' },
      { key: 'detalle', label: 'Detalle' },
      { key: 'duracionHoras', label: 'Duración (h)' },
      { key: 'potencial', label: 'Potencial' },
      { key: 'ahorro', label: 'Ahorro estimado (h)' }
    ];
    var rows = list.map(function (r) {
      return {
        fecha: r.fecha,
        persona: App.viewsCore.displayPersona(r.persona),
        area: r.area,
        categoria: r.catNombre,
        tipoActividad: r.tipoActividad,
        accion: r.accion,
        subproceso: r.subproceso,
        detalle: r.detalle,
        duracionHoras: r.duracionHoras,
        potencial: r.potencial,
        ahorro: r.ahorro
      };
    });
    U.downloadFile('bitacora-filtrada-' + U.todayIso() + '.csv', U.toCsv(columns, rows), 'text/csv');
    C.toast(U.formatInt(list.length) + ' registros exportados.', 'success');
  }

  function mount(root) {
    var s = App.state;
    var search = root.querySelector('[data-exp-filter="search"]');
    var runSearch = U.debounce(function () {
      filters().search = search.value;
      s.pages.explorador = 1;
      refresh();
    }, 250);
    search.addEventListener('input', runSearch);

    root.querySelectorAll('[data-exp-filter]').forEach(function (input) {
      if (input === search) { return; }
      input.addEventListener('change', function () {
        filters()[input.getAttribute('data-exp-filter')] = input.value;
        s.pages.explorador = 1;
        refresh();
      });
    });

    root.querySelector('[data-exp-clear]').addEventListener('click', function () {
      s.filters.explorador = Object.assign({}, DEFAULT);
      s.pages.explorador = 1;
      App.renderCurrent();
    });

    root.querySelector('[data-exp-export]').addEventListener('click', exportCsv);

    root.addEventListener('change', function (event) {
      if (event.target.matches('[data-exp-sort]')) {
        var parts = event.target.value.split(':');
        s.sort.explorador = { key: parts[0], dir: parts[1] };
        refresh();
      }
    });

    root.addEventListener('click', function (event) {
      var pageBtn = event.target.closest('[data-exp-page]');
      if (pageBtn && !pageBtn.disabled) {
        s.pages.explorador = Number(pageBtn.getAttribute('data-exp-page'));
        refresh();
        return;
      }
      var row = event.target.closest('[data-exp-row]');
      if (row) {
        var index = Number(row.getAttribute('data-exp-row'));
        var record = (s.cache.explorador || [])[index];
        if (record) { App.viewsCore.openRecordModal(record); }
      }
    });

    root.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') { return; }
      var row = event.target.closest('[data-exp-row]');
      if (row) {
        var record = (s.cache.explorador || [])[Number(row.getAttribute('data-exp-row'))];
        if (record) { App.viewsCore.openRecordModal(record); }
      }
    });

    refresh();
  }

  App.views = App.views || {};
  App.views.explorador = {
    title: 'Explorador',
    subtitle: 'Registros individuales, filtros y evidencia',
    render: render,
    mount: mount
  };
})(window);
