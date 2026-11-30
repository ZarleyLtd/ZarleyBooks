// Router: runs the page module named by <body data-page>, and registers the service worker.
(function () {
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  if (window.ContextualHelp && typeof window.ContextualHelp.init === 'function') {
    window.ContextualHelp.init();
  }
  var page = document.body.getAttribute('data-page');
  var fn = window.ZbPages && window.ZbPages[page];
  if (typeof fn === 'function') fn();
})();
