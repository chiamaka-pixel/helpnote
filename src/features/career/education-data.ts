import "server-only";
import {directorySession} from "./directory-data";
import {fields,uuid,validDate,recordName,type RecordKind,type OptionSet} from "./education-model";
import type {Options} from "./education-fields";
type Session=NonNullable<Awaited<ReturnType<typeof directorySession>>>;
export type EducationRow={id:string;user_id:string;updated_at:string;archived_at:string|null}&Record<string,unknown>;
export type Filters={archived:boolean;q:string;page:number;id:string;placement:string;from:string;through:string;exporting:boolean};
type Result={data:EducationRow[]|null;error:unknown};
const cast=(r:unknown)=>r as Result;
export async function loadEducationRecords(session:Session,kind:RecordKind,f:Filters):Promise<Result>{
  const {client,owner}=session;
  const start=f.exporting?0:(f.page-1)*20;
  const end=f.exporting?250:start+20;
  const q=f.q.trim().replace(/[%_,()]/g," ").slice(0,100);
  switch(kind){
    case "terms":{
      let a=client.from("education_terms").select("*").eq("user_id",owner);
      if(f.id)a=a.eq("id",f.id);else a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
      if(q&&!f.id)a=a.ilike("academic_session","%"+q+"%");
      return cast(await a.order("created_at",{ascending:false}).range(start,end));
    }
    case "courses":{
      let a=client.from("education_courses").select("*").eq("user_id",owner);
      if(f.id)a=a.eq("id",f.id);else a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
      if(q&&!f.id)a=a.ilike("title","%"+q+"%");
      return cast(await a.order("code").range(start,end));
    }
    case "activities":{
      let a=client.from("education_activities").select("*").eq("user_id",owner);
      if(f.id)a=a.eq("id",f.id);else a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
      if(q&&!f.id)a=a.ilike("title","%"+q+"%");
      return cast(await a.order("due_on",{ascending:true,nullsFirst:false}).order("scheduled_on",{ascending:true,nullsFirst:false}).order("id").range(start,end));
    }
    case "placements":{
      let a=client.from("education_placements").select("*").eq("user_id",owner);
      if(f.id)a=a.eq("id",f.id);else a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
      if(q&&!f.id)a=a.ilike("title","%"+q+"%");
      return cast(await a.order("created_at",{ascending:false}).range(start,end));
    }
    case "logbook":{
      let a=client.from("education_logbook").select("*").eq("user_id",owner);
      if(f.id)a=a.eq("id",f.id);else a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
      if(q&&!f.id&&!f.exporting)a=a.ilike("title","%"+q+"%");
      if(uuid(f.placement)&&!f.id)a=a.eq("placement_id",f.placement);
      if(validDate(f.from)&&!f.id)a=a.gte("entry_date",f.from);
      if(validDate(f.through)&&!f.id)a=a.lte("entry_date",f.through);
      return cast(await a.order("entry_date",{ascending:f.exporting}).order("id").range(start,end));
    }
    case "learning":{
      let a=client.from("developer_learning").select("*").eq("user_id",owner);
      if(f.id)a=a.eq("id",f.id);else a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
      if(q&&!f.id)a=a.ilike("title","%"+q+"%");
      return cast(await a.order("updated_at",{ascending:false}).range(start,end));
    }
    case "snippets":{
      let a=client.from("developer_snippets").select("*").eq("user_id",owner);
      if(f.id)a=a.eq("id",f.id);else a=f.archived?a.not("archived_at","is",null):a.is("archived_at",null);
      if(q&&!f.id)a=a.ilike("title","%"+q+"%");
      return cast(await a.order("title").range(start,end));
    }
  }
}
type Option={id:string;label:string};
type OptionResponse={data:Option[];error:boolean};
async function optionSet({client,owner}:Session,set:OptionSet):Promise<OptionResponse>{
  switch(set){
    case "terms":{const r=await client.from("education_terms").select("*").eq("user_id",owner).is("archived_at",null).order("academic_session",{ascending:false}).limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:recordName({institution:x.institution,academic_session:x.academic_session,term_name:x.term_name},"terms")})),error:Boolean(r.error)};}
    case "courses":{const r=await client.from("education_courses").select("*").eq("user_id",owner).is("archived_at",null).order("code").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:recordName({code:x.code,title:x.title},"courses")})),error:Boolean(r.error)};}
    case "placements":{const r=await client.from("education_placements").select("id,title").eq("user_id",owner).is("archived_at",null).order("title").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title})),error:Boolean(r.error)};}
    case "projects":{const r=await client.from("projects").select("id,title").eq("user_id",owner).is("archived_at",null).order("title").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title})),error:Boolean(r.error)};}
    case "notes":{const r=await client.from("notes").select("id,title").eq("user_id",owner).order("updated_at",{ascending:false}).limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title})),error:Boolean(r.error)};}
    case "tasks":{const r=await client.from("tasks").select("id,title,status").eq("user_id",owner).order("created_at",{ascending:false}).limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title+" · "+x.status})),error:Boolean(r.error)};}
    case "applications":{const r=await client.from("job_applications").select("id,title,company_name").eq("user_id",owner).is("archived_at",null).order("created_at",{ascending:false}).limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title+" · "+x.company_name})),error:Boolean(r.error)};}
    case "organizations":{const r=await client.from("organizations").select("id,name").eq("user_id",owner).is("archived_at",null).order("name").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.name})),error:Boolean(r.error)};}
    case "contacts":{const r=await client.from("professional_contacts").select("id,name").eq("user_id",owner).is("archived_at",null).order("name").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.name})),error:Boolean(r.error)};}
    case "skills":{const r=await client.from("career_profile_items").select("id,title").eq("user_id",owner).eq("kind","skills").is("archived_at",null).order("title").limit(200);return {data:(r.data??[]).map(x=>({id:x.id,label:x.title})),error:Boolean(r.error)};}
  }
}
export async function educationOptions(session:Session,kind:RecordKind){
  const sets=[...new Set(fields[kind].flatMap(f=>f.optionSet?[f.optionSet]:[]))];
  const loaded=await Promise.all(sets.map(async set=>({set,...await optionSet(session,set)})));
  const options:Options={};
  for(const result of loaded)options[result.set]=result.data;
  return {options,error:loaded.some(x=>x.error)};
}
