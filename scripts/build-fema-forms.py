from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urljoin,unquote,quote
import re,json,hashlib,concurrent.futures,subprocess
from pypdf import PdfReader
ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'public/fema-forms';BASE='https://training.fema.gov/emiweb/is/icsresource/icsforms/'
html=(ROOT/'tmp/fema/index.html').read_text(); links=re.findall(r'href=["\']([^"\']+\.pdf)["\']',html,re.I);items={}
for link in links:
 name=unquote(link.split('/')[-1]);m=re.search(r'ics form (\d+[a-z]*(?:-\d+)?)\s*[, ]',name,re.I)
 if not m:continue
 key=m[1].upper()
 if key in ['205','205A','214','217A']:continue
 if key in items and 'v3.1' not in name:continue
 items[key]=(quote(urljoin(BASE,link),safe=':/%'),name)
def build(item):
 key,(url,name)=item;p=OUT/(key.lower()+'.pdf')
 if not p.exists():subprocess.run(['curl','-sSL','--fail',url,'-o',str(p)],check=True)
 reader=PdfReader(p);fields=[];pages=[]
 for i,page in enumerate(reader.pages):
  pages.append({'width':float(page.mediabox.width),'height':float(page.mediabox.height),'rotation':int(page.get('/Rotate',0)),'text':page.extract_text()})
  for a in page.get('/Annots',[]):
   w=a.get_object()
   if w.get('/Subtype')!='/Widget':continue
   lineage=[w];v=w
   while '/Parent' in v:v=v['/Parent'].get_object();lineage.insert(0,v)
   fname='.'.join(str(x['/T']) for x in lineage if '/T' in x)
   def inherited(k,default=None):return next((x[k] for x in reversed(lineage) if k in x),default)
   kind=str(inherited('/FT','/Tx'));flags=int(inherited('/Ff',0)); options=inherited('/Opt',[])
   ap=w.get('/AP',{}).get('/N',{})
   states=[str(k)[1:] for k in ap.keys() if str(k)!='/Off'] if hasattr(ap,'keys') else []
   fields.append({'name':fname,'label':str(inherited('/TU',fname)),'page':i,'rect':[float(v) for v in w['/Rect']],'rotation':int(w.get('/MK',{}).get('/R',0)),'kind':kind[1:],'flags':flags,'options':[str(x[1] if isinstance(x,list) else x) for x in options],'states':states,'maxLength':int(inherited('/MaxLen',0))})
 # The official 201 has four misnamed organization widgets; align names with printed boxes.
 if key=='201':
  fixes={'Planning Section Chief_2':('Operations Section Chief_2','Operations Section Chief'),'Operations Section Chief_2':('Planning Section Chief_2','Planning Section Chief'),'FinanceAdministration Section Chief':('Logistics Section Chief','Logistics Section Chief'),'Logistics Section Chief':('FinanceAdministration Section Chief','Finance/Administration Section Chief')}
  for field in fields:
   if field['page']==2 and field['name'] in fixes:field['name'],field['label']=fixes[field['name']]
 title=re.sub(r'^ics form [\w-]+,?\s*','',name,flags=re.I);title=re.sub(r'\s*\(v[^)]*\)\.pdf$|\.pdf$','',title,flags=re.I)
 result={'id':key,'title':title,'url':url,'file':'/fema-forms/'+key.lower()+'.pdf','sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'pages':pages,'fields':fields}
 (OUT/(key.lower()+'.json')).write_text(json.dumps(result,indent=2));print(key,len(pages),'pages',len(fields),'widgets')
 return {k:result[k] for k in ['id','title','url','file','sha256']}|{'pageCount':len(pages),'fieldCount':len(fields)}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:manifest=list(pool.map(build,items.items()))
manifest.sort(key=lambda x:(int(re.match(r'\d+',x['id'])[0]),x['id']))
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2))
