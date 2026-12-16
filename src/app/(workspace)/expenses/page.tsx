import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { FinanceWorkspace } from "@/features/finance/finance-workspace";

export const metadata = { title: "Personal finance · HelpNote" };
export default function PersonalFinancePage({ searchParams }: PageProps<"/expenses">) {
  return <Suspense fallback={<WorkspaceLoading />}><FinanceWorkspace scope="personal" query={searchParams} /></Suspense>;
}
