import {is201ChartField} from './ics201-chart';
import {printedPosition} from './positions';
import {autoPageValue,isAutoPageField} from './form-page-numbers';
import {exportFooter} from './export-notice';
import {orgChartPages,chartContactVisible,type OrgChartPage} from './org-chart-pages';
import {sharedOverflow} from './incident-shared';
import {PDFDocument,PDFName,rgb,degrees,type PDFFont,type PDFPage} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type {Plan} from './model';
import {gpsText} from './coordinates';
import {femaValue,type FEMARecord,type FEMATemplate} from './fema-forms';
export function wrapFEMA(text:string,font:PDFFont,width:number,size:number){const lines:string[]=[];for(const paragraph of text.replace(/\r/g,'').split('\n')){let line='';for(const word of paragraph.split(/\s+/)){if(!word)continue;const candidate=line?line+' '+word:word;if(font.widthOfTextAtSize(candidate,size)<=width){line=candidate;continue;}if(line){lines.push(line);line='';}for(const ch of word){if(line&&font.widthOfTextAtSize(line+ch,size)>width){lines.push(line);line='';}line+=ch;}}lines.push(line);}return lines;}

function drawOrg(page:PDFPage,chart:OrgChartPage,font:PDFFont,x:number,top:number,scale:number,index:number,total:number,contacts:boolean){
 const point=(a:number,b:number)=>({x:x+a*scale,y:top-b*scale});
 const text=(value:string,a:number,b:number,size=12)=>page.drawText(value,{...point(a,b),size:size*scale,font});
 text(`Organization chart ${index+1}/${total} · ${contacts?'Contacts shown':'Contacts hidden'}`,20,22,15);
 for(const n of chart.nodes.slice(1)){const points=n.y>400?[[500,225],[500,250],[n.x-10,250],[n.x-10,n.y+90],[n.x,n.y+90]]:[[500,225],[500,260],[n.x+150,260],[n.x+150,n.y]];for(let i=1;i<points.length;i++)page.drawLine({start:point(points[i-1][0],points[i-1][1]),end:point(points[i][0],points[i][1]),thickness:scale,color:rgb(.35,.45,.48)});}
 for(const n of chart.nodes){page.drawRectangle({...point(n.x,n.y+n.height),width:n.width*scale,height:n.height*scale,borderWidth:.7,color:rgb(.96,.98,.94),borderColor:rgb(.2,.3,.35)});n.lines.slice(0,9).forEach((line,i)=>text(line,n.x+10,n.y+20+i*16));if(n.lines.length>9)text('Full details on chart appendix',n.x+10,n.y+166,11);else if(n.continuation)text(`Department continues on chart page ${n.continuation}`,n.x+10,n.y+166,11);}
 chart.details?.forEach((line,i)=>text(line,30,60+i*18,13));text(chart.title.slice(0,110),20,740,13);
}

export async function makeFEMAPDF(p:Plan,t:FEMATemplate,r:FEMARecord,master:Uint8Array,fontBytes:Uint8Array,includeInstructions=false,iapStart=1){
 const source=await PDFDocument.load(master),out=await PDFDocument.create();out.registerFontkit(fontkit);const font=await out.embedFont(fontBytes,{subset:true});source.getPages().forEach(page=>page.node.delete(PDFName.of('Annots')));source.catalog.delete(PDFName.of('AcroForm'));
 const pageNumbers=t.pages.map((_,i)=>i).filter(i=>includeInstructions||t.fields.some(f=>f.page===i));const overflow:{label:string;value:string}[]=sharedOverflow(p,t,r);
 const outputPageNumbers:number[]=[];
 for(const index of pageNumbers){const [page]=await out.copyPages(source,[index]);outputPageNumbers.push(index);out.addPage(page);
  for(const f of t.fields.filter(f=>f.page===index)){if(isAutoPageField(f))continue;if(is201ChartField(t,f)){const value=r.values[f.name];if(value?.trim()&&(f.name.startsWith('9 Current Organization')||!p.workbook?.shared?.organization.length))overflow.push({label:'Saved organization entry · '+f.label,value});continue;}const raw=femaValue(p,t,r,f),value=/position|title/i.test(f.name+' '+f.label)?printedPosition(raw):raw;if(/MapSketch|Map\/Sketch/i.test(f.name+' '+f.label)&&(r.images?.some(i=>i.page===index)||t.id==='201'&&index===0&&p.workbook?.incidentMap?.snapshot)){if(value)overflow.push({label:'Map / sketch notes',value});continue;}if(!value||f.kind==='Sig')continue;const [x,y,x2,y2]=f.rect,rotation=f.rotation??0,w=(rotation%180?y2-y:x2-x)-4,h=(rotation%180?x2-x:y2-y)-3;if(w<1||h<1)continue;
   if(f.kind==='Btn'){if(value!=='Off'&&(f.states.includes(value)||value==='Yes'&&f.states.length===1))page.drawText('X',{x:x+2,y:y+Math.max(1,(h-9)/2),size:Math.min(11,h),font});continue;}
   let size=9,lines=wrapFEMA(value,font,w,size);while(size>6&&lines.length*size*1.15>h){size-=.5;lines=wrapFEMA(value,font,w,size);}let count=Math.max(1,Math.floor(h/(size*1.15)));if(lines.length>count){overflow.push({label:`Page ${index+1} — ${f.label}`,value});lines=lines.slice(0,Math.max(0,count-1));lines.push('[See continuation]');}
   lines.forEach((line,i)=>page.drawText(line,{x:rotation===90?x+size+1+i*size*1.15:rotation===270?x2-size-1-i*size*1.15:x+2,y:rotation===90?y+2:rotation===270?y2-2:y2-size-1-i*size*1.15,size,font,rotate:degrees(rotation)}));
  }
  if(t.id==='201'&&index===2){
   // The FEMA preprinted chart extends above the free-text field. Clear the whole block interior.
   page.drawRectangle({x:37,y:94,width:538,height:584,color:rgb(1,1,1)});
   const charts=orgChartPages(p);if(charts.length)drawOrg(page,charts[0],font,38,660,.535,0,charts.length,chartContactVisible(p));
  }
  const mapField=t.fields.find(f=>f.page===index&&/MapSketch|Map\/Sketch/i.test(f.name+' '+f.label));const picture=r.images?.find(i=>i.page===index)??(t.id==='201'&&index===0?p.workbook?.incidentMap?.snapshot:undefined);
  if(picture&&mapField){const embedded=picture.data.startsWith('data:image/png')?await out.embedPng(picture.data):await out.embedJpg(picture.data);const [x,y,x2,y2]=mapField.rect,scale=Math.min((x2-x-4)/embedded.width,(y2-y-4)/embedded.height);page.drawImage(embedded,{x:x+2,y:y+2,width:embedded.width*scale,height:embedded.height*scale});}
  if(t.id==='201'&&index===2){const charts=orgChartPages(p);for(let i=1;i<charts.length;i++){const continuation=out.addPage([792,612]);outputPageNumbers.push(-1);continuation.drawText(`ICS 201 · ${p.name.slice(0,75)} · Organization continuation`,{x:26,y:598,size:9,font});drawOrg(continuation,charts[i],font,26,580,.74,i,charts.length,chartContactVisible(p));}}
 }
 if(r.notes)overflow.push({label:'Additional form notes',value:r.notes});
 // Attach images for forms without a map field on that page on their own labeled sheet.
 for(const picture of r.images??[])if(!t.fields.some(f=>f.page===picture.page&&/MapSketch|Map\/Sketch/i.test(f.name+' '+f.label))){const page=out.addPage([612,792]);page.drawText(`ICS ${t.id} · ${p.name} · attachment to page ${picture.page+1}`,{x:36,y:755,size:10,font});const im=picture.data.startsWith('data:image/png')?await out.embedPng(picture.data):await out.embedJpg(picture.data),scale=Math.min(540/im.width,680/im.height);page.drawImage(im,{x:36,y:50,width:im.width*scale,height:im.height*scale});}
 let continuation:ReturnType<PDFDocument['addPage']>|undefined,y=0;
 const next=()=>{continuation=out.addPage([612,792]);y=750;continuation.drawText(`ICS ${t.id} · ${p.name} · continuation`,{x:36,y,size:12,font});y-=24;};
 for(const block of overflow){if(!continuation||y<100)next();for(const line of wrapFEMA(block.label+'\n'+block.value,font,540,9)){if(y<50)next();continuation!.drawText(line,{x:36,y,size:9,font});y-=12;}y-=15;}
 // Metadata is separate from official fields; no signatures or approval are inferred.
 // Fill page fields only after overflow and attachments establish the final count.
 for(const f of t.fields.filter(isAutoPageField)){const index=outputPageNumbers.indexOf(f.page);if(index<0)continue;const page=out.getPage(index),[x,y,x2,y2]=f.rect;page.drawRectangle({x:x+1,y:y+1,width:x2-x-2,height:y2-y-2,color:rgb(1,1,1)});page.drawText(autoPageValue(t,f,iapStart,out.getPageCount(),outputPageNumbers)!,{x:x+2,y:y2-10,size:8,font});}
 for(const [i,page] of out.getPages().entries()){const text=`${p.workflow==='locked'?'LOCKED DRAFT':'DRAFT'} | OP ${p.periodNumber??1} | ${p.timezone} | Page ${iapStart+i}${iapStart===1?` of ${out.getPageCount()}`:''}`;page.drawText(text,{x:20,y:10,size:6,font,color:rgb(.25,.25,.25)});page.drawText(`${p.name} | ${p.start.replace('T',' ')} to ${p.end.replace('T',' ')}`.slice(0,150),{x:20,y:18,size:5,font});if(gpsText(p.lookupLocation))page.drawText(gpsText(p.lookupLocation),{x:20,y:3,size:5,font});}
 for(const page of out.getPages())page.drawText(exportFooter,{x:20,y:27,size:6,font});
 out.setTitle(`ICS ${t.id} — ${p.name} — ${r.title||t.title}`);out.setSubject('FEMA form draft. Approval and signatures are not supplied by ICS Workbook.');return out.save();
}

export async function makeOrgChartPDF(p:Plan,fontBytes:Uint8Array){const out=await PDFDocument.create();out.registerFontkit(fontkit);const font=await out.embedFont(fontBytes,{subset:true}),charts=orgChartPages(p);if(!charts.length)throw Error('Add organization positions first.');charts.forEach((chart,i)=>{const page=out.addPage([792,612]);page.drawText(`${p.name.slice(0,90)} · OP ${p.periodNumber??1}`,{x:26,y:598,size:9,font});drawOrg(page,chart,font,26,580,.74,i,charts.length,chartContactVisible(p));page.drawText(exportFooter,{x:20,y:12,size:6,font});});return out.save();}
