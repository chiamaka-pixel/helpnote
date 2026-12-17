"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { AudioLines, Banknote, Bell, BookOpen, BriefcaseBusiness, CalendarDays, CheckSquare, Clock, FileText, Folder, Home, Inbox, Menu, PanelLeftClose, PanelLeftOpen, Plus, ScanText, Search, Settings, ShoppingBasket, Target, UserRound, Users, type LucideIcon } from "lucide-react";
import { AppearanceSelect } from "@/components/appearance-select";
import { BrandMark, Wordmark } from "@/components/brand";
import { Button, IconButton } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Dialog } from "@/components/ui/overlays";
import type { WorkspaceData } from "./model";
import { WorkspaceProvider, useWorkspace } from "./session";

type Destination = { href: string; label: string; icon: LucideIcon };
type WorkspaceKey = "personal" | "career" | "education" | "studio";
type NavigationGroup = { label: string; links: Destination[] };

const workspaces: Record<WorkspaceKey, Destination & { groups: NavigationGroup[] }> = {
  personal: {
    href: "/", label: "Personal", icon: Home,
    groups: [
      { label: "Plan", links: [
        { href: "/", label: "Overview", icon: Home },
        { href: "/planner", label: "Daily planner", icon: CalendarDays },
        { href: "/review", label: "Weekly review", icon: BookOpen },
        { href: "/calendar", label: "Calendar", icon: CalendarDays },
        { href: "/reminders", label: "Reminders", icon: Bell },
        { href: "/tasks", label: "Tasks", icon: CheckSquare },
        { href: "/shifts", label: "Work schedules", icon: Clock },
        { href: "/recurring", label: "Recurring schedules", icon: Clock },
        { href: "/habits", label: "Habits", icon: CheckSquare },
        { href: "/goals", label: "Goals", icon: Target },
      ] },
      { label: "Capture", links: [
        { href: "/capture", label: "Inbox", icon: Inbox },
        { href: "/notes", label: "My Notes", icon: FileText },
        { href: "/voice-notes", label: "Voice Notes", icon: AudioLines },
        { href: "/scanner", label: "Document Scanner", icon: ScanText },
        { href: "/journal", label: "Journal", icon: BookOpen },
        { href: "/lists", label: "Shopping lists", icon: ShoppingBasket },
      ] },
      { label: "Money", links: [{ href: "/expenses", label: "Personal finance", icon: Banknote }] },
    ],
  },
  career: {
    href: "/career", label: "Career & Growth", icon: BriefcaseBusiness,
    groups: [{ label: "Career", links: [
      { href: "/career", label: "Career overview", icon: BriefcaseBusiness },
      { href: "/career/jobs", label: "Job Tracker", icon: BriefcaseBusiness },
      { href: "/career/profile", label: "Professional profile", icon: UserRound },
      { href: "/career/cv", label: "CV Studio", icon: FileText },
      { href: "/career/events", label: "Tech events & hackathons", icon: CalendarDays },
      { href: "/career/jobs/activity?view=outreach", label: "Outreach", icon: BriefcaseBusiness },
      { href: "/career/jobs/activity?view=interviews", label: "Interviews", icon: BriefcaseBusiness },
      { href: "/career/people", label: "Organizations & contacts", icon: Users },
    ] }],
  },
  education: {
    href: "/career/education",
    label: "Education & Learning",
    icon: BookOpen,
    groups: [{ label: "Education", links: [
      { href: "/career/education", label: "Education & SIWES", icon: BookOpen },
      { href: "/career/toolkit", label: "Developer Toolkit", icon: FileText },
    ] }],
  },
  studio: {
    href: "/studio", label: "Business & Software Studio", icon: Folder,
    groups: [{ label: "Studio", links: [
      { href: "/studio", label: "Studio overview", icon: Home },
      { href: "/projects", label: "Projects", icon: Folder },
      { href: "/studio/freelance", label: "Freelance & clients", icon: BriefcaseBusiness },
      { href: "/studio/invoices", label: "Finance & invoicing", icon: Banknote },
      { href: "/studio/finance", label: "Business finance", icon: Banknote },
    ] }],
  },
};

const workspaceKeys: WorkspaceKey[] = ["personal", "career", "education", "studio"];
const sharedLinks: Destination[] = [
  { href: "/search", label: "Search", icon: Search },
  { href: "/settings", label: "Settings", icon: Settings },
];
const preferencesEvent = "helpnote-navigation-preferences";
const sidebarPreference = "helpnote-secondary-sidebar";
const workspacePreference = "helpnote-last-workspace";

function readPreference(key: string) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

function writePreference(key: string, value: string) {
  try { window.localStorage.setItem(key, value); } catch { return; }
  window.dispatchEvent(new Event(preferencesEvent));
}

function subscribeToPreferences(listener: () => void) {
  window.addEventListener(preferencesEvent, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(preferencesEvent, listener);
    window.removeEventListener("storage", listener);
  };
}

function matchesRoute(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

function routeWorkspace(pathname: string): WorkspaceKey | undefined {
  if (matchesRoute(pathname, "/projects") || matchesRoute(pathname, "/studio")) return "studio";
  if (matchesRoute(pathname, "/career/education") || matchesRoute(pathname, "/career/toolkit")) return "education";
  if (matchesRoute(pathname, "/career")) return "career";
  if (["/search", "/settings", "/capture"].includes(pathname)) return undefined;
  return "personal";
}

function Navigation({ current, groups, onNavigate }: { current: string; groups: NavigationGroup[]; onNavigate?: () => void }) {
  return (
    <nav aria-label="Workspace navigation" className="ws-nav">
      {groups.map(({ label, links }) => (
        <div className="ws-nav-group" key={label}>
          <h2>{label}</h2>
          {links.map(({ href, label: linkLabel, icon: Icon }) => (
            <Link key={href} href={href} onClick={onNavigate} aria-current={current === href ? "page" : undefined}>
              <Icon size={17} aria-hidden="true" /><span>{linkLabel}</span>
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

function WorkspaceSwitcher({ active, onNavigate }: { active: WorkspaceKey; onNavigate?: () => void }) {
  return (
    <nav aria-label="Switch workspace" className="ws-switcher">
      {workspaceKeys.map((key) => {
        const { href, label, icon: Icon } = workspaces[key];
        return <Link key={key} href={href} title={label} aria-label={label} aria-current={active === key ? "true" : undefined}
          onClick={() => { writePreference(workspacePreference, key); onNavigate?.(); }} className="ws-rail-link">
          <Icon size={19} aria-hidden="true" /><span>{label}</span>
        </Link>;
      })}
    </nav>
  );
}

function AccountLink({ onNavigate }: { onNavigate?: () => void }) {
  const { email } = useWorkspace();
  return (
    <Link className="ws-personal" href="/settings" onClick={onNavigate}>
      <span className="ws-avatar"><UserRound size={16} aria-hidden="true" /></span>
      <span className="ws-personal-text"><strong>Account</strong>{email && <small>{email}</small>}</span>
    </Link>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { createNote, busy, updatePreferences, operationError, clearError, saves } = useWorkspace();
  const failed = Object.entries(saves.statuses).filter(([, { status }]) => status === "error");
  const [drawer, setDrawer] = useState(false);
  const collapsed = useSyncExternalStore(subscribeToPreferences, () => readPreference(sidebarPreference) === "closed", () => false);
  const lastWorkspace = useSyncExternalStore(subscribeToPreferences, () => readPreference(workspacePreference), () => null);
  const detectedWorkspace = routeWorkspace(pathname);
  const workspaceKey = detectedWorkspace ?? (lastWorkspace === "career" || lastWorkspace === "education" || lastWorkspace === "studio" ? lastWorkspace : "personal");
  const workspace = workspaces[workspaceKey];
  const current = [...sharedLinks, ...workspace.groups.flatMap(({ links }) => links), ...workspaces.personal.groups.flatMap(({ links }) => links)]
    .filter(({ href }) => matchesRoute(pathname, href))
    .sort((a, b) => b.href.length - a.href.length)[0];

  useEffect(() => { if (detectedWorkspace) writePreference(workspacePreference, detectedWorkspace); }, [detectedWorkspace]);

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

  const creation = pathname === "/tasks" ? { label: "New task", href: "/tasks?new=1" } : null;

  return (
    <div className="workspace" data-collapsed={collapsed || undefined}>
      <a href="#workspace-content" className="ws-skip">Skip to content</a>
      <aside className="ws-rail" aria-label="Main navigation">
        <Link className="ws-rail-brand" href="/" aria-label="HelpNote home" title="HelpNote"><BrandMark /></Link>
        <WorkspaceSwitcher active={workspaceKey} />
        <div className="ws-rail-bottom">
          <Link className="ws-rail-link" href="/settings" aria-label="Settings" title="Settings" aria-current={pathname === "/settings" ? "page" : undefined}><Settings size={19} aria-hidden="true" /></Link>
          <IconButton aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed} aria-controls="workspace-sidebar" onClick={() => writePreference(sidebarPreference, collapsed ? "open" : "closed")}>
            {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </IconButton>
        </div>
      </aside>
      <aside className="ws-sidebar" id="workspace-sidebar" aria-label={`${workspace.label} sidebar`}>
        <div className="ws-sidebar-top"><Wordmark /><p>{workspace.label}</p></div>
        <Navigation current={current?.href ?? ""} groups={workspace.groups} />
        <div className="ws-sidebar-bottom">
          <AppearanceSelect className="ws-sidebar-theme" onPreferenceChange={(theme) => updatePreferences({ theme })} />
          <AccountLink />
        </div>
      </aside>
      <div className="ws-body">
        <header className="ws-header">
          <div className="ws-header-location">
            <div className="ws-mobile-nav">
              <Dialog open={drawer} onOpenChange={setDrawer} className="ws-nav-drawer" trigger={<IconButton aria-label="Open navigation"><Menu aria-hidden="true" /></IconButton>} title={workspace.label} description="Switch workspace or open a page.">
                <WorkspaceSwitcher active={workspaceKey} onNavigate={() => setDrawer(false)} />
                <Navigation current={current?.href ?? ""} groups={workspace.groups} onNavigate={() => setDrawer(false)} />
                <AppearanceSelect className="ws-sidebar-theme" onPreferenceChange={(theme) => updatePreferences({ theme })} /><AccountLink onNavigate={() => setDrawer(false)} />
              </Dialog>
            </div>
            <Link href="/" className="ws-mobile-brand" aria-label="HelpNote home"><BrandMark /><Wordmark /></Link>
            <span className="ws-header-breadcrumb">{workspace.label} <span aria-hidden="true">/</span></span>
            <strong className="ws-header-page">{current?.label ?? "HelpNote"}</strong>
          </div>
          <div className="ws-header-actions">
            <Link className="hn-button ws-header-search" data-variant="outline" href="/search" title="Search workspace (Ctrl or ⌘ + K)">
              <Search size={16} aria-hidden="true" /><span>Search workspace</span><kbd aria-hidden="true">Ctrl K</kbd>
            </Link>
            <Link className="hn-button ws-header-icon" data-variant="ghost" href="/reminders" title="Reminders" aria-label="Reminders"><Bell size={17} aria-hidden="true" /></Link>
            <Link className="hn-button ws-header-capture" href="/capture" title="Capture" aria-label="Capture"><Plus size={17} aria-hidden="true" /><span>Capture</span></Link>
            {creation && <Link className="hn-button ws-header-create" href={creation.href} aria-label={creation.label} title={creation.label}><Plus aria-hidden="true" /><span>{creation.label}</span></Link>}
            {pathname === "/notes" && <Button className="ws-header-create" aria-label="New note" title="New note" loading={busy.includes("create-note")} onClick={async () => {
              const id = await createNote();
              if (id) router.push(`/notes?id=${id}`);
            }}><Plus aria-hidden="true" /><span>New note</span></Button>}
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
