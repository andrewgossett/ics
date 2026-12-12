import type {OrgPosition} from './incident-shared';
import {reportingRoles,suggestedSupervisor} from './org-reporting';
export interface OrgCheck {id:string;level:'attention'|'review';title:string;message:string;fix:string;rows:string[];addRole?:string;parentId?:string}
export const orgRole=(v:string)=>v.toLowerCase().replace(/^(coml|comt|rado|incm)\s*\((.+)\)$/,'$2').replace(/^(coml|comt|rado|incm)\s*[—-]\s*/,'').replace(/^incident /,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/^coml$/,'communications unit leader').replace(/^comt$/,'communications technician').replace(/^rado$/,'radio operator').replace(/^incm$/,'communications center manager');
const command=(r:OrgPosition)=>['commander','unified command','unified command member'].includes(orgRole(r.role));
export function orgChecks(rows:OrgPosition[]):OrgCheck[]{
 const out:OrgCheck[]=[];const add=(c:OrgCheck)=>out.push(c);const commands=rows.filter(command),uc=rows.some(r=>orgRole(r.role).startsWith('unified command'));
 if(!commands.length)add({id:'command-missing',level:'attention',title:'Incident leadership missing',message:'No Incident Commander or Unified Command is identified.',fix:'Add incident command, assign the responsible person, or identify Unified Command for this incident.',rows:[],addRole:'Incident Commander'});
 const groups=new Map<string,OrgPosition[]>();for(const r of rows){const key=orgRole(r.role);groups.set(key,[...(groups.get(key)??[]),r]);}
 for(const [key,group] of groups)if(group.length>1&&(/^(commander|.*section chief|safety officer|liaison officer|public information officer|communications unit leader|coml)$/.test(key))&&!key.startsWith('deputy ')&&!(key==='commander'&&uc))add({id:'duplicate-'+key,level:'review',title:'Duplicate leadership position',message:`${group.length} blocks use “${group[0].role}”.`,fix:'Review each block; keep the active lead and identify deputies, relief shifts or separate assignments explicitly. For joint command, identify Unified Command. Do not delete a person solely because of this warning.',rows:group.map(r=>r.id)});
 for(const r of rows){const key=orgRole(r.role),children=rows.filter(x=>x.parent===r.id),parent=rows.find(x=>x.id===r.parent),expected=reportingRoles(r.role),suggested=suggestedSupervisor(rows,r);
 const isUC=key==='unified command';
 if(!r.name.trim()&&(command(r)||children.length||/chief|director|leader|supervisor|officer/.test(key))&&!(isUC&&children.some(x=>command(x)&&x.name.trim())))add({id:'unassigned-'+r.id,level:'attention',title:'Leadership assignment is blank',message:`${r.role} has no assigned name${children.length?` and has ${children.length} direct reports`:''}.`,fix:'Assign the responsible person, or remove/deactivate an unused position and reassign its reports.',rows:[r.id]});
 if(!command(r)&&!parent)add({id:'parent-'+r.id,level:'attention',title:'Reporting chain is incomplete',message:`${r.role} has ${r.parent?'an unavailable supervisor':'no supervisor'}.`,fix:suggested?`Connect this block to ${suggested.role}, or select the incident-specific supervisor.`:'Choose an existing supervisor. Add missing leadership only if that function is activated; otherwise identify who retains responsibility.',rows:[r.id],parentId:suggested?.id});
 if(parent&&expected.length&&!command(r)){
 const allowed=expected.map(orgRole);const pk=orgRole(parent.role);let valid=allowed.includes(pk)||command(parent)&&allowed.includes('commander');
 if(/division supervisor|group supervisor/.test(key)&&/branch director/.test(pk)&&!/service|support/.test(pk))valid=true;
 if(/strike team|task force|single resource/.test(key)&&/division supervisor|group supervisor|branch director|operations section chief/.test(pk))valid=true;
 if(!valid)add({id:'structure-'+r.id,level:'review',title:'Review reporting structure',message:`${r.role} currently reports to ${parent.role}.`,fix:`Typical chain: ${expected.join(' → or ')}. Review the activated organization before changing it.`,rows:[r.id,parent.id],parentId:suggested?.id});
 }
 if(command(r)&&parent&&!command(parent)&&!/area commander/.test(orgRole(parent.role)))add({id:'command-parent-'+r.id,level:'review',title:'Review command reporting',message:`${r.role} reports to ${parent.role}.`,fix:'Confirm command is represented at the correct level, rather than under its own incident section.',rows:[r.id,parent.id]});
 if(children.length>7)add({id:'span-'+r.id,level:'review',title:'Span of control needs review',message:`${r.role} has ${children.length} direct reports.`,fix:'Consider branches, divisions/groups or teams. Five is a guideline, not a mandatory staffing count; assess workload and incident complexity.',rows:[r.id]});
 }
 const people=new Map<string,OrgPosition[]>();for(const r of rows){const name=r.name.toLowerCase().replace(/[^a-z0-9]/g,'');if(!name)continue;const key=name;people.set(key,[...(people.get(key)??[]),r]);}
 for(const [key,group] of people)if(group.length>1)add({id:'person-'+key,level:'review',title:'Multiple assignments for one person',message:`${group[0].name} appears in ${group.map(r=>r.role).join(', ')}.`,fix:'Confirm this is the same person. Review workload, simultaneous duties and differing supervisors; identify relief or reassign duties when needed. Combined duties can be intentional.',rows:group.map(r=>r.id)});
 return out;
}
