"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {directorySession} from "@/features/career/directory-data";
import type {CareerStudioState} from "@/features/career/profile-actions";
import type {Database} from "@/lib/supabase/database";
import {readFreelanceForm,readDocumentDecision,uuid,kinds,type Kind} from "./freelance-model";
const root="/studio/freelance";
function refresh(){
 for(const path of [root,"/studio","/projects","/tasks","/calendar","/","/planner","/reminders"])revalidatePath(path);
}
function target(kind:Kind,id:string,notice="saved"){return root+"?view="+kind+"&id="+id+"&notice="+notice;}
export async function saveFreelanceRecord(kind:Kind,id:string,version:string|null,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
 const session=await directorySession(true);
 if(!session||!uuid(id)||!kinds.includes(kind))return {error:"Record unavailable."};
 let values;
 try{values=readFreelanceForm(kind,form);}catch(error){return {error:error instanceof Error?error.message:"Check your entries."};}
 const {client,owner}=session;
 let response;
 switch(kind){
  case "clients":{
   const table=client.from("freelance_clients");
   const data=values as unknown as Database["public"]["Tables"]["freelance_clients"]["Insert"];
   response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
   break;
  }
  case "engagements":{
   const table=client.from("freelance_engagements");
   const data=values as unknown as Database["public"]["Tables"]["freelance_engagements"]["Insert"];
   response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
   break;
  }
  case "documents":{
   const table=client.from("freelance_documents");
   const data=values as unknown as Database["public"]["Tables"]["freelance_documents"]["Insert"];
   response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).eq("status","draft").select("id").maybeSingle();
   break;
  }
  case "activities":{
   const table=client.from("freelance_activities");
   const data=values as unknown as Database["public"]["Tables"]["freelance_activities"]["Insert"];
   response=version===null?await table.upsert({...data,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(data).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
   break;
  }
  default:return {error:"Unknown record type."};
 }
 if(response.error||(version!==null&&!response.data))return {error:kind==="activities"?"Could not save. Verify that the selected engagement belongs to this client and that the task is not already linked.":"Could not save. Review linked records, duplicates and newer edits."};
 refresh();
 redirect(target(kind,id));
}
export async function archiveFreelanceRecord(kind:Kind,id:string,version:string,archive:boolean):Promise<CareerStudioState>{
 const session=await directorySession(true);
 if(!session||!uuid(id)||!kinds.includes(kind))return {error:"Record unavailable."};
 const {client,owner}=session;
 const values={archived_at:archive?new Date().toISOString():null};
 let response;
 switch(kind){
  case "clients":response=await client.from("freelance_clients").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
  case "engagements":response=await client.from("freelance_engagements").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
  case "documents":response=await client.from("freelance_documents").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
  case "activities":response=await client.from("freelance_activities").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();break;
  default:return {error:"Unknown record type."};
 }
 if(response.error||!response.data)return {error:"Could not change record. Refresh and retry."};
 refresh();
 redirect(root+"?view="+kind+"&archived="+(archive?"0":"1")+"&notice=saved");
}
export async function recordDocumentDecision(id:string,version:string,current:string,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
 const session=await directorySession(true);
 if(!session||!uuid(id))return {error:"Document unavailable."};
 let values;
 try{values=readDocumentDecision(form,current);}catch(error){return {error:error instanceof Error?error.message:"Check status."};}
 const r=await session.client.from("freelance_documents").update(values)
  .eq("id",id).eq("user_id",session.owner).eq("updated_at",version).is("archived_at",null)
  .eq("status",current as Database["public"]["Tables"]["freelance_documents"]["Row"]["status"]).select("id").maybeSingle();
 if(r.error||!r.data)return {error:"Could not record this status. Refresh and retry."};
 refresh();
 redirect(target("documents",id,"decision"));
}
export async function syncFreelanceActivity(id:string):Promise<CareerStudioState>{
 const session=await directorySession(true);
 if(!session||!uuid(id))return {error:"Activity unavailable."};
 const r=await session.client.rpc("sync_freelance_activity_task",{p_activity:id});
 if(r.error||!r.data)return {error:"Could not sync. Save a planned activity with a due date first."};
 refresh();redirect(target("activities",id,"task"));
}
