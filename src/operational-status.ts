import type {Plan} from './model';
import {incidentInstant} from './safety-support';
import {incidentClock} from './document-change-log';
import {periodEnd} from './date-controls';
export function operationalStatus(p:Plan,now=Date.now()){
 const hours=periodEnd(p.start,8)===p.end?8:12;
 const base={hours,nowLocal:incidentClock(now,p.timezone),nextStart:p.end,coveringStart:p.end,skipped:0};
 try{const start=incidentInstant(p.start,p.timezone),end=incidentInstant(p.end,p.timezone);if(end<=start)throw Error('Invalid period');
 if(now<start)return {...base,phase:'upcoming',message:'This operational period has not started. Prepare and review its forms; use the currently active period for ongoing operations.'};
 if(now<end)return {...base,phase:'active',message:'This operational period is active now. Continue updating this draft, or prepare the next period before the handoff.'};
 let candidate=p.end,skipped=0;while(skipped<10000&&incidentInstant(periodEnd(candidate,hours),p.timezone)<=now){candidate=periodEnd(candidate,hours);skipped++;}
 return {...base,phase:'ended',coveringStart:candidate,skipped,message:skipped?'This operational period has ended, and its immediate next block has also passed. For an ongoing incident, start a block covering now; use the immediate next block only to complete historical records.':'This operational period has ended. If operations continue, create the next period and review carried-forward information. If the incident is complete, save/lock the final record instead.'};
 }catch{return {...base,phase:'needs-dates',message:'Set or review the start/end dates and incident time zone before choosing a new period. Clock-change times may require clarification.'};}
}
