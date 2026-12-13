"use client";

import type { ComponentProps, ReactElement, ReactNode } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import * as RadixMenu from "@radix-ui/react-dropdown-menu";
import * as RadixTooltip from "@radix-ui/react-tooltip";
import { X } from "lucide-react";
import { IconButton } from "./button";
import { uiClass } from "./class-name";

type DialogProps = ComponentProps<typeof RadixDialog.Root> & {
  trigger: ReactElement;
  title: string;
  description: string;
  footer?: ReactNode;
  className?: string;
};

export function Dialog({ trigger, title, description, children, footer, className, ...props }: DialogProps) {
  return (
    <RadixDialog.Root {...props}>
      <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="hn-dialog-overlay" />
        <RadixDialog.Content className={uiClass("hn-dialog", className)}>
          <RadixDialog.Title className="hn-dialog-title">{title}</RadixDialog.Title>
          <RadixDialog.Description className="hn-dialog-description">{description}</RadixDialog.Description>
          {children}
          {footer && <div className="hn-dialog-footer">{footer}</div>}
          <RadixDialog.Close asChild>
            <IconButton className="hn-dialog-close" aria-label="Close dialog">
              <X aria-hidden="true" />
            </IconButton>
          </RadixDialog.Close>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export const DialogClose = RadixDialog.Close;

type DropdownProps = ComponentProps<typeof RadixMenu.Root> & {
  trigger: ReactElement;
  align?: ComponentProps<typeof RadixMenu.Content>["align"];
};

export function DropdownMenu({ trigger, children, align = "start", ...props }: DropdownProps) {
  return (
    <RadixMenu.Root {...props}>
      <RadixMenu.Trigger asChild>{trigger}</RadixMenu.Trigger>
      <RadixMenu.Portal>
        <RadixMenu.Content className="hn-menu" align={align} sideOffset={6}>
          {children}
        </RadixMenu.Content>
      </RadixMenu.Portal>
    </RadixMenu.Root>
  );
}

export function DropdownItem({ className, ...props }: ComponentProps<typeof RadixMenu.Item>) {
  return <RadixMenu.Item {...props} className={uiClass("hn-menu-item", className)} />;
}

export function DropdownSeparator() {
  return <RadixMenu.Separator className="hn-menu-separator" />;
}

export function Tooltip({ label, children }: { label: string; children: ReactElement }) {
  return (
    <RadixTooltip.Provider delayDuration={250}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content className="hn-tooltip" sideOffset={8}>{label}</RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
