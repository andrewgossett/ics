import {GlobalWorkerOptions,getDocument} from 'pdfjs-dist';
import workerURL from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type {ImportBook} from './importer';
import {checksum} from './storage';
import {extractPDFPage,orderedText,type PDFImport,type PDFText} from './pdf-import-core';
export {rowsToTSV,reviewedTSV} from './pdf-import-core';
export type {PDFImport} from './pdf-import-core';
GlobalWorkerOptions.workerSrc=workerURL;
export async function readPDFImport(bytes:Uint8Array,filename:string):Promise<PDFImport>{
 if(bytes.length>10e6)throw Error('PDF import limit is 10 MB. Split larger PDFs before import.');
 const task=getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:true,disableFontFace:true,stopAtErrors:true});
 try{const doc=await task.promise;if(doc.numPages>50)throw Error('PDF import supports up to 50 pages. Split larger files.');const sheets:ImportBook['sheets']=[],pageText:string[]=[];
  for(let n=1;n<=doc.numPages;n++){const page=await doc.getPage(n),viewport=page.getViewport({scale:1}),content=await page.getTextContent(),annotations=await page.getAnnotations();const text:PDFText[]=content.items.flatMap(item=>'str'in item?[{text:item.str,x:item.transform[4],y:item.transform[5]}]:[]);const fields:Record<string,string>={};for(const a of annotations)if(typeof a.fieldName==='string'&&a.fieldValue!==undefined)fields[a.fieldName]=Array.isArray(a.fieldValue)?a.fieldValue.join(' '):String(a.fieldValue);sheets.push(extractPDFPage({page:n,width:viewport.width,height:viewport.height,rotation:page.rotate,text,fields}));pageText.push(orderedText(text)+'\n\nForm fields:\n'+Object.entries(fields).map(([key,value])=>key+': '+value).join('\n'));page.cleanup();}
  return {filename,checksum:await checksum(bytes),sheets,pageText};
 }catch(error){if((error as Error).name==='PasswordException')throw Error('This PDF is password protected. Import a locally unlocked copy.');throw error;}finally{await task.destroy();}
}
