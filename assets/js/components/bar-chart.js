// Grouped bar chart in SVG (no library). Thin bars with rounded data ends anchored to
// the baseline, 2px gaps between adjacent bars, recessive grid, one y-axis, legend for
// >= 2 series, and a per-category hover tooltip. Colours come from CSS --series-N.
(function (global) {
  var Zb = global.Zb;
  var NS = 'http://www.w3.org/2000/svg';

  function niceMax(v) {
    if (v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var steps = [1, 2, 2.5, 5, 10];
    for (var i = 0; i < steps.length; i++) if (steps[i] * p >= v) return steps[i] * p;
    return 10 * p;
  }

  function node(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }

  // Bar with 4px rounded top (or bottom for negatives), square at the baseline.
  function barPath(x, y0, w, y1) {
    var h = Math.abs(y1 - y0);
    var r = Math.min(4, w / 2, h);
    if (y1 <= y0) {
      return 'M' + x + ',' + y0 + 'V' + (y1 + r) + 'Q' + x + ',' + y1 + ' ' + (x + r) + ',' + y1 +
        'H' + (x + w - r) + 'Q' + (x + w) + ',' + y1 + ' ' + (x + w) + ',' + (y1 + r) + 'V' + y0 + 'Z';
    }
    return 'M' + x + ',' + y0 + 'V' + (y1 - r) + 'Q' + x + ',' + y1 + ' ' + (x + r) + ',' + y1 +
      'H' + (x + w - r) + 'Q' + (x + w) + ',' + y1 + ' ' + (x + w) + ',' + (y1 - r) + 'V' + y0 + 'Z';
  }

  function render(container, cfg) {
    var cats = cfg.categories, series = cfg.series;
    var W = Math.max(320, container.clientWidth || 640), H = cfg.height || 260;
    var m = { t: 10, r: 8, b: 26, l: 52 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var all = [];
    series.forEach(function (s) { s.values.forEach(function (v) { all.push(Number(v) || 0); }); });
    var max = niceMax(Math.max.apply(null, all.concat([0])));
    var min = Math.min.apply(null, all.concat([0]));
    min = min < 0 ? -niceMax(-min) : 0;
    var y = function (v) { return m.t + ih - ((v - min) / (max - min)) * ih; };

    container.innerHTML = '';
    container.classList.add('chart');
    if (series.length > 1) {
      var legend = document.createElement('div');
      legend.className = 'legend';
      legend.innerHTML = series.map(function (s) {
        return '<span><span class="sw" style="background:var(' + s.color + ')"></span>' + Zb.esc(s.name) + '</span>';
      }).join('');
      container.appendChild(legend);
    }
    var svg = node('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': cfg.title || 'Bar chart' });
    container.appendChild(svg);
    var tip = document.createElement('div');
    tip.className = 'tooltip hidden';
    container.appendChild(tip);

    var axis = node('g', { class: 'axis' }, svg);
    var ticks = 4;
    for (var i = 0; i <= ticks; i++) {
      var v = min + (max - min) * i / ticks;
      var yy = y(v);
      node('line', { class: 'gridline', x1: m.l, x2: W - m.r, y1: yy, y2: yy }, axis);
      var t = node('text', { x: m.l - 6, y: yy + 4, 'text-anchor': 'end' }, axis);
      t.textContent = Zb.compact(v);
    }
    node('line', { class: 'baseline', x1: m.l, x2: W - m.r, y1: y(0), y2: y(0) }, axis);

    var band = iw / cats.length;
    var groupW = Math.min(band * 0.78, 18 * series.length + 2 * (series.length - 1));
    var gap = 2;
    var bw = Math.max(1.5, (groupW - gap * (series.length - 1)) / series.length);
    var labelEvery = Math.ceil(cats.length / Math.max(1, Math.floor(iw / 38)));

    cats.forEach(function (c, ci) {
      var gx = m.l + band * ci + (band - groupW) / 2;
      series.forEach(function (s, si) {
        var v = Number(s.values[ci]) || 0;
        if (Math.abs(v) < 0.005) return;
        node('path', { d: barPath(gx + si * (bw + gap), y(0), bw, y(v)), fill: 'var(' + s.color + ')' }, svg);
      });
      if (ci % labelEvery === 0) {
        var lt = node('text', { x: m.l + band * ci + band / 2, y: H - 8, 'text-anchor': 'middle' }, axis);
        lt.textContent = cfg.shortLabel ? cfg.shortLabel(c) : c;
      }
      var hit = node('rect', { class: 'hit', x: m.l + band * ci, y: m.t, width: band, height: ih }, svg);
      function show() {
        tip.innerHTML = '<div><b>' + Zb.esc(c) + '</b></div>' + series.map(function (s) {
          return '<div class="row"><span><span class="sw" style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;background:var(' + s.color + ')"></span>' +
            Zb.esc(s.name) + '</span><b>' + Zb.money(s.values[ci], { whole: true }) + '</b></div>';
        }).join('');
        tip.classList.remove('hidden');
        var cx = (m.l + band * ci + band / 2) / W * container.clientWidth;
        var left = Math.min(Math.max(0, cx - tip.offsetWidth / 2), container.clientWidth - tip.offsetWidth);
        tip.style.left = left + 'px';
        tip.style.top = (svg.offsetTop + 4) + 'px';
      }
      hit.addEventListener('mouseenter', show);
      hit.addEventListener('click', function () {
        show();
        if (cfg.onClick) cfg.onClick(c, ci);
      });
      hit.addEventListener('mouseleave', function () { tip.classList.add('hidden'); });
    });
  }

  global.ZbChart = { bars: render };
})(window);
