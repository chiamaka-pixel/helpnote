export type Kind="clients"|"engagements"|"documents"|"activities";
export type OptionSet="organizations"|"contacts"|"notes"|"projects"|"clients"|"engagements"|"tasks";
export type Field={key:string;label:string;type:"text"|"area"|"date"|"select"|"ref"|"money";max?:number;required?:boolean;options?:readonly string[];optionSet?:OptionSet;defaultValue?:string;group?:string};
const t=(key:string,label:string,max:number,required=false):Field=>({key,label,type:"text",max,required});
const area=(key:string,label:string,max:number,group="Details"):Field=>({key,label,type:"area",max,group});
const date=(key:string,label:string):Field=>({key,label,type:"date"});
const select=(key:string,label:string,options:readonly string[],def:string):Field=>({key,label,type:"select",options,defaultValue:def,required:true});
const ref=(key:string,label:string,optionSet:OptionSet,required=false):Field=>({key,label,type:"ref",optionSet,required});
const money=(key:string,label:string):Field=>({key,label,type:"money"});
export const kinds:Kind[]=["clients","engagements","documents","activities"];
export const titles:Record<Kind,string>={clients:"Clients",engagements:"Enquiries & engagements",documents:"Proposals & quotations",activities:"Activity & follow-ups"};
export const singular:Record<Kind,string>={clients:"client",engagements:"engagement",documents:"document",activities:"activity"};
export const currencies=["NGN","USD","EUR","GBP"] as const;
export const statuses={
 clients:["prospect","active","past","inactive"],
 engagements:["enquiry","discovery","proposal","negotiation","accepted","in_progress","delivered","completed","paused","declined","cancelled"],
 documents:["draft","sent","accepted","declined","superseded"],
 activities:["planned","done","cancelled"],
} as const;
export const fields:Record<Kind,Field[]>={
 clients:[t("title","Client or prospect label",180,true),select("status","Relationship status",statuses.clients,"prospect"),ref("organization_id","Existing organization","organizations"),ref("contact_id","Existing professional contact","contacts"),t("source","How we connected",300),t("industry","Industry",140),ref("note_id","Link existing note","notes"),area("services","Services of interest",4000),area("notes","Relationship notes",8000)],
 engagements:[t("title","Engagement or enquiry title",180,true),ref("client_id","Client","clients",true),select("status","Commercial stage",statuses.engagements,"enquiry"),select("service_type","Service",["custom_software","website","ecommerce","automation","maintenance","consulting","software_sale","other"],"custom_software"),ref("project_id","Existing project","projects"),ref("note_id","Link existing note","notes"),date("received_on","Enquiry received"),date("starts_on","Expected start"),date("target_on","Target delivery"),date("delivered_on","Actual delivery"),select("currency","Currency",currencies,"NGN"),money("estimate_minor","Estimated value (optional)"),area("brief","Client brief and requirements",12000,"Scope & delivery"),area("scope","Agreed or proposed scope",12000,"Scope & delivery"),area("exclusions","Out of scope",8000,"Scope & delivery"),area("acceptance_criteria","Acceptance criteria",8000,"Scope & delivery"),area("handover","Delivery and handover evidence",8000,"Scope & delivery"),area("support_terms","Support and maintenance terms",6000,"Scope & delivery"),area("next_steps","Next steps",6000)],
 documents:[t("title","Document title",180,true),ref("engagement_id","Engagement","engagements",true),select("kind","Document type",["proposal","quotation","agreement"],"proposal"),t("reference_label","Document reference (optional)",100),t("prepared_by","Prepared by (name or business)",180),t("recipient","Recipient shown on printable document",180,true),date("prepared_on","Prepared date"),date("valid_until","Valid until"),select("currency","Currency",currencies,"NGN"),money("amount_minor","Proposed total (optional)"),area("summary","Purpose and summary",12000,"Document content"),area("deliverables","Scope and deliverables",12000,"Document content"),area("timeline","Timeline",6000,"Document content"),area("payment_terms","Proposed payment terms",6000,"Document content"),area("conditions","Conditions, exclusions and terms",10000,"Document content")],
 activities:[t("title","Activity or follow-up title",180,true),ref("client_id","Client","clients",true),ref("engagement_id","Related engagement for this client","engagements"),select("kind","Activity type",["enquiry","call","email","meeting","follow_up","change_request","delivery","support","feedback"],"follow_up"),select("status","Activity status",statuses.activities,"planned"),date("occurred_on","Date occurred (optional)"),date("due_on","Follow-up due date (optional)"),ref("task_id","Link existing task","tasks"),ref("note_id","Link existing note","notes"),area("details","Conversation, change or delivery details",10000),area("outcome","Outcome and next action",8000)]
};
export const label=(v:string)=>v.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
export const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export const validDate=(value:string)=>{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith("0000"))return false;
 const d=new Date(value+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;
};
export function parseMinor(value:string):number|null{
 if(!value.trim())return null;
 const m=/^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(value.trim());
 if(!m)throw new Error("Enter a non-negative amount with up to two decimal places.");
 const result=Number(m[1])*100+Number((m[2]??"").padEnd(2,"0"));
 if(!Number.isSafeInteger(result)||result>999999999999)throw new Error("Amount exceeds the supported limit.");
 return result;
}
export function minorInput(value:unknown):string{
 if(typeof value!=="number"||!Number.isSafeInteger(value)||value<0)return "";
 return Math.floor(value/100)+"."+String(value%100).padStart(2,"0");
}
export function moneyLabel(value:unknown,currency:unknown):string{
 const text=minorInput(value);
 return text===""?"Not specified":String(currency)+" "+text;
}
export type Values=Record<string,string|number|null>;
export function readFreelanceForm(kind:Kind,form:FormData):Values{
 const data:Values={};
 for(const f of fields[kind]){
  const entry=form.get(f.key);
  const value=typeof entry==="string"?entry.trim():f.defaultValue??"";
  if(f.required&&!value)throw new Error("Enter "+f.label.toLowerCase()+".");
  if(f.max!==undefined&&value.length>f.max)throw new Error(f.label+" is too long.");
  if(f.type==="money"){data[f.key]=parseMinor(value);continue;}
  if(f.type==="date"||f.type==="ref"){
   if(value&&!(f.type==="date"?validDate(value):uuid(value)))throw new Error("Check "+f.label.toLowerCase()+".");
   data[f.key]=value||null;continue;
  }
  if(f.type==="select"&&!f.options?.includes(value))throw new Error("Choose "+f.label.toLowerCase()+".");
  data[f.key]=value;
 }
 for(const [a,b] of [["starts_on","target_on"],["starts_on","delivered_on"],["prepared_on","valid_until"]]){
  const from=data[a],through=data[b];
  if(typeof from==="string"&&typeof through==="string"&&through<from)throw new Error("End date cannot precede the start date.");
 }
 return data;
}
export function documentTransitions(current:string):readonly string[]{
 if(current==="draft")return ["sent","accepted","declined","superseded"];
 if(current==="sent")return ["accepted","declined","superseded"];
 if(current==="accepted"||current==="declined")return ["superseded"];
 return [];
}
export function readDocumentDecision(form:FormData,current:string){
 const status=String(form.get("status")??""),on=String(form.get("status_on")??""),evidence=String(form.get("status_evidence")??"").trim();
 if(!documentTransitions(current).includes(status))throw new Error("Choose an allowed next status.");
 if(on&&!validDate(on))throw new Error("Check the status date.");
 if(!evidence||evidence.length>4000)throw new Error("Enter a brief record of the actual communication or decision.");
 return {status:status as "sent"|"accepted"|"declined"|"superseded",status_on:on||null,status_evidence:evidence};
}
