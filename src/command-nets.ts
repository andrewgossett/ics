import type {Plan} from './model';
import {liveGateway} from './gateways';
export function commandNetNotice(p:Plan):{warning:boolean;message:string}|null {
 const commands=p.rows.filter(r=>r.channel&&r.function.trim().toLowerCase()==='command');if(commands.length<2)return null;
 const parents=new Map(p.rows.filter(r=>r.channel).map(r=>[r.id,r.id]));const find=(id:string):string=>parents.get(id)===id?id:find(parents.get(id)!);
 for(const g of (p.gateways??[]).filter(liveGateway)){const ids=g.rowIds.filter(id=>parents.has(id));for(const id of ids.slice(1))parents.set(find(id),find(ids[0]));}
 const nets=new Set(commands.map(r=>find(r.id))).size;
 const closing=(p.gateways??[]).some(g=>g.status==='closing'&&g.rowIds.some(id=>parents.has(id)&&commands.some(r=>find(r.id)===find(id))));
 if(nets>1)return {warning:true,message:`Multiple Command channels: ${commands.length} assignments form ${nets} separate command nets. Confirm each net’s purpose, supervisors and monitoring arrangements, or connect the intended shared net through an activated and tested gateway. Planned or closed gateways do not establish a connection. This is a soft warning and does not block issue.`};
 return {warning:closing,message:`${commands.length} Command channels are connected as one command net through active gateways. Multiple Command assignments are allowed. Confirm monitoring and all-leg radio checks.${closing?' A connecting gateway is closing: coordinate a replacement command path and announce the change before disconnecting.':''}`};
}
