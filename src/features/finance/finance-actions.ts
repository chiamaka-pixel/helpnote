"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { projectSession } from "@/features/projects/project-data";
import { isProjectId } from "@/features/projects/project-model";
import type { WorkspaceActionState } from "@/features/projects/workspace-form";
import { date, option, text } from "@/features/projects/workspace-model";
import { financeCurrencies, financeDirections, financeScopes, parseMinorUnits, type FinanceCurrency, type FinanceScope } from "./finance-model";

export async function saveFinanceEntry(scope: FinanceScope, id: string, version: string | null, _state: WorkspaceActionState, form: FormData): Promise<WorkspaceActionState> {
  if (!Object.hasOwn(financeScopes, scope) || !isProjectId(id)) return { error: "This entry is unavailable." };
  const session = await projectSession(true);
  if (!session) return { error: "Sign in as the workspace owner to save an entry." };
  let values;
  try {
    const title = text(form, "title", 180, true);
    const direction = option(financeDirections, text(form, "direction", 7, true));
    const category = text(form, "category", 100);
    const currency = text(form, "currency", 3, true) as FinanceCurrency;
    const entry_date = date(form, "entry_date");
    const memo = text(form, "memo", 4000);
    if (!Object.hasOwn(financeCurrencies, currency) || !direction || !entry_date) return { error: "Choose an entry type, date and supported currency." };
    const amount_minor = parseMinorUnits(text(form, "amount", 16, true), currency);
    if (!amount_minor) return { error: "Enter a positive amount using the correct decimal places for this currency." };
    values = { title, direction, category, currency, entry_date, memo, amount_minor, scope };
  } catch { return { error: "Check the required fields and the date." }; }
  const ledger = session.client.from("finance_entries");
  if (version) {
    const { data, error } = await ledger.update(values).eq("user_id", session.owner).eq("scope", scope).eq("id", id)
      .eq("updated_at", version).is("archived_at", null).select("id").maybeSingle();
    if (error || !data) return { error: "Could not save this entry. Reopen it if it changed or was archived." };
  } else {
    const { error } = await ledger.upsert({ ...values, id, user_id: session.owner }, { onConflict: "id", ignoreDuplicates: true });
    if (error) return { error: "Could not save the entry. Your draft remains available." };
    const saved = await ledger.select("title,direction,category,currency,entry_date,memo,amount_minor,scope")
      .eq("user_id", session.owner).eq("scope", scope).eq("id", id).maybeSingle();
    const row = saved.data;
    if (!row) return { error: "Could not confirm the save. Retry the same form." };
    if ((Object.keys(values) as (keyof typeof values)[]).some((key) => row[key] !== values[key])) {
      return { error: "This form already created an entry. Reopen it from the ledger to make changes." };
    }
  }
  revalidatePath(financeScopes[scope]);
  redirect(`${financeScopes[scope]}?month=${values.entry_date.slice(0, 7)}&notice=saved`);
}

export async function archiveFinanceEntry(scope: FinanceScope, id: string, version: string, archived: boolean, month: string): Promise<WorkspaceActionState> {
  if (!Object.hasOwn(financeScopes, scope) || !isProjectId(id)) return { error: "This entry is unavailable." };
  const session = await projectSession(true);
  if (!session) return { error: "Sign in as the workspace owner to update the entry." };
  const { data, error } = await session.client.from("finance_entries").update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("user_id", session.owner).eq("scope", scope).eq("id", id).eq("updated_at", version).select("id").maybeSingle();
  if (error || !data) return { error: "This entry changed or could not be updated. Reopen it and try again." };
  const href = financeScopes[scope];
  const query = new URLSearchParams({ month, notice: archived ? "archived" : "restored", ...(archived ? { view: "archive" } : {}) });
  revalidatePath(href);
  redirect(`${href}?${query}`);
}
