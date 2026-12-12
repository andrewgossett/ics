import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newPlan} from '../src/model';
import {blankWorkbook} from '../src/workbook-model';
import {newFEMARecord} from '../src/fema-forms';
import {guide201,guide201Status} from '../src/guide-201';
import {chooseStartPath} from '../src/start-ui';
import {selectFEMAForm} from '../src/fema-ui';
import {processNavigation} from '../src/process-navigation';
const template=JSON.parse(readFileSync('public/fema-forms/201.json','utf8'));
test('201 exposes all six sections, an expanded map, and a named next section',()=>{
 const p=newPlan();p.workbook=blankWorkbook();const r=newFEMARecord('201'),html=guide201(p,template,r);
 for(const name of ['Incident &amp; map','Situation &amp; safety','Objectives &amp; actions','Organization','Resources','Review briefing'])assert.ok(html.includes(name));
 assert.match(html,/Save & next: Situation &amp; safety/);assert.match(html,/<details class="guide-map-disclosure" data-guide-map-disclosure open>/);
 r.values[template.fields.find((f:any)=>f.name.startsWith('7 Current')).name]='Keep access open';assert.equal(guide201Status(p,template,r)[2],'Objectives entered · add actions');r.values.ActionsRow1='Open staging';assert.equal(guide201Status(p,template,r)[2],'Objectives and actions entered');
});
test('201 proceeds to 202 even when opened from the communications path',()=>{
 const p=newPlan();p.workbook=blankWorkbook();chooseStartPath('communications');selectFEMAForm(p,'201');const footer=processNavigation(p,'fema',true);
 assert.match(footer,/Next: 202 Objectives/);assert.doesNotMatch(footer,/Next: Review packet/);assert.match(footer,/data-process-step="form:202"/);
 selectFEMAForm(p,'202');assert.match(processNavigation(p,'fema',true),/Next: 203 Organization/);chooseStartPath('incident');
});
