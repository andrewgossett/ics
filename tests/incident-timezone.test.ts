import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newPlan} from '../src/model';
import {applyLocationTimezone,timeZoneAtLocal} from '../src/incident-timezone';
import {positionChoices} from '../src/searchable-positions';
import {incidentSiteSnapshots} from '../src/incident-map-sites';
import {blankWorkbook} from '../src/workbook-model';
test('location chooses Central or Eastern in Tennessee and preserves manual and locked choices',()=>{
 const p=newPlan();p.lookupLocation={address:'',state:'TN',latitude:35.976567,longitude:-86.663156,radiusMiles:50};applyLocationTimezone(p);assert.equal(p.timezone,'America/Chicago');
 p.lookupLocation.latitude=35.9606;p.lookupLocation.longitude=-83.9207;applyLocationTimezone(p);assert.equal(p.timezone,'America/New_York');
 p.timezoneMode='manual';p.timezone='UTC';applyLocationTimezone(p);assert.equal(p.timezone,'UTC');
 p.timezoneMode='auto';p.workflow='locked';applyLocationTimezone(p);assert.equal(p.timezone,'UTC');
});
test('incident date determines daylight/standard time and flags clock-change gaps and repeats',()=>{
 assert.match(timeZoneAtLocal('2026-07-01T08:00','America/Chicago'),/Daylight.*GMT-5/);
 assert.match(timeZoneAtLocal('2026-12-11T08:00','America/Chicago'),/Standard.*GMT-6/);
 assert.match(timeZoneAtLocal('2026-07-01T08:00','America/Phoenix'),/Standard.*GMT-7/);
 assert.match(timeZoneAtLocal('2026-03-08T02:30','America/Chicago'),/does not exist/);
 assert.match(timeZoneAtLocal('2026-11-01T01:30','America/Chicago'),/Repeated/);
});
test('position suggestions filter by words and include custom incident roles',()=>{
 const p=newPlan();p.workbook=blankWorkbook();p.workbook.contacts=[{id:'c',name:'A',position:'Water Supply Coordinator',methods:''}];
 assert.ok(positionChoices(p,'comt')[0].startsWith('COMT'));
 assert.ok(positionChoices(p,'water coordinator').includes('Water Supply Coordinator'));
 assert.equal(positionChoices(p,'nonexistent').length,0);
});
test('all-service map snapshots retain every row beyond the single-snapshot limit',()=>{
 const rows=Array.from({length:1101},(_,i)=>({id:String(i),serviceCode:i%2?'PW':'HA'})) as any;
 const snaps=incidentSiteSnapshots(rows,{address:'',state:'TN',latitude:36,longitude:-86,radiusMiles:50},'test');
 assert.equal(snaps.length,3);assert.equal(snaps.flatMap(s=>s.results).length,1101);assert.ok(snaps.every(s=>s.results.length<=500));
});
