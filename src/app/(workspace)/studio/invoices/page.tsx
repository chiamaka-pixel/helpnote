import {Suspense} from "react";
import {WorkspaceLoading} from "@/components/workspace/shared";
import {AdvancedFinanceWorkspace,type Params} from "@/features/finance/advanced/invoice-workspace";
export const metadata={title:"Invoicing & Finance · HelpNote"};
export default function Page({searchParams}:{searchParams:Promise<Params>}){
 return <Suspense fallback={<WorkspaceLoading/>}><AdvancedFinanceWorkspace searchParams={searchParams}/></Suspense>;
}
