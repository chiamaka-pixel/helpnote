import {Suspense} from "react";
import {WorkspaceLoading} from "@/components/workspace/shared";
import {EducationWorkspace,type Params} from "@/features/career/education-workspace";
export const metadata={title:"Education & SIWES · HelpNote"};
export default function EducationPage({searchParams}:{searchParams:Promise<Params>}){return <Suspense fallback={<WorkspaceLoading/>}><EducationWorkspace searchParams={searchParams}/></Suspense>;}
