import {effective,type Plan,type Channel} from './model';
export function combinationMetrics(p:Plan,external:Channel[]=[]){
 const tx=new Map<number,number>(),rx=new Map<number,number>();const fallback=p.policy.defaultBandwidthHz;
 const put=(m:Map<number,number>,f:number|null,b:number|null)=>{if(f!==null)m.set(f,Math.max(m.get(f)??0,b??fallback));};
 const assigned=p.rows.flatMap(row=>{const c=effective(row);return c?[c]:[];});const ids=new Set(assigned.map(c=>c.id));const scope=[...assigned,...[...external,...(p.externalChannels??[])].filter(c=>!ids.has(c.id)&&(!c.catalogReference||c.active)&&(c.active||c.classification==='protected'||c.classification==='receive-only'))];
 for(const c of scope){put(rx,c.rxHz,c.rxBandwidthHz);if(c.classification!=='protected'&&c.classification!=='receive-only')put(tx,c.txHz,c.txBandwidthHz);if(c.configuration==='repeater'){put(tx,c.outputHz,c.txBandwidthHz);put(rx,c.inputHz,c.rxBandwidthHz);}for(const f of c.carriers){put(tx,f,c.txBandwidthHz);put(rx,f,c.rxBandwidthHz);}}
 const emit=[...tx],receivers=[...rx];let spacing=Infinity,im3=Infinity,im5=Infinity;
 const margin=(f:number,bw:number)=>Math.min(...receivers.map(([r,b])=>Math.abs(f-r)-(bw+b)/2-p.policy.guardHz-p.policy.uncertaintyHz));
 for(let i=0;i<emit.length;i++)for(let j=i+1;j<emit.length;j++){const [a,ab]=emit[i],[b,bb]=emit[j];spacing=Math.min(spacing,Math.abs(a-b));im3=Math.min(im3,margin(Math.abs(2*a-b),2*ab+bb),margin(Math.abs(2*b-a),2*bb+ab));im5=Math.min(im5,margin(Math.abs(3*a-2*b),3*ab+2*bb),margin(Math.abs(3*b-2*a),3*bb+2*ab));for(let k=j+1;k<emit.length;k++){const [c,cb]=emit[k];im3=Math.min(im3,...[a+b-c,a+c-b,b+c-a].map(f=>margin(Math.abs(f),ab+bb+cb)));}}
 return {spacing,im3,im5};
}
export const marginLabel=(v:number)=>Number.isFinite(v)?`${(v/1000).toFixed(1)} kHz`:'not applicable';
