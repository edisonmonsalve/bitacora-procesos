/* =========================================================================
   components.js — Componentes de interfaz reutilizables.
   ========================================================================= */
(function (global) {
  'use strict';

  var U = global.App.utils;
  var config = global.App.config;
  var esc = U.escapeHtml;

  function kpi(opts) {
    var o = opts || {};
    return '<article class="kpi-card ' + esc(o.tone || '') + '">' +
      '<div class="kpi-top">' +
      '<span class="kpi-label">' + esc(o.label) + '</span>' +
      (o.icon ? '<span class="kpi-icon">' + U.icon(o.icon) + '</span>' : '') +
      '</div>' +
      '<div class="kpi-value">' + esc(o.value) + '</div>' +
      (o.hint ? '<div class="kpi-hint">' + esc(o.hint) + '</div>' : '') +
      (o.extra || '') +
      '</article>';
  }

  function badge(text, tone) {
    return '<span class="badge badge-' + esc(tone || 'neutral') + '">' + esc(text) + '</span>';
  }

  function potentialBadge(potencial) {
    var tone = potencial === 'Alto' ? 'danger' : (potencial === 'Medio' ? 'warning' : 'success');
    return '<span class="badge badge-' + tone + '">' + esc(potencial) + '</span>';
  }

  function priorityBadge(value) {
    var tone = value === 'Alta' ? 'danger' : (value === 'Media' ? 'warning' : (value === 'Baja' ? 'success' : 'neutral'));
    return '<span class="badge badge-' + tone + '">' + esc(value) + '</span>';
  }

  function statusBadge(estado) {
    var e = config.estadoPorId[estado];
    var color = e ? e.color : '#64748b';
    return '<span class="status-badge"><span class="status-dot" style="background:' + esc(color) + '"></span>' + esc(estado) + '</span>';
  }

  function sectionHeader(title, subtitle, actions) {
    return '<div class="section-head">' +
      '<div><h2>' + esc(title) + '</h2>' + (subtitle ? '<p>' + esc(subtitle) + '</p>' : '') + '</div>' +
      (actions ? '<div class="section-actions">' + actions + '</div>' : '') +
      '</div>';
  }

  function card(title, subtitle, body, actions, className) {
    return '<section class="card ' + esc(className || '') + '">' +
      (title || actions ? '<header class="card-head"><div><h3>' + esc(title || '') + '</h3>' +
        (subtitle ? '<p>' + esc(subtitle) + '</p>' : '') + '</div>' +
        (actions ? '<div class="card-actions">' + actions + '</div>' : '') + '</header>' : '') +
      '<div class="card-body">' + body + '</div></section>';
  }

  function emptyState(title, message, iconName) {
    return '<div class="empty-state">' +
      '<div class="empty-icon">' + U.icon(iconName || 'info') + '</div>' +
      '<h3>' + esc(title) + '</h3>' +
      '<p>' + esc(message) + '</p>' +
      '</div>';
  }

  function alertBox(message, type) {
    return '<div class="alert alert-' + esc(type || 'info') + '">' +
      '<span class="alert-icon">' + U.icon(type === 'danger' ? 'alert' : 'info') + '</span>' +
      '<div>' + message + '</div></div>';
  }

  function pagination(total, page, perPage, prefix) {
    var pages = Math.max(1, Math.ceil(total / perPage));
    var current = Math.max(1, Math.min(page, pages));
    var from = total ? (current - 1) * perPage + 1 : 0;
    var to = Math.min(total, current * perPage);
    var p = prefix || 'page';
    var buttons = '';
    var start = Math.max(1, current - 2);
    var end = Math.min(pages, start + 4);
    start = Math.max(1, end - 4);
    for (var i = start; i <= end; i++) {
      buttons += '<button type="button" class="page-btn' + (i === current ? ' active' : '') + '" data-' + p + '="' + i + '"' +
        (i === current ? ' aria-current="page"' : '') + '>' + i + '</button>';
    }
    return '<div class="pagination">' +
      '<span class="pagination-info">' + U.formatInt(from) + '–' + U.formatInt(to) + ' de ' + U.formatInt(total) + '</span>' +
      '<div class="pagination-controls">' +
      '<button type="button" class="page-btn" data-' + p + '="' + (current - 1) + '"' + (current <= 1 ? ' disabled' : '') + ' aria-label="Página anterior">‹</button>' +
      buttons +
      '<button type="button" class="page-btn" data-' + p + '="' + (current + 1) + '"' + (current >= pages ? ' disabled' : '') + ' aria-label="Página siguiente">›</button>' +
      '</div></div>';
  }

  function statPill(label, value, color) {
    return '<div class="stat-pill"><span class="stat-pill-label">' + esc(label) + '</span>' +
      '<strong' + (color ? ' style="color:' + esc(color) + '"' : '') + '>' + esc(value) + '</strong></div>';
  }

  function ensureDialog(id, className) {
    var dialog = document.getElementById(id);
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = id;
      dialog.className = className || 'modal';
      document.body.appendChild(dialog);
    }
    return dialog;
  }

  function openModal(opts) {
    var o = opts || {};
    var dialog = ensureDialog('app-modal', 'modal');
    dialog.className = 'modal' + (o.wide ? ' modal-wide' : '');
    dialog.innerHTML = '<div class="modal-card">' +
      '<header class="modal-head"><div><h2>' + (o.title || '') + '</h2>' +
      (o.subtitle ? '<p>' + (o.subtitle) + '</p>' : '') + '</div>' +
      '<button type="button" class="icon-btn" data-close-modal aria-label="Cerrar">' + U.icon('close') + '</button></header>' +
      '<div class="modal-body">' + (o.body || '') + '</div>' +
      (o.footer ? '<footer class="modal-footer">' + o.footer + '</footer>' : '') +
      '</div>';
    if (!dialog.open) { dialog.showModal(); }
    return dialog;
  }

  function closeModal() {
    var dialog = document.getElementById('app-modal');
    if (dialog && dialog.open) { dialog.close(); }
  }

  function openDrawer(opts) {
    var o = opts || {};
    var dialog = ensureDialog('app-drawer', 'drawer');
    dialog.innerHTML = '<div class="drawer-card">' +
      '<header class="drawer-head"><div><h2>' + (o.title || '') + '</h2>' +
      (o.subtitle ? '<p>' + (o.subtitle) + '</p>' : '') + '</div>' +
      '<button type="button" class="icon-btn" data-close-drawer aria-label="Cerrar">' + U.icon('close') + '</button></header>' +
      '<div class="drawer-body">' + (o.body || '') + '</div>' +
      (o.footer ? '<footer class="drawer-footer">' + o.footer + '</footer>' : '') +
      '</div>';
    if (!dialog.open) { dialog.showModal(); }
    return dialog;
  }

  function closeDrawer() {
    var dialog = document.getElementById('app-drawer');
    if (dialog && dialog.open) { dialog.close(); }
  }

  function confirmAction(opts) {
    var o = opts || {};
    return new Promise(function (resolve) {
      var dialog = ensureDialog('confirm-modal', 'modal confirm-modal');
      var settled = false;
      function finish(value) {
        if (settled) { return; }
        settled = true;
        dialog.close();
        resolve(value);
      }
      dialog.innerHTML = '<div class="modal-card modal-small">' +
        '<header class="modal-head"><div><h2>' + esc(o.title || 'Confirmar') + '</h2></div></header>' +
        '<div class="modal-body"><p>' + esc(o.message || '¿Desea continuar?') + '</p>' +
        (o.detail ? '<p class="muted">' + esc(o.detail) + '</p>' : '') + '</div>' +
        '<footer class="modal-footer">' +
        '<button type="button" class="btn btn-ghost" data-confirm-cancel>' + esc(o.cancelText || 'Cancelar') + '</button>' +
        '<button type="button" class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-confirm-ok>' + esc(o.confirmText || 'Confirmar') + '</button>' +
        '</footer></div>';
      dialog.querySelector('[data-confirm-cancel]').addEventListener('click', function () { finish(false); });
      dialog.querySelector('[data-confirm-ok]').addEventListener('click', function () { finish(true); });
      dialog.addEventListener('close', function () { finish(false); }, { once: true });
      if (!dialog.open) { dialog.showModal(); }
    });
  }

  function toast(message, type, timeout) {
    var container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    var el = document.createElement('div');
    el.className = 'toast toast-' + (type || 'info');
    el.innerHTML = '<span class="toast-icon">' + U.icon(type === 'danger' ? 'alert' : (type === 'success' ? 'check' : 'info')) + '</span>' +
      '<span>' + esc(message) + '</span>';
    container.appendChild(el);
    setTimeout(function () {
      el.classList.add('toast-out');
      setTimeout(function () { el.remove(); }, 250);
    }, timeout || 3200);
  }

  function init() {
    document.addEventListener('click', function (event) {
      if (event.target.closest('[data-close-modal]')) { closeModal(); }
      if (event.target.closest('[data-close-drawer]')) { closeDrawer(); }
    });
    ['app-modal', 'app-drawer', 'confirm-modal'].forEach(function (id) {
      var dialog = document.getElementById(id);
      if (dialog) {
        dialog.addEventListener('click', function (event) {
          if (event.target === dialog) { dialog.close(); }
        });
      }
    });
  }

  global.App.components = {
    kpi: kpi,
    badge: badge,
    potentialBadge: potentialBadge,
    priorityBadge: priorityBadge,
    statusBadge: statusBadge,
    sectionHeader: sectionHeader,
    card: card,
    emptyState: emptyState,
    alertBox: alertBox,
    pagination: pagination,
    statPill: statPill,
    openModal: openModal,
    closeModal: closeModal,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    confirmAction: confirmAction,
    toast: toast,
    init: init
  };
})(window);
