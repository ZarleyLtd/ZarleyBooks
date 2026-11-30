// Journal detail sheet: lines, linked bank row / invoices, source, editable notes.
// Manual journals can also be deleted (with a confirm dialog).
(function (global) {
  var Zb = global.Zb;

  function docLink(path) {
    if (!path) return '';
    return '<span class="path">' + Zb.esc(path) + '</span> <button type="button" class="btn small" data-copy="' + Zb.esc(path) + '">Copy path</button>';
  }

  function copyPath(btn) {
    var rel = btn.getAttribute('data-copy');
    var root = localStorage.getItem(global.ZB_CONFIG.DOCS_ROOT_KEY) || '';
    var full = root ? root.replace(/[\\/]+$/, '') + '\\' + rel.replace(/\//g, '\\') : rel;
    (navigator.clipboard ? navigator.clipboard.writeText(full) : Promise.reject()).then(
      function () { global.BriefMessage('Copied', btn); },
      function () { global.BriefMessage(full, btn, { multiline: true, durationMs: 4000 }); }
    );
  }

  function wireCopy(root) {
    root.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () { copyPath(b); });
    });
  }

  function show(id, onChange) {
    global.ZbApi.call('journal', { id: id }).then(function (j) {
      var dr = Zb.sum(j.lines, function (l) { return l.debit; });
      var lines = j.lines.map(function (l) {
        return '<tr><td>' + Zb.esc(l.account_code) + ' ' + Zb.esc(l.account_name) +
          (l.memo ? '<div class="muted small">' + Zb.esc(l.memo) + '</div>' : '') + '</td>' +
          Zb.numCell(l.debit, { dash: true }) + Zb.numCell(l.credit, { dash: true }) + '</tr>';
      }).join('');
      var inv = (j.invoices || []).map(function (i) {
        return '<a href="invoices.html?q=' + encodeURIComponent(i.number) + '">' + Zb.esc(i.number) + '</a>';
      }).join(', ');
      var html =
        '<dl class="kv">' +
        '<dt data-help="journal.date">Date</dt><dd data-help="journal.date">' + Zb.date(j.date) + ' <span class="muted">(accounts year ' + j.fiscal_year + ')</span></dd>' +
        '<dt data-help="ledger.kind">Type</dt><dd data-help="ledger.kind">' + Zb.esc(j.kind.replace(/_/g, ' ')) + '</dd>' +
        (j.source_ref ? '<dt data-help="journal.source">Source</dt><dd class="small" data-help="journal.source">' + Zb.esc(j.source_ref) + '</dd>' : '') +
        (j.doc_path ? '<dt data-help="journal.document">Document</dt><dd data-help="journal.document">' + docLink(j.doc_path) + '</dd>' : '') +
        (inv ? '<dt data-help="journal.invoices">Invoices</dt><dd data-help="journal.invoices">' + inv + '</dd>' : '') +
        '</dl>' +
        '<div class="table-wrap" data-help="journal.lines" style="margin-top:.75rem"><table class="data"><thead><tr><th>Account</th><th class="num">Debit</th><th class="num">Credit</th></tr></thead><tbody>' +
        lines + '<tr class="total"><td>Total</td>' + Zb.numCell(dr) + Zb.numCell(dr) + '</tr></tbody></table></div>' +
        '<div class="form-grid" style="margin-top:1rem"><label data-help="journal.notes">Notes<textarea rows="3" data-f="notes"></textarea></label>' +
        '<div><button type="button" class="btn primary" data-act="save" data-help="journal.notes">Save notes</button> ' +
        (j.source === 'manual' ? '<button type="button" class="btn danger" data-act="delete" data-help="journal.delete">Delete entry</button>' : '') +
        '</div></div>';
      var sh = global.ZbSheet.open(j.description, html);
      var ta = sh.body.querySelector('[data-f=notes]');
      ta.value = j.notes || '';
      wireCopy(sh.body);
      sh.body.querySelector('[data-act=save]').addEventListener('click', function (e) {
        var btn = e.currentTarget;
        global.ZbApi.call('setNotes', { table: 'journals', id: j.id, notes: ta.value }, { message: 'Saving…' }).then(function () {
          global.BriefMessage('Saved', btn);
          if (onChange) onChange();
        }, function (err) { global.BriefMessage(err.message, btn); });
      });
      var del = sh.body.querySelector('[data-act=delete]');
      if (del) del.addEventListener('click', function () {
        global.ConfirmDialog.show({ title: 'Delete this entry?', message: j.description, confirmLabel: 'Delete', danger: true })
          .then(function (yes) {
            if (!yes) return;
            global.ZbApi.call('deleteJournal', { id: j.id }, { message: 'Deleting…' }).then(function () {
              sh.close();
              if (onChange) onChange();
            }, function (err) { global.BriefMessage(err.message, del); });
          });
      });
    }, function (err) { global.ZbSheet.open('Error', Zb.esc(err.message)); });
  }

  global.ZbJournal = { show: show, docLink: docLink, wireCopy: wireCopy };
})(window);
