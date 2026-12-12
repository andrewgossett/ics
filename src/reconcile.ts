import {assertGatewayRowChange} from './gateways';
import {effective,uid,type Channel,type Row,type State,type Source} from './model';
export interface Candidate {channel:Channel;reason:string;exact:boolean}
const programming: (keyof Channel)[]=['rxHz','txHz','rxTone','txTone','mode','configuration','system','talkgroup','rxWidth','txWidth','rxBandwidthHz','txBandwidthHz','inputHz','outputHz','modulation','colorCode','slot','carriers'];
export function matches(channel:Channel,inventory:Channel[]):Candidate[]{return inventory.flatMap(c=>{const frequency=channel.rxHz!==null&&channel.txHz!==null&&channel.rxHz===c.rxHz&&channel.txHz===c.txHz;const talkgroup=!!channel.system&&!!channel.talkgroup&&channel.system===c.system&&channel.talkgroup===c.talkgroup;const name=!!channel.name.trim()&&[c.name,...c.aliases].some(n=>n.replace(/[^a-z0-9]/gi,'').toLowerCase()===channel.name.replace(/[^a-z0-9]/gi,'').toLowerCase());if(!frequency&&!talkgroup&&!name)return [];return [{channel:c,reason:talkgroup?'Same system / talkgroup':frequency?'Same RX / TX':'Name or alias only',exact:(frequency||talkgroup)&&programming.every(k=>JSON.stringify(channel[k])===JSON.stringify(c[k]))}];}).sort((a,b)=>Number(b.exact)-Number(a.exact));}
const restriction=(a:Channel['distribution'],b:Channel['distribution']):Channel['distribution']=>a==='no-export'||b==='no-export'?'no-export':a==='restricted'||b==='restricted'?'restricted':'public';
/** Choices are explicit: use an existing pinned record or supplement without overwriting it. */
export function reconcile205(state:State,planId:string,rows:Row[],choices:string[],source:Source,replaceRowId?:string):State{
 const next=structuredClone(state),plan=next.plans.find(p=>p.id===planId);if(!plan)throw Error('Incident no longer exists.');
 if(replaceRowId)assertGatewayRowChange(plan,replaceRowId);
 if(choices.length!==rows.length)throw Error('Review every channel before adding it.');
 const additions:Channel[]=[];const resolved=rows.map((row,i)=>{const entered=effective(row);if(!entered)return {...structuredClone(row),id:replaceRowId??uid()};
  if(choices[i]==='new'){const c={...structuredClone(entered),id:uid(),revision:1,sourceId:source.id,sourceRevision:1,verification:entered.verification==='synthetic'?'synthetic' as const:'unresolved' as const,authorized:false,reviewer:'',verifiedAt:''};additions.push(c);return {...structuredClone(row),id:replaceRowId??uid(),channel:structuredClone(c),overrides:{}};}
  const c=next.inventory.find(c=>c.id===choices[i]);if(!c||!matches(entered,[c]).length)throw Error('Selected inventory match is no longer available.');
  // Preserve the more restrictive distribution rule when using source-derived assignment data.
  return {...structuredClone(row),id:replaceRowId??uid(),channel:structuredClone(c),overrides:{remarks:entered.remarks,...(restriction(c.distribution,entered.distribution)!==c.distribution?{distribution:restriction(c.distribution,entered.distribution)}:{})}};
 });
 if(replaceRowId){const index=plan.rows.findIndex(r=>r.id===replaceRowId);if(index<0||resolved.length!==1)throw Error('Plan row changed; reopen the editor.');plan.rows[index]=resolved[0];}else plan.rows.push(...resolved);
 next.inventory.push(...additions);next.sources.push({...structuredClone(source),history:[...source.history,...rows.map(r=>JSON.stringify({type:'ics205-entered-row',row:r})),`${new Date().toISOString()}: ${resolved.length} ICS-205 rows; ${additions.length} new ICS-217 records. Choices: ${JSON.stringify(choices)}`]});plan.revision++;return next;
}
