/* =========================================================================
   views-people.js — Personas que ejecutan los procesos.
   ========================================================================= */
(function (global) {
  'use strict';

  var App = global.App;
  var A = App.analytics;
  var C = App.components;
  var U = App.utils;
  var esc = U.escapeHtml;

  var DEFAULT = { search: '', area: '', sort: 'horas' };

  function filters() {
    var s = App.state;
    if (!s.filters.personas) { s.filters.personas = Object.assign({}, DEFAULT); }
    return s.filters.personas;
  }

  function render() {
    var core = App.viewsCore;
    var m = A.meta || {};
    var f = filters();
    return '<div class="view-stack">' +
      C.alertBox('<b>' + U.formatInt(m.personas) + ' personas canónicas.</b> ' + esc(App.config.textos.avisoCarga) +
        ' Los nombres se unificaron por cédula; la cédula no se muestra ni se almacena en la aplicación.', 'info') +
      '<section class="filter-panel card">' +
      '<div class="filter-top">' +
      '<div class="search-box">' + U.icon('search') +
      '<input type="search" data-person-filter="search" value="' + esc(f.search) + '" placeholder="Buscar persona o área…" aria-label="Buscar personas">' +
      '</div>' +
      '<div class="filter-actions"><button type="button" class="btn btn-ghost" data-person-export>' + U.icon('download') + ' Exportar CSV</button></div>' +
      '</div>' +
      '<div class="filter-grid filter-grid-3">' +
      '<label class="field"><span>Área</span><select data-person-filter="area">' + core.options((m.catalogo && m.catalogo.areas) || [], f.area, 'Todas') + '</select></label>' +
      '<label class="field"><span>Ordenar por</span><select data-person-filter="sort">' +
      core.options([
        { value: 'horas', label: 'Horas registradas' },
        { value: 'ahorro', label: 'Ahorro estimado' },
        { value: 'registros', label: 'Registros' },
        { value: 'altoPct', label: '% alto potencial' },
        { value: 'nombre', label: 'Nombre (A-Z)' }
      ], f.sort) + '</select></label>' +
      '</div></section>' +
      '<section id="person-results" aria-live="polite"></section>' +
      '</div>';
  }

  function filtered() {
    var f = filters();
    var search = U.normalize(f.search).toLowerCase();
    var list = A.agg.byPersona.filter(function (p) {
      if (f.area) {
        var areas = p.areasAll || p.areas.map(function (a) { return a.nombre; });
        if (areas.indexOf(f.area) === -1) { return false; }
      }
      if (search) {
        var hay = U.normalize(p.persona + ' ' + p.areas.map(function (a) { return a.nombre; }).join(' ')).toLowerCase();
        if (hay.indexOf(search) === -1) { return false; }
      }
      return true;
    });
    var sort = f.sort || 'horas';
    var getters = {
      horas: function (p) { return p.horas; },
      ahorro: function (p) { return p.ahorro; },
      registros: function (p) { return p.registros; },
      altoPct: function (p) { return p.altoPct; },
      nombre: function (p) { return p.persona; }
    };
    return U.sortBy(list, getters[sort] || getters.horas, sort === 'nombre' ? 'asc' : 'desc');
  }

  function refresh() {
    var host = document.getElementById('person-results');
    if (!host) { return; }
    var list = filtered();
    App.state.cache.personas = list;
    var perPage = 30;
    var page = Math.max(1, Math.min(App.state.pages.personas || 1, Math.max(1, Math.ceil(list.length / perPage))));
    App.state.pages.personas = page;
    var rows = list.slice((page - 1) * perPage, page * perPage).map(function (p, index) {
      var realIndex = (page - 1) * perPage + index;
      var topArea = p.areas.length ? p.areas[0].nombre : '—';
      return '<tr class="clickable" data-person-row="' + realIndex + '" tabindex="0">' +
        '<td><div class="cell-main">' + esc(App.viewsCore.displayPersona(p.persona)) + '</div>' +
        '<div class="cell-sub">' + U.formatInt(p.dias) + ' días · ' + U.formatInt(p.procesos) + ' procesos</div></td>' +
        '<td>' + esc(topArea) + '</td>' +
        '<td class="num">' + U.formatInt(p.registros) + '</td>' +
        '<td class="num nowrap">' + U.formatHours(p.horas, 1) + '</td>' +
        '<td class="num">' + U.formatPct(p.altoPct, 1) + '</td>' +
        '<td class="num nowrap">' + U.formatHours(p.ahorro, 1) + '</td>' +
        '<td class="nowrap">' + U.formatDate(p.ultimaFecha) + '</td>' +
        '</tr>';
    }).join('');
    var totalHours = list.reduce(function (acc, p) { return acc + p.horas; }, 0);
    var totalSaving = list.reduce(function (acc, p) { return acc + p.ahorro; }, 0);
    var avg = list.length ? totalHours / list.length : 0;
    var summary = '<div class="stat-row">' +
      C.statPill('Personas', U.formatInt(list.length)) +
      C.statPill('Horas', U.formatHours(totalHours, 0)) +
      C.statPill('Promedio', U.formatHours(avg, 1)) +
      C.statPill('Ahorro estimado', U.formatHours(totalSaving, 0), 'var(--primary)') +
      '</div>';
    var table = list.length
      ? '<div class="table-wrap"><table class="data"><caption class="sr-only">Personas y carga registrada</caption><thead><tr>' +
      '<th>Persona</th><th>Área principal</th><th class="num">Registros</th><th class="num">Horas</th>' +
      '<th class="num">% alto</th><th class="num">Ahorro</th><th>Última actividad</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      C.pagination(list.length, page, perPage, 'person-page')
      : C.emptyState('Sin personas para los filtros', 'Ajuste la búsqueda o el área seleccionada.', 'users');
    host.innerHTML = summary + table +
      '<p class="muted small mt-12">El ahorro estimado es la suma de horas × % de ahorro por categoría. No es una medición de desempeño ni una proyección de nómina.</p>';
  }

  function exportCsv() {
    var list = filtered();
    var columns = [
      { key: 'persona', label: 'Persona' },
      { key: 'area', label: 'Área principal' },
      { key: 'registros', label: 'Registros' },
      { key: 'horas', label: 'Horas' },
      { key: 'altoPct', label: '% alto potencial' },
      { key: 'ahorro', label: 'Ahorro estimado (h)' },
      { key: 'procesos', label: 'Procesos' },
      { key: 'ultimaFecha', label: 'Última actividad' }
    ];
    var rows = list.map(function (p) {
      return {
        persona: App.viewsCore.displayPersona(p.persona),
        area: p.areas.length ? p.areas[0].nombre : '',
        registros: p.registros,
        horas: p.horas,
        altoPct: p.altoPct,
        ahorro: p.ahorro,
        procesos: p.procesos,
        ultimaFecha: p.ultimaFecha
      };
    });
    U.downloadFile('bitacora-personas-' + U.todayIso() + '.csv', U.toCsv(columns, rows), 'text/csv');
    C.toast(U.formatInt(list.length) + ' personas exportadas.', 'success');
  }

  function mount(root) {
    var s = App.state;
    var search = root.querySelector('[data-person-filter="search"]');
    search.addEventListener('input', U.debounce(function () {
      filters().search = search.value;
      s.pages.personas = 1;
      refresh();
    }, 250));
    root.querySelectorAll('[data-person-filter]').forEach(function (input) {
      if (input === search) { return; }
      input.addEventListener('change', function () {
        filters()[input.getAttribute('data-person-filter')] = input.value;
        s.pages.personas = 1;
        refresh();
      });
    });
    root.querySelector('[data-person-export]').addEventListener('click', exportCsv);
    root.addEventListener('click', function (event) {
      var pageBtn = event.target.closest('[data-person-page]');
      if (pageBtn && !pageBtn.disabled) {
        s.pages.personas = Number(pageBtn.getAttribute('data-person-page'));
        refresh();
        return;
      }
      var row = event.target.closest('[data-person-row]');
      if (row) {
        var person = (s.cache.personas || [])[Number(row.getAttribute('data-person-row'))];
        if (person) { App.viewsCore.openPersonDrawer(person.persona); }
      }
    });
    root.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') { return; }
      var row = event.target.closest('[data-person-row]');
      if (row) {
        var person = (s.cache.personas || [])[Number(row.getAttribute('data-person-row'))];
        if (person) { App.viewsCore.openPersonDrawer(person.persona); }
      }
    });
    refresh();
  }

  App.views = App.views || {};
  App.views.personas = {
    title: 'Personas',
    subtitle: 'Quién ejecuta los procesos y dónde se concentra la carga',
    render: render,
    mount: mount
  };
})(window);
