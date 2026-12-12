import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {initialState} from '../src/model';import {seedCatalogLibraries,catalogGroup} from '../src/catalog-libraries';
test('bundled libraries cover each source once and preserve user edits and activation',()=>{
 const s=initialState();s.inventory=['public/catalogs/nifog-v2.02.json','local-data/tn-catalog/catalog.json'].filter(existsSync).flatMap(path=>JSON.parse(readFileSync(path,'utf8')).channels);
 assert(seedCatalogLibraries(s));const members=s.channelLibraries!.flatMap(l=>l.members);assert.equal(members.length,s.inventory.length);assert.equal(new Set(members.map(m=>m.channelId)).size,members.length);assert(members.every(m=>!m.programmed&&!m.access));
 const law=s.channelLibraries!.find(l=>l.name.endsWith(' · Law enforcement'))!;assert(law.members.length);s.plans[0].activeLibraryIds=[law.id];law.notes='Local notes';law.members[0].programmed=true;
 assert.equal(seedCatalogLibraries(s),false);assert.equal(law.notes,'Local notes');assert(law.members[0].programmed);assert.deepEqual(s.plans[0].activeLibraryIds,[law.id]);
 for(const [name,group] of [['VFIRE21','fire'],['VLAW31','law'],['VMED28','ems'],['VCALL10','interop']])assert.equal(catalogGroup(s.inventory.find(c=>c.name===name)!),group);
});
