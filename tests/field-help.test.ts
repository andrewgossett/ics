import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {femaFieldHelp} from '../src/field-help';
import {validateIncidentMap} from '../src/incident-map-model';
import {mapLayers} from '../src/map-layers';
test('field help uses the official FEMA objective block and local source page',()=>{
 const t=JSON.parse(readFileSync('public/fema-forms/202.json','utf8'));
 const f=t.fields.find((f:{label:string})=>/3.*Objective/i.test(f.label));assert.ok(f);
 const help=femaFieldHelp(t,f);assert.match(help.text,/FEMA block 3/);assert.match(help.text,/objective/i);assert.match(help.source.url,/202.pdf#page=/);
});
test('custom marker categories and valid layers survive validation',()=>{
 const markers=[{id:'a',name:'Water point',kind:'Water supply',latitude:36,longitude:-86,notes:''}];
 validateIncidentMap({markers,layer:'topo'});assert.throws(()=>validateIncidentMap({markers:[{...markers[0],kind:''}]}));
 assert.equal(mapLayers.imagery.maxZoom,16);assert.match(mapLayers.topo.tile(15,10,20),/tile\/15\/20\/10$/);
});
