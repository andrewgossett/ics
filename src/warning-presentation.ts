import type {Alert} from './model';
export function warningTone(alerts:Alert[]):'danger'|'caution'|'' {const open=alerts.filter(a=>!a.resolved);return open.some(a=>a.severity==='blocking'&&!a.advisory)?'danger':open.length?'caution':'';}
export function fieldWarnings(alerts:Alert[],rowId:string,column:number){return alerts.filter(a=>!a.resolved&&a.severity==='blocking'&&!a.advisory&&a.rowIds.includes(rowId)&&(
 column===4 || (a.kind==='Programming'?[7,9,10].includes(column):a.kind==='Air-ground assignment'?[3,5,6,8,10].includes(column):[6,8].includes(column))));}
export function highlight205Fields(root:ParentNode,alerts:Alert[]){
 for(const row of root.querySelectorAll<HTMLTableRowElement>('.ics205-table tr[id^="row-"]')){
  const id=row.id.slice(4);
  Array.from(row.cells).forEach((cell,i)=>{const findings=fieldWarnings(alerts,id,i+1),tone=warningTone(findings);if(!tone)return;cell.classList.add('field-warning',`warning-${tone}`);const message=(tone==='danger'?'Blocking warning':'Review / advisory')+': '+[...new Set(findings.map(a=>a.message))].join('\n');cell.title=message;
   if(i===3){const button=document.createElement('button');button.type='button';button.className='field-warning-link';button.dataset.page='alerts';button.textContent=tone==='danger'?'⚠ Blocking':'⚠ Review';button.setAttribute('aria-label',message+' — open alerts');cell.append(button);}
  });
 }
}
