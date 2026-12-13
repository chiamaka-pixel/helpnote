import type { ComponentPropsWithRef } from "react";
import { Check, ChevronDown } from "lucide-react";
import { uiClass } from "./class-name";

export function FormLabel({ className, ...props }: ComponentPropsWithRef<"label">) {
  return <label {...props} className={uiClass("hn-label", className)} />;
}

export function FieldDescription({ className, ...props }: ComponentPropsWithRef<"p">) {
  return <p {...props} className={uiClass("hn-field-description", className)} />;
}

export function FieldError({ className, ...props }: ComponentPropsWithRef<"p">) {
  return <p {...props} className={uiClass("hn-field-error", className)} />;
}

export function TextInput({ className, type = "text", ...props }: ComponentPropsWithRef<"input">) {
  return <input {...props} type={type} className={uiClass("hn-control", className)} />;
}

export function Textarea({ className, ...props }: ComponentPropsWithRef<"textarea">) {
  return <textarea {...props} className={uiClass("hn-control hn-textarea", className)} />;
}

export function Select({ className, ...props }: Omit<ComponentPropsWithRef<"select">, "multiple" | "size">) {
  return (
    <span className={uiClass("hn-select", className)}>
      <select {...props} className="hn-control" />
      <ChevronDown aria-hidden="true" size={16} />
    </span>
  );
}

type ToggleProps = Omit<ComponentPropsWithRef<"input">, "type" | "role">;

export function Checkbox({ className, ...props }: ToggleProps) {
  return (
    <span className={uiClass("hn-checkbox", className)}>
      <input {...props} type="checkbox" />
      <span aria-hidden="true" className="hn-checkbox-box"><Check size={14} strokeWidth={2.5} /></span>
    </span>
  );
}

export function Switch({ className, ...props }: ToggleProps) {
  return (
    <span className={uiClass("hn-switch", className)}>
      <input {...props} type="checkbox" role="switch" />
      <span aria-hidden="true" className="hn-switch-track" />
    </span>
  );
}
