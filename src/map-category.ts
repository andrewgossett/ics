import type {Channel} from './model';
import type {SiteResult} from './lookups';
import {licenseService} from './license-service';
export const mapCategories=['Likely interoperability','NIFOG match','TN COMM FOG match','Amateur'] as const;
export const mapCategoryOptions='<option value="">All categories</option>'+mapCategories.map(c=>`<option>${c}</option>`).join('');
export function categoryMatcher(category:string,inventory:Channel[]){
 const frequencies=new Set(inventory.filter(c=>{
  if(category==='NIFOG match')return c.sourceId==='nifog-v2.02';
  if(category==='TN COMM FOG match')return c.sourceId==='tn-commfog-v2.2';
  if(category==='Amateur')return /amateur/i.test(c.service);
  if(category==='Likely interoperability')return !/amateur|FRS|GMRS|MURS|marine|aviation|business/i.test(c.service)&&(/interop|mutual aid/i.test(c.service+' '+c.roles)||(c.sourceId==='nifog-v2.02'&&Number(c.original.printedPage)>=28&&Number(c.original.printedPage)<=59)||(c.sourceId==='tn-commfog-v2.2'&&/interop|mutual aid/i.test(String(c.original.pageText||''))));
  return false;
 }).flatMap(c=>[c.rxHz,c.txHz,...c.carriers]).filter((f):f is number=>f!==null));
 return (s:SiteResult)=>!category||category==='Amateur'&&(licenseService(s.serviceCode)==='Amateur')||frequencies.has(s.frequencyHz);
}
