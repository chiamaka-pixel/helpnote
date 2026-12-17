import "server-only";
import {directorySession} from "@/features/career/directory-data";
import type {Database} from "@/lib/supabase/database";
export type Session=NonNullable<Awaited<ReturnType<typeof directorySession>>>;
export type Invoice=Database["public"]["Tables"]["finance_invoices"]["Row"];
export type Snapshot=Database["public"]["Functions"]["finance_invoice_snapshot"]["Returns"];
export type ReportRow=Database["public"]["Functions"]["finance_advanced_report"]["Returns"][number];
export type Choice={id:string;label:string};
export async function loadInvoices({client,owner}:Session,filters:{id:string;archived:boolean;state:string;q:string;page:number}){
 let query=client.from("finance_invoices").select("*").eq("user_id",owner);
 if(filters.id)query=query.eq("id",filters.id);
 else{
  query=filters.archived?query.not("archived_at","is",null):query.is("archived_at",null);
  const q=filters.q.trim().replace(/[%_,()]/g," ").slice(0,100);
  if(q)query=query.ilike("title","%"+q+"%");
  if(filters.state==="draft"||filters.state==="issued"||filters.state==="void")query=query.eq("state",filters.state);
 }
 return query.order("updated_at",{ascending:false}).order("id").range(filters.id?0:(filters.page-1)*20,filters.id?0:filters.page*20);
}
export async function invoiceChoices({client,owner}:Session){
 const [deals,docs]=await Promise.all([
  client.from("freelance_engagements").select("id,title").eq("user_id",owner).is("archived_at",null).order("title").limit(200),
  client.from("freelance_documents").select("id,title,engagement_id,status,kind").eq("user_id",owner).eq("kind","quotation").neq("status","draft").is("archived_at",null).order("title").limit(200)
 ]);
 const engagements=(deals.data??[]).map(e=>({id:e.id,label:e.title}));
 const quotes=(docs.data??[]).map(d=>({id:d.id,label:d.title+" · "+(engagements.find(e=>e.id===d.engagement_id)?.label??"Linked engagement"),engagementId:d.engagement_id}));
 return {engagements,quotes,error:Boolean(deals.error||docs.error)};
}
export async function paymentChoices({client,owner}:Session,invoice:Invoice,balance:string){
 const [ledger,linked]=await Promise.all([
  client.from("finance_entries").select("id,title,amount_minor,entry_date").eq("user_id",owner)
   .eq("scope","business" as Database["public"]["Tables"]["finance_entries"]["Row"]["scope"]).eq("direction","income")
   .eq("currency",invoice.currency as Database["public"]["Tables"]["finance_entries"]["Row"]["currency"]).is("archived_at",null)
   .lte("amount_minor",Number(balance)).order("entry_date",{ascending:false}).limit(200),
  client.from("finance_invoice_payments").select("finance_entry_id").eq("user_id",owner).is("unlinked_at",null).limit(1000)
 ]);
 if(ledger.error||linked.error)return {rows:[],error:true};
 const ids=new Set((linked.data??[]).map(row=>row.finance_entry_id));
 return {rows:(ledger.data??[]).filter(row=>!ids.has(row.id)),error:false};
}
export async function loadSnapshot(session:Session,id:string){
 return session.client.rpc("finance_invoice_snapshot",{p_invoice:id});
}
export async function loadReport(session:Session,from:string,through:string,today:string){
 return session.client.rpc("finance_advanced_report",{p_from:from,p_through:through,p_today:today});
}
