import {effective,type Plan} from './model';
import {project,siteGroups} from './repeater-map';
import type {SiteResult} from './lookups';
export interface IncidentSiteFilters {scope:'plan'|'all';band:string;repeatersOnly:boolean}
export const incidentSiteBands=['HF','Low band','VHF','UHF','700 MHz','800/900 MHz','Other'];
export function planMapFrequencies(p:Plan){return new Set(p.rows.flatMap(r=>{const c=effective(r);return c?[c.rxHz,c.txHz,c.inputHz,c.outputHz,...c.carriers].filter((n):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>0):[];}));}
export function defaultIncidentSiteFilters(p:Plan):IncidentSiteFilters{return {scope:planMapFrequencies(p).size?'plan':'all',band:'',repeatersOnly:false};}
export function incidentSiteGroups(p:Plan,rows:SiteResult[],filters:IncidentSiteFilters,view:{latitude:number;longitude:number;zoom:number},width:number,height:number){
 const frequencies=planMapFrequencies(p),matched=filters.scope==='plan'?rows.filter(s=>frequencies.has(s.frequencyHz)):rows;
 const center=project(view.latitude,view.longitude,view.zoom);
 return siteGroups(matched,filters.repeatersOnly,filters.band).filter(g=>{const at=project(g[0].latitude!,g[0].longitude!,view.zoom);return Math.abs(at.x-center.x)<=width/2&&Math.abs(at.y-center.y)<=height/2;});
}
