"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AudioLines, CheckSquare, FileText, Folder, LayoutGrid, Menu, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, UserRound } from "lucide-react";
import { AppearanceSelect } from "@/components/appearance-select";
import { BrandMark, Wordmark } from "@/components/brand";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays";
import { WorkspaceProvider, useWorkspace } from "./session";

const navigation = [
  { href: "/", label: "Dashboard", icon: LayoutGrid },
  { href: "/notes", label: "My Notes", icon: FileText },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/voice-notes", label: "Voice Notes", icon: AudioLines },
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
  return (
    <Link className="ws-personal" href="/settings" onClick={onNavigate}>
      <span className="ws-avatar"><UserRound size={16} aria-hidden="true" /></span>
      <span className="ws-personal-text"><strong>Personal workspace</strong><small>Session only</small></span>
    </Link>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { createNote } = useWorkspace();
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
          <AppearanceSelect className="ws-sidebar-theme" />
          <Personal />
        </div>
      </aside>
      <div className="ws-body">
        <header className="ws-header">
          <div className="ws-header-location">
            <div className="ws-mobile-nav">
              <Dialog open={drawer} onOpenChange={setDrawer} className="ws-nav-drawer" trigger={<IconButton aria-label="Open navigation"><Menu aria-hidden="true" /></IconButton>} title="Workspace" description="Navigate your HelpNote workspace.">
                <Navigation pathname={pathname} onNavigate={() => setDrawer(false)} />
                <AppearanceSelect className="ws-sidebar-theme" /><Personal onNavigate={() => setDrawer(false)} />
              </Dialog>
            </div>
            <span className="ws-header-breadcrumb">Workspace <span aria-hidden="true">/</span></span>
            <strong>{current?.label ?? "HelpNote"}</strong>
          </div>
          <div className="ws-header-actions">
            <Link className="hn-button hn-icon-button" data-variant="ghost" href="/search" aria-label="Search workspace" title="Search workspace (Ctrl or ⌘ + K)"><Search size={18} aria-hidden="true" /></Link>
            {creation && <Link className="hn-button ws-header-create" href={creation.href}><Plus aria-hidden="true" />{creation.label}</Link>}
            {(pathname === "/" || pathname === "/notes") && <Button className="ws-header-create" onClick={() => router.push(`/notes?id=${createNote()}`)}><Plus aria-hidden="true" />New note</Button>}
          </div>
        </header>
        <main id="workspace-content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  return <WorkspaceProvider><Shell>{children}</Shell></WorkspaceProvider>;
}
