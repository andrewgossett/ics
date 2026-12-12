import {initialState,validateState,type State,type Channel,type Source} from './model';
import type {ChannelLibrary} from './planning-model';
import {readImport,stageRows,suggestMapping} from './importer';
import {checksum} from './storage';
export interface LibraryPack {format:'ICS-LIBRARY-1';name:string;exportedAt:string;sources:Source[];channels:Channel[];libraries:ChannelLibrary[]}
const stable=(v:unknown):string=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
export function validateLibraryPack(value:unknown):asserts value is LibraryPack {
 const p=value as LibraryPack;if(!p||p.format!=='ICS-LIBRARY-1'||typeof p.name!=='string'||p.name.length>20000||typeof p.exportedAt!=='string'||!Array.isArray(p.libraries)||!p.libraries.length||!Array.isArray(p.channels)||!Array.isArray(p.sources))throw Error('Choose an ICS library file or the agency spreadsheet template.');
 const s=initialState();s.inventory=p.channels;s.sources=p.sources;s.channelLibraries=p.libraries;validateState(s);
 for(const list of [p.channels,p.sources])if(new Set(list.map(x=>x.id)).size!==list.length)throw Error('Duplicate IDs in library file.');
 const channels=new Map(p.channels.map(c=>[c.id,c]));for(const c of p.channels)if(!p.sources.some(s=>s.id===c.sourceId))throw Error('Missing channel source.');
 for(const l of p.libraries)for(const m of l.members)if(!channels.has(m.channelId)||channels.get(m.channelId)!.revision!==m.revision)throw Error('Missing channel or mismatched revision in '+l.name);
}
export function exportLibraryPack(s:State,ids:string[],name='Channel libraries'):LibraryPack {
 const libraries=structuredClone((s.channelLibraries??[]).filter(l=>ids.includes(l.id)));const needed=new Set(libraries.flatMap(l=>l.members.map(m=>m.channelId)));const channels=structuredClone(s.inventory.filter(c=>needed.has(c.id)));for(const c of channels)c.active=false;
 for(const l of libraries)l.members=l.members.map(m=>({...m,revision:channels.find(c=>c.id===m.channelId)!.revision,programmed:false,access:false}));
 const sourceIds=new Set(channels.map(c=>c.sourceId));const sources=structuredClone(s.sources.filter(x=>sourceIds.has(x.id)||(sourceIds.has('tn-commfog-v2.2')&&(x.id.startsWith('tacn-')||x.id==='tn-commfog-corrections'))));
 if(channels.some(c=>c.distribution==='no-export')||sources.some(x=>x.distribution==='no-export'))throw Error('This library contains no-export source data.');
 const pack:LibraryPack={format:'ICS-LIBRARY-1',name,exportedAt:new Date().toISOString(),sources,channels,libraries};validateLibraryPack(pack);return pack;
}
export function libraryPackSelection(pack:LibraryPack,ids:string[]):LibraryPack {const libraries=pack.libraries.filter(l=>ids.includes(l.id)),needed=new Set(libraries.flatMap(l=>l.members.map(m=>m.channelId)));return {...pack,libraries,channels:pack.channels.filter(c=>needed.has(c.id))};}
export function libraryPackConflicts(s:State,p:LibraryPack){return [...p.channels.flatMap(c=>{const old=s.inventory.find(x=>x.id===c.id);return old&&stable({...old,active:false,revision:1})!==stable({...c,active:false,revision:1})?[{kind:'Channel',name:c.name,old:`RX ${old.rxHz??'—'} / TX ${old.txHz??'—'} Hz · ${old.mode} · ${old.rxTone} / ${old.txTone}`,incoming:`RX ${c.rxHz??'—'} / TX ${c.txHz??'—'} Hz · ${c.mode} · ${c.rxTone} / ${c.txTone}`}]:[];}),...p.libraries.flatMap(l=>{const old=s.channelLibraries?.find(x=>x.id===l.id);return old&&stable(old)!==stable(l)?[{kind:'Library',name:l.name,old:`${old.members.length} channels · ${old.entity} · ${old.contact}`,incoming:`${l.members.length} channels · ${l.entity} · ${l.contact}`}]:[];})];}
export function mergeLibraryPack(current:State,pack:LibraryPack,ids:string[],policy:'keep'|'update'='keep'):State {
 validateLibraryPack(pack);const p=libraryPackSelection(pack,ids);if(!p.libraries.length)throw Error('Select at least one group.');const s=structuredClone(current);
 for(const source of p.sources){const i=s.sources.findIndex(x=>x.id===source.id);if(i<0)s.sources.push(structuredClone(source));else if(policy==='update')s.sources[i]=structuredClone(source);}
 for(const c of p.channels){const i=s.inventory.findIndex(x=>x.id===c.id);if(i<0)s.inventory.push({...structuredClone(c),active:false});else if(policy==='update'&&stable({...s.inventory[i],active:false,revision:1})!==stable({...c,active:false,revision:1}))s.inventory[i]={...structuredClone(c),active:s.inventory[i].active,revision:Math.max(c.revision,s.inventory[i].revision+1)};}
 const libs=s.channelLibraries??=[];for(const l of p.libraries){const i=libs.findIndex(x=>x.id===l.id);if(i>=0&&policy==='keep')continue;const copy=structuredClone(l);copy.members=copy.members.map(m=>({...m,revision:s.inventory.find(c=>c.id===m.channelId)!.revision,programmed:false,access:false}));if(i<0)libs.push(copy);else libs[i]=copy;}
 validateState(s);return s;
}
export const agencyLibraryHeaders=['libraryName','entity','contact','kind','radioCount','coverageNotes','libraryNotes','name','rxMHz','txMHz','rxTone','txTone','mode','configuration','band','service','system','talkgroup','rxWidth','txWidth','rxBandwidthHz','txBandwidthHz','zone','number','remarks'];
export const agencyLibraryCSV=agencyLibraryHeaders.join(',')+'\r\n';
export async function readLibraryFile(bytes:Uint8Array,filename:string):Promise<{pack:LibraryPack;warnings:string[]}>{
 if(bytes.byteLength>10e6)throw Error('Library import limit is 10 MB.');if(filename.toLowerCase().endsWith('.json')){const pack=JSON.parse(new TextDecoder().decode(bytes));validateLibraryPack(pack);return {pack,warnings:[]};}
 const book=await readImport(bytes,filename),s=initialState();s.inventory=[];s.sources=[];s.channelLibraries=[];const warnings:string[]=[];
 for(let i=0;i<book.sheets.length;i++){const sheet=book.sheets[i];if(!sheet.headers.includes('libraryName'))continue;const result=stageRows(book,i,suggestMapping(sheet.headers),'subscriber','restricted');warnings.push(...result.warnings);s.sources.push(result.source);
 for(const c of result.channels){const raw=c.original,name=String(raw.libraryName??'').trim(),entity=String(raw.entity??'').trim();if(!name)throw Error('Each channel row needs libraryName.');const id='agency-library:'+ (await checksum(new TextEncoder().encode(name+'\n'+entity))).slice(0,24);let lib=s.channelLibraries.find(l=>l.id===id);const metadata={name,entity,contact:String(raw.contact??''),kind:String(raw.kind||'agency') as ChannelLibrary['kind'],radioCount:Number(raw.radioCount||0),coverageNotes:String(raw.coverageNotes??''),notes:String(raw.libraryNotes??'')};if(!lib){lib={id,...metadata,members:[]};s.channelLibraries.push(lib);}else if(stable({...lib,id:undefined,members:undefined})!==stable(metadata))throw Error('Agency details differ within '+name+'. Keep repeated library details consistent.');
 c.id=id+':'+(await checksum(new TextEncoder().encode(c.name))).slice(0,24);c.sourceId=id+':source';c.active=false;if(s.inventory.some(x=>x.id===c.id))throw Error('Channel names must be unique within a group: '+c.name);s.inventory.push(c);lib.members.push({channelId:c.id,revision:c.revision,programmed:false,access:false,zone:String(raw.zone??''),position:String(raw.number??''),purpose:'any'});
 if(!s.sources.some(x=>x.id===c.sourceId))s.sources.push({...result.source,id:c.sourceId,name:filename+' · '+name});
 }}
 s.sources=s.sources.filter(x=>s.inventory.some(c=>c.sourceId===x.id));if(!s.channelLibraries.length)throw Error('No agency channel rows found. Use the template headers and fill in libraryName and name.');
 const pack:LibraryPack={format:'ICS-LIBRARY-1',name:filename,exportedAt:new Date().toISOString(),sources:s.sources,channels:s.inventory,libraries:s.channelLibraries};validateLibraryPack(pack);return {pack,warnings};
}
