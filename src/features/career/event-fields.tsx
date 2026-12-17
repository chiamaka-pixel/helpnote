import type {Row} from "@/lib/supabase/database";
import {eventTypes,participationStates,organizerStates,registrationStates,formats,priceKinds,participationModes,verificationStates,eventLabel} from "./event-model";
type Event=Row<"career_events">;
type Option={id:string;name:string};
export function EventFields({event,organizations,projects}:{event?:Event;organizations:Option[];projects:Option[]}){
  const e=event;
  const input=(key:keyof Event,label:string,max:number,def="",type="text",required=false)=><label>{label}<input name={key} type={type} required={required} maxLength={max} defaultValue={String(e?.[key]??def)}/></label>;
  const area=(key:keyof Event,label:string,max:number)=><label>{label}<textarea name={key} maxLength={max} rows={4} defaultValue={String(e?.[key]??"")}/></label>;
  const date=(key:keyof Event,label:string)=><label>{label}<input name={key} type="date" defaultValue={String(e?.[key]??"")}/></label>;
  const time=(key:keyof Event,label:string)=><label>{label}<input name={key} type="time" defaultValue={String(e?.[key]??"").slice(0,5)}/></label>;
  const select=(key:keyof Event,label:string,options:readonly string[],fallback:string)=><label>{label}<select name={key} defaultValue={String(e?.[key]??fallback)}>{options.map(o=><option value={o} key={o}>{eventLabel(o)}</option>)}</select></label>;
  const reference=(key:keyof Event,label:string,options:Option[])=><label>{label}<select name={key} defaultValue={String(e?.[key]??"")}><option value="">Not linked</option>{e?.[key]&&!options.some(o=>o.id===e[key])&&<option value={String(e[key])}>Previously linked record</option>}{options.map(o=><option value={o.id} key={o.id}>{o.name}</option>)}</select></label>;
  const amount=(key:keyof Event,label:string)=><label>{label}<input name={key} type="number" min="0" step="0.01" max="9999999999.99" defaultValue={String(e?.[key]??"")}/></label>;
  return <>
    <div className="hn-cs-grid">{input("title","Event name",180,"","text",true)}{select("event_type","Opportunity type",eventTypes,"hackathon")}{reference("organizer_id","Link existing organization",organizations)}{input("organizer_name","Organizer name",200)}
    {select("participation","My participation",participationStates,"discovered")}{select("organizer_status","Organizer status",organizerStates,"unknown")}</div>
    {area("description","Description / theme",8000)}
    <details className="hn-cs-details" open><summary>Dates, location & registration</summary><div className="hn-cs-grid">
      {select("event_format","Format",formats,"unknown")}{input("country","Country",100,"Nigeria")}{input("state_region","State / region",100)}{input("city","City",100,"")}{input("venue","Venue",300)}{input("time_zone","Event time zone",100,"Africa/Lagos")}
      {date("starts_on","Start date")}{time("starts_time","Start time")}{date("ends_on","End date")}{time("ends_time","End time")}
      {date("registration_deadline","Registration / application deadline")}{date("submission_deadline","Submission deadline")}
      {select("registration_status","Registration availability",registrationStates,"unknown")}{date("discovered_on","Discovered on")}{select("verification","Information verification",verificationStates,"unverified")}{date("verified_on","Last verified on")}
      {input("official_url","Official website",1000,"","url")}{input("registration_url","Registration URL",1000,"","url")}{input("source_url","Information source URL",1000,"","url")}
    </div></details>
    <details className="hn-cs-details"><summary>Eligibility, skills & estimates</summary>
      {area("eligibility","Eligibility requirements",6000)}{area("skills_stack","Required skills and technology stack",2000)}{input("tags","Tags (comma separated)",500)}
      <div className="hn-cs-grid">{select("participation_mode","Participation mode",participationModes,"unknown")}{input("team_size","Team size or limits",100)}
      {select("price_kind","Ticket cost status",priceKinds,"unknown")}{input("currency","Currency (NGN by default)",3,"NGN")}{amount("ticket_cost","Ticket amount (optional)")}{amount("transport_cost","Estimated transportation")}{amount("other_cost","Estimated other expenses")}</div>
      {area("confirmation","Registration confirmation / reference",2000)}
    </details>
    <details className="hn-cs-details"><summary>Hackathon, team & submission</summary>
      {reference("project_id","Link existing HelpNote project",projects)}{input("team_name","Team name",180)}
      {area("challenge","Challenge / problem / competition theme",8000)}{area("requirements","Rules, judging and submission requirements",8000)}{area("project_idea","Project idea / proposed solution",8000)}{area("pitch_notes","Pitch and presentation preparation",8000)}
      <div className="hn-cs-grid">{input("repository_url","Repository URL",1000,"","url")}{input("demo_url","Demo URL",1000,"","url")}{input("submission_url","Submission URL",1000,"","url")}</div>
    </details>
    <details className="hn-cs-details"><summary>Notes, outcome & post-event review</summary>
      {area("notes","Personal notes",10000)}{area("resources","Sessions, useful resources and links",8000)}{area("outcome","Outcome (only if known)",5000)}{area("prize_details","Verified prize or funding information",3000)}{area("certificate_details","Certificate details",3000)}{area("review","Experience, lessons, skills and reflections",10000)}{area("next_actions","Next actions and follow-ups",5000)}
    </details>
  </>;
}
export function EventSourceFields({source}:{source?:Row<"career_event_sources">}){
  return <>
    <label>Name<input name="name" maxLength={180} required defaultValue={source?.name??""}/></label>
    <label>Source URL<input name="url" type="url" maxLength={1000} required defaultValue={source?.url??""}/></label>
    <div className="hn-cs-grid"><label>Category<input name="category" maxLength={140} defaultValue={source?.category??""}/></label><label>Geographic focus<input name="region" maxLength={140} defaultValue={source?.region??"Nigeria"}/></label><label>Last checked<input name="last_checked_on" type="date" defaultValue={source?.last_checked_on??""}/></label></div>
    <label>Notes<textarea name="notes" maxLength={6000} defaultValue={source?.notes??""} rows={3}/></label>
  </>;
}
