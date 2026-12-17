import assert from "node:assert/strict";
import {test} from "node:test";
import {readEvent,eventMoney,estimateTotal,eventDateRows} from "../src/features/career/event-model.ts";
const create=(fields={})=>{const f=new FormData();f.set("title","Fixture hackathon");for(const [k,v] of Object.entries(fields))f.set(k,v);return f;};
test("saved event makes no participation or verification claim and leaves unknown costs unset",()=>{
  const e=readEvent(create());
  assert.equal(e.participation,"discovered");
  assert.equal(e.organizer_status,"unknown");
  assert.equal(e.verification,"unverified");
  assert.equal(e.ticket_cost,null);
  assert.equal(e.starts_on,null);
  assert.equal(e.currency,"NGN");
});
test("free differs from unknown; fees and costs retain cents",()=>{
  assert.equal(readEvent(create({price_kind:"free"})).ticket_cost,0);
  assert.equal(eventMoney("120.25"),120.25);
  assert.throws(()=>eventMoney("12.345"));
  assert.throws(()=>readEvent(create({price_kind:"free",ticket_cost:"500"})));
  assert.equal(estimateTotal([12.15,10.05,null]),22.2);
  assert.equal(estimateTotal([null,null]),null);
});
test("validates dates, time zone, verification and links",()=>{
  assert.throws(()=>readEvent(create({starts_on:"2027-02-29"})));
  assert.throws(()=>readEvent(create({starts_time:"12:00"})));
  assert.throws(()=>readEvent(create({starts_on:"2027-03-08",ends_on:"2027-03-07"})));
  assert.throws(()=>readEvent(create({verification:"owner_verified"})));
  assert.throws(()=>readEvent(create({time_zone:"Bad/Zone"})));
  assert.throws(()=>readEvent(create({official_url:"javascript:alert(1)"})));
  assert.equal(readEvent(create({verification:"owner_verified",verified_on:"2027-03-01",starts_on:"2027-03-02",starts_time:"10:00"})).starts_time,"10:00");
});
test("agenda includes known dates, with a distinct deadline type",()=>{
  const rows=eventDateRows([{id:"a",title:"Test",starts_on:"2027-03-03",registration_deadline:"2027-03-01",submission_deadline:null,organizer_status:"unknown"}]);
  assert.deepEqual(rows.map(r=>r.purpose),["registration","attendance"]);
});
