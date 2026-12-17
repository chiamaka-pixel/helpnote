"use server";

import { revalidatePath } from "next/cache";
import { directorySession } from "./directory-data";
import {
  applicationStatuses,
  opportunityStatuses,
  jobText,
  jobChoice,
  jobReference,
  jobDate,
  jobUrl,
  jobMoney,
  jobCurrency,
  jobId,
} from "./job-model";

type State = { error?: string; message?: string };

function refreshCareer() {
  revalidatePath("/career", "layout");
  revalidatePath("/career/jobs");
}

export async function saveJobCategory(
  id: string,
  version: string | null,
  _previous: State,
  form: FormData,
): Promise<State> {
  const session = await directorySession(true);

  if (!session || !jobId(id)) {
    return { error: "Category unavailable." };
  }

  try {
    const values = {
      name: jobText(form, "name", 120, true),
      description: jobText(form, "description", 2000),
    };

    const table = session.client.from("job_categories");

    const result = version === null
      ? await table.upsert(
          { ...values, id, user_id: session.owner },
          { onConflict: "id", ignoreDuplicates: true },
        )
      : await table.update(values)
          .eq("id", id)
          .eq("user_id", session.owner)
          .eq("updated_at", version)
          .is("archived_at", null)
          .select("id")
          .maybeSingle();

    if (result.error || (version !== null && !result.data)) {
      return { error: "Could not save category. Check for duplicates or newer changes." };
    }

    refreshCareer();
    return { message: "Category saved." };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

export async function saveJobOpportunity(
  id: string,
  version: string | null,
  _previous: State,
  form: FormData,
): Promise<State> {
  const session = await directorySession(true);

  if (!session || !jobId(id)) {
    return { error: "Opportunity unavailable." };
  }

  try {
    const salaryMin = jobMoney(form, "salary_min");
    const salaryMax = jobMoney(form, "salary_max");

    if (salaryMin !== null && salaryMax !== null &&
        salaryMin > salaryMax) {
      return { error: "Minimum salary cannot exceed maximum salary." };
    }

    const values = {
      title: jobText(form, "title", 180, true),
      company_name: jobText(form, "company_name", 180),
      organization_id: jobReference(form, "organization_id"),
      contact_id: jobReference(form, "contact_id"),
      category_id: jobReference(form, "category_id"),
      description: jobText(form, "description", 20000),
      location: jobText(form, "location", 180),
      industry: jobText(form, "industry", 120),
      employment_type: jobText(form, "employment_type", 120),
      seniority: jobText(form, "seniority", 100),
      work_mode: jobChoice(
        form, "work_mode",
        ["unspecified", "onsite", "remote", "hybrid"] as const,
        "unspecified",
      ),
      requirements: jobText(form, "requirements", 12000),
      benefits: jobText(form, "benefits", 8000),
      source: jobText(form, "source", 180),
      source_url: jobUrl(form, "source_url"),
      application_url: jobUrl(form, "application_url"),
      discovered_on: jobDate(form, "discovered_on"),
      verified_on: jobDate(form, "verified_on"),
      deadline: jobDate(form, "deadline"),
      salary_min: salaryMin,
      salary_max: salaryMax,
      currency: jobCurrency(form),
      salary_frequency: jobChoice(
        form, "salary_frequency",
        ["unspecified", "hourly", "daily", "weekly",
         "monthly", "yearly", "contract"] as const,
        "unspecified",
      ),
      notes: jobText(form, "notes", 12000),
      status: jobChoice(
        form, "status", opportunityStatuses, "saved",
      ),
    };

    const table = session.client.from("job_opportunities");

    const result = version === null
      ? await table.upsert(
          { ...values, id, user_id: session.owner },
          { onConflict: "id", ignoreDuplicates: true },
        )
      : await table.update(values)
          .eq("id", id)
          .eq("user_id", session.owner)
          .eq("updated_at", version)
          .is("archived_at", null)
          .select("id")
          .maybeSingle();

    if (result.error || (version !== null && !result.data)) {
      return { error: "Could not save opportunity. Check the selected records or refresh." };
    }

    refreshCareer();
    return { message: "Opportunity saved." };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

export async function saveJobApplication(
  id: string,
  version: string | null,
  _previous: State,
  form: FormData,
): Promise<State> {
  const session = await directorySession(true);

  if (!session || !jobId(id)) {
    return { error: "Application unavailable." };
  }

  try {
    const values = {
      title: jobText(form, "title", 180, true),
      company_name: jobText(form, "company_name", 180),
      opportunity_id: jobReference(form, "opportunity_id"),
      organization_id: jobReference(form, "organization_id"),
      contact_id: jobReference(form, "contact_id"),
      category_id: jobReference(form, "category_id"),
      method: jobText(form, "method", 120),
      reference: jobText(form, "reference", 180),
      status: jobChoice(
        form, "status", applicationStatuses, "preparing",
      ),
      applied_on: jobDate(form, "applied_on"),
      response_on: jobDate(form, "response_on"),
      follow_up_on: jobDate(form, "follow_up_on"),
      expected_salary: jobMoney(form, "expected_salary"),
      currency: jobCurrency(form),
      notes: jobText(form, "notes", 12000),
      feedback: jobText(form, "feedback", 12000),
    };

    const table = session.client.from("job_applications");

    const result = version === null
      ? await table.upsert(
          { ...values, id, user_id: session.owner },
          { onConflict: "id", ignoreDuplicates: true },
        )
      : await table.update(values)
          .eq("id", id)
          .eq("user_id", session.owner)
          .eq("updated_at", version)
          .is("archived_at", null)
          .select("id")
          .maybeSingle();

    if (result.error || (version !== null && !result.data)) {
      return { error: "Could not save application. Check the selected records or refresh." };
    }

    refreshCareer();
    return { message: "Application saved." };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

export async function setJobArchived(
  kind: "categories" | "opportunities" | "applications" |
        "outreach" | "interviews",
  id: string,
  version: string,
  archived: boolean,
  _previous: State,
  _form: FormData,
): Promise<State> {
  void _previous;
  void _form;

  const session = await directorySession(true);

  if (!session || !jobId(id)) {
    return { error: "Record unavailable." };
  }

  const tables = {
    categories: "job_categories",
    opportunities: "job_opportunities",
    applications: "job_applications",
    outreach: "job_outreach",
    interviews: "job_interviews",
  } as const;

  if (!Object.hasOwn(tables, kind)) {
    return { error: "Invalid record type." };
  }

  const { data, error } = await session.client
    .from(tables[kind])
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("user_id", session.owner)
    .eq("updated_at", version)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Could not update record. Refresh and try again." };
  }

  refreshCareer();

  return {
    message: archived ? "Record archived." : "Record restored.",
  };
}

export async function saveJobOutreach(
  id: string,
  version: string | null,
  _previous: State,
  form: FormData,
): Promise<State> {
  const session = await directorySession(true);

  if (!session || !jobId(id)) {
    return { error: "Outreach record unavailable." };
  }

  try {
    const occurredOn = jobDate(form, "occurred_on");

    if (!occurredOn) {
      return { error: "Communication date is required." };
    }

    const values = {
      subject: jobText(form, "subject", 180, true),
      application_id: jobReference(form, "application_id"),
      opportunity_id: jobReference(form, "opportunity_id"),
      organization_id: jobReference(form, "organization_id"),
      contact_id: jobReference(form, "contact_id"),
      channel: jobText(form, "channel", 100, true),
      direction: jobChoice(
        form, "direction",
        ["outbound", "inbound"] as const,
        "outbound",
      ),
      message: jobText(form, "message", 20000),
      outcome: jobText(form, "outcome", 12000),
      occurred_on: occurredOn,
      follow_up_on: jobDate(form, "follow_up_on"),
    };

    const table = session.client.from("job_outreach");

    const result = version === null
      ? await table.upsert(
          { ...values, id, user_id: session.owner },
          { onConflict: "id", ignoreDuplicates: true },
        )
      : await table.update(values)
          .eq("id", id)
          .eq("user_id", session.owner)
          .eq("updated_at", version)
          .is("archived_at", null)
          .select("id")
          .maybeSingle();

    if (result.error || (version !== null && !result.data)) {
      return { error: "Could not save outreach. Refresh and check the selected records." };
    }

    refreshCareer();

    return { message: "Outreach saved." };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

export async function saveJobInterview(
  id: string,
  version: string | null,
  _previous: State,
  form: FormData,
): Promise<State> {
  const session = await directorySession(true);

  if (!session || !jobId(id)) {
    return { error: "Interview record unavailable." };
  }

  try {
    const applicationId = jobReference(form, "application_id");

    if (!applicationId) {
      return { error: "Select a job application." };
    }

    const date = jobDate(form, "scheduled_date");
    const time = jobText(form, "scheduled_time", 5);

    if (Boolean(date) !== Boolean(time)) {
      return { error: "Enter both the interview date and time." };
    }

    let scheduledAt: string | null = null;

    if (date && time) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
        return { error: "Enter a valid interview time." };
      }

      scheduledAt = new Date(
        `${date}T${time}:00+01:00`,
      ).toISOString();
    }

    const values = {
      application_id: applicationId,
      title: jobText(form, "title", 180, true),
      kind: jobChoice(
        form, "kind",
        ["interview", "assessment"] as const,
        "interview",
      ),
      scheduled_at: scheduledAt,
      location: jobText(form, "location", 300),
      meeting_url: jobUrl(form, "meeting_url"),
      status: jobChoice(
        form, "status",
        ["scheduled", "completed", "cancelled",
         "rescheduled", "missed"] as const,
        "scheduled",
      ),
      preparation: jobText(form, "preparation", 12000),
      feedback: jobText(form, "feedback", 12000),
    };

    const table = session.client.from("job_interviews");

    const result = version === null
      ? await table.upsert(
          { ...values, id, user_id: session.owner },
          { onConflict: "id", ignoreDuplicates: true },
        )
      : await table.update(values)
          .eq("id", id)
          .eq("user_id", session.owner)
          .eq("updated_at", version)
          .is("archived_at", null)
          .select("id")
          .maybeSingle();

    if (result.error || (version !== null && !result.data)) {
      return { error: "Could not save interview. Refresh and check the selected application." };
    }

    refreshCareer();

    return { message: "Interview saved." };
  } catch (error) {
    return { error: (error as Error).message };
  }
}