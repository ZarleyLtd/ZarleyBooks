-- Years whose filed P&L is only a summary (abridged accounts / CT1 figures) are agreed
-- line-by-line only for the lines that were filed, and the remaining gap to the filed
-- "Profit after tax" total is posted to "Other administration expenses (unanalysed)".
-- Detailed years treat a missing filed line as zero.

alter table zarleybooks.fiscal_years add column if not exists pl_detail boolean not null default true;

create or replace function zarleybooks.rebuild_year_end_adjustments() returns int
language plpgsql as $$
declare
  y record; r record; jid bigint; n int := 0; clr numeric; has_bs boolean; has_pl boolean;
  pat numeric; dpat numeric; other_acct text;
begin
  delete from zarleybooks.journals where kind = 'year_end_adj' and source = 'auto';
  select code into other_acct from zarleybooks.accounts
    where pl_line = 'Other administration expenses' and adj_target limit 1;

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
        where y.pl_detail or f.line is not null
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

      -- Catch-all so the derived profit after tax equals the filed total.
      select amount into pat from zarleybooks.filed_figures
        where fiscal_year = y.year and statement = 'PL' and is_total and line = 'Profit after tax';
      if pat is not null and other_acct is not null then
        select coalesce(sum(case when section = 'income' then amount else -amount end), 0) into dpat
          from zarleybooks.v_pl where fiscal_year = y.year;
        if abs(dpat - pat) >= 0.005 then
          insert into zarleybooks.journal_lines (journal_id, account_code, debit, credit, memo) values
            (jid, other_acct, case when dpat > pat then dpat - pat else 0 end, case when dpat < pat then pat - dpat else 0 end,
             format('Unanalysed difference to filed profit after tax (derived %s, filed %s)', round(dpat, 2), pat)),
            (jid, 'CLR', case when dpat < pat then pat - dpat else 0 end, case when dpat > pat then dpat - pat else 0 end,
             'Contra: profit after tax');
        end if;
      end if;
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

revoke all on all functions in schema zarleybooks from anon, authenticated, public;
