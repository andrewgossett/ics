import {selectedIAPItems} from './iap-model';
import {sharedObjectives} from './shared-objectives';
import {emptyShared} from './incident-shared';
import {incidentClock} from './document-change-log';
import {contactMethods} from './contact-defaults';
import {carryFEMAForms,linkedSafetyAnalysis,sharedSafetyBriefing} from './fema-forms';
import {uid,type Plan,type Channel,type State} from './model';
import {periodEnd} from './date-controls';
export const periodReadOnly=(p:Plan)=>p.workflow==='locked'||p.workflow==='carried';
export const incidentGroup=(p:Plan)=>p.incidentGroupId??p.id;
export const periodLabel=(p:Plan)=>`OP ${p.periodNumber??1} · ${p.start?.replace('T',' ')||'dates not set'}${p.end?' → '+p.end.replace('T',' '):''}`;
export function lockDraft(p:Plan,inventory:Channel[],by:string,at=new Date().toISOString()):Plan{
 if(periodReadOnly(p))throw Error('Unlock an editable copy before locking.');
 if(!p.name.trim()||!by.trim()||!p.start||!p.end||p.end<=p.start||periodEnd(p.start,0)!==p.start||periodEnd(p.end,0)!==p.end)throw Error('Set the incident name, valid operational-period start/end and person locking the draft.');
 const copy=structuredClone(p);if(copy.workbook)copy.workbook.iap={included:selectedIAPItems(p).map(x=>x.id)};const objectives=sharedObjectives(p);if(copy.workbook&&objectives!==undefined)(copy.workbook.shared??=emptyShared()).objectives=objectives;copy.workbook?.contacts.forEach(c=>{c.methods=contactMethods(p,c);});copy.workflow='locked';copy.workbook?.forms?.forEach(r=>{r.sharedAuto=true;if(r.form==='208')r.safetySnapshot=linkedSafetyAnalysis(p);if(r.form==='201')r.briefingSafetySnapshot=sharedSafetyBriefing(p);});copy.lockedAt=at;copy.lockedBy=by.trim();copy.incidentGroupId=incidentGroup(p);copy.periodNumber=p.periodNumber??1;
 // Preserve programming and citation without repeating entire source-page text per row.
 copy.periodInventory=inventory.map(c=>({...structuredClone(c),original:{printedPage:c.original.printedPage??'',pdfPage:c.original.pdfPage??'',sourceChecksum:c.original.sourceChecksum??''}}));
 return copy;
}
export function carryForward(p:Plan,start:string,hours:number,createdAt=Date.now()):Plan{
 if(p.workflow!=='locked')throw Error('Lock the source operational period first.');
 if(![8,12].includes(hours)||periodEnd(start,0)!==start||start<p.end)throw Error('Choose a start at or after the previous period end and an 8- or 12-hour duration.');
 const copy=structuredClone(p);copy.id=uid();copy.incidentGroupId=incidentGroup(p);copy.periodNumber=(p.periodNumber??1)+1;copy.carriedFrom=p.id;copy.workflow='carried';copy.start=start;copy.end=periodEnd(start,hours);copy.prepared=incidentClock(createdAt,p.timezone);copy.revision=1;copy.history=[];copy.reviews=[];delete copy.lockedAt;delete copy.lockedBy;
 copy.policy.continuationApproved=false;copy.policy.continuationEvidence='';copy.policy.coverageReviewed=false;
 const rowIds=new Map(copy.rows.map(r=>[r.id,uid()]));copy.gateways?.forEach(g=>{g.rowIds=g.rowIds.map(id=>rowIds.get(id)??id);});
 copy.rows=copy.rows.map(r=>{r.id=rowIds.get(r.id)!;if(r.channel){r.channel.start='';r.channel.end='';}if('start' in r.overrides)r.overrides.start='';if('end' in r.overrides)r.overrides.end='';return r;});
 copy.externalChannels?.forEach(c=>{c.start='';c.end='';});if(copy.planning)copy.planning.comparison='';
 if(copy.workbook){const oldForms=copy.workbook.forms??[];copy.workbook.forms=carryFEMAForms(copy.workbook.forms);if(copy.workbook.iap)copy.workbook.iap.included=copy.workbook.iap.included.map(id=>{const index=oldForms.findIndex(r=>'form:'+r.id===id);return index>=0?'form:'+copy.workbook!.forms![index].id:id;});copy.workbook.contactPrepared=copy.prepared;copy.workbook.packet={};for(const log of copy.workbook.logs){log.prepared=copy.prepared;log.entries=[];}}
 return copy;
}
export function unlockDraft(p:Plan):Plan{
 if(!periodReadOnly(p))throw Error('This draft is already editable.');const copy=structuredClone(p);
 if(p.workflow==='locked'){copy.id=uid();copy.carriedFrom=p.id;copy.history=[];copy.reviews=[];copy.revision++;}
 copy.workflow='editing';delete copy.lockedAt;delete copy.lockedBy;return copy;
}
/** Enforce the lock at persistence, including writes from stale/background UI paths. */
export function assertLockedUnchanged(before:State,after:State){for(const old of before.plans.filter(p=>p.workflow==='locked')){const next=after.plans.find(p=>p.id===old.id);if(!next)throw Error('Locked operational periods must be retained.');const {history:oh,...op}=old,{history:nh,...np}=next;if(JSON.stringify(op)!==JSON.stringify(np)||JSON.stringify(nh.slice(0,oh.length))!==JSON.stringify(oh))throw Error('A locked operational period cannot be changed. Unlock a copy first.');}}
