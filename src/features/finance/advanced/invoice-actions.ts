"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {directorySession} from "@/features/career/directory-data";
import type {CareerStudioState} from "@/features/career/profile-actions";
import {readInvoice,readReceipt,uuid,validDate} from "./invoice-model";
const root="/studio/invoices";
function refresh(){
 for(const href of [root,"/studio/finance","/studio/freelance","/studio","/tasks","/calendar","/planner","/reminders","/"])revalidatePath(href);
}
function finish(id:string,notice:string):never{
 refresh();redirect(root+"?view=invoices&id="+id+"&notice="+notice);
}
export async function saveInvoice(id:string,version:string|null,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
 const session=await directorySession(true);
 if(!session||!uuid(id))return {error:"Invoice unavailable."};
 let values;
 try{values=readInvoice(form);}catch(error){return {error:error instanceof Error?error.message:"Check invoice details."};}
 const table=session.client.from("finance_invoices");
 const r=version===null?await table.upsert({...values,id,user_id:session.owner},{onConflict:"id",ignoreDuplicates:true}):
  await table.update(values).eq("id",id).eq("user_id",session.owner).eq("updated_at",version).eq("state","draft").is("archived_at",null).select("id").maybeSingle();
 if(r.error||(version!==null&&!r.data))return {error:"Could not save. Check linked quotation and engagement, or refresh a newer draft."};
 finish(id,"saved");
}
export async function archiveInvoice(id:string,version:string,archive:boolean):Promise<CareerStudioState>{
 const session=await directorySession(true);
 if(!session||!uuid(id))return {error:"Invoice unavailable."};
 const r=await session.client.from("finance_invoices").update({archived_at:archive?new Date().toISOString():null})
  .eq("id",id).eq("user_id",session.owner).eq("updated_at",version).select("id").maybeSingle();
 if(r.error||!r.data)return {error:"Could not change archive status. Refresh and retry."};
 finish(id,"saved");
}
export async function issueInvoice(id:string,version:string,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
 const session=await directorySession(true);
 const issued=String(form.get("issued_on")??"");
 if(!session||!uuid(id)||!validDate(issued))return {error:"Enter a valid issue date."};
 const r=await session.client.rpc("issue_finance_invoice",{p_invoice:id,p_version:version,p_issued:issued});
 if(r.error||!r.data)return {error:"Could not issue. Confirm the total is positive, dates are valid and the saved draft is current."};
 finish(id,"issued");
}
export async function recordReceipt(id:string,request:string,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
 const session=await directorySession(true);
 if(!session||!uuid(id)||!uuid(request))return {error:"Invoice unavailable."};
 let values;
 try{values=readReceipt(form);}catch(error){return {error:error instanceof Error?error.message:"Check payment details."};}
 const r=await session.client.rpc("record_finance_invoice_payment",{p_invoice:id,p_request:request,p_amount:values.amount,p_received:values.received,p_reference:values.reference});
 if(r.error||!r.data)return {error:"Payment could not be recorded. Check the outstanding balance and refresh before retrying. A successful retry does not create another ledger entry."};
 finish(id,"receipt");
}
export async function linkReceipt(id:string,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
 const session=await directorySession(true);
 const entry=form.get("entry_id");
 if(!session||!uuid(id)||!uuid(entry))return {error:"Choose an existing ledger income."};
 const r=await session.client.rpc("link_finance_invoice_payment",{p_invoice:id,p_entry:entry});
 if(r.error||!r.data)return {error:"Could not link. Use an unallocated, same-currency business income that does not exceed the invoice balance."};
 finish(id,"linked");
}
export async function unlinkReceipt(id:string,payment:string,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
 const session=await directorySession(true);
 if(!session||!uuid(id)||!uuid(payment)||form.get("confirm")!=="yes")return {error:"Confirm that the ledger income should remain but this invoice link should be removed."};
 const r=await session.client.rpc("unlink_finance_invoice_payment",{p_invoice:id,p_payment:payment});
 if(r.error||!r.data)return {error:"Could not unlink the receipt. Refresh and retry."};
 finish(id,"unlinked");
}
export async function voidInvoice(id:string,version:string,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
 const session=await directorySession(true);
 const reason=String(form.get("reason")??"").trim();
 if(!session||!uuid(id)||!reason||reason.length>1000||form.get("confirm")!=="yes")return {error:"Enter a void reason and confirm."};
 const r=await session.client.rpc("void_finance_invoice",{p_invoice:id,p_version:version,p_reason:reason});
 if(r.error||!r.data)return {error:"Could not void. Resolve linked receipts and refresh before trying again."};
 finish(id,"void");
}
export async function invoiceReminder(id:string):Promise<CareerStudioState>{
 const session=await directorySession(true);
 if(!session||!uuid(id))return {error:"Invoice unavailable."};
 const r=await session.client.rpc("sync_finance_invoice_reminder",{p_invoice:id});
 if(r.error||!r.data)return {error:"Could not sync. Save an issued invoice with an outstanding balance and due date."};
 finish(id,"reminder");
}
