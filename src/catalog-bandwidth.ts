import type {Channel,State} from './model';
/** N/W is a programming/channel-width class, not an exact occupied emission width. */
export function completeCatalogBandwidth(c:Channel):boolean {
 if(!c.catalogReference||!['nifog-v2.02','tn-commfog-v2.2'].includes(c.sourceId)||c.revision!==1)return false;
 const before=JSON.stringify([c.rxBandwidthHz,c.txBandwidthHz,c.rxWidth,c.txWidth,c.emission]);
 const page=Number(c.original.printedPage);
 // NIFOG p.59 explicitly recommends 14K0F3E for NPSPAC interoperability.
 if(/^8(?:CALL90|TAC9[1-4])D?$/.test(c.name)&&c.rxHz!==null&&c.rxHz>=851000000&&c.rxHz<=854000000&&!c.emission)c.emission='14K0F3E';
 // NIFOG p.27 defaults these interoperability tables to narrowband;
 // federal channels also explicitly require narrowband on pp.20–22.
 if(c.sourceId==='nifog-v2.02'&&page>=34&&page<=44){if(!c.rxWidth)c.rxWidth='N';if(!c.txWidth)c.txWidth='N';}
 const match=/^(\d{1,3})([HKM])(\d{1,3})[A-Z]\d[A-Z]$/.exec(c.emission);
 const emission=match?Number(`${match[1]}.${match[3]}`)*({H:1,K:1000,M:1000000}[match[2]]??1):null;
 for(const leg of ['rx','tx'] as const){const bw=`${leg}BandwidthHz` as const,width=`${leg}Width` as const;
 if(c[bw]===null)c[bw]=emission??(c[width]==='N'?12500:c[width]==='W'?25000:null);
 if(!c[width]&&c[bw]!==null)c[width]=c[bw]!<=12500?'N':'W';
 }
 return before!==JSON.stringify([c.rxBandwidthHz,c.txBandwidthHz,c.rxWidth,c.txWidth,c.emission]);
}
export function completeBundledBandwidths(state:State,bundled:Channel[]):boolean{
 let changed=false;const source=new Map(bundled.map(c=>[c.id,c]));
 const complete=(c:Channel)=>{const original=source.get(c.id);if(!original||c.sourceId!==original.sourceId||c.name!==original.name||c.rxHz!==original.rxHz||c.txHz!==original.txHz||c.configuration!==original.configuration||JSON.stringify(c.original)!==JSON.stringify(original.original))return;changed=completeCatalogBandwidth(c)||changed;};
 state.inventory.forEach(complete);
 state.plans.filter(p=>p.workflow!=='locked'&&p.workflow!=='carried').forEach(p=>p.rows.forEach(r=>{if(r.channel&&!['rxBandwidthHz','txBandwidthHz','rxWidth','txWidth','emission'].some(k=>k in r.overrides))complete(r.channel);}));
 return changed;
}
