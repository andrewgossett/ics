import {airGroundFindings} from './air-ground';
import {hasAnalogDefault} from './p25-configuration';
import {effective,type Channel,type Plan,type Alert} from './model';
interface Physical {id:string; owner:string; row:string; name:string; hz:number; bandwidth:number|null; channel:Channel; path:string; critical:boolean}
const fingerprint=(x:unknown)=>JSON.stringify(x);
function overlap(cs:Channel[]):boolean {let start=-Infinity,end=Infinity;for(const c of cs){if(c.start)start=Math.max(start,Date.parse(c.start));if(c.end)end=Math.min(end,Date.parse(c.end));}return start<end;}
export function screen(plan:Plan,external:Channel[]=[]):Alert[] {
 const result:Alert[]=[],tx:Physical[]=[],rx:Physical[]=[];const policy=plan.policy;
 const scope=plan.rows.flatMap(r=>{const c=effective(r);return c?[{c,row:r.id}]:[]});
 const included=new Set(scope.map(x=>x.c.id));for(const c of [...external,...(plan.externalChannels??[])])if(!included.has(c.id)&&(!c.catalogReference||c.active)&&(c.active||c.classification==='protected'||c.classification==='receive-only'))scope.push({c,row:''});
 const stamp=fingerprint({screenVersion:4,rows:plan.rows,external:scope,policy,start:plan.start,end:plan.end,timezone:plan.timezone});
 function add(a:Omit<Alert,'fingerprint'>){const entry:Alert={...a,fingerprint:stamp};entry.resolved=plan.reviews.find(r=>r.key===a.key&&r.fingerprint===stamp&&r.reviewer&&r.rationale&&(a.severity!=='blocking'||(r.verified&&r.evidence&&r.coordination)));result.push(entry);}
 function gap(key:string,message:string,rowIds:string[]=[]){add({key,kind:'Coverage',severity:'review',message,contributors:[],receiver:'',rowIds,formula:'',productHz:null,separationHz:null,windowHz:null,assumptions:'Incomplete information is not evidence of RF isolation.'});}
 for(const {c,row} of scope){
  if(hasAnalogDefault(c)&&['D','M'].includes(c.mode))add({key:'p25:'+(row||c.id),kind:'Programming',severity:'review',channelIds:[c.id],channelNames:[c.name],message:`${c.name}: ${c.mode==='D'?'Digital':'Mixed'} mode selected; ${c.interopAnalog!.source} defaults to analog. Confirm P25 programming, authorization and RX/TX NACs${(c.mode==='M'?(!c.p25RxNac||!c.p25TxNac):(!c.rxTone||!c.txTone))?' (NAC missing)':''}.`,contributors:[],receiver:'',rowIds:[row],formula:'',productHz:null,separationHz:null,windowHz:null,assumptions:'Selecting digital mode does not confirm that participating radios or the repeater are configured for P25. Review the actual programming and applicable authorization.'});
  if(c.configuration==='trunked'&&!c.carriers.length)gap('carriers:'+c.id,`${c.name}: trunked RF site carriers are missing.`,[row]);
  if((c.rxHz!==null&&c.rxBandwidthHz===null)||(c.txHz!==null&&!['receiver'].includes(c.configuration)&&!['protected','receive-only'].includes(c.classification)&&c.txBandwidthHz===null)||(c.carriers.length>0&&(c.rxBandwidthHz===null||c.txBandwidthHz===null)))gap('bandwidth:'+c.id,`${c.name}: bandwidth unknown; fallback ${policy.defaultBandwidthHz} Hz used.`,[row]);
  if(c.configuration==='repeater'&&(c.inputHz===null||c.outputHz===null))gap('legs:'+c.id,`${c.name}: physical repeater legs are incomplete.`,[row]);
  if(c.rxHz===null&&c.configuration!=='trunked'&&c.sourceId!=='fcc-external')gap('receiver:'+c.id,`${c.name}: receiver frequency is unknown.`,[row]);
  const identity=row||c.id;
  const physical=(hz:number,suffix:string,bandwidth:number|null,path:string):Physical=>({id:identity+suffix,owner:identity,row,name:c.name+suffix,hz,bandwidth,channel:c,path,critical:c.critical||c.classification==='protected'});
  if(c.rxHz!==null)rx.push(physical(c.rxHz,' / subscriber RX',c.rxBandwidthHz,identity+':down'));
  if(c.txHz!==null&&c.classification!=='protected'&&c.classification!=='receive-only')tx.push(physical(c.txHz,' / subscriber TX',c.txBandwidthHz,identity+(c.configuration==='repeater'?':up':':down')));
  if(c.configuration==='repeater'){
   if(c.inputHz!==null)rx.push(physical(c.inputHz,' / repeater input',c.rxBandwidthHz,identity+':up'));
   if(c.outputHz!==null)tx.push(physical(c.outputHz,' / repeater output',c.txBandwidthHz,identity+':down'));
  }
  for(const [i,f] of c.carriers.entries()){tx.push(physical(f,` / carrier ${i+1}`,c.txBandwidthHz,identity+':carrier'+i));rx.push(physical(f,` / site receiver ${i+1}`,c.rxBandwidthHz,identity+':carrier'+i));}
  if((c.rxHz!==null&&c.rxHz%100!==0)||(c.txHz!==null&&c.txHz%100!==0))gap('rounding:'+c.id,`${c.name}: four-decimal MHz printing rounds the stored frequency.`,[row]);
 }
 const seen=new Map<string,Alert>();
 function check(emitters:Physical[],victim:Physical,hz:number,kind:string,formula:string,order:number,weights?:number[]){
  if(hz<=0||!Number.isSafeInteger(hz))return;
  if(!overlap([...emitters.map(t=>t.channel),victim.channel]))return;
  const bw=emitters.reduce((v,t,i)=>v+(t.bandwidth??policy.defaultBandwidthHz)*(weights?.[i]??order/emitters.length),0);
  const windowHz=Math.ceil((victim.bandwidth??policy.defaultBandwidthHz)/2+bw/2+policy.guardHz+policy.uncertaintyHz);
  const separationHz=Math.abs(hz-victim.hz);if(separationHz>windowHz)return;
  const key=[kind,...emitters.map(t=>t.id).sort(),victim.id,hz].join('|');const previous=seen.get(key);if(previous){if(!previous.formula.split(' OR ').includes(formula))previous.formula+=' OR '+formula;return;}
  const exact=kind==='Co-channel / adjacent'&&separationHz===0;
  const advisory=kind==='Intermodulation'||kind==='Harmonic';
  const severity=exact?'blocking':'review';
  add({key,kind,severity,advisory,order,channelIds:[...new Set([...emitters.map(t=>t.channel.id),victim.channel.id])].sort(),channelNames:[...new Set([...emitters.map(t=>t.channel.name),victim.channel.name])].sort(),message:`${advisory?`Possible ${kind.toLowerCase()} overlap (${order}${order===2?'nd':order===3?'rd':'th'} order; not measured interference)`:kind}: ${emitters.map(t=>t.name).join(' + ')} → ${victim.name}`,contributors:emitters.map(t=>t.name),receiver:victim.name,rowIds:[...new Set([...emitters.map(t=>t.row),victim.row].filter(Boolean))],formula,productHz:hz,separationHz,windowHz,assumptions:advisory?`${plan.planning?.rfEnvironment==='colocated'?'Co-located deployment selected: prioritize simultaneous-transmit testing and antenna/filter isolation. ':'Deployment coupling not established. '}Frequency-only screening candidate: product ${(hz/1e6).toFixed(6)} MHz; receiver separation ${separationHz} Hz. Conservative spectral-envelope test, not predicted interference power. Requires simultaneous signals reaching a nonlinear junction or receiver front end. Power, isolation, receiver selectivity, filtering and intermod rejection are not modeled. First verify with a simultaneous-transmit radio check or spectrum measurement; inspect shared antennas/connectors and filtering if symptoms occur. Coordinate an alternate channel only if testing or site engineering supports it. No radio locations are inferred. This advisory does not require resolution to issue.`:`Receiver half-bandwidth + estimated product half-bandwidth + ${policy.guardHz} Hz guard + ${policy.uncertaintyHz} Hz uncertainty. Coupling assumed unless activity windows exclude it. Tones and modes do not isolate RF.`});seen.set(key,result[result.length-1]);
 }
 for(const t of tx)for(const r of rx){
  if(!(t.owner===r.owner&&t.path===r.path)){if(t.hz===r.hz&&!overlap([t.channel,r.channel]))gap('timed-reuse:'+t.id+':'+r.id,`${t.name} / ${r.name}: co-channel reuse separated by documented activity windows; verify coordination.`,[t.row,r.row].filter(Boolean));check([t],r,t.hz,'Co-channel / adjacent','f',1);}
  const upper=Math.floor((r.hz+(r.bandwidth??policy.defaultBandwidthHz)/2+policy.guardHz+policy.uncertaintyHz)/(t.hz-(t.bandwidth??policy.defaultBandwidthHz)/2));
  if(upper>policy.maxHarmonic)gap('harmonic-limit:'+t.id,`${t.name}: receiver scope exceeds configured harmonic order ${policy.maxHarmonic}.`,[t.row]);
  for(let n=2;n<=Math.min(upper+1,policy.maxHarmonic);n++)check([t],r,n*t.hz,'Harmonic',`${n}f = ${n} × ${t.hz}`,n);
 }
 // Products are formed only from distinct physical emitters. Timing is checked again with each victim.
 for(let i=0;i<tx.length;i++)for(let j=i+1;j<tx.length;j++){
  const a=tx[i],b=tx[j];if(a.hz===b.hz||!overlap([a.channel,b.channel]))continue;
  const products:[number,string,number,number[]][]=[[a.hz+b.hz,'f1 + f2',2,[1,1]],[Math.abs(a.hz-b.hz),'|f1 - f2|',2,[1,1]],[2*a.hz+b.hz,'2f1 + f2',3,[2,1]],[Math.abs(2*a.hz-b.hz),'|2f1 - f2|',3,[2,1]],[2*b.hz+a.hz,'2f2 + f1',3,[1,2]],[Math.abs(2*b.hz-a.hz),'|2f2 - f1|',3,[1,2]],[Math.abs(3*a.hz-2*b.hz),'|3f1 - 2f2|',5,[3,2]],[Math.abs(3*b.hz-2*a.hz),'|3f2 - 2f1|',5,[2,3]]];
  for(const [f,formula,order,weights] of products)for(const r of rx)check([a,b],r,f,'Intermodulation',formula,order,weights);
  for(let k=j+1;k<tx.length;k++)if(tx[k].hz!==a.hz&&tx[k].hz!==b.hz)for(const [s1,s2] of [[1,1],[1,-1],[-1,1],[-1,-1]])for(const r of rx)check([a,b,tx[k]],r,Math.abs(a.hz+s1*b.hz+s2*tx[k].hz),'Intermodulation',`|f1 ${s1>0?'+':'-'} f2 ${s2>0?'+':'-'} f3|`,3);
 }
 for(let i=0;i<scope.length;i++)for(let j=i+1;j<scope.length;j++){
  const a=scope[i],b=scope[j];if(a.c.system&&a.c.system===b.c.system&&a.c.talkgroup&&a.c.talkgroup===b.c.talkgroup&&overlap([a.c,b.c]))gap(`talkgroup:${i}:${j}`,`Simultaneous use of ${a.c.system} / ${a.c.talkgroup}`,[a.row,b.row]);
 }
 for(const finding of airGroundFindings(plan))add(finding);
 return result;
}
export function issueProblems(plan:Plan,alerts:Alert[]):string[]{const errors:string[]=[];if(!plan.name.trim()||!plan.preparer.trim()||!plan.prepared||!plan.start||!plan.end)errors.push('Complete incident, preparer, preparation time and operational period.');if(plan.start&&plan.end&&plan.start>=plan.end)errors.push('Operational period end must follow start.');try{new Intl.DateTimeFormat('en',{timeZone:plan.timezone});}catch{errors.push('Invalid IANA time zone.');}if(!plan.rows.some(r=>r.channel))errors.push('Assign at least one channel.');for(const r of plan.rows){const c=effective(r);if(c&&!(c.verification==='verified'&&c.authorized&&c.classification==='assignable'&&c.reviewer&&c.verifiedAt))errors.push(`${c.name}: source verification or authorization is unresolved.`);}if(alerts.some(a=>!a.resolved&&!a.advisory))errors.push('Resolve blocking alerts and record review of every remaining finding.');return errors;}
