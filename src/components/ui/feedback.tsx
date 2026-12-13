import type { ComponentPropsWithRef, ReactNode } from "react";
import { CircleAlert, CircleCheck, CircleDot, Info, TriangleAlert } from "lucide-react";
import { uiClass } from "./class-name";

const statusIcons = {
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
  recording: CircleDot,
  information: Info,
};

type Status = keyof typeof statusIcons;

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentPropsWithRef<"span"> & { tone?: Status | "neutral" }) {
  return <span {...props} className={uiClass("hn-badge", className)} data-tone={tone} />;
}

export function Separator({
  orientation = "horizontal",
  decorative = true,
  className,
}: {
  orientation?: "horizontal" | "vertical";
  decorative?: boolean;
  className?: string;
}) {
  return (
    <div
      className={uiClass("hn-separator", className)}
      data-orientation={orientation}
      role={decorative ? undefined : "separator"}
      aria-orientation={decorative ? undefined : orientation}
      aria-hidden={decorative || undefined}
    />
  );
}

export function Alert({
  tone = "information",
  title,
  children,
  announce,
}: {
  tone?: Status;
  title: string;
  children?: ReactNode;
  announce?: "polite" | "assertive";
}) {
  const Icon = statusIcons[tone];
  const role = announce === "assertive" ? "alert" : announce === "polite" ? "status" : undefined;

  return (
    <div className="hn-alert" data-tone={tone} role={role}>
      <Icon aria-hidden="true" size={18} />
      <div>
        <strong>{title}</strong>
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: ReactNode;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="hn-empty">
      {icon && <span aria-hidden="true">{icon}</span>}
      <strong>{title}</strong>
      <p>{children}</p>
      {action}
    </div>
  );
}

export function Skeleton({ className, ...props }: ComponentPropsWithRef<"span">) {
  return <span {...props} aria-hidden="true" className={uiClass("hn-skeleton", className)} />;
}
