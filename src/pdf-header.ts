import fields205 from '../public/templates/ics205-fields.json';
import type {PDFPageData} from './pdf-import-core';
import type {Plan} from './model';
export const headerKeys=['name','prepared','start','end','preparer','instructions'] as const;
export type PDFHeader=Partial<Record<typeof headerKeys[number],string>>;
export function sourceDate(raw:string){const m=/\b(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/.exec(raw),iso=/\b(\d{4}-\d{2}-\d{2})\b/.exec(raw);const date=iso?.[1]??(m?`${m[3].length===2?'20'+m[3]:m[3]}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`:'');const parsed=new Date(date+'T00:00Z');return date&&Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date?date:'';}
export function sourceTime(raw:string){const m=/\b([01]?\d|2[0-3]):([0-5]\d)\b/.exec(raw)||/\b([01]\d|2[0-3])([0-5]\d)\b/.exec(raw.replace(/\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4}/g,''));return m?m[1].padStart(2,'0')+':'+m[2]:'';}
export function extract205Header(data:PDFPageData,named:boolean):PDFHeader{
 const value=(key:string)=>{if(named)return (data.fields[key]??'').trim();const f=fields205.find(f=>f.name===key);if(!f)return '';const [x,y,x2,y2]=f.rect;return data.text.filter(t=>t.x>=x&&t.x<x2&&t.y>=y&&t.y<y2).sort((a,b)=>Math.abs(b.y-a.y)>2?b.y-a.y:a.x-b.x).map(t=>t.text).join(' ').trim();};
 const prepared=value('2 Date/Time Prepared')||value('DateTime_8'),pd=sourceDate(prepared),pt=sourceTime(prepared);
 const period=(d:string,t:string)=>{const date=sourceDate(value(d)),time=sourceTime(value(t));return date?(date+(time?'T'+time:'')):'';};
 return Object.fromEntries(Object.entries({name:value('1 Incident Name_8'),prepared:pd?pd+(pt?'T'+pt:''):'',start:period('Date From','Time From'),end:period('Date To','Time To'),preparer:value('6 Prepared by Communications Unit Leader Name'),instructions:value('5 Special Instructions')}).filter(([,v])=>v));
}
export function applyPDFHeader(p:Plan,header:PDFHeader){for(const key of headerKeys)if(header[key]!==undefined)p[key]=header[key]!;if(p.start&&p.end&&p.end<p.start)throw Error('Imported operational period ends before it starts. Review the header dates.');}
