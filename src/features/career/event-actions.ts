"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {directorySession} from "./directory-data";
import {validId,inputText,evidenceUrl,optionalDate} from "./profile-model";
import type {CareerStudioState} from "./profile-actions";
import {readEvent,choice,taskPurposes} from "./event-model";
const root="/career/events";
function refresh(){
  revalidatePath(root);
  revalidatePath("/career");
}
function caught(error:unknown):CareerStudioState{
  return {error:error instanceof Error?error.message:"Check the entered details."};
}
export async function saveCareerEvent(id:string,version:string|null,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
  const session=await directorySession(true);
  if(!session||!validId(id))return {error:"Event unavailable."};
  let values;
  try{values=readEvent(form);}catch(error){return caught(error);}
  const {client,owner}=session;
  const table=client.from("career_events");
  const result=version===null
    ? await table.upsert({...values,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true})
    : await table.update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
  if(result.error||(version!==null&&!result.data))return {error:"Could not save the event. Check the linked records and refresh if another tab edited it."};
  refresh();
  redirect(root+"?id="+id+"&notice=saved");
}
export async function setCareerEventArchived(id:string,version:string,archived:boolean):Promise<CareerStudioState>{
  const session=await directorySession(true);
  if(!session||!validId(id))return {error:"Event unavailable."};
  const result=await session.client.from("career_events").update({archived_at:archived?new Date().toISOString():null}).eq("id",id).eq("user_id",session.owner).eq("updated_at",version).select("id").maybeSingle();
  if(result.error||!result.data)return {error:"Could not change this event; reopen it first."};
  refresh();
  redirect(root+"?view="+(archived?"archived":"active")+"&notice=saved");
}
export async function syncCareerEventTask(id:string,purpose:string):Promise<CareerStudioState>{
  const session=await directorySession(true);
  if(!session||!validId(id)||!choice(taskPurposes,purpose))return {error:"Task unavailable."};
  const result=await session.client.rpc("sync_career_event_task",{p_event:id,p_purpose:purpose});
  if(result.error||!result.data)return {error:"Could not sync the task. Save the corresponding event date first."};
  refresh();
  for(const path of ["/","/tasks","/calendar","/planner","/reminders","/projects"])revalidatePath(path);
  redirect(root+"?id="+id+"&notice=task");
}
export async function saveEventMember(eventId:string,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
  const session=await directorySession(true);
  if(!session||!validId(eventId))return {error:"Event unavailable."};
  const contact_id=form.get("contact_id");
  if(!validId(contact_id))return {error:"Choose an existing contact."};
  let team_role,responsibilities;
  try{team_role=inputText(form,"team_role",180);responsibilities=inputText(form,"responsibilities",4000);}catch(error){return caught(error);}
  const {client,owner}=session;
  const [e,c]=await Promise.all([client.from("career_events").select("id").eq("user_id",owner).eq("id",eventId).is("archived_at",null).maybeSingle(),client.from("professional_contacts").select("id").eq("user_id",owner).eq("id",contact_id).is("archived_at",null).maybeSingle()]);
  if(e.error||c.error||!e.data||!c.data)return {error:"The event or contact is unavailable."};
  const result=await client.from("career_event_members").upsert({user_id:owner,event_id:eventId,contact_id,team_role,responsibilities,archived_at:null},{onConflict:"user_id,event_id,contact_id"});
  if(result.error)return {error:"Could not save the member."};
  refresh();
  redirect(root+"?id="+eventId+"&notice=saved");
}
export async function archiveEventMember(eventId:string,id:string,version:string,archived:boolean):Promise<CareerStudioState>{
  const session=await directorySession(true);
  if(!session||!validId(id)||!validId(eventId))return {error:"Team member unavailable."};
  const result=await session.client.from("career_event_members").update({archived_at:archived?new Date().toISOString():null}).eq("id",id).eq("user_id",session.owner).eq("event_id",eventId).eq("updated_at",version).select("id").maybeSingle();
  if(result.error||!result.data)return {error:"Could not update the member."};
  refresh();
  redirect(root+"?id="+eventId+"&notice=saved");
}
export async function saveEventSource(id:string,version:string|null,_state:CareerStudioState,form:FormData):Promise<CareerStudioState>{
  const session=await directorySession(true);
  if(!session||!validId(id))return {error:"Source unavailable."};
  let values;
  try{values={name:inputText(form,"name",180,true),url:evidenceUrl(inputText(form,"url",1000,true)),category:inputText(form,"category",140),region:inputText(form,"region",140),last_checked_on:optionalDate(inputText(form,"last_checked_on",10)),notes:inputText(form,"notes",6000)};}catch(error){return caught(error);}
  const table=session.client.from("career_event_sources");
  const result=version===null?await table.upsert({...values,id,user_id:session.owner},{onConflict:"id",ignoreDuplicates:true}):await table.update(values).eq("id",id).eq("user_id",session.owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
  if(result.error||(version!==null&&!result.data))return {error:"Could not save source."};
  refresh();
  redirect(root+"?view=sources&notice=saved");
}
export async function archiveEventSource(id:string,version:string,archived:boolean):Promise<CareerStudioState>{
  const session=await directorySession(true);
  if(!session||!validId(id))return {error:"Source unavailable."};
  const result=await session.client.from("career_event_sources").update({archived_at:archived?new Date().toISOString():null}).eq("id",id).eq("user_id",session.owner).eq("updated_at",version).select("id").maybeSingle();
  if(result.error||!result.data)return {error:"Could not change source."};
  refresh();
  redirect(root+"?view=sources&notice=saved");
}
