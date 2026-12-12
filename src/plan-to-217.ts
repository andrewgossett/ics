import {effective,uid,type State,type Plan} from './model';
import type {ChannelLibrary} from './planning-model';
export function libraryFrom205(s:State,p:Plan,name:string,activate:boolean){
 if(!name.trim())throw Error('Enter a library name.');const rows=p.rows.filter(r=>effective(r));if(!rows.length)throw Error('Assign channels to the 205 first.');
 const library:ChannelLibrary={id:uid(),name:name.trim(),kind:'217',entity:p.name,contact:'',radioCount:0,coverageNotes:'',notes:`Copied from ICS-205 ${p.name}, OP ${p.periodNumber??1}, revision ${p.revision}. Programming and access require confirmation.`,members:[]};
 const seen=new Set<string>();for(const row of rows){const c=structuredClone(effective(row)!);const key=JSON.stringify({...c,id:'',revision:0});if(seen.has(key))continue;seen.add(key);c.original={...c.original,copiedFrom205:{planId:p.id,rowId:row.id,channelId:c.id,revision:p.revision}};c.id=uid();s.inventory.push(c);library.members.push({channelId:c.id,revision:c.revision,programmed:false,access:false,zone:row.zone,position:row.number});}
 (s.channelLibraries??=[]).push(library);if(activate)p.activeLibraryIds=[...new Set([...(p.activeLibraryIds??[]),library.id])];return library;
}
