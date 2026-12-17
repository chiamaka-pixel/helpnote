"use server";
import { projectSession } from "@/features/projects/project-data";
import { emptyMatches, groupMatches, integrationGroups, type IntegrationScope } from "./integration-model";

export async function searchIntegrationResults(query: string, scope: IntegrationScope) {
  const term = typeof query === "string" ? query.trim().slice(0,120) : "";
  if(!term || (scope!=="all" && !integrationGroups.some(group=>group===scope))) return {groups:emptyMatches(),limited:false,unavailable:false};
  const session=await projectSession();
  if(!session) return {groups:emptyMatches(),limited:false,unavailable:true};
  const response=await session.client.rpc("helpnote_integration_search",{p_query:term,p_scope:scope});
  if(response.error) return {groups:emptyMatches(),limited:false,unavailable:true};
  return {...groupMatches(response.data??[]),unavailable:false};
}
