import type {Alert,Plan} from './model';
import {issueProblems} from './rf';
export function issueWarnings(plan:Plan,findings:Alert[]){return [...issueProblems(plan,[]),...findings.filter(a=>!a.resolved).map(a=>(a.severity==='blocking'?'High priority: ':a.advisory?'Advisory: ':'Review: ')+a.message)];}
export function confirmIssue(plan:Plan,revision:number,warnings:string[],acknowledged:boolean){if(plan.revision!==revision)throw Error('Plan changed. Review the current revision before issuing.');if(warnings.length&&!acknowledged)throw Error('Acknowledge the outstanding warnings before issuing.');}
