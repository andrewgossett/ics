import {formLinks,formIdForKey,compareFormIds} from './form-navigation';
import type {Plan} from './model';
import {startPath} from './start-ui';
import {selectedFEMAKind} from './fema-ui';
import {femaFormsCatalog} from './fema-forms';
const e=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
type Step={key:string;label:string};
const step=(key:string,label:string):Step=>({key,label});
export function processSteps(comm:boolean):Step[]{const ids=comm?['205','205A','213','214','217','309']:['201','202','203','204','205','205A','206','207','208','211','213','214','215','215A','217','221'];return [step('details','Incident details'),...(comm?[step('wizard','Team needs')]:[]),...formLinks.filter(f=>ids.includes(f.id)).map(f=>step(f.key,f.label)),step('alerts','Review alerts'),step('packet','Review packet')];}
export function processNavigation(p:Plan,page:string,bottom=false){
 const kind=page==='fema'?selectedFEMAKind(p):undefined,key=kind?'form:'+kind:page;
 if(!['details','map','inventory','wizard','plan','alerts','contacts','comms','activity','packet','fema'].includes(page))return '';
 const comm=startPath==='communications'&&kind!=='201'&&kind!=='202',steps=processSteps(comm);
 if(!steps.some(s=>s.key===key)){const label=kind?`ICS ${kind} · ${femaFormsCatalog.find(f=>f.id===kind)?.title??'Form'}`:page==='map'?'Incident map':page==='fema'?'Form library':page;const id=formIdForKey(key),before=id?steps.findIndex(s=>{const other=formIdForKey(s.key);return other&&compareFormIds(other,id)>0;}):key==='map'?1:-1;steps.splice(before>=0?before:steps.findIndex(s=>s.key==='alerts'),0,step(key,label));}
 const index=steps.findIndex(s=>s.key===key),prev=steps[index-1],next=steps[index+1];
 const button=(s:Step,label=s.label)=>`<button data-process-step="${e(s.key)}" ${s.key===key?'aria-current="step"':''}>${e(label)}</button>`;
 if(bottom)return `<footer class="form-footer" aria-label="Save and continue"><div>${prev?button(prev,'← Back: '+prev.label):'<button data-page="home">← Starting page</button>'}</div><div><button data-action="draft-save">Save draft</button><small data-save-status role="status"></small></div><div>${next?button(next,'Skip this step →')+button(next,'Next: '+next.label+' →'):'<button data-page="periods">Saved operational periods →</button>'}</div></footer>`;
 return `<nav class="process-trail" aria-label="${comm?'Communications package':'Incident plan'} progress"><div><button data-page="home">Starting page</button><strong>${comm?'Communications package':'Incident plan'} · Step ${index+1} of ${steps.length}</strong></div><ol>${steps.map(s=>`<li>${button(s)}</li>`).join('')}</ol></nav>`;
}
