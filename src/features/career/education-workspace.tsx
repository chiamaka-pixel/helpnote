import {randomUUID} from "node:crypto";
import Link from "next/link";
import {redirect} from "next/navigation";
import {PageIntro} from "@/components/workspace/shared";
import {directorySession} from "./directory-data";
import {StudioForm,PrintCareerDocument} from "./profile-form";
import {LearningFields} from "./education-fields";
import {educationKinds,toolkitKinds,recordTitles,recordName,labelValue,uuid,validDate,logbookSummary,fields,type RecordKind} from "./education-model";
import {loadEducationRecords,educationOptions,type EducationRow,type Filters} from "./education-data";
import {saveEducationRecord,archiveEducationRecord,syncEducationTask} from "./education-actions";
import {SnippetTools} from "./snippet-tools";
import "./profile-studio.css";
import "./education.css";

export type Params=Record<string,string|string[]|undefined>;
const str=(v:string|string[]|undefined)=>typeof v==="string"?v:"";
function details(row:EducationRow,kind:RecordKind){
  if(kind==="terms")return [row.level_name,row.status,row.starts_on,row.ends_on].filter(Boolean).map(String).join(" · ");
  if(kind==="courses")return [row.lecturer,row.credits===null||row.credits===undefined?"":String(row.credits)+" credits",row.result].filter(Boolean).join(" · ");
  if(kind==="logbook")return [row.kind,row.entry_date,row.hours===null||row.hours===undefined?"":String(row.hours)+" h"].filter(Boolean).map(String).join(" · ");
  return [row.kind,row.status,row.scheduled_on,row.due_on,row.starts_on,row.target_on,row.language,row.category].filter(Boolean).map(String).map(labelValue).join(" · ");
}
function LogbookPaper({rows,placement,from,through}:{rows:EducationRow[];placement:string;from:string;through:string}){
  const summary=logbookSummary(rows.map(r=>({kind:String(r.kind),hours:r.hours===null?null:Number(r.hours)})));
  return <article className="hn-career-paper" data-template="classic">
    <header><h1>SIWES training logbook</h1><p>{placement}</p><p>{from} to {through} · Owner-entered record</p></header>
    <p>{summary.dailyEntries} daily entries · {summary.knownDailyHours===null?"Daily hours not entered":summary.knownDailyHours.toFixed(2)+" known daily hours"}</p>
    {rows.map(r=><section key={r.id}><h2>{String(r.entry_date)}{r.period_end?" to "+String(r.period_end):""} · {String(r.title)}</h2><p>{labelValue(String(r.kind))}{r.hours===null?"":" · "+String(r.hours)+" hours"}</p>
      {["activities","skills_learned","challenges","supervisor_feedback","evidence","next_steps"].map(k=>r[k]?<div key={k}><strong>{labelValue(k)}</strong><p>{String(r[k])}</p></div>:null)}
    </section>)}
    {!rows.length&&<p>No active logbook entries in this date range.</p>}
  </article>;
}
export async function EducationWorkspace({searchParams,toolkit=false}:{searchParams:Promise<Params>;toolkit?:boolean}){
  const session=await directorySession();
  if(!session)redirect("/login");
  const p=await searchParams;
  const root=toolkit?"/career/toolkit":"/career/education";
  const kinds=toolkit?toolkitKinds:educationKinds;
  const kind:RecordKind=kinds.find(k=>k===p.view)??(toolkit?"learning":"terms");
  const isNew=p.new==="1";
  const id=uuid(p.id)?p.id:"";
  const archived=p.archived==="1";
  const page=id||p.export==="1"?1:Math.max(1,Math.min(100,Math.trunc(Number(str(p.page))||1)));
  const exporting=kind==="logbook"&&p.export==="1";
  const from=str(p.from),through=str(p.through),placement=str(p.placement);
  const exportOkay=!exporting||(uuid(placement)&&validDate(from)&&validDate(through)&&from<=through&&!archived&&!id);
  const filters:Filters={archived,q:str(p.q).slice(0,100),page,id,placement,from,through,exporting};
  const [{options,error:optionError},records]=await Promise.all([
    educationOptions(session,kind),
    exportOkay&&!isNew?loadEducationRecords(session,kind,filters):Promise.resolve({data:[],error:null})
  ]);
  const rows=records.data??[];
  const selected=id?rows[0]:undefined;
  const title=toolkit?"Developer Toolkit":"Education & SIWES";
  const href=(extra:Record<string,string>={})=>root+"?"+new URLSearchParams({view:kind,...extra}).toString();
  const optionsMissing=(kind==="courses"&&!options.terms?.length)||(kind==="logbook"&&!options.placements?.length);
  const nextParams=(n:number)=>({archived:archived?"1":"0",q:filters.q,placement,from,through,page:String(n)});
  return <div className="ws-page hn-cs">
    <PageIntro title={title} description={toolkit?"Plan learning, review your skills and save technical references.":"Manage university coursework, exams, study sessions, industrial training and logbooks."} aside={<Link className="hn-button" href={href({new:"1"})}>New record</Link>}/>
    <nav className="ws-inline-actions" aria-label={title}>{kinds.map(k=><Link key={k} className="hn-button" data-variant={k===kind?"primary":"outline"} href={root+"?view="+k}>{recordTitles[k]}</Link>)}</nav>
    {p.notice&&<p role="status">{p.notice==="task"?"Shared task synced. Completed tasks remain unchanged.":"Record saved."}</p>}
    {toolkit&&!id&&!isNew&&kind==="learning"&&<section className="ws-surface hn-cs-panel"><h2>Your technology learning library</h2><p>Possible topics: HTML, CSS, JavaScript, TypeScript, Next.js, Python, Django, PostgreSQL, React, Git and deployment. Add only skills and evidence that you actually have. Manage your shared skill identities in <Link href="/career/profile">Professional profile</Link>.</p></section>}
    {(records.error||optionError)?<p role="alert">Could not load the education workspace. Refresh and check the local migration.</p>:exporting?<section className="ws-surface hn-cs-panel">
      <h2>Selected logbook export</h2>
      {!exportOkay?<p role="alert">Choose one placement and a valid start and end date before exporting.</p>:rows.length>250?<p role="alert">More than 250 entries match. Select a smaller period before exporting.</p>:<>
        <p>Only active entries whose entry date is within the selected range are included. Weekly and final reports are not counted again in daily hours. Review all information before sharing.</p>
        <PrintCareerDocument/><LogbookPaper rows={rows} placement={options.placements?.find(x=>x.id===placement)?.label??"Selected placement"} from={from} through={through}/>
      </>}
      <Link href={href()}>Back to logbook</Link>
    </section>:isNew||selected?<section className="ws-surface hn-cs-panel">
      <div className="ws-inline-actions"><h2>{selected?recordName(selected,kind):"New "+recordTitles[kind].toLowerCase()+" record"}</h2><Link href={href()} className="hn-button" data-variant="outline">Back to list</Link></div>
      {kind==="snippets"&&<p className="hn-cs-muted">Code is stored as inert text. Do not save passwords, API keys, private keys or database connection credentials.</p>}
      {optionsMissing&&isNew?<p>Create an {kind==="courses"?"academic term":"active placement"} first. <Link href={"/career/education?view="+(kind==="courses"?"terms":"placements")}>Open required records</Link>.</p>:selected?.archived_at?<p>Restore this record to edit it. Related records are preserved.</p>:<StudioForm key={selected?.updated_at??"new"} action={saveEducationRecord.bind(null,kind,selected?.id??randomUUID(),selected?.updated_at??null)} label="Save record"><LearningFields kind={kind} row={selected} options={options}/></StudioForm>}
      {selected&&kind==="activities"&&<div className="hn-cs-record">
        <h3>Personal Calendar & Tasks</h3>
        <p>{selected.task_id?"A canonical task is linked.":"No shared task linked."} Sync uses the due date first, otherwise the scheduled date. The task&apos;s status remains independently managed. Removing a link does not delete the previous task.</p>
        {!selected.archived_at&&Boolean(selected.due_on||selected.scheduled_on)&&<StudioForm compact action={syncEducationTask.bind(null,selected.id)} label={selected.task_id?"Sync linked task and reminder":"Create task and reminder"}/>}
        <Link href="/calendar">Open personal calendar</Link><Link href="/tasks">Open Tasks</Link>
      </div>}
      {selected&&kind==="snippets"&&<div className="hn-cs-record"><h3>Saved code</h3><pre className="hn-edu-pre">{String(selected.code??"")}</pre><SnippetTools title={String(selected.title)} code={String(selected.code??"")}/></div>}
      {selected&&kind==="placements"&&<div className="ws-inline-actions"><Link className="hn-button" data-variant="outline" href={"/career/education?view=logbook&placement="+selected.id}>View placement logbook</Link><Link href="/career/jobs" className="hn-button" data-variant="outline">Open Job Tracker</Link></div>}
      {selected&&uuid(selected.project_id)&&<Link href={"/projects/"+selected.project_id}>Open related project</Link>}
      {selected&&uuid(selected.note_id)&&<Link href={"/notes?id="+selected.note_id}>Open linked note</Link>}
      {selected&&<StudioForm compact action={archiveEducationRecord.bind(null,kind,selected.id,selected.updated_at,!selected.archived_at)} label={selected.archived_at?"Restore record":"Archive record"}/>}
    </section>:id?<p role="alert">Record unavailable.</p>:<>
      <nav className="ws-inline-actions" aria-label="Record visibility"><Link className="hn-button" data-variant={!archived?"primary":"outline"} href={href()}>Active</Link><Link className="hn-button" data-variant={archived?"primary":"outline"} href={href({archived:"1"})}>Archived</Link></nav>
      <form className="ws-surface hn-cs-panel hn-cs-form" action={root}>
        <input type="hidden" name="view" value={kind}/><input type="hidden" name="archived" value={archived?"1":"0"}/>
        <div className="hn-cs-grid"><label>Search {kind==="terms"?"academic sessions":"titles"}<input type="search" name="q" maxLength={100} defaultValue={filters.q}/></label>
          {kind==="logbook"&&<><label>Placement<select name="placement" defaultValue={placement}><option value="">All active placements</option>{options.placements?.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label><label>From date<input type="date" name="from" defaultValue={from}/></label><label>Through date<input name="through" type="date" defaultValue={through}/></label></>}
        </div>
        <div className="ws-inline-actions"><button className="hn-button" type="submit">Filter</button>{kind==="logbook"&&!archived&&<button className="hn-button" name="export" value="1" data-variant="outline" type="submit">Print selected period</button>}<Link className="hn-button" data-variant="outline" href={href()}>Clear</Link></div>
      </form>
      <section className="ws-surface hn-cs-panel">
        <h2>{recordTitles[kind]}</h2>
        {!rows.length&&<p>No matching records. Add a new record to get started.</p>}
        {rows.slice(0,20).map(row=><Link key={row.id} className="hn-cs-record" href={href({id:row.id,archived:archived?"1":"0"})}><strong>{recordName(row,kind)}</strong><small>{details(row,kind)}</small>
          {fields[kind].filter(f=>f.type==="ref"&&row[f.key]).map(f=>{const name=options[f.optionSet!]?.find(o=>o.id===row[f.key])?.label;return name?<small key={f.key}>{f.label}: {name}</small>:null;})}
        </Link>)}
        {(page>1||rows.length>20)&&<nav className="ws-inline-actions" aria-label="Record pages">{page>1&&<Link href={href(nextParams(page-1))}>Previous</Link>}<span>Page {page}</span>{rows.length>20&&page<100&&<Link href={href(nextParams(page+1))}>Next</Link>}</nav>}
      </section>
    </>}
  </div>;
}
