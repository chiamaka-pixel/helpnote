import type { ReactNode } from "react";
import { AppearanceSelect } from "@/components/appearance-select";
import { BrandMark, Wordmark } from "@/components/brand";
import { LuminousField } from "@/components/workspace/luminous-field";

export function AuthFrame({ title, description, children, footer }: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="ws-auth" aria-labelledby="auth-title">
      <LuminousField orbit />
      <div className="ws-auth-card">
        <div className="ws-brand"><BrandMark /><Wordmark /></div>
        <div className="ws-auth-heading">
          <h1 id="auth-title">{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {children}
        {footer && <div className="ws-auth-footer">{footer}</div>}
      </div>
      <AppearanceSelect className="ws-sidebar-theme ws-auth-theme" />
    </main>
  );
}
