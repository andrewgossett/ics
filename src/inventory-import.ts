import {uid,type Channel,type Source,type State} from './model';
/** Importing a library never refreshes plan snapshots or issued PDFs. */
export function mergeInventory(state:State,channels:Channel[],source:Source,choices:string[]):State{
 if(channels.length!==choices.length)throw Error('Review every imported channel.');const next=structuredClone(state),history=[...source.history];const updated=new Set<string>();
 for(const [i,incoming] of channels.entries()){
  const choice=choices[i];if(choice==='skip'){history.push(`Skipped source row ${incoming.sourceRow}`);continue;}
  if(choice==='new'){next.inventory.push({...structuredClone(incoming),id:uid(),sourceId:source.id,verification:incoming.verification==='synthetic'?'synthetic':'unresolved',authorized:false,reviewer:'',verifiedAt:''});continue;}
  const index=next.inventory.findIndex(c=>c.id===choice);if(index<0)throw Error('Inventory match no longer exists.');if(updated.has(choice))throw Error('Two imported rows target the same inventory record. Choose a separate record or skip one.');updated.add(choice);const previous=next.inventory[index];
  history.push(JSON.stringify({type:'superseded-channel',channel:previous}));const distribution=previous.distribution==='no-export'||incoming.distribution==='no-export'?'no-export':previous.distribution==='restricted'||incoming.distribution==='restricted'?'restricted':'public';
  next.inventory[index]={...structuredClone(incoming),id:previous.id,revision:previous.revision+1,sourceId:source.id,distribution,verification:incoming.verification==='synthetic'||previous.verification==='synthetic'?'synthetic':'unresolved',authorized:false,reviewer:'',verifiedAt:''};
 }
 next.sources.push({...structuredClone(source),history});return next;
}
