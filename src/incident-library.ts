import {newPlan,uid,type Plan} from './model';
export function draftFromIncident(source:Omit<Plan,'history'>,name:string):Plan {
 const draft=newPlan();
 draft.name=name.trim()||`${source.name} — new incident`;
 draft.timezone=source.timezone;
 draft.preparer=source.preparer;draft.preparerPosition=source.preparerPosition;
 draft.instructions=source.instructions;
 draft.policy={...structuredClone(source.policy),continuationApproved:false,continuationEvidence:'',scopeNotes:'',coverageReviewed:false};
 const rowIds=new Map(source.rows.map(r=>[r.id,uid()]));draft.gateways=source.gateways?.filter(g=>g.status!=='closed').map(g=>({...structuredClone(g),id:uid(),rowIds:g.rowIds.map(id=>rowIds.get(id)!),status:'planned',events:[],closure:undefined,closedAt:undefined}));
 draft.rows=source.rows.map(row=>{
  const copy=structuredClone(row);copy.id=rowIds.get(row.id)!;
  // Old operating windows must not suppress conflict checks in the new incident.
  if(copy.channel){copy.channel.start='';copy.channel.end='';}
  if('start' in copy.overrides)copy.overrides.start='';
  if('end' in copy.overrides)copy.overrides.end='';
  return copy;
 });
 return draft;
}
