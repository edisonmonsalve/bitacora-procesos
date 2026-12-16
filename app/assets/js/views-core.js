/* =========================================================================
   views-core.js — Helpers compartidos, fichas (drawers), formularios y semilla.
   ========================================================================= */
(function (global) {
  'use strict';

  var App = global.App;
  var A = App.analytics;
  var S = App.storage;
  var C = App.components;
  var U = App.utils;
  var cfg = App.config;
  var esc = U.escapeHtml;

  function st() { return App.state; }
  function meta() { return A.meta || {}; }

  function displayPersona(name) {
    if (!name) { return 'Sin nombre'; }
    return st().settings.modoPrivacidad ? A.maskName(name) : name;
  }

  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) { return '?'; }
    var first = parts[0].charAt(0);
    var last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
    return (first + last).toUpperCase();
  }

  function exampleItem(e) {
    var person = displayPersona(e.persona);
    var meta = [U.formatDate(e.fecha)];
    if (e.horaInicio) { meta.push(e.horaInicio); }
    meta.push(U.formatHours(e.horas, 1));
    var longText = String(e.detalle || '').length > 150;
    var recordButton = (e.id !== undefined && e.id !== null && e.id !== '')
      ? '<button type="button" class="example-link" data-example-record="' + esc(e.id) + '">' +
        U.icon('eye') + ' Ver registro</button>'
      : '';
    var foot = (e.subproceso || recordButton)
      ? '<div class="example-foot">' +
        (e.subproceso ? '<span class="example-sub">' + U.icon('layers') + ' ' + esc(e.subproceso) + '</span>' : '') +
        recordButton + '</div>'
      : '';
    return '<li class="example-item" tabindex="0" title="' + esc(e.detalle) + '">' +
      '<div class="example-head">' +
      '<span class="example-avatar" aria-hidden="true">' + esc(initials(person)) + '</span>' +
      '<div class="example-who"><strong>' + esc(person) + '</strong>' +
      '<span>' + esc(meta.join(' · ')) + '</span></div>' +
      (e.accion ? '<span class="example-tag">' + esc(e.accion) + '</span>' : '') +
      (longText ? '<span class="example-eye" aria-hidden="true">' + U.icon('eye') + '</span>' : '') +
      '</div>' +
      '<p class="example-text">' + esc(e.detalle) + '</p>' +
      foot +
      '</li>';
  }

  function options(values, selected, placeholder) {
    var html = placeholder ? '<option value="">' + esc(placeholder) + '</option>' : '';
    (values || []).forEach(function (value) {
      var v = typeof value === 'object' ? value.value : value;
      var label = typeof value === 'object' ? value.label : value;
      html += '<option value="' + esc(v) + '"' + (String(v) === String(selected || '') ? ' selected' : '') + '>' + esc(label) + '</option>';
    });
    return html;
  }

  function categoriaOptions(selected) {
    return options(cfg.categorias.map(function (c) { return { value: c.nombre, label: c.nombre }; }), selected, 'Seleccione…');
  }

  function estadoOptions(selected, placeholder) {
    return options(cfg.estados.map(function (e) { return { value: e.id, label: e.id }; }), selected, placeholder);
  }

  function effortLabel(value) {
    if (value <= 39) { return 'Bajo'; }
    if (value <= 69) { return 'Medio'; }
    return 'Alto';
  }

  function metric(label, value, hint) {
    return '<div class="metric"><span class="metric-label">' + esc(label) + '</span>' +
      '<strong class="metric-value">' + esc(value) + '</strong>' +
      (hint ? '<span class="metric-hint">' + esc(hint) + '</span>' : '') + '</div>';
  }

  function metricGrid(items) {
    return '<div class="metric-grid">' + items.map(function (i) {
      return metric(i.label, i.value, i.hint);
    }).join('') + '</div>';
  }

  function chips(items, colorFn) {
    if (!items || !items.length) { return '<p class="muted">Sin datos.</p>'; }
    return '<div class="chips">' + items.map(function (item) {
      var label = typeof item === 'object' ? (item.nombre || item.label) : item;
      var count = typeof item === 'object' ? item.count : null;
      var style = colorFn ? ' style="border-color:' + esc(colorFn(item)) + '"' : '';
      return '<span class="chip"' + style + '>' + esc(label) +
        (count !== null && count !== undefined ? ' <b>' + U.formatInt(count) + '</b>' : '') + '</span>';
    }).join('') + '</div>';
  }

  function rate(n, d) { return d ? n / d : 0; }

  function prefillFromProcess(p) {
    var personas = p.personas.slice(0, 6).map(function (x) { return x.persona; });
    var accion = p.acciones.length ? p.acciones[0].nombre : '';
    var subproceso = p.subprocesos.length ? p.subprocesos[0].nombre : '';
    return {
      nombre: 'Mejorar ' + p.catCorto.toLowerCase() + ' en ' + p.area,
      descripcion: 'Proceso identificado con ' + U.formatInt(p.registros) + ' registros, ' +
        U.formatHours(p.horas) + ' registradas (' + U.formatHours(p.horasMes) + '/mes) y ' +
        p.personasCount + ' personas involucradas. Ahorro potencial estimado: ' +
        U.formatHours(p.ahorroMes) + '/mes. Validar el flujo actual con el dueño antes de comprometer el ahorro.',
      area: p.area,
      categoria: p.categoria,
      accion: accion,
      subproceso: subproceso,
      personasInvolucradas: personas,
      duenoProceso: '',
      analistaResponsable: S.getSettings().usuario,
      sponsor: '',
      estado: 'Identificado',
      prioridad: p.prioridad >= 70 ? 'Alta' : (p.prioridad >= 45 ? 'Media' : 'Baja'),
      impacto: {
        horasMes: p.horasMes,
        ahorroHorasMes: p.ahorroMes,
        fte: p.fte,
        personas: p.personasCount
      },
      esfuerzo: effortLabel(p.esfuerzo),
      complejidadTecnica: 'Media',
      factibilidadDatos: 'Media',
      solucionPropuesta: '',
      tecnologias: [],
      kpiActual: U.formatInt(p.registros) + ' registros y ' + U.formatHours(p.horasMes) + '/mes',
      kpiObjetivo: 'Reducir al menos 50% del tiempo manual del proceso',
      fechaIdentificacion: U.todayIso(),
      fechaCompromiso: '',
      riesgos: '',
      notas: 'Creada desde el análisis de la bitácora. Prioridad calculada: ' + U.formatNumber(p.prioridad, 1) + '.',
      procesosRelacionados: [],
      origenProceso: p.id,
      procesoSnapshot: {
        id: p.id,
        categoria: p.categoria,
        area: p.area,
        registros: p.registros,
        horasMes: p.horasMes,
        ahorroMes: p.ahorroMes,
        prioridad: p.prioridad,
        personas: p.personasCount
      }
    };
  }

  // -----------------------------------------------------------------------
  // Ficha de proceso
  // -----------------------------------------------------------------------
  function openProcessDrawer(id) {
    var p = A.getProcess(id);
    if (!p) { C.toast('No se encontró el proceso.', 'danger'); return; }
    var linked = S.list().filter(function (initiative) { return initiative.origenProceso === p.id; });
    var linkedHtml = linked.length
      ? '<div class="linked-list">' + linked.map(function (initiative) {
        return '<article class="linked-initiative">' +
          '<div class="linked-initiative-main"><strong>' + esc(initiative.nombre) + '</strong>' +
          '<span>' + esc(initiative.id) + ' · ' + esc(initiative.duenoProceso || 'Sin dueño asignado') + '</span></div>' +
          '<div class="linked-initiative-side">' + C.statusBadge(initiative.estado) +
          '<button type="button" class="btn btn-ghost btn-sm" data-open-initiative="' + esc(initiative.id) + '">Ver ficha</button></div>' +
          '</article>';
      }).join('') + '</div>'
      : '<p class="muted small">Aún no hay iniciativas para este proceso. Use “Crear iniciativa” para iniciar la trazabilidad.</p>';
    var personas = p.personas.map(function (x) {
      return '<tr><td>' + esc(displayPersona(x.persona)) + '</td>' +
        '<td class="num">' + U.formatHours(x.horas, 1) + '</td></tr>';
    }).join('');
    var ejemplos = p.ejemplos.length
      ? '<p class="example-hint">' + U.icon('info') +
        ' Pase el cursor o toque un ejemplo para ampliar el detalle completo.</p>' +
        '<ul class="example-list">' + p.ejemplos.map(exampleItem).join('') + '</ul>'
      : '<p class="muted">Sin ejemplos de detalle.</p>';
    var body =
      '<div class="badge-row">' + C.potentialBadge(p.potencial) +
      '<span class="badge badge-neutral">Ahorro base ' + U.formatPct(p.pctAhorro, 0) + '</span>' +
      '<span class="badge badge-neutral">Esfuerzo ' + esc(effortLabel(p.esfuerzo)) + '</span>' +
      '<span class="badge badge-info">Prioridad ' + U.formatNumber(p.prioridad, 1) + '</span></div>' +
      metricGrid([
        { label: 'Registros', value: U.formatInt(p.registros) },
        { label: 'Horas totales', value: U.formatHours(p.horas, 1) },
        { label: 'Horas/mes', value: U.formatHours(p.horasMes, 1) },
        { label: 'Ahorro/mes', value: U.formatHours(p.ahorroMes, 1) },
        { label: 'FTE estimado', value: U.formatNumber(p.fte, 2) },
        { label: 'Personas', value: U.formatInt(p.personasCount) },
        { label: 'Duración promedio', value: U.formatNumber(p.promedioMin, 0) + ' min' },
        { label: 'Días con actividad', value: U.formatInt(p.dias) }
      ]) +
      '<div class="drawer-section"><h3>Personas que ejecutan</h3>' +
      '<div class="table-wrap"><table class="data compact"><thead><tr><th>Persona</th><th class="num">Horas</th></tr></thead><tbody>' +
      (personas || '<tr><td colspan="2" class="muted">Sin personas.</td></tr>') + '</tbody></table></div>' +
      '<p class="muted small">La carga es autodiligenciada; no es una evaluación de desempeño.</p></div>' +
      '<div class="drawer-section"><h3>Acciones principales</h3>' + chips(p.acciones) + '</div>' +
      '<div class="drawer-section"><h3>Subprocesos</h3>' + chips(p.subprocesos) + '</div>' +
      '<div class="drawer-section"><div class="section-head-row"><h3>Iniciativas vinculadas</h3>' +
      '<span class="badge badge-neutral">' + linked.length + '</span></div>' + linkedHtml + '</div>' +
      '<div class="drawer-section"><div class="section-head-row"><h3>Ejemplos de detalle</h3>' +
      '<span class="badge badge-neutral">' + p.ejemplos.length + '</span></div>' + ejemplos + '</div>' +
      '<div class="drawer-section"><h3>Prioridad</h3>' +
      '<p class="muted">Impacto ' + U.formatNumber(p.impacto, 1) + ' / 100 · Esfuerzo ' + U.formatNumber(p.esfuerzo, 0) +
      ' / 100 · Cuadrante <b>' + esc(p.cuadrante) + '</b>. Calculada con los pesos actuales.</p></div>';
    var footerAction = '';
    if (!linked.length) {
      footerAction = '<button type="button" class="btn btn-primary" data-create-from-process>' + U.icon('plus') + ' Crear iniciativa</button>';
    } else if (linked.length === 1) {
      footerAction = '<button type="button" class="btn btn-primary" data-open-initiative="' + esc(linked[0].id) + '">Ver iniciativa</button>';
    }
    C.openDrawer({
      title: esc(p.categoria),
      subtitle: esc(p.area),
      body: body,
      footer: '<button type="button" class="btn btn-ghost" data-close-drawer>Cerrar</button>' + footerAction
    });
    var drawer = document.getElementById('app-drawer');
    var btn = drawer.querySelector('[data-create-from-process]');
    if (btn) {
      btn.addEventListener('click', function () { openInitiativeForm(prefillFromProcess(p)); });
    }
    Array.prototype.forEach.call(drawer.querySelectorAll('[data-open-initiative]'), function (el) {
      el.addEventListener('click', function () {
        openInitiativeDrawer(el.getAttribute('data-open-initiative'));
      });
    });
    Array.prototype.forEach.call(drawer.querySelectorAll('[data-example-record]'), function (el) {
      el.addEventListener('click', function () {
        var record = A.getRecord(el.getAttribute('data-example-record'));
        if (record) { openRecordModal(record); }
        else { C.toast('No se encontró el registro de origen.', 'danger'); }
      });
    });
  }

  // -----------------------------------------------------------------------
  // Ficha de persona
  // -----------------------------------------------------------------------
  function openPersonDrawer(name) {
    var detail = A.getPersonaDetail(name);
    if (!detail) { C.toast('No se encontró la persona.', 'danger'); return; }
    var p = detail.persona;
    var procs = detail.processes.map(function (x) {
      return '<tr><td><span class="color-dot" style="background:' + esc(x.color) + '"></span>' + esc(x.categoria) + '</td>' +
        '<td>' + esc(x.area) + '</td><td class="num">' + U.formatInt(x.registros) + '</td>' +
        '<td class="num">' + U.formatHours(x.horas, 1) + '</td></tr>';
    }).join('');
    var recent = detail.recent.map(function (r) {
      return '<tr><td class="nowrap">' + esc(U.formatDate(r.fecha)) + '</td>' +
        '<td class="cell-detail">' + esc(U.truncate(r.detalle, 110)) + '</td>' +
        '<td class="num">' + U.formatNumber(r.duracionHoras, 1) + ' h</td></tr>';
    }).join('');
    var body =
      '<div class="badge-row">' + C.badge(p.altoPct >= 50 ? 'Alto potencial' : 'Potencial medio', p.altoPct >= 50 ? 'danger' : 'warning') +
      '<span class="badge badge-neutral">' + U.formatInt(p.registros) + ' registros</span>' +
      '<span class="badge badge-neutral">' + U.formatInt(p.dias) + ' días</span></div>' +
      metricGrid([
        { label: 'Horas registradas', value: U.formatHours(p.horas, 1) },
        { label: 'Ahorro estimado', value: U.formatHours(p.ahorro, 1) },
        { label: '% horas alto potencial', value: U.formatPct(p.altoPct, 1) },
        { label: 'Áreas', value: U.formatInt(p.areas.length) },
        { label: 'Procesos', value: U.formatInt(p.procesos) },
        { label: 'Última actividad', value: U.formatDate(p.ultimaFecha) }
      ]) +
      '<div class="drawer-section"><h3>Áreas principales</h3>' + chips(p.areas) + '</div>' +
      '<div class="drawer-section"><h3>Categorías principales</h3>' + chips(p.categorias) + '</div>' +
      '<div class="drawer-section"><h3>Acciones principales</h3>' + chips(p.acciones) + '</div>' +
      '<div class="drawer-section"><h3>Procesos en los que participa</h3>' +
      '<div class="table-wrap"><table class="data compact"><thead><tr><th>Categoría</th><th>Área</th><th class="num">Registros</th><th class="num">Horas</th></tr></thead><tbody>' +
      (procs || '<tr><td colspan="4" class="muted">Sin procesos.</td></tr>') + '</tbody></table></div></div>' +
      '<div class="drawer-section"><h3>Actividad reciente</h3>' +
      '<div class="table-wrap"><table class="data compact"><thead><tr><th>Fecha</th><th>Detalle</th><th class="num">Horas</th></tr></thead><tbody>' +
      (recent || '<tr><td colspan="3" class="muted">Sin registros.</td></tr>') + '</tbody></table></div></div>';
    C.openDrawer({
      title: esc(displayPersona(name)),
      subtitle: 'Carga autodiligenciada — no es evaluación de desempeño',
      body: body,
      footer: '<button type="button" class="btn btn-ghost" data-close-drawer>Cerrar</button>'
    });
  }

  // -----------------------------------------------------------------------
  // Detalle de registro
  // -----------------------------------------------------------------------
  function openRecordModal(r) {
    var rows = [
      ['Persona', displayPersona(r.persona)],
      ['Área normalizada', r.area],
      ['Área original', r.areaOriginal || '—'],
      ['Grupo', r.grupo],
      ['Tipo de proyecto', r.tipoProyecto],
      ['Tipo de registro', r.tipoRegistro],
      ['Tipo de actividad', r.tipoActividad],
      ['Acción', r.accion],
      ['Subproceso', r.subproceso],
      ['Fecha', U.formatDate(r.fecha)],
      ['Hora inicio', r.horaInicio || '—'],
      ['Hora fin', r.horaFin || '—'],
      ['Duración', U.formatNumber(r.duracionHoras, 2) + ' h (' + U.formatInt(r.duracionMin) + ' min)'],
      ['Categoría analítica', r.catNombre],
      ['Potencial', r.potencial],
      ['Ahorro estimado', U.formatNumber(r.ahorro, 2) + ' h'],
      ['ID de entrada', r.id ? String(r.id) : '—']
    ];
    var body = '<dl class="detail-list">' + rows.map(function (row) {
      return '<div><dt>' + esc(row[0]) + '</dt><dd>' + esc(row[1]) + '</dd></div>';
    }).join('') + '</dl>' +
      '<div class="drawer-section"><h3>Detalle completo</h3><p class="detail-text">' + esc(r.detalle || 'Sin detalle.') + '</p></div>';
    C.openModal({
      title: 'Detalle del registro',
      subtitle: U.formatDate(r.fecha) + ' · ' + esc(displayPersona(r.persona)),
      body: body,
      footer: '<button type="button" class="btn btn-ghost" data-close-modal>Cerrar</button>'
    });
  }

  // -----------------------------------------------------------------------
  // Formulario de iniciativa
  // -----------------------------------------------------------------------
  function field(name, label, value, opts) {
    var o = opts || {};
    return '<label class="field ' + (o.className || '') + '"><span>' + esc(label) +
      (o.required ? ' <b class="req">*</b>' : '') + '</span>' +
      '<input type="' + (o.type || 'text') + '" name="' + esc(name) + '" value="' + esc(value === undefined || value === null ? '' : value) + '"' +
      (o.required ? ' required' : '') +
      (o.min !== undefined ? ' min="' + esc(o.min) + '"' : '') +
      (o.max !== undefined ? ' max="' + esc(o.max) + '"' : '') +
      (o.step ? ' step="' + esc(o.step) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.list ? ' list="' + esc(o.list) + '"' : '') +
      (o.maxlength ? ' maxlength="' + esc(o.maxlength) + '"' : '') + '>' +
      '</label>';
  }

  function textarea(name, label, value, opts) {
    var o = opts || {};
    return '<label class="field field-full ' + (o.className || '') + '"><span>' + esc(label) +
      (o.required ? ' <b class="req">*</b>' : '') + '</span>' +
      '<textarea name="' + esc(name) + '" rows="' + (o.rows || 3) + '"' +
      (o.required ? ' required' : '') + (o.maxlength ? ' maxlength="' + esc(o.maxlength) + '"' : '') + '>' +
      esc(value || '') + '</textarea></label>';
  }

  function select(name, label, values, selected, opts) {
    var o = opts || {};
    return '<label class="field ' + (o.className || '') + '"><span>' + esc(label) +
      (o.required ? ' <b class="req">*</b>' : '') + '</span>' +
      '<select name="' + esc(name) + '"' + (o.required ? ' required' : '') + '>' +
      options(values, selected, o.placeholder) + '</select></label>';
  }

  function initiativeFormHtml(item, isEdit) {
    var areas = (meta().catalogo && meta().catalogo.areas) || [];
    var acciones = (meta().catalogo && meta().catalogo.acciones) || [];
    var subprocesos = (meta().catalogo && meta().catalogo.subprocesos) || [];
    var imp = item.impacto || {};
    return '<form id="initiative-form" class="form" novalidate autocomplete="off">' +
      '<div id="form-error" class="alert alert-danger" hidden></div>' +
      '<datalist id="dl-areas">' + areas.map(function (a) { return '<option value="' + esc(a) + '"></option>'; }).join('') + '</datalist>' +
      '<datalist id="dl-acciones">' + acciones.map(function (a) { return '<option value="' + esc(a) + '"></option>'; }).join('') + '</datalist>' +
      '<datalist id="dl-subprocesos">' + subprocesos.map(function (a) { return '<option value="' + esc(a) + '"></option>'; }).join('') + '</datalist>' +

      '<h3 class="form-section">Identificación</h3>' +
      '<div class="form-grid">' +
      field('nombre', 'Nombre de la iniciativa', item.nombre, { required: true, maxlength: 120, className: 'field-full', placeholder: 'Ej.: Automatizar consolidación de reportes' }) +
      textarea('descripcion', 'Descripción del problema y alcance', item.descripcion, { required: true, rows: 3, maxlength: 2000 }) +
      field('area', 'Área / proyecto donde se mejora', item.area, { required: true, list: 'dl-areas', className: 'field-full' }) +
      select('categoria', 'Categoría de proceso', cfg.categorias.map(function (c) { return { value: c.nombre, label: c.nombre }; }), item.categoria, { required: true }) +
      field('accion', 'Acción principal', item.accion, { list: 'dl-acciones' }) +
      field('subproceso', 'Subproceso', item.subproceso, { list: 'dl-subprocesos' }) +
      field('personasInvolucradas', 'Personas que ejecutan (separadas por coma)', (item.personasInvolucradas || []).join(', '), { className: 'field-full' }) +
      '</div>' +

      '<h3 class="form-section">Responsables</h3>' +
      '<div class="form-grid">' +
      field('duenoProceso', 'Dueño del proceso', item.duenoProceso, { required: true, placeholder: 'Coordinador, jefe de área…' }) +
      field('analistaResponsable', 'Analista responsable', item.analistaResponsable, { required: true }) +
      field('sponsor', 'Sponsor', item.sponsor, { placeholder: 'Gerencia, dirección…' }) +
      select('estado', 'Estado', cfg.estados.map(function (e) { return { value: e.id, label: e.id }; }), item.estado, { required: true }) +
      select('prioridad', 'Prioridad', cfg.prioridades, item.prioridad) +
      select('esfuerzo', 'Esfuerzo', cfg.esfuerzos, item.esfuerzo) +
      select('complejidadTecnica', 'Complejidad técnica', cfg.complejidades, item.complejidadTecnica) +
      select('factibilidadDatos', 'Factibilidad de datos', cfg.factibilidades, item.factibilidadDatos) +
      '</div>' +

      '<h3 class="form-section">Impacto estimado</h3>' +
      '<p class="form-note">Los valores son estimaciones. Se validan con el dueño y se miden antes/después.</p>' +
      '<div class="form-grid form-grid-4">' +
      field('horasMes', 'Horas/mes del proceso', imp.horasMes, { type: 'number', min: 0, step: '0.1' }) +
      field('ahorroHorasMes', 'Ahorro horas/mes', imp.ahorroHorasMes, { type: 'number', min: 0, step: '0.1' }) +
      field('fte', 'FTE equivalente', imp.fte, { type: 'number', min: 0, step: '0.01' }) +
      field('personasImpactadas', 'Personas impactadas', imp.personas, { type: 'number', min: 0, step: '1' }) +
      textarea('kpiActual', 'KPI actual (línea base)', item.kpiActual, { rows: 2 }) +
      textarea('kpiObjetivo', 'KPI objetivo', item.kpiObjetivo, { rows: 2 }) +
      '</div>' +

      '<h3 class="form-section">Solución y seguimiento</h3>' +
      '<div class="form-grid">' +
      textarea('solucionPropuesta', 'Solución propuesta', item.solucionPropuesta, { rows: 3 }) +
      field('tecnologias', 'Tecnologías (separadas por coma)', (item.tecnologias || []).join(', '), { className: 'field-full', placeholder: 'Power Query, Power BI, Power Automate…' }) +
      field('fechaIdentificacion', 'Fecha de identificación', item.fechaIdentificacion, { type: 'date', required: true }) +
      field('fechaCompromiso', 'Fecha compromiso', item.fechaCompromiso, { type: 'date' }) +
      field('fechaCierre', 'Fecha de cierre', item.fechaCierre, { type: 'date' }) +
      field('procesosRelacionados', 'Procesos relacionados (separados por coma)', (item.procesosRelacionados || []).join(', '), { className: 'field-full' }) +
      textarea('riesgos', 'Riesgos y dependencias', item.riesgos, { rows: 2 }) +
      textarea('notas', 'Notas generales', item.notas, { rows: 2 }) +
      '</div>' +

      (item.origenProceso ? '<input type="hidden" name="origenProceso" value="' + esc(item.origenProceso) + '">' : '') +
      (item.procesoSnapshot ? '<input type="hidden" name="procesoSnapshot" value="' + esc(JSON.stringify(item.procesoSnapshot)) + '">' : '') +
      '</form>';
  }

  function getVal(form, name) {
    var el = form.querySelector('[name="' + name + '"]');
    return el ? String(el.value || '').trim() : '';
  }

  function getNum(form, name) {
    var n = Number(getVal(form, name).replace(',', '.'));
    return isFinite(n) && n >= 0 ? n : 0;
  }

  function splitList(value) {
    return String(value || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function parseSnapshot(value) {
    if (!value) { return null; }
    try {
      var parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  function collectInitiativeForm(form) {
    return {
      nombre: getVal(form, 'nombre'),
      descripcion: getVal(form, 'descripcion'),
      area: getVal(form, 'area'),
      categoria: getVal(form, 'categoria'),
      accion: getVal(form, 'accion'),
      subproceso: getVal(form, 'subproceso'),
      personasInvolucradas: splitList(getVal(form, 'personasInvolucradas')),
      duenoProceso: getVal(form, 'duenoProceso'),
      analistaResponsable: getVal(form, 'analistaResponsable'),
      sponsor: getVal(form, 'sponsor'),
      estado: getVal(form, 'estado') || 'Identificado',
      prioridad: getVal(form, 'prioridad') || 'Calculada',
      esfuerzo: getVal(form, 'esfuerzo') || 'Medio',
      complejidadTecnica: getVal(form, 'complejidadTecnica') || 'Media',
      factibilidadDatos: getVal(form, 'factibilidadDatos') || 'Media',
      solucionPropuesta: getVal(form, 'solucionPropuesta'),
      tecnologias: splitList(getVal(form, 'tecnologias')),
      kpiActual: getVal(form, 'kpiActual'),
      kpiObjetivo: getVal(form, 'kpiObjetivo'),
      fechaIdentificacion: getVal(form, 'fechaIdentificacion'),
      fechaCompromiso: getVal(form, 'fechaCompromiso'),
      fechaCierre: getVal(form, 'fechaCierre'),
      riesgos: getVal(form, 'riesgos'),
      notas: getVal(form, 'notas'),
      procesosRelacionados: splitList(getVal(form, 'procesosRelacionados')),
      origenProceso: getVal(form, 'origenProceso'),
      procesoSnapshot: parseSnapshot(getVal(form, 'procesoSnapshot')),
      impacto: {
        horasMes: getNum(form, 'horasMes'),
        ahorroHorasMes: getNum(form, 'ahorroHorasMes'),
        fte: getNum(form, 'fte'),
        personas: getNum(form, 'personasImpactadas')
      }
    };
  }

  function showFormError(message) {
    var box = document.getElementById('form-error');
    if (!box) { C.toast(message, 'danger'); return; }
    if (Array.isArray(message)) {
      box.innerHTML = '<strong>Revise los siguientes puntos:</strong><ul>' +
        message.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>';
    } else {
      box.textContent = message;
    }
    box.hidden = false;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function openInitiativeForm(prefill, existingId) {
    var existing = existingId ? S.get(existingId) : null;
    var base = {
      estado: 'Identificado',
      prioridad: 'Calculada',
      esfuerzo: 'Medio',
      complejidadTecnica: 'Media',
      factibilidadDatos: 'Media',
      fechaIdentificacion: U.todayIso(),
      analistaResponsable: S.getSettings().usuario,
      impacto: { horasMes: 0, ahorroHorasMes: 0, fte: 0, personas: 0 }
    };
    var item = Object.assign({}, base, existing || prefill || {});
    item.impacto = Object.assign({}, base.impacto, (existing && existing.impacto) || (prefill && prefill.impacto) || {});
    var isEdit = Boolean(existing);

    C.openModal({
      title: isEdit ? 'Editar iniciativa' : 'Nueva iniciativa',
      subtitle: isEdit ? esc(item.id) + ' · ' + esc(item.area) : 'Complete la ficha de trazabilidad',
      body: initiativeFormHtml(item, isEdit),
      wide: true,
      footer: '<button type="button" class="btn btn-ghost" data-close-modal>Cancelar</button>' +
        '<button type="submit" form="initiative-form" class="btn btn-primary" data-save-initiative>' +
        (isEdit ? 'Guardar cambios' : 'Crear iniciativa') + '</button>'
    });

    var form = document.getElementById('initiative-form');
    if (!form) { return; }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var payload = collectInitiativeForm(form);
      var errors = S.validate(payload);
      if (errors.length) { showFormError(errors); return; }
      try {
        var saved;
        if (isEdit) {
          saved = S.update(existingId, payload);
          C.toast('Iniciativa actualizada: ' + saved.id, 'success');
        } else {
          saved = S.create(payload, { origen: 'formulario', detalle: 'Iniciativa creada desde el formulario.' });
          C.toast('Iniciativa creada: ' + saved.id, 'success');
        }
        C.closeModal();
        C.closeDrawer();
        App.renderCurrent();
      } catch (err) {
        showFormError(err.message || 'No se pudo guardar la iniciativa.');
      }
    });
  }

  // -----------------------------------------------------------------------
  // Ficha de iniciativa e historial
  // -----------------------------------------------------------------------
  function fmtHistValue(value) {
    if (value === null || value === undefined || value === '') { return '—'; }
    if (Array.isArray(value)) {
      return value.map(function (v) {
        return st().settings.modoPrivacidad ? displayPersona(v) : v;
      }).join(', ');
    }
    if (typeof value === 'object') { return JSON.stringify(value); }
    return String(value);
  }

  function histEntry(item) {
    var iconName = item.tipo === 'creacion' ? 'plus' : (item.tipo === 'estado' ? 'route' : (item.tipo === 'nota' ? 'file' : 'edit'));
    var tone = item.tipo === 'estado' ? 'info' : (item.tipo === 'nota' ? 'neutral' : 'success');
    var text = '';
    if (item.tipo === 'nota') {
      text = '<p>' + esc(item.nuevo || item.detalle || '') + '</p>';
    } else if (item.tipo === 'creacion') {
      text = '<p>' + esc(item.detalle || 'Iniciativa creada.') + '</p>';
    } else {
      text = '<p><b>' + esc(item.campo || 'Cambio') + ':</b> ' +
        '<span class="hist-old">' + esc(U.truncate(fmtHistValue(item.anterior), 140)) + '</span> → ' +
        '<span class="hist-new">' + esc(U.truncate(fmtHistValue(item.nuevo), 140)) + '</span></p>' +
        (item.detalle ? '<p class="muted small">' + esc(item.detalle) + '</p>' : '');
    }
    return '<li class="timeline-item">' +
      '<span class="timeline-icon ' + esc(tone) + '">' + U.icon(iconName) + '</span>' +
      '<div class="timeline-content"><div class="timeline-meta"><span>' + esc(item.usuario || 'Sistema') + '</span>' +
      '<time>' + esc(U.formatDateTime(item.fecha)) + '</time></div>' + text + '</div></li>';
  }

  function openInitiativeDrawer(id) {
    var item = S.get(id);
    if (!item) { C.toast('No se encontró la iniciativa.', 'danger'); return; }
    var overdue = S.isOverdue(item);
    var linkedProcess = item.origenProceso ? A.getProcess(item.origenProceso) : null;
    var snapshot = item.procesoSnapshot || null;
    var processRef = linkedProcess || snapshot;
    var processSection = '';
    if (processRef) {
      var processMetrics = [
        { label: 'Registros', value: U.formatInt(processRef.registros) },
        { label: 'Horas/mes', value: U.formatHours(processRef.horasMes, 1) },
        { label: 'Ahorro/mes', value: U.formatHours(processRef.ahorroMes, 1) },
        { label: 'Prioridad', value: U.formatNumber(processRef.prioridad, 1) }
      ];
      processSection = '<div class="drawer-section"><h3>Proceso que origina la mejora</h3>' +
        '<div class="linked-process-card">' +
        '<div class="linked-process-head"><div><span class="eyebrow">Proceso analítico</span>' +
        '<h4>' + esc(processRef.categoria) + '</h4><p>' + esc(processRef.area) + '</p></div>' +
        (linkedProcess ? '<span class="badge badge-info">Vinculado</span>' : '<span class="badge badge-neutral">Referencia guardada</span>') +
        '</div>' +
        metricGrid(processMetrics) +
        '<div class="linked-process-foot">' +
        (linkedProcess
          ? '<button type="button" class="btn btn-ghost btn-sm" data-open-linked-process>' + U.icon('route') + ' Ver ficha del proceso</button>'
          : '<p class="muted small">El dataset actual no contiene este proceso. Se conserva la referencia histórica de la iniciativa.</p>') +
        '</div></div>' +
        ((item.procesosRelacionados || []).length
          ? '<div class="mt-12"><span class="linked-label">Otros procesos relacionados</span>' + chips(item.procesosRelacionados) + '</div>'
          : '') +
        '</div>';
    } else if (item.origenProceso) {
      processSection = '<div class="drawer-section"><h3>Proceso que origina la mejora</h3>' +
        '<p class="muted small">La referencia ' + esc(item.origenProceso) + ' no está disponible en el dataset actual.</p>' +
        ((item.procesosRelacionados || []).length ? chips(item.procesosRelacionados) : '') + '</div>';
    }
    var body =
      (overdue ? C.alertBox('La fecha compromiso (' + U.formatDate(item.fechaCompromiso) + ') está vencida y la iniciativa sigue activa.', 'danger') : '') +
      '<div class="badge-row">' + C.statusBadge(item.estado) + C.priorityBadge(item.prioridad) +
      '<span class="badge badge-neutral">Esfuerzo ' + esc(item.esfuerzo) + '</span>' +
      '<span class="badge badge-neutral">' + esc(item.id) + '</span></div>' +
      '<p class="detail-text">' + esc(item.descripcion || 'Sin descripción.') + '</p>' +
      processSection +
      '<div class="drawer-section"><h3>Estado y seguimiento</h3>' +
      '<label class="field"><span>Cambiar estado</span><select data-drawer-state>' + estadoOptions(item.estado) + '</select></label>' +
      '<div class="mt-12">' + metricGrid([
        { label: 'Horas/mes', value: U.formatHours(item.impacto.horasMes, 1) },
        { label: 'Ahorro/mes', value: U.formatHours(item.impacto.ahorroHorasMes, 1) },
        { label: 'FTE', value: U.formatNumber(item.impacto.fte, 2) },
        { label: 'Personas', value: U.formatInt(item.impacto.personas) }
      ]) + '</div></div>' +
      '<div class="drawer-section"><h3>Responsables</h3>' + metricGrid([
        { label: 'Dueño del proceso', value: item.duenoProceso || 'Por asignar' },
        { label: 'Analista responsable', value: item.analistaResponsable || 'Por asignar' },
        { label: 'Sponsor', value: item.sponsor || '—' },
        { label: 'Origen', value: item.origenProceso ? 'Proceso vinculado' : 'Manual' }
      ]) + '</div>' +
      '<div class="drawer-section"><h3>Personas involucradas</h3>' +
      chips((item.personasInvolucradas || []).map(displayPersona)) + '</div>' +
      '<div class="drawer-section"><h3>Área, categoría y solución</h3>' +
      '<dl class="detail-list compact-list">' +
      '<div><dt>Área / proyecto</dt><dd>' + esc(item.area) + '</dd></div>' +
      '<div><dt>Categoría</dt><dd>' + esc(item.categoria) + '</dd></div>' +
      '<div><dt>Acción / subproceso</dt><dd>' + esc([item.accion, item.subproceso].filter(Boolean).join(' · ') || '—') + '</dd></div>' +
      '<div><dt>Solución propuesta</dt><dd>' + esc(item.solucionPropuesta || '—') + '</dd></div>' +
      '<div><dt>Tecnologías</dt><dd>' + esc((item.tecnologias || []).join(', ') || '—') + '</dd></div>' +
      '<div><dt>KPI actual</dt><dd>' + esc(item.kpiActual || '—') + '</dd></div>' +
      '<div><dt>KPI objetivo</dt><dd>' + esc(item.kpiObjetivo || '—') + '</dd></div>' +
      '<div><dt>Fecha compromiso</dt><dd>' + esc(U.formatDate(item.fechaCompromiso)) + '</dd></div>' +
      '<div><dt>Riesgos</dt><dd>' + esc(item.riesgos || '—') + '</dd></div>' +
      '<div><dt>Notas</dt><dd>' + esc(item.notas || '—') + '</dd></div>' +
      '</dl></div>' +
      '<div class="drawer-section"><h3>Historial de trazabilidad</h3>' +
      '<ul class="timeline">' + item.historial.slice().reverse().map(histEntry).join('') + '</ul></div>';

    C.openDrawer({
      title: esc(item.nombre),
      subtitle: esc(item.area) + ' · ' + esc(item.id),
      body: body,
      footer: '<button type="button" class="btn btn-ghost" data-close-drawer>Cerrar</button>' +
        '<button type="button" class="btn btn-danger-ghost" data-delete-initiative>' + U.icon('trash') + ' Eliminar</button>' +
        '<button type="button" class="btn btn-ghost" data-add-note>' + U.icon('edit') + ' Agregar nota</button>' +
        '<button type="button" class="btn btn-primary" data-edit-initiative>' + U.icon('edit') + ' Editar</button>'
    });

    var drawer = document.getElementById('app-drawer');
    var linkedBtn = drawer.querySelector('[data-open-linked-process]');
    if (linkedBtn) {
      linkedBtn.addEventListener('click', function () { openProcessDrawer(item.origenProceso); });
    }
    drawer.querySelector('[data-edit-initiative]').addEventListener('click', function () {
      openInitiativeForm(null, item.id);
    });
    drawer.querySelector('[data-add-note]').addEventListener('click', function () {
      openNoteModal(item.id);
    });
    drawer.querySelector('[data-delete-initiative]').addEventListener('click', function () {
      C.confirmAction({
        title: 'Eliminar iniciativa',
        message: 'Se eliminará la iniciativa ' + item.id + ' y su historial de este navegador.',
        detail: 'Esta acción no se puede deshacer. Exporte un respaldo JSON antes de continuar.',
        confirmText: 'Eliminar',
        danger: true
      }).then(function (ok) {
        if (!ok) { return; }
        S.remove(item.id);
        C.closeDrawer();
        C.toast('Iniciativa eliminada.', 'success');
        App.renderCurrent();
      });
    });
    var stateSelect = drawer.querySelector('[data-drawer-state]');
    stateSelect.addEventListener('change', function () {
      try {
        S.changeState(item.id, stateSelect.value);
        C.toast('Estado actualizado a ' + stateSelect.value + '.', 'success');
        C.closeDrawer();
        App.renderCurrent();
      } catch (err) {
        C.toast(err.message, 'danger');
      }
    });
  }

  function openNoteModal(id) {
    var item = S.get(id);
    if (!item) { return; }
    C.openModal({
      title: 'Agregar nota',
      subtitle: esc(item.id) + ' · ' + esc(item.nombre),
      body: '<form id="note-form"><label class="field"><span>Nota de seguimiento</span>' +
        '<textarea name="nota" rows="4" maxlength="1000" required placeholder="Acuerdos, validaciones, bloqueos, evidencia…"></textarea></label></form>',
      footer: '<button type="button" class="btn btn-ghost" data-close-modal>Cancelar</button>' +
        '<button type="submit" form="note-form" class="btn btn-primary">Guardar nota</button>'
    });
    var form = document.getElementById('note-form');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var text = form.querySelector('[name="nota"]').value;
      try {
        S.addNote(id, text);
        C.closeModal();
        C.toast('Nota agregada al historial.', 'success');
        openInitiativeDrawer(id);
        App.renderCurrent();
      } catch (err) {
        C.toast(err.message, 'danger');
      }
    });
  }

  // -----------------------------------------------------------------------
  // Semilla de oportunidades
  // -----------------------------------------------------------------------
  function seedInitiatives() {
    var existing = new Set(S.list().map(function (i) { return i.origenProceso; }).filter(Boolean));
    var candidates = A.processes.filter(function (p) { return !existing.has(p.id); }).slice(0, 8);
    if (!candidates.length) {
      C.toast('Ya existen iniciativas para los procesos priorizados.', 'info');
      return;
    }
    C.confirmAction({
      title: 'Cargar oportunidades sugeridas',
      message: 'Se crearán ' + candidates.length + ' iniciativas en estado "Identificado" a partir de los procesos con mayor prioridad.',
      detail: 'Luego debe asignar dueño, analista y fechas. La semilla no reemplaza la validación con el dueño del proceso.',
      confirmText: 'Cargar ' + candidates.length
    }).then(function (ok) {
      if (!ok) { return; }
      candidates.forEach(function (p) {
        var payload = prefillFromProcess(p);
        payload.duenoProceso = 'Por asignar';
        payload.analistaResponsable = payload.analistaResponsable || S.getSettings().usuario;
        payload.notas = (payload.notas || '') + ' Semilla automática; completar validación.';
        S.create(payload, { origen: 'semilla', detalle: 'Creada desde la semilla de oportunidades priorizadas.' });
      });
      C.toast(candidates.length + ' iniciativas creadas. Complete dueño y fechas.', 'success');
      App.renderCurrent();
    });
  }

  function exportInitiativesJson() {
    U.downloadFile('bitacora-trazabilidad-' + U.todayIso() + '.json', S.exportJson(), 'application/json');
  }

  function exportInitiativesCsv() {
    U.downloadFile('bitacora-iniciativas-' + U.todayIso() + '.csv', S.exportCsv(), 'text/csv');
  }

  App.viewsCore = {
    st: st,
    meta: meta,
    displayPersona: displayPersona,
    options: options,
    categoriaOptions: categoriaOptions,
    estadoOptions: estadoOptions,
    effortLabel: effortLabel,
    metric: metric,
    metricGrid: metricGrid,
    chips: chips,
    rate: rate,
    prefillFromProcess: prefillFromProcess,
    openProcessDrawer: openProcessDrawer,
    openPersonDrawer: openPersonDrawer,
    openRecordModal: openRecordModal,
    openInitiativeForm: openInitiativeForm,
    openInitiativeDrawer: openInitiativeDrawer,
    openNoteModal: openNoteModal,
    seedInitiatives: seedInitiatives,
    exportInitiativesJson: exportInitiativesJson,
    exportInitiativesCsv: exportInitiativesCsv,
    histEntry: histEntry
  };
})(window);
