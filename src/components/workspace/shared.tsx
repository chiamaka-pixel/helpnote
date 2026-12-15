import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function PageIntro({ title, description, aside }: { title: string; description?: string; aside?: ReactNode }) {
  return (
    <div className="ws-page-intro">
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {aside}
    </div>
  );
}

export function SectionHeading({ title, href, linkLabel, count }: { title: string; href: string; linkLabel: string; count?: number }) {
  return <div className="ws-section-heading"><h2>{title}{count !== undefined && <> <span className="ws-section-count">{count}</span></>}</h2><Link href={href}>{linkLabel}<ArrowUpRight size={14} aria-hidden="true" /></Link></div>;
}

export function WorkspaceEmpty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="ws-empty">
      <span className="ws-square"><Icon size={18} aria-hidden="true" /></span>
      <div><p>{title}</p><span>{children}</span></div>
    </div>
  );
}

export function WorkspaceLoading() {
  return <div className="ws-page" role="status">Opening workspace…</div>;
}
