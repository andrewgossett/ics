import {validateState,type Channel,type Source,type State} from './model';
import type {ChannelLibrary} from './planning-model';
export interface SourceSupplement {version:1;id:string;sources:Source[];documents:Record<string,string>;channels:Channel[];updates:{channelId:string;before:Channel;after:Channel;reason:string;controllingFields?:(keyof Channel)[]}[];libraries:ChannelLibrary[]}
export const supplementDocuments:Record<string,string>={'tacn-district':'tacn-district.pdf','tacn-mutual-aid':'tacn-mutual-aid.pdf','tacn-air-ground':'tacn-air-ground.pdf','tacn-district-map':'tacn-district-map.pdf','tn-commfog-corrections':'tn-commfog-corrections.docx'};
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
export function seedSupplement(state:State,bundle:SourceSupplement):boolean {
 if(bundle.version!==1||!bundle.id.startsWith('tn-supplements-'))throw Error('Unsupported source supplement');
 let changed=false;
 for(const source of bundle.sources){const existing=state.sources.find(s=>s.id===source.id);if(!existing){state.sources.push(structuredClone(source));changed=true;}else if(existing.checksum!==source.checksum){Object.assign(existing,structuredClone(source),{history:[...existing.history,...source.history]});changed=true;}else {for(const note of source.history)if(!existing.history.includes(note)){existing.history.push(note);changed=true;}}}
 // Source reconciliation never rewrites plan snapshots, overrides, locked periods or issued history.
 for(const update of bundle.updates){const c=state.inventory.find(c=>c.id===update.channelId);if(!c||c.original.supplementVersion===bundle.id)continue;
  const fields=update.controllingFields??(Object.keys(update.after) as (keyof Channel)[]).filter(k=>k!=='original'&&k!=='revision'&&!same(update.before[k],update.after[k]));
  // The operator explicitly designated these supplied documents as controlling.
  // Retain displaced inventory values for provenance; plan snapshots remain pinned.
  const displaced:Record<string,unknown>={};
  for(const k of fields){
   let value=update.after[k];
   if(['rxTone','txTone'].includes(k)&&c.interopAnalog){
    const leg=k as 'rxTone'|'txTone',analog=String(value).split('/')[0].trim();
    if(!same(c.interopAnalog[leg],analog))displaced['interopAnalog.'+leg]=c.interopAnalog[leg];
    c.interopAnalog[leg]=analog;
    value=c.mode==='D'?c[leg]:c.mode==='M'?[analog,c[leg].split('/')[1]?.trim()].filter(Boolean).join(' / '):analog;
   }
   if(!same(c[k],value)){displaced[k]=structuredClone(c[k]);Object.assign(c,{[k]:structuredClone(value)});}
  }
  c.original={...c.original,...structuredClone(update.after.original),supplementVersion:bundle.id,sourcePrecedence:'Operator designated supplied documents as controlling on 2026-12-11',supersededInventoryValues:displaced};c.revision++;changed=true;
 }
 for(const channel of bundle.channels)if(!state.inventory.some(c=>c.id===channel.id)){const c=structuredClone(channel);c.original.supplementVersion=bundle.id;state.inventory.push(c);changed=true;}
 const libraries=state.channelLibraries??=[];
 for(const template of bundle.libraries){let lib=libraries.find(l=>l.id===template.id);if(!lib){lib=structuredClone(template);lib.members=lib.members.filter(m=>state.inventory.some(c=>c.id===m.channelId)).map(m=>({...m,revision:state.inventory.find(c=>c.id===m.channelId)!.revision}));libraries.push(lib);changed=true;}}
 validateState(state);return changed;
}
