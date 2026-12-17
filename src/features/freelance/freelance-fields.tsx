import {fields,label,minorInput,type Kind,type Field} from "./freelance-model";
import type {Options} from "./freelance-data";
export function RecordFields({kind,row,options}:{kind:Kind;row?:Record<string,unknown>;options:Options}){
 const field=(f:Field)=>{
  const value=String(row?.[f.key]??f.defaultValue??"");
  const key=f.key;
  if(f.type==="area")return <label key={key}>{f.label}<textarea name={key} maxLength={f.max} required={f.required} rows={4} defaultValue={value}/></label>;
  if(f.type==="select")return <label key={key}>{f.label}<select name={key} defaultValue={value} required={f.required}>{f.options?.map(o=><option key={o} value={o}>{label(o)}</option>)}</select></label>;
  if(f.type==="ref"){
   const list=options[f.optionSet!]??[];
   return <label key={key}>{f.label}<select name={key} defaultValue={value} required={f.required}><option value="" disabled={f.required}>{f.required?"Select a record":"Not linked"}</option>{value&&!list.some(r=>r.id===value)&&<option value={value}>Previously linked record</option>}{list.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>;
  }
  if(f.type==="money")return <label key={key}>{f.label}<input name={key} type="text" inputMode="decimal" placeholder="e.g. 250000.00" maxLength={13} defaultValue={minorInput(row?.[key])}/><small>Enter the full amount, not kobo or cents. Leave blank if unknown.</small></label>;
  return <label key={key}>{f.label}<input name={key} type={f.type} defaultValue={value} maxLength={f.max} required={f.required}/></label>;
 };
 return <>
  <div className="hn-cs-grid">{fields[kind].filter(f=>!f.group).map(field)}</div>
  {[...new Set(fields[kind].flatMap(f=>f.group?[f.group]:[]))].map(group=><details className="hn-cs-details" open key={group}><summary>{group}</summary><div className="hn-cs-form">{fields[kind].filter(f=>f.group===group).map(field)}</div></details>)}
 </>;
}
