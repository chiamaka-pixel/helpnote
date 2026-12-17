export const applicationStatuses = [
  "preparing",
  "applied",
  "awaiting_response",
  "shortlisted",
  "interview",
  "assessment",
  "offer_received",
  "accepted",
  "employer_rejected",
  "withdrawn",
  "offer_declined",
  "position_closed",
] as const;

export type ApplicationStatus =
  typeof applicationStatuses[number];

export const applicationLabels: Record<ApplicationStatus, string> = {
  preparing: "Preparing",
  applied: "Applied",
  awaiting_response: "Awaiting response",
  shortlisted: "Shortlisted",
  interview: "Interview",
  assessment: "Assessment",
  offer_received: "Offer received",
  accepted: "Accepted",
  employer_rejected: "Employer rejected",
  withdrawn: "Withdrawn",
  offer_declined: "Offer declined",
  position_closed: "Position closed",
};

export const opportunityStatuses = [
  "saved", "interested", "not_interested", "closed",
] as const;

export const suggestedJobCategories = [
  "Software Development",
  "Software Engineering",
  "Frontend Development",
  "Backend Development",
  "Full-Stack Development",
  "Web Development",
  "Internship",
  "SIWES / Industrial Training",
  "IT Support",
  "Technical Support",
  "Quality Assurance",
  "Customer Service",
  "Front Desk",
  "HMO and Health Insurance",
  "Healthcare Administration",
  "Administrative Roles",
  "Freelance",
  "Other",
] as const;

export function jobText(
  form: FormData,
  key: string,
  max: number,
  required = false,
): string {
  const raw = form.get(key);

  if (raw !== null && typeof raw !== "string") {
    throw new Error("Invalid text field.");
  }

  const value = (raw ?? "").trim();

  if (required && !value) {
    throw new Error(`${key.replaceAll("_", " ")} is required.`);
  }

  if (value.length > max) {
    throw new Error(`${key.replaceAll("_", " ")} is too long.`);
  }

  return value;
}

export function jobChoice<T extends string>(
  form: FormData,
  key: string,
  options: readonly T[],
  fallback: T,
): T {
  const value = jobText(form, key, 100) || fallback;

  if (!options.includes(value as T)) {
    throw new Error(`Invalid ${key.replaceAll("_", " ")}.`);
  }

  return value as T;
}

export function jobId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function jobReference(form: FormData, key: string) {
  const value = jobText(form, key, 36);

  if (!value) return null;

  if (!jobId(value)) {
    throw new Error("Invalid record reference.");
  }

  return value;
}

export function jobDate(form: FormData, key: string) {
  const value = jobText(form, key, 10);

  if (!value) return null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      value.startsWith("0000")) {
    throw new Error("Enter a valid date.");
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (!Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value) {
    throw new Error("Enter a valid date.");
  }

  return value;
}

export function jobUrl(form: FormData, key: string) {
  const value = jobText(form, key, 500);

  if (!value) return "";

  try {
    const url = new URL(value);

    if (!["http:", "https:"].includes(url.protocol) ||
        url.username || url.password) {
      throw new Error();
    }

    if (url.href.length > 500) throw new Error();

    return url.href;
  } catch {
    throw new Error("Enter a valid HTTP or HTTPS URL.");
  }
}

export function jobMoney(form: FormData, key: string) {
  const value = jobText(form, key, 16);

  if (!value) return null;

  if (!/^\d{1,12}(\.\d{1,2})?$/.test(value)) {
    throw new Error("Enter a valid non-negative salary amount.");
  }

  return Number(value);
}

export function jobCurrency(form: FormData) {
  const value = jobText(form, "currency", 3).toUpperCase() || "NGN";

  if (!/^[A-Z]{3}$/.test(value)) {
    throw new Error("Enter a three-letter currency code.");
  }

  return value;
}

export function isPendingApplication(status: ApplicationStatus) {
  return [
    "applied", "awaiting_response", "shortlisted",
    "interview", "assessment", "offer_received",
  ].includes(status);
}