-- ZarleyBooks schema: a small double-entry ledger holding Zarley Ltd's history.
-- RLS on, no anon/authenticated policies: only the Edge Function (direct Postgres
-- connection) reads or writes. The schema is never exposed to PostgREST.

create schema if not exists zarleybooks;
grant usage on schema zarleybooks to postgres, service_role;
revoke all on schema zarleybooks from anon, authenticated, public;

-- ---------------------------------------------------------------- reference

create table zarleybooks.fiscal_years (
  year        int primary key,
  start_date  date not null,
  end_date    date not null,
  preparer    text,
  status      text not null default 'filed',  -- filed | draft | closure
  notes       text
);

create table zarleybooks.accounts (
  code        text primary key,
  name        text not null,
  type        text not null check (type in ('asset','liability','equity','income','expense','clearing')),
  pl_line     text,             -- line name in the filed P&L
  bs_line     text,             -- line name in the filed balance sheet
  adj_target  boolean not null default false,  -- receives year-end adjustments for its line
  sort        int not null default 0,
  notes       text
);

create table zarleybooks.parties (
  id     text primary key,
  name   text not null,
  kind   text not null,  -- client | end_client | revenue | pension | bank | accountant | director | supplier | other
  notes  text
);

create table zarleybooks.engagements (
  id          serial primary key,
  party_id    text not null references zarleybooks.parties(id),
  end_client  text,
  description text,
  start_date  date,
  end_date    date,
  rate        numeric(10,2),
  rate_unit   text,          -- day | hour | fixed
  vat_note    text,
  doc_path    text,
  notes       text
);

create table zarleybooks.category_map (
  category      text primary key,   -- "P&L Line" value from AllZarleyTransactions.xlsx
  contra_account text not null references zarleybooks.accounts(code),
  party_id      text references zarleybooks.parties(id),
  notes         text
);

-- ---------------------------------------------------------------- ledger

create table zarleybooks.journals (
  id          bigserial primary key,
  date        date not null,
  fiscal_year int not null references zarleybooks.fiscal_years(year),
  kind        text not null check (kind in ('bank','invoice','receipt','payroll','expense_claim',
                'annual_summary','year_end_adj','opening','closure','tax','manual')),
  description text not null,
  source      text not null default 'manual',   -- import stage name, 'auto', or 'manual'
  source_ref  text,                             -- file / sheet / row
  doc_path    text,                             -- relative to Dropbox\ZarAdmin
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on zarleybooks.journals (fiscal_year);
create index on zarleybooks.journals (date);
create index on zarleybooks.journals (source);

create table zarleybooks.journal_lines (
  id           bigserial primary key,
  journal_id   bigint not null references zarleybooks.journals(id) on delete cascade,
  account_code text not null references zarleybooks.accounts(code),
  debit        numeric(14,2) not null default 0,
  credit       numeric(14,2) not null default 0,
  party_id     text references zarleybooks.parties(id),
  memo         text,
  check (debit >= 0 and credit >= 0 and not (debit > 0 and credit > 0))
);
create index on zarleybooks.journal_lines (journal_id);
create index on zarleybooks.journal_lines (account_code);

-- Every journal must balance at commit time.
create or replace function zarleybooks.check_journal_balanced() returns trigger
language plpgsql as $$
declare
  jid bigint := coalesce(new.journal_id, old.journal_id);
  diff numeric;
begin
  if not exists (select 1 from zarleybooks.journals where id = jid) then
    return null;
  end if;
  select coalesce(sum(debit - credit), 0) into diff
    from zarleybooks.journal_lines where journal_id = jid;
  if diff <> 0 then
    raise exception 'Journal % does not balance (debits - credits = %)', jid, diff;
  end if;
  return null;
end $$;

create constraint trigger journal_lines_balanced
  after insert or update or delete on zarleybooks.journal_lines
  deferrable initially deferred
  for each row execute function zarleybooks.check_journal_balanced();

-- ---------------------------------------------------------------- subledgers

create table zarleybooks.invoices (
  number        text primary key,        -- Z-JP-0001, CRZ-JP-0001
  kind          text not null default 'invoice' check (kind in ('invoice','credit')),
  party_id      text not null references zarleybooks.parties(id),
  invoice_date  date not null,
  fiscal_year   int not null references zarleybooks.fiscal_years(year),
  period_start  date,
  period_end    date,
  quantity      numeric(10,2),
  unit          text,                    -- day | hour | fixed
  rate          numeric(10,2),
  net           numeric(14,2) not null,
  vat_rate      numeric(5,2),
  vat           numeric(14,2) not null default 0,
  total         numeric(14,2) not null,
  status        text not null default 'paid',  -- paid | unpaid | cancelled | replaced | credited
  paid_date     date,
  paid_ref      text,                    -- e.g. BOI statement number
  replaces      text,                    -- number of the invoice this one replaces / credits
  doc_path      text,
  journal_id    bigint references zarleybooks.journals(id) on delete set null,
  receipt_journal_id bigint references zarleybooks.journals(id) on delete set null,
  source        text not null default 'manual',
  notes         text
);
create index on zarleybooks.invoices (fiscal_year);
create index on zarleybooks.invoices (party_id);

create table zarleybooks.bank_txns (
  id            bigserial primary key,
  account_code  text not null references zarleybooks.accounts(code),
  date          date not null,
  details       text not null,
  amount        numeric(14,2) not null,   -- + money in, - money out
  balance       numeric(14,2),            -- running balance from the source, if any
  category      text,                     -- original "P&L Line"
  accounts_year int,                      -- original "Accounts Year"
  note          text,
  journal_id    bigint references zarleybooks.journals(id) on delete set null,
  source        text not null default 'manual',
  source_ref    text
);
create index on zarleybooks.bank_txns (date);
create index on zarleybooks.bank_txns (category);

create table zarleybooks.payroll (
  id           bigserial primary key,
  fiscal_year  int not null references zarleybooks.fiscal_years(year),
  period_start date not null,
  period_end   date not null,
  period_label text not null,       -- '2020-03' or '2013'
  gross        numeric(14,2) not null default 0,
  paye         numeric(14,2) not null default 0,
  usc          numeric(14,2) not null default 0,
  prsi_ee      numeric(14,2) not null default 0,
  prsi_er      numeric(14,2) not null default 0,
  net          numeric(14,2) not null default 0,
  other        numeric(14,2) not null default 0,  -- bonus / small-benefit etc. included in gross
  source       text not null default 'manual',
  doc_path     text,
  notes        text
);
create index on zarleybooks.payroll (fiscal_year);

create table zarleybooks.tax_returns (
  id           bigserial primary key,
  tax_type     text not null,      -- VAT3 | P30 | P35 | EOY | CT1 | B1 | FORM11 | P60
  fiscal_year  int not null references zarleybooks.fiscal_years(year),
  period_start date,
  period_end   date,
  due_date     date,
  filed_date   date,
  liability    numeric(14,2),
  paid         numeric(14,2),
  reference    text,
  doc_path     text,
  source       text not null default 'manual',
  notes        text
);
create index on zarleybooks.tax_returns (fiscal_year, tax_type);

create table zarleybooks.filed_figures (
  fiscal_year int not null references zarleybooks.fiscal_years(year),
  statement   text not null check (statement in ('PL','BS')),
  line        text not null,
  amount      numeric(14,2) not null,
  is_total    boolean not null default false,
  source      text,
  notes       text,
  primary key (fiscal_year, statement, line)
);

create table zarleybooks.documents (
  id          bigserial primary key,
  path        text not null unique,   -- relative to Dropbox\ZarAdmin
  doc_type    text,
  fiscal_year int,
  party_id    text references zarleybooks.parties(id),
  is_scan     boolean not null default false,
  size_bytes  bigint,
  modified    date,
  description text
);
create index on zarleybooks.documents (fiscal_year);

create table zarleybooks.notes (
  id          bigserial primary key,
  date        date,
  fiscal_year int references zarleybooks.fiscal_years(year),
  topic       text not null default 'general',  -- general | data_quality | closure | timeline
  title       text not null,
  body        text,
  source      text not null default 'manual',
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- views

create view zarleybooks.v_lines as
select l.id, l.journal_id, j.date, j.fiscal_year, j.kind, j.description, j.source,
       l.account_code, a.name as account_name, a.type as account_type, a.pl_line, a.bs_line,
       l.debit, l.credit, l.party_id, l.memo
from zarleybooks.journal_lines l
join zarleybooks.journals j on j.id = l.journal_id
join zarleybooks.accounts a on a.code = l.account_code;

-- Movement in the year and closing cumulative balance (debit - credit) per account.
create view zarleybooks.v_account_year as
with mv as (
  select j.fiscal_year, l.account_code, sum(l.debit) as debit, sum(l.credit) as credit
  from zarleybooks.journal_lines l join zarleybooks.journals j on j.id = l.journal_id
  group by 1, 2
)
select y.year as fiscal_year, a.code as account_code, a.name, a.type, a.pl_line, a.bs_line, a.sort,
       coalesce(m.debit, 0) as debit, coalesce(m.credit, 0) as credit,
       coalesce(m.debit, 0) - coalesce(m.credit, 0) as movement,
       (select coalesce(sum(m2.debit - m2.credit), 0) from mv m2
         where m2.account_code = a.code and m2.fiscal_year <= y.year) as closing
from zarleybooks.fiscal_years y
cross join zarleybooks.accounts a
left join mv m on m.fiscal_year = y.year and m.account_code = a.code;

create view zarleybooks.v_pl as
select fiscal_year, pl_line, min(sort) as sort,
       case when bool_or(type = 'income') then 'income' else 'expense' end as section,
       sum(case when type = 'income' then -movement else movement end) as amount
from zarleybooks.v_account_year
where type in ('income','expense') and pl_line is not null
group by fiscal_year, pl_line;

-- Balance sheet: positive = natural side. Revenue reserves include cumulative P&L.
create view zarleybooks.v_bs as
select fiscal_year, bs_line, min(sort) as sort,
       case when bool_or(type = 'asset') then 'asset'
            when bool_or(type = 'liability') then 'liability' else 'equity' end as section,
       sum(case when type = 'asset' then closing else -closing end) as amount
from zarleybooks.v_account_year
where type in ('asset','liability','equity') and bs_line is not null and bs_line <> 'Revenue Reserves'
group by fiscal_year, bs_line
union all
select y.year, 'Revenue Reserves', 9000, 'equity',
       (select coalesce(-sum(closing), 0) from zarleybooks.v_account_year v
         where v.fiscal_year = y.year
           and (v.type in ('income','expense') or v.bs_line = 'Revenue Reserves'))
from zarleybooks.fiscal_years y;

create view zarleybooks.v_reconciliation as
with derived as (
  select fiscal_year, 'PL'::text as statement, pl_line as line, amount, sort from zarleybooks.v_pl
  union all
  select fiscal_year, 'BS', bs_line, amount, sort from zarleybooks.v_bs
),
adj as (
  select j.fiscal_year, l.memo, a.pl_line, a.bs_line,
         case when a.type in ('asset','expense') then l.debit - l.credit else l.credit - l.debit end as amt
  from zarleybooks.journal_lines l
  join zarleybooks.journals j on j.id = l.journal_id
  join zarleybooks.accounts a on a.code = l.account_code
  where j.kind = 'year_end_adj'
)
select coalesce(f.fiscal_year, d.fiscal_year) as fiscal_year,
       coalesce(f.statement, d.statement) as statement,
       coalesce(f.line, d.line) as line,
       coalesce(d.sort, 99999) as sort,
       d.amount as derived,
       f.amount as filed,
       coalesce(d.amount, 0) - coalesce(f.amount, 0) as difference,
       (select coalesce(sum(adj.amt), 0) from adj
         where adj.fiscal_year = coalesce(f.fiscal_year, d.fiscal_year)
           and ((coalesce(f.statement, d.statement) = 'PL' and adj.pl_line = coalesce(f.line, d.line))
             or (coalesce(f.statement, d.statement) = 'BS' and adj.bs_line = coalesce(f.line, d.line)))) as adjusted_by,
       f.source as filed_source, f.notes as filed_notes
from (select * from zarleybooks.filed_figures where not is_total) f
full join derived d
  on d.fiscal_year = f.fiscal_year and d.statement = f.statement and d.line = f.line
where coalesce(f.fiscal_year, d.fiscal_year) in (select distinct fiscal_year from zarleybooks.filed_figures);

create view zarleybooks.v_payroll_by_year as
select fiscal_year, count(*) as periods,
       sum(gross) as gross, sum(paye) as paye, sum(usc) as usc,
       sum(prsi_ee) as prsi_ee, sum(prsi_er) as prsi_er, sum(net) as net, sum(other) as other
from zarleybooks.payroll group by fiscal_year;

create view zarleybooks.v_pension as
select l.journal_id, j.date, j.fiscal_year, j.description, j.source, l.debit as amount, l.memo
from zarleybooks.journal_lines l join zarleybooks.journals j on j.id = l.journal_id
where l.party_id = 'canadalife' and l.debit > 0 and j.kind <> 'year_end_adj';

-- ---------------------------------------------------------------- year-end adjustments

-- Rebuilds the automatic year-end adjustment journals so that the derived P&L and
-- balance sheet agree with filed_figures. Runs year by year because balance sheet
-- adjustments carry forward. Each difference is posted against a clearing account;
-- whatever is left in clearing is a reserve movement that did not pass through the
-- P&L in the filed accounts, and is posted to Revenue Reserves.
create or replace function zarleybooks.rebuild_year_end_adjustments() returns int
language plpgsql as $$
declare
  y record; r record; jid bigint; n int := 0; clr numeric; has_bs boolean; has_pl boolean;
begin
  delete from zarleybooks.journals where kind = 'year_end_adj' and source = 'auto';
  for y in select fy.* from zarleybooks.fiscal_years fy
           where exists (select 1 from zarleybooks.filed_figures f where f.fiscal_year = fy.year)
           order by fy.year loop
    has_pl := exists (select 1 from zarleybooks.filed_figures f where f.fiscal_year = y.year and f.statement = 'PL' and not f.is_total);
    has_bs := exists (select 1 from zarleybooks.filed_figures f where f.fiscal_year = y.year and f.statement = 'BS' and not f.is_total);
    insert into zarleybooks.journals (date, fiscal_year, kind, description, source)
    values (y.end_date, y.year, 'year_end_adj', 'Year-end adjustments to agree with the filed accounts', 'auto')
    returning id into jid;

    if has_pl then
      for r in
        select a.code, a.type, coalesce(f.line, d.pl_line) as line,
               coalesce(f.amount, 0) - coalesce(d.amount, 0) as diff,
               coalesce(d.amount, 0) as derived, coalesce(f.amount, 0) as filed
        from (select * from zarleybooks.filed_figures where fiscal_year = y.year and statement = 'PL' and not is_total) f
        full join (select * from zarleybooks.v_pl where fiscal_year = y.year) d on d.pl_line = f.line
        join zarleybooks.accounts a on a.pl_line = coalesce(f.line, d.pl_line) and a.adj_target
      loop
        continue when abs(r.diff) < 0.005;
        insert into zarleybooks.journal_lines (journal_id, account_code, debit, credit, memo) values
          (jid, r.code,
           case when (r.type = 'expense') = (r.diff > 0) then abs(r.diff) else 0 end,
           case when (r.type = 'expense') = (r.diff > 0) then 0 else abs(r.diff) end,
           format('Agree "%s" to filed accounts (derived %s, filed %s)', r.line, r.derived, r.filed)),
          (jid, 'CLR',
           case when (r.type = 'expense') = (r.diff > 0) then 0 else abs(r.diff) end,
           case when (r.type = 'expense') = (r.diff > 0) then abs(r.diff) else 0 end,
           format('Contra: %s', r.line));
      end loop;
    end if;

    if has_bs then
      for r in
        select a.code, a.type, coalesce(f.line, d.bs_line) as line,
               coalesce(f.amount, 0) - coalesce(d.amount, 0) as diff,
               coalesce(d.amount, 0) as derived, coalesce(f.amount, 0) as filed
        from (select * from zarleybooks.filed_figures where fiscal_year = y.year and statement = 'BS'
                and not is_total and line <> 'Revenue Reserves') f
        full join (select * from zarleybooks.v_bs where fiscal_year = y.year and bs_line <> 'Revenue Reserves') d
          on d.bs_line = f.line
        join zarleybooks.accounts a on a.bs_line = coalesce(f.line, d.bs_line) and a.adj_target
      loop
        continue when abs(r.diff) < 0.005;
        insert into zarleybooks.journal_lines (journal_id, account_code, debit, credit, memo) values
          (jid, r.code,
           case when (r.type = 'asset') = (r.diff > 0) then abs(r.diff) else 0 end,
           case when (r.type = 'asset') = (r.diff > 0) then 0 else abs(r.diff) end,
           format('Agree "%s" to filed balance sheet (derived %s, filed %s)', r.line, r.derived, r.filed)),
          (jid, 'CLR',
           case when (r.type = 'asset') = (r.diff > 0) then 0 else abs(r.diff) end,
           case when (r.type = 'asset') = (r.diff > 0) then abs(r.diff) else 0 end,
           format('Contra: %s', r.line));
      end loop;
    end if;

    select coalesce(sum(debit - credit), 0) into clr
      from zarleybooks.journal_lines where journal_id = jid and account_code = 'CLR';
    if abs(clr) >= 0.005 then
      insert into zarleybooks.journal_lines (journal_id, account_code, debit, credit, memo) values
        (jid, 'CLR', case when clr < 0 then -clr else 0 end, case when clr > 0 then clr else 0 end, 'Close clearing'),
        (jid, case when has_bs then '3100' else '2200' end,
              case when clr > 0 then clr else 0 end, case when clr < 0 then -clr else 0 end,
              case when has_bs then 'Reserve movement not passing through the filed P&L (balancing figure)'
                   else 'No filed balance sheet for this year: P&L adjustments held in accruals' end);
    end if;

    if not exists (select 1 from zarleybooks.journal_lines where journal_id = jid) then
      delete from zarleybooks.journals where id = jid;
    else
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- ---------------------------------------------------------------- lock down

do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'zarleybooks' loop
    execute format('alter table zarleybooks.%I enable row level security', t.tablename);
  end loop;
end $$;

revoke all on all tables in schema zarleybooks from anon, authenticated, public;
revoke all on all sequences in schema zarleybooks from anon, authenticated, public;
revoke all on all functions in schema zarleybooks from anon, authenticated, public;
