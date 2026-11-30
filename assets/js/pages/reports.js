window.ZbPages = window.ZbPages || {};
window.ZbPages.reports = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('reports', { yearPicker: true, onYear: function () { load(); } });
  var type = Zb.qs('type') || 'pl';
  var compare = Zb.qs('compare') === '1';
  var LABELS = { pl: 'Profit & loss', bs: 'Balance sheet', tb: 'Trial balance' };

  function controls() {
    return '<div class="filters"><div class="seg" data-help="reports.type">' + ['pl', 'bs', 'tb'].map(function (t) {
      return '<button type="button" data-type="' + t + '" class="' + (t === type ? 'on' : '') + '">' + LABELS[t] + '</button>';
    }).join('') + '</div>' +
      (type !== 'tb' ? '<label class="small" data-help="reports.compare"><input type="checkbox" data-act="compare"' + (compare ? ' checked' : '') + '> All years side by side</label>' : '') +
      '</div>';
  }

  function plSign(r) { return r.section === 'income' ? 1 : -1; }

  function render(rows, years) {
    var byLine = {}, order = [];
    rows.forEach(function (r) {
      var k = r.line || r.account_code;
      if (!byLine[k]) { byLine[k] = { line: k, sort: r.sort, section: r.section || r.type, name: r.name, vals: {} }; order.push(k); }
      byLine[k].vals[r.fiscal_year] = r;
    });
    order.sort(function (a, b) { return byLine[a].sort - byLine[b].sort || (a < b ? -1 : 1); });
    var head = '<tr><th>' + (type === 'tb' ? 'Account' : 'Line') + '</th>' + years.map(function (y) {
      return type === 'tb' ? '<th class="num" data-help="reports.tbMovement">Debit</th><th class="num" data-help="reports.tbMovement">Credit</th><th class="num" data-help="reports.tbBalance">Balance 31 Dec</th>' : '<th class="num">' + y + '</th>';
    }).join('') + '</tr>';
    var body = '';

    if (type === 'tb') {
      var y0 = years[0];
      order.forEach(function (k) {
        var r = byLine[k].vals[y0];
        if (!r) return;
        body += '<tr class="click" data-help="reports.tbRow" data-acct="' + Zb.esc(r.account_code) + '"><td>' + Zb.esc(r.account_code + ' ' + r.name) + '</td>' +
          Zb.numCell(r.debit, { dash: true }) + Zb.numCell(r.credit, { dash: true }) +
          (['asset', 'liability', 'equity', 'clearing'].indexOf(r.type) >= 0 ? Zb.numCell(r.closing, { dash: true }) : '<td></td>') + '</tr>';
      });
      var td = Zb.sum(rows, function (r) { return r.debit; }), tc = Zb.sum(rows, function (r) { return r.credit; });
      body += '<tr class="total" data-help="reports.tbTotal"><td>Total</td>' + Zb.numCell(td) + Zb.numCell(tc) + '<td></td></tr>';
    } else if (type === 'pl') {
      var sections = [['income', 'Income'], ['expense', 'Expenses']];
      var totals = {};
      sections.forEach(function (s) {
        body += '<tr class="section"><td colspan="' + (years.length + 1) + '">' + s[1] + '</td></tr>';
        order.filter(function (k) { return byLine[k].section === s[0] && byLine[k].line !== 'Corporation tax'; }).forEach(function (k) {
          body += '<tr class="click" data-help="' + Zb.esc(Zb.lineHelp('pl', k)) + '" data-pl="' + Zb.esc(k) + '"><td>' + Zb.esc(k) + '</td>' + years.map(function (y) {
            var r = byLine[k].vals[y];
            return Zb.numCell(r ? r.amount : 0, { whole: compare, dash: true });
          }).join('') + '</tr>';
        });
      });
      var pbt = years.map(function (y) {
        return Zb.sum(rows.filter(function (r) { return r.fiscal_year === y && r.line !== 'Corporation tax'; }), function (r) { return plSign(r) * r.amount; });
      });
      body += '<tr class="total" data-help="reports.pbt"><td>Profit before tax</td>' + pbt.map(function (v) { return Zb.numCell(v, { whole: compare }); }).join('') + '</tr>';
      var ct = years.map(function (y) {
        return Zb.sum(rows.filter(function (r) { return r.fiscal_year === y && r.line === 'Corporation tax'; }), function (r) { return r.amount; });
      });
      body += '<tr class="click" data-help="' + Zb.lineHelp('pl', 'Corporation tax') + '" data-pl="Corporation tax"><td>Corporation tax</td>' + ct.map(function (v) { return Zb.numCell(v, { whole: compare, dash: true }); }).join('') + '</tr>';
      body += '<tr class="total" data-help="reports.pat"><td>Profit after tax</td>' + pbt.map(function (v, i) { return Zb.numCell(v - ct[i], { whole: compare }); }).join('') + '</tr>';
      totals = null;
    } else {
      var secs = [['asset', 'Assets'], ['liability', 'Liabilities'], ['equity', 'Capital and reserves']];
      var secTot = {};
      secs.forEach(function (s) {
        body += '<tr class="section"><td colspan="' + (years.length + 1) + '">' + s[1] + '</td></tr>';
        order.filter(function (k) { return byLine[k].section === s[0]; }).forEach(function (k) {
          body += '<tr class="click" data-help="' + Zb.esc(Zb.lineHelp('bs', k)) + '" data-bs="' + Zb.esc(k) + '"><td>' + Zb.esc(k) + '</td>' + years.map(function (y) {
            var r = byLine[k].vals[y];
            return Zb.numCell(r ? r.amount : 0, { whole: compare, dash: true });
          }).join('') + '</tr>';
        });
        secTot[s[0]] = years.map(function (y) {
          return Zb.sum(rows.filter(function (r) { return r.fiscal_year === y && r.section === s[0]; }), function (r) { return r.amount; });
        });
        body += '<tr class="total" data-help="reports.bsTotal"><td>Total ' + s[1].toLowerCase() + '</td>' + secTot[s[0]].map(function (v) { return Zb.numCell(v, { whole: compare }); }).join('') + '</tr>';
      });
      body += '<tr class="total" data-help="reports.netAssets"><td>Net assets</td>' + years.map(function (y, i) {
        return Zb.numCell(secTot.asset[i] - secTot.liability[i], { whole: compare });
      }).join('') + '</tr>';
    }
    return '<div class="card"><div class="table-wrap"><table class="data">' +
      '<thead>' + head + '</thead><tbody>' + body + '</tbody></table></div></div>';
  }

  function load() {
    var y = window.ZbShell.year();
    window.ZbShell.meta().then(function (m) {
      var years = compare && type !== 'tb'
        ? m.years.filter(function (r) { return r.year <= 2026; }).map(function (r) { return r.year; })
        : [y];
      return window.ZbApi.call('report', { type: type, years: years }).then(function (rows) {
        var fy = m.years.filter(function (r) { return r.year === y; })[0] || {};
        main.innerHTML = '<h1>' + LABELS[type] + (compare && type !== 'tb' ? ', all years' : ' ' + y) + '</h1>' + controls() +
          (!compare && fy.preparer ? '<p class="muted small" data-help="reports.basis">Year ended 31 Dec ' + y + '. Accounts ' + Zb.esc(fy.preparer.toLowerCase()) +
            (fy.pl_detail === false && type === 'pl' ? '. Only a summary P&amp;L was filed this year; unanalysed costs are shown as "Other administration expenses".' : '') +
            (y === 2026 ? '. No accounts filed: figures come from the bank ledger.' : '') + '</p>' : '') +
          render(rows, years) +
          '<p class="muted small" data-help="reports.reconcileNote">Figures agree with the filed accounts through year-end adjustments; see <a href="reconcile.html?year=' + y + '">Reconciliation</a>. Tap a line to see its entries.</p>';
        wire();
      });
    }).catch(function (e) { window.ZbShell.fail(main, e); });
  }

  function wire() {
    main.querySelectorAll('[data-type]').forEach(function (b) {
      b.addEventListener('click', function () { type = b.getAttribute('data-type'); Zb.setQs({ type: type }); load(); });
    });
    var cb = main.querySelector('[data-act=compare]');
    if (cb) cb.addEventListener('change', function () { compare = cb.checked; Zb.setQs({ compare: compare ? '1' : '' }); load(); });
    var y = window.ZbShell.year();
    main.querySelectorAll('tr[data-pl],tr[data-bs],tr[data-acct]').forEach(function (tr) {
      tr.addEventListener('click', function () {
        var p = new URLSearchParams({ view: 'lines', year: compare ? '' : y });
        if (tr.dataset.pl) p.set('plLine', tr.dataset.pl);
        if (tr.dataset.bs) p.set('bsLine', tr.dataset.bs);
        if (tr.dataset.acct) p.set('account', tr.dataset.acct);
        if (compare) p.delete('year');
        window.location.href = 'ledger.html?' + p.toString();
      });
    });
  }

  load();
};
