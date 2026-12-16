import { Banknote, Plus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/feedback";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import { calendarLabel, calendarToday, calendarZone } from "@/features/calendar/calendar-model";
import { projectSession } from "@/features/projects/project-data";
import { isProjectId, type ProjectParams } from "@/features/projects/project-model";
import { WorkspaceForm, type FormField } from "@/features/projects/workspace-form";
import { workspacePage } from "@/features/projects/workspace-model";
import { archiveFinanceEntry, saveFinanceEntry } from "./finance-actions";
import { decimalAmount, financeCurrencies, financeDirections, financeScopes, monthRange, type FinanceScope } from "./finance-model";

const pageSize = 20;
const notices: Record<string, string> = { saved: "Entry saved.", archived: "Entry archived.", restored: "Entry restored." };
const fields: FormField[] = [
  { name: "title", label: "Title", max: 180, required: true },
  { name: "direction", label: "Entry type", options: financeDirections, required: true },
  { name: "amount", label: "Amount", max: 16, required: true },
  { name: "currency", label: "Currency", options: Object.fromEntries(Object.keys(financeCurrencies).map((code) => [code, code])), required: true },
  { name: "entry_date", label: "Date", type: "date", required: true },
  { name: "category", label: "Category", max: 100 },
  { name: "memo", label: "Notes", type: "textarea", max: 4000 },
];

export async function FinanceWorkspace({ scope, query }: { scope: FinanceScope; query: Promise<ProjectParams> }) {
  const [params, session] = await Promise.all([query, projectSession()]);
  if (!session) redirect("/login");
  const href = financeScopes[scope];
  const { data: settings } = await session.client.from("user_settings").select("time_zone").eq("user_id", session.owner).maybeSingle();
  const today = calendarToday(new Date(), calendarZone(settings?.time_zone));
  const range = monthRange(params.month, today);
  const archived = params.view === "archive";
  const page = workspacePage(params.page);
  const start = (page - 1) * pageSize;
  const searchHref = (extras: Record<string, string> = {}) => `${href}?${new URLSearchParams({ month: range.month, ...(archived ? { view: "archive" } : {}), ...extras })}`;
  const itemsQuery = session.client.from("finance_entries").select("*").eq("user_id", session.owner).eq("scope", scope)
    .gte("entry_date", range.from).lte("entry_date", range.through);
  const [result, totals] = await Promise.all([
    (archived ? itemsQuery.not("archived_at", "is", null) : itemsQuery.is("archived_at", null))
      .order("entry_date", { ascending: false }).order("id").range(start, start + pageSize),
    archived ? null : session.client.rpc("finance_month_totals", { p_scope: scope, p_from: range.from, p_through: range.through }),
  ]);
  const entries = result.data?.slice(0, pageSize) ?? [];
  const editId = typeof params.edit === "string" && isProjectId(params.edit) ? params.edit : null;
  const edited = !archived ? entries.find(({ id }) => id === editId) : undefined;
  return <div className="ws-page">
    <PageIntro title={scope === "personal" ? "Personal finance" : "Business finance"}
      description="Record income and expenses and review totals by currency."
      aside={<Link className="hn-button" href={`${href}?month=${range.month}&new=1`}><Plus aria-hidden="true" />New entry</Link>} />
    <form action={href} method="get" className="ws-inline-actions">
      <label htmlFor="finance-month">Month</label>
      <input className="hn-control" id="finance-month" type="month" name="month" defaultValue={range.month} required />
      {archived && <input type="hidden" name="view" value="archive" />}
      <button className="hn-button" data-variant="outline">Show month</button>
      <Link className="hn-button" data-variant={archived ? "ghost" : "secondary"} href={`${href}?month=${range.month}`}>Entries</Link>
      <Link className="hn-button" data-variant={archived ? "secondary" : "ghost"} href={`${href}?month=${range.month}&view=archive`}>Archived</Link>
    </form>
    {typeof params.notice === "string" && notices[params.notice] && <p role="status">{notices[params.notice]}</p>}
    {params.new === "1" || edited ? <WorkspaceForm action={saveFinanceEntry.bind(null, scope, edited?.id ?? crypto.randomUUID(), edited?.updated_at ?? null)}
      fields={fields} initial={edited ? { ...edited, amount: decimalAmount(edited.amount_minor, edited.currency) } :
        { currency: "NGN", direction: "expense", entry_date: today }} heading={edited ? "Edit entry" : "New entry"} submit="Save entry" /> : null}
    {totals?.error && <Alert tone="error" title="Could not load monthly totals." announce="assertive" />}
    {totals?.data && totals.data.length > 0 && <section className="ws-personal-records" aria-label="Monthly totals">
      {totals.data.map(({ currency, income_minor, expense_minor }) => <div className="ws-surface ws-personal-record" key={currency}>
        <h2>{currency} monthly totals</h2>
        <dl className="ws-finance-totals">
          <div><dt>Income</dt><dd>{decimalAmount(income_minor, currency)}</dd></div>
          <div><dt>Expenses</dt><dd>{decimalAmount(expense_minor, currency)}</dd></div>
          <div><dt>Net</dt><dd>{decimalAmount(BigInt(income_minor) - BigInt(expense_minor), currency)}</dd></div>
        </dl>
      </div>)}
    </section>}
    {result.error ? <Alert tone="error" title="Could not load the ledger." announce="assertive" />
      : entries.length ? <ul className="ws-personal-records">{entries.map((entry) => <li className="ws-surface ws-personal-record" key={entry.id}>
        <div className="ws-pane-head"><h2>{entry.title}</h2>
          <strong className="ws-finance-value">{entry.currency} {decimalAmount(entry.amount_minor, entry.currency)}</strong></div>
        <p className="ws-inline-hint">{financeDirections[entry.direction]} · {calendarLabel(entry.entry_date)}{entry.category && <> · {entry.category}</>}</p>
        {entry.memo && <p className="ws-personal-description">{entry.memo}</p>}
        {!archived && <div><Link className="hn-button" data-variant="outline" href={searchHref({ page: String(page), edit: entry.id })}>Edit entry</Link></div>}
        <WorkspaceForm action={archiveFinanceEntry.bind(null, scope, entry.id, entry.updated_at, !archived, range.month)}
          fields={[]} heading="Archive entry" submit={archived ? "Restore entry" : "Archive entry"} />
      </li>)}</ul> : <WorkspaceEmpty icon={Banknote} title={archived ? "No archived entries this month" : "No entries this month"}>
        {archived ? "Archived expenses and income appear here." : "Record an expense or income entry when you’re ready."}
      </WorkspaceEmpty>}
    <nav aria-label="Ledger pages" className="ws-inline-actions">
      {page > 1 && <Link className="hn-button" data-variant="outline" href={searchHref({ page: String(page - 1) })}>Previous page</Link>}
      {(result.data?.length ?? 0) > pageSize && <Link className="hn-button" data-variant="outline" href={searchHref({ page: String(page + 1) })}>Next page</Link>}
    </nav>
  </div>;
}
