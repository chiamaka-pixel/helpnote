"use client";
import {useState} from "react";
export function SnippetTools({title,code}:{title:string;code:string}){
  const [message,setMessage]=useState("");
  async function copy(){
    try{await navigator.clipboard.writeText(code);setMessage("Code copied.");}
    catch{setMessage("Clipboard access failed. Select and copy the code manually.");}
  }
  function download(){
    const blob=new Blob([code],{type:"text/plain;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=url;a.download=(title.replace(/[^a-zA-Z0-9_-]+/g,"-").slice(0,80)||"snippet")+".txt";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    setMessage("Text download requested.");
  }
  return <><div className="ws-inline-actions"><button className="hn-button" data-variant="outline" onClick={copy} type="button">Copy text</button><button className="hn-button" data-variant="outline" onClick={download} type="button">Download TXT</button></div>{message&&<p role="status">{message}</p>}</>;
}
