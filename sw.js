// Service worker: precaches the app shell and serves same-origin GETs network-first.
// It never touches other origins, so API responses (company data) are never cached.
// Bump CACHE whenever the shell list or page assets change.
var CACHE_PREFIX = 'zarleybooks-';
var CACHE = CACHE_PREFIX + 'v7';
var SHELL = [
  'documents.html',
  'expenses.html',
  'index.html',
  'invoices.html',
  'ledger.html',
  'login.html',
  'notes.html',
  'payroll.html',
  'pension.html',
  'reconcile.html',
  'reports.html',
  'tax.html',
  'manifest.json',
  'assets/css/brief-message.css',
  'assets/css/confirm-dialog.css',
  'assets/css/contextual-help.css',
  'assets/css/jp-logo.css',
  'assets/css/style.css',
  'assets/css/working-indicator.css',
  'assets/js/components/bar-chart.js',
  'assets/js/components/contextual-help.js',
  'assets/js/components/journal-sheet.js',
  'assets/js/components/jp-logo.js',
  'assets/js/components/sheet.js',
  'assets/js/components/shell.js',
  'assets/js/config/app-config.js',
  'assets/js/main.js',
  'assets/js/pages/documents.js',
  'assets/js/pages/expenses.js',
  'assets/js/pages/home.js',
  'assets/js/pages/invoices.js',
  'assets/js/pages/ledger.js',
  'assets/js/pages/login.js',
  'assets/js/pages/notes.js',
  'assets/js/pages/payroll.js',
  'assets/js/pages/pension.js',
  'assets/js/pages/reconcile.js',
  'assets/js/pages/reports.js',
  'assets/js/pages/tax.js',
  'assets/js/utils/api.js',
  'assets/js/utils/brief-message.js',
  'assets/js/utils/confirm-dialog.js',
  'assets/js/utils/format.js',
  'assets/js/utils/help-catalog.js',
  'assets/js/utils/working-indicator.js',
  'assets/icons/icon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/jpLogo-white-rotated-2000.png',
  'assets/icons/jpLogo-animated.svg'
];

self.addEventListener('install', function (e) {
  // Straight from the server, not the browser's own stored copies.
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL.map(function (p) { return new Request('./' + p, { cache: 'reload' }); }));
  }));
  self.skipWaiting();
});

// Other CursorSites apps share this origin (zarleyltd.github.io), so only
// delete this app's own old caches.
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE;
    }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // no-cache: ask the server whether each file has changed. GitHub Pages lets browsers reuse files for
  // 10 minutes, so a new release would otherwise show up late, or half old and half new.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true });
  }));
});
