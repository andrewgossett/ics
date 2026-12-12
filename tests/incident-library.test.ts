import test from 'node:test';
import assert from 'node:assert/strict';
import {newPlan,blankChannel,uid,initialState,validateState} from '../src/model';
import {draftFromIncident} from '../src/incident-library';
test('incident templates preserve programming and assignments without reusing operational approvals or dates',()=>{
 const original=newPlan();original.name='Prior event';original.start='2026-01-01T08:00';original.prepared=original.start;original.instructions='Monitor command';original.policy.continuationApproved=true;original.policy.coverageReviewed=true;
 const channel=blankChannel();channel.name='Command';channel.start=original.start;
 original.rows=[{id:uid(),channel,number:'7',zone:'A',function:'Command',assignment:'Command staff',overrides:{remarks:'Check in here',end:'2026-01-01T20:00'}}];
 original.lookupLocation={address:'Old incident',state:'TN',latitude:36,longitude:-86,radiusMiles:25};
 const before=structuredClone(original),draft=draftFromIncident(original,'Next event');
 assert.notEqual(draft.id,original.id);assert.notEqual(draft.rows[0].id,original.rows[0].id);
 assert.equal(draft.name,'Next event');assert.equal(draft.rows[0].assignment,'Command staff');assert.equal(draft.rows[0].number,'7');assert.equal(draft.rows[0].overrides.remarks,'Check in here');
 assert.equal(draft.start,'');assert.equal(draft.prepared,'');assert.equal(draft.rows[0].channel!.start,'');assert.equal(draft.rows[0].overrides.end,'');assert.equal(draft.lookupLocation,undefined);
 assert.deepEqual(draft.reviews,[]);assert.deepEqual(draft.history,[]);assert.equal(draft.policy.continuationApproved,false);assert.equal(draft.policy.coverageReviewed,false);
 draft.rows[0].channel!.name='Changed';assert.deepEqual(original,before);
 const state=initialState();state.plans.push(original,draft);validateState(state);
});
