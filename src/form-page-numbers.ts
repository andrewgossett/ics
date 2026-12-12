import type {FEMAField,FEMATemplate} from './fema-forms';
export const isAutoPageField=(f:Pick<FEMAField,'name'>)=>/^IAP Page(?:_|$)/i.test(f.name)||/^ICS 209 Page (?:\d+ )?of$/i.test(f.name);
export function printedFormPages(t:FEMATemplate){return t.pages.map((_,i)=>i).filter(i=>t.fields.some(f=>f.page===i));}
export function autoPageValue(t:FEMATemplate,f:FEMAField,start=1,total=printedFormPages(t).length,pages=printedFormPages(t)){if(!isAutoPageField(f))return undefined;return String(/^ICS 209/.test(f.name)?total:start+pages.indexOf(f.page));}
