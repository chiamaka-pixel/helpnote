import assert from "node:assert/strict";
import {test} from "node:test";
import {parseMinor,minorInput,moneyLabel,readFreelanceForm,readDocumentDecision,documentTransitions} from "../src/features/freelance/freelance-model.ts";
const id="ce270000-0000-4000-8000-000000000001";
function form(entries){const f=new FormData();for(const [key,value] of Object.entries(entries))f.set(key,value);return f;}
test("commercial estimates preserve minor units, unknown versus zero, and reject excess precision",()=>{
 assert.equal(parseMinor(""),null);assert.equal(parseMinor("0"),0);assert.equal(parseMinor("250000.01"),25000001);
 assert.equal(minorInput(25000001),"250000.01");assert.equal(moneyLabel(0,"NGN"),"NGN 0.00");
 assert.equal(moneyLabel(null,"NGN"),"Not specified");assert.throws(()=>parseMinor("12.111"));assert.throws(()=>parseMinor("-1"));assert.throws(()=>parseMinor("1e4"));assert.throws(()=>parseMinor("10000000000"));
});
test("a client or engagement can be incomplete without becoming a sale",()=>{
 const client=readFreelanceForm("clients",form({title:"Possible customer"}));
 assert.equal(client.status,"prospect");assert.equal(client.contact_id,null);
 const deal=readFreelanceForm("engagements",form({title:"New website",client_id:id}));
 assert.equal(deal.status,"enquiry");assert.equal(deal.currency,"NGN");assert.equal(deal.estimate_minor,null);
 assert.throws(()=>readFreelanceForm("engagements",form({title:"New website"})),/client/i);
});
test("validates dates, IDs and document content; status is not accepted from the edit form",()=>{
 assert.throws(()=>readFreelanceForm("engagements",form({title:"X",client_id:id,starts_on:"2027-03-01",target_on:"2027-02-01"})),/End date/);
 assert.throws(()=>readFreelanceForm("activities",form({title:"Y",client_id:id,engagement_id:"wrong"})),/engagement/i);
 const doc=readFreelanceForm("documents",form({title:"Quote",recipient:"Customer",engagement_id:id,status:"accepted",amount_minor:"60000.50"}));
 assert.equal(doc.amount_minor,6000050);assert.equal(doc.status,undefined);
 assert.throws(()=>readFreelanceForm("documents",form({title:"Q",recipient:"Client",engagement_id:id,prepared_on:"2027-02-30"})),/date/i);
});
test("status transitions require explicit evidence, preserve drafts and cannot reopen issued content",()=>{
 assert.deepEqual(documentTransitions("accepted"),["superseded"]);
 assert.deepEqual(documentTransitions("superseded"),[]);
 assert.throws(()=>readDocumentDecision(form({status:"draft",status_evidence:"Change"}),"sent"),/allowed/);
 assert.throws(()=>readDocumentDecision(form({status:"accepted",status_evidence:""}),"sent"),/record/);
 const decision=readDocumentDecision(form({status:"sent",status_evidence:"Owner emailed quotation",status_on:"2027-01-06"}),"draft");
 assert.equal(decision.status,"sent");assert.equal(decision.status_on,"2027-01-06");
});
