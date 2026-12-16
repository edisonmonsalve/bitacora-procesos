#!/usr/bin/env node
/* =========================================================================
   smoke_test.js — Verificación rápida de la analítica sin navegador.
   Uso: node scripts/smoke_test.js
   ========================================================================= */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { performance } = require('perf_hooks');

const ROOT = path.resolve(__dirname, '..');
const APP = path.join(ROOT, 'app');

global.window = global;
global.performance = performance;

const files = [
  'data/registros.js',
  'data/meta.js',
  'assets/js/config.js',
  'assets/js/utils.js',
  'assets/js/analytics.js'
];

for (const file of files) {
  const full = path.join(APP, file);
  vm.runInThisContext(fs.readFileSync(full, 'utf8'), { filename: full });
}

const A = global.App.analytics;
const U = global.App.utils;
const meta = global.BITACORA_META;
const records = global.BITACORA_REGISTROS;

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    const detail = fn();
    passed += 1;
    console.log(`OK   ${name}${detail ? ' — ' + detail : ''}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL ${name} — ${err.message}`);
  }
}

function assert(condition, message) {
  if (!condition) { throw new Error(message); }
}

function equal(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}: esperado ${expected}, recibido ${actual}`);
  }
}

function close(actual, expected, tolerance, message) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`${message}: esperado ${expected} ± ${tolerance}, recibido ${actual}`);
  }
}

function sum(list, getter) {
  return list.reduce((acc, item) => acc + Number(getter(item) || 0), 0);
}

console.log(`Cargando ${records.length} registros…`);
const started = performance.now();
A.init(records, meta);
const elapsed = Math.round(performance.now() - started);

check('Conteo de registros', () => {
  equal(A.agg.totalRegistros, records.length, 'totalRegistros');
  return U.formatInt(records.length);
});

check('Horas totales', () => {
  const total = sum(records, (r) => r.duracionHoras);
  close(A.agg.totalHoras, total, 0.05, 'Horas agregadas');
  close(total, meta.horasTotal, 0.05, 'Horas del dataset');
  return U.formatHours(total, 2);
});

check('Categorías', () => {
  equal(sum(A.agg.byCategoria, (c) => c.registros), records.length, 'Registros por categoría');
  close(sum(A.agg.byCategoria, (c) => c.horas), A.agg.totalHoras, 0.1, 'Horas por categoría');
  return `${A.agg.byCategoria.length} categorías`;
});

check('Procesos', () => {
  equal(sum(A.processes, (p) => p.registros), records.length, 'Registros por proceso');
  close(sum(A.processes, (p) => p.horas), A.agg.totalHoras, 5, 'Horas por proceso');
  return `${A.processes.length} procesos`;
});

check('Calidad', () => {
  equal(A.quality.sinHoras.n, meta.calidad.sinHoras, 'sinHoras');
  equal(A.quality.mayor8h.n, meta.calidad.mayor8h, 'mayor8h');
  equal(A.quality.detalleCorto.n, meta.calidad.detalleCorto, 'detalleCorto');
  equal(A.quality.duplicados.n, meta.calidad.duplicadosExactos, 'duplicados');
  equal(A.quality.personaDia12h, meta.calidad.personaDia12h, 'personaDia12h');
  return `${A.quality.sinHoras.n} sin horas, ${A.quality.duplicados.n} duplicados`;
});

check('Priorización', () => {
  assert(A.processes.length > 0, 'Sin procesos.');
  A.processes.forEach((p) => {
    assert(p.prioridad >= 0 && p.prioridad <= 100, `Prioridad fuera de rango: ${p.id}`);
  });
  for (let i = 1; i < A.processes.length; i += 1) {
    assert(A.processes[i - 1].prioridad >= A.processes[i].prioridad, 'Orden de prioridad inconsistente.');
  }
  return `Mejor: ${A.processes[0].categoria} en ${A.processes[0].area} (${A.processes[0].prioridad})`;
});

check('Filtros y fichas', () => {
  const top = A.agg.byArea[0];
  const list = A.filterRecords({ area: top.area });
  equal(list.length, top.registros, `Registros del área ${top.area}`);
  const person = A.agg.byPersona[0];
  const detail = A.getPersonaDetail(person.persona);
  assert(detail && detail.persona.registros === person.registros, 'Ficha de persona inconsistente.');
  return `${top.area}: ${U.formatInt(top.registros)} registros`;
});

check('Privacidad', () => {
  const name = A.agg.byPersona[0].persona;
  const mask = A.maskName(name);
  assert(mask !== name && /^Persona \d{3}$/.test(mask), `Alias inesperado: ${mask}`);
  return mask;
});

check('Tiempo de análisis', () => {
  assert(elapsed < 5000, `El análisis tardó ${elapsed} ms.`);
  return `${elapsed} ms`;
});

console.log('');
console.log(`${passed} pruebas OK, ${failed} fallidas.`);
console.log('');
console.log('Top 5 procesos por prioridad:');
A.processes.slice(0, 5).forEach((p, index) => {
  console.log(`  ${index + 1}. ${p.categoria} · ${p.area} · prioridad ${p.prioridad} · ${U.formatHours(p.ahorroMes, 1)}/mes`);
});
console.log('');
console.log('Distribución por potencial:');
Object.keys(A.agg.potentialHours).forEach((key) => {
  console.log(`  ${key}: ${U.formatHours(A.agg.potentialHours[key], 1)}`);
});

if (failed) { process.exitCode = 1; }
