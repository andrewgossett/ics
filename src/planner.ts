import {reviewGaps,reviewedChannel,currentReview} from './candidate-review';
import {combinationMetrics,marginLabel} from './rf-ranking';
import {assignable,effective,uid,type State,type Plan,type Channel,type Row} from './model';
import type {ChannelLibrary,CommunicationNeed,PlanningDraft} from './planning-model';
import {screen} from './rf';
export const needLabels={agency:'Department operations',command:'Shared command', 'strike-team':'Strike team','task-force':'Task force',staging:'Staging',logistics:'Logistics'};
export function programmingKey(c:Channel){return JSON.stringify([c.configuration,c.rxHz,c.txHz,c.inputHz,c.outputHz,c.rxWidth,c.txWidth,c.rxBandwidthHz,c.txBandwidthHz,c.rxTone.trim(),c.txTone.trim(),c.mode.trim(),c.emission,c.modulation,c.colorCode,c.slot,c.system.trim(),c.talkgroup.trim()]);}
export function activeLibraries(s:State,p:Plan){return (s.channelLibraries??[]).filter(l=>p.activeLibraryIds?.includes(l.id));}
export interface Candidate {channel:Channel;score:number;ready:boolean;reasons:string[];gaps:string[];zone:string;position:string}
export function candidates(s:State,p:Plan,n:CommunicationNeed):Candidate[]{
 if(p.planning?.candidateLibraryId&&!n.cacheId&&(n.interopBands?.length||n.participants.length!==1||n.participants[0]!==p.planning.candidateLibraryId)){const result=candidates(s,p,{...n,interopBands:undefined,participants:[p.planning.candidateLibraryId]});return result.filter(c=>!n.interopBands?.length||n.interopBands.some(b=>b==='VHF'?c.channel.rxHz!>=136e6&&c.channel.rxHz!<174e6:b==='UHF'?c.channel.rxHz!>=380e6&&c.channel.rxHz!<520e6:b==='700 MHz'?c.channel.rxHz!>=700e6&&c.channel.rxHz!<800e6:c.channel.rxHz!>=800e6&&c.channel.rxHz!<900e6));}
 if(n.interopBands?.length&&!n.cacheId){
  const band=(hz:number|null)=>hz===null?'':hz>=136e6&&hz<174e6?'VHF':hz>=380e6&&hz<520e6?'UHF':hz>=700e6&&hz<800e6?'700 MHz':hz>=800e6&&hz<900e6?'800 MHz':'';
  const channels=s.inventory.filter(c=>c.catalogReference&&c.sourceId==='nifog-v2.02'&&c.configuration!=='trunked'&&Number(c.original.printedPage)>=28&&Number(c.original.printedPage)<=59&&n.interopBands!.includes(band(c.rxHz))&&n.interopBands!.includes(band(c.txHz)));
  const library:ChannelLibrary={id:'assumed-interop',name:'Standard interoperability programming',kind:'interop',entity:'',contact:'',radioCount:0,coverageNotes:'',notes:'',members:channels.map(c=>({channelId:c.id,revision:c.revision,programmed:true,access:true,zone:'',position:''}))};
  // This is the operator's planning assumption, not confirmation of an individual radio.
  const inventory=s.inventory.map(c=>channels.includes(c)&&!c.mode&&/F3E$/.test(c.emission)?{...c,mode:'A'}:c);
  const result=candidates({...s,inventory,channelLibraries:[...(s.channelLibraries??[]),library]},{...p,activeLibraryIds:[...(p.activeLibraryIds??[]),library.id]},{...n,interopBands:undefined,participants:[library.id]});
  return result.map(c=>({...c,reasons:[`Standard interop programming assumed on shared ${n.interopBands!.join(' / ')} bands; verify with a radio check`,...c.reasons.filter(r=>!r.startsWith('Matching programming'))]}));
 }
 const active=activeLibraries(s,p),participants=n.participants.map(id=>active.find(l=>l.id===id));
 if(!n.cacheId&&(!participants.length||participants.some(x=>!x)))return [];
 const cache=n.cacheId?active.find(l=>l.id===n.cacheId&&l.kind==='cache'):undefined;
 if(n.cacheId&&!cache)return [];
 const providers=(cache?[cache]:participants) as ChannelLibrary[];
 const pool=[...new Set(providers.flatMap(l=>l.members.map(m=>m.channelId)))];
 const result:Candidate[]=[];
 for(const id of pool){const raw=s.inventory.find(c=>c.id===id);if(!raw)continue;const c=reviewedChannel(p,raw);
  const key=programmingKey(c),gaps:string[]=reviewGaps(p,raw),reasons:string[]=[];let matched=0;let zone='',position='',purposeScore=0;
  for(const l of providers){const matches=l.members.filter(m=>{const ch=s.inventory.find(x=>x.id===m.channelId);return ch&&programmingKey(ch)===key;});
   const m=matches.find(m=>{const ch=s.inventory.find(x=>x.id===m.channelId)!;return m.programmed&&m.access&&m.revision===ch.revision;})??matches[0];
   if(!m){gaps.push(`${l.name}: channel not recorded in this library`);continue;}
   matched++;if(n.kind==='agency'&&m.purpose==='routine')purposeScore+=80;if(n.kind==='command'&&m.purpose==='command')purposeScore+=80;if(['strike-team','task-force'].includes(n.kind)&&m.purpose==='working')purposeScore+=50;const ch=s.inventory.find(x=>x.id===m.channelId)!;
   if(m.revision!==ch.revision)gaps.push(`${l.name}: inventory revision changed; reconfirm programming and access`);
   if(!assignable(reviewedChannel(p,ch)))gaps.push(`${l.name}: matching inventory record is not assignable`);
   if(!m.programmed&&!currentReview(p,ch)?.programming)gaps.push(`${l.name}: existing programming not confirmed`);
   if(!m.access&&!currentReview(p,ch)?.access)gaps.push(`${l.name}: permission/system access not confirmed`);
   if(providers.length===1){zone=m.zone;position=m.position;}
  }
  if(cache){reasons.push(`Use ${cache.name} radios for this whole net`);if(cache.radioCount<n.radios)gaps.push(`Cache has ${cache.radioCount} radios; ${n.radios} requested`);}
  if(matched===providers.length)reasons.push(`Matching programming in all ${providers.length} selected radio libraries`);
  if(!c.mode)gaps.push('Mode is not documented');
  if(/[DM]/i.test(c.mode)&&c.configuration!=='trunked'&&!c.emission&&!c.modulation)gaps.push('Digital air interface is not documented; confirm protocol compatibility');
  if(c.configuration==='trunked'&&(p.planning?.infrastructure==='failed'||p.planning?.infrastructure==='degraded'))gaps.push('Trunked infrastructure is impaired; confirm this system/site is available');
  if(c.configuration==='repeater'&&p.planning?.infrastructure==='failed')gaps.push('Repeater availability must be confirmed after infrastructure failure');
  if(/calling|\bcall\b/i.test(c.roles)||/CALL\d/i.test(c.name)){gaps.push('Calling channel: coordinate a working channel before sustained team traffic');}
  reasons.push(c.configuration==='simplex'?'Direct path: test team-to-team reach':c.configuration==='repeater'?'Repeater path: confirm service area, availability, and access':'Trunked path: confirm system affiliation, talkgroup access, capacity, and coverage');
  if(n.reach==='wide'&&c.configuration==='simplex')reasons.push('Wide-area need: direct range may be insufficient; consider an existing repeater, system, or staffed relay');
  if(n.reach==='indoor')reasons.push('Indoor need: test interiors, stairwells, and below-grade areas with the actual radios');
  const ready=gaps.length===0;let score=matched*20+(ready?200:0)+(n.kind==='agency'&&providers.some(l=>l.kind==='agency')?30:0)+(n.reach==='wide'&&c.configuration!=='simplex'?10:0);
  score+=purposeScore;if(n.kind==='agency'&&!c.catalogReference){score+=40;reasons.push('Existing local inventory channel preferred for department operations');}
  if(n.kind==='command'&&/command/i.test(c.roles+' '+c.name))score+=30;
  if(n.kind!=='command'&&/tac/i.test(c.roles+' '+c.name))score+=10;
  result.push({channel:c,score,ready,reasons,gaps,zone,position});
 }
 // Identical source variants are one radio path, not additional independent channels.
 const unique=new Map<string,Candidate>();for(const c of result.sort((a,b)=>b.score-a.score||a.channel.name.localeCompare(b.channel.name))){const key=programmingKey(c.channel);if(!unique.has(key))unique.set(key,c);}
 return [...unique.values()];
}
export function appendNeed(p:Plan,n:CommunicationNeed,c:Candidate):Plan{
 const next=structuredClone(p),fn=n.kind==='command'?'Command':n.kind==='staging'?'Staging':n.kind==='logistics'?'Logistics':'Tactical';
 const existing=fn==='Command'?next.rows.find(r=>r.function.toLowerCase()==='command'&&effective(r)&&programmingKey(effective(r)!)===programmingKey(c.channel)):undefined;
 if(existing){existing.assignment=[...new Set([existing.assignment,n.name].filter(Boolean))].join('; ');return next;}
 const channel=structuredClone(c.channel);channel.start='';channel.end='';
 const row:Row={id:'wizard-'+n.id,channel,number:c.position||String(next.rows.length+1),zone:c.zone,function:fn,assignment:n.name,overrides:n.notes?{remarks:[channel.remarks,n.notes].filter(Boolean).join('\n')}:{}};
 next.rows.push(row);return next;
}
export function screeningSizeOK(p:Plan,s:State){const included=new Set(p.rows.flatMap(r=>r.channel?[r.channel.id]:[]));const channels=[...(p.externalChannels??[]),...p.rows.flatMap(r=>effective(r)?[effective(r)!]:[]),...s.inventory.filter(c=>!included.has(c.id)&&(!c.catalogReference||c.active)&&(c.active||c.classification==='protected'||c.classification==='receive-only'))];return channels.reduce((n,c)=>n+(c.txHz?1:0)+(c.outputHz&&c.configuration==='repeater'?1:0)+c.carriers.length,0)<=32;}
export function checkPlan(p:Plan,s:State){if(!screeningSizeOK(p,s))throw Error('This plan has too many physical transmitters for interactive suggestions. Use the 205 and full Alerts review to plan this combination manually.');const a=screen(p,s.inventory).filter(x=>!x.resolved);return {alerts:a,blocking:a.filter(x=>x.severity==='blocking').length,review:a.filter(x=>x.severity==='review'&&!x.advisory).length};}
export function propose(s:State,p:Plan):{choices:Record<string,string>;unfilled:string[];note:string}{
 const draft=p.planning;if(!draft)throw Error('Start the planning wizard first.');
 if(draft.needs.length>12)throw Error('Use at most 12 communications needs per planning round.');
 checkPlan(p,s);
 let beam=[{plan:structuredClone(p),choices:{} as Record<string,string>,cost:0,preference:0,rank:[] as number[],cacheUse:{} as Record<string,number>}];const unfilled:string[]=[];
 // Most constrained nets first. Bounded beam search, not an exhaustive optimizer.
 const work=draft.needs.map(n=>({n,options:candidates(s,p,n).filter(c=>c.ready).slice(0,8)})).sort((a,b)=>a.options.length-b.options.length);
 for(const {n,options} of work){if(!options.length){unfilled.push(n.name);continue;}const expanded:typeof beam=[];
  for(const b of beam)for(const c of options){const used={...b.cacheUse};if(n.cacheId){used[n.cacheId]=(used[n.cacheId]??0)+n.radios;const cache=s.channelLibraries?.find(l=>l.id===n.cacheId);if(!cache||used[n.cacheId]>cache.radioCount)continue;}
   const next=appendNeed(b.plan,n,c);if(!screeningSizeOK(next,s))continue;const findings=checkPlan(next,s),extraCommands=next.rows.filter(r=>r.function.toLowerCase()==='command').length;
   const metrics=combinationMetrics(next,s.inventory),preference=b.preference+c.score,coLocated=draft.rfEnvironment==='colocated';
   const rank=[findings.blocking,findings.review,Math.max(0,extraCommands-1),...(coLocated?[metrics.im3<=0?1:0,metrics.im5<=0?1:0,-Math.min(metrics.im3,1e6),-Math.min(metrics.im5,1e6)]:[]),-preference,...(coLocated?[-Math.min(metrics.spacing,1e6)]:[])];const cost=0;
   expanded.push({plan:next,choices:{...b.choices,[n.id]:c.channel.id},cost,preference,rank,cacheUse:used});
  }
  if(!expanded.length){unfilled.push(n.name);continue;}
  beam=expanded.sort((a,b)=>{for(let i=0;i<a.rank.length;i++){const delta=a.rank[i]-b.rank[i];if(delta)return delta;}return 0;}).slice(0,4);
 }
 const best=beam[0];if(!Object.keys(best.choices).length)return {choices:{},unfilled,note:'No ready combination yet. '+draft.needs.map(n=>{const options=candidates(s,p,n);return n.name+': '+(options.length?[...new Set(options.flatMap(c=>c.gaps))].join(' '):'Select a candidate library or compatible shared bands.');}).join('\n')+' Use Review candidate to resolve these items, then suggest again.'};const descriptions=beam.filter(b=>Object.keys(b.choices).length).slice(0,3).map((b,i)=>{const m=combinationMetrics(b.plan,s.inventory),f=checkPlan(b.plan,s);return `${i===0?'Recommended':'Alternative '+i}: ${Object.entries(b.choices).map(([id,ch])=>`${draft.needs.find(n=>n.id===id)?.name}: ${s.inventory.find(c=>c.id===ch)?.name}`).join('; ')}. ${f.blocking} direct blockers, ${f.review} required reviews. Minimum TX spacing ${marginLabel(m.spacing)}; IM3 receiver-edge clearance ${marginLabel(m.im3)}; IM5 clearance ${marginLabel(m.im5)}.`;});
 const note=`${draft.rfEnvironment==='colocated'?'Co-located ranking: direct conflicts and data gaps first, then avoid IM3/IM5 envelope overlaps, maximize product clearance, retain operating preferences, and finally prefer wider TX spacing.':'Unknown/distributed RF environment: prioritize direct conflicts, data quality and operational fit. Intermod metrics are shown without assuming isolation or co-location.'} Positive clearance is outside the conservative receiver envelope; zero/negative is an overlap, not measured interference power. Wider frequency spacing alone does not avoid intermod. Compared eight candidates per need with four retained combinations, not an exhaustive optimum.\n${descriptions.join('\n')}\nFor co-located radios: separate TX antennas from other TX/RX antennas, avoid antenna clustering, use engineered filtering/isolators or combining systems, and verify simultaneous operation. No universal safe distance in feet/meters can be inferred without power, antenna patterns, isolation, and receiver data.`;
 return {choices:best.choices,unfilled,note};
}
export function assemble(s:State,p:Plan){let next=structuredClone(p);const gaps:string[]=[];const cacheUse:Record<string,number>={};for(const n of p.planning?.needs??[]){const c=candidates(s,p,n).find(c=>c.channel.id===n.channelId);if(!c){gaps.push(`${n.name}: choose an available channel`);continue;}gaps.push(...c.gaps.map(g=>`${n.name}: ${g}`));if(n.cacheId)cacheUse[n.cacheId]=(cacheUse[n.cacheId]??0)+n.radios;next=appendNeed(next,n,c);}
 for(const [id,count] of Object.entries(cacheUse)){const l=s.channelLibraries?.find(l=>l.id===id);if(!l||count>l.radioCount)gaps.push(`${l?.name??'Cache'}: ${count} radios allocated, ${l?.radioCount??0} recorded available`);}
 return {plan:next,gaps};}
export function applyPlanning(s:State,p:Plan):Plan{if(!p.planning||p.planning.appliedAt)throw Error('This planning round has already been applied or is missing.');if(!p.planning.needs.length)throw Error('Add at least one communications need.');const result=assemble(s,p);if(result.gaps.length)throw Error(result.gaps.join('\n'));const checked=checkPlan(result.plan,s);if(checked.blocking)throw Error('Resolve blocking frequency conflicts before adding this combination.');const next=result.plan;next.rows=next.rows.map(r=>r.id.startsWith('wizard-')?{...r,id:uid()}:r);next.revision++;
 next.instructions=[next.instructions,`Communications planning — ${p.planning.incidentType}`,p.planning.area&&`Operating area: ${p.planning.area}`,p.planning.fallback&&`Fallback: ${p.planning.fallback}`,p.planning.testPlan&&`Radio checks / coverage test: ${p.planning.testPlan}`,p.planning.coordination&&`Coordination: ${p.planning.coordination}`].filter(Boolean).join('\n');next.planning!.appliedAt=new Date().toISOString();return next;}
