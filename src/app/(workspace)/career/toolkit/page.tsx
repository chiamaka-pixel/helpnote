import {Suspense} from "react";
import {WorkspaceLoading} from "@/components/workspace/shared";
import {EducationWorkspace,type Params} from "@/features/career/education-workspace";
export const metadata={title:"Developer Toolkit · HelpNote"};
export default function ToolkitPage({searchParams}:{searchParams:Promise<Params>}){return <Suspense fallback={<WorkspaceLoading/>}><EducationWorkspace searchParams={searchParams} toolkit/></Suspense>;}
