import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
import {photonMatches} from '../src/address-suggestions';import {completeBundledBandwidths,completeCatalogBandwidth} from '../src/catalog-bandwidth';import {initialState} from '../src/model';import {screen} from '../src/rf';
const catalog=JSON.parse(readFileSync('public/catalogs/nifog-v2.02.json','utf8'));
test('partial-address results map coordinates and US state, rejecting malformed results',()=>{const features=[{properties:{name:'Library',street:'Main Street',housenumber:'100',city:'Nashville',state:'Tennessee',countrycode:'US'},geometry:{coordinates:[-86.7,36.1]}},{properties:{countrycode:'US'},geometry:{coordinates:[999,0]}}];const matches=photonMatches({features});assert.equal(matches.length,1);assert.equal(matches[0].addressComponents.state,'TN');assert.equal(matches[0].coordinates.x,-86.7);assert.match(matches[0].matchedAddress,/100 Main Street/);});
test('8CALL90 missing source bandwidth is repaired in inventory and drafts',()=>{const s=initialState(),c=structuredClone(catalog.channels.find((x:any)=>x.name==='8CALL90'));s.inventory=[structuredClone(c)];s.plans[0].rows=[{id:'row',channel:c,number:'1',zone:'',function:'',assignment:'',overrides:{}}];assert(completeBundledBandwidths(s,catalog.channels));assert.equal(c.rxBandwidthHz,14000);assert.equal(c.rxWidth,'W');assert.equal(c.emission,'14K0F3E');assert(!screen(s.plans[0]).some(a=>a.key.startsWith('bandwidth:')));assert.equal(completeBundledBandwidths(s,catalog.channels),false);});
test('TN width markings supply conservative bandwidth while custom revisions remain untouched',{skip:!existsSync('local-data/tn-catalog/catalog.json')},()=>{const tn=JSON.parse(readFileSync('local-data/tn-catalog/catalog.json','utf8'));const c=structuredClone(tn.channels.find((c:any)=>c.rxWidth==='N'));completeCatalogBandwidth(c);assert.equal(c.rxBandwidthHz,12500);const custom={...c,revision:2,rxBandwidthHz:null};assert.equal(completeCatalogBandwidth(custom),false);assert.equal(custom.rxBandwidthHz,null);});

import {relevantAddresses,addressSearchQuery} from '../src/address-suggestions';
test('Kidd Road suggestions require the requested number, street, city and state',()=>{
 const tn={matchedAddress:'2135 KIDD RD, NOLENSVILLE, TN, 37135',coordinates:{x:-86.66,y:35.97},addressComponents:{state:'TN'}};
 const wrong={matchedAddress:'Kidds Schoolhouse Road, Maryland, 21053',coordinates:{x:-76,y:39},addressComponents:{state:'MD'}};
 assert.equal(addressSearchQuery('2135 Kidd Road','TN'),'2135 Kidd Road, TN');
 assert.deepEqual(relevantAddresses([wrong,tn,tn],'2135 kidd road','TN'),[tn]);
 assert.deepEqual(relevantAddresses([wrong,tn],'2135 Kidd rd nolensville','TN'),[tn]);
 assert.deepEqual(relevantAddresses([tn],'2136 Kidd Road','TN'),[]);
 assert.deepEqual(relevantAddresses([tn],'2135 Kidd Road','MD'),[]);
});
