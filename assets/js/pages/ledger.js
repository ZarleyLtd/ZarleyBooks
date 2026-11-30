window.ZbPages = window.ZbPages || {};
window.ZbPages.ledger = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('ledger');
  var view = Zb.qs('view') || 'bank';
  var state = {
    year: Zb.qs('year') || (Zb.qs('plLine') || Zb.qs('bsLine') || Zb.qs('account') ? '' : String(window.ZbShell.year())),
    account: Zb.qs('account') || '', plLine: Zb.qs('plLine') || '', bsLine: Zb.qs('bsLine') || '',
    category: Zb.qs('category') || '', search: Zb.qs('q') || '', kind: Zb.qs('kind') || '',
  };
  var meta;

  function filters() {
    var accts = meta.accounts.map(function (a) {
      return '<option value="' + a.code + '"' + (a.code === state.account ? ' selected' : '') + '>' + Zb.esc(a.code + ' ' + a.name) + '</option>';
    }).join('');
    var cats = meta.categories.filter(function (c) { return c.category; }).map(function (c) {
      return '<option' + (c.category === state.category ? ' selected' : '') + '>' + Zb.esc(c.category) + '</option>';
    }).join('');
    var kinds = ['bank', 'invoice', 'receipt', 'expense_claim', 'annual_summary', 'accrual', 'tax', 'year_end_adj', 'manual', 'closure'].map(function (k) {
      return '<option value="' + k + '"' + (k === state.kind ? ' selected' : '') + '>' + k.replace(/_/g, ' ') + '</option>';
    }).join('');
    return '<div class="filters">' +
      '<div class="seg" data-help="ledger.view"><button type="button" data-view="bank" class="' + (view === 'bank' ? 'on' : '') + '">Bank</button>' +
      '<button type="button" data-view="lines" class="' + (view === 'lines' ? 'on' : '') + '">All entries</button></div>' +
      '<select data-f="year" data-help="filter.year">' + window.ZbShell.yearOptions(meta.years, state.year, true) + '</select>' +
      (view === 'bank'
        ? '<select data-f="category" data-help="ledger.category"><option value="">All categories</option>' + cats + '</select>'
        : '<select data-f="account" data-help="ledger.account"><option value="">All accounts</option>' + accts + '</select>' +
          '<select data-f="kind" data-help="ledger.kind"><option value="">All types</option>' + kinds + '</select>') +
      '<input type="search" data-f="search" data-help="ledger.search" placeholder="Search details" value="' + Zb.esc(state.search) + '">' +
      '<button type="button" class="btn primary" data-act="add" data-help="ledger.add">+ Add entry</button>' +
      '</div>' +
      (state.plLine || state.bsLine ? '<p class="small" data-help="ledger.lineFilter">Showing <b>' + Zb.esc(state.plLine || state.bsLine) + '</b> <a href="#" data-act="clearline">clear</a></p>' : '');
  }

  function bankTable(rows) {
    var total = Zb.sum(rows, function (r) { return r.amount; });
    var body = rows.map(function (r) {
      return '<tr class="click" data-help="ledger.bankRow" data-j="' + r.journal_id + '"><td>' + Zb.date(r.date) + '</td><td class="wrap">' + Zb.esc(r.details) +
        (r.note || r.journal_notes ? '<div class="muted small">' + Zb.esc(r.journal_notes || r.note) + '</div>' : '') +
        (r.source === 'manual' ? ' <span class="pill">manual</span>' : '') + '</td><td>' + Zb.esc(r.category || '') + '</td>' +
        Zb.numCell(r.amount > 0 ? r.amount : null) + Zb.numCell(r.amount < 0 ? -r.amount : null) + Zb.numCell(r.balance) + '</tr>';
    }).join('');
    return '<p class="muted small" data-help="ledger.bankSummary">' + rows.length + ' transactions · net ' + Zb.money(total) +
      (Number(state.year) && Number(state.year) < 2012 ? ' · Before 2012 only invoice receipts, pension payments and annual totals are recorded.' : '') + '</p>' +
      '<div class="card"><div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th>Details</th><th data-help="ledger.category">Category</th><th class="num" data-help="ledger.bankAmount">In</th><th class="num" data-help="ledger.bankAmount">Out</th><th class="num" data-help="ledger.bankBalance">Balance</th></tr></thead><tbody>' +
      body + '</tbody></table></div></div>';
  }

  function linesTable(rows) {
    var d = Zb.sum(rows, function (r) { return r.debit; }), c = Zb.sum(rows, function (r) { return r.credit; });
    var body = rows.map(function (r) {
      return '<tr class="click" data-help="ledger.lineRow" data-j="' + r.journal_id + '"><td>' + Zb.date(r.date) + '</td><td class="wrap">' + Zb.esc(r.description) +
        (r.memo && r.memo !== r.description ? '<div class="muted small">' + Zb.esc(r.memo) + '</div>' : '') + '</td><td>' + Zb.esc(r.account_code + ' ' + r.account_name) +
        '</td><td class="small">' + Zb.esc(r.kind.replace(/_/g, ' ')) + '</td>' + Zb.numCell(r.debit, { dash: true }) + Zb.numCell(r.credit, { dash: true }) + '</tr>';
    }).join('');
    return '<p class="muted small" data-help="ledger.linesSummary">' + rows.length + ' lines' + (rows.length >= 2000 ? ' (first 2,000; narrow the filter)' : '') + ' · debits ' + Zb.money(d) + ' · credits ' + Zb.money(c) + '</p>' +
      '<div class="card"><div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th>Description</th><th data-help="ledger.account">Account</th><th data-help="ledger.kind">Type</th><th class="num" data-help="ledger.drcr">Debit</th><th class="num" data-help="ledger.drcr">Credit</th></tr></thead><tbody>' +
      body + '</tbody></table></div></div>';
  }

  function load() {
    Zb.setQs({ view: view, year: state.year || '', account: state.account, plLine: state.plLine, bsLine: state.bsLine, category: state.category, q: state.search, kind: state.kind });
    var req = view === 'bank'
      ? window.ZbApi.call('bankTxns', { year: state.year, category: state.category, search: state.search })
      : window.ZbApi.call('lines', { year: state.year, account: state.account, plLine: state.plLine, bsLine: state.bsLine, kind: state.kind, search: state.search, limit: 2000 });
    req.then(function (rows) {
      main.innerHTML = '<h1>Ledger</h1>' + filters() + (view === 'bank' ? bankTable(rows) : linesTable(rows));
      wire();
    }, function (e) { window.ZbShell.fail(main, e); });
  }

  function wire() {
    main.querySelectorAll('[data-view]').forEach(function (b) {
      b.addEventListener('click', function () { view = b.getAttribute('data-view'); load(); });
    });
    main.querySelectorAll('select[data-f]').forEach(function (s) {
      s.addEventListener('change', function () { state[s.getAttribute('data-f')] = s.value; load(); });
    });
    var t, inp = main.querySelector('input[data-f=search]');
    inp.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { state.search = inp.value; load(); }, 400);
    });
    var cl = main.querySelector('[data-act=clearline]');
    if (cl) cl.addEventListener('click', function (e) { e.preventDefault(); state.plLine = state.bsLine = ''; load(); });
    main.querySelector('[data-act=add]').addEventListener('click', addEntry);
    main.querySelectorAll('tr[data-j]').forEach(function (tr) {
      tr.addEventListener('click', function () { window.ZbJournal.show(Number(tr.getAttribute('data-j')), load); });
    });
  }

  function acctOptions(filter, selected) {
    return meta.accounts.filter(filter).map(function (a) {
      return '<option value="' + a.code + '"' + (a.code === selected ? ' selected' : '') + '>' + Zb.esc(a.code + ' ' + a.name) + '</option>';
    }).join('');
  }

  function addEntry() {
    var today = new Date().toISOString().slice(0, 10);
    var html =
      '<div class="seg" data-help="entry.mode" style="margin-bottom:.75rem"><button type="button" class="on" data-mode="bank">Bank transaction</button><button type="button" data-mode="journal">Journal</button></div>' +
      '<form class="form-grid" data-mode="bank">' +
      '<div class="row2"><label data-help="entry.date">Date<input type="date" name="date" value="' + today + '" required></label>' +
      '<label data-help="entry.amount">Amount (+ in, − out)<input type="number" step="0.01" name="amount" required></label></div>' +
      '<label data-help="entry.details">Details<input type="text" name="details" required></label>' +
      '<div class="row2"><label data-help="entry.bankAccount">Bank account<select name="account">' + acctOptions(function (a) { return /^12/.test(a.code); }, '1200') + '</select></label>' +
      '<label data-help="entry.contra">Other side (account)<select name="contraAccount">' + acctOptions(function (a) { return !/^12/.test(a.code) && a.code !== 'CLR'; }, '5440') + '</select></label></div>' +
      '<div class="row2"><label data-help="entry.category">Category (optional)<input type="text" name="category" list="zb-cats"></label>' +
      '<label data-help="entry.party">Party (optional)<select name="party"><option value=""></option>' + meta.parties.map(function (p) { return '<option value="' + p.id + '">' + Zb.esc(p.name) + '</option>'; }).join('') + '</select></label></div>' +
      '<label>Note<textarea name="note" rows="2"></textarea></label>' +
      '<datalist id="zb-cats">' + meta.categories.map(function (c) { return '<option value="' + Zb.esc(c.category) + '">'; }).join('') + '</datalist>' +
      '<div><button class="btn primary" type="submit">Save</button></div></form>' +
      '<form class="form-grid hidden" data-mode="journal">' +
      '<div class="row2"><label data-help="entry.date">Date<input type="date" name="date" value="' + today + '" required></label>' +
      '<label data-help="entry.journalType">Type<select name="kind"><option value="manual">Manual journal</option><option value="closure">Closure entry</option></select></label></div>' +
      '<label>Description<input type="text" name="description" required></label>' +
      '<div data-lines data-help="entry.lines"></div><div><button type="button" class="btn small" data-act="addline" data-help="entry.lines">+ Line</button></div>' +
      '<label>Notes<textarea name="notes" rows="2"></textarea></label>' +
      '<div><button class="btn primary" type="submit">Save journal</button></div></form>';
    var sh = window.ZbSheet.open('Add entry', html);
    var lineBox = sh.body.querySelector('[data-lines]');
    function addLine() {
      lineBox.appendChild(Zb.el('<div class="row2" style="grid-template-columns:2fr 1fr 1fr"><select name="lacct">' +
        acctOptions(function (a) { return a.code !== 'CLR'; }, '') + '</select><input type="number" step="0.01" name="ldr" placeholder="Debit">' +
        '<input type="number" step="0.01" name="lcr" placeholder="Credit"></div>'));
    }
    addLine(); addLine();
    sh.body.querySelector('[data-act=addline]').addEventListener('click', addLine);
    sh.body.querySelectorAll('[data-mode]').forEach(function (b) {
      if (b.tagName !== 'BUTTON') return;
      b.addEventListener('click', function () {
        sh.body.querySelectorAll('button[data-mode]').forEach(function (x) { x.classList.toggle('on', x === b); });
        sh.body.querySelectorAll('form[data-mode]').forEach(function (f) { f.classList.toggle('hidden', f.getAttribute('data-mode') !== b.getAttribute('data-mode')); });
      });
    });
    function done(btn) {
      return function () { window.ZbShell.clearMeta(); sh.close(); load(); };
    }
    sh.body.querySelector('form[data-mode=bank]').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target), btn = e.target.querySelector('[type=submit]');
      window.ZbApi.call('saveBankTxn', Object.fromEntries(f.entries()), { message: 'Saving…' })
        .then(done(btn), function (err) { window.BriefMessage(err.message, btn, { multiline: true, durationMs: 3000 }); });
    });
    sh.body.querySelector('form[data-mode=journal]').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = e.target, btn = form.querySelector('[type=submit]');
      var accts = form.querySelectorAll('[name=lacct]'), drs = form.querySelectorAll('[name=ldr]'), crs = form.querySelectorAll('[name=lcr]');
      var lines = [];
      for (var i = 0; i < accts.length; i++) {
        var d = Number(drs[i].value) || 0, c = Number(crs[i].value) || 0;
        if (d || c) lines.push({ account: accts[i].value, debit: d, credit: c });
      }
      window.ZbApi.call('saveJournal', {
        date: form.date.value, kind: form.kind.value, description: form.description.value, notes: form.notes.value, lines: lines,
      }, { message: 'Saving…' }).then(done(btn), function (err) { window.BriefMessage(err.message, btn, { multiline: true, durationMs: 3000 }); });
    });
  }

  window.ZbShell.meta().then(function (m) { meta = m; load(); }, function (e) { window.ZbShell.fail(main, e); });
};
