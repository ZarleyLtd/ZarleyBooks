// App shell: header, side nav (desktop), tab bar + "More" menu (phone), footer credit.
// Also caches reference data (years, accounts, parties) and the selected year.
(function (global) {
  var Zb = global.Zb;
  var PAGES = [
    { id: 'home', href: 'index.html', label: 'Dashboard', ico: '◉', tab: true },
    { id: 'reports', href: 'reports.html', label: 'Reports', ico: '▤', tab: true },
    { id: 'ledger', href: 'ledger.html', label: 'Ledger', ico: '≡', tab: true },
    { id: 'invoices', href: 'invoices.html', label: 'Invoices', ico: '€', tab: true },
    { id: 'payroll', href: 'payroll.html', label: 'Salary & payroll' },
    { id: 'tax', href: 'tax.html', label: 'Tax' },
    { id: 'pension', href: 'pension.html', label: 'Pension' },
    { id: 'expenses', href: 'expenses.html', label: 'Expenses' },
    { id: 'reconcile', href: 'reconcile.html', label: 'Reconciliation' },
    { id: 'documents', href: 'documents.html', label: 'Documents' },
    { id: 'notes', href: 'notes.html', label: 'Notes' },
  ];

  var HELP_BTN = '<button type="button" class="btn small" data-help-toggle aria-pressed="false" ' +
    'aria-label="Help: tap, then tap a control" title="Help">?</button>';

  var metaPromise = null;
  function meta() {
    if (metaPromise) return metaPromise;
    var cached = sessionStorage.getItem('zb.meta');
    if (cached) {
      metaPromise = Promise.resolve(JSON.parse(cached));
    } else {
      metaPromise = global.ZbApi.call('meta', {}, { quiet: true }).then(function (m) {
        sessionStorage.setItem('zb.meta', JSON.stringify(m));
        return m;
      });
    }
    return metaPromise;
  }
  function clearMeta() {
    sessionStorage.removeItem('zb.meta');
    metaPromise = null;
  }

  function year() {
    var fromQs = Number(Zb.qs('year'));
    if (fromQs) return fromQs;
    var saved = Number(localStorage.getItem(global.ZB_CONFIG.YEAR_KEY));
    return saved || 2025;
  }
  function setYear(y) {
    localStorage.setItem(global.ZB_CONFIG.YEAR_KEY, String(y));
    Zb.setQs({ year: y });
  }

  function yearOptions(years, selected, includeAll) {
    var html = includeAll ? '<option value="">All years</option>' : '';
    years.slice().reverse().forEach(function (y) {
      html += '<option value="' + y.year + '"' + (String(y.year) === String(selected) ? ' selected' : '') + '>' + y.year + '</option>';
    });
    return html;
  }

  function render(pageId, opts) {
    opts = opts || {};
    var body = document.body;
    var main = document.querySelector('.app-main');
    var header = document.querySelector('.app-header');
    var side = document.querySelector('.sidenav');
    var tabbar = document.querySelector('.tabbar');

    header.innerHTML =
      '<a class="brand" href="index.html" data-help="chrome.brand">Zarley<span>Books</span></a>' +
      '<span class="spacer"></span>' +
      (opts.yearPicker ? '<select class="yearpick" aria-label="Year" data-help="chrome.year"></select>' : '') +
      HELP_BTN +
      '<button type="button" class="btn small" data-act="signout" data-help="chrome.signout">Sign out</button>';
    header.querySelector('[data-act=signout]').addEventListener('click', function () {
      sessionStorage.clear();
      global.ZbApi.signOut();
    });

    side.innerHTML = PAGES.map(function (p) {
      return '<a href="' + p.href + '" data-help="chrome.nav.' + p.id + '"' + (p.id === pageId ? ' class="active"' : '') + '>' + Zb.esc(p.label) + '</a>';
    }).join('');

    var moreActive = PAGES.some(function (p) { return !p.tab && p.id === pageId; });
    tabbar.innerHTML = PAGES.filter(function (p) { return p.tab; }).map(function (p) {
      return '<a href="' + p.href + '" data-help="chrome.nav.' + p.id + '"' + (p.id === pageId ? ' class="active"' : '') + '><span class="ico">' + p.ico + '</span>' + p.label + '</a>';
    }).join('') + '<a href="#" data-act="more" data-help="chrome.more"' + (moreActive ? ' class="active"' : '') + '><span class="ico">⋯</span>More</a>';

    var menu = Zb.el('<div class="more-menu hidden">' + PAGES.filter(function (p) { return !p.tab; }).map(function (p) {
      return '<a href="' + p.href + '" data-help="chrome.nav.' + p.id + '"' + (p.id === pageId ? ' class="active"' : '') + '>' + Zb.esc(p.label) + '</a>';
    }).join('') + '</div>');
    body.appendChild(menu);
    tabbar.querySelector('[data-act=more]').addEventListener('click', function (e) {
      e.preventDefault();
      menu.classList.toggle('hidden');
    });
    document.addEventListener('click', function (e) {
      if (!menu.contains(e.target) && !e.target.closest('[data-act=more]')) menu.classList.add('hidden');
    });

    if (opts.yearPicker) {
      var sel = header.querySelector('.yearpick');
      meta().then(function (m) {
        sel.innerHTML = yearOptions(m.years, year(), opts.allYears);
        if (opts.allYears && !Zb.qs('year') && opts.defaultAll) sel.value = '';
      });
      sel.addEventListener('change', function () {
        if (sel.value) setYear(sel.value);
        else Zb.setQs({ year: 'all' });
        if (opts.onYear) opts.onYear(sel.value ? Number(sel.value) : null);
      });
    }
    return main;
  }

  function fail(main, err) {
    main.innerHTML = '<div class="card"><b>Couldn\'t load this page.</b><p class="muted">' + Zb.esc(err && err.message || err) + '</p></div>';
  }

  global.ZbShell = { render: render, meta: meta, clearMeta: clearMeta, year: year, setYear: setYear, yearOptions: yearOptions, fail: fail, PAGES: PAGES };
})(window);
