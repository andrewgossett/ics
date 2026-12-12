import {effective,type Plan,type Channel} from './model';
export interface InterferenceMatch {priority:number;description:string}
/** Candidate screening only: no inference of actual activity or received power. */
export function investigateFrequency(hz:number,target:Channel,plan:Plan):InterferenceMatch[]{
 if(target.rxHz===null)return [];
 const matches:InterferenceMatch[]=[];
 const bw=plan.policy.defaultBandwidthHz,rx=target.rxBandwidthHz??bw;
 const window=(order:number)=>(rx+order*bw)/2+plan.policy.guardHz+plan.policy.uncertaintyHz;
 const near=(product:number,order:number)=>Math.abs(product-target.rxHz!)<=window(order);
 if(near(hz,1))matches.push({priority:hz===target.rxHz?0:1,description:hz===target.rxHz?`Co-channel frequency match: site and receiver ${(hz/1e6).toFixed(6)} MHz`:`Adjacent-channel spectral overlap: site ${(hz/1e6).toFixed(6)} MHz; receiver ${(target.rxHz/1e6).toFixed(6)} MHz; separation ${Math.abs(hz-target.rxHz)} Hz`});
 for(let n=2;n<=Math.min(5,plan.policy.maxHarmonic);n++)if(near(n*hz,n))matches.push({priority:2+n,description:`Possible ${n}× harmonic: ${n} × ${(hz/1e6).toFixed(6)} = ${(n*hz/1e6).toFixed(6)} MHz; receiver separation ${Math.abs(n*hz-target.rxHz!)} Hz`});
 const emitters=new Map<number,string>();for(const row of plan.rows){const c=effective(row);if(!c||['protected','receive-only'].includes(c.classification))continue;for(const f of [c.txHz,c.configuration==='repeater'?c.outputHz:null,...c.carriers])if(f!==null&&f!==hz)emitters.set(f,c.name);}
 for(const [other,name] of emitters)for(const [product,formula] of [[Math.abs(2*hz-other),'|2 × site − plan|'],[Math.abs(2*other-hz),'|2 × plan − site|']] as const)if(near(product,3))matches.push({priority:6,description:`Possible third-order product with ${name}: ${formula} = ${(product/1e6).toFixed(6)} MHz (site ${(hz/1e6).toFixed(6)}, plan ${(other/1e6).toFixed(6)} MHz); receiver ${(target.rxHz!/1e6).toFixed(6)} MHz, separation ${Math.abs(product-target.rxHz!)} Hz`});
 return matches.sort((a,b)=>a.priority-b.priority);
}
