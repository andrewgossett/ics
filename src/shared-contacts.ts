import {applyReportingDefaults} from './org-reporting';
import {uid,type Plan} from './model';
import {emptyShared} from './incident-shared';
const canonicalRole=(role:string)=>role.trim().replace(/^COML\s*\((.+)\)$/i,'$1').replace(/^COML\s*[—-]\s*/i,'').replace(/Finance\s*\/\s*Administration/i,'Finance/Administration');
/** Contacts and roster records keep stable links; an explicit contact removal detaches rather than deletes an operational assignment. */
export function syncSharedContacts(p:Plan,source:'contacts'|'shared'){
 const w=p.workbook;if(!w||p.workflow==='locked'||p.workflow==='carried')return;
 if(!w.shared&&!w.contacts.some(c=>c.name||c.position))return;
 const s=w.shared??=emptyShared();
 if(source==='contacts'){
  for(const o of s.organization){const c=w.contacts.find(c=>c.id===o.contactId);if(c){o.name=c.name;o.role=canonicalRole(c.position);}else if(o.contactId)o.contactId='';}
  for(const r of s.resources){const c=w.contacts.find(c=>c.id===r.contactId);if(c){r.leader=c.name;r.contact=c.methods;}else if(r.contactId)r.contactId='';}
 }
 for(const c of w.contacts){if(c.excludeRoster||!c.name&&!c.position)continue;if(s.organization.some(o=>o.contactId===c.id)||s.resources.some(r=>r.contactId===c.id))continue;const existing=s.organization.find(o=>o.contactId===undefined&&(!o.name||o.name===c.name)&&canonicalRole(o.role)===canonicalRole(c.position));if(existing){existing.contactId=c.id;if(!existing.name)existing.name=c.name;}else s.organization.push({id:uid(),role:canonicalRole(c.position),name:c.name,parent:'',contactId:c.id});}
 if(source==='shared'){
  for(const o of s.organization){if(!o.name.trim())continue;let c=w.contacts.find(c=>c.id===o.contactId);if(!c&&o.contactId===undefined){c={id:uid(),position:o.role,name:o.name,methods:''};w.contacts.push(c);o.contactId=c.id;}if(c){c.name=o.name;c.position=o.role;}}
  for(const r of s.resources){if(!r.leader.trim()&&!r.contact.trim())continue;let c=w.contacts.find(c=>c.id===r.contactId);if(!c&&r.contactId===undefined){c={id:uid(),position:'Resource leader · '+(r.identifier||r.name),name:r.leader,methods:r.contact};w.contacts.push(c);r.contactId=c.id;}if(c){c.name=r.leader;c.methods=r.contact;}}
 }
 applyReportingDefaults(s.organization);
}
export function updateLinkedContact(p:Plan,id:string|undefined,patch:{name?:string;position?:string;methods?:string}){const w=p.workbook,c=w?.contacts.find(c=>c.id===id);if(!w||!c)return;Object.assign(c,patch);for(const o of w.shared?.organization??[])if(o.contactId===c.id){o.name=c.name;o.role=canonicalRole(c.position);}for(const r of w.shared?.resources??[])if(r.contactId===c.id){r.leader=c.name;r.contact=c.methods;}}
