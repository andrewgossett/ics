import type {Plan,Alert} from './model';
import {iapItems,selectedIAPItems,type IAPItem} from './iap-model';
import {packetCompletion} from './packet-readiness';
import {issueWarnings} from './issue-review';
import {orgChecks} from './org-checks';
import {contactReviews} from './contact-fields';
import {contactMethods} from './contact-defaults';
import {sharedConflicts} from './shared-conflicts';
import {loadFEMATemplate,type FEMATemplate} from './fema-forms';
export interface PublishScope {kind?:string;recordId?:string;packet?:boolean;reviewed?:boolean}
export async function publishWarnings(p:Plan,scope:PublishScope,findings:Alert[],load:(id:string)=>Promise<FEMATemplate>=loadFEMATemplate){
 const items:IAPItem[]=scope.packet?selectedIAPItems(p):iapItems(p).filter(i=>scope.recordId?i.recordId===scope.recordId:i.kind===(scope.kind??'205'));
 const kinds=new Set(items.map(i=>i.kind));if(scope.kind)kinds.add(scope.kind);
 const warnings:string[]=[];
 if(!p.name.trim()||p.name==='New incident')warnings.push('Incident name is missing.');
 if(!p.start||!p.end)warnings.push('Operational-period dates are incomplete.');
 else if(p.end<=p.start)warnings.push('Operational-period end must follow its start.');
 if(!p.preparer.trim())warnings.push('Incident preparer is not entered.');
 if(kinds.has('205'))warnings.push(...issueWarnings(p,findings));
 for(const item of items){const status=packetCompletion(p,item);if(status!=='Complete')warnings.push(item.label+': '+status+'. You may publish with this warning; the issued version will be recorded as complete in packet tracking.');
 const record=p.workbook?.forms?.find(r=>r.id===item.recordId);if(record){try{const t=await load(record.form);for(const conflict of sharedConflicts(p,t,record))warnings.push(item.label+': conflicting entry for '+conflict.field.label+'. The PDF uses the currently displayed value.');}catch{warnings.push(item.label+': shared-field review could not be completed.');}}
 if(['214','309'].includes(item.kind)){const log=p.workbook?.logs.find(l=>l.id===item.recordId);if(log&&!log.entries.some(e=>e.text.trim()))warnings.push(item.label+': no activity/message entries.');}
 }
 if(['201','203','204','207','org'].some(k=>kinds.has(k)))warnings.push(...orgChecks(p.workbook?.shared?.organization??[]).map(c=>'Organization: '+c.title+' — '+c.message));
 if(kinds.has('205A'))for(const c of p.workbook?.contacts??[])warnings.push(...contactReviews(c.name,contactMethods(p,c)).map(s=>'ICS-205A · '+(c.name||'Unnamed contact')+': '+s));
 return [...new Set(warnings)];
}
