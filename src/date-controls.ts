import type {Plan} from './model';
import {timezoneDescription} from './incident-timezone';
import {escapeHTML as e} from './planning-ui-common';

/** Add wall-clock hours without depending on the computer's time zone. */
export function periodEnd(start:string,hours:number):string {
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start))return '';
 const date=new Date(start+':00Z');
 if(!Number.isFinite(date.getTime()))return '';
 date.setUTCHours(date.getUTCHours()+hours);
 return date.toISOString().slice(0,16);
}
export function dateTimeField(label:string,key:string,value:string){
 const [date='',time='00:00']=value.split('T');
 return `<fieldset class="date-time-field" data-date-time="${key}"><legend>${e(label)}</legend><input type="hidden" name="${key}" value="${e(value)}"><div class="date-time-parts"><label>Date<input type="date" data-date aria-label="${e(label)} date" value="${e(date)}"></label><label>Time · 24 hour<select data-hour aria-label="${e(label)} hour">${Array.from({length:24},(_,i)=>String(i).padStart(2,'0')).map(h=>`<option ${h===time.slice(0,2)?'selected':''}>${h}</option>`).join('')}</select></label><span>:</span><label>Minute<select data-minute aria-label="${e(label)} minute">${Array.from({length:60},(_,i)=>String(i).padStart(2,'0')).map(m=>`<option ${m===time.slice(3,5)?'selected':''}>${m}</option>`).join('')}</select></label></div></fieldset>`;
}
export function periodControl(start:string,end:string){
 const duration=!end||periodEnd(start,12)===end?'12':periodEnd(start,8)===end?'8':'custom';
 return `<label class="field period-control">Operational period length<select data-period-length><option value="12" ${duration==='12'?'selected':''}>12 hours (default)</option><option value="8" ${duration==='8'?'selected':''}>8 hours</option><option value="custom" ${duration==='custom'?'selected':''}>Custom end</option></select><small>End follows the start in incident-local clock time. You can edit it for a custom period.</small></label>`;
}
export function bindDateControls(root:HTMLElement){
 const duration=root.querySelector<HTMLSelectElement>('[data-period-length]');
 const set=(key:string,value:string)=>{const group=root.querySelector<HTMLElement>(`[data-date-time="${key}"]`);if(!group)return;const hidden=group.querySelector<HTMLInputElement>('input[type=hidden]')!;hidden.value=value;const [date='',time='00:00']=value.split('T');group.querySelector<HTMLInputElement>('[data-date]')!.value=date;group.querySelector<HTMLSelectElement>('[data-hour]')!.value=time.slice(0,2);group.querySelector<HTMLSelectElement>('[data-minute]')!.value=time.slice(3,5);hidden.dispatchEvent(new Event('change',{bubbles:true}));};
 const updateEnd=()=>{const start=root.querySelector<HTMLInputElement>('input[name=start]')?.value;if(start&&duration&&duration.value!=='custom')set('end',periodEnd(start,Number(duration.value)));};
 root.querySelectorAll<HTMLElement>('[data-date-time]').forEach(group=>group.addEventListener('change',event=>{
 const target=event.target as HTMLInputElement;if(target.type==='hidden')return;
 const date=group.querySelector<HTMLInputElement>('[data-date]')!.value;
 const hour=group.querySelector<HTMLSelectElement>('[data-hour]')!.value,minute=group.querySelector<HTMLSelectElement>('[data-minute]')!.value;
 const key=group.dataset.dateTime!;if(key==='end'&&duration)duration.value='custom';
 set(key,date?`${date}T${hour}:${minute}`:'');if(key==='start')updateEnd();
 }));
 duration?.addEventListener('change',updateEnd);
}

export function timeZoneField(value:string,p?:Plan){
 const common:[string,string][]=[
  ['America/Chicago','Central Time — Chicago'],
  ['America/New_York','Eastern Time — New York'],
  ['America/Denver','Mountain Time — Denver'],
  ['America/Phoenix','Arizona — Phoenix'],
  ['America/Los_Angeles','Pacific Time — Los Angeles'],
  ['America/Anchorage','Alaska — Anchorage'],
  ['Pacific/Honolulu','Hawaii — Honolulu'],
  ['America/Puerto_Rico','Atlantic Time — Puerto Rico'],
  ['Pacific/Guam','Guam'],['UTC','UTC / Zulu']
 ];
 const supported=(Intl as typeof Intl & {supportedValuesOf?:(key:string)=>string[]}).supportedValuesOf?.('timeZone')??[];
 const others=[...new Set([value,...supported])].filter(zone=>zone&&!common.some(([id])=>id===zone)).sort();
 const option=(id:string,label:string)=>`<option value="${e(id)}" ${id===value?'selected':''}>${e(label)}</option>`;
 return `<label class="field">Time zone<select name="timezone"><optgroup label="Common incident time zones">${common.map(([id,label])=>option(id,label)).join('')}</optgroup>${others.length?`<optgroup label="Other time zones">${others.map(id=>option(id,id.replaceAll('_',' '))).join('')}</optgroup>`:''}</select></label>${p?`<p data-timezone-description role="status">${e(timezoneDescription(p))}</p><button type="button" data-timezone-auto>Use incident location automatically</button>`:''}`;
}
