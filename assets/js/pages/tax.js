window.ZbPages = window.ZbPages || {};
window.ZbPages.tax = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('tax');

  Promise.all([window.ZbApi.call('tax'), window.ZbApi.call('report', { type: 'pl', years: range(2006, 2026) })]).then(function (r) {
    var t = r[0], pl = r[1];
    var years = {};
    function Y(y) { return years[y] = years[y] || { vatRaised: 0, vatPaid: 0, paye: 0, ct: 0, ctPaid: 0, other: 0 }; }
    t.control.forEach(function (c) {
      var y = Y(c.fiscal_year);
      if (c.account_code === '2110') { y.vatRaised += c.raised; y.vatPaid += c.settled; }
      if (c.account_code === '2120') { y.ctPaid += c.settled; }
      // 2100 is the PAYE/PRSI/USC liability: payments into it are PAYE (counted below); anything raised on it
      // in the bank ledger (refunds) is shown as other.
      if (c.account_code === '2100') { y.other -= c.raised; }
    });
    t.payments.forEach(function (p) {
      if (p.account_code === '5010' || p.account_code === '2100') Y(p.fiscal_year).paye += p.amount;
    });
    pl.forEach(function (l) { if (l.line === 'Corporation tax') Y(l.fiscal_year).ct += l.amount; });
    var ys = Object.keys(years).sort();
    var tot = { vatRaised: 0, vatPaid: 0, paye: 0, ct: 0, ctPaid: 0, other: 0 };
    var rows = ys.map(function (y) {
      var a = years[y];
      Object.keys(tot).forEach(function (k) { tot[k] += a[k]; });
      return '<tr><td>' + y + '</td>' + Zb.numCell(a.vatRaised, { dash: true }) + Zb.numCell(a.vatPaid, { dash: true }) + Zb.numCell(a.paye, { dash: true }) +
        Zb.numCell(a.other, { dash: true }) + Zb.numCell(a.ct, { dash: true }) + Zb.numCell(a.ctPaid, { dash: true }) + '</tr>';
    }).join('');
    var pays = t.payments.map(function (p) {
      var kind = { '5010': 'PAYE/PRSI/USC', '2110': 'VAT', '2120': 'Corporation tax', '2100': 'PAYE/PRSI/USC' }[p.account_code] || p.account_code;
      return '<tr class="click" data-j="' + p.journal_id + '"><td>' + Zb.date(p.date) + '</td><td>' + kind + '</td><td class="wrap small">' + Zb.esc(p.description) + '</td>' + Zb.numCell(p.amount) + '</tr>';
    }).join('');
    var rets = t.returns.map(function (x) {
      return '<tr><td>' + x.fiscal_year + '</td><td>' + Zb.esc(x.tax_type) + '</td>' + Zb.numCell(x.liability) + Zb.numCell(x.paid) + '<td class="small">' + Zb.esc(x.notes || '') + '</td></tr>';
    }).join('');

    main.innerHTML = '<h1>Tax</h1>' +
      '<p class="muted">VAT charged comes from the invoices; payments come from the bank ledger (2012 onwards). Before 2012 there is no line-by-line bank record, so tax paid in those years appears only through the year-end balances.</p>' +
      '<div class="card" data-help="tax.byYear"><h2 style="margin-top:0">By year</h2><div class="table-wrap"><table class="data"><thead><tr><th>Year</th>' +
      '<th class="num" data-help="tax.vatCharged">VAT charged</th><th class="num" data-help="tax.vatPaid">VAT paid</th><th class="num" data-help="tax.paye">PAYE/PRSI/USC paid</th>' +
      '<th class="num" data-help="tax.other">Other Revenue (net)</th><th class="num" data-help="tax.ctCharge">CT charge</th><th class="num" data-help="tax.ctPaid">CT paid</th></tr></thead><tbody>' +
      rows + '<tr class="total"><td>Total</td>' + Zb.numCell(tot.vatRaised) + Zb.numCell(tot.vatPaid) + Zb.numCell(tot.paye) + Zb.numCell(tot.other) + Zb.numCell(tot.ct) + Zb.numCell(tot.ctPaid) + '</tr></tbody></table></div></div>' +
      '<div class="card" data-help="tax.payments"><h2 style="margin-top:0">Payments to Revenue</h2><p class="muted small">' + t.payments.length + ' payments · ' + Zb.money(Zb.sum(t.payments, function (p) { return p.amount; })) + '</p>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th data-help="tax.kind">Tax</th><th>Details</th><th class="num">Amount</th></tr></thead><tbody>' + pays + '</tbody></table></div></div>' +
      (rets ? '<div class="card" data-help="tax.returns"><h2 style="margin-top:0">Returns</h2><div class="table-wrap"><table class="data"><thead><tr><th>Year</th><th>Return</th><th class="num">Liability</th><th class="num">Paid</th><th>Notes</th></tr></thead><tbody>' + rets + '</tbody></table></div></div>' : '') +
      '<p class="small" data-help="tax.docLinks"><a href="documents.html?type=ct1">CT1 returns</a> · <a href="documents.html?type=vat">VAT documents</a> · <a href="documents.html?type=p35">P35s</a> · <a href="documents.html?type=p30">P30s</a></p>';
    main.querySelectorAll('tr[data-j]').forEach(function (tr) {
      tr.addEventListener('click', function () { window.ZbJournal.show(Number(tr.getAttribute('data-j'))); });
    });
  }, function (e) { window.ZbShell.fail(main, e); });

  function range(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }
};
