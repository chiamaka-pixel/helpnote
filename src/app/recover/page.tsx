import Link from "next/link";
import { BrandMark, Wordmark } from "@/components/brand";
import { RequestResetForm } from "@/features/auth/recovery-forms";
import "@/components/workspace/workspace.css";

export const metadata = { title: "Recover access · HelpNote" };

export default function RecoveryPage() {
  return (
    <main className="ws-page ws-auth">
      <div className="ws-brand"><BrandMark /><Wordmark /></div>
      <h1>Recover access</h1>
      <RequestResetForm />
      <Link className="hn-button" data-variant="ghost" href="/login">Back to sign in</Link>
    </main>
  );
}
