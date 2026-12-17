import "server-only";
import {directorySession} from "@/features/career/directory-data";
import type {Database} from "@/lib/supabase/database";
import {fields,statuses,type Kind,type OptionSet} from "./freelance-model";
export type Session=NonNullable<Awaited<ReturnType<typeof directorySession>>>;
export type Row={id:string;user_id:string;updated_at:string;archived_at:string|null;title:string;status:string}&Record<string,unknown>;
export type Filters={id:string;archived:boolean;q:string;status:string;client:string;engagement:string;page:number};
type Result={data:Row[]|null;error:unknown};
const cast=(r:unknown)=>r as Result;
export async function records({client,owner}:Session,kind:Kind,f:Filters):Promise<Result>{
 const start=f.id?0:(f.page-1)*20;
 const end=start+20;
 const q=f.q.trim().replace(/[%_,()]/g," ").slice(0,100);
 const filterStatus=(statuses[kind] as readonly string[]).includes(f.status)?f.status:"";
 switch(kind){
  case "clients":{
   let a=client.from("freelance_clients").select("*").eq("user_id",owner);
   if(f.id)a=a.eq("id",f.id);else {
    a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
    if(q)a=a.ilike("title","%"+q+"%");
    if(filterStatus)a=a.eq("status",filterStatus as Database["public"]["Tables"]["freelance_clients"]["Row"]["status"]);
   }
   return cast(await a.order("updated_at",{ascending:false}).order("id").range(start,end));
  }
  case "engagements":{
   let a=client.from("freelance_engagements").select("*").eq("user_id",owner);
   if(f.id)a=a.eq("id",f.id);else {
    a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
    if(q)a=a.ilike("title","%"+q+"%");
    if(filterStatus)a=a.eq("status",filterStatus as Database["public"]["Tables"]["freelance_engagements"]["Row"]["status"]);
    if(f.client)a=a.eq("client_id",f.client);
   }
   return cast(await a.order("updated_at",{ascending:false}).order("id").range(start,end));
  }
  case "documents":{
   let a=client.from("freelance_documents").select("*").eq("user_id",owner);
   if(f.id)a=a.eq("id",f.id);else {
    a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
    if(q)a=a.ilike("title","%"+q+"%");
    if(filterStatus)a=a.eq("status",filterStatus as Database["public"]["Tables"]["freelance_documents"]["Row"]["status"]);
    if(f.engagement)a=a.eq("engagement_id",f.engagement);
   }
   return cast(await a.order("updated_at",{ascending:false}).order("id").range(start,end));
  }
  case "activities":{
   let a=client.from("freelance_activities").select("*").eq("user_id",owner);
   if(f.id)a=a.eq("id",f.id);else {
    a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
    if(q)a=a.ilike("title","%"+q+"%");
    if(filterStatus)a=a.eq("status",filterStatus as Database["public"]["Tables"]["freelance_activities"]["Row"]["status"]);
    if(f.client)a=a.eq("client_id",f.client);
    if(f.engagement)a=a.eq("engagement_id",f.engagement);
   }
   return cast(await a.order("updated_at",{ascending:false}).order("id").range(start,end));
  }
 }
}
type Choice={id:string;label:string;clientId?:string};
export type Options=Partial<Record<OptionSet,Choice[]>>;
type OptionResponse={data:Choice[];error:boolean};
async function choices({client,owner}:Session,set:OptionSet):Promise<OptionResponse>{
 switch(set){
  case "organizations":{const r=await client.from("organizations").select("id,name").eq("user_id",owner).is("archived_at",null).order("name").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.name})),error:Boolean(r.error)};}
  case "contacts":{const r=await client.from("professional_contacts").select("id,name").eq("user_id",owner).is("archived_at",null).order("name").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.name})),error:Boolean(r.error)};}
  case "notes":{const r=await client.from("notes").select("id,title").eq("user_id",owner).order("updated_at",{ascending:false}).limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title})),error:Boolean(r.error)};}
  case "projects":{const r=await client.from("projects").select("id,title").eq("user_id",owner).is("archived_at",null).order("title").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title})),error:Boolean(r.error)};}
  case "tasks":{const r=await client.from("tasks").select("id,title,status").eq("user_id",owner).order("updated_at",{ascending:false}).limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title+" · "+x.status})),error:Boolean(r.error)};}
  case "clients":{const r=await client.from("freelance_clients").select("id,title").eq("user_id",owner).is("archived_at",null).order("title").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title})),error:Boolean(r.error)};}
  case "engagements":{const r=await client.from("freelance_engagements").select("id,title,client_id").eq("user_id",owner).is("archived_at",null).order("title").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title,clientId:x.client_id})),error:Boolean(r.error)};}
 }
}
export async function getOptions(session:Session,kind:Kind){
 const sets=[...new Set(fields[kind].flatMap(f=>f.optionSet?[f.optionSet]:[]))];
 if((kind==="documents"||kind==="activities")&&!sets.includes("clients"))sets.push("clients");
 const loaded=await Promise.all(sets.map(async set=>({set,...await choices(session,set)})));
 const options:Options={};
 for(const result of loaded)options[result.set]=result.data;
 if(options.engagements)options.engagements=options.engagements.map(e=>({...e,label:e.label+(options.clients?.find(c=>c.id===e.clientId)?" · "+options.clients.find(c=>c.id===e.clientId)?.label:"")}));
 return {options,error:loaded.some(r=>r.error)};
}
