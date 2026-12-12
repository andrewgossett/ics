import type {FEMATemplate,FEMAField} from './fema-forms';
export const chart201Rect=[37,94,575,678];
export function is201ChartField(t:FEMATemplate,f:FEMAField){return t.id==='201'&&f.page===2&&f.rect[1]>=93&&f.rect[3]<=678;}
