-- Reconciliation: a line with no filed figure only counts as a difference in a year whose
-- filed statement is complete (detailed P&L, or any filed balance sheet).
-- Pension: contributions are lines whose party is a pension provider.

create or replace view zarleybooks.v_reconciliation as
with derived as (
  select fiscal_year, 'PL'::text as statement, pl_line as line, amount, sort from zarleybooks.v_pl
  union all
  select fiscal_year, 'BS', bs_line, amount, sort from zarleybooks.v_bs
),
adj as (
  select j.fiscal_year, a.pl_line, a.bs_line,
         case when a.type in ('asset','expense') then l.debit - l.credit else l.credit - l.debit end as amt
  from zarleybooks.journal_lines l
  join zarleybooks.journals j on j.id = l.journal_id
  join zarleybooks.accounts a on a.code = l.account_code
  where j.kind = 'year_end_adj'
),
complete as (
  select y.year as fiscal_year, 'PL'::text as statement,
         y.pl_detail and exists (select 1 from zarleybooks.filed_figures f where f.fiscal_year = y.year and f.statement = 'PL' and not f.is_total) as complete
  from zarleybooks.fiscal_years y
  union all
  select y.year, 'BS',
         exists (select 1 from zarleybooks.filed_figures f where f.fiscal_year = y.year and f.statement = 'BS' and not f.is_total)
  from zarleybooks.fiscal_years y
)
select coalesce(f.fiscal_year, d.fiscal_year) as fiscal_year,
       coalesce(f.statement, d.statement) as statement,
       coalesce(f.line, d.line) as line,
       coalesce(d.sort, 99999) as sort,
       d.amount as derived,
       f.amount as filed,
       case when f.amount is null and not c.complete then null
            else coalesce(d.amount, 0) - coalesce(f.amount, 0) end as difference,
       (select coalesce(sum(adj.amt), 0) from adj
         where adj.fiscal_year = coalesce(f.fiscal_year, d.fiscal_year)
           and ((coalesce(f.statement, d.statement) = 'PL' and adj.pl_line = coalesce(f.line, d.line))
             or (coalesce(f.statement, d.statement) = 'BS' and adj.bs_line = coalesce(f.line, d.line)))) as adjusted_by,
       f.source as filed_source, f.notes as filed_notes,
       c.complete as statement_complete
from (select * from zarleybooks.filed_figures where not is_total) f
full join derived d
  on d.fiscal_year = f.fiscal_year and d.statement = f.statement and d.line = f.line
join complete c on c.fiscal_year = coalesce(f.fiscal_year, d.fiscal_year) and c.statement = coalesce(f.statement, d.statement)
where coalesce(f.fiscal_year, d.fiscal_year) in (select distinct fiscal_year from zarleybooks.filed_figures)
  and (f.amount is not null or coalesce(d.amount, 0) <> 0);

-- Same column order as before (no drop needed); party_id is appended.
create or replace view zarleybooks.v_pension as
select l.journal_id, j.date, j.fiscal_year, j.description, j.source,
       (l.debit - l.credit)::numeric(14,2) as amount, l.memo, l.party_id
from zarleybooks.journal_lines l
join zarleybooks.journals j on j.id = l.journal_id
where l.party_id in (select id from zarleybooks.parties where kind = 'pension')
  and l.account_code in ('5100', '2300')
  and j.kind <> 'year_end_adj';

revoke all on all tables in schema zarleybooks from anon, authenticated, public;
