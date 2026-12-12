import type {SiteResult} from './lookups';
import type {Channel} from './model';
// FCC radio-service keys: DOC-183922A1, DOC-280196A1, DA-06-2618A1;
// FB8 trunking designation: DA-00-2565A1. This describes the license, not live use.
export function licensedOperation(s:Pick<SiteResult,'serviceCode'|'stationClass'>){
 const code=s.serviceCode.trim().toUpperCase();
 if(['YA','YB','YC','YD','YE','YF','YG','YI','YJ','YK','YO','YP','YS','YU','YW','YX','SY','QT'].includes(code)||s.stationClass.trim().toUpperCase()==='FB8')return 'Trunked';
 if(['PW','IG','GB','GE','GF','GI','GJ','GL','GM','GO','GP','GR','GS','GU','GX','IK','SG'].includes(code))return 'Conventional';
 return 'Unknown';
}
export function siteSystem(s:SiteResult,inventory:Channel[]=[]){
 const owner=s.licensee?.name||'';
 const named=/\bTACN\b|Tennessee Advanced Communications? Network/i.test(owner);
 const name=named?'TACN':'';
 const suggestions=[...new Set(inventory.filter(c=>c.configuration==='trunked'&&c.carriers.includes(s.frequencyHz)&&c.system.trim()).map(c=>c.system.trim()))];
 return {operation:licensedOperation(s),name,basis:named?'TACN explicitly named in FCC licensee; site operation unconfirmed':'System not identified in this snapshot',suggestions};
}
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function siteSystemLabel(s:SiteResult){const info=siteSystem(s);return `${info.operation==='Unknown'?'Trunking unknown':info.operation+' (licensed)'} · System: ${info.name||'not identified'}`;}
export function siteSystemHtml(s:SiteResult,inventory:Channel[]=[]){const info=siteSystem(s,inventory);return `<div class="notice"><b>${esc(siteSystemLabel(s))}</b><br><small>FCC service ${esc(s.serviceCode||'unknown')}; station class ${esc(s.stationClass||'unknown')}. ${esc(info.basis)}.</small>${info.name?'<br><a href="https://www.tn.gov/safety/tacn/system-user-guide.html" target="_blank" rel="noopener noreferrer">TACN system guide</a>':''}${info.suggestions.length?`<p>Possible systems from inventory carrier matches: ${esc(info.suggestions.join(', '))}. Frequency match only; site/system association is unconfirmed.</p>`:''}${info.operation==='Trunked'?'<p>A carrier is not a talkgroup. Confirm system/site identifiers, talkgroup and authorized radio access before assigning it.</p>':''}</div>`;}
