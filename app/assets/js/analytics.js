/* =========================================================================
   analytics.js — Clasificación, agregaciones, procesos, priorización y calidad.
   Depende de config.js y utils.js. No modifica los datos originales.
   ========================================================================= */
(function (global) {
  'use strict';

  var config = global.App.config;
  var U = global.App.utils;

  var state = {
    ready: false,
    error: null,
    meta: null,
    records: [],
    processes: [],
    processById: new Map(),
    agg: null,
    quality: null,
    repeated: [],
    duplicateGroups: [],
    unclassified: [],
    insights: [],
    weights: { impacto: config.priorizacionDefault.impacto, esfuerzo: config.priorizacionDefault.esfuerzo },
    personaAlias: new Map(),
    elapsedMs: 0
  };

  function num(value) {
    var n = Number(value);
    return isFinite(n) ? n : 0;
  }

  function safeDiv(a, b) {
    return b ? a / b : 0;
  }

  function pickExamples(items, limit) {
    var byPerson = new Map();
    items.forEach(function (item) {
      if (!byPerson.has(item.persona)) { byPerson.set(item.persona, []); }
      byPerson.get(item.persona).push(item);
    });
    byPerson.forEach(function (list) {
      list.sort(function (a, b) {
        return String(b.fecha).localeCompare(String(a.fecha)) ||
          String(b.horaInicio || '').localeCompare(String(a.horaInicio || ''));
      });
    });
    var groups = Array.from(byPerson.values());
    var selected = [];
    var round = 0;
    while (selected.length < limit) {
      var added = false;
      for (var i = 0; i < groups.length && selected.length < limit; i += 1) {
        if (groups[i][round]) {
          selected.push(groups[i][round]);
          added = true;
        }
      }
      if (!added) { break; }
      round += 1;
    }
    return selected;
  }

  function round(value, decimals) {
    var f = Math.pow(10, decimals === undefined ? 2 : decimals);
    return Math.round((num(value) + Number.EPSILON) * f) / f;
  }

  function classify(normalizedDetail, accion) {
    for (var i = 0; i < config.categorias.length; i++) {
      var cat = config.categorias[i];
      if (cat.re && cat.re.test(normalizedDetail)) { return cat; }
    }
    var fallback = config.accionFallback[U.normalize(accion).toLowerCase()];
    if (fallback && config.categoriaPorId[fallback]) { return config.categoriaPorId[fallback]; }
    return config.categoriaPorId.otros;
  }

  function addToMap(map, key, factory) {
    if (!map.has(key)) { map.set(key, factory()); }
    return map.get(key);
  }

  function counterTop(counter, limit) {
    return Array.from(counter.entries())
      .sort(function (a, b) { return b[1] - a[1]; })
      .slice(0, limit || 5)
      .map(function (entry) { return { nombre: entry[0], count: entry[1] }; });
  }

  function buildAggregates(records) {
    var byArea = new Map();
    var byPersona = new Map();
    var byCategoria = new Map();
    var byMes = new Map();
    var byTipo = new Map();
    var byAccion = new Map();
    var bySubproceso = new Map();
    var byGrupo = new Map();
    var byTipoProyecto = new Map();
    var potentialHours = { Alto: 0, Medio: 0, Bajo: 0 };
    var potentialCounts = { Alto: 0, Medio: 0, Bajo: 0 };
    var totalHoras = 0;
    var totalAhorro = 0;
    var personas = new Set();
    var unclassified = [];
    var repeatedMap = new Map();

    records.forEach(function (r) {
      totalHoras += r.horas;
      totalAhorro += r.ahorro;
      personas.add(r.persona);
      potentialHours[r.potencial] += r.horas;
      potentialCounts[r.potencial] += 1;

      var a = addToMap(byArea, r.area, function () {
        return {
          area: r.area, grupo: r.grupo, tipoProyecto: r.tipoProyecto,
          registros: 0, horas: 0, ahorro: 0, altoHoras: 0,
          personas: new Set(), categorias: new Map(), acciones: new Map(),
          subprocesos: new Map(), personasHoras: new Map(), dias: new Set()
        };
      });
      a.registros += 1;
      a.horas += r.horas;
      a.ahorro += r.ahorro;
      if (r.potencial === 'Alto') { a.altoHoras += r.horas; }
      a.personas.add(r.persona);
      a.dias.add(r.fecha);
      a.categorias.set(r.catNombre, (a.categorias.get(r.catNombre) || 0) + 1);
      a.acciones.set(r.accion, (a.acciones.get(r.accion) || 0) + 1);
      a.subprocesos.set(r.subproceso, (a.subprocesos.get(r.subproceso) || 0) + 1);
      a.personasHoras.set(r.persona, (a.personasHoras.get(r.persona) || 0) + r.horas);

      var p = addToMap(byPersona, r.persona, function () {
        return {
          persona: r.persona, registros: 0, horas: 0, ahorro: 0, altoHoras: 0,
          areas: new Map(), categorias: new Map(), acciones: new Map(),
          procesos: new Set(), dias: new Set(), primeraFecha: '', ultimaFecha: ''
        };
      });
      p.registros += 1;
      p.horas += r.horas;
      p.ahorro += r.ahorro;
      if (r.potencial === 'Alto') { p.altoHoras += r.horas; }
      p.areas.set(r.area, (p.areas.get(r.area) || 0) + 1);
      p.categorias.set(r.catNombre, (p.categorias.get(r.catNombre) || 0) + 1);
      p.acciones.set(r.accion, (p.acciones.get(r.accion) || 0) + 1);
      p.procesos.add(r.area + '||' + r.categoriaId);
      p.dias.add(r.fecha);
      if (!p.primeraFecha || r.fecha < p.primeraFecha) { p.primeraFecha = r.fecha; }
      if (!p.ultimaFecha || r.fecha > p.ultimaFecha) { p.ultimaFecha = r.fecha; }

      var c = addToMap(byCategoria, r.categoriaId, function () {
        return {
          id: r.categoriaId, nombre: r.catNombre, color: r.catColor,
          potencial: r.potencial, registros: 0, horas: 0, ahorro: 0, personas: new Set(), areas: new Set()
        };
      });
      c.registros += 1;
      c.horas += r.horas;
      c.ahorro += r.ahorro;
      c.personas.add(r.persona);
      c.areas.add(r.area);

      var m = addToMap(byMes, r.mes, function () {
        return { mes: r.mes, registros: 0, horas: 0, ahorro: 0, personas: new Set(), categorias: new Map() };
      });
      m.registros += 1;
      m.horas += r.horas;
      m.ahorro += r.ahorro;
      m.personas.add(r.persona);
      m.categorias.set(r.catNombre, (m.categorias.get(r.catNombre) || 0) + 1);

      var t = addToMap(byTipo, r.tipoActividad, function () {
        return { nombre: r.tipoActividad, registros: 0, horas: 0, ahorro: 0 };
      });
      t.registros += 1; t.horas += r.horas; t.ahorro += r.ahorro;

      var ac = addToMap(byAccion, r.accion, function () {
        return { nombre: r.accion, registros: 0, horas: 0, ahorro: 0 };
      });
      ac.registros += 1; ac.horas += r.horas; ac.ahorro += r.ahorro;

      var sp = addToMap(bySubproceso, r.subproceso, function () {
        return { nombre: r.subproceso, registros: 0, horas: 0, ahorro: 0 };
      });
      sp.registros += 1; sp.horas += r.horas; sp.ahorro += r.ahorro;

      var g = addToMap(byGrupo, r.grupo, function () {
        return { nombre: r.grupo, registros: 0, horas: 0, ahorro: 0, personas: new Set() };
      });
      g.registros += 1; g.horas += r.horas; g.ahorro += r.ahorro; g.personas.add(r.persona);

      var tp = addToMap(byTipoProyecto, r.tipoProyecto, function () {
        return { nombre: r.tipoProyecto, registros: 0, horas: 0, ahorro: 0 };
      });
      tp.registros += 1; tp.horas += r.horas; tp.ahorro += r.ahorro;

      if (r.categoriaId === 'otros') {
        if (unclassified.length < 30) {
          unclassified.push(r);
        }
      }

      if (r.claveTarea) {
        var rep = addToMap(repeatedMap, r.claveTarea, function () {
          return {
            clave: r.claveTarea, ejemplo: r.detalle, registros: 0, horas: 0, ahorro: 0,
            personas: new Set(), areas: new Set(), categorias: new Map()
          };
        });
        rep.registros += 1;
        rep.horas += r.horas;
        rep.ahorro += r.ahorro;
        rep.personas.add(r.persona);
        rep.areas.add(r.area);
        rep.categorias.set(r.catNombre, (rep.categorias.get(r.catNombre) || 0) + 1);
        if (r.detalle.length > rep.ejemplo.length) { rep.ejemplo = r.detalle; }
      }
    });

    var repeated = Array.from(repeatedMap.values())
      .filter(function (x) { return x.registros >= 5; })
      .sort(function (a, b) { return b.horas - a.horas; })
      .slice(0, 120)
      .map(function (x, index) {
        return {
          id: 'TAR-' + (index + 1),
          ejemplo: x.ejemplo,
          registros: x.registros,
          horas: round(x.horas, 2),
          ahorro: round(x.ahorro, 2),
          personas: x.personas.size,
          areas: x.areas.size,
          categoria: counterTop(x.categorias, 1)[0] ? counterTop(x.categorias, 1)[0].nombre : ''
        };
      });

    function mapToSorted(map, mapper) {
      return Array.from(map.values()).map(mapper);
    }

    return {
      totalRegistros: records.length,
      totalHoras: round(totalHoras, 2),
      totalAhorro: round(totalAhorro, 2),
      personas: personas.size,
      potentialHours: {
        Alto: round(potentialHours.Alto, 2),
        Medio: round(potentialHours.Medio, 2),
        Bajo: round(potentialHours.Bajo, 2)
      },
      potentialCounts: potentialCounts,
      byArea: mapToSorted(byArea, function (a) {
        return {
          area: a.area, grupo: a.grupo, tipoProyecto: a.tipoProyecto,
          registros: a.registros, horas: round(a.horas, 2), ahorro: round(a.ahorro, 2),
          altoHoras: round(a.altoHoras, 2),
          personas: a.personas.size, dias: a.dias.size,
          categorias: counterTop(a.categorias, 4),
          acciones: counterTop(a.acciones, 4),
          subprocesos: counterTop(a.subprocesos, 4),
          personasHoras: Array.from(a.personasHoras.entries())
            .sort(function (x, y) { return y[1] - x[1]; })
            .slice(0, 10)
            .map(function (e) { return { persona: e[0], horas: round(e[1], 2) }; })
        };
      }).sort(function (a, b) { return b.horas - a.horas; }),
      byPersona: mapToSorted(byPersona, function (p) {
        return {
          persona: p.persona, registros: p.registros, horas: round(p.horas, 2),
          ahorro: round(p.ahorro, 2), altoHoras: round(p.altoHoras, 2),
          altoPct: round(safeDiv(p.altoHoras, p.horas) * 100, 1),
          areas: counterTop(p.areas, 3),
          areasAll: Array.from(p.areas.keys()).sort(function (a, b) { return a.localeCompare(b, 'es'); }),
          categorias: counterTop(p.categorias, 3),
          acciones: counterTop(p.acciones, 3),
          procesos: p.procesos.size,
          dias: p.dias.size,
          primeraFecha: p.primeraFecha,
          ultimaFecha: p.ultimaFecha
        };
      }).sort(function (a, b) { return b.horas - a.horas; }),
      byCategoria: mapToSorted(byCategoria, function (c) {
        return {
          id: c.id, nombre: c.nombre, color: c.color, potencial: c.potencial,
          registros: c.registros, horas: round(c.horas, 2), ahorro: round(c.ahorro, 2),
          personas: c.personas.size, areas: c.areas.size
        };
      }).sort(function (a, b) { return b.horas - a.horas; }),
      byMes: mapToSorted(byMes, function (m) {
        return {
          mes: m.mes, registros: m.registros, horas: round(m.horas, 2),
          ahorro: round(m.ahorro, 2), usuarios: m.personas.size,
          categorias: counterTop(m.categorias, 3)
        };
      }).sort(function (a, b) { return a.mes.localeCompare(b.mes); }),
      byTipo: mapToSorted(byTipo, function (x) { return x; }).sort(function (a, b) { return b.horas - a.horas; }),
      byAccion: mapToSorted(byAccion, function (x) { return x; }).sort(function (a, b) { return b.horas - a.horas; }),
      bySubproceso: mapToSorted(bySubproceso, function (x) { return x; }).sort(function (a, b) { return b.horas - a.horas; }),
      byGrupo: mapToSorted(byGrupo, function (x) {
        return { nombre: x.nombre, registros: x.registros, horas: round(x.horas, 2), ahorro: round(x.ahorro, 2), personas: x.personas.size };
      }).sort(function (a, b) { return b.horas - a.horas; }),
      byTipoProyecto: mapToSorted(byTipoProyecto, function (x) { return x; }).sort(function (a, b) { return b.horas - a.horas; }),
      repeated: repeated,
      unclassified: unclassified
    };
  }

  function buildProcesses(records) {
    var map = new Map();
    records.forEach(function (r) {
      var key = r.area + '||' + r.categoriaId;
      var p = addToMap(map, key, function () {
        return {
          id: key, area: r.area, grupo: r.grupo, tipoProyecto: r.tipoProyecto,
          categoriaId: r.categoriaId, categoria: r.catNombre, catCorto: r.catCorto,
          potencial: r.potencial, pctAhorro: r.pctAhorro,
          color: r.catColor, esfuerzo: r.esfuerzo,
          registros: 0, horas: 0, horasMes: 0, ahorroPeriodo: 0, ahorroMes: 0,
          personas: new Set(), personasHoras: new Map(), dias: new Set(),
          acciones: new Map(), subprocesos: new Map(), meses: new Map(),
          ejemplos: [], ejemploSet: new Set(), ejemploPersonaCount: new Map(), ultimaFecha: ''
        };
      });
      p.registros += 1;
      p.horas += r.horas;
      p.ahorroPeriodo += r.ahorro;
      p.personas.add(r.persona);
      p.personasHoras.set(r.persona, (p.personasHoras.get(r.persona) || 0) + r.horas);
      p.dias.add(r.fecha);
      p.acciones.set(r.accion, (p.acciones.get(r.accion) || 0) + 1);
      p.subprocesos.set(r.subproceso, (p.subprocesos.get(r.subproceso) || 0) + 1);
      p.meses.set(r.mes, (p.meses.get(r.mes) || 0) + 1);
      if (!p.ultimaFecha || r.fecha > p.ultimaFecha) { p.ultimaFecha = r.fecha; }
      if (r.detalle.length >= 15 && p.ejemplos.length < 24) {
        var exampleKey = [r.persona, r.fecha, U.normalize(r.detalle)].join('|');
        var personExamples = p.ejemploPersonaCount.get(r.persona) || 0;
        if (personExamples < 4 && !p.ejemploSet.has(exampleKey)) {
          p.ejemploSet.add(exampleKey);
          p.ejemploPersonaCount.set(r.persona, personExamples + 1);
          p.ejemplos.push({
            id: r.id,
            detalle: r.detalle,
            persona: r.persona,
            fecha: r.fecha,
            horaInicio: r.horaInicio || '',
            horas: round(r.horas, 2),
            accion: r.accion || '',
            subproceso: r.subproceso || ''
          });
        }
      }
    });

    var meses = state.meta.mesesPeriodo || 1;
    return Array.from(map.values()).map(function (p) {
      var personasHoras = Array.from(p.personasHoras.entries())
        .sort(function (a, b) { return b[1] - a[1]; })
        .map(function (e) { return { persona: e[0], horas: round(e[1], 2) }; });
      return {
        id: p.id,
        area: p.area,
        grupo: p.grupo,
        tipoProyecto: p.tipoProyecto,
        categoriaId: p.categoriaId,
        categoria: p.categoria,
        catCorto: p.catCorto,
        potencial: p.potencial,
        pctAhorro: p.pctAhorro,
        color: p.color,
        esfuerzo: p.esfuerzo,
        registros: p.registros,
        horas: round(p.horas, 2),
        horasMes: round(safeDiv(p.horas, meses), 2),
        ahorroPeriodo: round(p.ahorroPeriodo, 2),
        ahorroMes: round(safeDiv(p.ahorroPeriodo, meses), 2),
        fte: round(safeDiv(p.ahorroPeriodo, meses) / config.jornadaHorasMes, 2),
        personasCount: p.personas.size,
        personas: personasHoras,
        dias: p.dias.size,
        promedioMin: round(safeDiv(p.horas * 60, p.registros), 0),
        acciones: counterTop(p.acciones, 6),
        subprocesos: counterTop(p.subprocesos, 6),
        ejemplos: pickExamples(p.ejemplos, 8),
        meses: Array.from(p.meses.entries()).sort().map(function (e) { return { mes: e[0], registros: e[1] }; }),
        ultimaFecha: p.ultimaFecha,
        impacto: 0,
        prioridad: 0,
        cuadrante: ''
      };
    });
  }

  function percentile(values, value) {
    if (!values.length) { return 0; }
    var min = values[0];
    var max = values[values.length - 1];
    if (min === max) { return 50; }
    var lo = 0;
    var hi = values.length;
    while (lo < hi) {
      var mid = (lo + hi) >> 1;
      if (values[mid] <= value) { lo = mid + 1; } else { hi = mid; }
    }
    return (lo / values.length) * 100;
  }

  function recomputePriorities(weights) {
    if (weights && isFinite(weights.impacto) && isFinite(weights.esfuerzo)) {
      var total = Number(weights.impacto) + Number(weights.esfuerzo);
      if (total > 0) {
        state.weights = {
          impacto: round(Number(weights.impacto) / total * 100, 0),
          esfuerzo: round(Number(weights.esfuerzo) / total * 100, 0)
        };
      }
    }
    if (!state.processes.length) { return []; }
    var ahorroValues = state.processes.map(function (p) { return p.ahorroMes; }).sort(function (a, b) { return a - b; });
    var freqValues = state.processes.map(function (p) { return p.registros; }).sort(function (a, b) { return a - b; });
    var peopleValues = state.processes.map(function (p) { return p.personasCount; }).sort(function (a, b) { return a - b; });

    state.processes.forEach(function (p) {
      var impacto = 0.50 * percentile(ahorroValues, p.ahorroMes) +
        0.20 * percentile(freqValues, p.registros) +
        0.15 * percentile(peopleValues, p.personasCount) +
        0.15 * (config.potencialScore[p.potencial] || 0);
      p.impacto = round(impacto, 1);
      p.prioridad = round(state.weights.impacto / 100 * p.impacto + state.weights.esfuerzo / 100 * (100 - p.esfuerzo), 1);
      p.cuadrante = p.impacto >= 50
        ? (p.esfuerzo < 50 ? 'Quick win' : 'Estratégico')
        : (p.esfuerzo < 50 ? 'Relleno' : 'Cuestionable');
    });

    state.processes.sort(function (a, b) { return b.prioridad - a.prioridad; });
    state.processById = new Map(state.processes.map(function (p) { return [p.id, p]; }));
    return state.processes;
  }

  function duplicateKey(r) {
    return [r.persona, r.fecha, r.horaInicio, r.horaFin, U.normalize(r.detalle)].join('|');
  }

  function computeQuality(records) {
    var meta = state.meta;
    var total = records.length || 1;
    var q = meta.calidad || {};
    var dupMap = new Map();
    records.forEach(function (r) {
      var key = duplicateKey(r);
      if (!dupMap.has(key)) { dupMap.set(key, []); }
      dupMap.get(key).push(r);
    });
    var duplicateGroups = [];
    dupMap.forEach(function (items) {
      if (items.length > 1) {
        duplicateGroups.push({ registros: items.length, ejemplo: items[0].detalle, persona: items[0].persona, fecha: items[0].fecha });
      }
    });
    duplicateGroups.sort(function (a, b) { return b.registros - a.registros; });

    function item(n, pct, verde, amarillo) {
      var semaforo = pct <= verde ? 'verde' : (pct <= amarillo ? 'amarillo' : 'rojo');
      return { n: n, pct: round(pct, 2), semaforo: semaforo };
    }

    var quality = {
      total: total,
      sinHoras: item(num(q.sinHoras), safeDiv(num(q.sinHoras), total) * 100, 0.5, 2),
      mayor8h: item(num(q.mayor8h), safeDiv(num(q.mayor8h), total) * 100, 2, 5),
      detalleCorto: item(num(q.detalleCorto), safeDiv(num(q.detalleCorto), total) * 100, 2, 5),
      duplicados: item(num(q.duplicadosExactos), safeDiv(num(q.duplicadosExactos), total) * 100, 0.5, 2),
      sinTipo: num(q.sinTipo),
      sinAccion: num(q.sinAccion),
      sinArea: num(q.sinArea),
      sinPersona: num(q.sinPersona),
      personaDia12h: num(q.personaDia12h),
      personaDia24h: num(q.personaDia24h),
      areasNoMapeadas: (meta.areasNoMapeadas || []).length,
      areasNoMapeadasPct: safeDiv((meta.areasNoMapeadas || []).length, meta.areasNormalizadas || 1) * 100,
      semaforoAreas: (meta.areasNoMapeadas || []).length === 0 ? 'verde' : ((meta.areasNoMapeadas || []).length < 1 ? 'amarillo' : 'rojo'),
      sinClasificar: records.filter(function (r) { return r.categoriaId === 'otros'; }).length,
      duplicateGroups: duplicateGroups.slice(0, 20),
      ejemplosSinHoras: records.filter(function (r) { return r.calidad.sinHoras; }).slice(0, 10),
      ejemplosMayor8h: records.filter(function (r) { return r.calidad.duracionAtipica; }).slice(0, 10),
      ejemplosCortos: records.filter(function (r) { return r.calidad.detalleCorto; }).slice(0, 10)
    };
    quality.sinClasificarPct = round(safeDiv(quality.sinClasificar, total) * 100, 2);
    quality.repetidas = {
      grupos: num(q.repetidasGrupos),
      registros: num(q.repetidasRegistros),
      horas: num(q.repetidasHoras)
    };
    return quality;
  }

  function buildInsights(agg, processes, quality) {
    var insights = [];
    var topArea = agg.byArea[0];
    var topCat = agg.byCategoria.slice().sort(function (a, b) { return b.ahorro - a.ahorro; })[0];
    var topProc = processes.slice().sort(function (a, b) { return b.prioridad - a.prioridad; })[0];
    var topRep = agg.repeated[0];
    if (topArea) {
      insights.push({
        tipo: 'area',
        titulo: 'Mayor carga registrada',
        detalle: topArea.area + ' concentra ' + U.formatHours(topArea.horas) + ' (' +
          U.formatPct(safeDiv(topArea.horas, agg.totalHoras) * 100) + ' del total) en ' +
          U.formatInt(topArea.registros) + ' registros.',
        vista: 'explorador', filtro: { area: topArea.area }
      });
    }
    if (topCat) {
      insights.push({
        tipo: 'categoria',
        titulo: 'Mayor ahorro estimado por categoría',
        detalle: topCat.nombre + ': ' + U.formatHours(topCat.ahorro) + ' estimadas en el periodo (' +
          U.formatPct(safeDiv(topCat.ahorro, agg.totalHoras) * 100) + ' de las horas registradas).',
        vista: 'procesos', filtro: { categoria: topCat.id }
      });
    }
    insights.push({
      tipo: 'potencial',
      titulo: 'Horas con potencial alto de automatización',
      detalle: U.formatHours(agg.potentialHours.Alto) + ' (' +
        U.formatPct(safeDiv(agg.potentialHours.Alto, agg.totalHoras) * 100) + ') están en actividades de potencial alto.',
      vista: 'priorizacion', filtro: {}
    });
    if (topProc) {
      insights.push({
        tipo: 'proceso',
        titulo: 'Proceso con mayor prioridad',
        detalle: topProc.categoria + ' en ' + topProc.area + ' — prioridad ' +
          U.formatNumber(topProc.prioridad, 1) + ', ahorro estimado ' + U.formatHours(topProc.ahorroMes) + '/mes.',
        vista: 'priorizacion', filtro: { proceso: topProc.id }
      });
    }
    if (quality.sinHoras.n > 0 || quality.duplicados.n > 0) {
      insights.push({
        tipo: 'calidad',
        titulo: 'Oportunidades de mejora en el registro',
        detalle: U.formatInt(quality.sinHoras.n) + ' registros sin horas y ' +
          U.formatInt(quality.duplicados.n) + ' duplicados exactos. Revisar el formulario de captura.',
        vista: 'calidad', filtro: {}
      });
    }
    if (topRep) {
      insights.push({
        tipo: 'repetitiva',
        titulo: 'Tarea repetitiva de mayor volumen',
        detalle: topRep.registros + ' ejecuciones equivalentes, ' + U.formatHours(topRep.horas) +
          ' y ' + U.formatInt(topRep.personas) + (topRep.personas === 1 ? ' persona' : ' personas') +
          '. Candidata a estandarización.',
        vista: 'calidad', filtro: { seccion: 'repetitivas' }
      });
    }
    return insights;
  }

  function init(records, meta) {
    var start = (global.performance && performance.now) ? performance.now() : Date.now();
    if (!Array.isArray(records) || !records.length) {
      throw new Error('No se encontraron registros. Verifique app/data/registros.js.');
    }
    state.meta = meta || {};
    state.records = records.map(function (r) {
      var normalized = U.normalize(r.detalle);
      var cat = classify(normalized, r.accion);
      var horas = num(r.duracionHoras);
      return Object.assign({}, r, {
        horas: horas,
        categoriaId: cat.id,
        catNombre: cat.nombre,
        catCorto: cat.corto,
        catColor: cat.color,
        potencial: cat.potencial,
        pctAhorro: cat.pctAhorro,
        esfuerzo: cat.esfuerzo,
        ahorro: round(horas * cat.pctAhorro / 100, 4),
        claveTarea: normalized.slice(0, 120)
      });
    });

    var personas = Array.from(new Set(state.records.map(function (r) { return r.persona; })))
      .sort(function (a, b) { return a.localeCompare(b, 'es'); });
    state.personaAlias = new Map(personas.map(function (name, index) {
      return [name, 'Persona ' + String(index + 1).padStart(3, '0')];
    }));

    state.agg = buildAggregates(state.records);
    state.processes = buildProcesses(state.records);
    recomputePriorities(state.weights);
    state.quality = computeQuality(state.records);
    state.repeated = state.agg.repeated;
    state.unclassified = state.agg.unclassified;
    state.duplicateGroups = state.quality.duplicateGroups;
    state.insights = buildInsights(state.agg, state.processes, state.quality);
    state.ready = true;
    state.elapsedMs = Math.round(((global.performance && performance.now) ? performance.now() : Date.now()) - start);
    return state;
  }

  function filterRecords(filters) {
    var f = filters || {};
    var search = f.search ? U.normalize(f.search).toLowerCase() : '';
    var area = f.area || '';
    var grupo = f.grupo || '';
    var tipo = f.tipoActividad || '';
    var accion = f.accion || '';
    var potencial = f.potencial || '';
    var categoria = f.categoria || '';
    var desde = f.desde || '';
    var hasta = f.hasta || '';
    return state.records.filter(function (r) {
      if (area && r.area !== area) { return false; }
      if (grupo && r.grupo !== grupo) { return false; }
      if (tipo && r.tipoActividad !== tipo) { return false; }
      if (accion && r.accion !== accion) { return false; }
      if (potencial && r.potencial !== potencial) { return false; }
      if (categoria && r.categoriaId !== categoria) { return false; }
      if (desde && r.fecha && r.fecha < desde) { return false; }
      if (hasta && r.fecha && r.fecha > hasta) { return false; }
      if (search) {
        var haystack = r._search;
        if (!haystack) {
          haystack = U.normalize([r.persona, r.area, r.detalle, r.catNombre, r.accion, r.subproceso, r.tipoActividad].join(' ')).toLowerCase();
          r._search = haystack;
        }
        if (haystack.indexOf(search) === -1) { return false; }
      }
      return true;
    });
  }

  function searchableRecord(r) { return r; }

  function getPersonaDetail(name) {
    var person = state.agg.byPersona.find(function (p) { return p.persona === name; });
    if (!person) { return null; }
    var records = state.records.filter(function (r) { return r.persona === name; });
    var procs = new Map();
    records.forEach(function (r) {
      var key = r.area + '||' + r.categoriaId;
      if (!procs.has(key)) {
        var p = state.processById.get(key);
        procs.set(key, {
          id: key, area: r.area, categoria: r.catNombre, color: r.catColor,
          registros: 0, horas: 0, ahorro: 0
        });
      }
      var item = procs.get(key);
      item.registros += 1;
      item.horas += r.horas;
      item.ahorro += r.ahorro;
    });
    return {
      persona: person,
      processes: Array.from(procs.values()).sort(function (a, b) { return b.horas - a.horas; }),
      recent: records.slice().sort(function (a, b) {
        return (b.fecha + b.horaInicio).localeCompare(a.fecha + a.horaInicio);
      }).slice(0, 12)
    };
  }

  function getAreaDetail(area) {
    var summary = state.agg.byArea.find(function (a) { return a.area === area; });
    if (!summary) { return null; }
    return {
      summary: summary,
      processes: state.processes.filter(function (p) { return p.area === area; })
        .sort(function (a, b) { return b.horas - a.horas; }),
      personas: summary.personasHoras.map(function (x) {
        var p = state.agg.byPersona.find(function (y) { return y.persona === x.persona; });
        return { persona: x.persona, horas: x.horas, registros: p ? p.registros : 0, ahorro: p ? p.ahorro : 0 };
      })
    };
  }

  function getProcess(id) { return state.processById.get(id) || null; }

  function getRecord(id) {
    var key = String(id);
    return state.records.find(function (r) { return String(r.id) === key; }) || null;
  }

  function getState() { return state; }

  function maskName(name) {
    return state.personaAlias.get(name) || name;
  }

  global.App.analytics = {
    init: init,
    state: getState,
    get records() { return state.records; },
    get meta() { return state.meta; },
    get processes() { return state.processes; },
    get agg() { return state.agg; },
    get quality() { return state.quality; },
    get repeated() { return state.repeated; },
    get insights() { return state.insights; },
    get weights() { return state.weights; },
    classify: classify,
    filterRecords: filterRecords,
    recomputePriorities: recomputePriorities,
    getProcess: getProcess,
    getRecord: getRecord,
    getPersonaDetail: getPersonaDetail,
    getAreaDetail: getAreaDetail,
    maskName: maskName,
    percentile: percentile,
    round: round,
    safeDiv: safeDiv
  };
})(window);
