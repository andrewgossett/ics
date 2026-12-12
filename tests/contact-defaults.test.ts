import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newPlan,blankChannel} from '../src/model';
import {blankWorkbook} from '../src/workbook-model';
import {contactMethods} from '../src/contact-defaults';
import {lockDraft} from '../src/period-workflow';
test('205A defaults only explicit radio assignments and preserves entered methods',()=>{
 const p=newPlan(),c={id:'contact',name:'Alex Example',position:'Operations Section Chief',methods:''};
 p.rows=[{id:'row',channel:{...blankChannel(),name:'VTAC11'},number:'3',zone:'Interop',function:'Command',assignment:' Operations Section Chief ',overrides:{}}];
 assert.equal(contactMethods(p,c),'Radio: VTAC11 · Zone Interop · Ch 3');
 assert.equal(contactMethods(p,{...c,methods:'555-0100'}),'555-0100');
 p.rows[0].assignment='Command';assert.equal(contactMethods(p,c),'');
});
test('locking preserves inferred contacts and old locked periods do not acquire defaults',()=>{
 const p=newPlan();p.name='Test';p.start='2026-12-11T08:00';p.end='2026-12-11T20:00';p.workbook=blankWorkbook();
 const c={id:'contact',name:'Alex',position:'Operations',methods:''};p.workbook.contacts=[c];
 p.rows=[{id:'row',channel:{...blankChannel(),name:'VTAC11'},number:'3',zone:'',function:'Tactical',assignment:'Alex',overrides:{}}];
 const locked=lockDraft(p,[],'Tester');assert.equal(locked.workbook!.contacts[0].methods,'Radio: VTAC11 · Ch 3');assert.equal(c.methods,'');
 p.workflow='locked';assert.equal(contactMethods(p,c),'');
});
