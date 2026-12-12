import {extract205Header} from './pdf-header';
import fields205 from '../public/templates/ics205-fields.json';
import fields217 from '../public/templates/ics217a-fields.json';
import type {ImportBook} from './importer';
export interface PDFText {text:string;x:number;y:number}
export interface PDFPageData {page:number;width:number;height:number;rotation:number;text:PDFText[];fields:Record<string,string>}
export interface PDFImport extends ImportBook {pageText:string[]}
export const pdfColumns=['name','rxMHz','txMHz','rxWidth','txWidth','rxTone','txTone','mode','number','assignment','roles','remarks','configuration','eligible','zone'];
const mapping:Record<string,string>={'Zone Grp':'zone','Channel NameTrunked Radio System Talkgroup':'name','RX Freq N or W':'rxMHz','TX Freq N or W':'txMHz','RX ToneNAC':'rxTone','TX ToneNAC':'txTone','Tx ToneNAC':'txTone','Mode A D or M':'mode','Ch ':'number','Assignment':'assignment','Function':'roles','Remarks':'remarks','Channel Configuration':'configuration','Eligible Users':'eligible'};
export function orderedText(items:PDFText[]):string {return [...items].sort((a,b)=>Math.abs(a.y-b.y)>2?b.y-a.y:a.x-b.x).map(t=>t.text.trim()).filter(Boolean).join(' ');}
export function extractPDFPage(data:PDFPageData):ImportBook['sheets'][number] {
 const joined=data.text.map(t=>t.text).join(' ').replace(/\s+/g,' '),warnings:string[]=['PDF extraction is provisional. Compare every frequency, tone, mode and assignment with the original. Printed frequencies may already be rounded.'];
 const named205=Object.keys(data.fields).some(k=>/^AssignmentRow\d+$/.test(k))&&Object.keys(data.fields).some(k=>/^Ch Row\d+$/.test(k));
 const named217=Object.keys(data.fields).some(k=>/^Eligible UsersRow\d+$/.test(k));
 const title205=/INCIDENT RADIO COMMUNICATIONS PLAN/.test(joined),title217=/COMMUNICATIONS RESOURCE AVAILABILITY WORKSHEET/.test(joined);
 // Static extraction is limited to the pinned FEMA geometry AND header positions.
 // Other layouts retain their text for operator transcription rather than guessed RX/TX columns.
 const anchor=(pattern:RegExp,x:number)=>data.text.some(t=>pattern.test(t.text.trim())&&Math.abs(t.x-x)<8);
 const geometry=data.rotation===0&&Math.abs(data.width-792)<1&&Math.abs(data.height-612)<1;
 const static205=geometry&&title205&&anchor(/^Assignment$/,275)&&anchor(/^RX Freq/,339)&&anchor(/^TX Freq/,438);
 const static217=geometry&&title217&&anchor(/^Eligible Users$/,224)&&anchor(/^RX Freq/,304)&&anchor(/^TX Freq/,454);
 const kind=named205?'205':named217?'217':static205?'205':static217?'217':null;
 const sheet:ImportBook['sheets'][number]={name:`PDF page ${data.page}${kind?' · ICS-'+(kind==='205'?'205':'217A'):''}`,headers:[...pdfColumns],rows:[],warnings,rowOffset:1,rowLocations:[],requiresReview:true};
 if(!kind){warnings.push(data.text.some(t=>t.text.trim())?'Layout not recognized. No channels were inferred. Transcribe rows below using the extracted text and original PDF.':'No extractable text or supported form fields. This may be a scanned PDF. OCR is not included; manually transcribe rows or use a searchable PDF.');return sheet;}
 if(kind==='205')sheet.pdfHeader=extract205Header(data,named205);const fieldMode=kind==='205'?named205:named217;const master=kind==='205'?fields205:fields217;const indexedRows=Object.keys(data.fields).map(k=>Number(/Row(\d+)$/.exec(k)?.[1]??0));const count=fieldMode?Math.max(kind==='205'?8:20,...indexedRows):(kind==='205'?8:20);if(count>1000)throw Error('PDF form has too many indexed rows. Split the source file.');
 for(let i=1;i<=count;i++){
  const row:Record<string,unknown>=Object.fromEntries(pdfColumns.map(k=>[k,'']));
  for(const [prefix,key] of Object.entries(mapping)){
   const fieldName=prefix+'Row'+i,field=master.find(f=>f.name===fieldName);if(fieldMode){if(Object.hasOwn(data.fields,fieldName))row[key]=data.fields[fieldName];}
   else if(field){const [x,y,x2,y2]=field.rect;row[key]=orderedText(data.text.filter(t=>t.x>=x-1&&t.x<x2&&t.y>=y&&t.y<y2));}
  }
  const originalValues={...row};
  for(const key of ['rxMHz','txMHz'] as const){const original=String(row[key]).trim();if(!original)continue;const matched=/^(\d+(?:\.\d{1,6})?)\s*(?:MHz\s*)?([NW])?$/i.exec(original);if(matched){row[key]=matched[1];row[key==='rxMHz'?'rxWidth':'txWidth']=(matched[2]??'').toUpperCase();}else{warnings.push(`Row ${i}: ambiguous ${key} value “${original}”; correct it before staging.`);}}
  if(Object.values(row).some(v=>String(v).trim()))row._pdfOriginal=JSON.stringify({page:data.page,row:i,method:fieldMode?'AcroForm fields':'calibrated text geometry',values:originalValues});
  sheet.rows.push(row);sheet.rowLocations!.push(`PDF page ${data.page} / printed row ${i}`);
 }
 warnings.push(fieldMode?'Read named form-field values. Compare with visible appearances; stale appearances are possible.':'Read text positions from a recognized FEMA layout. Wrapped text and nonstandard revisions require review.');
 return sheet;
}
export function rowsToTSV(rows:Record<string,unknown>[]):string {return [pdfColumns.join('\t'),...rows.map(r=>pdfColumns.map(c=>String(r[c]??'').replace(/[\t\r\n]+/g,' ')).join('\t'))].join('\n');}
export function reviewedTSV(text:string,original:ImportBook['sheets'][number]):ImportBook['sheets'][number]{const lines=text.replace(/\r\n?/g,'\n').split('\n');const headers=lines.shift()!.split('\t').map(h=>h.trim());if(!headers.includes('name')||new Set(headers).size!==headers.length||headers.some(h=>!pdfColumns.includes(h)))throw Error('Keep unique supported column headers, including name. Separate columns with tabs.');if(lines.length>5000)throw Error('Too many import rows.');const rows=lines.map((line,index)=>{const cells=line.split('\t');if(cells.length>headers.length)throw Error(`Row ${index+1} has more cells than headers.`);const row:Record<string,unknown>=Object.fromEntries(headers.map((h,i)=>[h,cells[i]??'']));if(Object.values(row).some(v=>String(v).trim())){row._pdfOriginal=original.rows[index]?JSON.stringify(original.rows[index]):'Manually transcribed from PDF';}return row;});return {...original,headers,rows,requiresReview:false,rowLocations:rows.map((_,i)=>`${original.name} / reviewed row ${i+1}`),warnings:[...original.warnings,'Operator-edited PDF transcription. Original candidate values are preserved per row; source verification is still required.']};}
