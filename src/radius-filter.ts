import type {Channel} from './model';
import type {SiteResult} from './lookups';
import {siteGroups} from './repeater-map';
export interface MapFilters {band:string;service:string;operation:string;category:string;repeaters:boolean}
export const emptyMapFilters=():MapFilters=>({band:'',service:'',operation:'',category:'',repeaters:false});
export function filterRadiusResults(rows:SiteResult[],filters:MapFilters,inventory:Channel[],limit=200){const ids=new Set(siteGroups(rows,filters.repeaters,filters.band,filters.service,filters.operation,filters.category,inventory).flat().map(s=>s.id));const seen=new Set<string>();const matches=rows.filter(s=>ids.has(s.id)&&!seen.has(s.id)&&!!seen.add(s.id)).sort((a,b)=>(a.distanceMiles??Infinity)-(b.distanceMiles??Infinity));return {results:matches.slice(0,limit),total:matches.length};}
