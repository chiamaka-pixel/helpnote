import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { PageIntro, WorkspaceLoading } from "@/components/workspace/shared";
import { directorySession } from "@/features/career/directory-data";
import {
  CategoryForm,
  OpportunityForm,
  ApplicationForm,
  ArchiveJobForm,
  type JobOptions,
} from "@/features/career/job-forms";
import {
  applicationStatuses,
  applicationLabels,
  opportunityStatuses,
} from "@/features/career/job-model";
import "@/features/career/jobs.css";

export const metadata = { title: "Job Tracker - HelpNote" };

type Params = Record<string, string | string[] | undefined>;

type View = "overview" | "opportunities" | "applications" | "categories";

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

async function JobsContent({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const session = await directorySession();
  if (!session) redirect("/login");

  const { client, owner } = session;
  const params = await searchParams;
  const requested = first(params.view);

  const view: View = [
    "opportunities", "applications", "categories",
  ].includes(requested) ? requested as View : "overview";

  const archived = first(params.archived) === "1";
  const q = first(params.q).trim().slice(0, 120);
  const status = first(params.status);
  const page = Math.max(1, Math.min(
    250, Math.floor(Number(first(params.page)) || 1),
  ));

  const start = (page - 1) * 20;

  function href(
    nextView: View,
    nextPage = 1,
    nextArchived = archived,
  ) {
    const query = new URLSearchParams({
      view: nextView,
      page: String(nextPage),
    });

    if (nextArchived) query.set("archived", "1");
    if (q && nextView === view) query.set("q", q);
    if (status && nextView === view) query.set("status", status);

    return `/career/jobs?${query}`;
  }

  const [
    organizations,
    contacts,
    categories,
    opportunities,
    opportunityCount,
    applicationCount,
    pendingCount,
    acceptedCount,
    rejectedCount,
  ] = await Promise.all([
    client.from("organizations").select("id,name")
      .eq("user_id", owner).is("archived_at", null)
      .order("name").limit(200),
    client.from("professional_contacts").select("id,name")
      .eq("user_id", owner).is("archived_at", null)
      .order("name").limit(200),
    client.from("job_categories").select("id,name")
      .eq("user_id", owner).is("archived_at", null)
      .order("name").limit(200),
    client.from("job_opportunities").select("id,title")
      .eq("user_id", owner).is("archived_at", null)
      .order("title").limit(200),
    client.from("job_opportunities").select("id", { count: "exact", head: true })
      .eq("user_id", owner).is("archived_at", null),
    client.from("job_applications").select("id", { count: "exact", head: true })
      .eq("user_id", owner).is("archived_at", null),
    client.from("job_applications").select("id", { count: "exact", head: true })
      .eq("user_id", owner).is("archived_at", null)
      .in("status", ["applied","awaiting_response","shortlisted","interview","assessment","offer_received"]),
    client.from("job_applications").select("id", { count: "exact", head: true })
      .eq("user_id", owner).is("archived_at", null)
      .eq("status", "accepted"),
    client.from("job_applications").select("id", { count: "exact", head: true })
      .eq("user_id", owner).is("archived_at", null)
      .eq("status", "employer_rejected"),
  ]);

  const optionError = [
    organizations, contacts, categories, opportunities,
  ].some(result => result.error);

  const options: JobOptions = {
    organizations: organizations.data ?? [],
    contacts: contacts.data ?? [],
    categories: categories.data ?? [],
    opportunities: (opportunities.data ?? []).map(row => ({
      id: row.id, name: row.title,
    })),
  };

  const stats = [
    { label: "Saved opportunities", result: opportunityCount },
    { label: "Application records", result: applicationCount },
    { label: "Pending responses", result: pendingCount },
    { label: "Accepted offers", result: acceptedCount },
    { label: "Employer rejections", result: rejectedCount },
  ];

  let opportunityQuery = client.from("job_opportunities")
    .select("*").eq("user_id", owner);

  let applicationQuery = client.from("job_applications")
    .select("*").eq("user_id", owner);

  let categoryQuery = client.from("job_categories")
    .select("*").eq("user_id", owner);

  if (archived) {
    opportunityQuery = opportunityQuery.not("archived_at", "is", null);
    applicationQuery = applicationQuery.not("archived_at", "is", null);
    categoryQuery = categoryQuery.not("archived_at", "is", null);
  } else {
    opportunityQuery = opportunityQuery.is("archived_at", null);
    applicationQuery = applicationQuery.is("archived_at", null);
    categoryQuery = categoryQuery.is("archived_at", null);
  }

  if (q) {
    const safe = q.replace(/[%_\\]/g, "");
    opportunityQuery = opportunityQuery.ilike("title", `%${safe}%`);
    applicationQuery = applicationQuery.ilike("title", `%${safe}%`);
    categoryQuery = categoryQuery.ilike("name", `%${safe}%`);
  }

  const opportunityStatus = opportunityStatuses.find(
    value => value === status,
  );

  if (opportunityStatus) {
    opportunityQuery = opportunityQuery.eq("status", opportunityStatus);
  }

  const applicationStatus = applicationStatuses.find(
    value => value === status,
  );

  if (applicationStatus) {
    applicationQuery = applicationQuery.eq("status", applicationStatus);
  }

  const [opportunityRows, applicationRows, categoryRows] =
    await Promise.all([
      opportunityQuery.order("updated_at", { ascending: false })
        .order("id").range(start, start + 20),
      applicationQuery.order("updated_at", { ascending: false })
        .order("id").range(start, start + 20),
      categoryQuery.order("name").order("id")
        .range(start, start + 20),
    ]);

  const applicationIds = (applicationRows.data ?? [])
    .slice(0, 20).map(row => row.id);

  const history = view === "applications" && applicationIds.length
    ? await client.from("job_application_history").select("*")
        .eq("user_id", owner)
        .in("application_id", applicationIds)
        .order("created_at", { ascending: false })
        .limit(500)
    : { data: [], error: null };

  const current = view === "opportunities" ? opportunityRows
    : view === "applications" ? applicationRows : categoryRows;

  const more = (current.data?.length ?? 0) > 20;

  return (
    <div className="ws-page jobs-page">
      <PageIntro
        title="Job Tracker"
        description="Manage your opportunities, applications and career progress."
      />

      <nav className="job-tabs" aria-label="Job Tracker navigation">
        {([
          ["overview", "Overview"],
          ["opportunities", "Opportunities"],
          ["applications", "Applications"],
          ["categories", "Categories"],
        ] as const).map(([key, label]) => (
          <Link
            key={key}
            href={`/career/jobs?view=${key}`}
            className="hn-button"
            data-variant={view === key ? "primary" : "outline"}
            aria-current={view === key ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>

      {view === "overview" ? <>
        <div className="job-stats">
          {stats.map(({ label, result }) => (
            <section className="ws-surface job-stat" key={label}>
              <span>{label}</span>
              <strong>{result.error ? "Unavailable" : result.count ?? 0}</strong>
            </section>
          ))}
        </div>

        <div className="job-overview-grid">
          <section className="ws-surface job-panel">
            <h2>Start your job search</h2>
            <p>Save a vacancy, record a direct application or organize your job categories.</p>
            <div className="job-tabs">
              <Link className="hn-button" href="/career/jobs?view=opportunities">Save opportunity</Link>
              <Link className="hn-button" data-variant="outline" href="/career/jobs?view=applications">Track application</Link>
            </div>
          </section>
          <section className="ws-surface job-panel">
            <h2>Professional network</h2>
            <p>Reuse your existing organizations and professional contacts.</p>
            <Link className="hn-button" data-variant="outline" href="/career/people">Manage contacts</Link>
          </section>
        </div>
      </> : <>
        <form className="ws-surface job-filter" action="/career/jobs">
          <input type="hidden" name="view" value={view} />
          {archived && <input type="hidden" name="archived" value="1" />}
          <label className="job-field">
            <span>Search by {view === "categories" ? "name" : "job title"}</span>
            <input name="q" type="search" defaultValue={q} maxLength={120} />
          </label>
          {view !== "categories" && (
            <label className="job-field">
              <span>Status</span>
              <select name="status" defaultValue={status}>
                <option value="">All statuses</option>
                {(view === "applications" ? applicationStatuses : opportunityStatuses)
                  .map(value => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <button className="hn-button" type="submit">Search</button>
          <Link className="hn-button" data-variant="outline"
            href={href(view, 1, !archived)}>
            {archived ? "Active records" : "Archived records"}
          </Link>
        </form>

        {optionError && (
          <p className="job-error" role="alert">
            Linked records could not be loaded. Refresh before editing.
          </p>
        )}

        {!archived && !optionError && (
          <details className="ws-surface job-panel">
            <summary>
              {view === "categories" ? "New category" :
                view === "opportunities" ? "New opportunity" : "New application"}
            </summary>
            {view === "categories" && <CategoryForm id={randomUUID()} />}
            {view === "opportunities" && <OpportunityForm id={randomUUID()} options={options} />}
            {view === "applications" && <ApplicationForm id={randomUUID()} options={options} />}
          </details>
        )}

        {current.error ? (
          <p className="job-error" role="alert">Could not load records. Refresh and try again.</p>
        ) : !current.data?.length ? (
          <section className="ws-surface job-panel">
            <h2>No {archived ? "archived " : ""}records found</h2>
            <p>{q ? "Try another search." : "Your saved records will appear here."}</p>
          </section>
        ) : null}

        {view === "categories" && (categoryRows.data ?? []).slice(0,20).map(row => (
          <details className="ws-surface job-panel" key={row.id}>
            <summary>{row.name}</summary>
            {!archived && <CategoryForm key={row.updated_at} id={row.id} row={row} />}
            {archived && <p>{row.description}</p>}
            <ArchiveJobForm kind="categories" id={row.id} version={row.updated_at} archived={archived} />
          </details>
        ))}

        {view === "opportunities" && (opportunityRows.data ?? []).slice(0,20).map(row => (
          <details className="ws-surface job-panel" key={row.id}>
            <summary>
              {row.title}
              <small>{row.company_name || "Company not specified"} - {row.status.replaceAll("_"," ")}</small>
            </summary>
            {row.deadline && <p>Deadline: {row.deadline}</p>}
            {row.application_url && (
              <a href={row.application_url} target="_blank" rel="noopener noreferrer">Open application website</a>
            )}
            {!archived && !optionError && <OpportunityForm key={row.updated_at} id={row.id} row={row} options={options} />}
            {archived && <p>{row.description}</p>}
            <ArchiveJobForm kind="opportunities" id={row.id} version={row.updated_at} archived={archived} />
          </details>
        ))}

        {view === "applications" && (applicationRows.data ?? []).slice(0,20).map(row => (
          <details className="ws-surface job-panel" key={row.id}>
            <summary>
              {row.title}
              <small>{row.company_name || "Company not specified"} - {applicationLabels[row.status]}</small>
            </summary>
            {row.follow_up_on && <p>Follow up: {row.follow_up_on}</p>}
            {!archived && !optionError && <ApplicationForm key={row.updated_at} id={row.id} row={row} options={options} />}
            {archived && <p>{row.notes}</p>}
            <section className="job-history">
              <h3>Application history</h3>
              {history.error && <p role="alert">History unavailable.</p>}
              {(history.data ?? []).filter(item => item.application_id === row.id).map(item => (
                <div key={item.id} className="job-history-item">
                  <span>{item.previous_status?.replaceAll("_"," ") ?? "Created"} to {item.new_status.replaceAll("_"," ")}</span>
                  <time dateTime={item.created_at}>{item.created_at.slice(0,10)}</time>
                </div>
              ))}
              {(history.data?.length ?? 0) === 500 && <p>History display is limited to recent entries.</p>}
            </section>
            <ArchiveJobForm kind="applications" id={row.id} version={row.updated_at} archived={archived} />
          </details>
        ))}

        <nav className="job-tabs" aria-label="Record pages">
          {page > 1 && <Link className="hn-button" data-variant="outline" href={href(view,page-1)}>Previous</Link>}
          <span>Page {page}</span>
          {more && page < 250 && <Link className="hn-button" data-variant="outline" href={href(view,page+1)}>Next</Link>}
        </nav>
      </>}
    </div>
  );
}

export default function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <JobsContent searchParams={searchParams} />
    </Suspense>
  );
}