"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AudioLines, CheckSquare, FileText, Folder, LayoutGrid, Menu, PanelLeftClose, PanelLeftOpen, Plus, ScanText, Search, Settings, UserRound } from "lucide-react";
import { AppearanceSelect } from "@/components/appearance-select";
import { BrandMark, Wordmark } from "@/components/brand";
import { Button, IconButton } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Dialog } from "@/components/ui/overlays";
import type { WorkspaceData } from "./model";
import { WorkspaceProvider, useWorkspace } from "./session";

const navigation = [
  { href: "/", label: "Overview", icon: LayoutGrid },
  { href: "/notes", label: "My Notes", icon: FileText },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/voice-notes", label: "Voice Notes", icon: AudioLines },
  { href: "/scanner", label: "Document Scanner", icon: ScanText },
  { href: "/search", label: "Search", icon: Search },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function Navigation({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Workspace navigation" className="ws-nav">
      {navigation.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} onClick={onNavigate} aria-label={label} title={label} aria-current={pathname === href ? "page" : undefined}>
          <Icon size={17} aria-hidden="true" /><span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

function Personal({ onNavigate }: { onNavigate?: () => void }) {
  const { email } = useWorkspace();
  return (
    <Link className="ws-personal" href="/settings" onClick={onNavigate}>
      <span className="ws-avatar"><UserRound size={16} aria-hidden="true" /></span>
      <span className="ws-personal-text"><strong>Personal workspace</strong>{email && <small>{email}</small>}</span>
    </Link>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { createNote, busy, updatePreferences, operationError, clearError, saves } = useWorkspace();
  const failed = Object.entries(saves.statuses).filter(([, { status }]) => status === "error");
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const current = navigation.find(({ href }) => href === pathname);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 58rem)");
    function closeDrawer(event: MediaQueryListEvent) {
      if (event.matches) setDrawer(false);
    }
    desktop.addEventListener("change", closeDrawer);
    return () => desktop.removeEventListener("change", closeDrawer);
  }, []);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      setDrawer(false);
      if (pathname === "/search") document.getElementById("workspace-search")?.focus();
      else router.push("/search");
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [pathname, router]);

  const creation = pathname === "/tasks" ? { label: "New task", href: "/tasks?new=1" }
    : pathname === "/projects" ? { label: "New project", href: "/projects?new=1" } : null;

  return (
    <div className="workspace" data-collapsed={collapsed || undefined}>
      <a href="#workspace-content" className="ws-skip">Skip to content</a>
      <aside className="ws-sidebar">
        <div className="ws-sidebar-top">
          <Link className="ws-brand" href="/" aria-label="HelpNote home"><BrandMark /><Wordmark /></Link>
          <IconButton aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </IconButton>
        </div>
        <Navigation pathname={pathname} />
        <div className="ws-sidebar-bottom">
          <AppearanceSelect className="ws-sidebar-theme" onPreferenceChange={(theme) => updatePreferences({ theme })} />
          <Personal />
        </div>
      </aside>
      <div className="ws-body">
        <header className="ws-header">
          <div className="ws-header-location">
            <div className="ws-mobile-nav">
              <Dialog open={drawer} onOpenChange={setDrawer} className="ws-nav-drawer" trigger={<IconButton aria-label="Open navigation"><Menu aria-hidden="true" /></IconButton>} title="Workspace" description="Navigate your HelpNote workspace.">
                <Navigation pathname={pathname} onNavigate={() => setDrawer(false)} />
                <AppearanceSelect className="ws-sidebar-theme" onPreferenceChange={(theme) => updatePreferences({ theme })} /><Personal onNavigate={() => setDrawer(false)} />
              </Dialog>
            </div>
            <Link href="/" className="ws-mobile-brand" aria-label="HelpNote home"><BrandMark /><Wordmark /></Link>
            <span className="ws-header-breadcrumb">Workspace <span aria-hidden="true">/</span></span>
            <strong className="ws-header-page">{current?.label ?? "HelpNote"}</strong>
          </div>
          <div className="ws-header-actions">
            <Link className="hn-button ws-header-search" data-variant="outline" href="/search" title="Search workspace (Ctrl or ⌘ + K)">
              <Search size={16} aria-hidden="true" /><span>Search workspace</span><kbd aria-hidden="true">Ctrl K</kbd>
            </Link>
            {creation && <Link className="hn-button ws-header-create" href={creation.href}><Plus aria-hidden="true" />{creation.label}</Link>}
            {(pathname === "/" || pathname === "/notes") && <Button className="ws-header-create" loading={busy.includes("create-note")} onClick={async () => {
              const id = await createNote();
              if (id) router.push(`/notes?id=${id}`);
            }}><Plus aria-hidden="true" />New note</Button>}
          </div>
        </header>
        <main id="workspace-content" tabIndex={-1}>
          {(operationError || failed.length > 0) && <div className="ws-page ws-save-alerts">
            {operationError && <Alert tone="error" announce="assertive" title={operationError}><Button variant="ghost" onClick={clearError}>Dismiss</Button></Alert>}
            {failed.length > 0 && <Alert tone="error" announce="assertive" title="Some changes could not be saved">
              {failed.some(([, entry]) => entry.conflict) && <p>A note changed elsewhere or was deleted. Copy your unsaved edits before reloading the workspace.</p>}
              {failed.some(([, entry]) => !entry.conflict) && <Button variant="outline" onClick={() => failed.forEach(([key, entry]) => {
                if (!entry.conflict) saves.retry(key);
              })}>Retry saves</Button>}
            </Alert>}
          </div>}
          {children}
        </main>
      </div>
    </div>
  );
}

export function WorkspaceShell({ children, initial }: { children: ReactNode; initial: WorkspaceData }) {
  return <WorkspaceProvider initial={initial}><Shell>{children}</Shell></WorkspaceProvider>;
}
