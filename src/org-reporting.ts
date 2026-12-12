import type {OrgPosition} from './incident-shared';
const role=(s:string)=>s.toLowerCase().replace(/^(coml|comt|rado|incm)\s*\((.+)\)$/,'$2').replace(/^\s*(coml|comt|rado|incm)\s*[—-]\s*/,'').replace(/\bincident /g,'').replace(/\//g,' ').replace(/\s+/g,' ').trim();
export function reportingRoles(title:string):string[]{
 const r=role(title);if(/^(incident commander|unified command|commander)$/.test(r))return [];
 if(/communications unit leader|^coml$/.test(r))return ['Service Branch Director','Logistics Section Chief','Incident Commander'];
 if(/communications technician|radio operator|communications center manager|^comt$|^rado$|^incm$/.test(r))return ['Communications Unit Leader','Logistics Section Chief','Incident Commander'];
 if(/medical unit|food unit/.test(r))return ['Service Branch Director','Logistics Section Chief','Incident Commander'];
 if(/supply unit|facilities unit|ground support unit/.test(r))return ['Support Branch Director','Logistics Section Chief','Incident Commander'];
 if(/service branch|support branch/.test(r))return ['Logistics Section Chief','Incident Commander'];
 if(/resources unit|situation unit|documentation unit|demobilization unit|technical specialist/.test(r))return ['Planning Section Chief','Incident Commander'];
 if(/time unit|procurement unit|compensation.*claims|cost unit/.test(r))return ['Finance/Administration Section Chief','Incident Commander'];
 if(/staging area|air operations branch|division supervisor|group supervisor|operations branch|strike team|task force/.test(r))return ['Operations Section Chief','Incident Commander'];
 if(/section chief|safety officer|liaison officer|public information officer/.test(r))return ['Incident Commander'];return [];
}
export function suggestedSupervisor(rows:OrgPosition[],row:OrgPosition){
 const descendants=new Set([row.id]);let changed=true;while(changed){changed=false;for(const r of rows)if(descendants.has(r.parent)&&!descendants.has(r.id)){descendants.add(r.id);changed=true;}}
 for(const title of reportingRoles(row.role)){const candidates=rows.filter(x=>!descendants.has(x.id)&&(role(x.role)===role(title)||title==='Incident Commander'&&role(x.role)==='unified command'));if(candidates.length===1)return candidates[0];if(candidates.length>1)return undefined;}return undefined;
}
export function applyReportingDefaults(rows:OrgPosition[]){for(const row of rows){if(row.parentMode==='manual'||row.parent&&row.parentMode!=='default')continue;const parent=suggestedSupervisor(rows,row);if(parent){row.parent=parent.id;row.parentMode='default';}}}
export function reportingAdvice(rows:OrgPosition[],row:OrgPosition){const suggested=suggestedSupervisor(rows,row),expected=reportingRoles(row.role);const parts:string[]=[];if(suggested&&row.parent!==suggested.id)parts.push(`Typical ICS reporting: ${row.role} → ${suggested.role}. Review the incident-specific assignment before changing it.`);else if(!row.parent&&expected.length)parts.push(`Typical ICS supervisor: ${expected[0]}. Add that position or select the supervisor used by this incident.`);const children=rows.filter(x=>x.parent===row.id).length;if(children>7)parts.push(`${children} direct reports: review span of control and consider branches, divisions or groups.`);return parts.join(' ');}
