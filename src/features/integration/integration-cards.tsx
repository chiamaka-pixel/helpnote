import Link from "next/link";
import { calendarSession } from "@/features/calendar/calendar-data";
import { loadIntegrationSummary } from "./integration-data";
import "./integration.css";

const career = [
  ["opportunities","Open job opportunities","/career/jobs"],
  ["applications","Active applications","/career/jobs?view=applications"],
  ["events","Saved active opportunities","/career/events"],
  ["documents","CV and letter drafts","/career/cv"],
  ["courses","Courses","/career/education?view=courses"],
];
const studio = [
  ["clients","Active clients","/studio/freelance?view=clients"],
  ["engagements","Active engagements","/studio/freelance?view=engagements"],
  ["invoices","Unpaid active invoices","/studio/invoices?view=invoices"],
];
export async function IntegrationCards({area}:{area:"career"|"studio"}) {
  const summary=await loadIntegrationSummary(await calendarSession()).catch(()=>null);
  return <section className="hn-integration-section" aria-label={area==="career"?"Career activity":"Studio activity"}>
    <h2>{area==="career"?"Career activity":"Business activity"}</h2>
    {summary===null&&<p role="status" className="ws-inline-hint">Some totals could not load. Open the related workspace to retry.</p>}
    <div className="hn-integration-cards">
      {(area==="career"?career:studio).map(([key,label,url])=><Link key={key} href={url} prefetch={false} className="ws-surface hn-integration-card"><span>{label}</span><strong>{summary?.[key]??"—"}</strong></Link>)}
    </div>
  </section>;
}
