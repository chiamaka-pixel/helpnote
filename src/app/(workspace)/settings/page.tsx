import { AppearanceSelect } from "@/components/appearance-select";
import { PageIntro } from "@/components/workspace/shared";

export const metadata = { title: "Settings · HelpNote" };

export default function SettingsPage() {
  return (
    <div className="ws-page">
      <PageIntro title="Settings" description="Manage how HelpNote looks and see where your work is kept." />
      <section className="ws-settings-section" aria-labelledby="appearance-title">
        <div><h2 id="appearance-title">Appearance</h2><p>Choose a theme for this browser.</p></div>
        <AppearanceSelect className="ws-sidebar-theme ws-settings-appearance" />
      </section>
      <section className="ws-settings-section" aria-labelledby="storage-title">
        <div><h2 id="storage-title">Workspace & storage</h2><p>Your current workspace is available in this browser tab.</p></div>
        <dl className="ws-settings-list">
          <div><dt>Session data</dt><dd>Notes, tasks, projects, and recordings clear when you reload or close this tab. Download an audio copy to keep a recording.</dd></div>
          <div><dt>Account and sync</dt><dd>Sign-in and persistent storage require the Supabase integration.</dd></div>
          <div><dt>Automatic transcription</dt><dd>Transcribing audio requires the OpenAI backend.</dd></div>
        </dl>
      </section>
    </div>
  );
}
