/* =========================================================================
   tests.js — Pruebas de datos, analítica y reglas de persistencia.
   Se ejecuta en app/tests/tests.html sin servidor.
   ========================================================================= */
(function (global) {
  'use strict';

  var A = global.App.analytics;
  var S = global.App.storage;
  var U = global.App.utils;
  var results = [];
  var passed = 0;
  var failed = 0;
  var tbody = document.getElementById('results');
  var summary = document.getElementById('summary');

  function renderResult(result) {
    var tr = document.createElement('tr');
    tr.innerHTML = '<td class="state ' + (result.ok ? 'ok' : 'bad') + '">' +
      (result.ok ? 'OK' : 'FALLÓ') + '</td>' +
      '<td>' + U.escapeHtml(result.name) + '</td>' +
      '<td class="' + (result.ok ? '' : 'error') + '">' + U.escapeHtml(result.detail || '') + '</td>';
    tbody.appendChild(tr);
  }

  function test(name, fn) {
    try {
      var detail = fn();
      passed += 1;
      var ok = { name: name, ok: true, detail: detail || '' };
      results.push(ok);
      renderResult(ok);
    } catch (err) {
      failed += 1;
      var bad = { name: name, ok: false, detail: err && err.message ? err.message : String(err) };
      results.push(bad);
      renderResult(bad);
      console.error('[TEST] ' + name, err);
    }
  }

  function assert(condition, message) {
    if (!condition) { throw new Error(message || 'Condición no cumplida.'); }
  }

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error((message || 'Valor inesperado') + ': esperado ' + expected + ', recibido ' + actual);
    }
  }

  function assertClose(actual, expected, tolerance, message) {
    if (Math.abs(Number(actual) - Number(expected)) > tolerance) {
      throw new Error((message || 'Valor fuera de tolerancia') + ': esperado ' + expected +
        ' ± ' + tolerance + ', recibido ' + actual);
    }
  }

  function sum(list, getter) {
    return list.reduce(function (acc, item) { return acc + Number(getter(item) || 0); }, 0);
  }

  var STORAGE_KEY = 'bitacora_traceability_v1';

  function withStorageSnapshot(fn) {
    var raw = null;
    try { raw = global.localStorage.getItem(STORAGE_KEY); } catch (err) { raw = null; }
    try {
      return fn();
    } finally {
      try {
        if (raw === null) { global.localStorage.removeItem(STORAGE_KEY); }
        else { global.localStorage.setItem(STORAGE_KEY, raw); }
      } catch (err) { /* la prueba no debe fallar al restaurar */ }
      S.load();
    }
  }

  function boot() {
    var meta = global.BITACORA_META;
    var records = global.BITACORA_REGISTROS;

    if (!Array.isArray(records) || !records.length) {
      summary.innerHTML = '<span class="pill bad">No se cargaron los datos</span>';
      tbody.innerHTML = '<tr><td class="state bad">FALLÓ</td><td>Dataset</td>' +
        '<td class="error">No existe window.BITACORA_REGISTROS. Ejecute scripts/build_data.py.</td></tr>';
      global.__BITACORA_TESTS__ = { passed: 0, failed: 1, results: [{ name: 'Dataset', ok: false }] };
      return;
    }

    var started = (global.performance && performance.now) ? performance.now() : Date.now();
    A.init(records, meta);
    var elapsed = Math.round(((global.performance && performance.now) ? performance.now() : Date.now()) - started);
    S.load();

    function run(name, fn) { test(name, fn); }

    run('Dataset: conteo total', function () {
      assertEqual(A.meta.totalRegistros, records.length, 'totalRegistros');
      assertEqual(A.agg.totalRegistros, records.length, 'agg.totalRegistros');
      return U.formatInt(records.length) + ' registros cargados en ' + elapsed + ' ms';
    });

    run('Dataset: horas totales', function () {
      var total = sum(records, function (r) { return r.duracionHoras; });
      assertClose(A.agg.totalHoras, total, 0.05, 'Horas agregadas');
      assertClose(total, meta.horasTotal, 0.05, 'Horas de registros');
      return U.formatHours(total, 2);
    });

    run('Dataset: rango de fechas', function () {
      var fechas = records.map(function (r) { return r.fecha; }).filter(Boolean).sort();
      assertEqual(fechas[0], meta.fechaMin, 'Fecha mínima');
      assertEqual(fechas[fechas.length - 1], meta.fechaMax, 'Fecha máxima');
      return fechas[0] + ' a ' + fechas[fechas.length - 1];
    });

    run('Dataset: sin cédula en la salida', function () {
      var withCedula = records.filter(function (r) {
        return Object.prototype.hasOwnProperty.call(r, 'cedula') || Object.prototype.hasOwnProperty.call(r, 'Cedula');
      }).length;
      assertEqual(withCedula, 0, 'Registros con cédula');
      return '0 registros con campo de cédula';
    });

    run('Dataset: personas canónicas', function () {
      var personas = new Set(records.map(function (r) { return r.persona; }));
      assertEqual(personas.size, meta.personas, 'Personas únicas');
      assertEqual(A.agg.byPersona.length, meta.personas, 'Personas en agregados');
      return U.formatInt(meta.personas) + ' personas';
    });

    run('Dataset: áreas normalizadas', function () {
      var areas = new Set(records.map(function (r) { return r.area; }));
      assertEqual(areas.size, meta.areasNormalizadas, 'Áreas únicas');
      assertEqual((meta.areasNoMapeadas || []).length, 0, 'Áreas sin mapear');
      return U.formatInt(meta.areasNormalizadas) + ' áreas; 0 sin mapear';
    });

    run('Analítica: categorías suman el total', function () {
      assertEqual(sum(A.agg.byCategoria, function (c) { return c.registros; }), records.length, 'Registros por categoría');
      assertClose(sum(A.agg.byCategoria, function (c) { return c.horas; }), A.agg.totalHoras, 0.1, 'Horas por categoría');
      return A.agg.byCategoria.length + ' categorías';
    });

    run('Analítica: procesos suman el total', function () {
      assertEqual(sum(A.processes, function (p) { return p.registros; }), records.length, 'Registros por proceso');
      assertClose(sum(A.processes, function (p) { return p.horas; }), A.agg.totalHoras, 5, 'Horas por proceso');
      return A.processes.length + ' procesos analíticos';
    });

    run('Analítica: ejemplos con persona y fecha', function () {
      var process = A.processes.find(function (p) { return p.ejemplos.length > 0; });
      assert(process, 'Ningún proceso tiene ejemplos de detalle.');
      assert(process.ejemplos.length <= 8, 'Se esperaban máximo 8 ejemplos por proceso.');
      process.ejemplos.forEach(function (e) {
        assert(e.detalle, 'Ejemplo sin detalle.');
        assert(e.persona, 'Ejemplo sin persona.');
        assert(/^\d{4}-\d{2}-\d{2}$/.test(e.fecha), 'Ejemplo sin fecha ISO.');
        assert(e.id !== undefined && e.id !== null, 'Ejemplo sin ID de registro.');
        assert(isFinite(e.horas) && e.horas >= 0, 'Horas inválidas en el ejemplo.');
      });
      var example = process.ejemplos[0];
      assert(A.getRecord && A.getRecord(example.id), 'No se puede recuperar el registro del ejemplo.');
      return U.truncate(example.persona, 28) + ' · ' + U.formatDate(example.fecha);
    });

    run('Analítica: potencial suma las horas', function () {
      var totalPotencial = A.agg.potentialHours.Alto + A.agg.potentialHours.Medio + A.agg.potentialHours.Bajo;
      assertClose(totalPotencial, A.agg.totalHoras, 0.05, 'Horas por potencial');
      return 'Alto ' + U.formatPct(A.safeDiv(A.agg.potentialHours.Alto, A.agg.totalHoras) * 100, 1);
    });

    run('Calidad: conteos del pipeline', function () {
      assertEqual(A.quality.sinHoras.n, meta.calidad.sinHoras, 'Sin horas');
      assertEqual(A.quality.mayor8h.n, meta.calidad.mayor8h, 'Mayor a 8 h');
      assertEqual(A.quality.detalleCorto.n, meta.calidad.detalleCorto, 'Detalle corto');
      assertEqual(A.quality.duplicados.n, meta.calidad.duplicadosExactos, 'Duplicados exactos');
      assertEqual(A.quality.personaDia12h, meta.calidad.personaDia12h, 'Persona-día > 12 h');
      assertEqual(A.quality.personaDia24h, meta.calidad.personaDia24h, 'Persona-día > 24 h');
      return U.formatInt(A.quality.sinHoras.n) + ' sin horas · ' +
        U.formatInt(A.quality.duplicados.n) + ' duplicados';
    });

    run('Priorización: rango y orden', function () {
      var sorted = true;
      A.processes.forEach(function (p, index) {
        assert(p.prioridad >= 0 && p.prioridad <= 100, 'Prioridad fuera de rango en ' + p.id + ': ' + p.prioridad);
        assert(p.impacto >= 0 && p.impacto <= 100, 'Impacto fuera de rango en ' + p.id);
        assert(p.esfuerzo >= 0 && p.esfuerzo <= 100, 'Esfuerzo fuera de rango en ' + p.id);
        if (index > 0 && p.prioridad > A.processes[index - 1].prioridad) { sorted = false; }
      });
      assert(sorted, 'Los procesos no están ordenados por prioridad.');
      return 'Mejor prioridad: ' + U.formatNumber(A.processes[0].prioridad, 1);
    });

    run('Filtros: área y búsqueda', function () {
      var top = A.agg.byArea[0];
      var byArea = A.filterRecords({ area: top.area });
      assertEqual(byArea.length, top.registros, 'Registros del área ' + top.area);
      var term = U.normalize(top.personasHoras[0].persona).toLowerCase();
      var bySearch = A.filterRecords({ search: term });
      assert(bySearch.length > 0, 'La búsqueda no devolvió resultados.');
      assert(bySearch.every(function (r) { return r._search.indexOf(term) >= 0; }), 'Hay resultados que no coinciden.');
      return top.area + ': ' + U.formatInt(byArea.length) + ' registros';
    });

    run('Ficha de persona: registros y procesos', function () {
      var person = A.agg.byPersona[0];
      var detail = A.getPersonaDetail(person.persona);
      assert(detail, 'No se encontró la persona.');
      assertEqual(detail.persona.registros, person.registros, 'Registros de la persona');
      assertEqual(detail.recent.length, Math.min(12, person.registros), 'Actividad reciente');
      assert(detail.processes.length > 0, 'La persona no tiene procesos.');
      return person.persona + ': ' + U.formatInt(person.registros) + ' registros';
    });

    run('Privacidad: alias estable', function () {
      var name = A.agg.byPersona[0].persona;
      var masked = A.maskName(name);
      assert(masked !== name, 'El alias no enmascara el nombre.');
      assert(/^Persona \d{3}$/.test(masked), 'Formato de alias inesperado: ' + masked);
      assertEqual(A.maskName(name), masked, 'El alias no es estable.');
      return masked;
    });

    run('Utilidades: normalización y formatos', function () {
      assertEqual(U.normalize('Gestión_de datos\n'), 'GESTION DE DATOS', 'normalize');
      assertEqual(U.formatDate('2026-07-01'), '01/07/2026', 'formatDate');
      assertEqual(U.formatNumber(1234.5, 1), '1.234,5', 'formatNumber es-CO');
      assertEqual(U.truncate('abcdefghij', 6), 'abcde…', 'truncate');
      var csv = U.toCsv([{ key: 'a', label: 'A' }], [{ a: '=2+2' }]);
      assert(csv.indexOf('\uFEFF') === 0, 'El CSV no inicia con BOM.');
      assert(csv.indexOf('"\'=2+2"') >= 0, 'El CSV no neutraliza fórmulas.');
      return 'Formatos es-CO y CSV seguro';
    });

    run('Persistencia: validación de iniciativa', function () {
      var errors = S.validate({});
      assert(errors.length >= 5, 'La validación de un objeto vacío debe fallar.');
      var valid = S.validate({
        nombre: 'Automatizar consolidación de informes',
        descripcion: 'Consolidar los informes mensuales de forma automática.',
        area: meta.catalogo.areas[0],
        categoria: 'Generación y envío de reportes/informes',
        duenoProceso: 'Coordinador de área',
        analistaResponsable: 'Analista de datos',
        estado: 'Identificado',
        fechaIdentificacion: U.todayIso()
      });
      assertEqual(errors.length > 0, true, 'La validación debía fallar');
      assertEqual(valid.length, 0, 'La iniciativa válida tiene errores: ' + valid.join(' | '));
      return 'Reglas de validación activas';
    });

    run('Persistencia: ciclo de vida de una iniciativa', function () {
      return withStorageSnapshot(function () {
        S.load();
        var before = S.stats().total;
        var item = S.create({
          nombre: 'Iniciativa temporal de prueba',
          descripcion: 'Registro creado por la suite para validar el ciclo de vida.',
          area: meta.catalogo.areas[0],
          categoria: 'Generación y envío de reportes/informes',
          duenoProceso: 'Coordinador de área',
          analistaResponsable: 'Analista de datos',
          estado: 'Identificado',
          fechaIdentificacion: U.todayIso()
        });
        assert(S.get(item.id), 'La iniciativa no se creó.');
        assertEqual(S.stats().total, before + 1, 'El total no aumentó tras crear.');
        S.changeState(item.id, 'En análisis', 'Prueba automatizada');
        assertEqual(S.get(item.id).estado, 'En análisis', 'El estado no cambió.');
        assert(S.get(item.id).historial.length >= 2, 'El historial no registró los cambios.');
        S.addNote(item.id, 'Nota de prueba');
        assert(S.get(item.id).historial.length >= 3, 'La nota no quedó en el historial.');
        assertEqual(S.remove(item.id), true, 'La iniciativa no se eliminó.');
        assert(!S.get(item.id), 'La iniciativa sigue existiendo tras eliminar.');
        assertEqual(S.stats().total, before, 'El total no volvió al valor inicial.');
        return 'Crear, cambiar estado, anotar y eliminar con historial';
      });
    });

    run('Trazabilidad: proceso de origen persistente', function () {
      return withStorageSnapshot(function () {
        S.load();
        var p = A.processes[0];
        var item = S.create({
          nombre: 'Iniciativa vinculada de prueba',
          descripcion: 'Registro creado por la suite para validar el vínculo con el proceso.',
          area: p.area,
          categoria: p.categoria,
          duenoProceso: 'Coordinador de área',
          analistaResponsable: 'Analista de datos',
          estado: 'Identificado',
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
        });
        var created = S.get(item.id);
        assertEqual(created.origenProceso, p.id, 'Proceso de origen');
        assertEqual(created.procesoSnapshot.categoria, p.categoria, 'Snapshot del proceso');
        S.update(item.id, { notas: 'Actualizada por la prueba' });
        assertEqual(S.get(item.id).procesoSnapshot.area, p.area, 'El snapshot se perdió al editar.');
        S.remove(item.id);
        return U.truncate(p.categoria, 34);
      });
    });

    run('Persistencia: ida y vuelta del respaldo JSON', function () {
      return withStorageSnapshot(function () {
        S.load();
        var before = S.list().length;
        S.importJson(S.exportJson());
        assertEqual(S.list().length, before, 'La importación alteró el número de iniciativas.');
        assertEqual(S.exportObject().app, 'bitacora-trazabilidad', 'Identificador de la app');
        return U.formatInt(before) + ' iniciativas conservadas';
      });
    });

    run('Persistencia: exportación y rechazo de archivo ajeno', function () {
      var json = S.exportJson();
      var obj = JSON.parse(json);
      assertEqual(obj.app, 'bitacora-trazabilidad', 'Identificador de la app');
      assert(Array.isArray(obj.iniciativas), 'El respaldo no contiene iniciativas.');
      var rejected = false;
      try { S.importJson('{"app":"otra-app","version":1,"iniciativas":[]}'); }
      catch (err) { rejected = true; }
      assert(rejected, 'Se aceptó un respaldo de otra aplicación.');
      return 'Respaldo JSON válido y archivo ajeno rechazado';
    });

    var state = failed ? 'bad' : 'ok';
    summary.innerHTML = '<span class="pill ' + state + '">' + passed + ' pruebas OK</span>' +
      (failed ? '<span class="pill bad">' + failed + ' fallidas</span>' : '<span class="pill ok">Sin fallas</span>') +
      '<span class="pill">' + elapsed + ' ms de análisis</span>';
    global.__BITACORA_TESTS__ = { passed: passed, failed: failed, elapsedMs: elapsed, results: results };
    if (global.console && console.info) {
      console.info('[Pruebas] ' + passed + ' OK, ' + failed + ' fallidas, ' + elapsed + ' ms');
    }
  }

  try {
    boot();
  } catch (err) {
    summary.innerHTML = '<span class="pill bad">Error al ejecutar las pruebas</span>';
    tbody.innerHTML = '<tr><td class="state bad">FALLÓ</td><td>Arranque</td><td class="error">' +
      U.escapeHtml(err.message || String(err)) + '</td></tr>';
    global.__BITACORA_TESTS__ = { passed: passed, failed: failed + 1, results: results };
    console.error(err);
  }
})(window);
