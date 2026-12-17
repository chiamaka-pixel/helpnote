import {Suspense} from "react";
import {WorkspaceLoading} from "@/components/workspace/shared";
import {FreelanceWorkspace,type Params} from "@/features/freelance/freelance-workspace";
export const metadata={title:"Freelance & Clients · HelpNote"};
export default function FreelancePage({searchParams}:{searchParams:Promise<Params>}){
 return <Suspense fallback={<WorkspaceLoading/>}><FreelanceWorkspace searchParams={searchParams}/></Suspense>;
}
