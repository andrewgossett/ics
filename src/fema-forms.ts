import {autoPageValue} from './form-page-numbers';
import {iapAttachmentValue} from './iap-model';
import {resolvedFormValue} from './shared-conflicts';
import {sharedValue,writeSharedField} from './incident-shared';
import manifest from '../public/fema-forms/manifest.json';
import {uid,type Plan} from './model';
export const femaFormsCatalog=manifest;
export interface FEMAField {name:string;label:string;page:number;rect:number[];rotation?:number;kind:string;flags:number;options:string[];states:string[];maxLength:number}
export interface FEMATemplate {id:string;title:string;url:string;file:string;sha256:string;pages:{width:number;height:number;rotation:number;text:string}[];fields:FEMAField[]}
export interface FEMARecord {briefingSafetySnapshot?:string;safetySnapshot?:string;id:string;form:string;title:string;resourceIds?:string[];sharedAuto?:boolean;sharedChoices?:Record<string,{local:string;shared:string}>;values:Record<string,string>;images?:{page:number;data:string;name:string}[];notes:string;updatedAt:string}
export function newFEMARecord(form:string):FEMARecord {if(!manifest.some(f=>f.id===form&&f.fieldCount))throw Error('Choose an editable FEMA form.');return {id:uid(),form,title:'',values:{},notes:'',updatedAt:new Date().toISOString()};}
export function validateFEMAForms(value:unknown){if(value===undefined)return;if(!Array.isArray(value)||value.length>300)throw Error('Invalid FEMA form collection');const ids=new Set();for(const r of value as FEMARecord[]){if(!r||ids.has(r.id)||typeof r.id!=='string'||!manifest.some(f=>f.id===r.form&&f.fieldCount)||typeof r.title!=='string'||r.title.length>500||typeof r.notes!=='string'||r.notes.length>100000||typeof r.updatedAt!=='string'||!r.values||typeof r.values!=='object'||Array.isArray(r.values)||Object.keys(r.values).length>2000)throw Error('Invalid FEMA form');if(r.briefingSafetySnapshot!==undefined&&(typeof r.briefingSafetySnapshot!=='string'||r.briefingSafetySnapshot.length>100000))throw Error('Invalid briefing safety snapshot');if(r.safetySnapshot!==undefined&&(typeof r.safetySnapshot!=='string'||r.safetySnapshot.length>100000))throw Error('Invalid safety snapshot');if(r.sharedAuto!==undefined&&typeof r.sharedAuto!=='boolean')throw Error('Invalid shared data version');if(r.resourceIds&&(!Array.isArray(r.resourceIds)||r.resourceIds.length>500||r.resourceIds.some(x=>typeof x!=='string')))throw Error('Invalid resource selection');if(r.sharedChoices){if(typeof r.sharedChoices!=='object'||Array.isArray(r.sharedChoices)||Object.keys(r.sharedChoices).length>2000||Object.values(r.sharedChoices).some(x=>!x||typeof x.local!=='string'||typeof x.shared!=='string'||x.local.length>100000||x.shared.length>100000))throw Error('Invalid shared conflict choices');}ids.add(r.id);for(const [k,v] of Object.entries(r.values))if(k.length>2000||typeof v!=='string'||v.length>100000)throw Error('Invalid FEMA field');if(r.images&&(!Array.isArray(r.images)||r.images.length>20||r.images.some(i=>!Number.isInteger(i.page)||i.page<0||i.page>50||typeof i.name!=='string'||i.name.length>500||!/^data:image\/(png|jpeg);base64,/.test(i.data)||i.data.length>4e6)))throw Error('Invalid FEMA map image');}}
const date=(s:string)=>s.split('T')[0]||'',time=(s:string)=>s.split('T')[1]?.slice(0,5)||'';
export function defaultFEMAValue(p:Plan,t:FEMATemplate,f:FEMAField):string {
 if(f.kind!=='Tx')return '';const name=f.name,label=f.label.replace(/[_:*]/g,' ').trim(),both=name+' '+label;
 if(/signature|approved by|replied by|reviewed by/i.test(both))return '';
 if(/^(?:\d+\.?\s*)?incident(?:\s*\/\s*project)? name\b/i.test(label))return p.name;
 if(/^(?:\d+\.?\s*)?incident number\b/i.test(label))return p.workbook?.incidentNumber??'';
 if(/operational period.*from/i.test(both))return p.start.replace('T',' ');
 if(/operational period.*to:?$/i.test(label))return p.end.replace('T',' ');
 if(t.id!=='225'){if(name==='Date From')return date(p.start);if(name==='Date To')return date(p.end);if(name==='Time From')return time(p.start);if(name==='Time To')return time(p.end);}
 if(/date initiated/i.test(label))return date(p.workbook?.incidentInitiated||p.start);
 if(/time initiated/i.test(label))return time(p.workbook?.incidentInitiated||p.start);
 if(/time zone/i.test(label))return p.timezone;
 if(/prepared by.*name/i.test(both))return p.preparer;
 if(t.id==='213'&&/^3 From/.test(name))return [p.preparer,p.preparerPosition].filter(Boolean).join(' / ');
 if(t.id==='213'&&name==='5 Date')return date(p.prepared);
 if(t.id==='213'&&name==='6 Time')return time(p.prepared);
 if(t.id==='208HM'&&name==='2 Date Prepared')return date(p.prepared);
 if(t.id==='208HM'&&name==='3 Operational Period Time')return `${p.start.replace('T',' ')} – ${p.end.replace('T',' ')}`;
 if(/incident location|descriptive location.*response area/i.test(label))return p.lookupLocation?.address??'';
 // Only fill a generic position/date field when aligned with a Prepared by block.
 const prepared=t.fields.some(x=>x.page===f.page&&/prepared by.*name/i.test(x.name+' '+x.label)&&Math.abs(x.rect[1]-f.rect[1])<20);
 if(prepared&&/position.?title/i.test(name))return p.preparerPosition??'';
 if(prepared&&/^DateTime(?:_\d+)?$/.test(name))return p.prepared.replace('T',' ');
 return '';
}
export function linkedSafetyAnalysis(p:Plan){const lines=(p.workbook?.forms??[]).filter(r=>r.form==='215A').flatMap(r=>{const values=r.values;return Array.from({length:50},(_,i)=>{const n=i+1,area=values['5 Incident AreaRow'+n],hazard=values['6 HazardsRisksRow'+n],mitigation=values['7 MitigationsRow'+n];return area||hazard||mitigation?`${r.title||'215A'} · ${area||'Area unspecified'} — Hazard: ${hazard||'Needs review'}; Mitigation: ${mitigation||'Needs review'}`:'';}).filter(Boolean);});return lines.length?'Shared ICS-215A safety analysis\n'+lines.join('\n'):'';}
export function sharedSafetyBriefing(p:Plan){
 const messages=(p.workbook?.forms??[]).filter(r=>r.form==='208').flatMap(r=>{const text=r.values['3 Safety MessageExpanded Safety Message Safety Plan Site Safety Plan']?.trim();if(!text)return [];const expected=`Operational period: ${p.start.replace('T',' ')} to ${p.end.replace('T',' ')} (${p.timezone})`;return [`ICS-208${r.title?' · '+r.title:''}\n${text.includes('WEATHER SNAPSHOT')&&!text.includes(expected)?'REVIEW REQUIRED: weather snapshot is from a different operational period.\n':''}${text}`];});
 return [...new Set([...messages,linkedSafetyAnalysis(p)].filter(Boolean))].join('\n\n');
}
export function briefingSafety(p:Plan,r:FEMARecord){return p.workflow==='locked'||p.workflow==='carried'?r.briefingSafetySnapshot??'':sharedSafetyBriefing(p);}
export function femaValue(p:Plan,t:FEMATemplate,r:FEMARecord,f:FEMAField){const pageValue=autoPageValue(t,f);if(pageValue!==undefined)return pageValue;const attached=iapAttachmentValue(p,t.id,f.name);if(attached!==undefined)return attached;if(t.id==='201'&&f.name.startsWith('5 Situation'))return [r.values[f.name]??'',briefingSafety(p,r)].filter(Boolean).join('\n\n');if(t.id==='208'&&/^3 Safety Message/.test(f.name)){const text=r.values[f.name]??'',expected=`Operational period: ${p.start.replace('T',' ')} to ${p.end.replace('T',' ')} (${p.timezone})`,stale=text.includes('WEATHER SNAPSHOT')&&!text.includes(expected);return [stale?'REVIEW REQUIRED: saved weather is for a different operational period or time zone. Retrieve and review an updated forecast.':'',text,(p.workflow==='locked'||p.workflow==='carried')?r.safetySnapshot??'':linkedSafetyAnalysis(p)].filter(Boolean).join('\n\n');}if((p.workflow==='locked'||p.workflow==='carried')&&!r.sharedAuto)return Object.hasOwn(r.values,f.name)?r.values[f.name]:(sharedValue(p,t,r,f)??defaultFEMAValue(p,t,f));return resolvedFormValue(p,t,r,f)??defaultFEMAValue(p,t,f);}

export function carryFEMAForms(records:FEMARecord[]|undefined){return records?.map(r=>({...structuredClone(r),id:uid(),updatedAt:new Date().toISOString(),values:Object.fromEntries(Object.entries(r.values).filter(([k])=>!/(signature|approved|reviewed|replied|date|time|operational period)/i.test(k)))}));}
const templates=new Map<string,FEMATemplate>();
export async function loadFEMATemplate(id:string){if(templates.has(id))return templates.get(id)!;if(!manifest.some(f=>f.id===id))throw Error('Unknown FEMA form');const response=await fetch('/fema-forms/'+id.toLowerCase()+'.json');if(!response.ok)throw Error('FEMA template unavailable offline. Reopen online to cache the library.');const t=await response.json() as FEMATemplate;templates.set(id,t);return t;}

export function setFEMAValue(p:Plan,t:FEMATemplate,r:FEMARecord,f:FEMAField,value:string){const choice=r.sharedChoices?.[f.name];if(choice&&choice.shared===sharedValue(p,t,r,f)){r.values[f.name]=value;choice.local=value;return;}delete r.sharedChoices?.[f.name];if(!writeSharedField(p,t,r,f,value))r.values[f.name]=value;}
