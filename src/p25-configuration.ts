import type {Channel,Row,State} from './model';
export interface AnalogProgramming {rxTone:string;txTone:string;emission:string;source:string}
const analogPages=new Set([28,29,30,31,34,35,38,39,41,42,43,44,53,59,63]);
const tone=(s:string)=>s.split('/')[0].trim();
const nac=(s:string)=>{const part=s.split('/')[1]?.trim();return part?part.startsWith('$')?part:'$'+part:'';};
export function referenceAnalog(c:Channel):AnalogProgramming|undefined {
 if(!c.catalogReference||c.configuration==='trunked')return;
 const page=Number(c.original.printedPage),nifog=c.sourceId==='nifog-v2.02',tn=c.sourceId==='tn-commfog-v2.2';
 const isAnalog=nifog?(analogPages.has(page)||[36,40].includes(page)&&['LE A','LE 1','LE B','LE 10','LE 16'].includes(c.name)):tn&&(page>=7&&page<=28||page===53||page===55)&&c.mode!=='D';
 if(!isAnalog)return;
 const recommended=nifog&&[34,41,42,43,44,53].includes(page);const sourceTone=(value:string)=>recommended&&(!value||/See Notes|[“”]/i.test(value))?'156.7':tone(value);
 return {rxTone:sourceTone(c.rxTone),txTone:sourceTone(c.txTone),emission:c.emission.includes('F3E')?c.emission:'',source:`${nifog?'NIFOG v2.02':'TN COMM FOG v2.2'} p.${page}`};
}
export const hasAnalogDefault=(c:Channel)=>!!c.interopAnalog;
export function applyInteropDefaults(s:State,references:Channel[]){let changed=false;const originals=new Map(references.map(c=>[c.id,c]));
 const fix=(c:Channel)=>{const ref=originals.get(c.id);if(!ref||c.sourceId!==ref.sourceId||c.rxHz!==ref.rxHz||c.txHz!==ref.txHz)return;const profile=referenceAnalog(ref);if(!profile)return;const before=JSON.stringify(c),alreadyDefaulted=!!c.interopAnalog;c.interopAnalog??=profile;const itinerant=ref.sourceId==='nifog-v2.02'&&ref.original.printedPage===53;c.p25RxNac??=nac(ref.rxTone)||(itinerant?'$F7E':'');c.p25TxNac??=nac(ref.txTone)||(itinerant?'$293':'');
  if(!alreadyDefaulted&&!c.p25Configured){if(c.mode==='D'){if(c.rxTone&&!c.rxTone.includes('/'))c.p25RxNac=c.rxTone;if(c.txTone&&!c.txTone.includes('/'))c.p25TxNac=c.txTone;}c.mode='A';if(c.rxTone.includes('/')||!c.rxTone||c.rxTone===c.p25RxNac)c.rxTone=c.interopAnalog.rxTone;if(c.txTone.includes('/')||!c.txTone||c.txTone===c.p25TxNac)c.txTone=c.interopAnalog.txTone;if(!c.emission||!c.emission.endsWith('F3E'))c.emission=profile.emission;}
  changed||=JSON.stringify(c)!==before;
 };
 s.inventory.forEach(fix);s.plans.filter(p=>p.workflow!=='locked'&&p.workflow!=='carried').forEach(p=>p.rows.forEach(r=>{if(r.channel)fix(r.channel);}));return changed;
}
function current(r:Row):Channel {if(!r.channel)throw Error('Select a channel first.');return {...r.channel,...r.overrides};}
export function setInteropMode(r:Row,mode:string){const c=current(r),a=c.interopAnalog;if(!a)throw Error('No analog reference profile.');if(!['','A','D','M'].includes(mode))throw Error('Choose analog, digital or mixed mode.');
 const saved={...r.overrides};if(c.mode==='D'){saved.p25RxNac=c.rxTone;saved.p25TxNac=c.txTone;}else if(c.mode==='M'){saved.p25RxNac=nac(c.rxTone)||c.p25RxNac;saved.p25TxNac=nac(c.txTone)||c.p25TxNac;saved.interopAnalog={...a,rxTone:tone(c.rxTone),txTone:tone(c.txTone)};}else if(c.mode==='A'){saved.interopAnalog={...a,rxTone:c.rxTone,txTone:c.txTone,emission:c.emission};}
 const profile=saved.interopAnalog??a,rx=saved.p25RxNac??c.p25RxNac??'',tx=saved.p25TxNac??c.p25TxNac??'';
 r.overrides={...saved,mode:mode||'A',rxTone:mode==='D'?rx:mode==='M'?[profile.rxTone,rx].filter(Boolean).join(' / '):profile.rxTone,txTone:mode==='D'?tx:mode==='M'?[profile.txTone,tx].filter(Boolean).join(' / '):profile.txTone,emission:mode==='A'||!mode?profile.emission:'',modulation:mode==='D'?'P25':mode==='M'?'FM / P25':'FM'};
}
export function setInteropNac(r:Row,leg:'rx'|'tx',value:string){const c=current(r),key=leg==='rx'?'p25RxNac':'p25TxNac',toneKey=leg==='rx'?'rxTone':'txTone';r.overrides={...r.overrides,[key]:value};if(c.mode==='D')r.overrides[toneKey]=value;else if(c.mode==='M'){const analog=tone(c[toneKey])||c.interopAnalog?.[toneKey]||'';r.overrides[toneKey]=[analog,value].filter(Boolean).join(' / ');}}
