# Contextual help (this project)

This project uses the shared CursorSites **contextual help** pattern. Tap **?**, then tap a control or figure, and a popover explains it. The help describes the feature and **where its figures come from**, never a particular record, and contains no company data.

- **Canonical spec:** [`../../cursor-sites-shared/ui/CONTEXTUAL_HELP.md`](../../cursor-sites-shared/ui/CONTEXTUAL_HELP.md)
- **Engine:** [`../assets/js/components/contextual-help.js`](../assets/js/components/contextual-help.js). `ContextualHelp.init()` is called from `main.js` before the page module runs.
- **Styles:** [`../assets/css/contextual-help.css`](../assets/css/contextual-help.css), linked from each page's `<head>`.
- **Catalog:** [`../assets/js/utils/help-catalog.js`](../assets/js/utils/help-catalog.js) (`window.ZarleyBooksHelpCatalog`).

`shell.js` renders the **?** in the header of every signed-in page, and `sheet.js` puts another in every sheet. The login page has no help.

## Differences from FamilyTree

- **Column help.** If a tapped table cell has no `data-help` of its own, the engine uses its column header's `data-help`, when the header has one, before falling back to the row or card. Mark a `<th>` to explain a whole column of figures. To let a row's topic win instead, leave the `<th>` unmarked, as the reports do, where each line has its own source.
- **Report lines.** The catalog's `lines` map links each P&L and balance-sheet line name to a topic that explains its source (invoices, bank list, expense claims, filed accounts only, and so on). `Zb.lineHelp(statement, line)` looks a line up and falls back to `reports.plLine` / `reports.bsLine`. Reports, Expenses and Reconciliation use it. If you add an account with a new `pl_line` or `bs_line`, add it to `lines` when it needs its own explanation.
- **Banner layering.** The hint banner (z-index 45) sits above sheets (40), so it shows when help is armed from a sheet's **?**.
