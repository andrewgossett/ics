import type {Plan} from './model';
import {periodReadOnly} from './period-workflow';
export function removeOrgPosition(p:Plan,id:string){
 if(periodReadOnly(p))throw Error('Unlock a draft copy before removing a position.');
 const s=p.workbook?.shared,row=s?.organization.find(x=>x.id===id);if(!s||!row)throw Error('Position no longer exists.');
 const parent=s.organization.some(x=>x.id===row.parent)?row.parent:'';
 s.organization=s.organization.filter(x=>x.id!==id);
 for(const child of s.organization)if(child.parent===id){child.parent=parent;child.parentMode='manual';}
 const c=p.workbook?.contacts.find(c=>c.id===row.contactId);if(c&&!s.organization.some(x=>x.contactId===c.id))c.excludeRoster=true;
}
