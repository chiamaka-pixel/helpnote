import { Suspense } from "react";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageIntro, WorkspaceLoading } from "@/components/workspace/shared";
import { directorySession } from "@/features/career/directory-data";
import type { Row } from "@/lib/supabase/database";
import { profileKinds,profileLabels,fieldLabels,docFields,validId,type DocKind,type DocTemplate } from "@/features/career/profile-model";
import { createCareerDocument,saveCareerDocument,archiveCareerDocument,snapshotCareerDocument,recordCareerSubmission } from "@/features/career/profile-actions";
import { StudioForm,PrintCareerDocument } from "@/features/career/profile-form";
import "@/features/career/profile-studio.css";

export const metadata={title:"CV Studio · HelpNote"};
type Params=Record<string,string|string[]|undefined>;
type Draft=Row<"career_document_drafts">;
type PaperDoc={kind:DocKind;template:DocTemplate;content:Record<string,string>};
const href="/career/cv";
const kindLabel=(kind:DocKind)=>kind==="cv"?"CV":"Cover letter";
function Paper({record}:{record:PaperDoc}) {
  const c=record.content;
  const str=(key:string)=>typeof c[key]==="string"?c[key]:"";
  return <article className="hn-career-paper" data-template={record.template} aria-label={kindLabel(record.kind)+" print preview"}>
    <header><h1>{str("full_name")||"Your name"}</h1>{str("headline")&&record.kind==="cv"&&<p className="hn-paper-headline">{str("headline")}</p>}{str("contact")&&<p className="hn-paper-contact">{str("contact")}</p>}</header>
    {record.kind==="cv" ? ["summary",...profileKinds].map(key=>str(key)&&<section key={key}><h2>{fieldLabels[key]}</h2><p>{str(key)}</p></section>)
      : <div className="hn-paper-letter">{str("recipient")&&<p>{str("recipient")}</p>}{str("subject")&&<h2>{str("subject")}</h2>}<p>{str("body")}</p></div>}
  </article>;
}
function Editor({draft}:{draft:Draft}) {
  return <StudioForm key={draft.updated_at} action={saveCareerDocument.bind(null,draft.id,draft.updated_at)} label="Save draft">
    <label>Internal document name<input name="title" required maxLength={180} defaultValue={draft.title}/></label>
    <label>Template<select name="template" defaultValue={draft.template}><option value="classic">Classic · simple ATS-friendly layout</option><option value="modern">Modern · subtle accent</option></select></label>
    {docFields(draft.kind).map(key=><label key={key}>{fieldLabels[key]}
      {key==="full_name"||key==="headline"||key==="subject"?<input name={key} maxLength={6000} defaultValue={draft.content[key]??""}/>:<textarea name={key} rows={key==="body"?12:4} maxLength={key==="body"||profileKinds.some(k=>k===key)?16000:6000} defaultValue={draft.content[key]??""}/>}
    </label>)}
  </StudioForm>;
}
async function Content({searchParams}:{searchParams:Promise<Params>}) {
  const session=await directorySession();
  if(!session) redirect("/login");
  const p=await searchParams;
  const archived=p.view==="archived";
  const {client,owner}=session;
  const listQuery=client.from("career_document_drafts").select("*").eq("user_id",owner).order("updated_at",{ascending:false}).limit(101);
  const [list,items,selectedDraft,selectedVersion]=await Promise.all([
    archived?listQuery.not("archived_at","is",null):listQuery.is("archived_at",null),
    client.from("career_profile_items").select("*").eq("user_id",owner).is("archived_at",null).order("created_at",{ascending:false}).limit(150),
    validId(p.id)?client.from("career_document_drafts").select("*").eq("user_id",owner).eq("id",p.id).maybeSingle():Promise.resolve({data:null,error:null}),
    validId(p.version)?client.from("career_document_versions").select("*").eq("user_id",owner).eq("id",p.version).maybeSingle():Promise.resolve({data:null,error:null})
  ]);
  const draft=selectedDraft.data;
  const version=selectedVersion.data;
  const draftId=version?.draft_id??draft?.id;
  const [versions,applications,submissions]=await Promise.all([
    draftId?client.from("career_document_versions").select("*").eq("user_id",owner).eq("draft_id",draftId).order("created_at",{ascending:false}).limit(100):Promise.resolve({data:[],error:null}),
    version?client.from("job_applications").select("id,title,company_name").eq("user_id",owner).is("archived_at",null).order("created_at",{ascending:false}).limit(200):Promise.resolve({data:[],error:null}),
    version?client.from("career_document_submissions").select("*").eq("user_id",owner).eq("version_id",version.id).order("submitted_on",{ascending:false}).limit(100):Promise.resolve({data:[],error:null})
  ]);
  const error=list.error||items.error||selectedDraft.error||selectedVersion.error||versions.error||applications.error||submissions.error;
  const missing=(validId(p.id)&&!draft)||(validId(p.version)&&!version);
  const activePaper=version??draft;
  return <div className="ws-page hn-cs">
    <PageIntro title="CV Studio" description="Build, tailor and preserve your CVs and cover letters without paid AI." aside={<Link className="hn-button" data-variant="outline" href="/career/profile">Professional profile</Link>}/>
    {p.notice&&<p role="status">{p.notice==="version"?"Saved version created (or already exists for this draft).":p.notice==="submission"?"Submission recorded. Application status was not changed.":"Draft updated."}</p>}
    {error ? <p role="alert">Could not load Career documents. Refresh and try again.</p>:<>
      <nav className="ws-inline-actions" aria-label="Document views"><Link className="hn-button" data-variant={!archived?"primary":"outline"} href={href}>Active drafts</Link><Link className="hn-button" data-variant={archived?"primary":"outline"} href={href+"?view=archived"}>Archived drafts</Link></nav>
      {missing&&<p role="alert">The selected document is unavailable.</p>}
      <div className="hn-cs-split">
        <aside className="ws-surface hn-cs-panel hn-cs-library"><h2>{archived?"Archived documents":"Your documents"}</h2>
          {!list.data?.length&&<p className="hn-cs-muted">No documents yet.</p>}
          {(list.data??[]).slice(0,100).map(d=><Link className="hn-cs-record" data-selected={d.id===draftId} key={d.id} href={href+"?id="+d.id+(archived?"&view=archived":"")}><strong>{d.title}</strong><small>{kindLabel(d.kind)} · {d.template}</small></Link>)}
          {list.data&&list.data.length>100&&<p>Showing the 100 most recent drafts.</p>}
          <details className="hn-cs-details" open={!activePaper&&!archived}><summary>New document</summary>
            <StudioForm action={createCareerDocument.bind(null,randomUUID())} label="Create draft">
              <label>Document name<input required name="title" maxLength={180} placeholder="e.g. Software internship CV"/></label>
              <label>Type<select name="kind"><option value="cv">CV</option><option value="cover_letter">Cover letter</option></select></label>
              <label>Template<select name="template"><option value="classic">Classic</option><option value="modern">Modern</option></select></label>
              <label className="hn-cs-check"><input type="checkbox" name="use_profile" value="yes"/> Copy my name, contact and profile summary where applicable</label>
              <details className="hn-cs-details"><summary>Select CV entries (optional)</summary>
                <p className="hn-cs-muted">Only checked entries are copied. Cover letters ignore these selections.</p>
                <div className="hn-cs-choice-list">{(items.data??[]).map(item=><label className="hn-cs-check" key={item.id}><input type="checkbox" name="item" value={item.id}/>{profileLabels[item.kind]}: {item.title}</label>)}</div>
              </details>
            </StudioForm>
          </details>
        </aside>
        <div className="hn-cs-main">
          {draft&&!version&&<section className="ws-surface hn-cs-panel"><h2>{draft.title}</h2>
            {draft.archived_at?<p>Archived draft. Restore it to edit.</p>:<Editor draft={draft}/>}
            <div className="ws-inline-actions">
              {!draft.archived_at&&<StudioForm compact action={snapshotCareerDocument.bind(null,draft.id,draft.updated_at)} label="Save immutable version"/>}
              <StudioForm compact action={archiveCareerDocument.bind(null,draft.id,draft.updated_at,Boolean(!draft.archived_at))} label={draft.archived_at?"Restore draft":"Archive draft"}/>
            </div>
          </section>}
          {version&&<section className="ws-surface hn-cs-panel"><h2>Saved version · {version.title}</h2><p>This is a read-only record of the saved draft. Later edits will not change it.</p><Link className="hn-button" data-variant="outline" href={href+"?id="+version.draft_id}>Open current draft</Link></section>}
          {activePaper&&<section className="ws-surface hn-cs-panel hn-cs-preview"><div className="ws-inline-actions"><h2>A4 preview</h2><PrintCareerDocument/></div><p className="hn-cs-muted">Review contact details before exporting. Printing uses the saved content, not unsaved form edits. Select Save as PDF and turn off browser headers and footers if shown.</p><Paper record={activePaper}/></section>}
          {draftId&&<section className="ws-surface hn-cs-panel"><h2>Saved versions</h2>
            {!versions.data?.length&&<p>No saved versions yet. Save one before recording an application submission.</p>}
            {(versions.data??[]).map(v=><Link className="hn-cs-record" data-selected={v.id===version?.id} key={v.id} href={href+"?version="+v.id}><strong>{v.title}</strong><small>{v.created_at.slice(0,10)} · {v.created_at.slice(11,19)} UTC</small></Link>)}
          </section>}
          {version&&<section className="ws-surface hn-cs-panel"><h2>Record application submission</h2><p>Only record this after you actually submit the document.</p>
            {applications.data?.length?<StudioForm action={recordCareerSubmission.bind(null,version.id)} label="Record submission">
              <label>Job application<select name="application_id" required defaultValue=""><option value="" disabled>Select application</option>{applications.data.map(app=><option value={app.id} key={app.id}>{app.title} · {app.company_name}</option>)}</select></label>
              <label>Date submitted<input type="date" name="submitted_on" required/></label>
              <label>Notes (optional)<textarea name="notes" maxLength={2000} rows={3}/></label>
            </StudioForm>:<p>No active applications. <Link href="/career/jobs">Open Job Tracker</Link>.</p>}
            <h3>Submission history</h3>
            {!submissions.data?.length&&<p>No submissions recorded.</p>}
            {(submissions.data??[]).map(s=><div className="hn-cs-record" key={s.id}><strong>{s.submitted_on} · {applications.data?.find(a=>a.id===s.application_id)?.title??"Archived or older application"}</strong><small>{s.notes}</small></div>)}
          </section>}
          {!activePaper&&!missing&&<section className="ws-surface hn-cs-panel"><h2>Start with a blank draft or your profile</h2><p>Create a separate CV for software, SIWES, IT support, customer service or any other role. You decide what belongs in each document.</p></section>}
        </div>
      </div>
    </>}
  </div>;
}
export default function CareerCvPage({searchParams}:{searchParams:Promise<Params>}){return <Suspense fallback={<WorkspaceLoading/>}><Content searchParams={searchParams}/></Suspense>;}
