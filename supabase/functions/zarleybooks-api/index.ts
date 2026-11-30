/**
 * zarleybooks-api: Supabase Edge Function (deployed with --no-verify-jwt).
 *
 * Fully private: every action except `login` needs a valid owner token.
 * - `login` compares the password with secret ZARLEYBOOKS_PASSWORD (constant time,
 *   rate-limited per IP) and returns an HMAC-SHA256 token signed with
 *   ZARLEYBOOKS_TOKEN_SECRET, valid for TOKEN_DAYS.
 * - Clients POST a text/plain JSON body {action, token, ...} so the token never
 *   appears in a URL.
 *
 * SQL goes straight to Postgres (SUPABASE_DB_URL) against schema zarleybooks, which
 * is not exposed through PostgREST and has no anon/authenticated grants.
 */
import { Client } from "https://deno.land/x/postgres@v0.19.3/mod.ts";

const TOKEN_DAYS = 30;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function responseJson(body: unknown, status = 200) {
  return new Response(
    JSON.stringify(body, (_k, v) => (typeof v === "bigint" ? Number(v) : v)),
    { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } },
  );
}
const ok = (data: unknown) => responseJson({ error: null, data });
const fail = (error: string, status = 400) => responseJson({ error, data: null }, status);

// ------------------------------------------------------------------ auth

function b64u(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]!);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function b64uDecode(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function eqBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i]! ^ b[i]!;
  return d === 0;
}
async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}
// Hash both sides first so the comparison is constant time whatever the lengths.
async function eqSecret(a: string, b: string): Promise<boolean> {
  return eqBytes(await sha256(a), await sha256(b));
}
function tokenSecret(): string {
  const s = (Deno.env.get("ZARLEYBOOKS_TOKEN_SECRET") ?? "").trim();
  if (s.length < 32) throw new HttpError("Server not configured", 500);
  return s;
}
async function sign(payloadB64: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(tokenSecret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64))));
}
async function mintToken() {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_DAYS * 86400;
  const payload = b64u(new TextEncoder().encode(JSON.stringify({ exp, v: 1 })));
  return { token: `${payload}.${await sign(payload)}`, expiresAt: new Date(exp * 1000).toISOString() };
}
async function verifyToken(token: unknown): Promise<boolean> {
  if (typeof token !== "string") return false;
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return false;
  try {
    if (!eqBytes(b64uDecode(await sign(payload)), b64uDecode(sig))) return false;
    const { exp } = JSON.parse(new TextDecoder().decode(b64uDecode(payload)));
    return Number.isFinite(exp) && exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

const rateBuckets = new Map<string, { n: number; reset: number }>();
function rateOk(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const b = rateBuckets.get(key);
  if (!b || now > b.reset) {
    rateBuckets.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  if (b.n >= max) return false;
  b.n += 1;
  return true;
}
function clientIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for") || "";
  return fwd.split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "unknown";
}

async function login(req: Request, body: Body) {
  if (!rateOk("login:" + clientIp(req), 8, 15 * 60 * 1000)) {
    throw new HttpError("Too many attempts. Try again in 15 minutes.", 429);
  }
  const expected = (Deno.env.get("ZARLEYBOOKS_PASSWORD") ?? "").trim();
  if (!expected) throw new HttpError("Server not configured", 500);
  const given = String(body.password ?? "");
  if (!(await eqSecret(given, expected))) {
    await new Promise((r) => setTimeout(r, 400));
    throw new HttpError("Wrong password", 401);
  }
  return await mintToken();
}

// ------------------------------------------------------------------ db helpers

type Body = Record<string, unknown>;
type Row = Record<string, unknown>;

async function pgConnect() {
  const dbUrl = Deno.env.get("SUPABASE_DB_URL") || "";
  if (!dbUrl) throw new HttpError("Missing SUPABASE_DB_URL", 500);
  const c = new Client(dbUrl);
  await c.connect();
  return c;
}

// numeric comes back as a string; convert listed money columns to numbers.
const NUMERIC_KEYS = new Set([
  "amount", "debit", "credit", "movement", "closing", "balance", "net", "vat", "total", "rate",
  "quantity", "vat_rate", "gross", "paye", "usc", "prsi_ee", "prsi_er", "other", "liability", "paid",
  "derived", "filed", "difference", "adjusted_by", "raised", "settled", "sales", "remuneration",
  "pension", "profit", "cash", "net_assets", "expenses", "days",
]);
function fixRow(r: Row): Row {
  for (const k of Object.keys(r)) {
    const v = r[k];
    if (typeof v === "bigint") r[k] = Number(v);
    else if (NUMERIC_KEYS.has(k) && typeof v === "string") r[k] = Number(v);
    else if (v instanceof Date) r[k] = v.toISOString().slice(0, 10);
  }
  return r;
}
async function q(pg: Client, sql: string, args: unknown[] = []): Promise<Row[]> {
  const res = await pg.queryObject<Row>({ text: sql, args });
  return res.rows.map(fixRow);
}

const int = (v: unknown) => {
  const n = Number(v);
  return v === null || v === undefined || v === "" || !Number.isFinite(n) ? null : Math.trunc(n);
};
const str = (v: unknown) => (v === null || v === undefined || String(v).trim() === "" ? null : String(v).trim());
const money = (v: unknown) => {
  const n = Number(v);
  if (!Number.isFinite(n)) throw new HttpError("Bad amount: " + v);
  return Math.round(n * 100) / 100;
};
const isoDate = (v: unknown) => {
  const s = str(v);
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new HttpError("Bad date: " + v);
  return s;
};

// ------------------------------------------------------------------ reads

async function meta(pg: Client) {
  return {
    years: await q(pg, "select * from zarleybooks.fiscal_years order by year"),
    accounts: await q(pg, "select * from zarleybooks.accounts order by sort, code"),
    parties: await q(pg, "select * from zarleybooks.parties order by name"),
    categories: await q(pg, "select * from zarleybooks.category_map order by category"),
    engagements: await q(pg, "select * from zarleybooks.engagements order by start_date"),
  };
}

async function dashboard(pg: Client) {
  const years = await q(pg, `
    select y.year,
      (select coalesce(sum(amount),0) from zarleybooks.v_pl p where p.fiscal_year=y.year and p.section='income' and p.pl_line='Sales') as sales,
      (select coalesce(sum(case when section='income' then amount else -amount end),0) from zarleybooks.v_pl p where p.fiscal_year=y.year) as profit,
      (select coalesce(sum(amount),0) from zarleybooks.v_pl p where p.fiscal_year=y.year and p.pl_line=$1) as remuneration,
      (select coalesce(sum(amount),0) from zarleybooks.v_pl p where p.fiscal_year=y.year and p.pl_line=$2) as pension,
      (select coalesce(sum(amount),0) from zarleybooks.v_pl p where p.fiscal_year=y.year and p.section='expense') as expenses,
      (select coalesce(sum(amount),0) from zarleybooks.v_bs b where b.fiscal_year=y.year and b.bs_line=$3) as cash,
      (select coalesce(sum(case when section='asset' then amount else -amount end),0) from zarleybooks.v_bs b
         where b.fiscal_year=y.year and b.section in ('asset','liability')) as net_assets,
      (select coalesce(sum(amount),0) from zarleybooks.v_pension v where v.fiscal_year=y.year) as pension_paid
    from zarleybooks.fiscal_years y order by y.year`,
    ["Directors' Remuneration", "Pension costs", "Cash at bank"]);
  for (const r of years) r.pension_paid = Number(r.pension_paid);
  return {
    years,
    engagements: await q(pg, `select e.*, p.name as party_name from zarleybooks.engagements e
      join zarleybooks.parties p on p.id=e.party_id order by e.start_date`),
    totals: (await q(pg, `select
        (select count(*) from zarleybooks.invoices) as invoices,
        (select count(*) from zarleybooks.bank_txns) as bank_txns,
        (select count(*) from zarleybooks.journals) as journals,
        (select count(*) from zarleybooks.documents) as documents`))[0],
  };
}

async function report(pg: Client, body: Body) {
  const years = Array.isArray(body.years) ? body.years.map(int).filter((n) => n !== null) : [];
  if (!years.length) throw new HttpError("Choose at least one year");
  const type = String(body.type || "pl");
  if (type === "pl") {
    return await q(pg, `select fiscal_year, pl_line as line, section, sort, amount from zarleybooks.v_pl
      where fiscal_year = any($1::int[]) order by sort, line`, [years]);
  }
  if (type === "bs") {
    return await q(pg, `select fiscal_year, bs_line as line, section, sort, amount from zarleybooks.v_bs
      where fiscal_year = any($1::int[]) order by sort, line`, [years]);
  }
  if (type === "tb") {
    return await q(pg, `select fiscal_year, account_code, name, type, sort, debit, credit, movement, closing
      from zarleybooks.v_account_year where fiscal_year = any($1::int[])
        and (debit <> 0 or credit <> 0 or (type in ('asset','liability','equity') and closing <> 0))
      order by sort, account_code`, [years]);
  }
  throw new HttpError("Unknown report type");
}

async function lines(pg: Client, body: Body) {
  const where: string[] = [];
  const args: unknown[] = [];
  const add = (cond: string, v: unknown) => {
    args.push(v);
    where.push(cond.replace("?", "$" + args.length));
  };
  if (int(body.year) !== null) add("fiscal_year = ?", int(body.year));
  if (str(body.account)) add("account_code = ?", str(body.account));
  if (str(body.plLine)) add("pl_line = ?", str(body.plLine));
  if (str(body.bsLine)) add("bs_line = ?", str(body.bsLine));
  if (str(body.kind)) add("kind = ?", str(body.kind));
  if (str(body.search)) add("(description ilike ? or memo ilike ?)".replace("?", "$" + (args.length + 1)), "%" + str(body.search) + "%");
  const limit = Math.min(int(body.limit) ?? 500, 2000);
  return await q(pg, `select * from zarleybooks.v_lines ${where.length ? "where " + where.join(" and ") : ""}
    order by date, journal_id, id limit ${limit}`, args);
}

async function journal(pg: Client, body: Body) {
  const id = int(body.id);
  const j = (await q(pg, "select * from zarleybooks.journals where id=$1", [id]))[0];
  if (!j) throw new HttpError("Not found", 404);
  j.lines = await q(pg, `select l.*, a.name as account_name from zarleybooks.journal_lines l
    join zarleybooks.accounts a on a.code=l.account_code where journal_id=$1 order by l.id`, [id]);
  j.bank = await q(pg, "select * from zarleybooks.bank_txns where journal_id=$1", [id]);
  j.invoices = await q(pg, "select * from zarleybooks.invoices where journal_id=$1 or receipt_journal_id=$1", [id]);
  return j;
}

async function bankTxns(pg: Client, body: Body) {
  const where: string[] = [];
  const args: unknown[] = [];
  if (int(body.year) !== null) { args.push(int(body.year)); where.push(`coalesce(j.fiscal_year, extract(year from b.date)::int) = $${args.length}`); }
  if (str(body.account)) { args.push(str(body.account)); where.push(`b.account_code = $${args.length}`); }
  if (str(body.category)) { args.push(str(body.category)); where.push(`b.category = $${args.length}`); }
  if (str(body.search)) { args.push("%" + str(body.search) + "%"); where.push(`(b.details ilike $${args.length} or b.note ilike $${args.length})`); }
  return await q(pg, `select b.*, j.fiscal_year, j.notes as journal_notes,
      (select string_agg(l.account_code, ',') from zarleybooks.journal_lines l
        where l.journal_id = b.journal_id and l.account_code <> b.account_code) as contra
    from zarleybooks.bank_txns b left join zarleybooks.journals j on j.id=b.journal_id
    ${where.length ? "where " + where.join(" and ") : ""} order by b.date, b.id`, args);
}

async function invoices(pg: Client, body: Body) {
  const args: unknown[] = [];
  const where: string[] = [];
  if (int(body.year) !== null) { args.push(int(body.year)); where.push(`i.fiscal_year = $${args.length}`); }
  if (str(body.party)) { args.push(str(body.party)); where.push(`i.party_id = $${args.length}`); }
  return await q(pg, `select i.*, p.name as party_name from zarleybooks.invoices i
    join zarleybooks.parties p on p.id=i.party_id ${where.length ? "where " + where.join(" and ") : ""}
    order by i.invoice_date, i.number`, args);
}

async function payroll(pg: Client) {
  return {
    byYear: await q(pg, "select * from zarleybooks.v_payroll_by_year order by fiscal_year"),
    periods: await q(pg, "select * from zarleybooks.payroll order by period_start"),
  };
}

async function tax(pg: Client) {
  // Liability raised (credits) and settled (debits) on each tax control account, by year.
  const control = await q(pg, `select j.fiscal_year, l.account_code, a.name,
      sum(case when j.kind not in ('year_end_adj','accrual') then l.credit else 0 end) as raised,
      sum(case when j.kind not in ('year_end_adj','accrual') then l.debit else 0 end) as settled,
      sum(case when j.kind = 'year_end_adj' then l.credit - l.debit else 0 end) as adjusted
    from zarleybooks.journal_lines l join zarleybooks.journals j on j.id=l.journal_id
    join zarleybooks.accounts a on a.code=l.account_code
    where l.account_code in (select code from zarleybooks.accounts where bs_line in ('PAYE liabilities','Tax liabilities','Revenue Commissioners'))
    group by 1,2,3 order by 1,2`);
  for (const r of control) r.adjusted = Number(r.adjusted);
  const closing = await q(pg, `select fiscal_year, account_code, closing from zarleybooks.v_account_year
    where account_code in (select code from zarleybooks.accounts where bs_line in ('PAYE liabilities','Tax liabilities','Revenue Commissioners'))
    order by 1,2`);
  return {
    control,
    closing,
    payments: await q(pg, `select j.id as journal_id, j.date, j.fiscal_year, j.description, l.account_code, l.debit as amount
      from zarleybooks.journal_lines l join zarleybooks.journals j on j.id=l.journal_id
      where l.party_id='revenue' and l.debit>0 and j.kind in ('bank','annual_summary','manual','closure')
      order by j.date`),
    returns: await q(pg, "select * from zarleybooks.tax_returns order by fiscal_year, tax_type, period_start"),
  };
}

async function expenses(pg: Client) {
  return await q(pg, `select fiscal_year, pl_line, amount from zarleybooks.v_pl
    where section='expense' and pl_line not in ($1,$2,$3) and amount <> 0 order by fiscal_year, sort`,
    ["Directors' Remuneration", "Pension costs", "Corporation tax"]);
}

async function reconciliation(pg: Client, body: Body) {
  const y = int(body.year);
  const args = y === null ? [] : [y];
  const filter = y === null ? "" : "where fiscal_year = $1";
  return {
    rows: await q(pg, `select * from zarleybooks.v_reconciliation ${filter} order by fiscal_year, statement desc, sort, line`, args),
    adjustments: await q(pg, `select j.fiscal_year, l.account_code, a.name, l.debit, l.credit, l.memo
      from zarleybooks.journal_lines l join zarleybooks.journals j on j.id=l.journal_id
      join zarleybooks.accounts a on a.code=l.account_code
      where j.kind='year_end_adj' and l.account_code <> 'CLR' ${y === null ? "" : "and j.fiscal_year=$1"}
      order by j.fiscal_year, l.id`, args),
    totals: await q(pg, `select * from zarleybooks.filed_figures where is_total ${y === null ? "" : "and fiscal_year=$1"}
      order by fiscal_year, statement, line`, args),
  };
}

async function documents(pg: Client, body: Body) {
  const args: unknown[] = [];
  const where: string[] = [];
  if (int(body.year) !== null) { args.push(int(body.year)); where.push(`fiscal_year = $${args.length}`); }
  if (str(body.type)) { args.push(str(body.type)); where.push(`doc_type = $${args.length}`); }
  if (str(body.search)) { args.push("%" + str(body.search) + "%"); where.push(`(path ilike $${args.length} or description ilike $${args.length})`); }
  return await q(pg, `select * from zarleybooks.documents ${where.length ? "where " + where.join(" and ") : ""}
    order by fiscal_year nulls last, path limit 1000`, args);
}

async function notes(pg: Client, body: Body) {
  const args: unknown[] = [];
  const where: string[] = [];
  if (str(body.topic)) { args.push(str(body.topic)); where.push(`topic = $${args.length}`); }
  if (int(body.year) !== null) { args.push(int(body.year)); where.push(`fiscal_year = $${args.length}`); }
  return await q(pg, `select * from zarleybooks.notes ${where.length ? "where " + where.join(" and ") : ""}
    order by date nulls last, id`, args);
}

// ------------------------------------------------------------------ writes

type LineIn = { account: string; debit?: number; credit?: number; party?: string; memo?: string };

async function fiscalYearFor(pg: Client, date: string, given: unknown) {
  const y = int(given) ?? Number(date.slice(0, 4));
  const ok = await q(pg, "select 1 from zarleybooks.fiscal_years where year=$1", [y]);
  if (!ok.length) throw new HttpError("No fiscal year " + y);
  return y;
}

async function writeLines(pg: Client, jid: number, linesIn: LineIn[]) {
  if (!Array.isArray(linesIn) || linesIn.length < 2) throw new HttpError("A journal needs at least two lines");
  let bal = 0;
  for (const l of linesIn) {
    const d = money(l.debit ?? 0), c = money(l.credit ?? 0);
    if (d < 0 || c < 0 || (d > 0 && c > 0) || (d === 0 && c === 0)) throw new HttpError("Each line needs a debit or a credit");
    bal += Math.round(d * 100) - Math.round(c * 100);
    await pg.queryObject({
      text: `insert into zarleybooks.journal_lines (journal_id, account_code, debit, credit, party_id, memo)
             values ($1,$2,$3,$4,$5,$6)`,
      args: [jid, String(l.account), d, c, str(l.party), str(l.memo)],
    });
  }
  if (bal !== 0) throw new HttpError("Debits and credits must be equal");
}

async function requireManual(pg: Client, table: string, id: number) {
  const r = await q(pg, `select source from zarleybooks.${table} where id=$1`, [id]);
  if (!r.length) throw new HttpError("Not found", 404);
  if (r[0].source !== "manual") throw new HttpError("Imported records can't be changed here, only their notes", 403);
}

async function saveJournal(pg: Client, body: Body) {
  const date = isoDate(body.date);
  const fy = await fiscalYearFor(pg, date, body.fiscalYear);
  const kind = body.kind === "closure" ? "closure" : "manual";
  const desc = str(body.description);
  if (!desc) throw new HttpError("Description is required");
  let id = int(body.id);
  if (id !== null) await requireManual(pg, "journals", id);
  const tx = pg.createTransaction("save_journal_" + Date.now());
  await tx.begin();
  try {
    if (id !== null) {
      await tx.queryObject({
        text: `update zarleybooks.journals set date=$2, fiscal_year=$3, kind=$4, description=$5, notes=$6,
               doc_path=$7, updated_at=now() where id=$1`,
        args: [id, date, fy, kind, desc, str(body.notes), str(body.docPath)],
      });
      await tx.queryObject({ text: "delete from zarleybooks.journal_lines where journal_id=$1", args: [id] });
    } else {
      const r = await tx.queryObject<{ id: bigint }>({
        text: `insert into zarleybooks.journals (date, fiscal_year, kind, description, notes, doc_path, source)
               values ($1,$2,$3,$4,$5,$6,'manual') returning id`,
        args: [date, fy, kind, desc, str(body.notes), str(body.docPath)],
      });
      id = Number(r.rows[0].id);
    }
    // writeLines uses pg directly; run inside the same session/transaction.
    await writeLines(tx as unknown as Client, id, body.lines as LineIn[]);
    await tx.commit();
    return { id };
  } catch (e) {
    try { await tx.rollback(); } catch { /* ignore */ }
    throw e;
  }
}

async function saveBankTxn(pg: Client, body: Body) {
  const date = isoDate(body.date);
  const fy = await fiscalYearFor(pg, date, body.fiscalYear);
  const amount = money(body.amount);
  if (amount === 0) throw new HttpError("Amount can't be zero");
  const bank = str(body.account), contra = str(body.contraAccount), details = str(body.details);
  if (!bank || !contra || !details) throw new HttpError("Bank account, contra account and details are required");
  const lns: LineIn[] = amount > 0
    ? [{ account: bank, debit: amount }, { account: contra, credit: amount, party: str(body.party) ?? undefined, memo: details }]
    : [{ account: bank, credit: -amount }, { account: contra, debit: -amount, party: str(body.party) ?? undefined, memo: details }];
  let id = int(body.id);
  if (id !== null) await requireManual(pg, "bank_txns", id);
  const tx = pg.createTransaction("save_bank_" + Date.now());
  await tx.begin();
  try {
    let jid: number;
    if (id !== null) {
      const b = await tx.queryObject<{ journal_id: bigint }>({ text: "select journal_id from zarleybooks.bank_txns where id=$1", args: [id] });
      jid = Number(b.rows[0].journal_id);
      await tx.queryObject({
        text: "update zarleybooks.journals set date=$2, fiscal_year=$3, description=$4, notes=$5, updated_at=now() where id=$1",
        args: [jid, date, fy, details, str(body.note)],
      });
      await tx.queryObject({ text: "delete from zarleybooks.journal_lines where journal_id=$1", args: [jid] });
      await tx.queryObject({
        text: "update zarleybooks.bank_txns set account_code=$2, date=$3, details=$4, amount=$5, category=$6, note=$7 where id=$1",
        args: [id, bank, date, details, amount, str(body.category), str(body.note)],
      });
    } else {
      const j = await tx.queryObject<{ id: bigint }>({
        text: `insert into zarleybooks.journals (date, fiscal_year, kind, description, notes, source)
               values ($1,$2,'bank',$3,$4,'manual') returning id`,
        args: [date, fy, details, str(body.note)],
      });
      jid = Number(j.rows[0].id);
      const b = await tx.queryObject<{ id: bigint }>({
        text: `insert into zarleybooks.bank_txns (account_code, date, details, amount, category, note, journal_id, source)
               values ($1,$2,$3,$4,$5,$6,$7,'manual') returning id`,
        args: [bank, date, details, amount, str(body.category), str(body.note), jid],
      });
      id = Number(b.rows[0].id);
    }
    await writeLines(tx as unknown as Client, jid, lns);
    await tx.commit();
    return { id, journalId: jid };
  } catch (e) {
    try { await tx.rollback(); } catch { /* ignore */ }
    throw e;
  }
}

async function deleteJournal(pg: Client, body: Body) {
  const id = int(body.id)!;
  await requireManual(pg, "journals", id);
  await pg.queryObject({ text: "delete from zarleybooks.bank_txns where journal_id=$1 and source='manual'", args: [id] });
  await pg.queryObject({ text: "delete from zarleybooks.journals where id=$1 and source='manual'", args: [id] });
  return { deleted: id };
}

const NOTE_TABLES: Record<string, string> = {
  journals: "notes", invoices: "notes", bank_txns: "note", payroll: "notes", tax_returns: "notes", documents: "description",
};
async function setNotes(pg: Client, body: Body) {
  const table = String(body.table || "");
  const col = NOTE_TABLES[table];
  if (!col) throw new HttpError("Notes can't be set on " + table);
  const key = table === "invoices" ? "number" : "id";
  const id = table === "invoices" ? str(body.id) : int(body.id);
  await pg.queryObject({ text: `update zarleybooks.${table} set ${col}=$2 where ${key}=$1`, args: [id, str(body.notes)] });
  return { ok: true };
}

async function saveNote(pg: Client, body: Body) {
  const title = str(body.title);
  if (!title) throw new HttpError("Title is required");
  const date = str(body.date) ? isoDate(body.date) : null;
  const args = [date, int(body.fiscalYear), str(body.topic) ?? "general", title, str(body.body)];
  const id = int(body.id);
  if (id !== null) {
    await requireManual(pg, "notes", id);
    await pg.queryObject({ text: "update zarleybooks.notes set date=$2, fiscal_year=$3, topic=$4, title=$5, body=$6 where id=$1", args: [id, ...args] });
    return { id };
  }
  const r = await pg.queryObject<{ id: bigint }>({
    text: "insert into zarleybooks.notes (date, fiscal_year, topic, title, body, source) values ($1,$2,$3,$4,$5,'manual') returning id",
    args,
  });
  return { id: Number(r.rows[0].id) };
}

async function deleteNote(pg: Client, body: Body) {
  const id = int(body.id)!;
  await requireManual(pg, "notes", id);
  await pg.queryObject({ text: "delete from zarleybooks.notes where id=$1", args: [id] });
  return { deleted: id };
}

async function rebuildAdjustments(pg: Client) {
  const r = await q(pg, "select zarleybooks.rebuild_year_end_adjustments() as n");
  return { journals: Number(r[0].n) };
}

// ------------------------------------------------------------------ dispatch

const READS: Record<string, (pg: Client, body: Body) => Promise<unknown>> = {
  meta, dashboard, report, lines, journal, bankTxns, invoices, payroll, tax, expenses, reconciliation, documents, notes,
  pension: (pg) => q(pg, "select * from zarleybooks.v_pension order by date"),
};
const WRITES: Record<string, (pg: Client, body: Body) => Promise<unknown>> = {
  saveJournal, saveBankTxn, deleteJournal, setNotes, saveNote, deleteNote, rebuildAdjustments,
};

async function readBody(req: Request): Promise<Body> {
  const text = await req.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

async function handle(req: Request) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const body = await readBody(req);
  const action = String(body.action || "");
  let pg: Client | null = null;
  try {
    if (action === "login") return ok(await login(req, body));
    if (!(await verifyToken(body.token))) return fail("Please sign in", 401);
    if (action === "ping") return ok({ ok: true });
    const fn = READS[action] || WRITES[action];
    if (!fn) return fail("Unknown action: " + action);
    pg = await pgConnect();
    return ok(await fn(pg, body));
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    const msg = e instanceof Error ? e.message : String(e);
    if (status === 500) console.error(action, e);
    return fail(status === 500 && !(e instanceof HttpError) ? "Server error: " + msg : msg, status);
  } finally {
    if (pg) {
      try { await pg.end(); } catch { /* ignore */ }
    }
  }
}

Deno.serve(handle);
