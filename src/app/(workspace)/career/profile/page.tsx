import { Suspense } from "react";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageIntro, WorkspaceLoading } from "@/components/workspace/shared";
import { directorySession } from "@/features/career/directory-data";
import type { Row } from "@/lib/supabase/database";
import { profileFields, profileKinds, profileLabels, fieldLabels } from "@/features/career/profile-model";
import { saveProfessionalProfile, saveProfileItem, archiveProfileItem } from "@/features/career/profile-actions";
import { StudioForm } from "@/features/career/profile-form";
import "@/features/career/profile-studio.css";

export const metadata={title:"Professional Profile · HelpNote"};
type Params=Record<string,string|string[]|undefined>;
function ItemFields({item}:{item?:Row<"career_profile_items">}) {
  return <>
    <label>Section<select name="kind" defaultValue={item?.kind??"experience"}>{profileKinds.map(kind=><option key={kind} value={kind}>{profileLabels[kind]}</option>)}</select></label>
    <label>Title or skill<input name="title" required maxLength={200} defaultValue={item?.title??""}/></label>
    <label>Organization / institution<input name="organization" maxLength={200} defaultValue={item?.organization??""}/></label>
    <div className="hn-cs-grid"><label>Start date (optional)<input name="started_on" type="date" defaultValue={item?.started_on??""}/></label>
    <label>End date (optional)<input name="ended_on" type="date" defaultValue={item?.ended_on??""}/></label></div>
    <label>Description<textarea name="description" rows={4} maxLength={6000} defaultValue={item?.description??""}/></label>
    <label>Evidence URL (optional)<input name="evidence_url" type="url" maxLength={1000} defaultValue={item?.evidence_url??""}/></label>
  </>;
}
async function Content({searchParams}:{searchParams:Promise<Params>}) {
  const session=await directorySession();
  if(!session) redirect("/login");
  const params=await searchParams;
  const archived=params.view==="archived";
  const {client,owner}=session;
  const query=client.from("career_profile_items").select("*").eq("user_id",owner).order("created_at",{ascending:false}).limit(151);
  const [profile,items]=await Promise.all([client.from("career_profiles").select("*").eq("user_id",owner).maybeSingle(),archived?query.not("archived_at","is",null):query.is("archived_at",null)]);
  const p=profile.data;
  return <div className="ws-page hn-cs">
    <PageIntro title="Professional profile" description="Keep your reusable career information in one place." aside={<Link className="hn-button" href="/career/cv">CV Studio</Link>}/>
    {params.notice==="saved" && <p role="status">Profile entry updated.</p>}
    {(profile.error||items.error) ? <p role="alert">Could not load private profile data. Refresh to try again.</p> : <>
      <section className="ws-surface hn-cs-panel"><h2>Personal and professional details</h2>
        <StudioForm key={p?.updated_at??"new"} action={saveProfessionalProfile.bind(null,p?.id??randomUUID(),p?.updated_at??null)} label="Save profile">
          <div className="hn-cs-grid">{profileFields.map(key=><label key={key}>{fieldLabels[key]}
            {key==="summary"||key==="links"?<textarea name={key} rows={key==="summary"?5:3} maxLength={key==="summary"?6000:2000} defaultValue={p?.[key]??""}/>:<input name={key} type={key==="email"?"email":"text"} maxLength={key==="email"?254:key==="phone"?80:key==="full_name"?160:200} defaultValue={p?.[key]??""}/>}
          </label>)}</div>
        </StudioForm>
      </section>
      <section className="ws-surface hn-cs-panel"><h2>Add profile entry</h2>
        <StudioForm action={saveProfileItem.bind(null,randomUUID(),null)} label="Add entry"><ItemFields/></StudioForm>
      </section>
      <nav className="ws-inline-actions" aria-label="Profile entries"><Link className="hn-button" data-variant={!archived?"primary":"outline"} href="/career/profile">Active</Link><Link className="hn-button" data-variant={archived?"primary":"outline"} href="/career/profile?view=archived">Archived</Link></nav>
      {items.data&&items.data.length>150&&<p>Showing the 150 most recently created entries. Archive unused entries to make them easier to manage.</p>}
      {profileKinds.map(kind=><section key={kind} className="ws-surface hn-cs-panel"><h2>{profileLabels[kind]}</h2>
        {!items.data?.some(row=>row.kind===kind)&&<p className="hn-cs-muted">No {archived?"archived ":""}entries.</p>}
        {(items.data??[]).slice(0,150).filter(row=>row.kind===kind).map(item=><details className="hn-cs-details" key={item.id}><summary>{item.title}{item.organization?" · "+item.organization:""}</summary>
          {archived?<p className="hn-cs-pre">{item.description}</p>:<StudioForm key={item.updated_at} action={saveProfileItem.bind(null,item.id,item.updated_at)} label="Save changes"><ItemFields item={item}/></StudioForm>}
          <StudioForm compact action={archiveProfileItem.bind(null,item.id,item.updated_at,!archived)} label={archived?"Restore entry":"Archive entry"}/>
        </details>)}
      </section>)}
    </>}
  </div>;
}
export default function ProfilePage({searchParams}:{searchParams:Promise<Params>}){return <Suspense fallback={<WorkspaceLoading/>}><Content searchParams={searchParams}/></Suspense>;}
