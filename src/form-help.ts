import {attachFieldHelp} from './field-help';
// Plain-language ICS-205 completion guidance. RX/TX follow subscriber programming.
const columns:Record<string,string>={
 'Zone / Group':'Radio programming zone or channel group where the user will find this channel.',
 'Ch #':'Channel position or number as programmed in the radio. This may differ from the row order.',
 'Function':'Purpose of the channel: Command, Tactical, Ground to Air, Staging, Logistics, or Reserve.',
 'Channel name / Trunked talkgroup':'Channel name displayed on the radio, or the trunked system talkgroup assigned for this operational period.',
 'Assignment':'Who will use this channel: an incident position, division, group, branch, or resource. Examples: Division A, Staging Manager, or all command staff. Function describes the purpose; Assignment identifies the users.',
 'RX freq N/W':'Frequency the handheld/mobile radio receives, in MHz. N = narrowband; W = wideband. On a repeater channel, subscriber RX is the repeater output.',
 'RX tone / NAC':'Receive squelch setting: analog CTCSS tone or DCS code, or digital NAC as applicable. Tones do not prevent frequency interference.',
 'TX freq N/W':'Frequency the handheld/mobile radio transmits, in MHz. N = narrowband; W = wideband. On a repeater channel, subscriber TX is the repeater input.',
 'TX tone / NAC':'Transmit access setting: analog CTCSS tone or DCS code, or digital NAC as applicable. Use the required setting for the channel or repeater.',
 'Mode A/D/M':'A = analog; D = digital; M = mixed mode. Defaults come from the selected channel. Change only when the assignment requires a different supported mode.',
 'Remarks':'Add notes specific to this channel assignment, such as monitoring instructions, restrictions, or backup use. General plan instructions belong in Special instructions.'
};
const fields:Record<string,string>={
 name:'Name of the incident covered by this communications plan.',
 prepared:'Date and time this plan was prepared. Use the time zone specified below.',
 start:'Beginning date and time of the operational period covered by this plan.',
 end:'Ending date and time of the operational period covered by this plan.',
 instructions:'Plan-wide communications instructions, such as emergency traffic procedures, monitoring requirements, or channel-change procedures.',
 preparer:'Name of the person preparing the communications plan. Select their ICS position separately; any position may prepare the form.',
 iapPage:'Page number or numbers assigned to this form within the Incident Action Plan.',
 timezone:'Time zone used for the preparation time and operational period, for example America/Chicago.'
};
export function addFormHelp(root:HTMLElement){
 const explain=(el:HTMLElement,text:string)=>{el.title=text;el.setAttribute('aria-description',text);};
 root.querySelectorAll<HTMLElement>('thead th').forEach(th=>{const text=columns[th.textContent??''];if(!text)return;explain(th,text);th.tabIndex=0;th.append(attachFieldHelp(root,th,th.textContent??'Field',text));});
 root.querySelectorAll<HTMLElement>('[name]').forEach(el=>{const text=fields[el.getAttribute('name')??''];if(!text)return;explain(el,text);const label=el.closest('label');if(label){explain(label,text);label.insertBefore(attachFieldHelp(root,el,el.getAttribute('name')??'Field',text),el);}});
 root.querySelectorAll<HTMLElement>('tbody tr').forEach(row=>Array.from(row.children).forEach((cell,i)=>{const text=Object.values(columns)[i];if(!text)return;explain(cell as HTMLElement,text);cell.querySelectorAll<HTMLElement>('input,select,textarea,.channel-cell').forEach(el=>explain(el,text));}));
}
