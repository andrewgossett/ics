import {icsPositions} from './positions';
import type {Plan} from './model';
let serial=0;
export function positionChoices(p:Plan,query=''){
 const all=[...icsPositions,...(p.workbook?.shared?.organization??[]).map(o=>o.role),...(p.workbook?.contacts??[]).map(c=>c.position)];
 const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean),seen=new Set<string>();
 return all.filter(s=>{const key=s.trim().toLowerCase();if(!key||seen.has(key))return false;seen.add(key);return words.every(w=>key.includes(w));});
}
/** Editable combobox: typing saves custom values; the popup supplies standard and incident roles. */
export function bindPositionChoices(root:HTMLElement,p:Plan,selector='[data-w-field="position"],[data-w-field="contactPosition"],[data-org-key="role"]',choices=(query:string)=>positionChoices(p,query),label='ICS position'){
 root.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>(selector).forEach(original=>{
 if(original.dataset.positionSearch)return;
 let input:HTMLInputElement;
 if(original instanceof HTMLTextAreaElement){input=document.createElement('input');for(const a of original.attributes)if(a.name!=='rows')input.setAttribute(a.name,a.value);input.value=original.value;original.replaceWith(input);}else input=original;
 if(!input.hasAttribute('aria-label'))input.setAttribute('aria-label',input.closest('label')?.textContent?.trim()||label);input.dataset.positionSearch='true';input.removeAttribute('list');input.placeholder='Search '+label+' or type your own';input.autocomplete='off';input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');
 const wrapper=document.createElement('span');wrapper.className='position-combobox';input.before(wrapper);wrapper.append(input);
 const toggle=document.createElement('button');toggle.type='button';toggle.textContent='▾';toggle.setAttribute('aria-label','Browse '+label+'s');toggle.disabled=input.matches(':disabled');wrapper.append(toggle);
 const list=document.createElement('div');list.id='position-options-'+(++serial);list.className='position-options';list.setAttribute('popover','auto');list.setAttribute('role','listbox');list.setAttribute('aria-label',label+' suggestions');wrapper.append(list);input.setAttribute('aria-controls',list.id);
 let options:string[]=[],active=-1;
 const close=()=>{list.hidePopover();input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;};
 const choose=(value:string)=>{input.value=value;close();input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));if(input.isConnected)input.focus();};
 const highlight=()=>{list.querySelectorAll<HTMLElement>('[role=option]').forEach((b,i)=>{b.setAttribute('aria-selected',String(i===active));if(i===active){input.setAttribute('aria-activedescendant',b.id);b.scrollIntoView({block:'nearest'});}});};
 const show=(query:string)=>{if(input.matches(':disabled'))return;options=choices(query);active=-1;list.replaceChildren();const hint=document.createElement('p');hint.textContent=options.length?'Type above to filter. Choose an option or keep your custom text.':'No standard match. Your typed text is retained as a custom value.';list.append(hint);options.forEach((value,i)=>{const option=document.createElement('div');option.id=list.id+'-'+i;option.role='option';option.setAttribute('aria-selected','false');option.textContent=value;option.onpointerdown=event=>event.preventDefault();option.onclick=()=>choose(value);list.append(option);});const rect=input.getBoundingClientRect();list.style.cssText=`left:${Math.max(8,Math.min(rect.left,window.innerWidth-330))}px;top:${Math.min(rect.bottom+4,window.innerHeight-210)}px;width:${Math.max(300,Math.min(480,rect.width+30))}px;`;list.showPopover();input.setAttribute('aria-expanded','true');};
 list.addEventListener('toggle',()=>{if(!list.matches(':popover-open')){input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');}});
 toggle.onpointerdown=event=>event.preventDefault();toggle.onclick=()=>list.matches(':popover-open')?close():show('');
 input.addEventListener('input',()=>show(input.value));
 input.addEventListener('keydown',event=>{if(event.key==='Escape'){close();return;}if(event.key==='Tab'){close();return;}if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();if(!list.matches(':popover-open'))show(input.value);if(options.length){active=(active+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;highlight();}}if(event.key==='Enter'&&list.matches(':popover-open')){event.preventDefault();if(active>=0)choose(options[active]);else close();}});
 });
}
