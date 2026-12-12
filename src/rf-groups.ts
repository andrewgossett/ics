import type {Alert,Plan} from './model';
export interface FindingGroup {key:string;kind:string;title:string;findings:Alert[];priority:string;reason:string;rank:number[]}
export function groupFindings(alerts:Alert[],plan:Plan):FindingGroup[]{
 const groups=new Map<string,FindingGroup>();
 for(const a of alerts){const names=a.channelNames??[...new Set([...a.contributors,a.receiver].filter(Boolean).map(n=>n.split(' / ')[0]))];const ids=a.channelIds??names;const key=JSON.stringify([a.kind,[...ids].sort(),!!a.advisory,!!a.resolved]);let g=groups.get(key);if(!g){g={key,kind:a.kind,title:names.length?names.join(' + '):a.message,findings:[],priority:'',reason:'',rank:[]};groups.set(key,g);}g.findings.push(a);}
 for(const g of groups.values()){
 const orders=g.findings.map(a=>a.order??Infinity),order=Math.min(...orders),exact=g.findings.some(a=>a.separationHz===0),colocated=plan.planning?.rfEnvironment==='colocated';
 const advisory=g.findings.every(a=>a.advisory),blocked=g.findings.some(a=>a.severity==='blocking');
 g.rank=[g.findings.every(a=>!!a.resolved)?1:0,advisory?2:blocked?0:1,order,exact?0:1];
 g.priority=advisory?(colocated?'Co-location review':'Unconfirmed coupling'):blocked?'Blocking':'Review';
 g.reason=advisory?`${colocated?'Plan reports co-location; actual signal coupling still needs verification.':'No site-specific coupling evidence; likelihood is undetermined.'} Lowest product order ${order}; ${exact?'at least one product lands on a receiver center':'spectral envelopes overlap within the configured margin'}. Lower-order products are investigated first under otherwise comparable conditions; this is a triage order, not a probability or predicted signal level. Equal criteria tie.`:'Related paths are consolidated; each original finding retains its review and issue requirements.';
 }
 return [...groups.values()].sort((a,b)=>{for(let i=0;i<a.rank.length;i++){if(a.rank[i]!==b.rank[i])return a.rank[i]-b.rank[i];}return a.title.localeCompare(b.title);});
}
