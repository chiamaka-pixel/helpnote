import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { FinanceWorkspace } from "@/features/finance/finance-workspace";

export const metadata = { title: "Business finance · HelpNote" };
export default function BusinessFinancePage({ searchParams }: PageProps<"/studio/finance">) {
  return <Suspense fallback={<WorkspaceLoading />}><FinanceWorkspace scope="business" query={searchParams} /></Suspense>;
}
