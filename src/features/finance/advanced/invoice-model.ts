export const currencies=["NGN","USD","EUR","GBP"] as const;
export type Currency=(typeof currencies)[number];
export type InvoiceLine={description:string;quantity:number;unit_minor:number};
export const MAX_MINOR=999999999999;
export const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function validDate(value:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith("0000"))return false;
 const date=new Date(value+"T00:00:00Z");
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
export function todayInLagos(now=new Date()){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const part=(type:string)=>parts.find(p=>p.type===type)?.value??"";
 return part("year")+"-"+part("month")+"-"+part("day");
}
export function parseAmount(value:string,allowZero=true):number{
 const match=/^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(value.trim());
 if(!match)throw new Error("Enter an amount with up to two decimal places.");
 const minor=Number(match[1])*100+Number((match[2]??"").padEnd(2,"0"));
 if(!Number.isSafeInteger(minor)||minor>MAX_MINOR||(!allowZero&&minor===0))throw new Error("Enter an amount within the supported range.");
 return minor;
}
export function amountInput(value:number){
 return Number.isSafeInteger(value)&&value>=0?Math.floor(value/100)+"."+String(value%100).padStart(2,"0"):"";
}
export function money(value:unknown,currency:string){
 const raw=String(value??"");
 if(!/^-?\d+$/.test(raw))return "Not available";
 const n=BigInt(raw),zero=BigInt(0),hundred=BigInt(100),absolute=n<zero?-n:n;
 const whole=(absolute/hundred).toString().replace(/\B(?=(\d{3})+(?!\d))/g,",");
 return currency+" "+(n<zero?"-":"")+whole+"."+(absolute%hundred).toString().padStart(2,"0");
}
export function invoiceTotal(lines:readonly InvoiceLine[]){
 if(lines.length<1||lines.length>20)throw new Error("Enter 1 to 20 invoice lines.");
 let total=0;
 for(const line of lines){
  if(!line.description.trim()||line.description.length>400||!Number.isSafeInteger(line.quantity)||line.quantity<1||line.quantity>100000||!Number.isSafeInteger(line.unit_minor)||line.unit_minor<0||line.unit_minor>MAX_MINOR)throw new Error("Check each invoice line.");
  const value=line.quantity*line.unit_minor;
  if(!Number.isSafeInteger(value)||value>MAX_MINOR-total)throw new Error("Invoice exceeds the supported limit.");
  total+=value;
 }
 return total;
}
const field=(f:FormData,key:string,max:number,required=false)=>{
 const raw=f.get(key),value=typeof raw==="string"?raw.trim():"";
 if(value.length>max||required&&!value)throw new Error("Check "+key.replaceAll("_"," ")+".");
 return value;
};
const reference=(f:FormData,key:string)=>{
 const value=field(f,key,36);
 if(value&&!uuid(value))throw new Error("Check linked "+key.replaceAll("_id","").replaceAll("_"," ")+".");
 return value||null;
};
export function readInvoice(form:FormData){
 const title=field(form,"title",180,true),issuer=field(form,"issuer",180,true),recipient=field(form,"recipient",180,true);
 const engagement_id=reference(form,"engagement_id"),source_document_id=reference(form,"source_document_id");
 if(source_document_id&&!engagement_id)throw new Error("Select the quotation engagement.");
 const currency=field(form,"currency",3,true) as Currency;
 if(!currencies.includes(currency))throw new Error("Choose a supported invoice currency.");
 const due=field(form,"due_on",10);
 if(due&&!validDate(due))throw new Error("Check the due date.");
 const items:InvoiceLine[]=[];
 for(let index=0;index<20;index++){
  const description=field(form,"description_"+index,400);
  const q=field(form,"quantity_"+index,6),price=field(form,"price_"+index,13);
  if(!description&&!q&&!price)continue;
  if(!description||!/^\d{1,6}$/.test(q))throw new Error("Enter a description and whole quantity on each line.");
  items.push({description,quantity:Number(q),unit_minor:parseAmount(price)});
 }
 invoiceTotal(items);
 return {title,issuer,recipient,engagement_id,source_document_id,currency,due_on:due||null,items,
  issuer_details:field(form,"issuer_details",1500),recipient_details:field(form,"recipient_details",1500),
  terms:field(form,"terms",4000),notes:field(form,"notes",4000)};
}
export function readReceipt(form:FormData){
 const amount=parseAmount(field(form,"amount",13,true),false),received=field(form,"received_on",10,true);
 if(!validDate(received))throw new Error("Enter the actual payment date.");
 return {amount,received,reference:field(form,"reference",300)};
}
export function collectionState(state:string,paid:string,balance:string,due:string|null,today:string){
 if(state!=="issued")return state==="void"?"Void":"Draft";
 if(BigInt(balance)===BigInt(0))return "Paid";
 const late=due!==null&&due<today;
 return BigInt(paid)>BigInt(0)?late?"Part paid · overdue":"Part paid":late?"Overdue":"Unpaid";
}
export function reportRange(from:string,through:string,today:string){
 const defaultFrom=today.slice(0,7)+"-01";
 if(!validDate(from)||!validDate(through)||from>through||
  (Date.parse(through)-Date.parse(from))/86400000>366)return {from:defaultFrom,through:today};
 return {from,through};
}
