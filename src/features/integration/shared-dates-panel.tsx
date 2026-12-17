import Link from "next/link";
import type { LinkedDate } from "./integration-model";
import { calendarLabel } from "@/features/calendar/calendar-model";
import "./integration.css";

export function SharedDatesPanel({items,limited,description}:{
  items:LinkedDate[]|null;limited?:boolean;description:string;
}) {
  return <section className="ws-surface hn-integration-section hn-integration-dates" aria-label="Linked workspace dates">
    <h2>Linked workspace dates</h2>
    <p className="ws-inline-hint">{description}</p>
    {items===null?<p role="status">Linked dates could not load. Your task reminders remain separate.</p>:items.length===0?<p className="ws-inline-hint">No additional linked dates in this period.</p>:
      <ul className="ws-rows">{items.map(item=><li key={item.key}><Link href={item.href} prefetch={false}><span><strong>{item.title}</strong><small className="ws-result-meta">{item.label} · {calendarLabel(item.day)}</small></span></Link></li>)}</ul>}
    {limited&&<p className="ws-inline-hint">More dates exist. Choose a narrower period in Calendar.</p>}
  </section>;
}
