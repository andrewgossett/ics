import helpData from './fema-help-data.json';
import type {FEMAField,FEMATemplate} from './fema-forms';
let serial=0;
export function attachFieldHelp(root:HTMLElement,field:HTMLElement,label:string,text:string,source?:{url:string;label:string}){
 if(field.matches('input,select,textarea')&&!field.hasAttribute('aria-label'))field.setAttribute('aria-label',label.trim());
 const id='field-help-'+(++serial),button=document.createElement('button'),box=document.createElement('div');
 button.type='button';button.className='field-help-button';button.textContent='ⓘ';button.setAttribute('aria-label','Instructions: '+label);button.setAttribute('aria-controls',id);button.setAttribute('aria-expanded','false');
 box.id=id;box.className='field-help-popover';box.setAttribute('popover','auto');
 const heading=document.createElement('strong'),body=document.createElement('p');heading.textContent=label;body.textContent=text;box.append(heading,body);
 if(source){const a=document.createElement('a');a.href=source.url;a.textContent=source.label;a.target='_blank';a.rel='noopener';box.append(a);}
 const close=document.createElement('button');close.type='button';close.textContent='Close instructions';close.onclick=()=>box.hidePopover();box.append(close);
 button.onclick=event=>{event.preventDefault();event.stopPropagation();box.togglePopover();};box.addEventListener('toggle',()=>button.setAttribute('aria-expanded',String(box.matches(':popover-open'))));
 field.setAttribute('aria-describedby',id);root.append(box);return button;
}
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function femaFieldLabel(t:FEMATemplate,f:FEMAField){
 if(t.id==='206'&&/^NameRow\d+$/.test(f.name))return 'Medical aid station name — row '+f.name.match(/\d+$/)![0];
 return f.label||f.name;
}
export function femaFieldHelp(t:FEMATemplate,f:FEMAField){
 const instructionPages=t.pages.map((p,i)=>({text:p.text,i})).filter(p=>/Block\s+Number\s+Block Title\s+Instructions/i.test(p.text));
 const sections: {number:string;text:string;page:number}[]=(helpData as Record<string,{number:string;text:string;page:number}[]>)[t.id]??[];
 const label=femaFieldLabel(t,f),number=label.match(/^\s*(\d{1,2})[.\s]/)?.[1]??f.name.match(/^\s*(\d{1,2})[.\s]/)?.[1];
 let section=number?sections.find(s=>s.number===number):undefined;
 if(!section){const key=normalize(label).replace(/row\d+.*$/,'').trim();if(key.length>=5){const matches=sections.filter(s=>normalize(s.text).includes(key));if(matches.length===1)section=matches[0];}}
 const generic=/signature|approved|reviewed/i.test(label)?'Complete this approval or signature only through the responsible person. Prefilled details do not constitute approval.':/date|time/i.test(label)?'Enter the applicable date or 24-hour time in the incident time zone. Check whether this field describes the operational period, preparation, or a specific event.':f.kind==='Btn'?'Select this option when it applies to the incident. Refer to the form instructions for the meaning of the surrounding section.':`Enter ${label.replace(/Row\d+.*$/i,'').trim()} for this incident or operational period. Shared incident and roster values populate linked fields automatically. Review the source instructions for this section.`;
 const specific=t.id==='206'&&/^NameRow\d+$/.test(f.name)?'Enter the name of the incident medical aid station (for example, Base Camp Medical), not the name of a patient or staff member.':/incident number/i.test(label)?'Agency-assigned incident tracking identifier, such as a CAD event number. Use the same identifier across forms. Leave blank if none has been assigned; this is not the ICS form number.':undefined;
 return {text:specific??(section?`FEMA block ${section.number}: ${section.text}`:generic),source:{url:t.file+'#page='+((section?.page??instructionPages[0]?.i??0)+1),label:section?'FEMA source instructions':'Open FEMA form instructions'}};
}
