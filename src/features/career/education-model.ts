export type RecordKind="terms"|"courses"|"activities"|"placements"|"logbook"|"learning"|"snippets";
export type OptionSet="terms"|"courses"|"placements"|"projects"|"notes"|"tasks"|"applications"|"organizations"|"contacts"|"skills";
export type Field={key:string;label:string;type:"text"|"area"|"date"|"time"|"select"|"ref"|"number"|"url"|"code";max?:number;min?:number;required?:boolean;options?:readonly string[];optionSet?:OptionSet;defaultValue?:string;group?:string;integer?:boolean};
const t=(key:string,label:string,max:number,required=false,defaultValue=""):Field=>({key,label,type:"text",max,required,defaultValue});
const area=(key:string,label:string,max:number,group="Details"):Field=>({key,label,type:"area",max,group});
const date=(key:string,label:string,required=false):Field=>({key,label,type:"date",required});
const time=(key:string,label:string):Field=>({key,label,type:"time"});
const select=(key:string,label:string,options:readonly string[],def:string):Field=>({key,label,type:"select",options,defaultValue:def,required:true});
const ref=(key:string,label:string,optionSet:OptionSet,required=false):Field=>({key,label,type:"ref",optionSet,required});
const n=(key:string,label:string,max:number,integer=false):Field=>({key,label,type:"number",min:0,max,integer});
const url=(key:string,label:string):Field=>({key,label,type:"url",max:1000});
export const recordTitles:Record<RecordKind,string>={terms:"Academic terms",courses:"Courses",activities:"Assignments & study",placements:"SIWES placements",logbook:"SIWES logbook",learning:"Learning & skill reviews",snippets:"Snippets & references"};
export const kinds:RecordKind[]=["terms","courses","activities","placements","logbook","learning","snippets"];
export const educationKinds:RecordKind[]=["terms","courses","activities","placements","logbook"];
export const toolkitKinds:RecordKind[]=["learning","snippets"];
export const fields:Record<RecordKind,Field[]>={
  terms:[t("institution","Institution",180,true,"University of Ibadan"),t("academic_session","Academic session",100,true),t("term_name","Semester / term",100,true),t("level_name","Level",100),date("starts_on","Starts on"),date("ends_on","Ends on"),select("status","Status",["planned","active","completed"],"planned"),area("notes","Notes",6000)],
  courses:[ref("term_id","Academic term","terms",true),t("code","Course code",30,true),t("title","Course title",180,true),t("lecturer","Lecturer",180),n("credits","Credit units (optional)",100,true),area("timetable","Recurring timetable / venue",2000),area("description","Course description and objectives",8000),area("result","Owner-entered result or grade",500),area("resources","Lecture materials and references",8000)],
  activities:[t("title","Title",180,true),select("kind","Activity type",["assignment","exam","class","study","revision","quiz"],"assignment"),ref("course_id","Course","courses"),select("status","Academic status",["planned","in_progress","completed","cancelled"],"planned"),date("scheduled_on","Scheduled date"),date("due_on","Due date"),time("starts_time","Start time"),time("ends_time","End time"),t("time_zone","Time zone",100,false,"Africa/Lagos"),ref("task_id","Link existing task (optional)","tasks"),ref("project_id","Link project","projects"),ref("note_id","Link existing note","notes"),area("instructions","Instructions / revision material",10000),area("result","Result / completed work",4000),area("resources","Resources",8000)],
  placements:[t("title","Placement name",180,true),ref("application_id","Link existing Job Tracker application","applications"),ref("organization_id","Link organization","organizations"),t("organization_name","Organization name if not linked",180),t("institution","University / institution",180,false,"University of Ibadan"),t("role_name","Role / department",180),t("location","Placement location",240),select("status","Placement status",["planned","active","paused","completed","withdrawn"],"planned"),date("starts_on","Training start"),date("ends_on","Training end"),ref("industry_supervisor_id","Industry supervisor","contacts"),ref("university_supervisor_id","University supervisor","contacts"),ref("project_id","Placement project","projects"),area("objectives","Objectives",8000),area("duties","Duties and responsibilities",8000),area("university_requirements","University requirements",8000),area("letters_confirmation","Request, acceptance and confirmation details",8000),area("report_notes","Final report and reflections",10000),area("certificate_details","Certificate or evidence details",3000)],
  logbook:[ref("placement_id","Placement","placements",true),t("title","Entry title",180,true),select("kind","Entry type",["daily","weekly","final"],"daily"),date("entry_date","Date / period start",true),date("period_end","Period end (optional)"),n("hours","Hours (optional)",1000),ref("note_id","Link existing note","notes"),area("activities","Work performed",12000),area("skills_learned","Skills and knowledge learned",6000),area("challenges","Challenges / solutions",6000),area("supervisor_feedback","Actual supervisor feedback (if received)",6000),area("evidence","Evidence / supporting links",8000),area("next_steps","Next steps",6000)],
  learning:[t("title","Learning topic",180,true),select("kind","Learning record type",["roadmap","study_session","exercise","challenge","quiz","resource","skill_review"],"roadmap"),ref("skill_id","Existing professional profile skill","skills"),t("category","Technology / category",140),select("level","Self-assessed level",["unassessed","beginner","intermediate","advanced"],"unassessed"),select("status","Learning status",["planned","in_progress","completed","paused"],"planned"),date("starts_on","Start date"),date("target_on","Target date"),date("practiced_on","Practice date"),n("minutes","Minutes studied (optional)",1440,true),ref("course_id","Course","courses"),ref("project_id","Practice project","projects"),ref("note_id","Existing note","notes"),area("objectives","Objectives / roadmap",8000),area("resources","Resources and links",8000),area("exercise","Exercises or owner-authored quiz questions",12000),area("results","Your answers / results",10000),url("evidence_url","Evidence URL (optional)"),area("review_notes","Review and next steps",8000)],
  snippets:[t("title","Title",180,true),select("kind","Type",["snippet","command","reference"],"snippet"),t("language","Language / technology",100),t("tags","Tags",500),ref("skill_id","Existing professional profile skill","skills"),ref("project_id","Related project","projects"),ref("note_id","Related technical note","notes"),url("source_url","Reference URL"),{key:"code",label:"Code / command (never executed)",type:"code",max:30000,group:"Content"},area("explanation","Explanation and usage notes",8000,"Content")]
};
export const labelValue=(value:string)=>value.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
export const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function validDate(v:string){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||v.startsWith("0000"))return false;
  const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
}
export function hasLikelySecret(value:string){
  return /(?:\bgh[pousr]_[A-Za-z0-9]{20,}|\bgsk_[A-Za-z0-9]{20,}|\bsk-[A-Za-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|postgres(?:ql)?:\/\/[^\s:@/]+:[^\s@/]+@)/i.test(value);
}
export type Values=Record<string,string|number|null>;
export function readEducationForm(kind:RecordKind,form:FormData):Values{
  const data:Values={};
  for(const f of fields[kind]){
    const raw=form.get(f.key);
    const value=typeof raw==="string"?(f.type==="code"?raw:raw.trim()):f.defaultValue??"";
    if(f.required&&!value.trim())throw new Error("Enter "+f.label.toLowerCase()+".");
    if(f.type==="number"){
      if(!value){data[f.key]=null;continue;}
      if(!(f.integer?/^\d+$/:/^\d+(\.\d{1,2})?$/).test(value)||Number(value)>(f.max??1000)||Number(value)<(f.min??0))throw new Error("Check "+f.label.toLowerCase()+".");
      data[f.key]=Number(value);continue;
    }
    if(f.max!==undefined&&value.length>f.max)throw new Error(f.label+" is too long.");
    if(f.type==="date"||f.type==="time"||f.type==="ref"){
      const valid=f.type==="date"?validDate(value):f.type==="time"?/^([01]\d|2[0-3]):[0-5]\d$/.test(value):uuid(value);
      if(value&&!valid)throw new Error("Check "+f.label.toLowerCase()+".");
      data[f.key]=value||null;continue;
    }
    if(f.type==="select"&&!f.options?.includes(value))throw new Error("Choose "+f.label.toLowerCase()+".");
    if(f.type==="url"&&value){
      let u:URL;try{u=new URL(value);}catch{throw new Error("Enter a valid URL.");}
      if(!["http:","https:"].includes(u.protocol)||u.username||u.password)throw new Error("Use an HTTP(S) URL without credentials.");
    }
    data[f.key]=value;
  }
  for(const [from,to] of [["starts_on","ends_on"],["starts_on","target_on"],["entry_date","period_end"],["starts_time","ends_time"]]){
    const a=data[from],b=data[to];if(typeof a==="string"&&typeof b==="string"&&a>b)throw new Error("End date or time cannot precede the start.");
  }
  if(kind==="activities"){
    if((data.starts_time||data.ends_time)&&!data.scheduled_on)throw new Error("Set the scheduled date before entering a time.");
    if(!data.time_zone)data.time_zone="Africa/Lagos";
    try{new Intl.DateTimeFormat("en",{timeZone:String(data.time_zone)}).format(new Date(0));}catch{throw new Error("Enter a valid time zone, e.g. Africa/Lagos.");}
  }
  if(kind==="logbook"&&data.kind==="daily"&&typeof data.hours==="number"&&data.hours>24)throw new Error("Daily hours cannot exceed 24.");
  if(kind==="snippets"&&Object.values(data).some(v=>typeof v==="string"&&hasLikelySecret(v)))throw new Error("Remove private credentials or keys before saving this technical record.");
  return data;
}
export function logbookSummary(rows:{kind:string;hours:number|null}[]){
  const daily=rows.filter(r=>r.kind==="daily"&&r.hours!==null);
  return {dailyEntries:rows.filter(r=>r.kind==="daily").length,knownDailyHours:daily.length?daily.reduce((sum,r)=>sum+Math.round(Number(r.hours)*100),0)/100:null};
}
export function recordName(row:Record<string,unknown>,kind:RecordKind){
  if(kind==="terms")return [row.institution,row.academic_session,row.term_name].filter(Boolean).join(" · ");
  if(kind==="courses")return [row.code,row.title].filter(Boolean).join(" · ");
  return String(row.title??"Untitled");
}
