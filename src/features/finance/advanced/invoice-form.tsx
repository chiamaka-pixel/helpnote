"use client";
import {useState} from "react";
import {currencies,amountInput,parseAmount,invoiceTotal,money,type InvoiceLine} from "./invoice-model";
import type {Invoice,Choice,ReportRow} from "./invoice-data";
type DraftLine={description:string;quantity:string;price:string};
const blank=():DraftLine=>({description:"",quantity:"1",price:""});
export function InvoiceFields({row,engagements,quotes}:{row?:Partial<Invoice>;engagements:Choice[];quotes:(Choice&{engagementId:string})[]}){
 const [engagement,setEngagement]=useState(row?.engagement_id??"");
 const [quote,setQuote]=useState(row?.source_document_id??"");
 const [currency,setCurrency]=useState(row?.currency??"NGN");
 const [lines,setLines]=useState<DraftLine[]>(()=>row?.items?.length?row.items.map(l=>({description:l.description,quantity:String(l.quantity),price:amountInput(l.unit_minor)})):[blank()]);
 const acceptedQuotes=quotes.filter(q=>q.engagementId===engagement);
 let total:string="Complete the item quantities and prices";
 try{const values:InvoiceLine[]=lines.map(l=>({description:l.description,quantity:Number(l.quantity),unit_minor:parseAmount(l.price)}));total=money(invoiceTotal(values),currency);}catch{/* The server repeats all validation. */}
 function update(index:number,key:keyof DraftLine,value:string){
  setLines(current=>current.map((line,i)=>i===index?{...line,[key]:value}:line));
 }
 return <>
  <div className="hn-cs-grid">
   <label>Invoice title<input name="title" maxLength={180} defaultValue={row?.title??""} required/></label>
   <label>Currency<select name="currency" value={currency} onChange={e=>setCurrency(e.target.value as typeof currency)}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
   <label>Client engagement<select name="engagement_id" value={engagement} onChange={e=>{setEngagement(e.target.value);setQuote("");}}><option value="">Not linked</option>{engagement&&!engagements.some(e=>e.id===engagement)&&<option value={engagement}>Previously linked engagement</option>}{engagements.map(e=><option value={e.id} key={e.id}>{e.label}</option>)}</select></label>
   <label>Related issued quotation<select name="source_document_id" value={quote} onChange={e=>setQuote(e.target.value)}><option value="">Not linked</option>{quote&&!acceptedQuotes.some(q=>q.id===quote)&&<option value={quote}>Previously linked quotation</option>}{acceptedQuotes.map(q=><option value={q.id} key={q.id}>{q.label}</option>)}</select><small>Link for reference; enter and review the actual invoice lines below.</small></label>
   <label>Issued by (name / business)<input name="issuer" defaultValue={row?.issuer??""} maxLength={180} required/></label>
   <label>Bill to<input name="recipient" defaultValue={row?.recipient??""} maxLength={180} required/></label>
   <label>Issuer details for PDF<textarea name="issuer_details" rows={3} defaultValue={row?.issuer_details??""} maxLength={1500}/></label>
   <label>Recipient details for PDF<textarea name="recipient_details" rows={3} defaultValue={row?.recipient_details??""} maxLength={1500}/></label>
   <label>Due date (optional)<input type="date" name="due_on" defaultValue={row?.due_on??""}/></label>
  </div>
  <section className="hn-invoice-lines">
   <h3>Invoice items</h3>
   {lines.map((line,i)=><div className="hn-invoice-line" key={i}>
    <label>Item {i+1}<input name={"description_"+i} value={line.description} onChange={e=>update(i,"description",e.target.value)} required maxLength={400}/></label>
    <label>Quantity<input name={"quantity_"+i} type="number" min={1} max={100000} step={1} value={line.quantity} onChange={e=>update(i,"quantity",e.target.value)} required/></label>
    <label>Unit price ({currency})<input name={"price_"+i} inputMode="decimal" value={line.price} onChange={e=>update(i,"price",e.target.value)} maxLength={13} required placeholder="0.00"/></label>
    <button className="hn-button" type="button" data-variant="outline" disabled={lines.length===1} aria-label={"Remove item "+(i+1)} onClick={()=>setLines(current=>current.filter((_,j)=>j!==i))}>Remove</button>
   </div>)}
   <div className="ws-inline-actions"><button className="hn-button" type="button" data-variant="outline" disabled={lines.length>=20} onClick={()=>setLines(current=>[...current,blank()])}>Add item</button><strong role="status">Total: {total}</strong></div>
  </section>
  <label>Payment terms and instructions (printed)<textarea name="terms" rows={4} defaultValue={row?.terms??""} maxLength={4000}/></label>
  <label>Private notes (not printed)<textarea name="notes" rows={3} defaultValue={row?.notes??""} maxLength={4000}/></label>
 </>;
}
export function ReportExport({rows,from,through,today}:{rows:ReportRow[];from:string;through:string;today:string}){
 function download(){
  const fields=["currency","income_minor","expense_minor","net_minor","billed_minor","paid_minor","outstanding_minor","overdue_minor","unpaid_count"] as const;
  const safe=(value:unknown)=>'"'+String(value??"").replaceAll('"','""')+'"';
  const csv=[["cash_from","cash_through","invoice_as_of",...fields].join(","),...rows.map(row=>[from,through,today,...fields.map(f=>row[f])].map(safe).join(","))].join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download="helpnote-finance-"+from+"-"+through+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <button type="button" className="hn-button" data-variant="outline" disabled={!rows.length} onClick={download}>Download report CSV (minor units)</button>;
}
