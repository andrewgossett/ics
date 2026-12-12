import {femaFormsCatalog} from './fema-forms';
import {uid,type Plan,type State} from './model';
import {blankWorkbook} from './workbook-model';
export const changeGroupIdleMs=5*60_000,changeGroupMaxMs=30*60_000;
export function incidentClock(at:number,zone:string){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(at),get=(k:string)=>parts.find(p=>p.type===k)!.value;return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;}
function documents(p:Plan,inventory:State['inventory']){
 const w=p.workbook,docs:Record<string,unknown>={
  'Incident details (shared across forms)':[p.name,p.start,p.end,p.timezone,p.preparer,p.preparerPosition,p.prepared,w?.incidentNumber,w?.incidentInitiated,p.lookupLocation],
  'IAP attachment selection':w?.iap,
  'ICS-205 radio plan':[p.rows,p.instructions,p.gateways,p.iapPage],
  'ICS-205A contacts':[w?.contacts,w?.contactPosition,w?.contactPrepared,w?.privateContacts],
  'Shared organization and resources (201 / 203 / 204 / 207 / 211 / 221)':w?.shared?{organization:w.shared.organization,resources:w.shared.resources}:undefined,
  'ICS-201 / ICS-202 shared objectives':w?.shared?.objectives,
  'Incident / safety map':w?.incidentMap?{markers:w.incidentMap.markers,snapshot:w.incidentMap.snapshot}:undefined,
  'ICS-217 inventory':p.periodInventory??inventory,
  'ICS-214 manual activity logs':w?.logs.filter(l=>l.kind==='214'&&!l.automatic),
  'ICS-309 communications logs':w?.logs.filter(l=>l.kind==='309'),
 };
 for(const r of w?.forms??[])docs[`ICS-${r.form} · ${r.title||femaFormsCatalog.find(t=>t.id===r.form)?.title||r.form} [${r.id.slice(0,6)}]`]={title:r.title,values:r.values,notes:r.notes,resourceIds:r.resourceIds,images:r.images,sharedChoices:r.sharedChoices};
 return Object.fromEntries(Object.entries(docs).map(([key,value])=>[key,JSON.stringify(value??null)]));
}
/** Keep each grouped entry durable on every save; never use a timer that can lose pending edits. */
export class DocumentChangeTracker {
 private before=new Map<string,Record<string,string>>();private active='';
 prime(s:State){this.before.clear();for(const p of s.plans)this.before.set(p.id,documents(p,s.inventory));this.active=s.activeId;}
 capture(s:State,at=Date.now()){
  const p=s.plans.find(p=>p.id===s.activeId);if(!p)return;const next=documents(p,s.inventory),prior=this.before.get(p.id);this.before.set(p.id,next);const switched=this.active!==p.id;this.active=p.id;
  if(!prior||p.workflow==='locked'||p.workflow==='carried')return;
  const changed=[...new Set([...Object.keys(prior),...Object.keys(next)])].filter(k=>prior[k]!==next[k]&&!(switched&&k==='ICS-217 inventory'));
  if(!changed.length)return;
  const w=p.workbook??=blankWorkbook();let log=w.logs.find(l=>l.kind==='214'&&l.automatic);
  if(!log){if(w.logs.length>=100)throw Error('The workbook log limit is reached; export and consolidate logs before recording more changes.');log={id:uid(),kind:'214',automatic:true,unit:'Workbook document changes (automatic)',operator:'ICS Workbook automatic change log',position:'',agency:'',prepared:incidentClock(at,p.timezone),resources:[],entries:[]};w.logs.push(log);}
  let entry=log.entries.at(-1),group=entry?.changeGroup;
  if(!group||at-Date.parse(group.lastAt)>=changeGroupIdleMs||at-Date.parse(group.firstAt)>=changeGroupMaxMs||at<Date.parse(group.lastAt)){
   if(log.entries.length>=5000)throw Error('The automatic change log is full. Start the next operational period or export this workbook.');
   group={firstAt:new Date(at).toISOString(),lastAt:new Date(at).toISOString(),forms:[]};entry={id:uid(),time:incidentClock(at,p.timezone),from:'',to:'',text:'',changeGroup:group};log.entries.push(entry);
  }
  group.lastAt=new Date(at).toISOString();group.forms=[...new Set([...group.forms,...changed])].sort();
  const display=(s:string)=>new Intl.DateTimeFormat('en-US',{timeZone:p.timezone,dateStyle:'short',timeStyle:'medium',hourCycle:'h23'}).format(new Date(s));
  entry!.text=`Automatic document-change record — ${display(group.firstAt)} to ${display(group.lastAt)} (${p.timezone}).\nChanged: ${group.forms.join('; ')}.\nRecords workbook edits, not an operational event, approval or distribution. Edits are grouped until 5 minutes of inactivity, with a maximum 30-minute group.`;
  // New auto-log creation must not be mistaken for a manual-log edit on the next autosave.
  this.before.set(p.id,documents(p,s.inventory));
 }
}
