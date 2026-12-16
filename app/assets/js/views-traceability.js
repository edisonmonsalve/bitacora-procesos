/* =========================================================================
   views-traceability.js — Trazabilidad de iniciativas: kanban, tabla, CRUD.
   ========================================================================= */
(function (global) {
  'use strict';

  var App = global.App;
  var A = App.analytics;
  var S = App.storage;
  var C = App.components;
  var U = App.utils;
  var esc = U.escapeHtml;

  var DEFAULT = { search: '', estado: '', area: '', modo: 'kanban' };

  function processLabel(item) {
    if (!item.origenProceso) { return ''; }
    var p = A.getProcess(item.origenProceso);
    if (p) { return p.categoria; }
    return (item.procesoSnapshot && item.procesoSnapshot.categoria) || '';
  }

  function filters() {
    var s = App.state;
    if (!s.filters.trazabilidad) { s.filters.trazabilidad = Object.assign({}, DEFAULT); }
    return s.filters.trazabilidad;
  }

  function render() {
    var core = App.viewsCore;
    var m = A.meta || {};
    var f = filters();
    var stats = S.stats();
    var items = S.list();
    return '<div class="view-stack">' +
      '<section class="trace-toolbar card">' +
      '<div class="trace-toolbar-main"><div><h2>Trazabilidad de procesos clave</h2>' +
      '<p>Qué se mejora, en qué área, quién lo ejecuta, quién es dueño y en qué estado va.</p></div>' +
      '<div class="filter-actions">' +
      '<button type="button" class="btn btn-ghost" data-trace-seed>' + U.icon('target') + ' Oportunidades sugeridas</button>' +
      '<button type="button" class="btn btn-primary" data-trace-new>' + U.icon('plus') + ' Nueva iniciativa</button>' +
      '</div></div>' +
      '<div class="kpi-grid kpi-grid-4">' +
      C.kpi({ label: 'Iniciativas', value: U.formatInt(stats.total), hint: U.formatInt(stats.activas) + ' activas', icon: 'route' }) +
      C.kpi({ label: 'Ahorro comprometido/mes', value: stats.ahorroMensual + ' h', hint: 'Suma de iniciativas cargadas', icon: 'target', tone: 'accent' }) +
      C.kpi({ label: 'Horas/mes en alcance', value: stats.horasMensual + ' h', hint: 'Procesos bajo intervención', icon: 'clock' }) +
      C.kpi({ label: 'Fechas vencidas', value: U.formatInt(stats.overdue), hint: 'Iniciativas activas con compromiso vencido', icon: 'alert', tone: stats.overdue ? 'danger' : '' }) +
      '</div>' +
      '<div class="trace-actions">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-trace-json>' + U.icon('download') + ' Exportar JSON</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-trace-csv>' + U.icon('download') + ' Exportar CSV</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-trace-import>' + U.icon('upload') + ' Importar JSON</button>' +
      '<button type="button" class="btn btn-danger-ghost btn-sm" data-trace-reset>' + U.icon('trash') + ' Reiniciar datos locales</button>' +
      '<input type="file" id="trace-import" accept=".json,application/json" hidden>' +
      '<span class="muted small">Respalde el JSON periódicamente. El navegador puede borrar los datos locales.</span>' +
      '</div>' +
      '<div class="filter-grid filter-grid-3 mt-16">' +
      '<label class="field"><span>Buscar</span><input type="search" data-trace-filter="search" value="' + esc(f.search) + '" placeholder="Nombre, área, dueño…"></label>' +
      '<label class="field"><span>Estado</span><select data-trace-filter="estado">' + core.estadoOptions(f.estado, 'Todos') + '</select></label>' +
      '<label class="field"><span>Área</span><select data-trace-filter="area">' + core.options((m.catalogo && m.catalogo.areas) || [], f.area, 'Todas') + '</select></label>' +
      '</div>' +
      '<div class="mode-switch" role="group" aria-label="Vista de iniciativas">' +
      '<button type="button" class="mode-btn' + (f.modo === 'kanban' ? ' active' : '') + '" data-trace-mode="kanban">' + U.icon('layers') + ' Kanban</button>' +
      '<button type="button" class="mode-btn' + (f.modo === 'tabla' ? ' active' : '') + '" data-trace-mode="tabla">' + U.icon('file') + ' Tabla</button>' +
      '</div>' +
      '</section>' +
      (items.length ? '<section id="trace-results" aria-live="polite"></section>' :
        '<section class="card">' + C.emptyState('Aún no hay iniciativas', 'Cree una iniciativa desde un proceso, desde el botón "Nueva iniciativa" o cargue las oportunidades sugeridas.', 'route') +
        '<div class="center actions-center"><button type="button" class="btn btn-primary" data-trace-new>' + U.icon('plus') + ' Crear la primera</button>' +
        '<button type="button" class="btn btn-ghost" data-trace-seed>' + U.icon('target') + ' Cargar oportunidades sugeridas</button></div></section>') +
      '</div>';
  }

  function filtered() {
    var f = filters();
    var search = U.normalize(f.search).toLowerCase();
    return S.list().filter(function (i) {
      if (f.estado && i.estado !== f.estado) { return false; }
      if (f.area && i.area !== f.area) { return false; }
      if (search) {
        var hay = U.normalize([i.nombre, i.area, i.categoria, i.duenoProceso, i.analistaResponsable, i.id, processLabel(i)].join(' ')).toLowerCase();
        if (hay.indexOf(search) === -1) { return false; }
      }
      return true;
    }).sort(function (a, b) {
      return String(b.actualizadoEn).localeCompare(String(a.actualizadoEn));
    });
  }

  function card(item) {
    var overdue = S.isOverdue(item);
    var personas = (item.personasInvolucradas || []).length;
    var process = processLabel(item);
    return '<article class="kanban-card" data-initiative="' + esc(item.id) + '" tabindex="0">' +
      '<div class="kanban-card-top"><span class="initiative-id">' + esc(item.id) + '</span>' + C.priorityBadge(item.prioridad) + '</div>' +
      '<h4>' + esc(item.nombre) + '</h4>' +
      '<p class="kanban-area">' + esc(item.area) + '</p>' +
      (process ? '<p class="kanban-process">' + U.icon('route') + ' ' + esc(process) + '</p>' : '') +
      '<div class="kanban-meta"><span>' + U.icon('users') + ' ' + esc(item.duenoProceso || 'Sin dueño') + '</span>' +
      '<span>' + U.icon('target') + ' ' + U.formatHours(item.impacto.ahorroHorasMes, 1) + '/mes</span>' +
      (personas ? '<span>' + U.icon('users') + ' ' + personas + ' personas</span>' : '') + '</div>' +
      '<div class="kanban-foot"><span class="' + (overdue ? 'overdue' : 'muted') + ' small">' +
      (item.fechaCompromiso ? U.formatDate(item.fechaCompromiso) : 'Sin fecha') + '</span>' +
      '<select class="state-select" data-card-state="' + esc(item.id) + '" aria-label="Cambiar estado de ' + esc(item.id) + '">' +
      App.viewsCore.estadoOptions(item.estado) + '</select></div>' +
      '</article>';
  }

  function kanban(list) {
    var columns = App.config.estados.map(function (estado) {
      var items = list.filter(function (i) { return i.estado === estado.id; });
      return '<div class="kanban-col">' +
        '<header class="kanban-head"><span class="status-dot" style="background:' + esc(estado.color) + '"></span>' +
        '<h3>' + esc(estado.id) + '</h3><span class="kanban-count">' + items.length + '</span></header>' +
        '<div class="kanban-cards">' +
        (items.length ? items.map(card).join('') : '<p class="kanban-empty">Sin iniciativas</p>') +
        '</div></div>';
    }).join('');
    return '<div class="kanban">' + columns + '</div>';
  }

  function table(list) {
    var perPage = 25;
    var page = Math.max(1, Math.min(App.state.pages.trazabilidad || 1, Math.max(1, Math.ceil(list.length / perPage))));
    App.state.pages.trazabilidad = page;
    var rows = list.slice((page - 1) * perPage, page * perPage).map(function (item) {
      var overdue = S.isOverdue(item);
      var process = processLabel(item);
      return '<tr class="clickable" data-initiative-row="' + esc(item.id) + '" tabindex="0">' +
        '<td class="nowrap"><span class="initiative-id">' + esc(item.id) + '</span></td>' +
        '<td><div class="cell-main">' + esc(item.nombre) + '</div><div class="cell-sub">' + esc(item.area) +
        (process ? ' · ' + esc(process) : '') + '</div></td>' +
        '<td>' + esc(item.duenoProceso || '—') + '</td>' +
        '<td>' + C.statusBadge(item.estado) + '</td>' +
        '<td>' + C.priorityBadge(item.prioridad) + '</td>' +
        '<td class="num nowrap">' + U.formatHours(item.impacto.ahorroHorasMes, 1) + '</td>' +
        '<td class="nowrap ' + (overdue ? 'overdue' : '') + '">' + (item.fechaCompromiso ? U.formatDate(item.fechaCompromiso) : '—') + '</td>' +
        '<td class="nowrap muted small">' + U.formatDateTime(item.actualizadoEn) + '</td>' +
        '</tr>';
    }).join('');
    return '<div class="table-wrap"><table class="data"><caption class="sr-only">Iniciativas de trazabilidad</caption><thead><tr>' +
      '<th>ID</th><th>Iniciativa</th><th>Dueño</th><th>Estado</th><th>Prioridad</th><th class="num">Ahorro/mes</th><th>Compromiso</th><th>Actualizado</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      C.pagination(list.length, page, perPage, 'trace-page');
  }

  function refresh() {
    var host = document.getElementById('trace-results');
    if (!host || !S.list().length) { return; }
    var list = filtered();
    if (!list.length) {
      host.innerHTML = C.emptyState('Sin iniciativas para los filtros', 'Ajuste la búsqueda o limpie los filtros.', 'search');
      return;
    }
    host.innerHTML = filters().modo === 'tabla' ? table(list) :
      '<p class="muted small mb-8">Kanban por estado. Use el selector de cada tarjeta para moverla. Clic en la tarjeta para ver la ficha y el historial.</p>' + kanban(list);
  }

  function importFile(file) {
    if (!file) { return; }
    if (file.size > 5 * 1024 * 1024) {
      C.toast('El archivo supera 5 MB.', 'danger');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      C.confirmAction({
        title: 'Importar respaldo JSON',
        message: 'Se reemplazarán las iniciativas y ajustes actuales por el contenido del archivo.',
        detail: 'Exporte un respaldo del estado actual antes de continuar si tiene cambios sin guardar.',
        confirmText: 'Importar',
        danger: true
      }).then(function (ok) {
        if (!ok) { return; }
        try {
          S.importJson(String(reader.result || ''));
          C.toast('Respaldo importado correctamente.', 'success');
          App.renderCurrent();
        } catch (err) {
          C.toast(err.message || 'No se pudo importar el archivo.', 'danger');
        }
      });
    };
    reader.onerror = function () { C.toast('No se pudo leer el archivo.', 'danger'); };
    reader.readAsText(file, 'utf-8');
  }

  function mount(root) {
    var s = App.state;
    var search = root.querySelector('[data-trace-filter="search"]');
    search.addEventListener('input', U.debounce(function () {
      filters().search = search.value;
      s.pages.trazabilidad = 1;
      refresh();
    }, 250));

    root.querySelectorAll('[data-trace-filter]').forEach(function (input) {
      if (input === search) { return; }
      input.addEventListener('change', function () {
        filters()[input.getAttribute('data-trace-filter')] = input.value;
        s.pages.trazabilidad = 1;
        refresh();
      });
    });

    root.addEventListener('click', function (event) {
      if (event.target.closest('[data-trace-new]')) {
        App.viewsCore.openInitiativeForm();
        return;
      }
      if (event.target.closest('[data-trace-seed]')) {
        App.viewsCore.seedInitiatives();
        return;
      }
      if (event.target.closest('[data-trace-json]')) {
        App.viewsCore.exportInitiativesJson();
        C.toast('Respaldo JSON generado.', 'success');
        return;
      }
      if (event.target.closest('[data-trace-csv]')) {
        App.viewsCore.exportInitiativesCsv();
        C.toast('CSV de iniciativas generado.', 'success');
        return;
      }
      if (event.target.closest('[data-trace-import]')) {
        var input = document.getElementById('trace-import');
        if (input) { input.click(); }
        return;
      }
      if (event.target.closest('[data-trace-reset]')) {
        C.confirmAction({
          title: 'Reiniciar datos locales',
          message: 'Se eliminarán todas las iniciativas y su historial de este navegador.',
          detail: 'Esta acción no se puede deshacer. Exporte el JSON antes de continuar.',
          confirmText: 'Eliminar todo',
          danger: true
        }).then(function (ok) {
          if (!ok) { return; }
          S.resetData();
          C.toast('Datos locales reiniciados.', 'success');
          App.renderCurrent();
        });
        return;
      }
      var mode = event.target.closest('[data-trace-mode]');
      if (mode) {
        filters().modo = mode.getAttribute('data-trace-mode');
        App.renderCurrent();
        return;
      }
      var pageBtn = event.target.closest('[data-trace-page]');
      if (pageBtn && !pageBtn.disabled) {
        s.pages.trazabilidad = Number(pageBtn.getAttribute('data-trace-page'));
        refresh();
        return;
      }
      if (event.target.closest('select')) { return; }
      var cardEl = event.target.closest('[data-initiative]');
      if (cardEl) {
        App.viewsCore.openInitiativeDrawer(cardEl.getAttribute('data-initiative'));
        return;
      }
      var row = event.target.closest('[data-initiative-row]');
      if (row) { App.viewsCore.openInitiativeDrawer(row.getAttribute('data-initiative-row')); }
    });

    root.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') { return; }
      if (event.target.closest('select')) { return; }
      var cardEl = event.target.closest('[data-initiative]');
      if (cardEl) {
        App.viewsCore.openInitiativeDrawer(cardEl.getAttribute('data-initiative'));
        return;
      }
      var row = event.target.closest('[data-initiative-row]');
      if (row) { App.viewsCore.openInitiativeDrawer(row.getAttribute('data-initiative-row')); }
    });

    root.addEventListener('change', function (event) {
      var select = event.target.closest('[data-card-state]');
      if (select) {
        try {
          S.changeState(select.getAttribute('data-card-state'), select.value);
          C.toast('Estado actualizado a ' + select.value + '.', 'success');
          App.renderCurrent();
        } catch (err) {
          C.toast(err.message, 'danger');
        }
      }
      if (event.target.id === 'trace-import') {
        importFile(event.target.files && event.target.files[0]);
        event.target.value = '';
      }
    });

    refresh();
  }

  App.views = App.views || {};
  App.views.trazabilidad = {
    title: 'Trazabilidad',
    subtitle: 'Iniciativas, responsables, estados e historial auditable',
    render: render,
    mount: mount
  };
})(window);
