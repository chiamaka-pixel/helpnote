import {Suspense} from "react";
import {randomUUID} from "node:crypto";
import Link from "next/link";
import {redirect} from "next/navigation";
import {PageIntro,WorkspaceLoading} from "@/components/workspace/shared";
import {directorySession} from "@/features/career/directory-data";
import {calendarToday} from "@/features/calendar/calendar-model";
import {StudioForm} from "@/features/career/profile-form";
import {validId} from "@/features/career/profile-model";
import {eventTypes,participationStates,formats,priceKinds,registrationStates,eventLabel,choice,eventDateRows,estimateTotal,taskPurposes} from "@/features/career/event-model";
import {EventFields,EventSourceFields} from "@/features/career/event-fields";
import {saveCareerEvent,setCareerEventArchived,syncCareerEventTask,saveEventMember,archiveEventMember,saveEventSource,archiveEventSource} from "@/features/career/event-actions";
import type {Row} from "@/lib/supabase/database";
import "@/features/career/profile-studio.css";
import "@/features/career/events.css";
export const metadata={title:"Tech events & opportunities · HelpNote"};
type Params=Record<string,string|string[]|undefined>;
type Session=NonNullable<Awaited<ReturnType<typeof directorySession>>>;
type Event=Row<"career_events">;
const root="/career/events";
const str=(value:string|string[]|undefined)=>typeof value==="string"?value:"";
const clean=(value:string)=>value.trim().replace(/[%_,()]/g," ").slice(0,100);
function dateLabel(e:Event){
  return e.starts_on?[e.starts_on,e.starts_time?.slice(0,5),e.time_zone].filter(Boolean).join(" · "):"Dates unconfirmed";
}
function EventSummary({e}:{e:Event}){
  const total=estimateTotal([e.ticket_cost,e.transport_cost,e.other_cost]);
  return <div className="hn-event-summary">
    <div className="hn-event-pills"><span>{eventLabel(e.event_type)}</span><span>{eventLabel(e.participation)}</span><span>{e.verification==="owner_verified"?"Owner verified":"Unverified"}</span></div>
    <h2>{e.title}</h2>
    <p>{[e.organizer_name,e.city,e.state_region,e.country].filter(Boolean).join(" · ")||"Organizer and location unknown"}</p>
    <p>{dateLabel(e)} {e.ends_on&&(" – "+e.ends_on+(e.ends_time?" "+e.ends_time.slice(0,5):""))}</p>
    <p>Organizer: {eventLabel(e.organizer_status)} · Registration: {eventLabel(e.registration_status)}</p>
    <p>{e.price_kind==="free"?"Free ticket":e.price_kind==="paid"?(e.ticket_cost===null?"Paid — amount unknown":e.currency+" "+Number(e.ticket_cost).toFixed(2)):"Price unknown"}{total!==null&&" · Known estimated costs: "+e.currency+" "+total.toFixed(2)}</p>
    {e.registration_deadline&&<p>Registration deadline: <strong>{e.registration_deadline}</strong></p>}
    {e.submission_deadline&&<p>Submission deadline: <strong>{e.submission_deadline}</strong></p>}
    <div className="ws-inline-actions">{e.official_url&&<a href={e.official_url} target="_blank" rel="noreferrer" className="hn-button" data-variant="outline">Official website</a>}{e.registration_url&&<a href={e.registration_url} target="_blank" rel="noreferrer" className="hn-button" data-variant="outline">Registration page</a>}{e.source_url&&<a href={e.source_url} target="_blank" rel="noreferrer" className="hn-button" data-variant="outline">Information source</a>}</div>
  </div>;
}
function EventNav({view}:{view:string}){
  return <nav className="ws-inline-actions" aria-label="Event views">
    {[["active","Saved opportunities"],["calendar","Dates & deadlines"],["sources","Discovery sources"],["archived","Archived"]].map(([v,label])=><Link className="hn-button" data-variant={v===view?"primary":"outline"} href={root+"?view="+v} key={v}>{label}</Link>)}
  </nav>;
}
async function Sources({session}:{session:Session}){
  const {data,error}=await session.client.from("career_event_sources").select("*").eq("user_id",session.owner).order("name").limit(150);
  if(error)return <p role="alert">Could not load sources.</p>;
  const starter=[["Google Developer Groups","https://gdg.community.dev/"],["Devpost","https://devpost.com/hackathons"],["Meetup","https://www.meetup.com/"],["Eventbrite","https://www.eventbrite.com/"]];
  return <div className="hn-event-detail-grid">
    <section className="ws-surface hn-cs-panel"><h2>Discovery websites</h2><p className="hn-cs-muted">Starting points only. Check the official organizer for dates, registration, eligibility and prizes. HelpNote does not automatically fetch listings.</p>
      {starter.map(([name,url])=><a key={name} href={url} target="_blank" rel="noreferrer" className="hn-cs-record"><strong>{name}</strong><small>{url}</small></a>)}
    </section>
    <section className="ws-surface hn-cs-panel"><h2>Add a source</h2><StudioForm action={saveEventSource.bind(null,randomUUID(),null)} label="Save source"><EventSourceFields/></StudioForm></section>
    <section className="ws-surface hn-cs-panel hn-event-wide"><h2>My saved sources</h2>
      {!data?.length&&<p>Add Nigerian developer communities, university programmes or official organizers here.</p>}
      {(data??[]).map(s=><details key={s.id} className="hn-cs-details"><summary>{s.name}{s.archived_at?" · Archived":""}</summary><a href={s.url} rel="noreferrer" target="_blank">{s.url}</a>
        {!s.archived_at&&<StudioForm key={s.updated_at} action={saveEventSource.bind(null,s.id,s.updated_at)} label="Save changes"><EventSourceFields source={s}/></StudioForm>}
        <StudioForm compact action={archiveEventSource.bind(null,s.id,s.updated_at,!s.archived_at)} label={s.archived_at?"Restore source":"Archive source"}/>
      </details>)}
    </section>
  </div>;
}
async function Detail({session,id}:{session:Session;id:string}){
  const {client,owner}=session;
  const [event,organizations,projects,contacts,history,members,links]=await Promise.all([
    client.from("career_events").select("*").eq("user_id",owner).eq("id",id).maybeSingle(),
    client.from("organizations").select("id,name").eq("user_id",owner).is("archived_at",null).order("name").limit(200),
    client.from("projects").select("id,title").eq("user_id",owner).is("archived_at",null).order("title").limit(200),
    client.from("professional_contacts").select("id,name,archived_at").eq("user_id",owner).order("name").limit(200),
    client.from("career_event_history").select("*").eq("user_id",owner).eq("event_id",id).order("created_at",{ascending:false}).limit(100),
    client.from("career_event_members").select("*").eq("user_id",owner).eq("event_id",id).order("created_at").limit(100),
    client.from("career_event_tasks").select("*").eq("user_id",owner).eq("event_id",id).limit(3)
  ]);
  if(event.error||organizations.error||projects.error||contacts.error||history.error||members.error||links.error)return <p role="alert">Could not load this event workspace.</p>;
  const e=event.data;
  if(!e)return <p role="alert">This event is unavailable.</p>;
  const taskIds=(links.data??[]).map(l=>l.task_id);
  const taskResults=taskIds.length?await client.from("tasks").select("id,title,status,due_date").eq("user_id",owner).in("id",taskIds):{data:[],error:null};
  if(taskResults.error)return <p role="alert">Could not load existing event tasks. Refresh to retry.</p>;
  const recordTasks=taskResults.data??[];
  return <div className="hn-event-detail-grid">
    <section className="ws-surface hn-cs-panel hn-event-wide"><EventSummary e={e}/>{e.project_id&&<Link className="hn-button" data-variant="outline" href={"/projects/"+e.project_id}>Open linked project</Link>}
      <div className="ws-inline-actions"><StudioForm compact action={setCareerEventArchived.bind(null,e.id,e.updated_at,!e.archived_at)} label={e.archived_at?"Restore event":"Archive event"}/><Link className="hn-button" data-variant="outline" href={root}>Back to events</Link></div>
    </section>
    <section className="ws-surface hn-cs-panel hn-event-wide"><h2>{e.archived_at?"Archived event":"Edit event details"}</h2>
      {e.archived_at?<p>Restore this event to edit it. Existing tasks and relationships remain intact.</p>:<StudioForm key={e.updated_at} action={saveCareerEvent.bind(null,e.id,e.updated_at)} label="Save event changes"><EventFields event={e} organizations={organizations.data??[]} projects={(projects.data??[]).map(p=>({id:p.id,name:p.title}))}/></StudioForm>}
    </section>
    <section className="ws-surface hn-cs-panel"><h2>Calendar & preparation</h2>
      <p className="hn-cs-muted">Create one shared task per deadline. It appears in Tasks, Calendar and Planner. Sync again after saving a changed date; completed tasks and their edits are preserved. Archiving the event does not cancel tasks.</p>
      {taskPurposes.map(purpose=>{
        const date=purpose==="registration"?e.registration_deadline:purpose==="attendance"?e.starts_on:e.submission_deadline;
        const link=links.data?.find(v=>v.purpose===purpose);
        const task=recordTasks.find(v=>v.id===link?.task_id);
        return <div className="hn-cs-record" key={purpose}><strong>{eventLabel(purpose)} · {date??"Not set"}</strong>{task&&<small>{task.title} · {eventLabel(task.status)} · due {task.due_date??"unset"}</small>}
          {!e.archived_at&&date&&<StudioForm compact action={syncCareerEventTask.bind(null,e.id,purpose)} label={link?"Sync existing task":"Create task with reminder"}/>}
          {task&&<Link href="/tasks">Open Tasks</Link>}
        </div>;
      })}
      <Link href="/calendar" className="hn-button" data-variant="outline">Open personal calendar</Link>
    </section>
    <section className="ws-surface hn-cs-panel"><h2>Participation history</h2>
      {(history.data??[]).map(h=><div className="hn-cs-record" key={h.id}><strong>{h.from_status?eventLabel(h.from_status)+" → ":""}{eventLabel(h.to_status)}</strong><small>{h.created_at.slice(0,10)} · {h.created_at.slice(11,19)} UTC</small></div>)}
      {!history.data?.length&&<p>No participation history recorded.</p>}
    </section>
    <section className="ws-surface hn-cs-panel hn-event-wide"><h2>Team & professional contacts</h2><p>Link people you know from the existing professional directory. Contact details stay in their original record.</p>
      {!e.archived_at&&<StudioForm action={saveEventMember.bind(null,e.id)} label="Add or update team member">
        <label>Contact<select name="contact_id" required defaultValue=""><option value="" disabled>Select an existing contact</option>{(contacts.data??[]).filter(c=>!c.archived_at).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Role<input name="team_role" maxLength={180}/></label>
        <label>Responsibilities<textarea name="responsibilities" maxLength={4000} rows={3}/></label>
      </StudioForm>}
      <Link className="hn-button" data-variant="outline" href="/career/people">Manage professional contacts</Link>
      {(members.data??[]).map(m=><div className="hn-cs-record" key={m.id}><strong>{contacts.data?.find(c=>c.id===m.contact_id)?.name??"Linked contact"}{m.archived_at?" · Archived":""}</strong><small>{m.team_role}</small><p className="hn-cs-pre">{m.responsibilities}</p>{!e.archived_at&&<StudioForm compact action={archiveEventMember.bind(null,e.id,m.id,m.updated_at,!m.archived_at)} label={m.archived_at?"Restore member":"Archive member"}/>}</div>)}
    </section>
  </div>;
}
async function Content({searchParams}:{searchParams:Promise<Params>}){
  const session=await directorySession();if(!session)redirect("/login");
  const params=await searchParams;
  const view=["active","archived","calendar","sources"].includes(str(params.view))?str(params.view):"active";
  const today=calendarToday(new Date(),"Africa/Lagos");
  const {client,owner}=session;
  const type=choice(eventTypes,params.type),state=choice(participationStates,params.participation),format=choice(formats,params.format),price=choice(priceKinds,params.price),registration=choice(registrationStates,params.registration);
  const q=clean(str(params.q)),location=clean(str(params.country)),city=clean(str(params.city));
  const window=str(params.window);
  const page=Math.max(1,Math.min(100,Number(str(params.page))||1))|0;
  let query=client.from("career_events").select("*").eq("user_id",owner);
  query=view==="archived"?query.not("archived_at","is",null):query.is("archived_at",null);
  if(type)query=query.eq("event_type",type);
  if(state)query=query.eq("participation",state);
  if(format)query=query.eq("event_format",format);
  if(price)query=query.eq("price_kind",price);
  if(registration)query=query.eq("registration_status",registration);
  if(q)query=query.ilike("title","%"+q+"%");
  if(location)query=query.ilike("country","%"+location+"%");
  if(city)query=query.ilike("city","%"+city+"%");
  if(window==="upcoming")query=query.gte("starts_on",today);
  if(window==="earlier")query=query.lt("starts_on",today);
  if(window==="deadline")query=query.gte("registration_deadline",today);
  if(window==="unscheduled")query=query.is("starts_on",null);
  const isDetail=validId(params.id),isNew=params.new==="1";
  const [result,organizations,projects]=await Promise.all([
    view==="sources"||isDetail||isNew?Promise.resolve({data:[],error:null}):query.order(window==="deadline"?"registration_deadline":"starts_on",{ascending:true,nullsFirst:false}).order("id").range(view==="calendar"?0:(page-1)*20,view==="calendar"?250:page*20),
    isNew?client.from("organizations").select("id,name").eq("user_id",owner).is("archived_at",null).order("name").limit(200):Promise.resolve({data:[],error:null}),
    isNew?client.from("projects").select("id,title").eq("user_id",owner).is("archived_at",null).order("title").limit(200):Promise.resolve({data:[],error:null})
  ]);
  const rows=result.data??[];
  const filters=(p:number)=>{const s=new URLSearchParams();for(const key of ["view","type","participation","format","price","registration","q","country","city","window"])if(typeof params[key]==="string"&&params[key])s.set(key,params[key]);s.set("page",String(p));return root+"?"+s.toString();};
  const filterSelect=(name:string,label:string,options:readonly string[],value:string)=><label>{label}<select name={name} defaultValue={value}><option value="">Any</option>{options.map(o=><option key={o} value={o}>{eventLabel(o)}</option>)}</select></label>;
  return <div className="ws-page hn-cs">
    <PageIntro title="Tech Events & Opportunities" description="Plan hackathons, meetups, programmes and professional development in Nigeria and beyond." aside={<Link className="hn-button" href={root+"?new=1"}>Add event</Link>}/>
    <EventNav view={view}/>
    {params.notice&&<p role="status">{params.notice==="task"?"Task synced. An existing completed task is preserved.": "Changes saved."}</p>}
    {isDetail&&typeof params.id==="string"?<Detail session={session} id={params.id}/>:isNew?<section className="ws-surface hn-cs-panel"><h2>New opportunity</h2><p className="hn-cs-muted">Save an incomplete listing. Unknown dates or costs can remain empty, and saving does not claim attendance.</p>
      {organizations.error||projects.error?<p role="alert">Could not load related records.</p>:<StudioForm action={saveCareerEvent.bind(null,randomUUID(),null)} label="Save opportunity"><EventFields organizations={organizations.data??[]} projects={(projects.data??[]).map(p=>({id:p.id,name:p.title}))}/></StudioForm>}
    </section>:view==="sources"?<Sources session={session}/>:<>
      <form className="ws-surface hn-cs-panel hn-cs-form" action={root}>
        <input type="hidden" name="view" value={view}/>
        <div className="hn-event-filter-grid"><label>Search titles<input type="search" name="q" defaultValue={q} maxLength={100}/></label>
          {filterSelect("type","Type",eventTypes,type??"")}{filterSelect("participation","My status",participationStates,state??"")}{filterSelect("format","Format",formats,format??"")}{filterSelect("price","Ticket cost",priceKinds,price??"")}{filterSelect("registration","Registration",registrationStates,registration??"")}
          <label>Country<input name="country" defaultValue={location} maxLength={100}/></label><label>City<input name="city" defaultValue={city} maxLength={100}/></label>
          <label>Date window<select name="window" defaultValue={window}><option value="">All dates</option><option value="upcoming">Upcoming start dates</option><option value="earlier">Earlier start dates</option><option value="deadline">Upcoming registration deadlines</option><option value="unscheduled">Unscheduled</option></select></label>
        </div><div className="ws-inline-actions"><button className="hn-button" type="submit">Apply filters</button><Link className="hn-button" data-variant="outline" href={root+"?view="+view}>Clear filters</Link></div>
      </form>
      {result.error?<p role="alert">Could not load event records. Refresh and try again.</p>:view==="calendar"?<section className="ws-surface hn-cs-panel"><h2>Event dates and deadlines</h2>
        <p className="hn-cs-muted">Chronological agenda from saved event records ({rows.length>250?"first 250 records":"up to 250 records"}). Sync an individual date into Personal Calendar from its event.</p>
        {eventDateRows(rows.slice(0,250)).map(row=><Link href={root+"?id="+row.id} className="hn-cs-record" key={row.id+row.purpose}><strong>{row.date} · {row.title}</strong><small>{eventLabel(row.purpose)} · Organizer {eventLabel(row.status)}</small></Link>)}
        {!eventDateRows(rows.slice(0,250)).length&&<p>No scheduled dates found.</p>}
        <Link href={root+"?window=unscheduled"}>View unscheduled opportunities</Link>
      </section>:<>
        {!rows.length&&<section className="ws-surface hn-cs-panel"><h2>No matching opportunities</h2><p>Save an event from an external link, or explore discovery sources.</p><Link className="hn-button" href={root+"?view=sources"}>Discovery sources</Link></section>}
        <div className="hn-event-card-grid">{rows.slice(0,20).map(e=><section key={e.id} className="ws-surface hn-cs-panel"><EventSummary e={e}/><Link className="hn-button" href={root+"?id="+e.id}>Open event</Link></section>)}</div>
        {(page>1||rows.length>20)&&<nav className="ws-inline-actions" aria-label="Event pages">{page>1&&<Link href={filters(page-1)}>Previous</Link>}<span>Page {page}</span>{rows.length>20&&page<100&&<Link href={filters(page+1)}>Next</Link>}</nav>}
      </>}
    </>}
  </div>;
}
export default function EventsPage({searchParams}:{searchParams:Promise<Params>}){return <Suspense fallback={<WorkspaceLoading/>}><Content searchParams={searchParams}/></Suspense>;}
