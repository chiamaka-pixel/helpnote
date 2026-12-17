"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {directorySession} from "./directory-data";
import type {CareerStudioState} from "./profile-actions";
import type {Database} from "@/lib/supabase/database";
import {readEducationForm,uuid,kinds,type RecordKind} from "./education-model";
const href=(kind:RecordKind)=>kind==="learning"||kind==="snippets"?"/career/toolkit":"/career/education";
function refresh(){
  revalidatePath("/career/toolkit");
  revalidatePath("/career/education");
  revalidatePath("/career");
}
export async function saveEducationRecord(kind:RecordKind,id:string,version:string|null,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
  const session=await directorySession(true);
  if(!session||!uuid(id)||!kinds.includes(kind))return {error:"Record unavailable."};
  let values;
  try{values=readEducationForm(kind,form);}catch(error){return {error:error instanceof Error?error.message:"Check your entries."};}
  const {client,owner}=session;
  let response;
  switch(kind){
    case "terms": {
      const table=client.from("education_terms");
      const data=values as unknown as Database["public"]["Tables"]["education_terms"]["Insert"];
      response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
      break;
    }
    case "courses": {
      const table=client.from("education_courses");
      const data=values as unknown as Database["public"]["Tables"]["education_courses"]["Insert"];
      response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
      break;
    }
    case "activities": {
      const table=client.from("education_activities");
      const data=values as unknown as Database["public"]["Tables"]["education_activities"]["Insert"];
      response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
      break;
    }
    case "placements": {
      const table=client.from("education_placements");
      const data=values as unknown as Database["public"]["Tables"]["education_placements"]["Insert"];
      response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
      break;
    }
    case "logbook": {
      const table=client.from("education_logbook");
      const data=values as unknown as Database["public"]["Tables"]["education_logbook"]["Insert"];
      response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
      break;
    }
    case "learning": {
      const table=client.from("developer_learning");
      const data=values as unknown as Database["public"]["Tables"]["developer_learning"]["Insert"];
      response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
      break;
    }
    case "snippets": {
      const table=client.from("developer_snippets");
      const data=values as unknown as Database["public"]["Tables"]["developer_snippets"]["Insert"];
      response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
      break;
    }
    default:return {error:"Unknown record type."};
  }
  if(response.error||(version!==null&&!response.data))return {error:"Could not save. Check for a duplicate, unavailable linked record or newer edit."};
  refresh();
  redirect(href(kind)+"?view="+kind+"&id="+id+"&notice=saved");
}
export async function archiveEducationRecord(kind:RecordKind,id:string,version:string,archive:boolean):Promise<CareerStudioState>{
  const session=await directorySession(true);
  if(!session||!uuid(id)||!kinds.includes(kind))return {error:"Record unavailable."};
  const {client,owner}=session;
  const values={archived_at:archive?new Date().toISOString():null};
  let response;
  switch(kind){
    case "terms":response=await client.from("education_terms").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
    case "courses":response=await client.from("education_courses").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
    case "activities":response=await client.from("education_activities").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
    case "placements":response=await client.from("education_placements").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
    case "logbook":response=await client.from("education_logbook").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
    case "learning":response=await client.from("developer_learning").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
    case "snippets":response=await client.from("developer_snippets").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
    default:return {error:"Unknown record type."};
  }
  if(response.error||!response.data)return {error:"Could not change this record. Refresh and retry."};
  refresh();
  redirect(href(kind)+"?view="+kind+"&archived="+(archive?"0":"1")+"&notice=saved");
}
export async function syncEducationTask(id:string):Promise<CareerStudioState>{
  const session=await directorySession(true);
  if(!session||!uuid(id))return {error:"Activity unavailable."};
  const result=await session.client.rpc("sync_education_activity_task",{p_activity:id});
  if(result.error||!result.data)return {error:"Could not sync the task. Confirm the activity is saved with a date."};
  refresh();
  for(const path of ["/","/tasks","/calendar","/planner","/reminders","/projects"])revalidatePath(path);
  redirect("/career/education?view=activities&id="+id+"&notice=task");
}
