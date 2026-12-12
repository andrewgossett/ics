import {uid,type Plan} from './model';
import {blankWorkbook,type LogBook,type Resource} from './workbook-model';
import {periodReadOnly} from './period-workflow';
import {incidentClock} from './document-change-log';
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
export function assignedActivityResources(p:Plan,log:LogBook):Resource[]{
 const org=p.workbook?.shared?.organization??[],supervisors=org.filter(r=>r.name.trim()&&norm(r.name)===norm(log.operator||log.unit));const ids=new Set(supervisors.map(r=>r.id));const result:Resource[]=org.filter(r=>ids.has(r.parent)&&r.name.trim()).map(r=>({id:uid(),name:r.name,position:r.role,agency:''}));
 for(const r of p.workbook?.shared?.resources??[])if(r.assignment.trim()&&[log.unit,log.position].filter(Boolean).some(v=>norm(v)===norm(r.assignment))&&r.leader.trim())result.push({id:uid(),name:r.leader,position:r.assignment,agency:r.agency});
 return result.filter((r,i,a)=>a.findIndex(x=>norm(x.name)===norm(r.name)&&norm(x.position)===norm(r.position))===i);
}
export function newActivityLog(p:Plan):LogBook{const log:LogBook={id:uid(),kind:'214',unit:p.preparer||'',operator:p.preparer,position:p.preparerPosition||'',agency:'',prepared:incidentClock(Date.now(),p.timezone),resources:[],entries:[{id:uid(),time:'',from:'',to:'',text:''}]};const resources=assignedActivityResources(p,log);if(resources.length<=8)log.resources=resources;return log;}
export function ensureActivityLog(p:Plan){if(periodReadOnly(p))return false;const w=p.workbook??=blankWorkbook();const logs=w.logs.filter(l=>l.kind==='214'&&!l.automatic&&l.unit!=='Gateway operations');if(!logs.length){w.logs.push(newActivityLog(p));return true;}let changed=false;for(const l of logs)if(!l.entries.length||l.entries.at(-1)?.text.trim()||l.entries.at(-1)?.time){l.entries.push({id:uid(),time:'',from:'',to:'',text:''});changed=true;}return changed;}
