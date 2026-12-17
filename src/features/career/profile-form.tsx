"use client";

import { useActionState, type ReactNode } from "react";
import type { CareerStudioState } from "./profile-actions";

export function StudioForm({action,children,label,compact=false}:{action:(state:CareerStudioState,form:FormData)=>Promise<CareerStudioState>;children?:ReactNode;label:string;compact?:boolean}) {
  const [state,submit,pending]=useActionState(action,{});
  return <form action={submit} className={compact?"hn-cs-compact":"hn-cs-form"}>
    {children}
    {state.error && <p className="hn-cs-error" role="alert">{state.error}</p>}
    {state.message && <p role="status">{state.message}</p>}
    <button className="hn-button" data-variant={compact?"outline":"primary"} disabled={pending} type="submit">{pending?"Saving…":label}</button>
  </form>;
}
export function PrintCareerDocument() {
  return <button className="hn-button" data-variant="primary" onClick={()=>window.print()} type="button">Print / Save as PDF</button>;
}
