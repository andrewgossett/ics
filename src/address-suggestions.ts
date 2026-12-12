export interface AddressMatch {matchedAddress:string;coordinates:{x:number;y:number};addressComponents:{state:string}}
export function photonMatches(data:any):AddressMatch[]{
 return (Array.isArray(data?.features)?data.features:[]).flatMap((f:any)=>{
 const p=f.properties??{},xy=f.geometry?.coordinates;
 if(p.countrycode?.toUpperCase()!=='US'||!Array.isArray(xy)||!Number.isFinite(xy[0])||!Number.isFinite(xy[1])||Math.abs(xy[0])>180||Math.abs(xy[1])>90)return [];
 const street=[p.housenumber,p.street].filter(Boolean).join(' ');
 const label=[...new Set([p.name,street,p.city||p.town||p.district,p.state,p.postcode].filter(Boolean))].join(', ');
 if(!label)return [];
 const stateNames='Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming|Puerto Rico|Guam|United States Virgin Islands'.split('|');
 const codes='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR GU VI'.split(' ');
 return [{matchedAddress:label,coordinates:{x:xy[0],y:xy[1]},addressComponents:{state:codes[stateNames.indexOf(p.state)]||''}}];
 }).slice(0,6);
}

const normalized=(text:string)=>text.toLowerCase().replace(/\broad\b/g,'rd').replace(/\bstreet\b/g,'st').replace(/\bavenue\b/g,'ave').replace(/[^a-z0-9]+/g,' ').trim();
/** Never offer a different house number, street, or explicitly typed locality. */
export function relevantAddresses(matches:AddressMatch[],query:string,state:string):AddressMatch[]{
 const words=normalized(query).split(' ').filter(Boolean),seen=new Set<string>();
 return matches.filter(match=>{
  if(state&&match.addressComponents.state!==state)return false;
  const label=normalized(match.matchedAddress),tokens=label.split(' ');
  if(!words.every((word,i)=>/^\d+$/.test(word)?tokens.includes(word):tokens.some(t=>i===words.length-1?t.startsWith(word):t===word)))return false;
  if(seen.has(label))return false;seen.add(label);return true;
 });
}
export function addressSearchQuery(query:string,state:string):string {
 return state&&!new RegExp(`\\b${state}\\b`,'i').test(query)?`${query}, ${state}`:query;
}
