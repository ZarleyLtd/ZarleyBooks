window.ZbPages = window.ZbPages || {};
window.ZbPages.notes = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('notes');
  var TOPICS = { general: 'General', data_quality: 'Data quality', closure: 'Closure', timeline: 'Timeline' };

  function load() {
    window.ZbApi.call('notes', {}).then(function (notes) {
      var groups = Zb.groupBy(notes, function (n) { return n.topic; });
      var html = Object.keys(TOPICS).filter(function (t) { return groups[t]; }).map(function (t) {
        return '<h2>' + TOPICS[t] + '</h2>' + groups[t].map(function (n) {
          return '<div class="card" data-help="notes.card"><b>' + Zb.esc(n.title) + '</b>' +
            (n.fiscal_year || n.date ? ' <span class="muted small">' + (n.date ? Zb.date(n.date) : n.fiscal_year) + '</span>' : '') +
            (n.source === 'manual' ? ' <button type="button" class="btn small" data-help="notes.edit" data-edit="' + n.id + '">Edit</button>' : '') +
            '<p style="margin:.4rem 0 0;white-space:pre-wrap">' + Zb.esc(n.body || '') + '</p></div>';
        }).join('');
      }).join('');
      main.innerHTML = '<h1>Notes</h1><div class="filters"><button type="button" class="btn primary" data-act="add" data-help="notes.add">+ Add note</button></div>' +
        (html || '<p class="muted">No notes yet.</p>');
      main.querySelector('[data-act=add]').addEventListener('click', function () { edit(null); });
      main.querySelectorAll('[data-edit]').forEach(function (b) {
        b.addEventListener('click', function () {
          edit(notes.filter(function (n) { return String(n.id) === b.getAttribute('data-edit'); })[0]);
        });
      });
    }, function (e) { window.ZbShell.fail(main, e); });
  }

  function edit(n) {
    n = n || { topic: 'general' };
    var sh = window.ZbSheet.open(n.id ? 'Edit note' : 'Add note',
      '<form class="form-grid"><label>Title<input type="text" name="title" required></label>' +
      '<div class="row2"><label data-help="notes.topic">Topic<select name="topic">' + Object.keys(TOPICS).map(function (t) {
        return '<option value="' + t + '"' + (t === n.topic ? ' selected' : '') + '>' + TOPICS[t] + '</option>';
      }).join('') + '</select></label><label data-help="notes.date">Date (optional)<input type="date" name="date"></label></div>' +
      '<label>Note<textarea name="body" rows="6"></textarea></label>' +
      '<div><button type="submit" class="btn primary">Save</button>' + (n.id ? ' <button type="button" class="btn danger" data-act="del">Delete</button>' : '') + '</div></form>');
    var f = sh.body.querySelector('form');
    f.elements.title.value = n.title || '';
    f.elements.date.value = n.date || '';
    f.elements.body.value = n.body || '';
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = f.querySelector('[type=submit]');
      window.ZbApi.call('saveNote', { id: n.id, title: f.elements.title.value, topic: f.elements.topic.value, date: f.elements.date.value,
        fiscalYear: f.elements.date.value ? Number(f.elements.date.value.slice(0, 4)) : null, body: f.elements.body.value }, { message: 'Saving…' })
        .then(function () { sh.close(); load(); }, function (err) { window.BriefMessage(err.message, btn); });
    });
    var del = sh.body.querySelector('[data-act=del]');
    if (del) del.addEventListener('click', function () {
      window.ConfirmDialog.show({ title: 'Delete this note?', message: n.title, confirmLabel: 'Delete', danger: true }).then(function (yes) {
        if (!yes) return;
        window.ZbApi.call('deleteNote', { id: n.id }, { message: 'Deleting…' }).then(function () { sh.close(); load(); },
          function (err) { window.BriefMessage(err.message, del); });
      });
    });
  }
  load();
};
