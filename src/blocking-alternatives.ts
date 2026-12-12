import {assertGatewayRowChange} from './gateways';
import {periodReadOnly} from './period-workflow';
import {assignable,effective,type State,type Plan,type Channel} from './model';
import {serviceLabel} from './channel-defaults';
import {siteBand} from './repeater-map';
import {screen} from './rf';
import {screeningSizeOK,activeLibraries,programmingKey} from './planner';
import {reviewGaps,currentReview,channelRestrictions} from './candidate-review';
export function sameReplacementBand(a:Channel,b:Channel){
 return [a.rxHz,a.txHz,b.rxHz,b.txHz].every(hz=>hz!==null&&Number.isFinite(hz)&&hz>0)&&siteBand(a.rxHz!)===siteBand(b.rxHz!)&&siteBand(a.txHz!)===siteBand(b.txHz!);
}
export function replacementBandLabel(c:Channel){const label=(hz:number|null)=>hz===null?'Unknown':siteBand(hz)==='Low band'?'VHF low-band':siteBand(hz)==='VHF'?'VHF high-band':siteBand(hz);return `RX ${label(c.rxHz)} / TX ${label(c.txHz)}`;}
export function federalChannel(c:Channel){return channelRestrictions(c).some(r=>r.startsWith('Federal interoperability'))||/^(?:IR|NC|LE)\s*\d/i.test(c.name);}
export function federalAuthorized(p:Plan,c:Channel){const r=currentReview(p,c);return !federalChannel(c)||!!(r?.access&&r.eligibility&&r.reviewer.trim()&&r.notes.trim());}
export function replacementPriority(s:State,p:Plan,c:Channel){const libs=activeLibraries(s,p).filter(l=>l.members.some(m=>m.channelId===c.id&&m.revision===c.revision));if(libs.some(l=>l.kind==='agency'||l.kind==='cache'))return 0;if(libs.some(l=>l.kind==='217'))return 1;if(!federalChannel(c)&&(/interop/i.test(c.service)||/^(?:[VUL]?CALL|[VUL]?TAC|[78](?:CALL|TAC))/i.test(c.name)))return 2;return federalChannel(c)?4:3;}
export function blockingAlternatives(s:State,p:Plan,rowId:string){
 if(!screeningSizeOK(p,s))throw Error('This plan exceeds the interactive screening size. Review replacements manually in the channel picker.');
 const row=p.rows.find(r=>r.id===rowId),old=row&&effective(row);if(!old||old.rxHz===null||old.txHz===null||old.configuration==='trunked')return {options:[],checked:0,total:0};
 const blocked=(plan:Plan)=>screen(plan,s.inventory).filter(a=>a.severity==='blocking'&&!a.advisory&&!a.resolved);
 const before=blocked(p),keys=new Set(before.map(a=>a.key));if(!before.some(a=>a.rowIds.includes(rowId)))return {options:[],checked:0,total:0};
 const members=new Set(activeLibraries(s,p).flatMap(l=>l.members.filter(m=>m.programmed&&m.access).map(m=>m.channelId))),used=new Set(p.rows.flatMap(r=>effective(r)?[programmingKey(effective(r)!)]:[])),seen=new Set<string>();
 const pool=s.inventory.filter(c=>assignable(c)&&federalAuthorized(p,c)&&c.rxHz!==null&&c.txHz!==null&&sameReplacementBand(c,old)&&c.configuration===old.configuration&&c.mode===old.mode&&serviceLabel(c.service)===serviceLabel(old.service)&&!used.has(programmingKey(c))).sort((a,b)=>replacementPriority(s,p,a)-replacementPriority(s,p,b)||Number(members.has(b.id))-Number(members.has(a.id))||a.name.localeCompare(b.name)).filter(c=>{const key=programmingKey(c);if(seen.has(key))return false;seen.add(key);return true;});
 const options:{channel:Channel;notes:string[];advisories:number}[]=[];let checked=0;
 for(const c of pool.slice(0,40)){checked++;const next=structuredClone(p),r=next.rows.find(r=>r.id===rowId)!;r.channel=structuredClone(c);r.overrides={};const after=blocked(next);if(after.some(a=>a.rowIds.includes(rowId)||!keys.has(a.key)))continue;const findings=screen(next,s.inventory);options.push({channel:c,advisories:findings.filter(a=>a.advisory&&a.rowIds.includes(rowId)).length,notes:[['Prioritized: active department / radio-cache library.','Prioritized: activated ICS-217 library.','Prioritized: regular interoperability channel.','Other same-service candidate.','Federal eligibility and access explicitly reviewed for this incident.'][replacementPriority(s,p,c)],`Clears this row’s blocking conflicts without adding new blocking paths in the current plan. Same band, service, mode and channel configuration.`,members.has(c.id)?'Listed as programmed with access in an active library; confirm participating radios.':'Confirm participating radios are programmed and authorized for this channel.',...reviewGaps(p,c),'Local occupancy and coverage are unconfirmed. Coordinate before use.']});}
 options.sort((a,b)=>replacementPriority(s,p,a.channel)-replacementPriority(s,p,b.channel)||a.advisories-b.advisories);return {options:options.slice(0,5),checked,total:pool.length};
}

export function applyBlockingReplacement(s:State,p:Plan,rowId:string,channelId:string,expectedRevision:number){
 if(periodReadOnly(p))throw Error('Unlock an editable copy first.');
 if(p.revision!==expectedRevision)throw Error('The plan changed. Review replacement suggestions again.');
 assertGatewayRowChange(p,rowId);
 const candidate=blockingAlternatives(s,p,rowId).options.find(o=>o.channel.id===channelId)?.channel;
 if(!candidate)throw Error('This replacement is no longer eligible. Review replacement suggestions again.');
 const row=p.rows.find(r=>r.id===rowId)!,remarks=effective(row)!.remarks;
 row.channel=structuredClone(candidate);row.overrides={remarks};
 return candidate;
}
