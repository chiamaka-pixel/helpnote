import {randomUUID} from "node:crypto";
import {redirect} from "next/navigation";
import Link from "next/link";
import {PageIntro} from "@/components/workspace/shared";
import {directorySession} from "@/features/career/directory-data";
import {StudioForm,PrintCareerDocument} from "@/features/career/profile-form";
import {uuid,money,todayInLagos,reportRange,collectionState} from "./invoice-model";
import {loadInvoices,loadSnapshot,loadReport,invoiceChoices,paymentChoices,type Invoice,type Snapshot} from "./invoice-data";
import {InvoiceFields,ReportExport} from "./invoice-form";
import {saveInvoice,archiveInvoice,issueInvoice,recordReceipt,linkReceipt,unlinkReceipt,voidInvoice,invoiceReminder} from "./invoice-actions";
import "@/features/career/profile-studio.css";
import "./invoice.css";

export type Params=Record<string,string|string[]|undefined>;
const root="/studio/invoices";
const str=(v:unknown)=>typeof v==="string"?v:"";
const href=(extras:Record<string,string>={})=>root+"?"+new URLSearchParams({view:"invoices",...extras}).toString();
const messages:Record<string,string>={saved:"Invoice record saved.",issued:"Invoice number assigned. Print or share it yourself.",receipt:"Received payment recorded in the business ledger.",linked:"Existing business income linked; no new income was recorded.",unlinked:"Invoice link removed. Original ledger income was retained.",void:"Invoice voided; its number and original contents are preserved.",reminder:"Invoice follow-up task synced."};
function InvoicePaper({row,snapshot,today}:{row:Invoice;snapshot:Snapshot;today:string}){
 return <article className="hn-career-paper hn-invoice-paper" data-template="classic">
  <header><h1>{row.state==="draft"?"Draft invoice":row.state==="void"?"Void invoice":"Invoice"}</h1><p>{row.invoice_number??"Unissued draft"}</p><p>{row.title}</p></header>
  <div className="hn-invoice-parties">
   <section><h2>From</h2><strong>{row.issuer}</strong><p>{row.issuer_details}</p></section>
   <section><h2>Bill to</h2><strong>{row.recipient}</strong><p>{row.recipient_details}</p></section>
  </div>
  <p>Issued: {row.issued_on??"Not issued"} · Due: {row.due_on??"Not specified"}</p>
  <table className="hn-invoice-table"><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>
   {row.items.map((line,i)=><tr key={i}><td>{line.description}</td><td>{line.quantity}</td><td>{money(line.unit_minor,row.currency)}</td><td>{money(line.quantity*line.unit_minor,row.currency)}</td></tr>)}
  </tbody></table>
  <p className="hn-invoice-paper-total"><strong>Total: {money(row.total_minor,row.currency)}</strong></p>
  {row.state==="issued"&&<section><h2>Payment summary · {today}</h2><p>Received: {money(snapshot.paid_minor,row.currency)}</p><p>Outstanding: {money(snapshot.balance_minor,row.currency)}</p><p>{collectionState(row.state,snapshot.paid_minor,snapshot.balance_minor,row.due_on,today)}</p></section>}
  {row.state==="void"&&<p>This invoice is void; no payment is requested by this document.</p>}
  {row.terms&&<section><h2>Payment terms</h2><p>{row.terms}</p></section>}
 </article>;
}
export async function AdvancedFinanceWorkspace({searchParams}:{searchParams:Promise<Params>}){
 const session=await directorySession();
 if(!session)redirect("/login");
 const p=await searchParams,today=todayInLagos();
 const invoices=p.view==="invoices"||uuid(p.id)||p.new==="1";
 const tabs=<nav className="hn-invoice-tabs" aria-label="Finance workspace"><a className="hn-button" data-variant={!invoices?"primary":"outline"} aria-current={!invoices?"page":undefined} href={root}>Finance report</a><a className="hn-button" data-variant={invoices?"primary":"outline"} aria-current={invoices?"page":undefined} href={href()}>Invoices</a><Link className="hn-button" data-variant="outline" href="/studio/finance" prefetch={false}>Business ledger</Link><Link className="hn-button" data-variant="outline" href="/studio/freelance" prefetch={false}>Freelance & clients</Link></nav>;
 if(!invoices){
  const {from,through}=reportRange(str(p.from),str(p.through),today);
  const report=await loadReport(session,from,through,today);
  const rows=report.data??[];
  return <div className="ws-page hn-cs hn-invoice">
   <PageIntro title="Finance & invoicing" description="Track actual business cash flow and open invoices separately." aside={<a className="hn-button" href={href({new:"1"})}>New invoice</a>}/>
   {tabs}
   <form className="ws-surface hn-cs-panel hn-cs-form" action={root}><h2>Cash-flow period</h2><div className="hn-cs-grid"><label>From<input type="date" name="from" defaultValue={from} required/></label><label>Through<input type="date" name="through" defaultValue={through} required/></label></div><button className="hn-button" type="submit">Apply dates</button><p>Cash received and expenses use the selected period. Invoice balances below include all issued invoices, even archived records.</p></form>
   {report.error?<p role="alert">Could not load finance report. Check the local finance migration and preview adapter.</p>:<>
    {!rows.length&&<section className="ws-surface hn-cs-panel"><h2>No business activity yet</h2><p>Record actual income or expenses in Business ledger, or issue an invoice.</p></section>}
    {rows.map(row=><section key={row.currency} className="ws-surface hn-cs-panel">
     <h2>{row.currency} · cash flow {from} to {through}</h2>
     <div className="hn-invoice-metrics">{([["Received income",row.income_minor],["Recorded expenses",row.expense_minor],["Net cash flow",row.net_minor]] as const).map(([name,value])=><div className="hn-cs-record" key={name}><small>{name}</small><strong>{money(value,row.currency)}</strong></div>)}</div>
     <h3>Issued invoice balances · {today}</h3>
     <div className="hn-invoice-metrics">{([["Billed",row.billed_minor],["Linked receipts",row.paid_minor],["Outstanding",row.outstanding_minor],["Overdue",row.overdue_minor]] as const).map(([name,value])=><div className="hn-cs-record" key={name}><small>{name}</small><strong>{money(value,row.currency)}</strong></div>)}</div><p>{row.unpaid_count} outstanding invoice(s), including part payments.</p>
    </section>)}
    {rows.length>0&&<ReportExport rows={rows} from={from} through={through} today={today}/>}
   </>}
   <p className="hn-cs-muted">Amounts in different currencies are kept separate. Invoices are not cash income; the ledger counts payments only when an actual receipt is recorded. Net cash flow is not a tax or accrual-profit calculation.</p>
  </div>;
 }
 const id=uuid(p.id)?p.id:"",isNew=p.new==="1",archived=p.archived==="1",state=str(p.state),q=str(p.q).slice(0,100),page=id?1:Math.min(200,Math.max(1,Math.trunc(Number(str(p.page))||1)));
 const copyId=isNew&&uuid(p.copy)?p.copy:"";
 const [loaded,copied]=await Promise.all([
  isNew?Promise.resolve({data:[],error:null}):loadInvoices(session,{id,archived,state,q,page}),
  copyId?loadInvoices(session,{id:copyId,archived:false,state:"",q:"",page:1}):Promise.resolve({data:[],error:null})
 ]);
 const rows=loaded.data??[],selected=id&&!isNew?rows[0]:undefined,source=copied.data?.[0];
 const snapshotResult=selected?await loadSnapshot(session,selected.id):null;
 const snapshot=snapshotResult?.data??null;
 const canEdit=isNew||Boolean(selected&&!selected.archived_at&&selected.state==="draft");
 const choices=canEdit?await invoiceChoices(session):{engagements:[],quotes:[],error:false};
 const canPay=Boolean(selected&&snapshot&&!selected.archived_at&&selected.state==="issued"&&Number(snapshot.balance_minor)>0);
 const existing=selected&&snapshot&&canPay?await paymentChoices(session,selected,snapshot.balance_minor):{rows:[],error:false};
 const draft:Partial<Invoice>|undefined=selected??(source?{...source,title:source.title.slice(0,166)+" (revision)"}:undefined);
 const filter={archived:archived?"1":"0",state,q};
 const print=Boolean(selected&&p.print==="1");
 return <div className="ws-page hn-cs hn-invoice">
  <PageIntro title="Finance & invoicing" description="Issue itemized invoices, record receipts and track outstanding balances." aside={<a className="hn-button" href={href({new:"1"})}>New invoice</a>}/>
  {tabs}
  {typeof p.notice==="string"&&messages[p.notice]&&<p role="status">{messages[p.notice]}</p>}
  {loaded.error?<section className="ws-surface hn-cs-panel"><p role="alert">Could not load invoices. Check the local migration and preview adapter.</p><a href={href()}>Retry</a></section>:
  print&&selected?<section className="ws-surface hn-cs-panel">
   <div className="ws-inline-actions"><a href={href({id:selected.id})}>Back to invoice</a>{snapshot&&<PrintCareerDocument/>}</div>
   {snapshot?<InvoicePaper row={selected} snapshot={snapshot} today={today}/>:<p role="alert">Receipt balances unavailable; refresh before printing.</p>}
  </section>:
  isNew||selected?<section className="ws-surface hn-cs-panel">
   <div className="hn-invoice-heading"><h2>{selected?.invoice_number??(selected?selected.title:"New invoice draft")}</h2><a className="hn-button" data-variant="outline" href={href(filter)}>Back to invoices</a></div>
   {selected&&<p>{selected.title} · {snapshot?collectionState(selected.state,snapshot.paid_minor,snapshot.balance_minor,selected.due_on,today):selected.state}{selected.archived_at?" · Archived":""}</p>}
   {copyId&&(!source||copied.error)?<p role="alert">Source invoice unavailable. <a href={href({new:"1"})}>Create a blank invoice</a>.</p>:
    canEdit&&choices.error?<p role="alert">Engagement or quotation options could not be loaded. Reload before saving.</p>:
    canEdit?<StudioForm key={selected?.updated_at??copyId??"new"} action={saveInvoice.bind(null,selected?.id??randomUUID(),selected?.updated_at??null)} label="Save invoice draft"><InvoiceFields row={draft} engagements={choices.engagements} quotes={choices.quotes}/></StudioForm>:
    selected?.archived_at?<p>Restore this invoice to make changes. Archiving does not remove any receipts or outstanding balances.</p>:<p>Issued invoice contents are read-only. Create a revised draft when the agreed terms change.</p>}
   {selected&&<div className="hn-invoice-metrics">
    <div className="hn-cs-record"><small>Total</small><strong>{money(selected.total_minor,selected.currency)}</strong></div>
    {selected.state==="issued"&&<><div className="hn-cs-record"><small>Actual receipts</small><strong>{snapshot?money(snapshot.paid_minor,selected.currency):"Unavailable"}</strong></div><div className="hn-cs-record"><small>Outstanding</small><strong>{snapshot?money(snapshot.balance_minor,selected.currency):"Unavailable"}</strong></div></>}
   </div>}
   {selected&&<div className="ws-inline-actions"><a className="hn-button" data-variant="outline" href={href({id:selected.id,print:"1"})}>Preview / print PDF</a><a className="hn-button" data-variant="outline" href={href({new:"1",copy:selected.id})}>Create revised draft</a>{uuid(selected.engagement_id)&&<a className="hn-button" data-variant="outline" href={"/studio/freelance?view=engagements&id="+selected.engagement_id}>Open engagement</a>}</div>}
   {selected&&!selected.archived_at&&selected.state==="draft"&&<section className="hn-cs-record">
    <h3>Issue saved invoice</h3><p>Save edits before issuing. Assigns a permanent invoice number, locks the content and does not send it automatically.</p>
    <StudioForm action={issueInvoice.bind(null,selected.id,selected.updated_at)} label="Issue invoice"><label>Issue date<input type="date" name="issued_on" defaultValue={today} required/></label></StudioForm>
   </section>}
   {selected&&selected.state==="issued"&&!snapshot&&<p role="alert">Could not load payment balances. Payment controls are unavailable until they can be verified.</p>}
   {selected&&canPay&&snapshot&&<section className="hn-cs-record">
    <h3>Record received payment</h3><p>Use this only for money you actually received and have not entered in the ledger. It creates one business income entry.</p>
    <StudioForm action={recordReceipt.bind(null,selected.id,randomUUID())} label="Record received amount"><div className="hn-cs-grid"><label>Received amount ({selected.currency})<input name="amount" inputMode="decimal" maxLength={13} placeholder="0.00" required/></label><label>Actual received date<input type="date" name="received_on" defaultValue={today} required/></label></div><label>Payment reference or memo (optional)<input name="reference" maxLength={300}/></label></StudioForm>
    <h3>Already recorded in Business ledger?</h3><p>Link an existing income instead of entering it again. One ledger transaction can be linked to only one invoice at a time.</p>
    {existing.error?<p role="alert">Could not load existing ledger income.</p>:existing.rows.length===0?<p>No recent eligible income entries for this currency and balance.</p>:
     <StudioForm action={linkReceipt.bind(null,selected.id)} label="Link existing income"><label>Existing business income<select name="entry_id" defaultValue="" required><option disabled value="">Select a transaction</option>{existing.rows.map(e=><option key={e.id} value={e.id}>{e.entry_date} · {e.title} · {money(e.amount_minor,selected.currency)}</option>)}</select></label></StudioForm>}
    {selected.due_on&&<><h3>Due-date follow-up</h3><StudioForm compact action={invoiceReminder.bind(null,selected.id)} label={selected.reminder_task_id?"Sync follow-up task":"Create follow-up task and reminder"}/><Link href="/tasks" prefetch={false}>Open Tasks</Link><p className="hn-cs-muted">Review the task after receiving final payment; task status remains independent.</p></>}
   </section>}
   {selected&&snapshot&&selected.state==="issued"&&<section className="hn-cs-record">
    <h3>Linked receipts ({snapshot.receipt_count})</h3>
    {!snapshot.receipts.length&&<p>No receipts linked.</p>}
    {snapshot.receipt_count>snapshot.receipts.length&&<p>Showing the latest {snapshot.receipts.length} links. The balance includes all receipts.</p>}
    {snapshot.receipts.map(r=><details className="hn-cs-details" key={r.payment_id}>
     <summary>{r.entry_date} · {money(r.amount_minor,r.currency)} · {r.title}</summary>
     {r.memo&&<p className="hn-invoice-memo">{r.memo}</p>}
     <Link href="/studio/finance" prefetch={false}>Open business ledger</Link>
     <p>Unlinking corrects the allocation only. It does not delete or reverse the original income. Review the ledger separately for actual transaction corrections.</p>
     <StudioForm action={unlinkReceipt.bind(null,selected.id,r.payment_id)} label="Unlink receipt"><label className="hn-cs-check"><input type="checkbox" name="confirm" value="yes" required/>Keep the ledger income, remove its link to this invoice.</label></StudioForm>
    </details>)}
   </section>}
   {selected&&selected.state==="issued"&&!selected.archived_at&&snapshot&&snapshot.receipt_count===0&&<details className="hn-cs-details"><summary>Void unpaid invoice</summary><p>Voiding preserves the assigned number and original contents. It does not create a refund or cancel an external transaction.</p><StudioForm action={voidInvoice.bind(null,selected.id,selected.updated_at)} label="Void invoice"><label>Reason<textarea name="reason" maxLength={1000} rows={3} required/></label><label className="hn-cs-check"><input type="checkbox" name="confirm" value="yes" required/>Confirm voiding this invoice.</label></StudioForm></details>}
   {selected?.state==="void"&&<p>Void reason: {selected.void_reason}</p>}
   {selected&&<StudioForm compact action={archiveInvoice.bind(null,selected.id,selected.updated_at,!selected.archived_at)} label={selected.archived_at?"Restore invoice":"Archive invoice"}/>}
  </section>:id?<p role="alert">Invoice unavailable.</p>:<>
   <div className="ws-inline-actions"><a className="hn-button" data-variant={!archived?"primary":"outline"} href={href({...filter,archived:"0"})}>Active</a><a className="hn-button" data-variant={archived?"primary":"outline"} href={href({...filter,archived:"1"})}>Archived</a></div>
   <form className="ws-surface hn-cs-panel hn-cs-form" action={root}><input type="hidden" name="view" value="invoices"/><input type="hidden" name="archived" value={archived?"1":"0"}/>
    <div className="hn-cs-grid"><label>Search invoice titles<input type="search" name="q" defaultValue={q} maxLength={100}/></label><label>Invoice state<select name="state" defaultValue={state}><option value="">All states</option><option value="draft">Draft</option><option value="issued">Issued</option><option value="void">Void</option></select></label></div><div className="ws-inline-actions"><button className="hn-button" type="submit">Filter</button><a href={href()}>Clear</a></div>
   </form>
   <section className="ws-surface hn-cs-panel">
    <h2>Invoices</h2>{!rows.length&&<p>No matching invoices. <a href={href({new:"1"})}>Create an invoice draft</a>.</p>}
    {rows.slice(0,20).map(row=><a className="hn-cs-record" key={row.id} href={href({...filter,id:row.id})}><strong>{row.invoice_number?row.invoice_number+" · ":""}{row.title}</strong><small>{row.recipient} · {row.state} · {money(row.total_minor,row.currency)}{row.due_on?" · Due "+row.due_on:""}</small></a>)}
    {(page>1||rows.length>20)&&<nav className="ws-inline-actions" aria-label="Invoice pages">{page>1&&<a href={href({...filter,page:String(page-1)})}>Previous</a>}<span>Page {page}</span>{rows.length>20&&page<200&&<a href={href({...filter,page:String(page+1)})}>Next</a>}</nav>}
   </section>
  </>}
 </div>;
}
