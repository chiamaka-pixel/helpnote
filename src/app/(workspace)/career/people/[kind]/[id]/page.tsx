import { randomUUID } from "node:crypto";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormLabel, TextInput } from "@/components/ui/fields";
import { PageIntro, WorkspaceLoading } from "@/components/workspace/shared";
import { AffiliationForm, DirectoryArchive, DirectoryForm } from "@/features/career/directory-form";
import { directoryAffiliations, directoryDuplicates, directorySession, readDirectoryRecord } from "@/features/career/directory-data";
import { directoryHref } from "@/features/career/directory-model";
import { isProjectId } from "@/features/projects/project-model";
import "@/features/career/career.css";

export const metadata = { title: "Directory record · HelpNote" };

const notices: Record<string, string> = {
  created: "Record created.", saved: "Changes saved.", archived: "Record archived.", restored: "Record restored.",
  linked: "Affiliation added.", unlinked: "Affiliation removed.",
};

type Props = {
  params: Promise<{ kind: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function DirectoryDetail({ params, searchParams }: Props) {
  const { kind, id } = await params;
  if (!(kind === "contacts" || kind === "organizations") || !(id === "new" || isProjectId(id))) notFound();
  const session = await directorySession();
  if (!session) redirect("/login");
  const back = directoryHref({ kind, archived: false, q: "", page: 1 });
  const backLink = <Link href={back}>Back to {kind}</Link>;
  if (id === "new") return <div className="ws-page">
    <PageIntro title={kind === "contacts" ? "New contact" : "New organization"} aside={backLink} />
    <DirectoryForm id={randomUUID()} version={null} kind={kind} />
  </div>;

  const record = await readDirectoryRecord(session, kind, id);
  if (!record) notFound();
  const { candidate, notice } = await searchParams;
  const search = typeof candidate === "string" ? candidate.trim().slice(0, 160) : "";
  const [affiliations, duplicates] = await Promise.all([
    directoryAffiliations(session, kind, id, search),
    directoryDuplicates(session, kind, id, record.normalized_name, record.normalized_email),
  ]);
  const otherKind = kind === "contacts" ? "organizations" : "contacts";
  const archived = Boolean(record.archived_at);
  return <div className="ws-page">
    <PageIntro title={record.name} description={archived ? "Archived directory record" : record.detail || undefined} aside={backLink} />
    {typeof notice === "string" && notices[notice] && <Alert tone="success" title={notices[notice]} announce="polite" />}
    {duplicates.length > 0 && <Alert tone="warning" title="Possible duplicates">
      <ul>{duplicates.map((match) => <li key={match.id}>
        <Link href={`/career/people/${kind}/${match.id}`}>{match.name}{match.archived_at ? " (archived)" : ""}</Link>
      </li>)}</ul>
    </Alert>}
    {archived ? <div className="ws-directory-description ws-directory-pagination">
      {[record.category, record.detail, record.city, record.email, record.phone, record.website, record.notes]
        .filter(Boolean).map((value, index) => <p key={index}>{value}</p>)}
    </div> : <DirectoryForm key={record.updated_at} kind={kind} id={id} version={record.updated_at} fields={record} />}
    <div className="ws-directory-pagination">
      <DirectoryArchive kind={kind} id={id} version={record.updated_at} archived={archived} />
    </div>

    <section className="ws-directory-affiliations" aria-labelledby="affiliations-heading">
      <h2 id="affiliations-heading">{kind === "contacts" ? "Affiliated organizations" : "Affiliated contacts"}</h2>
      {affiliations.linked.length > 0 ? <ul>
        {affiliations.linked.map((related) => <li key={related.id}>
          <Link href={`/career/people/${otherKind}/${related.id}`}>
            {related.name}{related.archived_at ? " (archived)" : ""}
          </Link>
          <AffiliationForm kind={kind} id={id} relatedId={related.id} relatedLabel={related.name} remove />
        </li>)}
      </ul> : <p className="ws-directory-secondary">No affiliations yet.</p>}
      {!archived && <>
        <form className="ws-directory-search" action={`/career/people/${kind}/${id}`}>
          <div className="ws-field">
            <FormLabel htmlFor="candidate-search">Find {otherKind}</FormLabel>
            <TextInput key={search} id="candidate-search" type="search" name="candidate" maxLength={160} defaultValue={search} />
          </div>
          <Button type="submit" variant="outline">Find</Button>
        </form>
        {affiliations.candidates.length > 0 ? <AffiliationForm kind={kind} id={id} choices={affiliations.candidates} />
          : <p className="ws-directory-secondary">No available matches. Search another name or add a directory record first.</p>}
      </>}
    </section>
  </div>;
}

export default function DirectoryRecordPage(props: Props) {
  return <Suspense fallback={<WorkspaceLoading />}><DirectoryDetail {...props} /></Suspense>;
}
