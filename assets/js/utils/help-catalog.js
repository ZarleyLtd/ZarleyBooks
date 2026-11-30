/**
 * Contextual help copy. Keys match data-help attributes; `pages` is keyed by body[data-page].
 * Text explains features and where figures come from, never a specific record, and holds
 * no company data (no names, amounts or client details).
 *
 * Where figures come from, in brief (the import stage names in brackets):
 * - Invoice register (invoices): every invoice and credit note, posting sales, VAT and debtors;
 *   before 2012 also the receipt of each invoice into the bank.
 * - Bank transaction list (bank_txnlist): line-by-line bank entries from 2012, each with a
 *   category that maps to a ledger account.
 * - Expense claims (expense_claims): home office, phone, mileage, subsistence and sundries,
 *   owed to the director through the director's current account.
 * - Pension history (pension_history): payments to the pension provider before 2012.
 * - Annual summaries (annual_summary): yearly salary totals before 2012.
 * - Filed accounts (filed_figures): treated as the truth; automatic year-end adjustments (auto)
 *   bring every report line to them.
 *
 * `lines` maps report line names (P&L and balance sheet) to topic keys; reports.js and
 * expenses.js use it to give each line its own source explanation.
 */
window.ZarleyBooksHelpCatalog = {
  pages: {
    home: {
      title: 'Dashboard',
      body: 'One accounts year at a glance, plus every year side by side. All figures come from the ledger, which is agreed to the filed accounts at each year end. Tap a tile or a column heading to see where its figures come from.'
    },
    reports: {
      title: 'Reports',
      body: 'Profit and loss, balance sheet and trial balance, built from the ledger and agreed to the filed accounts. Tap a line to learn where its figures come from; tap it outside help mode to list the entries behind it.'
    },
    ledger: {
      title: 'Ledger',
      body: 'Every entry the books hold. Bank shows the bank accounts line by line; All entries shows each debit and credit from every source: invoices, bank, expense claims, annual summaries, year-end adjustments and your own entries.'
    },
    invoices: {
      title: 'Invoices',
      body: 'Every invoice and credit note from the invoice register. Invoices are the source of Sales in the P&L and of the VAT charged on the Tax page.'
    },
    payroll: {
      title: 'Salary & payroll',
      body: 'Directors’ remuneration year by year, split into what was paid to the director, paid to Revenue, paid as bonus and adjusted at year end, with the surviving payroll records alongside.'
    },
    tax: {
      title: 'Tax',
      body: 'VAT, PAYE/PRSI/USC and corporation tax by year, every payment to Revenue found in the ledger, and the returns recorded at import.'
    },
    pension: {
      title: 'Pension',
      body: 'Company contributions paid to the pension provider, by year and payment by payment, compared with the pension charge in the filed accounts.'
    },
    expenses: {
      title: 'Expenses',
      body: 'Running costs by P&L line and year, excluding remuneration, pension and corporation tax. Tap a line to learn where it comes from; tap a figure outside help mode to see its entries.'
    },
    reconcile: {
      title: 'Reconciliation',
      body: 'How each line of the reports gets from what the records add up to, to the figure in the filed accounts. The filed accounts are treated as the truth; the gap is posted as a year-end adjustment. “Filed” figures come from each year’s accounts workings (the P&L and balance sheet spreadsheets the returns were prepared from), not from the returns themselves, which for recent years hold only an abridged balance sheet. Where a working was corrected, the line’s note says so.'
    },
    documents: {
      title: 'Documents',
      body: 'A catalogue of the files in the company’s ZarAdmin folder in Dropbox. The app holds only the list (path, type, year, size), never the files themselves.'
    },
    notes: {
      title: 'Notes',
      body: 'Background notes on the records: general notes, data-quality caveats, closure steps and a timeline. Notes written at import are read-only; your own can be edited.'
    }
  },

  // Report line name -> topic key, per statement. Lines not listed use reports.plLine / reports.bsLine.
  lines: {
    pl: {
      'Sales': 'line.sales',
      'Directors\' Remuneration': 'line.remuneration',
      'Pension costs': 'line.pension',
      'Light & heat': 'line.claims',
      'Telephone': 'line.claims',
      'Motor expenses': 'line.claims',
      'Subsistence': 'line.claims',
      'Travel': 'line.bankCost',
      'Insurance': 'line.bankCost',
      'Computer costs': 'line.bankCost',
      'Small benefits voucher': 'line.bankCost',
      'Legal & professional': 'line.bankCost',
      'Accountancy': 'line.bankCost',
      'Bank charges': 'line.bankCost',
      'General expenses': 'line.bankCost',
      'Audit': 'line.filedOnly',
      'Subscriptions': 'line.filedOnly',
      'Printing, postage & stationery': 'line.filedOnly',
      'Depreciation': 'line.filedOnly',
      'Redundancy': 'line.filedOnly',
      'Bank deposit interest': 'line.filedOnly',
      'Other administration expenses': 'line.otherAdmin',
      'Corporation tax': 'line.corpTax'
    },
    bs: {
      'Fixed assets': 'line.filedOnly',
      'Debtors': 'line.debtors',
      'Revenue Commissioners': 'line.revenueAsset',
      'Cash at bank': 'line.cash',
      'Trade creditors': 'line.filedOnly',
      'PAYE liabilities': 'line.payeLiab',
      'Tax liabilities': 'line.taxLiab',
      'Accruals': 'line.accruals',
      'Pension reserve': 'line.filedOnly',
      'Directors current account': 'line.directorAccount',
      'Share capital': 'line.filedOnly',
      'Revenue Reserves': 'line.reserves'
    }
  },

  topics: {
    // ------------------------------------------------------------ shell
    'chrome.brand': {
      title: 'ZarleyBooks',
      body: 'Returns to the dashboard.'
    },
    'chrome.year': {
      title: 'Accounts year',
      body: 'Chooses the accounts year this page shows. Years run 1 January to 31 December. Your choice is remembered on this device and used by the other year-based pages.'
    },
    'chrome.signout': {
      title: 'Sign out',
      body: 'Signs out on this device and forgets the cached reference data. Otherwise a sign-in lasts 30 days. You’ll need the password to come back.'
    },
    'chrome.more': {
      title: 'More',
      body: 'Opens the rest of the pages: salary and payroll, tax, pension, expenses, reconciliation, documents and notes.'
    },
    'chrome.credit': {
      title: 'Created by',
      body: 'The author’s credit. Tap the logo to replay its animation.'
    },
    'chrome.nav.home': { title: 'Dashboard', body: 'Headline figures for one year and a year-by-year summary of the whole company history.' },
    'chrome.nav.reports': { title: 'Reports', body: 'Profit and loss, balance sheet and trial balance for one year or all years, agreed to the filed accounts.' },
    'chrome.nav.ledger': { title: 'Ledger', body: 'The bank ledger and every journal entry, with search and filters. Add your own entries here.' },
    'chrome.nav.invoices': { title: 'Invoices', body: 'Every invoice and credit note, totalled by year and client.' },
    'chrome.nav.payroll': { title: 'Salary & payroll', body: 'Directors’ remuneration by year and the surviving payroll records.' },
    'chrome.nav.tax': { title: 'Tax', body: 'VAT, payroll taxes and corporation tax: charged, paid and returns.' },
    'chrome.nav.pension': { title: 'Pension', body: 'Contributions paid to the pension provider, compared with the P&L charge.' },
    'chrome.nav.expenses': { title: 'Expenses', body: 'Running costs by P&L line and year.' },
    'chrome.nav.reconcile': { title: 'Reconciliation', body: 'How the records are agreed to the filed accounts, line by line, with the year-end adjustments.' },
    'chrome.nav.documents': { title: 'Documents', body: 'The catalogue of files in the ZarAdmin folder, with paths you can copy.' },
    'chrome.nav.notes': { title: 'Notes', body: 'Background notes, data-quality caveats, closure steps and a timeline.' },

    'filter.year': {
      title: 'Year filter',
      body: 'Limits the list to one accounts year (1 January to 31 December), or shows all years.'
    },
    'sheet.confirm': {
      title: 'Confirm',
      body: 'Asks before something that can’t be undone, such as deleting an entry or a note. Choose the button to go ahead, or Cancel.'
    },
    'sheet.dialog': {
      title: 'Details',
      body: 'Details of the item you tapped. Close it with ✕, Escape, or a tap outside.'
    },

    // ------------------------------------------------------------ dashboard
    'home.sales': {
      title: 'Sales',
      body: 'Turnover in the P&L: the net (ex-VAT) value of invoices dated in the year, from the invoice register. A year-end adjustment then brings it to the sales figure in the filed accounts.'
    },
    'home.remuneration': {
      title: 'Directors’ remuneration',
      body: 'The remuneration line of the P&L: net salary paid to the director, PAYE/PRSI/USC paid to Revenue, and any bonus, adjusted at year end to the filed figure. Salary & payroll shows the split.'
    },
    'home.pensionPaid': {
      title: 'Pension paid',
      body: 'Cash actually paid to the pension provider in the year: bank payments from 2012 and the provider’s payment history before that. It can differ from the pension charge in the P&L; see the Pension page.'
    },
    'home.profit': {
      title: 'Profit after tax',
      body: 'Income less all expenses and corporation tax, as in the P&L. Because each P&L line is agreed to the filed accounts, this matches the filed profit after tax.'
    },
    'home.cash': {
      title: 'Cash at 31 December',
      body: 'The Cash at bank line of the balance sheet: every bank entry up to the year end, agreed to the filed balance sheet. For a year with no filed accounts it is the ledger total alone.'
    },
    'home.expenses': {
      title: 'All expenses',
      body: 'Every expense line of the P&L added together, including remuneration, pension and corporation tax. Sales plus interest, less this, gives profit after tax.'
    },
    'home.netAssets': {
      title: 'Net assets',
      body: 'Total assets less total liabilities in the balance sheet at 31 December, agreed to the filed balance sheet. It equals share capital plus reserves.'
    },
    'home.chart': {
      title: 'Sales, remuneration and pension chart',
      body: 'Sales and directors’ remuneration from the P&L, and pension cash paid, for each year. Point at or tap a year to see its figures; outside help mode, tapping a year opens that year’s P&L.'
    },
    'home.yearTable': {
      title: 'Year by year',
      body: 'One row per accounts year. Tap a column heading or a figure to learn where it comes from; outside help mode, tapping a row opens that year’s P&L.'
    },
    'home.engagements': {
      title: 'Engagements',
      body: 'The contracts the company worked under: client, end client where the work came through an agency, dates and rate. Recorded at import from the contracts and invoices.'
    },
    'home.counts': {
      title: 'Records held',
      body: 'How many records the app holds: invoices, bank transactions, journal entries (every posting, including year-end adjustments) and catalogued documents.'
    },

    // ------------------------------------------------------------ reports
    'reports.type': {
      title: 'Report',
      body: 'Switches between the profit and loss account, the balance sheet and the trial balance.'
    },
    'reports.compare': {
      title: 'All years side by side',
      body: 'Shows one column per year instead of a single year, rounded to whole euros. Tapping a line then lists its entries across all years.'
    },
    'reports.basis': {
      title: 'About this year’s accounts',
      body: 'Who prepared the filed accounts for this year. If only a summary P&L was filed, costs it didn’t analyse appear under Other administration expenses. A year with no filed accounts shows the ledger as it stands.'
    },
    'reports.plLine': {
      title: 'P&L line',
      body: 'One line of the profit and loss account: the year’s postings to the accounts mapped to it, agreed to the filed figure by a year-end adjustment. Outside help mode, tap it to list its entries.'
    },
    'reports.bsLine': {
      title: 'Balance sheet line',
      body: 'One line of the balance sheet: the cumulative balance at 31 December of the accounts mapped to it, agreed to the filed figure by a year-end adjustment. Outside help mode, tap it to list its entries.'
    },
    'reports.pbt': {
      title: 'Profit before tax',
      body: 'Income less expenses, before corporation tax. Calculated from the lines above.'
    },
    'reports.pat': {
      title: 'Profit after tax',
      body: 'Profit before tax less corporation tax. It matches the filed profit after tax, which is the figure the year-end adjustments aim at.'
    },
    'reports.bsTotal': {
      title: 'Section total',
      body: 'The sum of the lines in this section of the balance sheet.'
    },
    'reports.netAssets': {
      title: 'Net assets',
      body: 'Total assets less total liabilities. It equals total capital and reserves, which is how you can tell the balance sheet balances.'
    },
    'reports.tbRow': {
      title: 'Trial balance account',
      body: 'One account from the chart of accounts. Outside help mode, tap it to list the entries posted to it in the year.'
    },
    'reports.tbMovement': {
      title: 'Debit and credit',
      body: 'Everything posted to the account in the year, from every source, including year-end adjustments.'
    },
    'reports.tbBalance': {
      title: 'Balance at 31 December',
      body: 'Cumulative balance (debits less credits) of a balance sheet account at the year end. Income and expense accounts have no balance here, because they start again each year.'
    },
    'reports.tbTotal': {
      title: 'Totals',
      body: 'Total debits always equal total credits, because the database refuses any entry that doesn’t balance.'
    },
    'reports.reconcileNote': {
      title: 'Agreed to the filed accounts',
      body: 'Every line is brought to the filed figure by an automatic year-end adjustment. Filed figures are taken from each year’s accounts workings (the P&L and balance sheet spreadsheets behind the returns). Reconciliation shows each adjustment and why it was needed.'
    },

    // ------------------------------------------------------------ report lines (sources)
    'line.sales': {
      title: 'Sales: from invoices',
      body: 'The net value of invoices and credit notes dated in the year, from the invoice register. Any gap to the filed turnover is posted as a year-end adjustment.'
    },
    'line.remuneration': {
      title: 'Directors’ remuneration: from bank and summaries',
      body: 'Net salary paid to the director (bank lines from 2012, annual summary totals before), PAYE/PRSI/USC paid to Revenue, and any bonus. A year-end adjustment brings the total to the filed figure.'
    },
    'line.pension': {
      title: 'Pension costs: from payments',
      body: 'Contributions paid to the pension provider: bank lines from 2012 and the provider’s payment history before. A year-end adjustment brings it to the filed pension charge.'
    },
    'line.claims': {
      title: 'From expense claims',
      body: 'The director’s expense claims (home office share of light and heat, phone, mileage and subsistence). The company owes these to the director through the director’s current account. A year-end adjustment covers any gap to the filed figure.'
    },
    'line.bankCost': {
      title: 'From bank payments',
      body: 'Payments in the bank transaction list (2012 on) whose category maps to this line. Earlier years, and anything paid another way, come in through the year-end adjustment to the filed figure.'
    },
    'line.filedOnly': {
      title: 'From the filed accounts only',
      body: 'No imported record feeds this line. Its figures are the filed accounts’ figures, posted as year-end adjustments, plus any entries you add yourself.'
    },
    'line.otherAdmin': {
      title: 'Other administration expenses',
      body: 'A balancing line. In years where only a summary P&L was filed, the difference between the analysed costs and the filed profit after tax lands here.'
    },
    'line.corpTax': {
      title: 'Corporation tax: from the filed accounts',
      body: 'The tax charge in the filed accounts, posted as a year-end adjustment. Payments of corporation tax don’t change this line; they reduce the tax owed (see the Tax page).'
    },
    'line.debtors': {
      title: 'Debtors: invoices not yet paid',
      body: 'Invoices raised less the money received for them: receipts matched from the invoice register before 2012, bank lines from 2012. Agreed to the filed figure at each year end.'
    },
    'line.revenueAsset': {
      title: 'Revenue Commissioners (owed to the company)',
      body: 'Tax repayable to the company at the year end. The figure comes from the filed balance sheet through the year-end adjustment.'
    },
    'line.cash': {
      title: 'Cash at bank: from the bank records',
      body: 'The balance of the company’s bank accounts: every bank line from 2012; before that, invoice receipts, pension payments and annual summary totals. Agreed to the filed balance sheet at each year end.'
    },
    'line.payeLiab': {
      title: 'PAYE liabilities',
      body: 'Payroll taxes owed to Revenue at the year end. Bank payments to Revenue reduce it; the year-end figure is agreed to the filed balance sheet.'
    },
    'line.taxLiab': {
      title: 'Tax liabilities: VAT and corporation tax',
      body: 'VAT charged on invoices less VAT paid, plus corporation tax charged less paid. Payments come from the bank list (2012 on). Agreed to the filed balance sheet at each year end.'
    },
    'line.accruals': {
      title: 'Accruals',
      body: 'Costs owed at the year end, from the filed balance sheet. It also holds P&L adjustments for a year whose balance sheet wasn’t filed.'
    },
    'line.directorAccount': {
      title: 'Director’s current account',
      body: 'What the company owes the director: expense claims and annual summary amounts added, repayments from the bank taken off. Agreed to the filed balance sheet at each year end.'
    },
    'line.reserves': {
      title: 'Revenue Reserves: calculated',
      body: 'Profit after tax from every year so far, plus any reserve movement the filed accounts show outside the P&L (posted as a balancing year-end adjustment).'
    },

    // ------------------------------------------------------------ ledger
    'ledger.view': {
      title: 'Bank or all entries',
      body: 'Bank lists money in and out of the bank accounts, as in the source bank list. All entries lists every debit and credit in the ledger, whatever its source.'
    },
    'ledger.category': {
      title: 'Bank category',
      body: 'The category each bank line was given in the original bank transaction list. Each category maps to a ledger account, which decides the P&L or balance sheet line the money lands on.'
    },
    'ledger.account': {
      title: 'Account',
      body: 'An account in the chart of accounts. Each one maps to a P&L or balance sheet line. Choosing one narrows the list to lines posted to it.'
    },
    'ledger.kind': {
      title: 'Entry type (where it came from)',
      body: 'bank: the bank transaction list (2012 on). invoice / receipt: the invoice register. expense claim: the expense claim sheets. annual summary: yearly totals before 2012. accrual: a cost charged in the year it belongs to when the bank payment fell in another year (the bank line then clears it). tax: tax paid on the company’s behalf by someone else, such as the director, and repaid later. year end adj: generated to agree with the filed accounts. manual / closure: added here.'
    },
    'ledger.search': {
      title: 'Search',
      body: 'Finds entries whose details or memo contain these words.'
    },
    'ledger.add': {
      title: 'Add entry',
      body: 'Records a bank transaction or a balanced journal of your own. Your entries are marked manual and survive re-imports. Afterwards, rebuild the adjustments on Reconciliation so reports still agree with the filed accounts.'
    },
    'ledger.lineFilter': {
      title: 'Report line filter',
      body: 'You arrived from a report, so the list is limited to the accounts behind one report line. Clear removes that limit.'
    },
    'ledger.bankSummary': {
      title: 'Bank summary',
      body: 'Number of transactions shown and their net movement. Before 2012 there is no line-by-line bank record, only invoice receipts, pension payments and annual totals.'
    },
    'ledger.bankAmount': {
      title: 'In and out',
      body: 'Money received into or paid out of the bank, as recorded in the bank transaction list, or in the entry you added.'
    },
    'ledger.bankBalance': {
      title: 'Balance',
      body: 'The running balance copied from the source bank list, where it had one. It isn’t recalculated, so entries you add show no balance.'
    },
    'ledger.bankRow': {
      title: 'Bank transaction',
      body: 'Outside help mode, tap to open its journal: the debit and credit, the file and row it was imported from, and your notes.'
    },
    'ledger.linesSummary': {
      title: 'Lines summary',
      body: 'Number of lines shown and their total debits and credits. Up to 2,000 lines are shown; narrow the filters to see the rest.'
    },
    'ledger.drcr': {
      title: 'Debit and credit',
      body: 'The two sides of each posting. Assets and expenses increase with a debit; income, liabilities and capital increase with a credit.'
    },
    'ledger.lineRow': {
      title: 'Journal line',
      body: 'One side of a journal entry. Outside help mode, tap to open the whole entry with its source and notes.'
    },

    // ------------------------------------------------------------ journal sheet
    'journal.date': {
      title: 'Date and accounts year',
      body: 'When the entry happened and the accounts year (1 January to 31 December) it counts in.'
    },
    'journal.source': {
      title: 'Source',
      body: 'Where the entry was imported from: the file, sheet and row. Automatic year-end adjustments and entries you add have no source line.'
    },
    'journal.document': {
      title: 'Document',
      body: 'The supporting file’s path inside the ZarAdmin folder in Dropbox. Copy path copies it, as a full path if you have set the folder location on the Documents page.'
    },
    'journal.invoices': {
      title: 'Linked invoices',
      body: 'Invoices this entry posts or receives payment for. Tap a number to open the invoice.'
    },
    'journal.lines': {
      title: 'Debits and credits',
      body: 'Each account the entry debits or credits. Debits always equal credits; the database refuses an entry that doesn’t balance.'
    },
    'journal.notes': {
      title: 'Notes',
      body: 'Your own notes on this entry. You can annotate any entry, including imported ones; everything else about an imported entry is read-only.'
    },
    'journal.delete': {
      title: 'Delete entry',
      body: 'Deletes an entry you added. Imported entries and automatic adjustments can’t be deleted here.'
    },

    // ------------------------------------------------------------ add entry sheet
    'entry.mode': {
      title: 'Bank transaction or journal',
      body: 'Bank transaction records money in or out of a bank account and the other side of it in one step. Journal posts any balanced set of debits and credits.'
    },
    'entry.date': {
      title: 'Date',
      body: 'The date decides which accounts year the entry falls in.'
    },
    'entry.amount': {
      title: 'Amount',
      body: 'Positive for money in, negative for money out.'
    },
    'entry.bankAccount': {
      title: 'Bank account',
      body: 'The company bank account the money went through.'
    },
    'entry.contra': {
      title: 'Other side',
      body: 'The account on the other side, such as an expense, income, or the director’s current account. It decides which report line the amount appears on.'
    },
    'entry.category': {
      title: 'Category',
      body: 'An optional label, like the categories in the imported bank list. It’s for reference only; the Other side account decides where the amount is reported.'
    },
    'entry.party': {
      title: 'Party',
      body: 'Optional: who was paid or who paid. A pension payment must name the pension provider to appear on the Pension page, and a tax payment must name Revenue to appear on the Tax page.'
    },
    'entry.details': {
      title: 'Details',
      body: 'What the transaction was, as you would see it on the statement.'
    },
    'entry.journalType': {
      title: 'Journal type',
      body: 'Manual journal for corrections and reclassifications. Closure entry for postings made while winding up the company.'
    },
    'entry.lines': {
      title: 'Journal lines',
      body: 'One row per account, with a debit or a credit. Total debits must equal total credits before it will save. + Line adds a row.'
    },

    // ------------------------------------------------------------ invoices
    'invoices.byYear': {
      title: 'By accounts year',
      body: 'Invoices totalled by the year they’re dated in, leaving out cancelled and replaced invoices. Outside help mode, tap a year to filter the list below.'
    },
    'invoices.clients': {
      title: 'Clients',
      body: 'The clients invoiced in the year. Where work came through an agency, the client is the agency.'
    },
    'invoices.count': {
      title: 'Invoices',
      body: 'Number of invoices and credit notes in the year, leaving out cancelled and replaced ones.'
    },
    'invoices.days': {
      title: 'Days',
      body: 'Days billed on day-rate invoices, from the quantity on each invoice. Credit notes aren’t counted.'
    },
    'invoices.net': {
      title: 'Net',
      body: 'The amount before VAT. Net invoice values are the source of Sales in the P&L.'
    },
    'invoices.vat': {
      title: 'VAT',
      body: 'VAT charged on the invoice, owed to Revenue. It feeds VAT charged on the Tax page. A dash means no VAT was charged.'
    },
    'invoices.total': {
      title: 'Total',
      body: 'Net plus VAT: the amount the client was asked to pay.'
    },
    'invoices.client': {
      title: 'Client filter',
      body: 'Limits the list to one client.'
    },
    'invoices.search': {
      title: 'Search invoices',
      body: 'Finds invoices whose number or notes contain this text.'
    },
    'invoices.summary': {
      title: 'Totals',
      body: 'Number of invoices listed, with net and total values, leaving out cancelled and replaced ones.'
    },
    'invoices.row': {
      title: 'Invoice',
      body: 'Outside help mode, tap to see its details, document path and ledger entry.'
    },
    'invoices.date': {
      title: 'Invoice date',
      body: 'The date on the invoice. It decides the accounts year the sale counts in.'
    },
    'invoices.period': {
      title: 'Period',
      body: 'The period of work the invoice covers.'
    },
    'invoices.qty': {
      title: 'Quantity',
      body: 'Days (d) or hours billed, at the rate on the invoice.'
    },
    'invoices.status': {
      title: 'Status',
      body: 'paid; unpaid; cancelled; replaced (reissued under a new number); or credited (reversed by a credit note, numbered CR…). Cancelled and replaced invoices are left out of the totals.'
    },
    'invoices.paid': {
      title: 'Paid',
      body: 'The date the client paid, from the invoice register, with the bank statement reference where it was recorded.'
    },
    'invoice.credits': {
      title: 'Credits / replaces',
      body: 'The earlier invoice that this one replaces or credits.'
    },
    'invoice.journal': {
      title: 'Ledger entry',
      body: 'Opens the journal that posted this invoice: debtors debited, sales and VAT credited.'
    },

    // ------------------------------------------------------------ payroll
    'payroll.tileTotal': {
      title: 'Total remuneration',
      body: 'Directors’ remuneration across all years, as in the P&L: net salary, paid to Revenue, bonus and year-end adjustments.'
    },
    'payroll.tileRevenue': {
      title: 'PAYE/PRSI/USC paid',
      body: 'Payroll taxes paid to Revenue from the company bank account (2012 on), counted as part of remuneration. Before 2012 they are inside the year-end adjustment.'
    },
    'payroll.yearTable': {
      title: 'Remuneration by year',
      body: 'Built the way the P&L working was: what the director received, plus what was paid to Revenue, plus bonus, plus an adjustment to the filed figure. Outside help mode, tap a year to list its entries.'
    },
    'payroll.net': {
      title: 'Net salary',
      body: 'Salary paid to the director: bank payments from 2012, annual summary totals before. Salary paid late (for example December’s paid in January) counts in the year it was for, as your bank sheet marks it.'
    },
    'payroll.revenue': {
      title: 'Paid to Revenue',
      body: 'PAYE, PRSI and USC paid to Revenue from the bank, posted to remuneration because they were deducted from the director’s pay.'
    },
    'payroll.bonus': {
      title: 'Bonus',
      body: 'Bonus payments to the director, from the bank list.'
    },
    'payroll.adj': {
      title: 'Year-end adjustment',
      body: 'The gap between the records and the remuneration in the filed accounts, posted at year end so the total agrees.'
    },
    'payroll.total': {
      title: 'Remuneration',
      body: 'The sum of the four columns to its left. It equals Directors’ remuneration in the filed P&L.'
    },
    'payroll.records': {
      title: 'From payroll records',
      body: 'Totals from the payroll records (payslips and annual returns) where they survive. They’re shown for reference and don’t feed the ledger, so they can differ from the remuneration figure.'
    },
    'payroll.periods': {
      title: 'Payroll records',
      body: 'Each payroll record held: a month, or a whole year where only the annual return survives.'
    },
    'payroll.prsi': {
      title: 'PRSI',
      body: 'Social insurance: ee is the employee’s share, deducted from pay; er is the employer’s share, paid by the company on top.'
    },
    'payroll.netPay': {
      title: 'Net pay',
      body: 'Take-home pay on the payroll record: gross less PAYE, USC and employee PRSI.'
    },
    'payroll.source': {
      title: 'Source',
      body: 'The record the figures were taken from, such as a payslip, payroll report or annual return.'
    },

    // ------------------------------------------------------------ tax
    'tax.byYear': {
      title: 'Tax by year',
      body: 'For each year: VAT charged and paid, payroll taxes paid, other Revenue payments, and corporation tax charged and paid. Before 2012, payments show only through the year-end balances.'
    },
    'tax.vatCharged': {
      title: 'VAT charged',
      body: 'VAT on invoices dated in the year, from the invoice register.'
    },
    'tax.vatPaid': {
      title: 'VAT paid',
      body: 'VAT paid to Revenue, from the bank list (2012 on).'
    },
    'tax.paye': {
      title: 'PAYE/PRSI/USC paid',
      body: 'Payroll taxes paid to Revenue from the bank (2012 on), in the year they were paid. Payments that settle an earlier year’s liability are included here, but they’re charged to directors’ remuneration in the year they belong to.'
    },
    'tax.other': {
      title: 'Other Revenue (net)',
      body: 'Refunds and other amounts from Revenue credited to the payroll-tax account in the bank ledger, shown as negative.'
    },
    'tax.ctCharge': {
      title: 'CT charge',
      body: 'Corporation tax in the P&L for the year, which is the charge in the filed accounts.'
    },
    'tax.ctPaid': {
      title: 'CT paid',
      body: 'Corporation tax paid from the bank (2012 on). It is usually paid the year after it is charged.'
    },
    'tax.payments': {
      title: 'Payments to Revenue',
      body: 'Every payment in the ledger whose other party is Revenue: bank lines, annual summaries and your own entries. Outside help mode, tap one to open its entry.'
    },
    'tax.kind': {
      title: 'Tax',
      body: 'Which tax the payment was for, decided by the account it was posted to.'
    },
    'tax.returns': {
      title: 'Returns',
      body: 'Tax returns recorded at import, with the liability and the amount paid on each.'
    },
    'tax.docLinks': {
      title: 'Return documents',
      body: 'Opens the Documents catalogue filtered to that kind of return.'
    },

    // ------------------------------------------------------------ pension
    'pension.tileTotal': {
      title: 'Total contributions paid',
      body: 'Every payment to the pension provider in the ledger: bank lines from 2012 and the provider’s payment history before that.'
    },
    'pension.tileCount': {
      title: 'Payments recorded',
      body: 'How many separate pension payments the ledger holds.'
    },
    'pension.byYear': {
      title: 'Pension by year',
      body: 'Cash paid compared with the charge in the filed accounts. The bank ledger has gaps in some years; the Notes page records totals found elsewhere.'
    },
    'pension.paid': {
      title: 'Paid',
      body: 'Cash paid to the pension provider in the year.'
    },
    'pension.cumulative': {
      title: 'Cumulative',
      body: 'Running total of contributions paid up to and including the year.'
    },
    'pension.charge': {
      title: 'P&L charge',
      body: 'Pension costs in the filed P&L. It can differ from cash paid when the accounts provide for a contribution not yet paid, or release one, through the pension reserve.'
    },
    'pension.payments': {
      title: 'Payments',
      body: 'Each contribution paid, with the provider and details. Outside help mode, tap one to open its entry and source.'
    },

    // ------------------------------------------------------------ expenses
    'expenses.table': {
      title: 'Expenses by year',
      body: 'Running costs as reported in the filed accounts, by P&L line. Tap a line name to learn its source; outside help mode, tap a figure to see the entries behind it.'
    },
    'expenses.year': {
      title: 'Year column',
      body: 'The P&L amount for the line in that accounts year. A dash means nothing was charged to it that year.'
    },
    'expenses.total': {
      title: 'Total',
      body: 'The line’s total across all years, or the year’s total across all lines.'
    },
    'expenses.links': {
      title: 'Claims and receipts',
      body: 'All expense claims lists every claim posted to the ledger; Expense documents opens the catalogued claim sheets and receipts.'
    },

    // ------------------------------------------------------------ reconciliation
    'rec.records': {
      title: 'From records',
      body: 'What the imported records add up to for this line: invoices, bank lines, expense claims, annual summaries and your own entries, before any year-end adjustment.'
    },
    'rec.adj': {
      title: 'Year-end adjustment',
      body: 'The automatic adjustment that moves the line from the records to the filed figure.'
    },
    'rec.reported': {
      title: 'Reported',
      body: 'From records plus the adjustment: the figure that Reports shows.'
    },
    'rec.filed': {
      title: 'Filed',
      body: 'The figure for this line in the filed accounts, which is treated as the truth. A dash means the filed statement doesn’t show this line.'
    },
    'rec.diff': {
      title: 'Difference',
      body: 'Reported less filed. It is zero when the adjustments are up to date. “not filed” means only a summary was filed this year, so there is nothing to compare the line against.'
    },
    'rec.totals': {
      title: 'Filed totals',
      body: 'Totals from the filed P&L, such as profit after tax, with the document each came from. In summary years the adjustments aim at these.'
    },
    'rec.adjEntries': {
      title: 'Year-end adjustment entries',
      body: 'The lines of this year’s automatic adjustment and the reason for each. A gap that belongs to no single line goes to Revenue Reserves as a reserve movement that didn’t pass through the filed P&L.'
    },
    'rec.sources': {
      title: 'Where the filed figures come from',
      body: 'The documents the filed figures were taken from, such as the filed financial statements or, for summary years, the abridged accounts or tax return.'
    },
    'rec.rebuild': {
      title: 'Rebuild year-end adjustments',
      body: 'Deletes and regenerates the automatic adjustments for every year. Use it after adding, changing or deleting entries, so the reports agree with the filed accounts again.'
    },

    // ------------------------------------------------------------ documents
    'docs.type': {
      title: 'Document type',
      body: 'The kind of document (accounts, returns, payroll forms, invoices, statements and so on), assigned when the folder was catalogued. “scan” marks a scanned image with no searchable text.'
    },
    'docs.year': {
      title: 'Year',
      body: 'The accounts year the document belongs to, assigned when the folder was catalogued.'
    },
    'docs.search': {
      title: 'Search file names',
      body: 'Finds documents whose path or description contains this text.'
    },
    'docs.count': {
      title: 'Files',
      body: 'Number of matching files. At most 1,000 are listed; narrow the filters to see the rest.'
    },
    'docs.path': {
      title: 'Path',
      body: 'Where the file sits inside the ZarAdmin folder in Dropbox. The app holds only this catalogue, never the files.'
    },
    'docs.size': {
      title: 'Size',
      body: 'File size when it was catalogued.'
    },
    'docs.copy': {
      title: 'Copy path',
      body: 'Copies the file’s path so you can open it on a PC with Dropbox synced. It copies the full path if you have set the folder location below.'
    },
    'docs.root': {
      title: 'Folder location',
      body: 'Where the ZarAdmin folder lives on this device. It’s saved only in this browser and is added in front of each path you copy.'
    },

    // ------------------------------------------------------------ notes
    'notes.add': {
      title: 'Add note',
      body: 'Writes a note of your own under a topic, optionally dated.'
    },
    'notes.card': {
      title: 'Note',
      body: 'Notes written at import record what the source files showed and can’t be edited. Your own notes have an Edit button.'
    },
    'notes.edit': {
      title: 'Edit',
      body: 'Changes or deletes a note you wrote.'
    },
    'notes.topic': {
      title: 'Topic',
      body: 'Groups the note on the Notes page: general, data quality, closure or timeline.'
    },
    'notes.date': {
      title: 'Date',
      body: 'Optional. A dated note is listed in date order and filed under that accounts year.'
    }
  }
};
