# CLAUDE.md — ZarleyBooks

A private viewer and small double-entry ledger for the full financial history of a closed one-person company: P&L, balance sheet, trial balance, invoices, bank ledger, payroll, tax, pension, expenses, a document catalogue and notes. It follows the shared CursorSites conventions (static HTML/CSS/vanilla JS, no build step, one Edge Function on the shared Apps project).

## Privacy rules (important)

- **No company data in this repo, ever.** No names, figures, client names, file paths or extracts. All data lives only in the `zarleybooks` schema and reaches the browser only through `zarleybooks-api` after sign-in.
- The import pipeline (spreadsheet extraction, seed data, generated SQL) is kept **outside this repo and outside Dropbox**, on the owner's PC. The source documents are only ever read, never written. Don't recreate the importer here.
- `.gitignore` blocks CSV, SQL dumps and spreadsheets as a backstop.

## Security model

- `zarleybooks-api` (deployed `--no-verify-jwt`) gates **every** action except `login` behind an HMAC-SHA256 token signed with secret `ZARLEYBOOKS_TOKEN_SECRET`, valid for 30 days. `login` compares the password with secret `ZARLEYBOOKS_PASSWORD` in constant time and is rate-limited per IP.
- Rotating `ZARLEYBOOKS_TOKEN_SECRET` signs everyone out.
- The client sends every call as a POST with a `text/plain` JSON body (`{action, token, ...}`), so the token never appears in a URL. It keeps the token in `localStorage` (`zb.token`).
- The schema follows FamilyTree: RLS on with no policies, no grants to `anon`/`authenticated`, not exposed to PostgREST. The function connects with `SUPABASE_DB_URL`.
- `sw.js` caches only same-origin shell files. It never caches API responses.

## Data model (supabase/migrations)

- `journals` + `journal_lines`: the ledger. A deferred constraint trigger makes every journal balance.
- Subledgers: `invoices`, `bank_txns`, `payroll`, `tax_returns`. Reference tables: `accounts` (with `pl_line` / `bs_line` mapping), `parties`, `engagements`, `category_map`, `fiscal_years` (`pl_detail` = whether the filed P&L is detailed or a summary).
- `filed_figures` hold the filed accounts, which are treated as the truth. `zarleybooks.rebuild_year_end_adjustments()` regenerates the `year_end_adj` journals (`source = 'auto'`) so derived figures agree with them. Any residue is posted to Revenue Reserves as a "reserve movement not passing through the filed P&L". In summary years, unanalysed costs go to "Other administration expenses".
- Views: `v_pl`, `v_bs`, `v_account_year`, `v_reconciliation`, `v_lines`, `v_pension`, `v_payroll_by_year`.
- `source` column: imported rows have the stage name, adjustments have `auto`, and user entries have `manual`. Re-imports delete and rebuild everything except `manual` rows. The API only allows editing or deleting `manual` rows; imported rows can only have their notes changed.
- Imported journal ids start at 1,000,000; manual and auto ids use the sequence.

## Front end

- Pages: `index` (dashboard), `reports` (P&L, balance sheet, trial balance; single year or all years), `ledger` (bank view, all-entries view, add entry), `invoices`, `payroll`, `tax`, `pension`, `expenses`, `reconcile`, `documents`, `notes`, `login`.
- Every page has the same skeleton (generated from one template). The header, nav, tab bar and footer are rendered by `assets/js/components/shell.js`, not pasted HTML. To add a page, copy an existing `.html` file, change `data-page` and the page script, and add it to `PAGES` in `shell.js` and to `SHELL` in `sw.js`.
- Load order: config → utils → components → pages → `main.js` (router by `body[data-page]`).
- Shared UI comes from `cursor-sites-shared` via `sync-ui.ps1`: brief message, confirm dialog, working indicator and JP logo. Never edit the synced copies here.
- The chart (`components/bar-chart.js`) is hand-rolled SVG using validated palette slots 1–3 (`--series-1..3`). Keep to three series or fewer.
- Contextual help (tap **?**, then a control or figure) follows the shared pattern. Its copy lives in `assets/js/utils/help-catalog.js` and explains where each figure comes from. Give new controls and table columns a `data-help` key with catalog text, and keep company data out of the catalog. See `docs/UI_CONTEXTUAL_HELP.md`.
- When page assets change, bump `CACHE` in `sw.js`.

## Running locally

`npx serve .` → http://localhost:3000/index.html (it uses the live API, so sign in with the real password).
