import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,validateState} from '../src/model';
import {DocumentChangeTracker} from '../src/document-change-log';
import {blankWorkbook} from '../src/workbook-model';
import {newFEMARecord} from '../src/fema-forms';
import {carryForward,lockDraft,unlockDraft} from '../src/period-workflow';
import {operationalStatus} from '../src/operational-status';
const fixture=()=>{const s=initialState(),p=s.plans[0];s.activeId=p.id;p.workbook=blankWorkbook();p.timezone='America/Chicago';p.start='2026-12-10T08:00';p.end='2026-12-10T20:00';return {s,p};};
test('autosaves group durable change records, idle/reload work, and automatic logs never log themselves',()=>{
 const {s,p}=fixture(),tracker=new DocumentChangeTracker(),at=Date.parse('2026-12-11T16:00Z');tracker.prime(s);tracker.capture(s,at);assert.equal(p.workbook!.logs.length,0);
 p.instructions='Radio check';tracker.capture(s,at);const log=p.workbook!.logs[0];assert.equal(log.kind,'214');assert.equal(log.entries.length,1);assert.match(log.entries[0].text,/ICS-205/);assert.equal(log.entries[0].time,'2026-12-11T10:00');
 for(let i=1;i<=50;i++){p.instructions+='x';tracker.capture(s,at+i*1000);}assert.equal(log.entries.length,1);tracker.capture(s,at+60_000);assert.equal(log.entries.length,1);
 const form=newFEMARecord('208');p.workbook!.forms=[form];tracker.capture(s,at+100_000);assert.match(log.entries[0].text,/ICS-208/);
 const restored=structuredClone(s),again=new DocumentChangeTracker();again.prime(restored);restored.plans[0].instructions='after reload';again.capture(restored,at+120_000);assert.equal(restored.plans[0].workbook!.logs[0].entries.length,1);
 p.instructions='later';tracker.capture(s,at+500_000);assert.equal(log.entries.length,2);validateState(s);
 const count=log.entries.length;p.workflow='locked';p.instructions='stale background edit';tracker.capture(s,at+600_000);assert.equal(log.entries.length,count);
});
test('continuous editing rolls into a new group at 30 minutes and next period does not alter prior log',()=>{
 const {s,p}=fixture(),tracker=new DocumentChangeTracker(),at=Date.parse('2026-12-11T16:00Z');tracker.prime(s);for(let i=0;i<=30;i++){p.instructions=String(i);tracker.capture(s,at+i*60_000);}assert.equal(p.workbook!.logs[0].entries.length,2);
 const locked=lockDraft(p,[],'Tester'),next=unlockDraft(carryForward(locked,p.end,12));assert.equal(next.workbook!.logs[0].entries.length,0);assert.equal(locked.workbook!.logs[0].entries.length,2);
});
test('period status uses incident zone and chooses a rolling block covering now without skipping silently',()=>{
 const {p}=fixture();assert.equal(operationalStatus(p,Date.parse('2026-12-10T13:00Z')).phase,'upcoming');assert.equal(operationalStatus(p,Date.parse('2026-12-10T14:00Z')).phase,'active');assert.equal(operationalStatus(p,Date.parse('2026-12-11T02:00Z')).phase,'ended');
 const stale=operationalStatus(p,Date.parse('2026-12-11T16:00Z'));assert.equal(stale.nextStart,'2026-12-10T20:00');assert.equal(stale.coveringStart,'2026-12-11T08:00');assert.equal(stale.skipped,1);
 p.start='2026-12-10T08:00';p.end='2026-12-10T16:00';assert.equal(operationalStatus(p,Date.parse('2026-12-11T16:00Z')).coveringStart,'2026-12-11T08:00');
 p.start='2026-03-08T02:30';p.end='2026-03-08T10:30';assert.equal(operationalStatus(p).phase,'needs-dates');
 p.start='';assert.equal(operationalStatus(p).phase,'needs-dates');
});
