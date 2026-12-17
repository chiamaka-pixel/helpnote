import assert from "node:assert/strict";
import {test} from "node:test";
import {recordHref,groupMatches,dateLinks} from "../src/features/integration/integration-model.ts";
const id="53626148-a782-423b-bc99-94834e315125";
test("search and agenda links open the correct record view without allowing arbitrary URLs",()=>{
 assert.equal(recordHref("course",id),"/career/education?view=courses&id="+id);
 assert.equal(recordHref("invoice",id),"/studio/invoices?view=invoices&id="+id);
 assert.equal(recordHref("event",id),"/career/events?id="+id);
 assert.equal(recordHref("constructor",id),null);
 assert.equal(recordHref("event","https://example.test"),null);
 assert.equal(new URL(recordHref("opportunity",id,"A & B"),"https://fixture.test").searchParams.get("q"),"A & B");
});
test("shared results stay grouped, capped and use type-specific keys",()=>{
 const row={group_key:"business",record_kind:"invoice",record_id:id,title:"Invoice",detail:"Client"};
 const result=groupMatches(Array.from({length:16},()=>row));
 assert.equal(result.groups.business.length,15);assert.equal(result.limited,true);
 assert.equal(result.groups.business[0].id,"invoice:"+id);
 assert.deepEqual(result.groups.events,[]);
});
test("distinct date purposes retain distinct row identities",()=>{
 const row={record_kind:"event",record_id:id,title:"Meetup",day:"2027-01-01",label:"Registration"};
 const results=dateLinks([row,{...row,label:"Submission"}]);
 assert.equal(results.length,2);assert.notEqual(results[0].key,results[1].key);
});
