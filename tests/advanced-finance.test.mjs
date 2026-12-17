import assert from "node:assert/strict";
import {test} from "node:test";
import {parseAmount,invoiceTotal,readInvoice,readReceipt,money,collectionState,reportRange,todayInLagos} from "../src/features/finance/advanced/invoice-model.ts";
const form=(values)=>{const f=new FormData();for(const [k,v] of Object.entries(values))f.set(k,v);return f;};
test("invoice prices and totals preserve exact minor units and reject fractional quantities and overflow",()=>{
 assert.equal(parseAmount("125000.05"),12500005);
 assert.equal(invoiceTotal([{description:"Build",quantity:3,unit_minor:10001},{description:"Support",quantity:1,unit_minor:9}]),30012);
 assert.throws(()=>parseAmount("1.001"));assert.throws(()=>invoiceTotal([{description:"X",quantity:1.5,unit_minor:100}]));
 assert.throws(()=>invoiceTotal([{description:"X",quantity:2,unit_minor:999999999999}]));
 assert.equal(money("12345678901234567890","NGN"),"NGN 123,456,789,012,345,678.90");
 assert.equal(money("-101","NGN"),"NGN -1.01");
});
test("draft validates the recipient, actual lines, dates and correctly ignores forged state and total",()=>{
 const base={title:"Website",issuer:"Studio",recipient:"Client",currency:"NGN",description_0:"Build",quantity_0:"2",price_0:"100.01",state:"issued",total_minor:"1"};
 const draft=readInvoice(form(base));assert.equal(invoiceTotal(draft.items),20002);assert.equal(draft.state,undefined);
 assert.throws(()=>readInvoice(form({...base,due_on:"2027-02-30"})));
 assert.throws(()=>readInvoice(form({...base,source_document_id:"ce280000-0000-4000-8000-000000000001"})),/engagement/);
});
test("receipts require positive actual amounts and a real date",()=>{
 assert.deepEqual(readReceipt(form({amount:"105.10",received_on:"2027-02-01",reference:"Transfer"})),{amount:10510,received:"2027-02-01",reference:"Transfer"});
 assert.throws(()=>readReceipt(form({amount:"0",received_on:"2027-02-01"})));
 assert.throws(()=>readReceipt(form({amount:"10",received_on:"2027-02-31"})));
});
test("collection state is derived from balance and due date, not manually declared paid",()=>{
 assert.equal(collectionState("issued","2","18","2027-01-02","2027-02-01"),"Part paid · overdue");
 assert.equal(collectionState("issued","20","0","2027-01-02","2027-02-01"),"Paid");
 assert.equal(collectionState("issued","0","20",null,"2027-02-01"),"Unpaid");
 assert.equal(collectionState("void","0","0",null,"2027-02-01"),"Void");
});
test("report periods are bounded and Lagos day is independent of server time zone",()=>{
 assert.equal(todayInLagos(new Date("2026-12-31T23:30:00Z")),"2027-01-01");
 assert.deepEqual(reportRange("2025-01-01","2027-02-01","2027-02-01"),{from:"2027-02-01",through:"2027-02-01"});
 assert.deepEqual(reportRange("2027-01-01","2027-02-01","2027-02-01"),{from:"2027-01-01",through:"2027-02-01"});
});
