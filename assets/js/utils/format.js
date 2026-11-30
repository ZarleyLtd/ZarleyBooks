// Formatting and small DOM helpers.
(function (global) {
  var eur0 = new Intl.NumberFormat('en-IE', { maximumFractionDigits: 0 });
  var eur2 = new Intl.NumberFormat('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function money(v, opts) {
    if (v === null || v === undefined || v === '') return '';
    var n = Number(v);
    if (!isFinite(n)) return '';
    if (Math.abs(n) < 0.005) return opts && opts.dash ? '–' : (opts && opts.whole ? '€0' : '0.00');
    var s = (opts && opts.whole ? eur0 : eur2).format(Math.abs(n));
    return (n < 0 ? '(' : '') + '€' + s + (n < 0 ? ')' : '');
  }

  function compact(v) {
    var n = Number(v) || 0;
    var a = Math.abs(n);
    if (a >= 1e6) return '€' + (n / 1e6).toFixed(1) + 'm';
    if (a >= 1e3) return '€' + Math.round(n / 1e3) + 'k';
    return '€' + Math.round(n);
  }

  function date(v) {
    if (!v) return '';
    var d = new Date(String(v).slice(0, 10) + 'T00:00:00');
    if (isNaN(d)) return String(v);
    return d.toLocaleDateString('en-IE', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function numCell(v, opts) {
    var n = Number(v);
    var cls = 'num' + (isFinite(n) && n < -0.004 ? ' neg' : '');
    return '<td class="' + cls + '">' + money(v, opts) + '</td>';
  }

  // Contextual-help key for a report line (P&L or balance sheet), from the help catalog's
  // `lines` map, falling back to the generic line topic.
  function lineHelp(statement, line) {
    var cat = global.ZarleyBooksHelpCatalog;
    var key = cat && cat.lines && cat.lines[statement] && cat.lines[statement][line];
    return key || 'reports.' + statement + 'Line';
  }

  function el(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function qs(name) {
    return new URLSearchParams(global.location.search).get(name);
  }

  function setQs(params) {
    var u = new URL(global.location.href);
    Object.keys(params).forEach(function (k) {
      if (params[k] === null || params[k] === undefined || params[k] === '') u.searchParams.delete(k);
      else u.searchParams.set(k, params[k]);
    });
    global.history.replaceState(null, '', u.toString());
  }

  function sum(arr, f) {
    return arr.reduce(function (a, r) { return a + (Number(f ? f(r) : r) || 0); }, 0);
  }

  function groupBy(arr, f) {
    var m = {};
    arr.forEach(function (r) {
      var k = f(r);
      (m[k] = m[k] || []).push(r);
    });
    return m;
  }

  global.Zb = Object.assign(global.Zb || {}, {
    money: money, compact: compact, date: date, esc: esc, numCell: numCell, el: el, lineHelp: lineHelp,
    qs: qs, setQs: setQs, sum: sum, groupBy: groupBy,
  });
})(window);
