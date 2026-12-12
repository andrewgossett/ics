import {effective,type Plan} from './model';
import type {Contact} from './workbook-model';
const normalized=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,' ');
/** Infer radio contact only from an explicit assignment, never a generic channel function. */
export function contactMethods(p:Plan,c:Contact):string{
 if(c.methods.trim()||p.workflow==='locked'||p.workflow==='carried')return c.methods;
 const resources=p.workbook?.shared?.resources.filter(r=>r.contactId===c.id)??[];
 const keys=new Set([c.name,c.position,...resources.flatMap(r=>[r.identifier,r.name])].map(normalized).filter(Boolean));
 const radios=p.rows.flatMap(r=>{const ch=effective(r);if(!ch||!keys.has(normalized(r.assignment)))return [];const label=ch.name||ch.talkgroup;if(!label)return [];return [`Radio: ${label}${r.zone?' · Zone '+r.zone:''}${r.number?' · Ch '+r.number:''}`];});
 return [...new Set(radios)].join('\n');
}
