import {validateIncidentMap,type IncidentMap} from './incident-map-model';
import {validateShared,type IncidentShared} from './incident-shared';
import {validateFEMAForms,type FEMARecord} from './fema-forms';
import type {Plan} from './model';
export interface Contact {excludeRoster?:boolean;id:string;position:string;name:string;methods:string}
export interface LogEntry {changeGroup?:{firstAt:string;lastAt:string;forms:string[]};id:string;time:string;from:string;to:string;text:string}
export interface Resource {id:string;name:string;position:string;agency:string}
export interface LogBook {automatic?:boolean;id:string;kind:'214'|'309';unit:string;operator:string;position:string;agency:string;prepared:string;resources:Resource[];entries:LogEntry[]}
export interface Workbook {iap?:{included:string[]};incidentMap?:IncidentMap;shared?:IncidentShared;forms?:FEMARecord[];incidentNumber?:string;incidentInitiated?:string;contacts:Contact[];privateContacts:boolean;contactPosition:string;contactPrepared:string;logs:LogBook[];packet:Record<string,{status:string;notes:string;fingerprint?:string}>}
export const blankWorkbook=():Workbook=>({contacts:[],privateContacts:true,contactPosition:'',contactPrepared:'',logs:[],packet:{}});
export const workbook=(p:Plan)=>p.workbook??blankWorkbook();
export function validateWorkbook(value:unknown){if(value===undefined)return;const w=value as Workbook;const fail=()=>{throw Error('Invalid workbook form data');};const text=(v:unknown)=>{if(typeof v!=='string'||v.length>20000)fail();};const list=(v:unknown,n:number)=>{if(!Array.isArray(v)||v.length>n)fail();};if(!w||typeof w!=='object'||typeof w.privateContacts!=='boolean')fail();if(w.iap!==undefined&&(!w.iap||!Array.isArray(w.iap.included)||w.iap.included.length>500||w.iap.included.some(x=>typeof x!=='string'||x.length>300)||new Set(w.iap.included).size!==w.iap.included.length))fail();validateFEMAForms(w.forms);validateShared(w.shared);validateIncidentMap(w.incidentMap);if(w.incidentNumber!==undefined)text(w.incidentNumber);if(w.incidentInitiated!==undefined)text(w.incidentInitiated);text(w.contactPosition);text(w.contactPrepared);list(w.contacts,2000);for(const c of w.contacts){if(!c||c.excludeRoster!==undefined&&typeof c.excludeRoster!=='boolean')fail();for(const k of ['id','position','name','methods'] as const)text(c[k]);}list(w.logs,100);for(const l of w.logs){if(!l||!['214','309'].includes(l.kind)||l.automatic!==undefined&&typeof l.automatic!=='boolean')fail();for(const k of ['id','unit','operator','position','agency','prepared'] as const)text(l[k]);list(l.resources,8);for(const r of l.resources){if(!r)fail();for(const k of ['id','name','position','agency'] as const)text(r[k]);}list(l.entries,5000);for(const e of l.entries){if(!e)fail();if(e.changeGroup){const g=e.changeGroup;text(g.firstAt);text(g.lastAt);if(!Number.isFinite(Date.parse(g.firstAt))||!Number.isFinite(Date.parse(g.lastAt)))fail();list(g.forms,2000);g.forms.forEach(text);}for(const k of ['id','time','from','to','text'] as const)text(e[k]);}}if(!w.packet||typeof w.packet!=='object'||Array.isArray(w.packet)||Object.keys(w.packet).length>100)fail();for(const v of Object.values(w.packet)){if(!v||!['Not started','In progress','Ready','Not needed'].includes(v.status))fail();text(v.notes);if(v.fingerprint!==undefined)text(v.fingerprint);}}
export const femaForms='https://training.fema.gov/emiweb/is/icsresource/icsforms/';
export const packetItems=[
 ['201','Initial incident briefing','Situation, map, initial actions and resources; useful for transfer of command.',''],
 ['202','Incident objectives','Set objectives and command emphasis for this operational period; obtain required approval.',''],
 ['203','Organization assignment list','Identify incident leadership and organizational assignments.',''],
 ['204','Assignment lists','Prepare one for each division/group with assignments, resources and special instructions.',''],
 ['205','Radio communications plan','Confirm shared command and tactical assignments and distribute the approved plan.','plan'],
 ['205A','Communications list','Confirm personnel contacts and distribution restrictions.','contacts'],
 ['206','Medical plan','Document responder medical aid, transport and hospitals; coordinate required medical/safety review.',''],
 ['207','Organization chart','Include when useful to communicate the incident organization.',''],
 ['208','Safety message / plan','Record current hazards, mitigations and required site safety plans.',''],
 ['map','Incident map','Attach current boundaries, access, staging, hazards and key facilities.',''],
 ['weather','Weather forecast','Include a current, incident-relevant forecast and expected operational effects.',''],
 ['215','Operational planning worksheet','Supporting planning worksheet for resource requirements, not a substitute for assignment lists.',''],
 ['215A','IAP safety analysis','Supporting analysis of hazards and mitigations by assignment.',''],
 ['214','Activity logs','Maintain unit/personnel activity records; retain with incident documentation.','activity'],
 ['309','Communications logs','Maintain station/operator message records; retain with incident documentation.','comms'],
] as const;
