import type {Plan} from './model';
export const objectiveFields={'201':'7 Current and Planned Objectives','202':'3 Objectives'} as const;
export function objectiveCandidates(p:Plan){return (p.workbook?.forms??[]).filter(r=>r.form==='201').flatMap(r=>{const text=r.values[objectiveFields['201']];return text?.trim()?[{id:r.id,label:r.title||'ICS-201 briefing',text}]:[];});}
export function sharedObjectives(p:Plan):string|undefined{
 if(p.workbook?.shared?.objectives!==undefined)return p.workbook.shared.objectives;
 // Do not change previously locked forms when adding this feature.
 if(p.workflow==='locked'||p.workflow==='carried')return undefined;
 const values=[...new Set(objectiveCandidates(p).map(x=>x.text))];return values.length===1?values[0]:undefined;
}
export function ambiguousObjectives(p:Plan){return p.workbook?.shared?.objectives===undefined&&new Set(objectiveCandidates(p).map(x=>x.text)).size>1;}
