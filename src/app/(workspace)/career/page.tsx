import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/feedback";
import { PageIntro, WorkspaceLoading } from "@/components/workspace/shared";
import { directoryOverview, directorySession } from "@/features/career/directory-data";
import "@/features/career/career.css";
import { IntegrationCards } from "@/features/integration/integration-cards";

export const metadata = { title: "Career & Growth · HelpNote" };

async function CareerOverview() {
  const session = await directorySession();
  if (!session) redirect("/login");
  const overview = await directoryOverview(session).catch(() => null);
  return <div className="ws-page">
    <PageIntro title="Career & Growth" description="Track applications, opportunities, your professional profile, and CV documents." />
    <Suspense fallback={<WorkspaceLoading />}><IntegrationCards area="career" /></Suspense>
    {overview ? <div className="ws-career-cards">
      <Link className="ws-surface ws-career-card" href="/career/people?kind=contacts">
        <span>Active professional contacts</span><strong>{overview.contacts}</strong>
      </Link>
      <Link className="ws-surface ws-career-card" href="/career/people?kind=organizations">
        <span>Active organizations</span><strong>{overview.organizations}</strong>
      </Link>
    </div> : <Alert tone="error" title="Could not load the Career overview"><Link href="/career">Try again</Link></Alert>}
  </div>;
}

export default function CareerPage() {
  return <Suspense fallback={<WorkspaceLoading />}><CareerOverview /></Suspense>;
}
