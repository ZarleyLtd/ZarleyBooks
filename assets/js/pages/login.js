window.ZbPages = window.ZbPages || {};
window.ZbPages.login = function () {
  var form = document.querySelector('form.login-box');
  var err = form.querySelector('.error');
  var next = new URLSearchParams(location.search).get('next') || 'index.html';
  if (!/^[\w.-]+\.html(\?.*)?$/.test(next)) next = 'index.html';
  if (window.ZbApi.getToken()) { location.replace(next); return; }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.textContent = '';
    var btn = form.querySelector('button');
    btn.disabled = true;
    window.ZbApi.call('login', { password: form.password.value }, { message: 'Signing in…' }).then(function (t) {
      window.ZbApi.setToken(t);
      sessionStorage.clear();
      location.replace(next);
    }, function (e2) {
      err.textContent = e2.message;
      btn.disabled = false;
      form.password.select();
    });
  });
};
