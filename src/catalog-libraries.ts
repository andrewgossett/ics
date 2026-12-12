import type {Channel,State} from './model';
export const catalogLibrarySources=[['nifog-v2.02','NIFOG'],['tn-commfog-v2.2','TN COMM FOG']] as const;
export const catalogGroups=[['interop','Interoperability / mutual aid'],['law','Law enforcement'],['fire','Fire'],['ems','EMS / medical'],['sar','Search and rescue'],['trunked','Trunked systems / talkgroups'],['aviation','Aviation / air-ground'],['marine','Marine'],['amateur','Amateur / AUXCOMM'],['personal','FRS / GMRS / MURS / CB'],['business','Business / railroad'],['hf','HF'],['monitor','Weather / monitoring'],['other','Other reference channels']] as const;
export function catalogGroup(c:Channel):string {
 const name=c.name.toUpperCase(),service=c.service.toUpperCase(),page=Number(c.original.printedPage);
 if(/AMATEUR/.test(service))return 'amateur';
 if(/^(FRS|GMRS|MURS|CB)$/.test(service))return 'personal';
 if(/WEATHER|TIME \/ FREQUENCY/.test(service))return 'monitor';
 if(/BUSINESS|RAILROAD/.test(service))return 'business';
 if(/MARIN|MARITIME/.test(service)||/MARINE/.test(name))return 'marine';
 if(/AVIATION/.test(service)||/^7AG/.test(name))return 'aviation';
 if(/LAW|^LE\s/.test(name))return 'law';
 if(/FIRE/.test(name))return 'fire';
 if(/MED|EMS/.test(name))return 'ems';
 if(/SAR/.test(name)||service==='SAR')return 'sar';
 if(c.configuration==='trunked'||c.talkgroup)return 'trunked';
 if(service==='HF'||/^TN HF/.test(name))return 'hf';
 if((c.sourceId==='nifog-v2.02'&&page>=28&&page<=59)||c.sourceId==='tn-commfog-v2.2')return 'interop';
 return 'other';
}
export function seedCatalogLibraries(state:State):boolean{
 let changed=false;const libraries=state.channelLibraries??=[];
 for(const [sourceId,title] of catalogLibrarySources)for(const [group,label] of catalogGroups){
  const channels=state.inventory.filter(c=>c.sourceId===sourceId&&c.catalogReference&&catalogGroup(c)===group);
  const id=`catalog-library:${sourceId}:${group}`;
  if(!channels.length||libraries.some(l=>l.id===id))continue;
  libraries.push({id,name:`${title} · ${label}`,kind:'interop',entity:title,contact:'',radioCount:0,coverageNotes:'',notes:'Automatically grouped from the bundled reference catalog. Confirm actual radio programming and access before wizard selection.',members:channels.map(c=>({channelId:c.id,revision:c.revision,programmed:false,access:false,zone:'',position:'',purpose:'any'}))});changed=true;
 }
 return changed;
}
export function librarySource(id:string){return catalogLibrarySources.find(([source])=>id.startsWith(`catalog-library:${source}:`));}
