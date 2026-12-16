/* =========================================================================
   app.js — Arranque, estado global, router y eventos de la aplicación.
   ========================================================================= */
(function (global) {
  'use strict';

  var App = global.App;
  var A = App.analytics;
  var S = App.storage;
  var C = App.components;
  var U = App.utils;

  var VIEWS = ['dashboard', 'explorador', 'procesos', 'priorizacion', 'trazabilidad', 'personas', 'calidad', 'documentacion'];
  var TITLES = {
    dashboard: ['Panel', 'Resumen ejecutivo de la bitácora y oportunidades'],
    explorador: ['Explorador', 'Registros individuales, filtros y evidencia'],
    procesos: ['Procesos', 'Área + categoría: quién ejecuta, cuánto cuesta y qué se puede mejorar'],
    priorizacion: ['Priorización', 'Ranking transparente según impacto, esfuerzo y potencial'],
    trazabilidad: ['Trazabilidad', 'Iniciativas, responsables, estados e historial auditable'],
    personas: ['Personas', 'Quién ejecuta los procesos y dónde se concentra la carga'],
    calidad: ['Calidad', 'Hallazgos, reglas, supuestos y tareas repetitivas'],
    documentacion: ['Documentación', 'Metodología, arquitectura, operación y gobierno']
  };

  App.state = {
    currentView: 'dashboard',
    settings: null,
    filters: {
      explorador: null,
      procesos: null,
      priorizacion: null,
      trazabilidad: null,
      personas: null
    },
    sort: {
      explorador: { key: 'fecha', dir: 'desc' },
      procesos: { key: 'prioridad', dir: 'desc' }
    },
    pages: { explorador: 1, procesos: 1, priorizacion: 1, personas: 1, trazabilidad: 1 },
    cache: {}
  };

  function syncSettings() {
    App.state.settings = S.getSettings();
    return App.state.settings;
  }

  function currentRoute() {
    var raw = String(global.location.hash || '').replace(/^#\/?/, '').split('?')[0].trim();
    if (!raw) { return 'dashboard'; }
    return VIEWS.indexOf(raw) >= 0 ? raw : 'dashboard';
  }

  function setActiveNav(view) {
    document.querySelectorAll('[data-nav]').forEach(function (link) {
      var active = link.getAttribute('data-nav') === view;
      link.classList.toggle('active', active);
      if (active) { link.setAttribute('aria-current', 'page'); }
      else { link.removeAttribute('aria-current'); }
    });
  }

  function updateTopbar(view) {
    syncSettings();
    var settings = App.state.settings;
    var meta = A.meta || {};
    var title = document.getElementById('page-title');
    var subtitle = document.getElementById('page-subtitle');
    if (title) { title.textContent = TITLES[view][0]; }
    if (subtitle) { subtitle.textContent = TITLES[view][1]; }
    var source = document.getElementById('data-chip');
    if (source) {
      source.innerHTML = U.icon('database') + '<span>' + U.formatInt(meta.totalRegistros) + ' registros · ' +
        U.formatHours(meta.horasTotal, 0) + ' · ' + U.formatInt(meta.personas) + ' personas</span>';
      source.title = 'Fuente: ' + (meta.fuente || '—') + ' · Generado: ' + U.formatDateTime(meta.generadoEn);
    }
    var privacy = document.getElementById('privacy-toggle');
    if (privacy) {
      privacy.setAttribute('aria-pressed', settings.modoPrivacidad ? 'true' : 'false');
      privacy.classList.toggle('active', Boolean(settings.modoPrivacidad));
      privacy.innerHTML = U.icon(settings.modoPrivacidad ? 'lock' : 'unlock') +
        '<span>' + (settings.modoPrivacidad ? 'Privacidad activa' : 'Modo privacidad') + '</span>';
    }
    var user = document.getElementById('user-chip');
    if (user) {
      user.innerHTML = U.icon('users') + '<span>' + U.escapeHtml(settings.usuario || 'Analista') + '</span>';
      user.title = 'Abrir ajustes de usuario';
    }
    var badge = document.getElementById('trace-count');
    if (badge) {
      var n = S.list().length;
      badge.textContent = n ? String(n) : '';
      badge.hidden = !n;
    }
    var footer = document.getElementById('footer-meta');
    if (footer) {
      footer.textContent = 'Datos al ' + U.formatDate(meta.fechaMax) + ' · ' +
        U.formatInt(meta.totalRegistros) + ' registros · uso interno';
    }
  }

  function renderCurrent() {
    syncSettings();
    var view = currentRoute();
    App.state.currentView = view;
    var definition = App.views[view] || App.views.dashboard;
    var main = document.getElementById('app-main');
    if (!main) { return; }
    setActiveNav(view);
    updateTopbar(view);
    document.title = definition.title + ' · ' + App.config.textos.appNombre;
    main.classList.remove('view-enter');
    main.innerHTML = definition.render();
    // Fuerza reinicio de la animación.
    void main.offsetWidth;
    main.classList.add('view-enter');
    try {
      definition.mount(main);
    } catch (err) {
      console.error(err);
      main.innerHTML = '<div class="alert alert-danger">Ocurrió un error al renderizar la vista: ' +
        U.escapeHtml(err.message || String(err)) + '</div>';
    }
    global.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  }

  function navigate(view) {
    if (VIEWS.indexOf(view) === -1) { view = 'dashboard'; }
    if (String(global.location.hash).replace(/^#\/?/, '') === view) {
      renderCurrent();
    } else {
      global.location.hash = '#/' + view;
    }
  }

  function openSettings() {
    var settings = syncSettings();
    var meta = A.meta || {};
    C.openModal({
      title: 'Ajustes',
      subtitle: 'Usuario, privacidad y respaldo',
      body: '<form id="settings-form" class="form">' +
        '<div class="form-grid">' +
        '<label class="field"><span>Nombre del analista / usuario</span>' +
        '<input type="text" name="usuario" maxlength="80" value="' + U.escapeHtml(settings.usuario || '') + '" required></label>' +
        '<label class="field"><span>Modo privacidad</span>' +
        '<span class="switch-row"><input type="checkbox" name="modoPrivacidad"' + (settings.modoPrivacidad ? ' checked' : '') + '> ' +
        'Enmascarar nombres en pantalla</span></label>' +
        '</div>' +
        '<div class="settings-note"><b>Fuente:</b> ' + U.escapeHtml(meta.fuente || '—') + ' · <b>Generado:</b> ' +
        U.formatDateTime(meta.generadoEn) + ' · <b>Esquema:</b> v' + (meta.versionEsquema || 1) + '</div>' +
        '<div class="settings-note"><b>Persistencia:</b> ' +
        (S.isMemoryOnly() ? '<span class="text-danger">No disponible. Los cambios se perderán al cerrar.</span>' :
          'localStorage del navegador. Exporte un respaldo JSON periódicamente.') + '</div>' +
        '<div class="form-actions-inline"><button type="button" class="btn btn-ghost btn-sm" data-settings-export>' +
        U.icon('download') + ' Exportar respaldo JSON</button></div>' +
        '</form>',
      footer: '<button type="button" class="btn btn-ghost" data-close-modal>Cancelar</button>' +
        '<button type="submit" form="settings-form" class="btn btn-primary">Guardar ajustes</button>'
    });
    var form = document.getElementById('settings-form');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var usuario = String(form.querySelector('[name="usuario"]').value || '').trim() || 'Analista';
      var privacidad = form.querySelector('[name="modoPrivacidad"]').checked;
      S.updateSettings({ usuario: usuario, modoPrivacidad: privacidad });
      syncSettings();
      C.closeModal();
      C.toast('Ajustes guardados.', 'success');
      renderCurrent();
    });
    var exportBtn = form.querySelector('[data-settings-export]');
    exportBtn.addEventListener('click', function () {
      U.downloadFile('bitacora-trazabilidad-' + U.todayIso() + '.json', S.exportJson(), 'application/json');
      C.toast('Respaldo JSON generado.', 'success');
    });
  }

  function bindShell() {
    global.addEventListener('hashchange', renderCurrent);
    document.getElementById('privacy-toggle').addEventListener('click', function () {
      var settings = syncSettings();
      S.updateSettings({ modoPrivacidad: !settings.modoPrivacidad });
      syncSettings();
      C.toast(settings.modoPrivacidad ? 'Modo privacidad activado.' : 'Modo privacidad desactivado.', 'info', 1800);
      renderCurrent();
    });
    document.getElementById('settings-btn').addEventListener('click', openSettings);
    document.getElementById('user-chip').addEventListener('click', openSettings);
    var toggle = document.getElementById('sidebar-toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        document.body.classList.toggle('sidebar-open');
        toggle.setAttribute('aria-expanded', document.body.classList.contains('sidebar-open') ? 'true' : 'false');
      });
    }
    document.querySelectorAll('[data-nav]').forEach(function (link) {
      link.addEventListener('click', function () {
        document.body.classList.remove('sidebar-open');
        var toggleBtn = document.getElementById('sidebar-toggle');
        if (toggleBtn) { toggleBtn.setAttribute('aria-expanded', 'false'); }
      });
    });
  }

  function hideLoading() {
    var overlay = document.getElementById('loading-overlay');
    if (!overlay) { return; }
    overlay.classList.add('hidden');
    setTimeout(function () { overlay.remove(); }, 350);
  }

  function fatal(message) {
    var overlay = document.getElementById('loading-overlay');
    if (!overlay) { return; }
    overlay.classList.remove('hidden');
    overlay.innerHTML = '<div class="loading-card loading-error">' +
      '<h2>No se pudo iniciar la aplicación</h2>' +
      '<p>' + U.escapeHtml(message) + '</p>' +
      '<p class="muted">Verifique que <code>app/data/registros.js</code> y <code>app/data/meta.js</code> existan. ' +
      'Genere el dataset con <code>python scripts/build_data.py</code>.</p></div>';
  }

  function boot() {
    try {
      var records = global.BITACORA_REGISTROS;
      var meta = global.BITACORA_META;
      if (!Array.isArray(records) || !records.length) {
        throw new Error('No se encontraron datos en window.BITACORA_REGISTROS.');
      }
      if (!meta || !meta.totalRegistros) {
        throw new Error('No se encontró la metadata en window.BITACORA_META.');
      }
      S.load();
      syncSettings();
      A.init(records, meta);
      A.recomputePriorities(App.state.settings.pesos || App.config.priorizacionDefault);
      C.init();
      bindShell();
      renderCurrent();
      hideLoading();
      if (S.isMemoryOnly()) {
        C.toast('localStorage no está disponible. La app funciona en memoria; exporte el JSON antes de cerrar.', 'danger', 7000);
      }
      console.info('[Bitácora] ' + meta.totalRegistros + ' registros analizados en ' + A.state().elapsedMs + ' ms');
    } catch (err) {
      console.error(err);
      fatal(err.message || String(err));
    }
  }

  App.navigate = navigate;
  App.renderCurrent = renderCurrent;
  App.openSettings = openSettings;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
