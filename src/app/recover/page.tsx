import Link from "next/link";
import { AuthFrame } from "@/features/auth/auth-frame";
import { RequestResetForm } from "@/features/auth/recovery-forms";
import "@/components/workspace/workspace.css";

export const metadata = { title: "Recover access · HelpNote" };

export default function RecoveryPage() {
  return (
    <AuthFrame title="Recover access" description="Enter your account email to request a password reset link." footer={<Link href="/login">Back to sign in</Link>}>
      <RequestResetForm />
    </AuthFrame>
  );
}
