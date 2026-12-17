import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Building2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormLabel, TextInput } from "@/components/ui/fields";
import { PageIntro, WorkspaceEmpty, WorkspaceLoading } from "@/components/workspace/shared";
import { directorySession, listDirectory } from "@/features/career/directory-data";
import { directoryHref, readDirectoryFilters } from "@/features/career/directory-model";
import "@/features/career/career.css";

export const metadata = { title: "Organizations & contacts · HelpNote" };

type Params = Record<string, string | string[] | undefined>;

async function DirectoryPageContent({ searchParams }: { searchParams: Promise<Params> }) {
  const session = await directorySession();
  if (!session) redirect("/login");
  const filters = readDirectoryFilters(await searchParams);
  const { kind, archived, q, page } = filters;
  const data = await listDirectory(session, filters).catch(() => null);
  const isContacts = kind === "contacts";
  const title = isContacts ? "contacts" : "organizations";
  return <div className="ws-page">
    <PageIntro title="Organizations & contacts" aside={<Link className="hn-button" href={`/career/people/${kind}/new`}>
      {isContacts ? "New contact" : "New organization"}
    </Link>} />
    <nav className="ws-directory-controls" aria-label="Directory type">
      <Link className="hn-button" data-variant={isContacts ? "primary" : "outline"}
        aria-current={isContacts ? "page" : undefined} href={directoryHref({ ...filters, kind: "contacts", page: 1 })}>Contacts</Link>
      <Link className="hn-button" data-variant={!isContacts ? "primary" : "outline"}
        aria-current={!isContacts ? "page" : undefined} href={directoryHref({ ...filters, kind: "organizations", page: 1 })}>Organizations</Link>
    </nav>
    <form className="ws-directory-search" action="/career/people">
      <input name="kind" value={kind} type="hidden" />
      {archived && <input name="view" value="archived" type="hidden" />}
      <div className="ws-field">
        <FormLabel htmlFor="directory-search">Search {title}</FormLabel>
        <TextInput key={q} id="directory-search" type="search" name="q" maxLength={160} defaultValue={q} />
      </div>
      <Button type="submit" variant="outline">Search</Button>
      <Link className="hn-button" data-variant="ghost"
        href={directoryHref({ ...filters, archived: !archived, page: 1 })}>{archived ? "Active records" : "Archived records"}</Link>
    </form>
    <h2 className="sr-only">{archived ? "Archived" : "Active"} {title}</h2>
    {!data ? <Alert tone="error" title="Could not load the directory"><Link href={directoryHref(filters)}>Try again</Link></Alert>
      : data.rows.length ? <ul className="ws-surface ws-directory-results">
        {data.rows.map((row) => <li key={row.id}><Link href={`/career/people/${kind}/${row.id}`}>
          <span>{row.name}</span><small>{[row.detail, row.category, row.city].filter(Boolean).join(" · ")}</small>
        </Link></li>)}
      </ul> : <WorkspaceEmpty icon={isContacts ? Users : Building2}
        title={q ? "No matching records" : `No ${archived ? "archived" : "active"} ${title}`}>
        {q ? "Try another name, role, email, or location." : archived ? "Archived records will appear here." : `Add your first ${isContacts ? "contact" : "organization"}.`}
      </WorkspaceEmpty>}
    {(page > 1 || data?.more) && <nav className="ws-inline-actions ws-directory-pagination" aria-label="Directory pages">
      {page > 1 && <Link className="hn-button" data-variant="outline" href={directoryHref({ ...filters, page: page - 1 })}>Previous page</Link>}
      <span>Page {page}</span>
      {data?.more && page < 250 && <Link className="hn-button" data-variant="outline"
        href={directoryHref({ ...filters, page: page + 1 })}>Next page</Link>}
    </nav>}
  </div>;
}

export default function DirectoryPage({ searchParams }: { searchParams: Promise<Params> }) {
  return <Suspense fallback={<WorkspaceLoading />}><DirectoryPageContent searchParams={searchParams} /></Suspense>;
}
