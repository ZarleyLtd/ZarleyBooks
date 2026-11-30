window.ZbPages = window.ZbPages || {};
window.ZbPages.home = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('home', { yearPicker: true, onYear: function () { draw(); } });
  var data = null;

  function draw() {
    if (!data) return;
    var y = window.ZbShell.year();
    var row = data.years.filter(function (r) { return r.year === y; })[0] || data.years[data.years.length - 1];
    var shown = data.years.filter(function (r) { return r.year <= 2025; });
    var tiles = [
      ['Sales', row.sales, 'home.sales'], ["Directors' remuneration", row.remuneration, 'home.remuneration'],
      ['Pension paid', row.pension_paid, 'home.pensionPaid'],
      ['Profit after tax', row.profit, 'home.profit'], ['Cash at 31 Dec', row.cash, 'home.cash'],
    ].map(function (t) {
      return '<div class="tile" data-help="' + t[2] + '"><div class="label">' + t[0] + '</div><div class="value' + (t[1] < 0 ? ' neg' : '') + '">' +
        Zb.money(t[1], { whole: true }) + '</div></div>';
    }).join('');

    var eng = data.engagements.map(function (e) {
      return '<tr><td>' + Zb.esc(e.party_name) + (e.end_client ? ' <span class="muted">→ ' + Zb.esc(e.end_client) + '</span>' : '') +
        '<div class="muted small">' + Zb.esc(e.description || '') + '</div></td><td>' + Zb.date(e.start_date) + ' – ' + Zb.date(e.end_date) +
        '</td><td class="num">' + (e.rate ? Zb.money(e.rate, { whole: true }) + '/' + Zb.esc(e.rate_unit) : '') + '</td></tr>';
    }).join('');

    var table = shown.slice().reverse().map(function (r) {
      return '<tr class="click" data-y="' + r.year + '"><td>' + r.year + '</td>' + Zb.numCell(r.sales, { whole: true, dash: true }) +
        Zb.numCell(r.remuneration, { whole: true }) + Zb.numCell(r.pension_paid, { whole: true, dash: true }) +
        Zb.numCell(r.expenses, { whole: true }) + Zb.numCell(r.profit, { whole: true }) +
        Zb.numCell(r.cash, { whole: true }) + Zb.numCell(r.net_assets, { whole: true }) + '</tr>';
    }).join('');

    main.innerHTML =
      '<h1>' + row.year + ' at a glance</h1><div class="tiles">' + tiles + '</div>' +
      '<div class="card"><h2 style="margin-top:0">Sales, remuneration and pension, by year</h2><div id="chart" data-help="home.chart"></div>' +
      '<p class="muted small">Sales and remuneration are from the P&amp;L as filed; pension is cash paid to the pension provider. Tap a year to open its P&amp;L.</p></div>' +
      '<div class="card" data-help="home.yearTable"><h2 style="margin-top:0">Year by year</h2><div class="table-wrap"><table class="data"><thead><tr><th>Year</th>' +
      '<th class="num" data-help="home.sales">Sales</th><th class="num" data-help="home.remuneration">Remuneration</th>' +
      '<th class="num" data-help="home.pensionPaid">Pension paid</th><th class="num" data-help="home.expenses">All expenses</th>' +
      '<th class="num" data-help="home.profit">Profit after tax</th><th class="num" data-help="home.cash">Cash</th>' +
      '<th class="num" data-help="home.netAssets">Net assets</th></tr></thead><tbody>' +
      table + '</tbody></table></div></div>' +
      '<div class="card" data-help="home.engagements"><h2 style="margin-top:0">Engagements</h2><div class="table-wrap"><table class="data"><tbody>' + eng + '</tbody></table></div></div>' +
      '<p class="muted small" data-help="home.counts">' + data.totals.invoices + ' invoices · ' + data.totals.bank_txns + ' bank transactions · ' +
      data.totals.journals + ' journal entries · ' + data.totals.documents + ' documents catalogued</p>';

    window.ZbChart.bars(main.querySelector('#chart'), {
      title: 'Sales, remuneration and pension by year',
      categories: shown.map(function (r) { return String(r.year); }),
      shortLabel: function (c) { return "'" + c.slice(2); },
      series: [
        { name: 'Sales', color: '--series-1', values: shown.map(function (r) { return r.sales; }) },
        { name: "Directors' remuneration", color: '--series-2', values: shown.map(function (r) { return r.remuneration; }) },
        { name: 'Pension paid', color: '--series-3', values: shown.map(function (r) { return r.pension_paid; }) },
      ],
      onClick: function (c) { window.location.href = 'reports.html?type=pl&year=' + c; },
    });
    main.querySelectorAll('tr[data-y]').forEach(function (tr) {
      tr.addEventListener('click', function () { window.location.href = 'reports.html?type=pl&year=' + tr.getAttribute('data-y'); });
    });
  }

  window.ZbApi.call('dashboard').then(function (d) { data = d; draw(); }, function (e) { window.ZbShell.fail(main, e); });
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 200); });
};
