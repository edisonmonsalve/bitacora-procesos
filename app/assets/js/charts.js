/* =========================================================================
   charts.js — Gráficos ligeros con HTML y SVG. Sin librerías externas.
   ========================================================================= */
(function (global) {
  'use strict';

  var U = global.App.utils;
  var esc = U.escapeHtml;

  function num(v) { return isFinite(Number(v)) ? Number(v) : 0; }

  /**
   * Barras horizontales accesibles.
   * @param {Array<Object>} items
   * @param {{labelKey?:string,valueKey?:string,colorKey?:string,format?:Function,maxItems?:number,emptyText?:string}} opts
   */
  function bars(items, opts) {
    var o = opts || {};
    var labelKey = o.labelKey || 'label';
    var valueKey = o.valueKey || 'value';
    var list = (items || []).slice(0, o.maxItems || 10);
    if (!list.length) {
      return '<p class="muted center pad">' + esc(o.emptyText || 'Sin datos para mostrar.') + '</p>';
    }
    var max = Math.max.apply(null, list.map(function (x) { return num(x[valueKey]); }).concat([1]));
    var html = '<div class="bars" role="list">';
    list.forEach(function (item) {
      var value = num(item[valueKey]);
      var pct = Math.max(1.5, value / max * 100);
      var color = (o.colorKey && item[o.colorKey]) || o.color || 'var(--primary)';
      var label = item[labelKey];
      var display = o.format ? o.format(value, item) : U.formatNumber(value, 0);
      html += '<div class="bar-row" role="listitem">' +
        '<div class="bar-label" title="' + esc(label) + '">' + esc(label) + '</div>' +
        '<div class="bar-track" role="img" aria-label="' + esc(label + ': ' + display) + '">' +
        '<span class="bar-fill" style="width:' + pct.toFixed(2) + '%;background:' + esc(color) + '"></span>' +
        '</div>' +
        '<div class="bar-value">' + esc(display) + '</div>' +
        '</div>';
    });
    html += '</div>';
    return html;
  }

  /**
   * Dona con leyenda externa.
   * @param {Array<{label:string,value:number,color:string}>} segments
   * @param {{size?:number,thickness?:number,centerLabel?:string,centerValue?:string,format?:Function}} opts
   */
  function donut(segments, opts) {
    var o = opts || {};
    var size = o.size || 176;
    var thickness = o.thickness || 24;
    var radius = (size - thickness) / 2;
    var circumference = 2 * Math.PI * radius;
    var total = (segments || []).reduce(function (acc, s) { return acc + num(s.value); }, 0);
    var svg = '<svg class="donut" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' +
      esc(o.ariaLabel || 'Distribución por categoría') + '">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + radius + '" fill="none" stroke="#e2e8f0" stroke-width="' + thickness + '"/>';
    if (total > 0) {
      var offset = 0;
      (segments || []).forEach(function (segment) {
        var value = num(segment.value);
        if (value <= 0) { return; }
        var dash = value / total * circumference;
        svg += '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + radius + '" fill="none" stroke="' + esc(segment.color || '#94a3b8') + '" ' +
          'stroke-width="' + thickness + '" stroke-dasharray="' + dash.toFixed(2) + ' ' + (circumference - dash).toFixed(2) + '" ' +
          'stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')">' +
          '<title>' + esc(segment.label + ': ' + (o.format ? o.format(value) : U.formatNumber(value, 0))) + '</title></circle>';
        offset += dash;
      });
    }
    svg += '<text x="50%" y="46%" text-anchor="middle" class="donut-value">' + esc(o.centerValue || U.formatNumber(total, 0)) + '</text>';
    svg += '<text x="50%" y="58%" text-anchor="middle" class="donut-label">' + esc(o.centerLabel || 'Total') + '</text>';
    svg += '</svg>';

    var legend = '<ul class="donut-legend">';
    (segments || []).forEach(function (segment) {
      var value = num(segment.value);
      var pct = total ? value / total * 100 : 0;
      legend += '<li><span class="dot" style="background:' + esc(segment.color || '#94a3b8') + '"></span>' +
        '<span class="legend-label">' + esc(segment.label) + '</span>' +
        '<span class="legend-value">' + esc(o.format ? o.format(value) : U.formatNumber(value, 0)) +
        ' <span class="muted">(' + U.formatPct(pct) + ')</span></span></li>';
    });
    legend += '</ul>';
    return '<div class="donut-wrap">' + svg + legend + '</div>';
  }

  /**
   * Línea / área con puntos.
   * @param {Array<{label:string,value:number}>} points
   */
  function line(points, opts) {
    var o = opts || {};
    var data = points || [];
    var width = o.width || 680;
    var height = o.height || 230;
    var pad = { top: 18, right: 18, bottom: 34, left: 52 };
    if (!data.length) {
      return '<p class="muted center pad">' + esc(o.emptyText || 'Sin datos.') + '</p>';
    }
    var max = Math.max.apply(null, data.map(function (p) { return num(p.value); }).concat([1]));
    var innerW = width - pad.left - pad.right;
    var innerH = height - pad.top - pad.bottom;
    var step = data.length > 1 ? innerW / (data.length - 1) : 0;
    var pts = data.map(function (p, i) {
      var x = pad.left + (data.length > 1 ? i * step : innerW / 2);
      var y = pad.top + innerH - (num(p.value) / max * innerH);
      return { x: x, y: y, label: p.label, value: num(p.value) };
    });
    var path = pts.map(function (p, i) { return (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' ');
    var areaPath = path + ' L' + pts[pts.length - 1].x.toFixed(1) + ' ' + (pad.top + innerH) +
      ' L' + pts[0].x.toFixed(1) + ' ' + (pad.top + innerH) + ' Z';
    var svg = '<svg class="line-chart" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' +
      esc(o.ariaLabel || 'Tendencia') + '">';
    for (var g = 0; g <= 4; g++) {
      var gy = pad.top + innerH * g / 4;
      var gv = max * (4 - g) / 4;
      svg += '<line x1="' + pad.left + '" y1="' + gy.toFixed(1) + '" x2="' + (width - pad.right) + '" y2="' + gy.toFixed(1) + '" class="grid-line"/>';
      svg += '<text x="' + (pad.left - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" class="axis-label">' +
        esc(o.tickFormat ? o.tickFormat(gv) : U.formatNumber(gv, 0)) + '</text>';
    }
    svg += '<path d="' + areaPath + '" class="area-fill"/>';
    svg += '<path d="' + path + '" class="line-stroke"/>';
    pts.forEach(function (p) {
      svg += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.5" class="line-dot">' +
        '<title>' + esc(p.label + ': ' + (o.format ? o.format(p.value) : U.formatNumber(p.value, 0))) + '</title></circle>';
      svg += '<text x="' + p.x.toFixed(1) + '" y="' + (height - 10) + '" text-anchor="middle" class="axis-label">' + esc(p.label) + '</text>';
    });
    svg += '</svg>';
    return svg;
  }

  /**
   * Dispersión impacto/esfuerzo con cuadrantes.
   * @param {Array<{x:number,y:number,label:string,color?:string,id?:string,meta?:string}>} points
   */
  function scatter(points, opts) {
    var o = opts || {};
    var data = points || [];
    var width = 620;
    var height = 400;
    var pad = { top: 26, right: 26, bottom: 46, left: 54 };
    var innerW = width - pad.left - pad.right;
    var innerH = height - pad.top - pad.bottom;
    var sx = function (v) { return pad.left + (Math.max(0, Math.min(100, num(v))) / 100) * innerW; };
    var sy = function (v) { return pad.top + innerH - (Math.max(0, Math.min(100, num(v))) / 100) * innerH; };
    var svg = '<svg class="scatter-chart" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' +
      esc(o.ariaLabel || 'Matriz de impacto y esfuerzo') + '">';
    svg += '<rect x="' + pad.left + '" y="' + pad.top + '" width="' + innerW + '" height="' + innerH + '" class="plot-bg"/>';
    svg += '<rect x="' + sx(50) + '" y="' + sy(100) + '" width="' + (innerW / 2) + '" height="' + (innerH / 2) + '" class="quadrant q-estrategico"/>';
    svg += '<rect x="' + pad.left + '" y="' + sy(100) + '" width="' + (innerW / 2) + '" height="' + (innerH / 2) + '" class="quadrant q-cuestionable"/>';
    svg += '<rect x="' + sx(50) + '" y="' + sy(50) + '" width="' + (innerW / 2) + '" height="' + (innerH / 2) + '" class="quadrant q-quick"/>';
    svg += '<rect x="' + pad.left + '" y="' + sy(50) + '" width="' + (innerW / 2) + '" height="' + (innerH / 2) + '" class="quadrant q-relleno"/>';
    svg += '<text x="' + (pad.left + innerW * 0.75) + '" y="' + (pad.top + 18) + '" text-anchor="middle" class="quadrant-label">Estratégico</text>';
    svg += '<text x="' + (pad.left + innerW * 0.25) + '" y="' + (pad.top + 18) + '" text-anchor="middle" class="quadrant-label">Cuestionable</text>';
    svg += '<text x="' + (pad.left + innerW * 0.75) + '" y="' + (pad.top + innerH - 10) + '" text-anchor="middle" class="quadrant-label">Quick win</text>';
    svg += '<text x="' + (pad.left + innerW * 0.25) + '" y="' + (pad.top + innerH - 10) + '" text-anchor="middle" class="quadrant-label">Relleno</text>';
    svg += '<line x1="' + sx(50) + '" y1="' + pad.top + '" x2="' + sx(50) + '" y2="' + (pad.top + innerH) + '" class="axis-line"/>';
    svg += '<line x1="' + pad.left + '" y1="' + sy(50) + '" x2="' + (pad.left + innerW) + '" y2="' + sy(50) + '" class="axis-line"/>';
    [0, 25, 50, 75, 100].forEach(function (v) {
      svg += '<text x="' + sx(v) + '" y="' + (height - 16) + '" text-anchor="middle" class="axis-label">' + v + '</text>';
      svg += '<text x="' + (pad.left - 10) + '" y="' + (sy(v) + 4) + '" text-anchor="end" class="axis-label">' + v + '</text>';
    });
    svg += '<text x="' + (pad.left + innerW / 2) + '" y="' + (height - 2) + '" text-anchor="middle" class="axis-title">Impacto →</text>';
    svg += '<text x="12" y="' + (pad.top + innerH / 2) + '" text-anchor="middle" transform="rotate(-90 12 ' + (pad.top + innerH / 2) + ')" class="axis-title">Esfuerzo →</text>';
    data.forEach(function (p) {
      var r = 5 + Math.min(7, Math.log((p.registros || 1) + 1) * 1.4);
      svg += '<g class="scatter-point" data-process-id="' + esc(p.id || '') + '" tabindex="0" role="button" ' +
        'aria-label="' + esc(p.label + '. Impacto ' + U.formatNumber(p.x, 1) + ', esfuerzo ' + U.formatNumber(p.y, 0) + '. ' + (p.meta || '')) + '">' +
        '<circle cx="' + sx(p.x).toFixed(1) + '" cy="' + sy(p.y).toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + esc(p.color || '#0f766e') + '" fill-opacity=".78" stroke="#fff" stroke-width="1.5"/>' +
        '<title>' + esc(p.label + ' — impacto ' + U.formatNumber(p.x, 1) + ', esfuerzo ' + U.formatNumber(p.y, 0) + (p.meta ? ' · ' + p.meta : '')) + '</title>' +
        '</g>';
    });
    svg += '</svg>';
    return svg;
  }

  function progress(value, opts) {
    var o = opts || {};
    var pct = Math.max(0, Math.min(100, num(value)));
    var color = o.color || 'var(--primary)';
    return '<div class="progress" role="img" aria-label="' + esc(o.label || ('Avance ' + U.formatPct(pct))) + '">' +
      '<span style="width:' + pct.toFixed(1) + '%;background:' + esc(color) + '"></span></div>';
  }

  function sparkline(values, opts) {
    var o = opts || {};
    var data = (values || []).map(num);
    if (data.length < 2) { return ''; }
    var w = o.width || 110;
    var h = o.height || 32;
    var max = Math.max.apply(null, data);
    var min = Math.min.apply(null, data);
    var span = max - min || 1;
    var step = w / (data.length - 1);
    var path = data.map(function (v, i) {
      return (i === 0 ? 'M' : 'L') + (i * step).toFixed(1) + ' ' + (h - ((v - min) / span) * (h - 4) - 2).toFixed(1);
    }).join(' ');
    return '<svg class="sparkline" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' +
      '<path d="' + path + '" fill="none" stroke="' + esc(o.color || 'var(--primary)') + '" stroke-width="2" stroke-linecap="round"/></svg>';
  }

  global.App.charts = {
    bars: bars,
    donut: donut,
    line: line,
    scatter: scatter,
    progress: progress,
    sparkline: sparkline
  };
})(window);
