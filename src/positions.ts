export const icsPositions=[
 'COML (Communications Unit Leader)','COMT (Incident Communications Technician)',
 'Incident Commander','Deputy Incident Commander','Unified Command member','Area Commander','Deputy Area Commander','Assistant Area Commander — Planning','Assistant Area Commander — Logistics',
 'Public Information Officer','Safety Officer','Liaison Officer','Assistant Public Information Officer','Assistant Safety Officer','Assistant Liaison Officer','Agency Representative',
 'Operations Section Chief','Deputy Operations Section Chief','Planning Section Chief','Deputy Planning Section Chief','Logistics Section Chief','Deputy Logistics Section Chief','Finance / Administration Section Chief','Deputy Finance / Administration Section Chief','Intelligence / Investigations Section Chief','Deputy Intelligence / Investigations Section Chief',
 'Branch Director','Deputy Branch Director','Division Supervisor','Group Supervisor','Strike Team Leader','Resource Team Leader','Task Force Leader','Single Resource Boss / Leader','Staging Area Manager',
 'Air Operations Branch Director','Air Tactical Group Supervisor','Air Support Group Supervisor','Helibase Manager','Helispot Manager','Fixed-Wing Base Manager',
 'Resources Unit Leader','Situation Unit Leader','Documentation Unit Leader','Demobilization Unit Leader','Technical Specialist','Check-In / Status Recorder','Status / Check-In Recorder','Display Processor','Field Observer',
 'Service Branch Director','Support Branch Director','Medical Unit Leader','Food Unit Leader','Supply Unit Leader','Facilities Unit Leader','Ground Support Unit Leader','Ordering Manager','Receiving and Distribution Manager','Security Manager','Base Manager','Camp Manager','Equipment Manager',
 'Time Unit Leader','Procurement Unit Leader','Compensation / Claims Unit Leader','Cost Unit Leader','Personnel Time Recorder','Equipment Time Recorder','Compensation for Injury Specialist','Claims Specialist',
 'Investigative Operations Group Supervisor','Intelligence Group Supervisor','Forensic Group Supervisor','Missing Persons Group Supervisor','Investigative Support Group Supervisor',
 'COMC — Communications Coordinator','INCM — Incident Communications Center Manager','RADO — Radio Operator','INTD — Incident Tactical Dispatcher','AUXC — Auxiliary Communicator','ICT Branch Director','ITSL — Information Technology Service Unit Leader','ITSS — Incident Technology Support Specialist','HELP — Unified Help Desk Manager','Cybersecurity Unit Leader',
];
const e=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function positionPicker(value=''){const custom=!!value&&!icsPositions.includes(value);return `<label class="field">Preparer ICS position<select name="preparerPositionChoice"><option value="">Select position</option>${icsPositions.map(p=>`<option value="${e(p)}" ${p===value?'selected':''}>${e(p)}</option>`).join('')}<option value="custom" ${custom?'selected':''}>Other / enter position</option></select></label><label class="field" id="custom-preparer-position" ${custom?'':'hidden'}>Custom position<input name="preparerPosition" value="${custom?e(value):''}" placeholder="Enter any ICS or agency position"></label>`;}

export function cleanPosition(value:string){return value.replace(/^COML\s*[—–-]\s*Communications Unit Leader$/i,'COML (Communications Unit Leader)').replace(/^COMT\s*[—–-]\s*Incident Communications Technician$/i,'COMT (Incident Communications Technician)');}

/** Use a standard code only for exact catalog titles; never truncate custom duties. */
export function printedPosition(value:string){const normalized=cleanPosition(value);const known=icsPositions.find(p=>p.toLowerCase()===normalized.toLowerCase());return known?.match(/^([A-Z]{3,5}) (?:\(|—)/)?.[1]??value;}
