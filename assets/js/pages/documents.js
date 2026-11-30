window.ZbPages = window.ZbPages || {};
window.ZbPages.documents = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('documents');
  var state = { year: Zb.qs('year') || '', type: Zb.qs('type') || '', search: Zb.qs('q') || '' };
  var TYPES = ['accounts', 'b1_return', 'ct1', 'vat', 'p30', 'p35', 'p45', 'p60', 'payroll', 'invoice', 'remittance', 'bank_statement',
    'expenses', 'closure', 'contract', 'timesheet', 'insurance', 'company', 'personal_tax', 'other'];
  var meta;

  function load() {
    Zb.setQs({ year: state.year, type: state.type, q: state.search });
    window.ZbApi.call('documents', state).then(function (docs) {
      var root = localStorage.getItem(window.ZB_CONFIG.DOCS_ROOT_KEY) || '';
      var rows = docs.map(function (d) {
        return '<tr><td>' + (d.fiscal_year || '') + '</td><td data-help="docs.type"><span class="pill">' + Zb.esc(d.doc_type) + '</span>' + (d.is_scan ? ' <span class="pill" title="Scanned image, no text">scan</span>' : '') +
          '</td><td class="wrap" data-help="docs.path"><span class="path">' + Zb.esc(d.path) + '</span>' + (d.description ? '<div class="muted small">' + Zb.esc(d.description) + '</div>' : '') +
          '</td><td class="num small">' + Math.max(1, Math.round((d.size_bytes || 0) / 1024)) + ' KB</td><td><button type="button" class="btn small" data-help="docs.copy" data-copy="' + Zb.esc(d.path) + '">Copy path</button></td></tr>';
      }).join('');
      main.innerHTML = '<h1>Documents</h1>' +
        '<p class="muted">A catalogue of the files in the ZarAdmin folder. The files themselves stay in Dropbox; copy a path and open it on a PC with Dropbox synced.</p>' +
        '<div class="filters"><select data-f="year" data-help="docs.year">' + window.ZbShell.yearOptions(meta.years, state.year, true) + '</select>' +
        '<select data-f="type" data-help="docs.type"><option value="">All types</option>' + TYPES.map(function (t) {
          return '<option value="' + t + '"' + (t === state.type ? ' selected' : '') + '>' + t.replace(/_/g, ' ') + '</option>';
        }).join('') + '</select>' +
        '<input type="search" data-f="search" data-help="docs.search" placeholder="Search file names" value="' + Zb.esc(state.search) + '"></div>' +
        '<p class="muted small" data-help="docs.count">' + docs.length + ' files' + (docs.length >= 1000 ? ' (first 1,000)' : '') + '</p>' +
        '<div class="card"><div class="table-wrap"><table class="data"><thead><tr><th data-help="docs.year">Year</th><th data-help="docs.type">Type</th><th data-help="docs.path">Path</th><th class="num" data-help="docs.size">Size</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
        '<div class="card" data-help="docs.root"><h2 style="margin-top:0">Where the files are on this device</h2>' +
        '<p class="muted small">Optional. If set, "Copy path" copies the full path (saved only in this browser).</p>' +
        '<div class="filters"><input type="text" data-act="root" placeholder="e.g. C:\\Users\\you\\Dropbox\\ZarAdmin" value="' + Zb.esc(root) + '" style="flex:1">' +
        '<button type="button" class="btn" data-act="saveroot">Save</button></div></div>';
      main.querySelectorAll('select[data-f]').forEach(function (s) {
        s.addEventListener('change', function () { state[s.getAttribute('data-f')] = s.value; load(); });
      });
      var t, inp = main.querySelector('input[data-f=search]');
      inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { state.search = inp.value; load(); }, 400); });
      window.ZbJournal.wireCopy(main);
      main.querySelector('[data-act=saveroot]').addEventListener('click', function (e) {
        localStorage.setItem(window.ZB_CONFIG.DOCS_ROOT_KEY, main.querySelector('[data-act=root]').value.trim());
        window.BriefMessage('Saved', e.currentTarget);
      });
    }, function (e) { window.ZbShell.fail(main, e); });
  }

  window.ZbShell.meta().then(function (m) { meta = m; load(); }, function (e) { window.ZbShell.fail(main, e); });
};
