"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { directorySession } from "./directory-data";
import { profileFields, inputText, profileKind, optionalDate, evidenceUrl, validId, docKind, docTemplate, composeDocument, readDocument } from "./profile-model";

export type CareerStudioState = {error?:string; message?:string};
const profilePath="/career/profile";
const cvPath="/career/cv";
function refresh() {
  revalidatePath(profilePath);
  revalidatePath(cvPath);
  revalidatePath("/career");
}
const fail = (error:unknown): CareerStudioState => ({error:error instanceof Error ? error.message : "Check your entries and try again."});
export async function saveProfessionalProfile(id:string,version:string|null,_state:CareerStudioState,form:FormData):Promise<CareerStudioState> {
  const session=await directorySession(true);
  if (!session || !validId(id)) return {error:"Profile unavailable."};
  let values;
  try {
    values=Object.fromEntries(profileFields.map(key=>[key,inputText(form,key,key==="summary"?6000:key==="links"?2000:key==="email"?254:key==="phone"?80:key==="full_name"?160:200)])) as Record<typeof profileFields[number],string>;
    if(values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) throw new Error("Enter a valid email address.");
  } catch(error) { return fail(error); }
  const {client,owner}=session;
  const query=client.from("career_profiles");
  const result=version===null
    ? await query.insert({...values,id,user_id:owner}).select("id").maybeSingle()
    : await query.update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).select("id").maybeSingle();
  if(result.error || !result.data) return {error:"Could not save. Another tab may have changed the profile. Copy your unsaved text before refreshing."};
  refresh();
  return {message:"Profile saved."};
}
export async function saveProfileItem(id:string,version:string|null,_state:CareerStudioState,form:FormData):Promise<CareerStudioState> {
  const session=await directorySession(true);
  if(!session || !validId(id)) return {error:"Profile item unavailable."};
  let values;
  try {
    const started_on=optionalDate(inputText(form,"started_on",10));
    const ended_on=optionalDate(inputText(form,"ended_on",10));
    if(started_on && ended_on && ended_on<started_on) throw new Error("End date cannot precede start date.");
    values={kind:profileKind(inputText(form,"kind",30,true)),title:inputText(form,"title",200,true),
      organization:inputText(form,"organization",200),started_on,ended_on,
      description:inputText(form,"description",6000),evidence_url:evidenceUrl(inputText(form,"evidence_url",1000))};
  } catch(error){return fail(error);}
  const {client,owner}=session;
  const table=client.from("career_profile_items");
  const result=version===null
    ? await table.upsert({...values,id,user_id:owner},{onConflict:"id",ignoreDuplicates:true})
    : await table.update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
  if(result.error || (version!==null&&!result.data)) return {error:"Could not save this item. Its record may have changed."};
  refresh();
  redirect(profilePath+"?notice=saved");
}
export async function archiveProfileItem(id:string,version:string,archived:boolean):Promise<CareerStudioState> {
  const session=await directorySession(true);
  if(!session || !validId(id)) return {error:"Profile item unavailable."};
  const result=await session.client.from("career_profile_items").update({archived_at:archived?new Date().toISOString():null})
    .eq("id",id).eq("user_id",session.owner).eq("updated_at",version).select("id").maybeSingle();
  if(result.error||!result.data) return {error:"Could not change this item. Refresh and retry."};
  refresh();
  redirect(profilePath+"?view="+(archived?"active":"archived")+"&notice=saved");
}
export async function createCareerDocument(id:string,_state:CareerStudioState,form:FormData):Promise<CareerStudioState> {
  const session=await directorySession(true);
  if(!session||!validId(id)) return {error:"Document unavailable."};
  let kind,title,template;
  try {kind=docKind(inputText(form,"kind",25,true)); title=inputText(form,"title",180,true); template=docTemplate(inputText(form,"template",20,true));}
  catch(error){return fail(error);}
  const {client,owner}=session;
  const selected=Array.from(new Set(form.getAll("item").filter(validId)));
  if(selected.length>150) return {error:"Select no more than 150 profile entries."};
  const useProfile=form.get("use_profile")==="yes";
  const [profile,items]=await Promise.all([
    useProfile ? client.from("career_profiles").select("*").eq("user_id",owner).maybeSingle() : Promise.resolve({data:null,error:null}),
    kind==="cv" && selected.length ? client.from("career_profile_items").select("*").eq("user_id",owner).is("archived_at",null).in("id",selected).order("started_on",{ascending:false,nullsFirst:false}) : Promise.resolve({data:[],error:null})
  ]);
  if(profile.error||items.error|| (kind==="cv" && selected.length!==(items.data?.length??0))) return {error:"Some selected profile data is unavailable. Refresh and review your selection."};
  let content;
  try {content=composeDocument(kind,profile.data,items.data??[]);}
  catch(error){return fail(error);}
  const result=await client.from("career_document_drafts").upsert({id,user_id:owner,kind,title,template,content},{onConflict:"id",ignoreDuplicates:true});
  if(result.error) return {error:"Could not create this document."};
  refresh();
  redirect(cvPath+"?id="+id);
}
export async function saveCareerDocument(id:string,version:string,_state:CareerStudioState,form:FormData):Promise<CareerStudioState> {
  const session=await directorySession(true);
  if(!session||!validId(id)) return {error:"Document unavailable."};
  const {client,owner}=session;
  const draft=await client.from("career_document_drafts").select("kind").eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).maybeSingle();
  if(draft.error||!draft.data) return {error:"Document changed or is unavailable. Copy your edits before refreshing."};
  let values;
  try {values={title:inputText(form,"title",180,true),template:docTemplate(inputText(form,"template",20,true)),content:readDocument(form,draft.data.kind)};}
  catch(error){return fail(error);}
  const result=await client.from("career_document_drafts").update(values).eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).select("id").maybeSingle();
  if(result.error||!result.data) return {error:"Could not save. The draft may have changed in another tab."};
  refresh();
  redirect(cvPath+"?id="+id+"&notice=saved");
}
export async function archiveCareerDocument(id:string,version:string,archived:boolean):Promise<CareerStudioState> {
  const session=await directorySession(true);
  if(!session||!validId(id)) return {error:"Document unavailable."};
  const result=await session.client.from("career_document_drafts").update({archived_at:archived?new Date().toISOString():null})
    .eq("id",id).eq("user_id",session.owner).eq("updated_at",version).select("id").maybeSingle();
  if(result.error||!result.data) return {error:"Could not change this draft. Refresh and retry."};
  refresh();
  redirect(cvPath+"?view="+(archived?"active":"archived")+"&notice=saved");
}
export async function snapshotCareerDocument(id:string,version:string):Promise<CareerStudioState> {
  const session=await directorySession(true);
  if(!session||!validId(id)) return {error:"Document unavailable."};
  const {client,owner}=session;
  const draft=await client.from("career_document_drafts").select("*").eq("id",id).eq("user_id",owner).eq("updated_at",version).is("archived_at",null).maybeSingle();
  if(draft.error||!draft.data) return {error:"Save and reopen the latest draft before creating a version."};
  const d=draft.data;
  const result=await client.from("career_document_versions").upsert({
    user_id:owner,draft_id:id,draft_updated_at:version,kind:d.kind,title:d.title,template:d.template,content:d.content
  },{onConflict:"user_id,draft_id,draft_updated_at",ignoreDuplicates:true});
  if(result.error) return {error:"Could not create the saved version. Refresh and retry."};
  refresh();
  redirect(cvPath+"?id="+id+"&notice=version");
}
export async function recordCareerSubmission(versionId:string,_state:CareerStudioState,form:FormData):Promise<CareerStudioState> {
  const session=await directorySession(true);
  if(!session||!validId(versionId)) return {error:"Saved version unavailable."};
  const application_id=form.get("application_id");
  if(!validId(application_id)) return {error:"Choose a job application."};
  let submitted_on,notes;
  try {
    submitted_on=optionalDate(inputText(form,"submitted_on",10,true));
    notes=inputText(form,"notes",2000);
    if(!submitted_on) throw new Error("Choose the submission date.");
  }catch(error){return fail(error);}
  const {client,owner}=session;
  const result=await client.from("career_document_submissions").upsert({user_id:owner,application_id,version_id:versionId,submitted_on,notes},
    {onConflict:"user_id,application_id,version_id,submitted_on",ignoreDuplicates:true});
  if(result.error) return {error:"Could not record the submission. Check the application is available."};
  refresh();
  redirect(cvPath+"?version="+versionId+"&notice=submission");
}
