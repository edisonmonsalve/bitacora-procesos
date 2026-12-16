/* =========================================================================
   utils.js — Utilidades puras de formato, seguridad y archivos.
   ========================================================================= */
(function (global) {
  'use strict';

  function escapeHtml(value) {
    if (value === null || value === undefined) { return ''; }
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(value) { return escapeHtml(value); }

  function normalize(value) {
    if (value === null || value === undefined) { return ''; }
    var text = String(value);
    text = text.replace(/_x000d_/gi, ' ');
    text = text.replace(/[\r\n\t]+/g, ' ');
    text = text.replace(/[\x00-\x1f]/g, ' ');
    text = text.replace(/\s+/g, ' ').trim();
    text = text.toUpperCase();
    if (text.normalize) {
      text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    text = text.replace(/[^A-Z0-9]+/g, ' ');
    return text.replace(/\s+/g, ' ').trim();
  }

  var nfCache = {};
  function nf(decimals) {
    var key = String(decimals);
    if (!nfCache[key]) {
      nfCache[key] = new Intl.NumberFormat('es-CO', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
    }
    return nfCache[key];
  }

  function formatNumber(value, decimals) {
    var n = Number(value);
    if (!isFinite(n)) { return '—'; }
    return nf(decimals === undefined ? 0 : decimals).format(n);
  }

  function formatInt(value) { return formatNumber(value, 0); }

  function formatHours(value, decimals) {
    var n = Number(value);
    if (!isFinite(n)) { return '—'; }
    return formatNumber(n, decimals === undefined ? 1 : decimals) + ' h';
  }

  function formatPct(value, decimals) {
    var n = Number(value);
    if (!isFinite(n)) { return '—'; }
    return formatNumber(n, decimals === undefined ? 1 : decimals) + '%';
  }

  function formatDate(value) {
    if (!value) { return '—'; }
    var text = String(value).slice(0, 10);
    var parts = text.split('-');
    if (parts.length === 3) { return parts[2] + '/' + parts[1] + '/' + parts[0]; }
    return text;
  }

  function formatDateTime(value) {
    if (!value) { return '—'; }
    var d = new Date(value);
    if (isNaN(d.getTime())) { return String(value); }
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function todayIso() {
    var d = new Date();
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function nowIso() {
    var d = new Date();
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function truncate(value, max) {
    var text = String(value === null || value === undefined ? '' : value);
    if (text.length <= max) { return text; }
    return text.slice(0, max - 1).trimEnd() + '…';
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var args = arguments;
      var self = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(self, args); }, wait || 250);
    };
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function neutralizeCell(value) {
    var text = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(text)) { return "'" + text; }
    return text;
  }

  function csvCell(value) {
    var text = neutralizeCell(value).replace(/"/g, '""');
    return '"' + text + '"';
  }

  /**
   * Convierte filas en CSV con BOM UTF-8 (Excel en español).
   * @param {Array<{key:string,label:string}>} columns
   * @param {Array<Object>} rows
   */
  function toCsv(columns, rows) {
    var lines = [];
    lines.push(columns.map(function (c) { return csvCell(c.label); }).join(';'));
    rows.forEach(function (row) {
      lines.push(columns.map(function (c) { return csvCell(row[c.key]); }).join(';'));
    });
    return '\uFEFF' + lines.join('\r\n');
  }

  function clone(value) {
    return value === undefined ? value : JSON.parse(JSON.stringify(value));
  }

  function sortBy(list, getter, direction) {
    var dir = direction === 'desc' ? -1 : 1;
    return list.slice().sort(function (a, b) {
      var va = getter(a);
      var vb = getter(b);
      if (typeof va === 'string' || typeof vb === 'string') {
        return String(va).localeCompare(String(vb), 'es', { sensitivity: 'base' }) * dir;
      }
      return ((Number(va) || 0) - (Number(vb) || 0)) * dir;
    });
  }

  function groupCount(list, getter) {
    var map = new Map();
    list.forEach(function (item) {
      var key = getter(item);
      if (!map.has(key)) { map.set(key, 0); }
      map.set(key, map.get(key) + 1);
    });
    return map;
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function deburr(value) {
    return normalize(value).toLowerCase();
  }

  var ICONS = {
    panel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
    route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H14a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h3.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    shield: '<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
    book: '<path d="M4 4h7a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4Z"/><path d="M20 4h-3a3 3 0 0 0-3 3v13h3a3 3 0 0 0 3-3V4Z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4v-.2a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
    upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 21h16"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    close: '<path d="m6 6 12 12"/><path d="m18 6-12 12"/>',
    edit: '<path d="M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    trash: '<path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    unlock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2"/>',
    file: '<path d="M6 2h8l4 4v16H6V2Z"/><path d="M14 2v5h5"/><path d="M9 13h6"/><path d="M9 17h6"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v6H4V6h6"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".8" fill="currentColor" stroke="none"/>'
  };

  function icon(name, className) {
    var paths = ICONS[name] || ICONS.info;
    return '<svg class="icon ' + (className || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }

  global.App = global.App || {};
  global.App.utils = {
    escapeHtml: escapeHtml,
    escapeAttr: escapeAttr,
    normalize: normalize,
    formatNumber: formatNumber,
    formatInt: formatInt,
    formatHours: formatHours,
    formatPct: formatPct,
    formatDate: formatDate,
    formatDateTime: formatDateTime,
    todayIso: todayIso,
    nowIso: nowIso,
    truncate: truncate,
    debounce: debounce,
    downloadFile: downloadFile,
    toCsv: toCsv,
    neutralizeCell: neutralizeCell,
    clone: clone,
    sortBy: sortBy,
    groupCount: groupCount,
    uid: uid,
    deburr: deburr,
    icon: icon
  };
})(window);
