window.ZbPages = window.ZbPages || {};
window.ZbPages.pension = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('pension');

  Promise.all([window.ZbApi.call('pension'), window.ZbApi.call('report', { type: 'pl', years: range(2006, 2026) }), window.ZbShell.meta()]).then(function (r) {
    var pays = r[0], pl = r[1];
    var names = {};
    r[2].parties.forEach(function (p) { names[p.id] = p.name; });
    var paid = {}, cost = {};
    pays.forEach(function (p) { paid[p.fiscal_year] = (paid[p.fiscal_year] || 0) + Number(p.amount); });
    pl.forEach(function (l) { if (l.line === 'Pension costs') cost[l.fiscal_year] = l.amount; });
    var ys = Object.keys(Object.assign({}, paid, cost)).sort();
    var cum = 0;
    var rows = ys.map(function (y) {
      cum += paid[y] || 0;
      return '<tr><td>' + y + '</td>' + Zb.numCell(paid[y], { dash: true }) + Zb.numCell(cum) + Zb.numCell(cost[y], { dash: true }) + '</tr>';
    }).join('');
    var total = Zb.sum(pays, function (p) { return p.amount; });
    var list = pays.map(function (p) {
      return '<tr class="click" data-j="' + p.journal_id + '"><td>' + Zb.date(p.date) + '</td><td>' + Zb.esc(names[p.party_id] || p.party_id) +
        '</td><td class="wrap small">' + Zb.esc(p.memo || p.description) + '</td>' + Zb.numCell(p.amount) + '</tr>';
    }).join('');
    main.innerHTML = '<h1>Pension</h1>' +
      '<div class="tiles"><div class="tile" data-help="pension.tileTotal"><div class="label">Total contributions paid</div><div class="value">' + Zb.money(total, { whole: true }) + '</div></div>' +
      '<div class="tile" data-help="pension.tileCount"><div class="label">Payments recorded</div><div class="value">' + pays.length + '</div></div></div>' +
      '<div class="card" data-help="pension.byYear"><h2 style="margin-top:0">By year</h2><p class="muted small">"Paid" is cash paid to the pension provider. "P&amp;L charge" is the pension cost in the filed accounts, which also moves the pension reserve. ' +
      'The bank ledger has gaps in 2013–2015, so payments for those years may be incomplete; see <a href="notes.html">Notes</a> for the totals recorded elsewhere.</p>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Year</th><th class="num" data-help="pension.paid">Paid</th><th class="num" data-help="pension.cumulative">Cumulative</th><th class="num" data-help="pension.charge">P&amp;L charge</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="card" data-help="pension.payments"><h2 style="margin-top:0">Payments</h2><div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th>Provider</th><th>Details</th><th class="num">Amount</th></tr></thead><tbody>' + list + '</tbody></table></div></div>';
    main.querySelectorAll('tr[data-j]').forEach(function (tr) {
      tr.addEventListener('click', function () { window.ZbJournal.show(Number(tr.getAttribute('data-j'))); });
    });
  }, function (e) { window.ZbShell.fail(main, e); });

  function range(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }
};
