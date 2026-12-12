import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newPlan} from '../src/model';
import {blankWorkbook} from '../src/workbook-model';
import {newFEMARecord,femaValue,setFEMAValue} from '../src/fema-forms';
import {incidentInstant,formatForecast,fetchSafetyWeather} from '../src/safety-support';
import {contactReviews,phoneReview,splitContactMethods,joinContactMethods} from '../src/contact-fields';
import {lockDraft,carryForward,unlockDraft} from '../src/period-workflow';
const template=(id:string)=>JSON.parse(readFileSync('public/fema-forms/'+id+'.json','utf8'));
test('contact fields preserve legacy text and review names/phone formats without blocking save',()=>{
 const old='Command net / 555-0100\nEmail: a@example.org';assert.equal(joinContactMethods(splitContactMethods(old)),'Email: a@example.org\nCommand net / 555-0100');
 assert.ok(contactReviews('Alex Example','Phone: 123-555-0100').length===2);assert.equal(phoneReview('+1 (615) 555-0100 ext 12'),'');assert.match(phoneReview('911-555-0100'),/area-code/);assert.match(phoneReview('555-0100'),/area code/);assert.equal(contactReviews('Example, Alex','Radio call sign: Command').length,0);
});
test('weather filters by incident zone and flags incomplete or absent coverage',async()=>{
 const p=newPlan();p.timezone='America/Chicago';p.start='2026-12-11T08:00';p.end='2026-12-11T20:00';p.lookupLocation={latitude:36,longitude:-86,address:'Test',state:'TN',radiusMiles:50};
 assert.equal(incidentInstant(p.start,p.timezone),Date.parse('2026-12-11T14:00Z'));assert.throws(()=>incidentInstant('2026-11-01T01:30',p.timezone),/ambiguous/);assert.throws(()=>incidentInstant('2026-03-08T02:30',p.timezone),/nonexistent/);
 const period={name:'Today',startTime:'2026-12-11T06:00:00-06:00',endTime:'2026-12-11T18:00:00-06:00',temperature:50,temperatureUnit:'F',windSpeed:'5 mph',windDirection:'N',detailedForecast:'Sunny.'};
 const text=formatForecast(p,{updateTime:'2026-12-11T12:00Z',periods:[period]},'https://api.weather.gov/test','2026-12-11T13:00Z');assert.match(text,/PARTIAL COVERAGE/);assert.match(text,/Forecast updated/);assert.match(text,/Retrieved/);assert.throws(()=>formatForecast(p,{periods:[]},''),/No forecast overlaps/);
 await assert.rejects(()=>fetchSafetyWeather(p,async()=>new Response('',{status:503})),/unavailable/);
});
test('211 resource edits populate selected 204 and 221 while locked periods and next copies remain separate',()=>{
 const p=newPlan();p.workbook=blankWorkbook();p.start='2026-12-11T08:00';p.end='2026-12-11T16:00';const check=newFEMARecord('211'),t=template('211');const f=t.fields.find((f:any)=>f.name.startsWith('R1 Resource Name or ID'));assert.ok(f);setFEMAValue(p,t,check,f,'Engine 1');const id=p.workbook.shared!.resources[0].id;
 const demob=newFEMARecord('221');demob.resourceIds=[id];const dt=template('221'),df=dt.fields.find((f:any)=>f.name==='4 Resource or Personnel Released');assert.equal(femaValue(p,dt,demob,df),'Engine 1');
 const assignment=newFEMARecord('204');assignment.resourceIds=[id];const at=template('204'),af=at.fields.find((f:any)=>f.name.startsWith('Resource IdentifierRow1'));assert.equal(femaValue(p,at,assignment,af),'Engine 1');
 const analysis=newFEMARecord('215A'),safety=newFEMARecord('208');analysis.values['6 HazardsRisksRow1']='Overhead lines';analysis.values['7 MitigationsRow1']='Keep mast clear';p.workbook.forms=[analysis,safety];const st=template('208'),sf=st.fields.find((f:any)=>/^3 Safety Message/.test(f.name));safety.values[sf.name]='Local message';assert.match(femaValue(p,st,safety,sf),/Local message[\s\S]*Overhead lines/);
 const locked=lockDraft(p,[],'Tester');const next=unlockDraft(carryForward(locked,p.end,8));assert.equal(next.end,'2026-12-12T00:00');next.workbook!.forms!.find(r=>r.form==='215A')!.values['6 HazardsRisksRow1']='Updated';assert.match(femaValue(locked,st,locked.workbook!.forms![1],sf),/Overhead lines/);assert.equal(locked.workflow,'locked');
});
