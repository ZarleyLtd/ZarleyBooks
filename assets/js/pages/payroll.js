window.ZbPages = window.ZbPages || {};
window.ZbPages.payroll = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('payroll');

  Promise.all([
    window.ZbApi.call('payroll'),
    window.ZbApi.call('lines', { plLine: "Directors' Remuneration", limit: 2000 }),
  ]).then(function (r) {
    var pay = r[0], lines = r[1];
    // Remuneration by year, split by account (net salary, PAYE paid, bonus, year-end adjustment).
    var years = {};
    lines.forEach(function (l) {
      var y = years[l.fiscal_year] = years[l.fiscal_year] || { net: 0, revenue: 0, bonus: 0, adj: 0 };
      var v = Number(l.debit) - Number(l.credit);
      if (l.kind === 'year_end_adj') y.adj += v;
      else if (l.account_code === '5010') y.revenue += v;
      else if (l.account_code === '5020') y.bonus += v;
      else y.net += v;
    });
    var byYear = {};
    pay.byYear.forEach(function (p) { byYear[p.fiscal_year] = p; });
    var ys = Object.keys(years).sort();
    var grand = { net: 0, revenue: 0, bonus: 0, adj: 0 };
    var rows = ys.map(function (y) {
      var a = years[y], tot = a.net + a.revenue + a.bonus + a.adj, p = byYear[y];
      Object.keys(grand).forEach(function (k) { grand[k] += a[k]; });
      return '<tr class="click" data-y="' + y + '"><td>' + y + '</td>' + Zb.numCell(a.net, { dash: true }) + Zb.numCell(a.revenue, { dash: true }) +
        Zb.numCell(a.bonus, { dash: true }) + Zb.numCell(a.adj, { dash: true }) + '<td class="num"><b>' + Zb.money(tot) + '</b></td>' +
        Zb.numCell(p ? p.gross : null) + Zb.numCell(p ? p.paye : null) + Zb.numCell(p ? p.usc : null) + Zb.numCell(p ? Number(p.prsi_ee) + Number(p.prsi_er) : null) + '</tr>';
    }).join('');
    var gtot = grand.net + grand.revenue + grand.bonus + grand.adj;
    var periods = pay.periods.map(function (p) {
      return '<tr><td>' + Zb.esc(p.period_label) + '</td>' + Zb.numCell(p.gross) + Zb.numCell(p.paye, { dash: true }) + Zb.numCell(p.usc, { dash: true }) +
        Zb.numCell(p.prsi_ee, { dash: true }) + Zb.numCell(p.prsi_er, { dash: true }) + Zb.numCell(p.net) + '<td class="small">' + Zb.esc(p.source) +
        (p.notes ? '<div class="muted">' + Zb.esc(p.notes) + '</div>' : '') + '</td></tr>';
    }).join('');

    main.innerHTML = '<h1>Salary &amp; payroll</h1>' +
      '<div class="tiles"><div class="tile"><div class="label">Total remuneration ' + ys[0] + '–' + ys[ys.length - 1] + '</div><div class="value">' + Zb.money(gtot, { whole: true }) + '</div></div>' +

      '<div class="tile"><div class="label">PAYE/PRSI/USC paid</div><div class="value">' + Zb.money(grand.revenue, { whole: true }) + '</div></div></div>' +
      '<div class="card"><h2 style="margin-top:0">Directors\' remuneration by year</h2>' +
      '<p class="muted small">As in your P&amp;L working: net salary + PAYE paid to Revenue + bonus, with a year-end adjustment to the filed figure. ' +
      'Before 2012 net salary is an annual total. Gross/PAYE/USC/PRSI come from payroll records where they survive.</p>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Year</th><th class="num">Net salary</th><th class="num">Paid to Revenue</th><th class="num">Bonus</th><th class="num">Year-end adj.</th><th class="num">Remuneration</th><th class="num">Gross (payroll)</th><th class="num">PAYE</th><th class="num">USC</th><th class="num">PRSI</th></tr></thead><tbody>' +
      rows + '<tr class="total"><td>Total</td>' + Zb.numCell(grand.net) + Zb.numCell(grand.revenue) + Zb.numCell(grand.bonus) + Zb.numCell(grand.adj) + Zb.numCell(gtot) + '<td colspan="4"></td></tr></tbody></table></div></div>' +
      '<div class="card"><h2 style="margin-top:0">Payroll records</h2><div class="table-wrap"><table class="data"><thead><tr><th>Period</th><th class="num">Gross</th><th class="num">PAYE</th><th class="num">USC</th><th class="num">PRSI (ee)</th><th class="num">PRSI (er)</th><th class="num">Net</th><th>Source</th></tr></thead><tbody>' +
      periods + '</tbody></table></div></div>';
    main.querySelectorAll('tr[data-y]').forEach(function (tr) {
      tr.addEventListener('click', function () {
        window.location.href = 'ledger.html?view=lines&plLine=' + encodeURIComponent("Directors' Remuneration") + '&year=' + tr.getAttribute('data-y');
      });
    });
  }, function (e) { window.ZbShell.fail(main, e); });
};
