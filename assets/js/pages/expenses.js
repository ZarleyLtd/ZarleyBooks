window.ZbPages = window.ZbPages || {};
window.ZbPages.expenses = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('expenses');

  window.ZbApi.call('expenses').then(function (rows) {
    var years = Object.keys(Zb.groupBy(rows, function (r) { return r.fiscal_year; })).sort();
    var lines = Object.keys(Zb.groupBy(rows, function (r) { return r.pl_line; }));
    var get = {};
    rows.forEach(function (r) { get[r.pl_line + '|' + r.fiscal_year] = r.amount; });
    var lineTot = {};
    lines.forEach(function (l) { lineTot[l] = Zb.sum(years, function (y) { return get[l + '|' + y] || 0; }); });
    lines.sort(function (a, b) { return lineTot[b] - lineTot[a]; });
    var head = '<tr><th>Expense</th>' + years.map(function (y) { return '<th class="num" data-help="expenses.year">' + y + '</th>'; }).join('') +
      '<th class="num" data-help="expenses.total">Total</th></tr>';
    var body = lines.map(function (l) {
      return '<tr><td data-help="' + Zb.esc(Zb.lineHelp('pl', l)) + '">' + Zb.esc(l) + '</td>' + years.map(function (y) {
        var v = get[l + '|' + y];
        return v ? '<td class="num"><a href="ledger.html?view=lines&year=' + y + '&plLine=' + encodeURIComponent(l) + '">' + Zb.money(v, { whole: true }) + '</a></td>' : '<td class="num muted">–</td>';
      }).join('') + Zb.numCell(lineTot[l], { whole: true }) + '</tr>';
    }).join('');
    var totals = '<tr class="total"><td>Total</td>' + years.map(function (y) {
      return Zb.numCell(Zb.sum(lines, function (l) { return get[l + '|' + y] || 0; }), { whole: true });
    }).join('') + Zb.numCell(Zb.sum(lines, function (l) { return lineTot[l]; }), { whole: true }) + '</tr>';
    main.innerHTML = '<h1>Expenses</h1>' +
      '<p class="muted">Running costs as reported (filed accounts), excluding remuneration, pension and corporation tax. Tap a figure to see the entries behind it: ' +
      'expense claims (home office, phone, mileage, subsistence), bank payments and year-end adjustments.</p>' +
      '<div class="card" data-help="expenses.table"><div class="table-wrap"><table class="data"><thead>' + head + '</thead><tbody>' + body + totals + '</tbody></table></div></div>' +
      '<p class="small" data-help="expenses.links"><a href="ledger.html?view=lines&kind=expense_claim&year=">All expense claims</a> · <a href="documents.html?type=expenses">Expense documents and receipts</a></p>';
  }, function (e) { window.ZbShell.fail(main, e); });
};
