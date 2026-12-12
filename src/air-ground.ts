import nifog from '../public/catalogs/nifog-v2.02.json';
import {effective,type Plan,type Alert} from './model';
const references=nifog.channels.filter(c=>/air.*ground/i.test(c.roles));
/** One consolidated review per aviation assignment; frequency pairs, not names, establish a reference match. */
export function airGroundFindings(plan:Plan):Omit<Alert,'fingerprint'>[]{
 return plan.rows.flatMap(row=>{
  const c=effective(row);if(!c)return [];
  const task=row.function+' '+row.assignment;
  const landing=/\bLZ\b|landing[ -]zone/i.test(task);
  if(!landing&&!/air\s*(?:[-–/]\s*|to\s+)?ground|ground\s*(?:[-–/]\s*|to\s+)?air/i.test(task))return [];
  const match=c.rxHz!==null&&c.txHz!==null?references.find(r=>r.rxHz===c.rxHz&&r.txHz===c.txHz):undefined;
  const notes:string[]=[];
  if(c.configuration==='repeater'||(c.rxHz!==null&&c.txHz!==null&&c.rxHz!==c.txHz))notes.push('Paired/repeater programming: confirm an operating repeater, coverage at the aircraft and ground team, correct aircraft RX/TX programming, and a coordinated direct fallback. Paired air-ground channels are not inherently prohibited.');
  if(c.configuration==='trunked')notes.push('Trunked assignment: verify aircraft system access, affiliation and airborne coverage; coordinate a direct fallback.');
  if(!match)notes.push('No exact RX/TX pair match in the NIFOG 2.02 700 MHz air-ground table. Confirm the agency aviation plan, aircraft radio capability and authorization; a locally authorized air-ground channel may still be appropriate. A familiar channel name alone is not verification.');
  else {notes.push(`Frequency pair matches ${match.name}. Confirm state administration, aircraft capability, authorization and applicable altitude/power limits; this listing is not blanket permission.`);if(c.mode!=='D')notes.push('The reference 700 MHz air-ground plan specifies P25 digital. Verify mode and NAC programming with the aircraft operator.');}
  if(landing&&!(match?.name==='7AG88D'&&c.configuration==='simplex'))notes.push('For 700 MHz landing-zone use, NIFOG/Tennessee guidance recommends direct 7AG88D (774.61875 MHz). Use it only when aircraft equipment and the coordinated aviation plan support it; do not replace an established authorized aviation channel automatically.');
  if(c.sourceId==='tacn-air-ground')notes.push('Apply the controlling Tennessee air-ground plan, including TACN coordination and its special 7AG68D UAS provisions.');
  return [{key:'air-ground:'+row.id,kind:'Air-ground assignment',severity:'review' as const,message:c.name+': '+notes.join(' '),contributors:[],receiver:'',rowIds:[row.id],channelIds:[c.id],channelNames:[c.name],formula:'',productHz:null,separationHz:null,windowHz:null,assumptions:'Planning review, not a prediction of coverage. References: NIFOG 2.02 pp. 51–52 and supplied TACN 700 MHz Air to Ground Plan (corrected 2021-12-16). Confirm actual aircraft programming and the applicable agency aviation plan.'}];
 });
}
