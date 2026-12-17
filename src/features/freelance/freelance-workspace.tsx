import {randomUUID} from "node:crypto";
import {redirect} from "next/navigation";
import Link from "next/link";
import {PageIntro} from "@/components/workspace/shared";
import {directorySession} from "@/features/career/directory-data";
import {StudioForm,PrintCareerDocument} from "@/features/career/profile-form";
import {kinds,titles,singular,statuses,fields,label,uuid,moneyLabel,documentTransitions,type Kind} from "./freelance-model";
import {records,getOptions,type Row,type Filters} from "./freelance-data";
import {RecordFields} from "./freelance-fields";
import {saveFreelanceRecord,archiveFreelanceRecord,recordDocumentDecision,syncFreelanceActivity} from "./freelance-actions";
import "@/features/career/profile-studio.css";
import "./freelance.css";

export type Params=Record<string,string|string[]|undefined>;
const str=(v:unknown)=>typeof v==="string"?v:"";
const root="/studio/freelance";
const link=(kind:Kind,extra:Record<string,string>={})=>root+"?"+new URLSearchParams({view:kind,...extra}).toString();
const pretty=(v:unknown)=>label(str(v));
function Paper({row}:{row:Row}){
 return <article className="hn-career-paper" data-template="classic">
  <header><p>{pretty(row.kind)}{row.reference_label?" · "+String(row.reference_label):""}</p><h1>{row.title}</h1><p>{row.prepared_by?"Prepared by "+String(row.prepared_by):""}</p><p>Prepared for {String(row.recipient)}</p><p>{row.prepared_on?String(row.prepared_on):"Date not specified"}{row.valid_until?" · Valid through "+String(row.valid_until):""}</p>{row.status==="draft"&&<p><strong>DRAFT — for review</strong></p>}</header>
  {([["summary","Overview"],["deliverables","Scope and deliverables"],["timeline","Timeline"],["payment_terms","Payment terms"],["conditions","Conditions and exclusions"]] as const).map(([key,heading])=>row[key]?<section key={key}><h2>{heading}</h2><p>{String(row[key])}</p></section>:null)}
  <section><h2>Proposed price</h2><p>{moneyLabel(row.amount_minor,row.currency)}</p></section>
 </article>;
}
export async function FreelanceWorkspace({searchParams}:{searchParams:Promise<Params>}){
 const session=await directorySession();
 if(!session)redirect("/login");
 const p=await searchParams;
 const kind:Kind=kinds.find(k=>k===p.view)??"clients";
 const isNew=p.new==="1",id=uuid(p.id)?p.id:"",archived=p.archived==="1",printing=kind==="documents"&&p.print==="1"&&Boolean(id);
 const page=id?1:Math.max(1,Math.min(200,Math.trunc(Number(str(p.page))||1)));
 const client=uuid(p.client)?p.client:"",engagement=uuid(p.engagement)?p.engagement:"";
 const filter:Filters={id,archived,page,q:str(p.q).slice(0,100),status:str(p.status),client,engagement};
 const copyId=isNew&&kind==="documents"&&uuid(p.copy)?p.copy:"";
 const [loaded,{options,error:optionsError},copy]=await Promise.all([
  isNew?Promise.resolve({data:[],error:null}):records(session,kind,filter),
  getOptions(session,kind),
  copyId?records(session,"documents",{...filter,id:copyId,page:1}):Promise.resolve({data:[],error:null}),
 ]);
 const all=loaded.data??[],selected=id&&!isNew?all[0]:undefined;
 const source=copy.data?.[0];
 const prefill:Record<string,unknown>=source?{...source,title:(source.title.slice(0,167)+" (revision)")}:{
  ...(client?{client_id:client}:{}),...(engagement?{engagement_id:engagement}:{}),
 };
 const formRow=selected??prefill;
 const locked=kind==="documents"&&selected&&selected.status!=="draft";
 const missingParent=isNew&&((kind==="engagements"||kind==="activities")&&!options.clients?.length||kind==="documents"&&!options.engagements?.length);
 const nextStatus=selected&&kind==="documents"?documentTransitions(selected.status):[];
 const baseFilters={archived:archived?"1":"0",q:filter.q,status:filter.status,client,engagement};
 const newHref=link(kind,{new:"1",...(client?{client}:{}),...(engagement?{engagement}:{})});
 return <div className="ws-page hn-cs hn-freelance">
  <PageIntro title="Freelance & clients" description="Manage client relationships, enquiries, proposals, delivery and professional follow-ups." aside={<a className="hn-button" href={newHref}>New {singular[kind]}</a>}/>
  <nav className="hn-fl-tabs" aria-label="Freelance sections">{kinds.map(k=><a key={k} className="hn-button" aria-current={k===kind?"page":undefined} data-variant={k===kind?"primary":"outline"} href={link(k)}>{titles[k]}</a>)}</nav>
  {p.notice&&<p role="status">{p.notice==="task"?"Task and reminder synced. Completed tasks were preserved.":p.notice==="decision"?"Document status recorded. Issued content is preserved.":"Record saved."}</p>}
  {loaded.error?<section className="ws-surface hn-cs-panel"><p role="alert">Could not load {titles[kind].toLowerCase()}. Check the local Freelance migration and preview adapter.</p><a href={link(kind)}>Retry</a></section>:
  printing&&selected?<section className="ws-surface hn-cs-panel">
   <div className="ws-inline-actions"><a href={link("documents",{id:selected.id})}>Back to document</a><PrintCareerDocument/></div>
   <p>Review the content before sharing. This is a manually prepared document, not a signature service or invoice.</p>
   <Paper row={selected}/>
  </section>:
  isNew||selected?<section className="ws-surface hn-cs-panel">
   <div className="hn-fl-title"><h2>{selected?selected.title:"New "+singular[kind]}</h2><a className="hn-button" data-variant="outline" href={link(kind,baseFilters)}>Back to list</a></div>
   {selected&&<p className="hn-fl-status">{pretty(selected.status)}{selected.archived_at?" · Archived":""}</p>}
   {copyId&&(!source||copy.error)?<p role="alert">The source document is unavailable. <a href={link("documents",{new:"1"})}>Start a blank draft</a>.</p>:
    selected?.archived_at?<p>Restore this record to edit it. Linked records are preserved.</p>:
    locked?<p>Issued document content is read-only. Record its next status or create a revision.</p>:
    optionsError?<p role="alert">Linked record options could not be loaded. Reload before saving.</p>:
    missingParent?<p>Create a {kind==="documents"?"client engagement":"client"} first. <a href={link(kind==="documents"?"engagements":"clients",{new:"1"})}>Create required record</a>.</p>:
    <StudioForm key={selected?.updated_at??copyId??"new"} action={saveFreelanceRecord.bind(null,kind,selected?.id??randomUUID(),selected?.updated_at??null)} label="Save record"><RecordFields kind={kind} row={formRow} options={options}/></StudioForm>}
   {selected&&kind==="clients"&&<section className="hn-cs-record">
    <h3>Client workspace</h3>
    <div className="ws-inline-actions"><a className="hn-button" data-variant="outline" href={link("engagements",{client:selected.id})}>View engagements</a>{!selected.archived_at&&<a className="hn-button" data-variant="outline" href={link("engagements",{client:selected.id,new:"1"})}>New engagement</a>}<a className="hn-button" data-variant="outline" href={link("activities",{client:selected.id})}>Activity history</a>{!selected.archived_at&&<a className="hn-button" data-variant="outline" href={link("activities",{client:selected.id,new:"1"})}>Add follow-up</a>}</div>
    <Link href="/career/people" prefetch={false}>Manage shared organizations and contacts</Link>
   </section>}
   {selected&&kind==="engagements"&&<section className="hn-cs-record">
    <h3>Delivery & commercial records</h3><p>Estimated value: {moneyLabel(selected.estimate_minor,selected.currency)}. This is not money received.</p>
    <div className="ws-inline-actions"><a className="hn-button" data-variant="outline" href={link("documents",{engagement:selected.id})}>View documents</a>{!selected.archived_at&&<a className="hn-button" data-variant="outline" href={link("documents",{engagement:selected.id,new:"1"})}>New proposal or quote</a>}<a className="hn-button" data-variant="outline" href={link("activities",{engagement:selected.id})}>Activity history</a>{!selected.archived_at&&<a className="hn-button" data-variant="outline" href={link("activities",{engagement:selected.id,client:String(selected.client_id),new:"1"})}>New follow-up</a>}</div>
    {uuid(selected.client_id)&&<a href={link("clients",{id:selected.client_id})}>Open client</a>}
    {uuid(selected.project_id)?<Link href={"/projects/"+selected.project_id} prefetch={false}>Open project, milestones & tasks</Link>:<Link href="/projects/new" prefetch={false}>Create a project, then link it here</Link>}
   </section>}
   {selected&&kind==="documents"&&<section className="hn-cs-record">
    <h3>Document record</h3><p>{pretty(selected.kind)} · {moneyLabel(selected.amount_minor,selected.currency)}</p>
    {Boolean(selected.status_evidence)&&<p className="hn-fl-evidence">{String(selected.status_evidence)}{selected.status_on?" · "+String(selected.status_on):""}</p>}
    <div className="ws-inline-actions"><a className="hn-button" data-variant="outline" href={link("documents",{id:selected.id,print:"1"})}>Preview / print PDF</a><a className="hn-button" data-variant="outline" href={link("documents",{new:"1",copy:selected.id})}>Create revised draft</a></div>
    {uuid(selected.engagement_id)&&<a href={link("engagements",{id:selected.engagement_id})}>Open engagement</a>}
    {!selected.archived_at&&nextStatus.length>0&&<div className="hn-cs-panel hn-fl-decision">
     <h3>Record actual document status</h3><p>Only record a status based on the real client communication. Nothing is sent automatically. Saving a non-draft status locks the current document content.</p>
     <StudioForm action={recordDocumentDecision.bind(null,selected.id,selected.updated_at,selected.status)} label="Record status">
      <div className="hn-cs-grid"><label>Next status<select name="status" required defaultValue=""><option value="" disabled>Select status</option>{nextStatus.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label><label>Communication date (optional)<input type="date" name="status_on"/></label></div>
      <label>Evidence or communication notes<textarea name="status_evidence" rows={3} maxLength={4000} required/></label>
     </StudioForm>
    </div>}
   </section>}
   {selected&&kind==="activities"&&<section className="hn-cs-record">
    <h3>Shared tasks & reminders</h3><p>{selected.task_id?"A canonical task is linked.":"No task linked."} Sync does not overwrite completed tasks, create duplicate tasks or enable a previously disabled reminder.</p>
    {!selected.archived_at&&selected.status==="planned"&&Boolean(selected.due_on)&&<StudioForm compact action={syncFreelanceActivity.bind(null,selected.id)} label={selected.task_id?"Sync task and reminder":"Create task and reminder"}/>}
    <div className="ws-inline-actions"><Link href="/tasks" prefetch={false}>Open Tasks</Link><Link href="/calendar" prefetch={false}>Open Calendar</Link>{uuid(selected.client_id)&&<a href={link("clients",{id:selected.client_id})}>Open client</a>}{uuid(selected.engagement_id)&&<a href={link("engagements",{id:selected.engagement_id})}>Open engagement</a>}</div>
   </section>}
   {selected&&uuid(selected.note_id)&&<Link href={"/notes?id="+selected.note_id} prefetch={false}>Open linked note</Link>}
   {selected&&<StudioForm compact action={archiveFreelanceRecord.bind(null,kind,selected.id,selected.updated_at,!selected.archived_at)} label={selected.archived_at?"Restore record":"Archive record"}/>}
  </section>:id?<p role="alert">Record unavailable.</p>:<>
   <div className="ws-inline-actions"><a className="hn-button" data-variant={!archived?"primary":"outline"} href={link(kind,{...baseFilters,archived:"0"})}>Active</a><a className="hn-button" data-variant={archived?"primary":"outline"} href={link(kind,{...baseFilters,archived:"1"})}>Archived</a></div>
   <form className="ws-surface hn-cs-panel hn-cs-form" action={root}>
    <input type="hidden" name="view" value={kind}/><input type="hidden" name="archived" value={archived?"1":"0"}/>
    <div className="hn-cs-grid"><label>Search titles<input type="search" name="q" maxLength={100} defaultValue={filter.q}/></label><label>Status<select name="status" defaultValue={filter.status}><option value="">All statuses</option>{statuses[kind].map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label>
     {(kind==="engagements"||kind==="activities")&&<label>Client<select name="client" defaultValue={client}><option value="">All clients</option>{client&&!options.clients?.some(c=>c.id===client)&&<option value={client}>Selected client</option>}{options.clients?.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>}
     {(kind==="documents"||kind==="activities")&&<label>Engagement<select name="engagement" defaultValue={engagement}><option value="">All engagements</option>{engagement&&!options.engagements?.some(e=>e.id===engagement)&&<option value={engagement}>Selected engagement</option>}{options.engagements?.map(e=><option key={e.id} value={e.id}>{e.label}</option>)}</select></label>}
    </div><div className="ws-inline-actions"><button className="hn-button" type="submit">Filter</button><a className="hn-button" data-variant="outline" href={link(kind)}>Clear</a></div>
   </form>
   <section className="ws-surface hn-cs-panel">
    <h2>{titles[kind]}</h2>
    {optionsError&&<p role="status">Some linked record labels are unavailable.</p>}
    {!all.length&&<p>No matching records. <a href={newHref}>Add a {singular[kind]}</a> to get started.</p>}
    {all.slice(0,20).map(row=><a key={row.id} className="hn-cs-record hn-fl-row" href={link(kind,{...baseFilters,id:row.id})}><strong>{row.title}</strong><small>{pretty(row.status)}{row.kind?" · "+pretty(row.kind):""}{row.target_on?" · Target "+String(row.target_on):""}{row.due_on?" · Due "+String(row.due_on):""}</small>
     {kind==="engagements"&&<small>Estimate: {moneyLabel(row.estimate_minor,row.currency)}</small>}{kind==="documents"&&<small>Price: {moneyLabel(row.amount_minor,row.currency)}</small>}
     {fields[kind].filter(f=>f.type==="ref"&&row[f.key]).map(f=>{const v=options[f.optionSet!]?.find(o=>o.id===row[f.key]);return v?<small key={f.key}>{f.label}: {v.label}</small>:null;})}
    </a>)}
    {(page>1||all.length>20)&&<nav className="ws-inline-actions" aria-label="Record pages">{page>1&&<a href={link(kind,{...baseFilters,page:String(page-1)})}>Previous</a>}<span>Page {page}</span>{all.length>20&&page<200&&<a href={link(kind,{...baseFilters,page:String(page+1)})}>Next</a>}</nav>}
   </section>
  </>}
 </div>;
}
