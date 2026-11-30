window.ZbPages = window.ZbPages || {};
window.ZbPages.reconcile = function () {
  var Zb = window.Zb;
  var main = window.ZbShell.render('reconcile', { yearPicker: true, onYear: function () { load(); } });

  function load() {
    var y = window.ZbShell.year();
    window.ZbApi.call('reconciliation', { year: y }).then(function (d) {
      var rows = function (st) {
        return d.rows.filter(function (r) { return r.statement === st; }).map(function (r) {
          var unadj = (Number(r.derived) || 0) - (Number(r.adjusted_by) || 0);
          var diff = r.difference === null ? '<td class="num muted">not filed</td>' : Zb.numCell(r.difference, { dash: true });
          return '<tr><td data-help="' + Zb.esc(Zb.lineHelp(st === 'PL' ? 'pl' : 'bs', r.line)) + '">' + Zb.esc(r.line) + (r.filed_notes ? '<div class="muted small">' + Zb.esc(r.filed_notes) + '</div>' : '') + '</td>' +
            Zb.numCell(unadj, { dash: true }) + Zb.numCell(r.adjusted_by, { dash: true }) + Zb.numCell(r.derived, { dash: true }) +
            (r.filed === null ? '<td class="num muted">–</td>' : Zb.numCell(r.filed, { dash: true })) + diff + '</tr>';
        }).join('');
      };
      var head = '<thead><tr><th>Line</th><th class="num" data-help="rec.records">From records</th><th class="num" data-help="rec.adj">Year-end adj.</th>' +
        '<th class="num" data-help="rec.reported">Reported</th><th class="num" data-help="rec.filed">Filed</th><th class="num" data-help="rec.diff">Difference</th></tr></thead>';
      var adj = d.adjustments.map(function (a) {
        return '<tr><td>' + Zb.esc(a.account_code + ' ' + a.name) + '</td>' + Zb.numCell(a.debit, { dash: true }) + Zb.numCell(a.credit, { dash: true }) +
          '<td class="wrap small">' + Zb.esc(a.memo || '') + '</td></tr>';
      }).join('');
      var totals = d.totals.map(function (t) {
        return '<li>' + Zb.esc(t.line) + ': ' + Zb.money(t.amount) + ' <span class="muted small">(' + Zb.esc(t.source || '') + ')</span></li>';
      }).join('');
      var sources = {};
      d.rows.forEach(function (r) { if (r.filed_source) sources[r.statement + ': ' + r.filed_source] = 1; });

      main.innerHTML = '<h1>Reconciliation ' + y + '</h1>' +
        '<p class="muted">"From records" is what the invoices, bank ledger, expense claims and summaries add up to. Year-end adjustments bring each line to the figure in the filed accounts, which are treated as the truth.</p>' +
        (d.rows.length ? '' : '<div class="note">No filed accounts for ' + y + '.</div>') +
        '<div class="card"><h2 style="margin-top:0">Profit &amp; loss</h2><div class="table-wrap"><table class="data">' + head + '<tbody>' + rows('PL') + '</tbody></table></div>' +
        (totals ? '<ul class="small" data-help="rec.totals">' + totals + '</ul>' : '') + '</div>' +
        '<div class="card"><h2 style="margin-top:0">Balance sheet</h2><div class="table-wrap"><table class="data">' + head + '<tbody>' + rows('BS') + '</tbody></table></div></div>' +
        '<div class="card" data-help="rec.adjEntries"><h2 style="margin-top:0">Year-end adjustment entries</h2>' +
        (adj ? '<div class="table-wrap"><table class="data"><thead><tr><th>Account</th><th class="num">Debit</th><th class="num">Credit</th><th>Reason</th></tr></thead><tbody>' + adj + '</tbody></table></div>' : '<p class="muted">None.</p>') +
        '</div>' +
        '<div class="card" data-help="rec.sources"><h2 style="margin-top:0">Filed figures come from</h2><ul class="small">' +
        Object.keys(sources).map(function (s) { return '<li>' + Zb.esc(s) + '</li>'; }).join('') + '</ul>' +
        '<p class="small muted">After adding or changing entries, rebuild the adjustments so the reports still agree with the filed accounts.</p>' +
        '<button type="button" class="btn" data-act="rebuild" data-help="rec.rebuild">Rebuild year-end adjustments</button></div>';

      main.querySelector('[data-act=rebuild]').addEventListener('click', function (e) {
        var btn = e.currentTarget;
        window.ZbApi.call('rebuildAdjustments', {}, { message: 'Rebuilding…' }).then(function (r) {
          window.BriefMessage('Rebuilt ' + r.journals + ' years', btn);
          load();
        }, function (err) { window.BriefMessage(err.message, btn); });
      });
    }, function (e) { window.ZbShell.fail(main, e); });
  }
  load();
};
