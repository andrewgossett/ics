import * as XLSX from 'xlsx';
import {parseHz,uid,type Plan} from './model';
import {states,type SiteResult,type SavedLookup} from './lookups';
export const repeaterHeaders=['Channel name','Output MHz','Input MHz','Latitude','Longitude','State','Call sign','Licensee','Contact name','Phone','Email','Contact address','Service code','Mode','TX tone / NAC','Source URL','Checked date','Notes'];
export const repeaterTemplateCSV=repeaterHeaders.join(',')+'\r\n';
const key=(v:unknown)=>String(v??'').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases:Record<string,string[]>={channelname:['channel','name'],outputmhz:['frequency','frequencymhz','txmhz','outputfrequency','outputtransmitmhz'],inputmhz:['inputfrequency'],latitude:['lat','gpslatitude'],longitude:['lon','lng','gpslongitude'],licensee:['licenseename'],contactname:['contact','licensecontact'],phone:['contactphone'],email:['contactemail']};
export interface RepeaterStage {rows:SiteResult[];errors:string[];warnings:string[]}
export function stageRepeaters(matrix:unknown[][],filename:string):RepeaterStage{
 const rows:SiteResult[]=[],errors:string[]=[],warnings:string[]=[];const headers=(matrix[0]??[]).map(key);
 const col=(label:string)=>headers.findIndex(h=>h===key(label)||(aliases[key(label)]??[]).includes(h));
 for(const label of ['Channel name','Output MHz','Latitude','Longitude'])if(col(label)<0)errors.push('Missing required column: '+label);
 if(errors.length)return {rows,errors,warnings};
 if(matrix.length>501)return {rows,errors:['Maximum 500 spreadsheet rows per import.'],warnings};
 const seen=new Set<string>();
 for(const [index,row]of matrix.slice(1).entries()){
  if(row.every(v=>String(v??'').trim()===''))continue;
  const v=(label:string)=>String(row[col(label)]??'').trim(),at=`Row ${index+2}`;
  try{
   const channel=v('Channel name'),frequencyHz=parseHz(v('Output MHz')),lat=v('Latitude'),lon=v('Longitude'),latitude=Number(lat),longitude=Number(lon),state=v('State').toUpperCase(),mode=v('Mode').toUpperCase();
   if(!channel||!frequencyHz)throw Error('Channel name and output MHz are required.');
   if(!lat||!lon||!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>85.05112878||Math.abs(longitude)>180)throw Error('Enter valid decimal latitude/longitude (west longitude is negative).');
   if(state&&!states.includes(state))throw Error('State must be a two-letter US state code.');
   if(!['','A','D','M'].includes(mode))throw Error('Mode must be A, D, M or blank.');
   const inputHz=parseHz(v('Input MHz'));const url=v('Source URL');if(url&&new URL(url).protocol!=='https:')throw Error('Source URL must use HTTPS.');
   const checked=v('Checked date');if(checked&&!/^\d{4}-\d{2}-\d{2}$/.test(checked))throw Error('Checked date must be YYYY-MM-DD.');
   const identity=[channel,frequencyHz,latitude,longitude].join('|');if(seen.has(identity)){warnings.push(at+': duplicate row skipped.');continue;}seen.add(identity);
   const service=v('Service code').toUpperCase();if(service&&!/^[A-Z0-9]{2}$/.test(service))throw Error('Service code must be two characters, e.g. PW, IG, HA or ZA.');
   rows.push({id:uid(),frequencyHz,callSign:v('Call sign')||channel,licenseId:'',licenseStatus:'Unverified local import',serviceCode:service,expires:'',siteType:'F',location:channel+(v('Notes')?' · '+v('Notes'):''),state,latitude,longitude,area:'',radiusKm:'',stationClass:'FB2',powerWatts:'',erpWatts:'',licensee:{name:v('Licensee'),phone:'',email:'',address:''},contact:{name:v('Contact name'),phone:v('Phone'),email:v('Email'),address:v('Contact address')},source:'Local spreadsheet import: '+filename,sourceUrl:url,activity:`User-supplied repeater; activity and access unconfirmed.${checked?' Checked '+checked+'.':''} ${v('Notes')}`,...(inputHz?{directory:{inputHz,mode,txTone:v('TX tone / NAC'),notes:v('Notes'),raw:{channelName:channel}}}:{})});
   if(!inputHz&&(mode||v('TX tone / NAC')))warnings.push(at+': input frequency missing; mode/tone retained in source spreadsheet, not applied as subscriber programming.');
  }catch(e){errors.push(at+': '+String(e).replace(/^Error: /,''));}
 }
 if(!rows.length&&!errors.length)errors.push('No repeater rows found. Add data below the template header.');
 return {rows,errors,warnings};
}
export function readRepeaterSpreadsheet(bytes:Uint8Array,name:string){if(bytes.length>10e6)throw Error('Import limit is 10 MB.');const book=XLSX.read(bytes,{type:'array',cellDates:false,sheetRows:502});const sheet=book.Sheets[book.SheetNames[0]];if(Object.values(sheet).some((c:any)=>c?.f))throw Error('Replace spreadsheet formulas with values before importing.');return stageRepeaters(XLSX.utils.sheet_to_json<unknown[]>(sheet,{header:1,defval:'',raw:false}),name);}
export function saveImportedRepeaters(p:Plan,rows:SiteResult[]){
 const existing=p.lookups?.find(x=>x.channelId==='local-repeater-sites');const result=[...(existing?.results??[])];let added=0;
 for(const row of rows){if(result.some(s=>s.frequencyHz===row.frequencyHz&&s.latitude===row.latitude&&s.longitude===row.longitude&&s.callSign===row.callSign))continue;result.push(row);added++;}
 if(result.length>500)throw Error('This incident can store 500 local repeater rows. Remove unused entries before adding more.');
 const saved:SavedLookup={channelId:'local-repeater-sites',channelName:'Local repeater map entries',frequencies:[],savedAt:new Date().toISOString(),sourceDate:'User-supplied data; see each row for source and checked date',query:p.lookupLocation??{address:'',state:'',latitude:null,longitude:null,radiusMiles:50},results:result,total:result.length,notes:existing?.notes??''};
 if(!existing&&(p.lookups?.length??0)>=200)throw Error('Saved lookup limit reached. Back up and remove unused snapshots first.');
 p.lookups=[...(p.lookups??[]).filter(x=>x.channelId!==saved.channelId),saved];return added;
}
