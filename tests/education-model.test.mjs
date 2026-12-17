import assert from "node:assert/strict";
import {test} from "node:test";
import {readEducationForm,validDate,hasLikelySecret,logbookSummary} from "../src/features/career/education-model.ts";
function form(values){const f=new FormData();for(const [k,v] of Object.entries(values))f.set(k,v);return f;}
test("invalid dates, timezone and times are rejected; optional values remain unknown",()=>{
  assert.equal(validDate("2028-02-29"),true);assert.equal(validDate("2027-02-29"),false);
  const a=readEducationForm("activities",form({title:"Practice"}));
  assert.equal(a.scheduled_on,null);assert.equal(a.status,"planned");
  assert.throws(()=>readEducationForm("activities",form({title:"Exam",starts_time:"10:00"})));
  assert.throws(()=>readEducationForm("activities",form({title:"Exam",time_zone:"Invalid/Zone"})));
});
test("logbook validates selected placement and daily hours without double-counting weekly reports",()=>{
  const placement_id="12345678-abcd-4000-8000-1234567890ab";
  assert.throws(()=>readEducationForm("logbook",form({title:"Daily",placement_id,entry_date:"2027-01-01",hours:"25"})));
  assert.equal(readEducationForm("logbook",form({title:"Daily",placement_id,entry_date:"2027-01-01",hours:"7.25"})).hours,7.25);
  assert.deepEqual(logbookSummary([{kind:"daily",hours:7.25},{kind:"daily",hours:null},{kind:"weekly",hours:35}]),{dailyEntries:2,knownDailyHours:7.25});
});
test("code whitespace preserved; obvious credential patterns rejected",()=>{
  const code="  print('hello')\n\n";
  assert.equal(readEducationForm("snippets",form({title:"Example",code})).code,code);
  assert.equal(hasLikelySecret("postgresql://user:pass@localhost/db"),true);
  assert.throws(()=>readEducationForm("snippets",form({title:"Secret",code:"-----BEGIN PRIVATE KEY-----"})));
});
test("required academic term and learning links validate without assuming skill competence",()=>{
  assert.throws(()=>readEducationForm("courses",form({title:"Data Structures",code:"CSC231"})));
  const l=readEducationForm("learning",form({title:"PostgreSQL"}));
  assert.equal(l.skill_id,null);assert.equal(l.level,"unassessed");assert.equal(l.status,"planned");
});
