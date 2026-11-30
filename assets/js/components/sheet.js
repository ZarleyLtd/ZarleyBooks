// Bottom sheet (phone) / centred dialog (desktop) for detail views and forms.
(function (global) {
  var Zb = global.Zb;

  function open(title, html) {
    var back = Zb.el(
      '<div class="sheet-backdrop" role="dialog" aria-modal="true">' +
        '<div class="sheet" data-help="sheet.dialog"><header><h2></h2>' +
        '<button type="button" class="btn small" data-help-toggle aria-pressed="false" aria-label="Help: tap, then tap a control" title="Help">?</button>' +
        '<button type="button" class="btn small" data-act="close" aria-label="Close">✕</button></header>' +
        '<div class="sheet-body"></div></div></div>'
    );
    back.querySelector('h2').textContent = title;
    back.querySelector('.sheet-body').innerHTML = html || '';
    function close() {
      back.remove();
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    back.querySelector('[data-act=close]').addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(back);
    return { el: back, body: back.querySelector('.sheet-body'), close: close };
  }

  global.ZbSheet = { open: open };
})(window);
