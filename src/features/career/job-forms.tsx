"use client";

import { useActionState } from "react";
import type { Row } from "@/lib/supabase/database";
import {
  saveJobOutreach,
  saveJobInterview,
  saveJobCategory,
  saveJobOpportunity,
  saveJobApplication,
  setJobArchived,
} from "./job-actions";
import {
  applicationStatuses,
  applicationLabels,
  opportunityStatuses,
} from "./job-model";

type State = { error?: string; message?: string };

export type JobOption = {
  id: string;
  name: string;
};

export type JobOptions = {
  organizations: JobOption[];
  contacts: JobOption[];
  categories: JobOption[];
  opportunities: JobOption[];
};

function Feedback({ state }: { state: State }) {
  return (
    <div aria-live="polite">
      {state.error && (
        <p className="job-error" role="alert">{state.error}</p>
      )}
      {state.message && (
        <p className="job-success">{state.message}</p>
      )}
    </div>
  );
}

function Field({
  name, label, value = "", type = "text",
  required = false, maxLength = 180,
}: {
  name: string;
  label: string;
  value?: string | number | null;
  type?: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <label className="job-field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={value ?? ""}
        required={required}
        maxLength={maxLength}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "0.01" : undefined}
      />
    </label>
  );
}

function Area({
  name, label, value, maxLength = 12000,
}: {
  name: string;
  label: string;
  value?: string;
  maxLength?: number;
}) {
  return (
    <label className="job-field job-wide">
      <span>{label}</span>
      <textarea
        name={name}
        defaultValue={value ?? ""}
        rows={4}
        maxLength={maxLength}
      />
    </label>
  );
}

function Choice({
  name, label, value, options,
}: {
  name: string;
  label: string;
  value?: string | null;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="job-field">
      <span>{label}</span>
      <select name={name} defaultValue={value ?? ""}>
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Reference({
  name, label, value, options,
}: {
  name: string;
  label: string;
  value?: string | null;
  options: JobOption[];
}) {
  const missing = value &&
    !options.some(option => option.id === value);

  return (
    <Choice
      name={name}
      label={label}
      value={value}
      options={[
        { value: "", label: "Not linked" },
        ...(missing ? [{
          value,
          label: "Existing linked record",
        }] : []),
        ...options.map(option => ({
          value: option.id,
          label: option.name,
        })),
      ]}
    />
  );
}

function References({
  options, row,
}: {
  options: JobOptions;
  row?: {
    organization_id: string | null;
    contact_id: string | null;
    category_id: string | null;
  };
}) {
  return <>
    <Reference
      name="organization_id"
      label="Organization"
      value={row?.organization_id}
      options={options.organizations}
    />
    <Reference
      name="contact_id"
      label="Professional contact"
      value={row?.contact_id}
      options={options.contacts}
    />
    <Reference
      name="category_id"
      label="Job category"
      value={row?.category_id}
      options={options.categories}
    />
  </>;
}

function Submit({
  pending, label,
}: {
  pending: boolean;
  label: string;
}) {
  return (
    <button
      className="hn-button"
      type="submit"
      disabled={pending}
    >
      {pending ? "Saving..." : label}
    </button>
  );
}

export function CategoryForm({
  id, row,
}: {
  id: string;
  row?: Row<"job_categories">;
}) {
  const [state, action, pending] = useActionState(
    saveJobCategory.bind(null, id, row?.updated_at ?? null),
    {},
  );

  return (
    <form action={action} className="job-form">
      <Field
        name="name"
        label="Category name"
        value={row?.name}
        required
        maxLength={120}
      />
      <Area
        name="description"
        label="Description"
        value={row?.description}
        maxLength={2000}
      />
      <div className="job-wide">
        <Submit pending={pending} label="Save category" />
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function OpportunityForm({
  id, row, options,
}: {
  id: string;
  row?: Row<"job_opportunities">;
  options: JobOptions;
}) {
  const [state, action, pending] = useActionState(
    saveJobOpportunity.bind(null, id, row?.updated_at ?? null),
    {},
  );

  return (
    <form action={action} className="job-form">
      <Field name="title" label="Job title" value={row?.title} required />
      <Field name="company_name" label="Company name" value={row?.company_name} />
      <References options={options} row={row} />
      <Field name="location" label="Location" value={row?.location} />
      <Field name="industry" label="Industry" value={row?.industry} maxLength={120} />
      <Field name="employment_type" label="Employment type" value={row?.employment_type} maxLength={120} />
      <Field name="seniority" label="Experience level" value={row?.seniority} maxLength={100} />
      <Choice
        name="work_mode"
        label="Work arrangement"
        value={row?.work_mode ?? "unspecified"}
        options={["unspecified","onsite","remote","hybrid"].map(value => ({
          value, label: value,
        }))}
      />
      <Choice
        name="status"
        label="Interest status"
        value={row?.status ?? "saved"}
        options={opportunityStatuses.map(value => ({
          value, label: value.replaceAll("_", " "),
        }))}
      />
      <Field name="source" label="Where you found it" value={row?.source} />
      <Field name="source_url" label="Source URL" type="url" value={row?.source_url} maxLength={500} />
      <Field name="application_url" label="Application URL" type="url" value={row?.application_url} maxLength={500} />
      <Field name="discovered_on" label="Discovered on" type="date" value={row?.discovered_on} />
      <Field name="verified_on" label="Verified on" type="date" value={row?.verified_on} />
      <Field name="deadline" label="Application deadline" type="date" value={row?.deadline} />
      <Field name="salary_min" label="Minimum salary" type="number" value={row?.salary_min} />
      <Field name="salary_max" label="Maximum salary" type="number" value={row?.salary_max} />
      <Field name="currency" label="Currency" value={row?.currency ?? "NGN"} maxLength={3} />
      <Choice
        name="salary_frequency"
        label="Salary frequency"
        value={row?.salary_frequency ?? "unspecified"}
        options={["unspecified","hourly","daily","weekly","monthly","yearly","contract"].map(value => ({
          value, label: value,
        }))}
      />
      <Area name="description" label="Job description" value={row?.description} maxLength={20000} />
      <Area name="requirements" label="Requirements and skills" value={row?.requirements} />
      <Area name="benefits" label="Benefits" value={row?.benefits} maxLength={8000} />
      <Area name="notes" label="Private notes" value={row?.notes} />
      <div className="job-wide">
        <Submit pending={pending} label="Save opportunity" />
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function ApplicationForm({
  id, row, options,
}: {
  id: string;
  row?: Row<"job_applications">;
  options: JobOptions;
}) {
  const [state, action, pending] = useActionState(
    saveJobApplication.bind(null, id, row?.updated_at ?? null),
    {},
  );

  return (
    <form action={action} className="job-form">
      <Field name="title" label="Role applied for" value={row?.title} required />
      <Field name="company_name" label="Company name" value={row?.company_name} />
      <Reference
        name="opportunity_id"
        label="Linked opportunity"
        value={row?.opportunity_id}
        options={options.opportunities}
      />
      <References options={options} row={row} />
      <Choice
        name="status"
        label="Application status"
        value={row?.status ?? "preparing"}
        options={applicationStatuses.map(value => ({
          value, label: applicationLabels[value],
        }))}
      />
      <Field name="method" label="Application method" value={row?.method} maxLength={120} />
      <Field name="reference" label="Application reference" value={row?.reference} />
      <Field name="applied_on" label="Applied on" type="date" value={row?.applied_on} />
      <Field name="response_on" label="Response date" type="date" value={row?.response_on} />
      <Field name="follow_up_on" label="Follow-up date" type="date" value={row?.follow_up_on} />
      <Field name="expected_salary" label="Expected salary" type="number" value={row?.expected_salary} />
      <Field name="currency" label="Currency" value={row?.currency ?? "NGN"} maxLength={3} />
      <Area name="notes" label="Application notes" value={row?.notes} />
      <Area name="feedback" label="Response or rejection feedback" value={row?.feedback} />
      <div className="job-wide">
        <Submit pending={pending} label="Save application" />
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function ArchiveJobForm({
  kind, id, version, archived,
}: {
  kind: "categories" | "opportunities" | "applications" |
    "outreach" | "interviews";
  id: string;
  version: string;
  archived: boolean;
}) {
  const [state, action, pending] = useActionState(
    setJobArchived.bind(null, kind, id, version, !archived),
    {},
  );

  return (
    <form action={action}>
      <button
        type="submit"
        className="hn-button"
        data-variant="outline"
        disabled={pending}
      >
        {pending ? "Updating..." : archived ? "Restore" : "Archive"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function OutreachForm({
  id, row, options, applications,
}: {
  id: string;
  row?: Row<"job_outreach">;
  options: JobOptions;
  applications: JobOption[];
}) {
  const [state, action, pending] = useActionState(
    saveJobOutreach.bind(null, id, row?.updated_at ?? null),
    {},
  );

  return (
    <form action={action} className="job-form">
      <Field name="subject" label="Subject" value={row?.subject} required />

      <Field name="channel" label="Communication channel"
        value={row?.channel} required maxLength={100} />

      <Choice name="direction" label="Direction"
        value={row?.direction ?? "outbound"}
        options={[
          { value: "outbound", label: "Sent by me" },
          { value: "inbound", label: "Received" },
        ]}
      />

      <Reference name="application_id" label="Application"
        value={row?.application_id} options={applications} />

      <Reference name="opportunity_id" label="Opportunity"
        value={row?.opportunity_id} options={options.opportunities} />

      <Reference name="organization_id" label="Organization"
        value={row?.organization_id} options={options.organizations} />

      <Reference name="contact_id" label="Professional contact"
        value={row?.contact_id} options={options.contacts} />

      <Field name="occurred_on" label="Communication date"
        type="date" value={row?.occurred_on} required />

      <Field name="follow_up_on" label="Follow-up date"
        type="date" value={row?.follow_up_on} />

      <Area name="message" label="Message or conversation"
        value={row?.message} maxLength={20000} />

      <Area name="outcome" label="Response and outcome"
        value={row?.outcome} />

      <div className="job-wide">
        <Submit pending={pending} label="Save outreach" />
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function InterviewForm({
  id, row, applications,
}: {
  id: string;
  row?: Row<"job_interviews">;
  applications: JobOption[];
}) {
  const [state, action, pending] = useActionState(
    saveJobInterview.bind(null, id, row?.updated_at ?? null),
    {},
  );

  const local = row?.scheduled_at
    ? new Date(
        Date.parse(row.scheduled_at) + 3600000,
      ).toISOString()
    : "";

  return (
    <form action={action} className="job-form">
      <Field name="title" label="Interview or assessment title"
        value={row?.title} required />

      <Reference name="application_id" label="Job application"
        value={row?.application_id} options={applications} />

      <Choice name="kind" label="Activity type"
        value={row?.kind ?? "interview"}
        options={[
          { value: "interview", label: "Interview" },
          { value: "assessment", label: "Assessment" },
        ]}
      />

      <Choice name="status" label="Status"
        value={row?.status ?? "scheduled"}
        options={[
          "scheduled", "completed", "cancelled",
          "rescheduled", "missed",
        ].map(value => ({ value, label: value }))}
      />

      <Field name="scheduled_date" label="Date"
        type="date" value={local.slice(0, 10)} />

      <Field name="scheduled_time" label="Time (WAT)"
        type="time" value={local.slice(11, 16)} />

      <Field name="location" label="Venue or platform"
        value={row?.location} maxLength={300} />

      <Field name="meeting_url" label="Meeting or assessment URL"
        type="url" value={row?.meeting_url} maxLength={500} />

      <Area name="preparation" label="Preparation and instructions"
        value={row?.preparation} />

      <Area name="feedback" label="Feedback and lessons learned"
        value={row?.feedback} />

      <div className="job-wide">
        <Submit pending={pending} label="Save interview" />
        <Feedback state={state} />
      </div>
    </form>
  );
}