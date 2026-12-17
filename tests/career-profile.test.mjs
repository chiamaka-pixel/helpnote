import {test} from "node:test";
import assert from "node:assert/strict";
import {composeDocument,optionalDate,evidenceUrl,docKind,readDocument} from "../src/features/career/profile-model.ts";
test("CV copies only explicitly selected entries and does not invent claims",()=>{
  const item={kind:"skills",title:"TypeScript",organization:"",started_on:null,ended_on:null,description:"Used in a personal project",evidence_url:""};
  const cv=composeDocument("cv",{full_name:"Fixture Owner",email:"review@example.test"},[item]);
  assert.equal(cv.full_name,"Fixture Owner");
  assert.match(cv.skills,/TypeScript/);
  assert.equal(cv.education,"");
  assert.equal(cv.experience,"");
  item.title="Changed";
  assert.match(cv.skills,/TypeScript/);
});
test("letter starts blank and is independently editable",()=>{
  const letter=composeDocument("cover_letter",{full_name:"Owner"},[]);
  assert.equal(letter.body,"");
  assert.equal(letter.subject,"");
  const form=new FormData();form.set("body","My own letter");form.set("skills","Does not belong here");
  assert.equal(readDocument(form,"cover_letter").body,"My own letter");
  assert.equal(readDocument(form,"cover_letter").skills,undefined);
});
test("date, URL and document type validation",()=>{
  assert.equal(optionalDate(""),null);
  assert.equal(optionalDate("2028-02-29"),"2028-02-29");
  assert.throws(()=>optionalDate("2027-02-29"));
  assert.throws(()=>evidenceUrl("javascript:alert(1)"));
  assert.throws(()=>evidenceUrl("https://name:pass@example.com"));
  assert.throws(()=>docKind("invoice"));
});
