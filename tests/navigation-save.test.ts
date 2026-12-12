import {test} from 'node:test';
import assert from 'node:assert/strict';
import {NavigationSave} from '../src/navigation-save';
test('navigation waits for an explicit save and ignores duplicate clicks while pending',async()=>{
 const gate=new NavigationSave(),events:string[]=[];let done!:()=>void;
 const pending=gate.run(()=>new Promise<void>(resolve=>{events.push('save');done=resolve;}),()=>events.push('move'));
 await gate.run(async()=>{events.push('duplicate save');},()=>events.push('duplicate move'));
 assert.deepEqual(events,['save']);done();await pending;assert.deepEqual(events,['save','move']);
});
test('failed saves stop navigation and allow a later retry',async()=>{
 const gate=new NavigationSave();let moved=false;
 await assert.rejects(gate.run(async()=>{throw Error('disk full');},()=>{moved=true;}));assert.equal(moved,false);
 await gate.run(async()=>{},()=>{moved=true;});assert.equal(moved,true);
});
