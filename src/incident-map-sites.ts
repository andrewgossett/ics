import amateurSites from './data/amateur-sites.json';
import {filterSites,searchNearbyFCC,type SiteResult,type SavedLookup,type LookupLocation} from './lookups';
import type {Plan} from './model';
export const incidentSitePrefix='incident-map-sites:';
export function incidentSiteSnapshots(rows:SiteResult[],query:LookupLocation,sourceDate:string):SavedLookup[]{
 const unique=[...new Map(rows.map(r=>[r.id,r])).values()];
 if(unique.length>50000)throw Error('Too many nearby records to save. Reduce the radius.');
 return Array.from({length:Math.max(1,Math.ceil(unique.length/500))},(_,i)=>({channelId:incidentSitePrefix+i,channelName:'All-service incident map sites',frequencies:[],savedAt:new Date().toISOString(),sourceDate,query:{...query},results:unique.slice(i*500,(i+1)*500),total:unique.length,notes:'All services and bands; no amateur-only or interoperability filter.'}));
}
export async function loadIncidentSites(p:Plan){
 const q=p.lookupLocation;if(q?.latitude==null||q.longitude==null)return 0;
 const query={...q},data=await searchNearbyFCC(query,1,1e12);
 const local=(p.lookups??[]).filter(l=>l.channelId==='local-repeater-sites').flatMap(l=>l.results);
 const rows=[...data.results,...filterSites([...amateurSites as SiteResult[],...local],query,true,false)];
 if(p.lookupLocation?.latitude!==query.latitude||p.lookupLocation.longitude!==query.longitude)return 0;
 const snapshots=incidentSiteSnapshots(rows,query,data.sourceDate+'; amateur directory 2026-12-10'),other=(p.lookups??[]).filter(l=>!l.channelId.startsWith(incidentSitePrefix));
 if(other.length+snapshots.length>200)throw Error('Saved lookup limit reached. Reduce the radius or export/manage prior lookups.');
 p.lookups=[...other,...snapshots];return snapshots[0].total;
}
