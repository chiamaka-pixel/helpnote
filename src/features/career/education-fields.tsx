import {fields,labelValue,type Field,type RecordKind,type OptionSet} from "./education-model";
export type Options=Partial<Record<OptionSet,{id:string;label:string}[]>>;
export function LearningFields({kind,row,options}:{kind:RecordKind;row?:Record<string,unknown>;options:Options}){
  const all=fields[kind];
  const field=(f:Field)=>{
    const value=String(row?.[f.key]??f.defaultValue??"");
    const key=f.key;
    if(f.type==="area"||f.type==="code")return <label key={key}>{f.label}<textarea className={f.type==="code"?"hn-edu-code":undefined} spellCheck={f.type!=="code"} name={key} maxLength={f.max} required={f.required} rows={f.type==="code"?12:4} defaultValue={value}/></label>;
    if(f.type==="select")return <label key={key}>{f.label}<select name={key} defaultValue={value} required={f.required}>{f.options?.map(o=><option value={o} key={o}>{labelValue(o)}</option>)}</select></label>;
    if(f.type==="ref"){
      const list=options[f.optionSet!]??[];
      return <label key={key}>{f.label}<select name={key} defaultValue={value} required={f.required}><option value="" disabled={f.required}>{f.required?"Select a record":"Not linked"}</option>{value&&!list.some(r=>r.id===value)&&<option value={value}>Previously linked record</option>}{list.map(o=><option value={o.id} key={o.id}>{o.label}</option>)}</select></label>;
    }
    if(f.type==="number")return <label key={key}>{f.label}<input name={key} type="number" min={f.min??0} max={f.max} step={f.integer?"1":"0.01"} defaultValue={value} required={f.required}/></label>;
    return <label key={key}>{f.label}<input name={key} type={f.type} defaultValue={f.type==="time"?value.slice(0,5):value} maxLength={f.max} required={f.required}/></label>;
  };
  return <>
    <div className="hn-cs-grid">{all.filter(f=>!f.group).map(field)}</div>
    {[...new Set(all.flatMap(f=>f.group?[f.group]:[]))].map(group=><details className="hn-cs-details" open key={group}><summary>{group}</summary><div className="hn-cs-form">{all.filter(f=>f.group===group).map(field)}</div></details>)}
  </>;
}
