import tzLookup from '@photostructure/tz-lookup';
import type {Plan} from './model';
export function applyLocationTimezone(p:Plan){
 if(p.workflow==='locked'||p.workflow==='carried'||p.timezoneMode==='manual')return;
 const q=p.lookupLocation;if(q?.latitude==null||q.longitude==null)return;
 try{const zone=tzLookup(q.latitude,q.longitude);new Intl.DateTimeFormat('en',{timeZone:zone});p.timezone=zone;}catch{/* Retain the existing zone if the coordinates or browser zone database are unavailable. */}
}
const localAt=(time:number,zone:string)=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(time);const get=(key:string)=>parts.find(p=>p.type===key)?.value;return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;};
export function timeZoneAtLocal(local:string,zone:string){
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local))return '';
 const wall=Date.parse(local+':00Z');if(!Number.isFinite(wall))return '';
 const offsets=new Set<number>();for(let h=-36;h<=36;h+=6){const t=wall+h*3600000;offsets.add(Date.parse(localAt(t,zone)+':00Z')-t);}
 const matches=[...offsets].map(offset=>wall-offset).filter(t=>localAt(t,zone)===local);
 if(!matches.length)return 'This local time does not exist during the clock change; choose a valid time.';
 const describe=(t:number)=>new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'long'}).formatToParts(t).find(p=>p.type==='timeZoneName')!.value+' ('+new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'shortOffset'}).formatToParts(t).find(p=>p.type==='timeZoneName')!.value+')';
 return matches.length>1?'Repeated local time: '+matches.map(describe).join(' or ')+'. Specify which occurrence in the form notes.':describe(matches[0]);
}
export function timezoneDescription(p:Plan){const method=p.timezoneMode==='manual'?'Manual override':p.lookupLocation?.latitude!=null&&p.lookupLocation.longitude!=null?'Automatic from incident GPS':'Waiting for incident GPS; current zone is a fallback';return `${method} · ${p.timezone}. ${p.start?'Period start: '+timeZoneAtLocal(p.start,p.timezone):'Set an incident date to show standard/daylight time.'}${p.end?' · Period end: '+timeZoneAtLocal(p.end,p.timezone):''} Times entered on forms remain local clock times. Confirm the zone near time-zone boundaries.`;}
export function updateTimezoneControls(p:Plan,root:ParentNode=document){root.querySelectorAll<HTMLSelectElement>('select[name=timezone]').forEach(el=>{if(!Array.from(el.options).some(o=>o.value===p.timezone))el.add(new Option(p.timezone,p.timezone));el.value=p.timezone;});root.querySelectorAll<HTMLElement>('[data-timezone-description]').forEach(el=>el.textContent=timezoneDescription(p));}
