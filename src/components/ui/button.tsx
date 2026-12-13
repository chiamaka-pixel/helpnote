"use client";

import type { ComponentPropsWithRef } from "react";
import { LoaderCircle } from "lucide-react";
import { uiClass } from "./class-name";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";

type ButtonProps = ComponentPropsWithRef<"button"> & {
  variant?: ButtonVariant;
  loading?: boolean;
};

export function Button({
  type = "button",
  variant = "primary",
  loading = false,
  className,
  children,
  onClick,
  "aria-disabled": ariaDisabled,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={uiClass("hn-button", className)}
      data-variant={variant}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      aria-disabled={loading || ariaDisabled}
      onClick={(event) => {
        if (loading || ariaDisabled === true || ariaDisabled === "true") {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      {loading && <LoaderCircle aria-hidden="true" className="hn-spinner" />}
      {children}
    </button>
  );
}

type IconButtonProps = ButtonProps & { "aria-label": string };

export function IconButton({ className, variant = "ghost", ...props }: IconButtonProps) {
  return <Button {...props} variant={variant} className={uiClass("hn-icon-button", className)} />;
}
