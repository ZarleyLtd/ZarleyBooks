window.ZbPages = window.ZbPages || {};
window.ZbPages.invoices = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('invoices');
  var state = { year: Zb.qs('year') || '', party: Zb.qs('party') || '', q: Zb.qs('q') || '' };
  var meta, all = [];

  function render() {
    Zb.setQs({ year: state.year, party: state.party, q: state.q });
    var rows = all.filter(function (i) {
      return (!state.year || String(i.fiscal_year) === String(state.year)) && (!state.party || i.party_id === state.party) &&
        (!state.q || (i.number + ' ' + (i.notes || '')).toLowerCase().indexOf(state.q.toLowerCase()) >= 0);
    });
    var live = rows.filter(function (i) { return i.status !== 'cancelled' && i.status !== 'replaced'; });
    var byYear = Zb.groupBy(all.filter(function (i) { return i.status !== 'cancelled' && i.status !== 'replaced'; }), function (i) { return i.fiscal_year; });
    var summary = Object.keys(byYear).sort().map(function (y) {
      var list = byYear[y];
      var clients = Object.keys(Zb.groupBy(list, function (i) { return i.party_name; })).join(', ');
      var days = Zb.sum(list, function (i) { return i.unit === 'day' ? (i.kind === 'credit' ? 0 : i.quantity) : 0; });
      return '<tr class="click" data-y="' + y + '"><td>' + y + '</td><td class="small" data-help="invoices.clients">' + Zb.esc(clients) + '</td><td class="num">' + list.length + '</td><td class="num">' +
        (days ? days.toFixed(1) : '') + '</td>' + Zb.numCell(Zb.sum(list, function (i) { return i.net; })) + Zb.numCell(Zb.sum(list, function (i) { return i.vat; }), { dash: true }) +
        Zb.numCell(Zb.sum(list, function (i) { return i.total; })) + '</tr>';
    }).join('');
    var body = rows.map(function (i) {
      return '<tr class="click" data-help="invoices.row" data-n="' + Zb.esc(i.number) + '"><td>' + Zb.esc(i.number) + '</td><td>' + Zb.date(i.invoice_date) + '</td><td>' + Zb.esc(i.party_name) +
        '</td><td class="small">' + (i.period_start ? Zb.date(i.period_start) + ' – ' + Zb.date(i.period_end) : '') + '</td><td class="num">' +
        (i.quantity ? i.quantity + (i.unit === 'day' ? ' d' : '') : '') + '</td>' + Zb.numCell(i.net) + Zb.numCell(i.vat, { dash: true }) + Zb.numCell(i.total) +
        '<td><span class="pill ' + i.status + '">' + i.status + '</span></td><td>' + Zb.date(i.paid_date) + '</td></tr>';
    }).join('');
    var opts = meta.parties.filter(function (p) { return p.kind === 'client'; }).map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === state.party ? ' selected' : '') + '>' + Zb.esc(p.name) + '</option>';
    }).join('');
    main.innerHTML = '<h1>Invoices</h1>' +
      '<div class="card" data-help="invoices.byYear"><h2 style="margin-top:0">By accounts year</h2><div class="table-wrap"><table class="data"><thead><tr><th>Year</th>' +
      '<th data-help="invoices.clients">Clients</th><th class="num" data-help="invoices.count">Invoices</th><th class="num" data-help="invoices.days">Days</th>' +
      '<th class="num" data-help="invoices.net">Net</th><th class="num" data-help="invoices.vat">VAT</th><th class="num" data-help="invoices.total">Total</th></tr></thead><tbody>' +
      summary + '</tbody></table></div></div>' +
      '<div class="filters"><select data-f="year" data-help="filter.year">' + window.ZbShell.yearOptions(meta.years, state.year, true) + '</select>' +
      '<select data-f="party" data-help="invoices.client"><option value="">All clients</option>' + opts + '</select>' +
      '<input type="search" data-f="q" data-help="invoices.search" placeholder="Invoice number or note" value="' + Zb.esc(state.q) + '"></div>' +
      '<p class="muted small" data-help="invoices.summary">' + rows.length + ' invoices · net ' + Zb.money(Zb.sum(live, function (i) { return i.net; })) + ' · total ' + Zb.money(Zb.sum(live, function (i) { return i.total; })) + '</p>' +
      '<div class="card"><div class="table-wrap"><table class="data"><thead><tr><th>Number</th><th data-help="invoices.date">Date</th><th>Client</th><th data-help="invoices.period">Period</th><th class="num" data-help="invoices.qty">Qty</th>' +
      '<th class="num" data-help="invoices.net">Net</th><th class="num" data-help="invoices.vat">VAT</th><th class="num" data-help="invoices.total">Total</th>' +
      '<th data-help="invoices.status">Status</th><th data-help="invoices.paid">Paid</th></tr></thead><tbody>' +
      body + '</tbody></table></div></div>';
    main.querySelectorAll('select[data-f]').forEach(function (s) {
      s.addEventListener('change', function () { state[s.getAttribute('data-f')] = s.value; render(); });
    });
    var t, inp = main.querySelector('input[data-f=q]');
    inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { state.q = inp.value; render(); main.querySelector('input[data-f=q]').focus(); }, 300); });
    main.querySelectorAll('tr[data-y]').forEach(function (tr) { tr.addEventListener('click', function () { state.year = tr.getAttribute('data-y'); render(); }); });
    main.querySelectorAll('tr[data-n]').forEach(function (tr) { tr.addEventListener('click', function () { detail(tr.getAttribute('data-n')); }); });
  }

  function detail(number) {
    var i = all.filter(function (x) { return x.number === number; })[0];
    var html = '<dl class="kv">' +
      '<dt>Client</dt><dd>' + Zb.esc(i.party_name) + '</dd>' +
      '<dt data-help="invoices.date">Date</dt><dd data-help="invoices.date">' + Zb.date(i.invoice_date) + ' <span class="muted">(accounts year ' + i.fiscal_year + ')</span></dd>' +
      (i.period_start ? '<dt data-help="invoices.period">Period</dt><dd data-help="invoices.period">' + Zb.date(i.period_start) + ' – ' + Zb.date(i.period_end) + '</dd>' : '') +
      (i.quantity ? '<dt data-help="invoices.qty">Quantity</dt><dd data-help="invoices.qty">' + i.quantity + ' ' + Zb.esc(i.unit || '') + (i.rate ? ' @ ' + Zb.money(i.rate) : '') + '</dd>' : '') +
      '<dt data-help="invoices.net">Net</dt><dd data-help="invoices.net">' + Zb.money(i.net) + '</dd>' +
      '<dt data-help="invoices.vat">VAT</dt><dd data-help="invoices.vat">' + Zb.money(i.vat) + (i.vat_rate ? ' (' + i.vat_rate + '%)' : '') + '</dd>' +
      '<dt data-help="invoices.total">Total</dt><dd data-help="invoices.total"><b>' + Zb.money(i.total) + '</b></dd>' +
      '<dt data-help="invoices.status">Status</dt><dd data-help="invoices.status">' + Zb.esc(i.status) + (i.paid_date ? ', paid ' + Zb.date(i.paid_date) : '') + (i.paid_ref ? ' (' + Zb.esc(i.paid_ref) + ')' : '') + '</dd>' +
      (i.replaces ? '<dt data-help="invoice.credits">Credits</dt><dd data-help="invoice.credits">' + Zb.esc(i.replaces) + '</dd>' : '') +
      (i.doc_path ? '<dt data-help="journal.document">Document</dt><dd data-help="journal.document">' + window.ZbJournal.docLink(i.doc_path) + '</dd>' : '') +
      '</dl>' +
      '<div class="form-grid" style="margin-top:1rem"><label data-help="journal.notes">Notes<textarea rows="3" data-f="notes"></textarea></label>' +
      '<div><button type="button" class="btn primary" data-act="save" data-help="journal.notes">Save notes</button>' +
      (i.journal_id ? ' <button type="button" class="btn" data-act="journal" data-help="invoice.journal">Ledger entry</button>' : '') + '</div></div>';
    var sh = window.ZbSheet.open('Invoice ' + i.number, html);
    sh.body.querySelector('[data-f=notes]').value = i.notes || '';
    window.ZbJournal.wireCopy(sh.body);
    sh.body.querySelector('[data-act=save]').addEventListener('click', function (e) {
      var btn = e.currentTarget, v = sh.body.querySelector('[data-f=notes]').value;
      window.ZbApi.call('setNotes', { table: 'invoices', id: i.number, notes: v }, { message: 'Saving…' }).then(function () {
        i.notes = v; window.BriefMessage('Saved', btn);
      }, function (err) { window.BriefMessage(err.message, btn); });
    });
    var jb = sh.body.querySelector('[data-act=journal]');
    if (jb) jb.addEventListener('click', function () { sh.close(); window.ZbJournal.show(i.journal_id); });
  }

  Promise.all([window.ZbShell.meta(), window.ZbApi.call('invoices', {})]).then(function (r) {
    meta = r[0]; all = r[1]; render();
    if (state.q && /^C?R?Z-JP-/.test(state.q)) {
      var hit = all.filter(function (i) { return i.number === state.q; })[0];
      if (hit) detail(hit.number);
    }
  }, function (e) { window.ZbShell.fail(main, e); });
};
