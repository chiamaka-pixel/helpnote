import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import {
  PageIntro,
  WorkspaceLoading,
} from "@/components/workspace/shared";
import { directorySession } from "@/features/career/directory-data";
import {
  OutreachForm,
  InterviewForm,
  ArchiveJobForm,
  type JobOptions,
} from "@/features/career/job-forms";
import "@/features/career/jobs.css";

export const metadata = {
  title: "Career Activity - HelpNote",
};

type Params = Record<string, string | string[] | undefined>;

async function ActivityContent({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const session = await directorySession();
  if (!session) redirect("/login");

  const { client, owner } = session;
  const params = await searchParams;
  const view = params.view === "interviews"
    ? "interviews" : "outreach";

  const archived = params.archived === "1";

  const q = typeof params.q === "string"
    ? params.q.trim().slice(0, 120)
    : "";

  const page = Math.max(1, Math.min(
    250,
    Math.floor(Number(params.page) || 1),
  ));

  const start = (page - 1) * 20;

  function href(nextPage = 1, nextArchived = archived) {
    const query = new URLSearchParams({
      view,
      page: String(nextPage),
    });

    if (nextArchived) query.set("archived", "1");
    if (q) query.set("q", q);

    return `/career/jobs/activity?${query}`;
  }

  const [organizations, contacts, opportunities, applications] =
    await Promise.all([
      client.from("organizations").select("id,name")
        .eq("user_id", owner).is("archived_at", null)
        .order("name").limit(200),
      client.from("professional_contacts").select("id,name")
        .eq("user_id", owner).is("archived_at", null)
        .order("name").limit(200),
      client.from("job_opportunities").select("id,title")
        .eq("user_id", owner).is("archived_at", null)
        .order("title").limit(200),
      client.from("job_applications").select("id,title,company_name")
        .eq("user_id", owner).is("archived_at", null)
        .order("title").limit(200),
    ]);

  const optionError = [
    organizations, contacts, opportunities, applications,
  ].some(result => result.error);

  const options: JobOptions = {
    organizations: organizations.data ?? [],
    contacts: contacts.data ?? [],
    categories: [],
    opportunities: (opportunities.data ?? []).map(row => ({
      id: row.id,
      name: row.title,
    })),
  };

  const applicationOptions = (applications.data ?? []).map(row => ({
    id: row.id,
    name: row.company_name
      ? `${row.title} - ${row.company_name}`
      : row.title,
  }));

  let outreachQuery = client.from("job_outreach")
    .select("*").eq("user_id", owner);

  let interviewQuery = client.from("job_interviews")
    .select("*").eq("user_id", owner);

  if (archived) {
    outreachQuery = outreachQuery.not("archived_at", "is", null);
    interviewQuery = interviewQuery.not("archived_at", "is", null);
  } else {
    outreachQuery = outreachQuery.is("archived_at", null);
    interviewQuery = interviewQuery.is("archived_at", null);
  }

  if (q) {
    const safe = q.replace(/[%_\\]/g, "");

    outreachQuery = outreachQuery.ilike("subject", `%${safe}%`);
    interviewQuery = interviewQuery.ilike("title", `%${safe}%`);
  }

  const [outreach, interviews] = await Promise.all([
    outreachQuery.order("occurred_on", { ascending: false })
      .order("id").range(start, start + 20),
    interviewQuery.order("scheduled_at", {
      ascending: true,
      nullsFirst: false,
    }).order("id").range(start, start + 20),
  ]);

  const current = view === "outreach" ? outreach : interviews;

  return (
    <div className="ws-page jobs-page">
      <PageIntro
        title={view === "outreach" ? "Outreach" : "Interviews and assessments"}
        description={view === "outreach"
          ? "Keep track of professional conversations, referrals and follow-ups."
          : "Organize interview preparation, schedules and feedback."}
      />

      <nav className="job-tabs" aria-label="Career activity">
        <Link className="hn-button" data-variant="outline"
          href="/career/jobs">Job Tracker</Link>

        <Link className="hn-button"
          data-variant={view === "outreach" ? "primary" : "outline"}
          href="/career/jobs/activity?view=outreach">
          Outreach
        </Link>

        <Link className="hn-button"
          data-variant={view === "interviews" ? "primary" : "outline"}
          href="/career/jobs/activity?view=interviews">
          Interviews
        </Link>
      </nav>

      <form className="ws-surface job-filter"
        action="/career/jobs/activity">
        <input type="hidden" name="view" value={view} />

        {archived && (
          <input type="hidden" name="archived" value="1" />
        )}

        <label className="job-field">
          <span>Search records</span>
          <input name="q" type="search" defaultValue={q}
            maxLength={120} />
        </label>

        <button type="submit" className="hn-button">Search</button>

        <Link className="hn-button" data-variant="outline"
          href={href(1, !archived)}>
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
            {view === "outreach" ? "Record communication" : "New interview or assessment"}
          </summary>

          {view === "outreach" ? (
            <OutreachForm id={randomUUID()} options={options}
              applications={applicationOptions} />
          ) : applicationOptions.length ? (
            <InterviewForm id={randomUUID()}
              applications={applicationOptions} />
          ) : (
            <p>Create an active job application before scheduling an interview.</p>
          )}
        </details>
      )}

      {current.error ? (
        <p className="job-error" role="alert">
          Could not load records.
        </p>
      ) : !current.data?.length ? (
        <section className="ws-surface job-panel">
          <h2>No records found</h2>
          <p>Your saved career activity will appear here.</p>
        </section>
      ) : null}

      {view === "outreach" &&
        (outreach.data ?? []).slice(0, 20).map(row => (
          <details className="ws-surface job-panel" key={row.id}>
            <summary>
              {row.subject}
              <small>{row.channel} - {row.occurred_on}</small>
            </summary>

            {row.follow_up_on && (
              <p>Follow up: {row.follow_up_on}</p>
            )}

            {!archived && !optionError && (
              <OutreachForm key={row.updated_at} id={row.id}
                row={row} options={options}
                applications={applicationOptions} />
            )}

            {archived && <p>{row.message}</p>}

            <ArchiveJobForm kind="outreach" id={row.id}
              version={row.updated_at} archived={archived} />
          </details>
        ))}

      {view === "interviews" &&
        (interviews.data ?? []).slice(0, 20).map(row => (
          <details className="ws-surface job-panel" key={row.id}>
            <summary>
              {row.title}
              <small>{row.kind} - {row.status}</small>
            </summary>

            <p>
              {row.scheduled_at
                ? new Intl.DateTimeFormat("en-NG", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Africa/Lagos",
                  }).format(new Date(row.scheduled_at)) + " WAT"
                : "Date not scheduled"}
            </p>

            {row.meeting_url && /^https?:\/\//i.test(row.meeting_url) && (
              <a href={row.meeting_url} target="_blank"
                rel="noopener noreferrer">
                Open meeting link
              </a>
            )}

            {!archived && !optionError && (
              <InterviewForm key={row.updated_at} id={row.id}
                row={row} applications={applicationOptions} />
            )}

            {archived && <p>{row.feedback}</p>}

            <ArchiveJobForm kind="interviews" id={row.id}
              version={row.updated_at} archived={archived} />
          </details>
        ))}

      <nav className="job-tabs" aria-label="Record pages">
        {page > 1 && (
          <Link className="hn-button" data-variant="outline"
            href={href(page - 1)}>Previous</Link>
        )}

        <span>Page {page}</span>

        {(current.data?.length ?? 0) > 20 && page < 250 && (
          <Link className="hn-button" data-variant="outline"
            href={href(page + 1)}>Next</Link>
        )}
      </nav>
    </div>
  );
}

export default function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <ActivityContent searchParams={searchParams} />
    </Suspense>
  );
}