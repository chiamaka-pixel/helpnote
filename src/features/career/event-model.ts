export function inputText(form: FormData, key: string, max: number, required=false) {
  const v = form.get(key);
  const value = typeof v === "string" ? v.trim() : "";
  if (value.length > max || (required && !value)) throw new Error(`Check ${key.replaceAll("_"," ")}.`);
  return value;
}
export function validId(value: unknown): value is string {
  return typeof value==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
export function optionalDate(value: string) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Enter a valid date.");
  const d = new Date(value+"T00:00:00Z");
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10)!==value || value.startsWith("0000")) throw new Error("Enter a valid date.");
  return value;
}
export function evidenceUrl(value: string) {
  if (!value) return "";
  let url: URL;
  try { url=new URL(value); } catch { throw new Error("Enter a valid evidence URL."); }
  if (!["http:","https:"].includes(url.protocol) || url.username || url.password) throw new Error("Use a public-format HTTP or HTTPS URL without credentials.");
  return value;
}


export const eventTypes = ["hackathon","conference","meetup","workshop","bootcamp","coding_competition","startup_event","webinar","career_fair","fellowship","mentorship","scholarship","community_programme","other"] as const;
export const participationStates=["discovered","interested","preparing","applied","registered","accepted","waitlisted","attended","not_attended","rejected","cancelled"] as const;
export const organizerStates=["unknown","announced","confirmed","postponed","cancelled","ended"] as const;
export const registrationStates=["unknown","open","closed","application_required","invitation_only"] as const;
export const formats=["unknown","physical","virtual","hybrid"] as const;
export const priceKinds=["unknown","free","paid"] as const;
export const participationModes=["unknown","individual","team","either"] as const;
export const verificationStates=["unverified","owner_verified"] as const;
export const taskPurposes=["registration","attendance","submission"] as const;
export const statuses:Record<string,string>={preparing:"Preparing to apply",not_attended:"Not attended",owner_verified:"Owner verified",application_required:"Application required",invitation_only:"Invitation only",community_programme:"Developer community programme",coding_competition:"Coding competition",startup_event:"Startup event",career_fair:"Career fair",bootcamp:"Bootcamp",hackathon:"Hackathon",registration:"Registration deadline",attendance:"Event date",submission:"Submission deadline"};
export const eventLabel=(s:string)=>statuses[s]??s.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
export function choice<T extends readonly string[]>(values:T,value:unknown):T[number]|undefined{
  return values.find(v=>v===value) as T[number]|undefined;
}
function checked<T extends readonly string[]>(values:T,form:FormData,key:string,fallback:T[number]):T[number]{
  const raw=form.get(key)??fallback;
  const v=choice(values,raw);
  if(!v)throw new Error("Choose a valid "+eventLabel(key).toLowerCase()+".");
  return v;
}
function ref(form:FormData,key:string){
  const value=inputText(form,key,36);
  if(!value)return null;
  if(!validId(value))throw new Error("Choose a valid linked record.");
  return value;
}
function clock(form:FormData,key:string,date:string|null){
  const value=inputText(form,key,5);
  if(!value)return null;
  if(!date||!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))throw new Error("Enter a valid time and its date.");
  return value;
}
export function eventMoney(value:string){
  if(!value.trim())return null;
  if(!/^\d{1,10}(\.\d{1,2})?$/.test(value.trim()))throw new Error("Enter an amount with at most two decimal places.");
  return Number(value);
}
export function readEvent(form:FormData){
  const date=(key:string)=>optionalDate(inputText(form,key,10));
  const starts_on=date("starts_on"),ends_on=date("ends_on");
  const starts_time=clock(form,"starts_time",starts_on),ends_time=clock(form,"ends_time",ends_on);
  if(starts_on&&ends_on&&(starts_on>ends_on||(starts_on===ends_on&&starts_time&&ends_time&&starts_time>ends_time)))throw new Error("The event end cannot precede its start.");
  const verification=checked(verificationStates,form,"verification","unverified");
  const verified_on=date("verified_on");
  if(verification==="owner_verified"&&!verified_on)throw new Error("Set the date you verified the information.");
  const time_zone=inputText(form,"time_zone",100)||"Africa/Lagos";
  try{new Intl.DateTimeFormat("en",{timeZone:time_zone}).format(new Date(0));}catch{throw new Error("Enter a valid time zone, e.g. Africa/Lagos.");}
  const price_kind=checked(priceKinds,form,"price_kind","unknown");
  const ticket_cost=eventMoney(inputText(form,"ticket_cost",20));
  if((price_kind==="unknown"&&ticket_cost!==null)||(price_kind==="free"&&ticket_cost!==null&&ticket_cost!==0)||(price_kind==="paid"&&ticket_cost===0))throw new Error("Ticket amount does not match the selected cost status.");
  const currency=(inputText(form,"currency",3)||"NGN").toUpperCase();
  if(!/^[A-Z]{3}$/.test(currency))throw new Error("Enter a three-letter currency such as NGN.");
  const text=(k:string,max:number)=>inputText(form,k,max);
  const url=(k:string)=>evidenceUrl(text(k,1000));
  return {
    title:inputText(form,"title",180,true),event_type:checked(eventTypes,form,"event_type","hackathon"),
    organizer_id:ref(form,"organizer_id"),organizer_name:text("organizer_name",200),description:text("description",8000),
    official_url:url("official_url"),registration_url:url("registration_url"),source_url:url("source_url"),
    discovered_on:date("discovered_on"),verified_on,verification,
    organizer_status:checked(organizerStates,form,"organizer_status","unknown"),
    participation:checked(participationStates,form,"participation","discovered"),
    registration_status:checked(registrationStates,form,"registration_status","unknown"),
    country:text("country",100),state_region:text("state_region",100),city:text("city",100),venue:text("venue",300),
    event_format:checked(formats,form,"event_format","unknown"),time_zone,starts_on,ends_on,starts_time,ends_time,
    registration_deadline:date("registration_deadline"),submission_deadline:date("submission_deadline"),
    eligibility:text("eligibility",6000),skills_stack:text("skills_stack",2000),tags:text("tags",500),
    participation_mode:checked(participationModes,form,"participation_mode","unknown"),team_size:text("team_size",100),
    price_kind,ticket_cost:price_kind==="free"?0:ticket_cost,
    transport_cost:eventMoney(text("transport_cost",20)),other_cost:eventMoney(text("other_cost",20)),currency,
    confirmation:text("confirmation",2000),project_id:ref(form,"project_id"),team_name:text("team_name",180),
    challenge:text("challenge",8000),requirements:text("requirements",8000),project_idea:text("project_idea",8000),
    pitch_notes:text("pitch_notes",8000),repository_url:url("repository_url"),demo_url:url("demo_url"),submission_url:url("submission_url"),
    outcome:text("outcome",5000),prize_details:text("prize_details",3000),certificate_details:text("certificate_details",3000),
    notes:text("notes",10000),resources:text("resources",8000),review:text("review",10000),next_actions:text("next_actions",5000)
  };
}
export function eventDateRows<T extends {id:string;title:string;starts_on:string|null;registration_deadline:string|null;submission_deadline:string|null;organizer_status:string}>(events:T[]){
  return events.flatMap(e=>[
    {id:e.id,title:e.title,date:e.registration_deadline,purpose:"registration" as const,status:e.organizer_status},
    {id:e.id,title:e.title,date:e.starts_on,purpose:"attendance" as const,status:e.organizer_status},
    {id:e.id,title:e.title,date:e.submission_deadline,purpose:"submission" as const,status:e.organizer_status}
  ].flatMap(row=>row.date?[{...row,date:row.date}]:[])).sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title));
}
export function estimateTotal(values:(number|null)[]){
  if(!values.some(v=>v!==null))return null;
  return values.reduce<number>((sum,v)=>sum+(v===null?0:Math.round(v*100)),0)/100;
}
