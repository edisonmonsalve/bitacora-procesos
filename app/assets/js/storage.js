/* =========================================================================
   storage.js — Persistencia local de iniciativas, ajustes e historial.
   Clave: bitacora_traceability_v1. Exportación/importación JSON y CSV.
   ========================================================================= */
(function (global) {
  'use strict';

  var U = global.App.utils;
  var KEY = 'bitacora_traceability_v1';
  var VERSION = 1;
  var APP_ID = 'bitacora-trazabilidad';

  var memoryOnly = false;
  var state = null;

  var CAMPOS = {
    nombre: 'Nombre',
    descripcion: 'Descripción',
    area: 'Área/proyecto',
    categoria: 'Categoría',
    accion: 'Acción',
    subproceso: 'Subproceso',
    personasInvolucradas: 'Personas involucradas',
    duenoProceso: 'Dueño del proceso',
    analistaResponsable: 'Analista responsable',
    sponsor: 'Sponsor',
    estado: 'Estado',
    prioridad: 'Prioridad',
    'impacto.horasMes': 'Horas/mes',
    'impacto.ahorroHorasMes': 'Ahorro horas/mes',
    'impacto.fte': 'FTE',
    'impacto.personas': 'Personas impactadas',
    esfuerzo: 'Esfuerzo',
    complejidadTecnica: 'Complejidad técnica',
    factibilidadDatos: 'Factibilidad de datos',
    solucionPropuesta: 'Solución propuesta',
    tecnologias: 'Tecnologías',
    kpiActual: 'KPI actual',
    kpiObjetivo: 'KPI objetivo',
    fechaIdentificacion: 'Fecha de identificación',
    fechaCompromiso: 'Fecha compromiso',
    fechaCierre: 'Fecha de cierre',
    riesgos: 'Riesgos',
    notas: 'Notas',
    procesosRelacionados: 'Procesos relacionados',
    origenProceso: 'Proceso de origen'
  };

  function defaults() {
    return {
      version: VERSION,
      guardadoEn: '',
      settings: {
        usuario: 'Analista',
        modoPrivacidad: false,
        pesos: {
          impacto: global.App.config.priorizacionDefault.impacto,
          esfuerzo: global.App.config.priorizacionDefault.esfuerzo
        }
      },
      iniciativas: []
    };
  }

  function asArray(value) {
    if (Array.isArray(value)) {
      return value.map(function (x) { return String(x).trim(); }).filter(Boolean);
    }
    if (typeof value === 'string') {
      return value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    }
    return [];
  }

  function asNumber(value) {
    var n = Number(value);
    return isFinite(n) && n >= 0 ? n : 0;
  }

  function sanitizeInitiative(raw) {
    var base = {
      id: '',
      nombre: '',
      descripcion: '',
      area: '',
      categoria: '',
      accion: '',
      subproceso: '',
      personasInvolucradas: [],
      duenoProceso: '',
      analistaResponsable: '',
      sponsor: '',
      estado: 'Identificado',
      prioridad: 'Calculada',
      impacto: { horasMes: 0, ahorroHorasMes: 0, fte: 0, personas: 0 },
      esfuerzo: 'Medio',
      complejidadTecnica: 'Media',
      factibilidadDatos: 'Media',
      solucionPropuesta: '',
      tecnologias: [],
      kpiActual: '',
      kpiObjetivo: '',
      fechaIdentificacion: U.todayIso(),
      fechaCompromiso: '',
      fechaCierre: '',
      riesgos: '',
      notas: '',
      procesosRelacionados: [],
      origenProceso: '',
      procesoSnapshot: null,
      historial: [],
      creadoEn: U.nowIso(),
      actualizadoEn: U.nowIso()
    };
    var item = Object.assign({}, base, raw || {});
    item.impacto = Object.assign({}, base.impacto, (raw && raw.impacto) || {});
    item.impacto.horasMes = asNumber(item.impacto.horasMes);
    item.impacto.ahorroHorasMes = asNumber(item.impacto.ahorroHorasMes);
    item.impacto.fte = asNumber(item.impacto.fte);
    item.impacto.personas = asNumber(item.impacto.personas);
    item.personasInvolucradas = asArray(item.personasInvolucradas);
    item.tecnologias = asArray(item.tecnologias);
    item.procesosRelacionados = asArray(item.procesosRelacionados);
    item.procesoSnapshot = item.procesoSnapshot && typeof item.procesoSnapshot === 'object'
      ? item.procesoSnapshot
      : null;
    item.historial = Array.isArray(item.historial) ? item.historial.filter(Boolean) : [];
    item.id = String(item.id || '').trim();
    item.nombre = String(item.nombre || '').trim();
    item.descripcion = String(item.descripcion || '').trim();
    item.area = String(item.area || '').trim();
    item.categoria = String(item.categoria || '').trim();
    item.duenoProceso = String(item.duenoProceso || '').trim();
    item.analistaResponsable = String(item.analistaResponsable || '').trim();
    item.estado = String(item.estado || 'Identificado');
    item.prioridad = String(item.prioridad || 'Calculada');
    item.esfuerzo = String(item.esfuerzo || 'Medio');
    item.complejidadTecnica = String(item.complejidadTecnica || 'Media');
    item.factibilidadDatos = String(item.factibilidadDatos || 'Media');
    return item;
  }

  function checkStorage() {
    try {
      var probe = '__bitacora_probe__';
      global.localStorage.setItem(probe, '1');
      global.localStorage.removeItem(probe);
      memoryOnly = false;
      return true;
    } catch (err) {
      memoryOnly = true;
      return false;
    }
  }

  function load() {
    checkStorage();
    var loaded = null;
    if (!memoryOnly) {
      try {
        var raw = global.localStorage.getItem(KEY);
        if (raw) { loaded = JSON.parse(raw); }
      } catch (err) {
        loaded = null;
      }
    }
    var data = defaults();
    if (loaded && typeof loaded === 'object') {
      data.version = VERSION;
      data.guardadoEn = loaded.guardadoEn || '';
      data.settings = Object.assign(data.settings, loaded.settings || {});
      data.settings.pesos = Object.assign(defaults().settings.pesos, (loaded.settings && loaded.settings.pesos) || {});
      data.iniciativas = Array.isArray(loaded.iniciativas)
        ? loaded.iniciativas.map(sanitizeInitiative)
        : [];
    }
    state = data;
    return state;
  }

  function save() {
    state.guardadoEn = U.nowIso();
    if (!memoryOnly) {
      try {
        global.localStorage.setItem(KEY, JSON.stringify(state));
      } catch (err) {
        memoryOnly = true;
      }
    }
  }

  function getState() { return state; }

  function getSettings() { return state ? state.settings : defaults().settings; }

  function updateSettings(patch) {
    state.settings = Object.assign({}, state.settings, patch || {});
    if (patch && patch.pesos) {
      state.settings.pesos = Object.assign({}, state.settings.pesos, patch.pesos);
    }
    save();
    return state.settings;
  }

  function list() {
    return state.iniciativas.slice();
  }

  function get(id) {
    return state.iniciativas.find(function (i) { return i.id === id; }) || null;
  }

  function nextId(year) {
    var y = year || new Date().getFullYear();
    var prefix = 'INI-' + y + '-';
    var max = 0;
    state.iniciativas.forEach(function (i) {
      if (i.id && i.id.indexOf(prefix) === 0) {
        var n = parseInt(i.id.slice(prefix.length), 10);
        if (isFinite(n) && n > max) { max = n; }
      }
    });
    return prefix + String(max + 1).padStart(3, '0');
  }

  function currentUser() {
    return (state.settings && state.settings.usuario) || 'Analista';
  }

  function makeHistoryEntry(tipo, campo, anterior, nuevo, detalle) {
    return {
      fecha: U.nowIso(),
      usuario: currentUser(),
      tipo: tipo,
      campo: campo || '',
      anterior: anterior === undefined ? '' : anterior,
      nuevo: nuevo === undefined ? '' : nuevo,
      detalle: detalle || ''
    };
  }

  function validate(payload) {
    var errors = [];
    var p = payload || {};
    if (!p.nombre || String(p.nombre).trim().length < 5) { errors.push('El nombre debe tener al menos 5 caracteres.'); }
    if (String(p.nombre || '').length > 120) { errors.push('El nombre no puede superar 120 caracteres.'); }
    if (!p.descripcion || String(p.descripcion).trim().length < 10) { errors.push('La descripción debe tener al menos 10 caracteres.'); }
    if (!p.area) { errors.push('Seleccione el área o proyecto.'); }
    if (!p.categoria) { errors.push('Seleccione la categoría del proceso.'); }
    if (!p.duenoProceso || String(p.duenoProceso).trim().length < 3) { errors.push('Indique el dueño del proceso.'); }
    if (!p.analistaResponsable || String(p.analistaResponsable).trim().length < 3) { errors.push('Indique el analista responsable.'); }
    if (p.estado && !global.App.config.estadoPorId[p.estado]) { errors.push('El estado no es válido.'); }
    if (p.fechaCompromiso && p.fechaIdentificacion && p.fechaCompromiso < p.fechaIdentificacion) {
      errors.push('La fecha compromiso no puede ser anterior a la fecha de identificación.');
    }
    if (p.fechaCierre && p.fechaIdentificacion && p.fechaCierre < p.fechaIdentificacion) {
      errors.push('La fecha de cierre no puede ser anterior a la fecha de identificación.');
    }
    return errors;
  }

  function create(payload, options) {
    var opts = options || {};
    var item = sanitizeInitiative(payload);
    item.id = item.id || nextId();
    item.creadoEn = U.nowIso();
    item.actualizadoEn = item.creadoEn;
    item.historial = [makeHistoryEntry('creacion', '', '', item.nombre,
      opts.detalle || 'Iniciativa creada' + (opts.origen ? ' desde ' + opts.origen : '') + '.')];
    state.iniciativas.push(item);
    save();
    return item;
  }

  function getPath(obj, path) {
    return path.split('.').reduce(function (acc, key) {
      return acc === null || acc === undefined ? undefined : acc[key];
    }, obj);
  }

  function sameValue(a, b) {
    if (Array.isArray(a) || Array.isArray(b)) { return JSON.stringify(a || []) === JSON.stringify(b || []); }
    return String(a === undefined || a === null ? '' : a) === String(b === undefined || b === null ? '' : b);
  }

  function update(id, payload) {
    var item = get(id);
    if (!item) { throw new Error('No se encontró la iniciativa ' + id); }
    var clean = sanitizeInitiative(Object.assign({}, item, payload, { id: id }));
    var changes = [];
    Object.keys(CAMPOS).forEach(function (path) {
      var before = getPath(item, path);
      var after = getPath(clean, path);
      if (!sameValue(before, after)) {
        changes.push({ path: path, label: CAMPOS[path], before: before, after: after });
      }
    });
    if (!changes.length) { return item; }
    changes.forEach(function (change) {
      var tipo = change.path === 'estado' ? 'estado' : (change.path === 'notas' ? 'nota' : 'cambio');
      item.historial.push(makeHistoryEntry(tipo, change.label, change.before, change.after));
    });
    Object.keys(clean).forEach(function (key) {
      if (key !== 'historial' && key !== 'id' && key !== 'creadoEn') {
        item[key] = clean[key];
      }
    });
    item.actualizadoEn = U.nowIso();
    save();
    return item;
  }

  function changeState(id, estado, detalle) {
    var item = get(id);
    if (!item) { throw new Error('No se encontró la iniciativa ' + id); }
    if (!global.App.config.estadoPorId[estado]) { throw new Error('Estado no válido: ' + estado); }
    if (item.estado === estado) { return item; }
    var anterior = item.estado;
    item.estado = estado;
    item.historial.push(makeHistoryEntry('estado', 'Estado', anterior, estado, detalle || ''));
    item.actualizadoEn = U.nowIso();
    save();
    return item;
  }

  function addNote(id, text) {
    var item = get(id);
    if (!item) { throw new Error('No se encontró la iniciativa ' + id); }
    var note = String(text || '').trim();
    if (!note) { throw new Error('La nota está vacía.'); }
    item.historial.push(makeHistoryEntry('nota', 'Nota', '', note, note));
    item.actualizadoEn = U.nowIso();
    save();
    return item;
  }

  function remove(id) {
    var index = state.iniciativas.findIndex(function (i) { return i.id === id; });
    if (index === -1) { return false; }
    state.iniciativas.splice(index, 1);
    save();
    return true;
  }

  function exportObject() {
    return {
      app: APP_ID,
      version: VERSION,
      exportadoEn: U.nowIso(),
      settings: U.clone(state.settings),
      iniciativas: U.clone(state.iniciativas)
    };
  }

  function exportJson() {
    return JSON.stringify(exportObject(), null, 2);
  }

  function importObject(obj) {
    if (!obj || typeof obj !== 'object') { throw new Error('El archivo no contiene un objeto JSON válido.'); }
    if (obj.app !== APP_ID) { throw new Error('El archivo no corresponde a esta aplicación.'); }
    if (Number(obj.version) > VERSION) { throw new Error('El archivo fue generado por una versión más reciente.'); }
    if (!Array.isArray(obj.iniciativas)) { throw new Error('El archivo no contiene la lista de iniciativas.'); }
    var ids = new Set();
    var iniciativas = obj.iniciativas.map(function (raw) {
      if (!raw || !raw.id || !raw.nombre || !raw.area || !raw.estado) {
        throw new Error('Una iniciativa no tiene los campos mínimos (id, nombre, área, estado).');
      }
      if (ids.has(raw.id)) { throw new Error('Hay IDs duplicados: ' + raw.id); }
      ids.add(raw.id);
      return sanitizeInitiative(raw);
    });
    var imported = defaults();
    imported.settings = Object.assign(imported.settings, obj.settings || {});
    imported.settings.pesos = Object.assign(defaults().settings.pesos, (obj.settings && obj.settings.pesos) || {});
    imported.iniciativas = iniciativas;
    imported.guardadoEn = U.nowIso();
    state = imported;
    save();
    return state;
  }

  function importJson(text) {
    var obj;
    try {
      obj = JSON.parse(text);
    } catch (err) {
      throw new Error('El archivo no es un JSON válido.');
    }
    return importObject(obj);
  }

  function exportCsv() {
    var columns = [
      { key: 'id', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'area', label: 'Área/proyecto' },
      { key: 'categoria', label: 'Categoría' },
      { key: 'estado', label: 'Estado' },
      { key: 'prioridad', label: 'Prioridad' },
      { key: 'duenoProceso', label: 'Dueño del proceso' },
      { key: 'analistaResponsable', label: 'Analista responsable' },
      { key: 'horasMes', label: 'Horas/mes' },
      { key: 'ahorroHorasMes', label: 'Ahorro horas/mes' },
      { key: 'fechaCompromiso', label: 'Fecha compromiso' },
      { key: 'fechaCierre', label: 'Fecha de cierre' },
      { key: 'actualizadoEn', label: 'Actualizado en' }
    ];
    var rows = state.iniciativas.map(function (i) {
      return {
        id: i.id,
        nombre: i.nombre,
        area: i.area,
        categoria: i.categoria,
        estado: i.estado,
        prioridad: i.prioridad,
        duenoProceso: i.duenoProceso,
        analistaResponsable: i.analistaResponsable,
        horasMes: i.impacto.horasMes,
        ahorroHorasMes: i.impacto.ahorroHorasMes,
        fechaCompromiso: i.fechaCompromiso,
        fechaCierre: i.fechaCierre,
        actualizadoEn: i.actualizadoEn
      };
    });
    return U.toCsv(columns, rows);
  }

  function resetData() {
    state.iniciativas = [];
    save();
    return state;
  }

  function isOverdue(item) {
    if (!item || !item.fechaCompromiso) { return false; }
    if (item.estado === 'Cerrado' || item.estado === 'Descartado') { return false; }
    return item.fechaCompromiso < U.todayIso();
  }

  function stats() {
    var items = state.iniciativas;
    var byEstado = {};
    global.App.config.estados.forEach(function (e) { byEstado[e.id] = 0; });
    var ahorro = 0;
    var horas = 0;
    var overdue = 0;
    items.forEach(function (i) {
      byEstado[i.estado] = (byEstado[i.estado] || 0) + 1;
      ahorro += i.impacto.ahorroHorasMes || 0;
      horas += i.impacto.horasMes || 0;
      if (isOverdue(i)) { overdue += 1; }
    });
    return {
      total: items.length,
      byEstado: byEstado,
      ahorroMensual: U.formatNumber(ahorro, 1),
      horasMensual: U.formatNumber(horas, 1),
      overdue: overdue,
      activas: items.filter(function (i) {
        return i.estado !== 'Cerrado' && i.estado !== 'Descartado';
      }).length
    };
  }

  global.App.storage = {
    KEY: KEY,
    load: load,
    save: save,
    getState: getState,
    getSettings: getSettings,
    updateSettings: updateSettings,
    list: list,
    get: get,
    create: create,
    update: update,
    changeState: changeState,
    addNote: addNote,
    remove: remove,
    validate: validate,
    nextId: nextId,
    exportObject: exportObject,
    exportJson: exportJson,
    importJson: importJson,
    importObject: importObject,
    exportCsv: exportCsv,
    resetData: resetData,
    isOverdue: isOverdue,
    stats: stats,
    isMemoryOnly: function () { return memoryOnly; }
  };
})(window);
