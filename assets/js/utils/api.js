// API client. Every call is a CORS-simple POST with a text/plain JSON body, so the
// token never appears in a URL. A 401 sends the user to the sign-in page.
(function (global) {
  var cfg = global.ZB_CONFIG;

  function getToken() {
    try {
      var raw = localStorage.getItem(cfg.TOKEN_KEY);
      if (!raw) return null;
      var t = JSON.parse(raw);
      if (!t || !t.token || new Date(t.expiresAt) <= new Date()) {
        localStorage.removeItem(cfg.TOKEN_KEY);
        return null;
      }
      return t.token;
    } catch (e) {
      return null;
    }
  }

  function setToken(t) {
    localStorage.setItem(cfg.TOKEN_KEY, JSON.stringify(t));
  }

  function signOut() {
    localStorage.removeItem(cfg.TOKEN_KEY);
    global.location.href = 'login.html';
  }

  function toLogin() {
    var here = global.location.pathname.split('/').pop() + global.location.search;
    global.location.href = 'login.html?next=' + encodeURIComponent(here || 'index.html');
  }

  function call(action, body, opts) {
    opts = opts || {};
    var payload = Object.assign({ action: action }, body || {});
    if (action !== 'login') {
      var token = getToken();
      if (!token) {
        toLogin();
        return new Promise(function () {});
      }
      payload.token = token;
    }
    var req = fetch(cfg.API_URL, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(payload),
    }).then(function (res) {
      return res.json().catch(function () { return { error: 'Bad response (' + res.status + ')' }; })
        .then(function (json) {
          if (res.status === 401 && action !== 'login') {
            localStorage.removeItem(cfg.TOKEN_KEY);
            toLogin();
            return new Promise(function () {});
          }
          if (!res.ok || json.error) throw new Error(json.error || 'Request failed (' + res.status + ')');
          return json.data;
        });
    });
    if (opts.quiet || !global.WorkingIndicator) return req;
    return global.WorkingIndicator.withWorking(req, opts.message || 'Loading…');
  }

  global.ZbApi = { call: call, getToken: getToken, setToken: setToken, signOut: signOut };
})(window);
