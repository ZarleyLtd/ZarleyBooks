-- Journals of kind 'accrual' charge a cost (or income) in the accounts year it belongs to when the bank
-- payment falls in another year. The bank journal then clears the accrual instead of hitting the P&L again.
alter table zarleybooks.journals drop constraint journals_kind_check;
alter table zarleybooks.journals add constraint journals_kind_check check (kind in ('bank','invoice','receipt','payroll',
  'expense_claim','annual_summary','year_end_adj','opening','closure','tax','manual','accrual'));
