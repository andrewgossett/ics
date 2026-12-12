import {exportFooter} from './export-notice';
import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type {Plan} from './model';
import {iapWeather,selectedIAPItems,type IAPItem} from './iap-model';
import {loadFEMATemplate,type FEMATemplate} from './fema-forms';
import {makeFEMAPDF,wrapFEMA} from './fema-pdf';
import {makePDF,loadPDFAssets,type PDFAssets} from './pdf';
import {makeWorkbookPDF,loadWorkbookAssets,type WorkbookAssets} from './workbook-pdf';
export interface IAPAssets {radio:PDFAssets;workbook:WorkbookAssets;forms:Map<string,{template:FEMATemplate;master:Uint8Array}>}
export async function loadIAPAssets(p:Plan):Promise<IAPAssets>{const [radio,workbook]=await Promise.all([loadPDFAssets(),loadWorkbookAssets()]);const forms=new Map<string,{template:FEMATemplate;master:Uint8Array}>();for(const item of selectedIAPItems(p).filter(x=>x.id.startsWith('form:'))){if(forms.has(item.kind))continue;const template=await loadFEMATemplate(item.kind),response=await fetch(template.file);if(!response.ok)throw Error('Missing IAP form asset: '+item.kind);forms.set(item.kind,{template,master:new Uint8Array(await response.arrayBuffer())});}return {radio,workbook,forms};}
export async function makeIAPPDF(source:Plan,assets:IAPAssets){const p=structuredClone(source),items=selectedIAPItems(p);if(!items.length)throw Error('Select at least one IAP attachment.');p.workbook!.iap={included:items.map(x=>x.id)};const render=async(item:IAPItem,start:number)=>{
 if(item.id.startsWith('form:')){const r=structuredClone(p.workbook!.forms!.find(r=>r.id===item.recordId)!),a=assets.forms.get(item.kind)!;return makeFEMAPDF(p,a.template,r,a.master,assets.radio.font,false,start);}
 if(item.kind==='205'){const copy=structuredClone(p);copy.iapPage=Array.from({length:Math.max(1,Math.ceil(p.rows.length/8))},(_,i)=>String(start+i)).join(',');return makePDF(copy,assets.radio,{kind:'205',draft:true});}
 if(['205A','214','309'].includes(item.kind))return makeWorkbookPDF(p,item.kind.toLowerCase(),assets.workbook,item.recordId,start);
 const out=await PDFDocument.create();out.registerFontkit(fontkit);const font=await out.embedFont(assets.radio.font,{subset:true});let page=out.addPage([612,792]);page.drawText(item.kind==='map'?'IAP — incident map snapshot':'IAP — saved weather snapshot',{x:36,y:755,size:14,font});page.drawText(`${p.name} · OP ${p.periodNumber??1}`.slice(0,95),{x:36,y:733,size:10,font});if(item.kind==='map'){const snapshot=p.workbook!.incidentMap!.snapshot!,im=snapshot.data.startsWith('data:image/png')?await out.embedPng(snapshot.data):await out.embedJpg(snapshot.data),scale=Math.min(540/im.width,640/im.height);page.drawImage(im,{x:36,y:80,width:im.width*scale,height:im.height*scale});page.drawText('Snapshot captured: '+snapshot.capturedAt,{x:36,y:55,size:9,font});}else{let y=708;for(const line of wrapFEMA(iapWeather(p),font,540,9)){if(y<50){page=out.addPage([612,792]);y=750;}page.drawText(line,{x:36,y,size:9,font});y-=13;}}return out.save();
 };
 const output=await PDFDocument.create();output.registerFontkit(fontkit);const font=await output.embedFont(assets.radio.font,{subset:true});const ranges:{label:string;start:number;end:number}[]=[];
 for(const item of items){const start=output.getPageCount()+1,bytes=await render(item,start),doc=await PDFDocument.load(bytes);for(const page of await output.copyPages(doc,doc.getPageIndices()))output.addPage(page);ranges.push({label:item.label,start,end:output.getPageCount()});}
 const total=output.getPageCount();for(const [i,page] of output.getPages().entries()){page.drawRectangle({x:18,y:25,width:page.getWidth()-36,height:10,color:rgb(1,1,1)});page.drawText(exportFooter,{x:20,y:27,size:6,font});page.drawRectangle({x:page.getWidth()-150,y:4,width:140,height:17,color:rgb(1,1,1)});page.drawText(`IAP page ${i+1} of ${total}`,{x:page.getWidth()-145,y:10,size:9,font});}output.setTitle(`IAP — ${p.name} — OP ${p.periodNumber??1}`);return {bytes:await output.save(),ranges};
}
