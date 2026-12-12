import type {Plan} from './model';
import {incidentClock} from './document-change-log';
export function defaultPreparation(p:Plan,now=Date.now()):boolean {if(p.prepared||p.workflow==='locked'||p.workflow==='carried')return false;p.prepared=incidentClock(now,p.timezone);return true;}
