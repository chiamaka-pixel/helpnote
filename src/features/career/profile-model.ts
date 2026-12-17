export const profileKinds = [
  "experience", "education", "skills", "projects", "certifications", "achievements",
] as const;
export type ProfileKind = typeof profileKinds[number];
export const profileLabels: Record<ProfileKind, string> = {
  experience: "Experience", education: "Education", skills: "Skills",
  projects: "Projects", certifications: "Certifications", achievements: "Achievements",
};
export const profileFields = ["full_name","headline","email","phone","location","links","summary"] as const;
export const cvKeys = ["full_name","headline","contact","summary",...profileKinds] as const;
export const letterKeys = ["full_name","contact","recipient","subject","body"] as const;
export type DocKind = "cv" | "cover_letter";
export type DocTemplate = "classic" | "modern";
export const fieldLabels: Record<string,string> = {
  full_name:"Full name", headline:"Professional headline", email:"Email", phone:"Phone",
  location:"Location", links:"Professional links (one per line)", summary:"Professional summary",
  contact:"Contact details", recipient:"Recipient", subject:"Subject", body:"Letter text", ...profileLabels,
};
export function inputText(form: FormData, key: string, max: number, required=false) {
  const v = form.get(key);
  const value = typeof v === "string" ? v.trim() : "";
  if (value.length > max || (required && !value)) throw new Error(`Check ${fieldLabels[key] ?? key.replaceAll("_"," ")}.`);
  return value;
}
export function profileKind(value: string): ProfileKind {
  const kind = profileKinds.find(k=>k===value);
  if (!kind) throw new Error("Choose a profile section.");
  return kind;
}
export function docKind(value: string): DocKind {
  if (value === "cv" || value === "cover_letter") return value;
  throw new Error("Choose a document type.");
}
export function docTemplate(value: string): DocTemplate {
  if (value === "classic" || value === "modern") return value;
  throw new Error("Choose a template.");
}
export function validId(value: unknown): value is string {
  return typeof value==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
export function optionalDate(value: string) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Enter a valid date.");
  const d = new Date(value+"T00:00:00Z");
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10)!==value || value.startsWith("0000")) throw new Error("Enter a valid date.");
  return value;
}
export function evidenceUrl(value: string) {
  if (!value) return "";
  let url: URL;
  try { url=new URL(value); } catch { throw new Error("Enter a valid evidence URL."); }
  if (!["http:","https:"].includes(url.protocol) || url.username || url.password) throw new Error("Use a public-format HTTP or HTTPS URL without credentials.");
  return value;
}
export function docFields(kind: DocKind) { return kind==="cv" ? cvKeys : letterKeys; }
export function readDocument(form: FormData, kind: DocKind) {
  return Object.fromEntries(docFields(kind).map(key=>[key,inputText(form,key, key==="body" || profileKinds.some(k=>k===key) ? 16000 : 6000)]));
}
type Profile = Partial<Record<typeof profileFields[number],string>>;
type Item = {kind: ProfileKind;title:string;organization:string;started_on:string|null;ended_on:string|null;description:string;evidence_url:string};
export function composeDocument(kind: DocKind, profile: Profile | null, items: Item[]) {
  const p=profile ?? {};
  const contact=[p.email,p.phone,p.location,p.links].filter(Boolean).join("\n");
  if (kind==="cover_letter") return {full_name:p.full_name??"",contact,recipient:"",subject:"",body:""};
  const content: Record<string,string> = {full_name:p.full_name??"",headline:p.headline??"",contact,summary:p.summary??""};
  for (const section of profileKinds) {
    content[section] = items.filter(item=>item.kind===section).map(item=>[
      [item.title,item.organization].filter(Boolean).join(" — "),
      [item.started_on,item.ended_on].filter(Boolean).join(" to "),
      item.description,item.evidence_url
    ].filter(Boolean).join("\n")).join("\n\n");
    if(content[section].length>16000) throw new Error("Select fewer profile entries for this CV section.");
  }
  return content;
}
