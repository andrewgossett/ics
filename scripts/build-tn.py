"""Build a private local catalog from an operator-supplied TN COMM FOG v2.2."""
import json,re,hashlib,pathlib,sys,copy
from decimal import Decimal
import pdfplumber
root=pathlib.Path(__file__).resolve().parents[1]
pdf=pathlib.Path(sys.argv[1]);out=root/'local-data/tn-catalog';out.mkdir(parents=True,exist_ok=True)
sha=hashlib.sha256(pdf.read_bytes()).hexdigest()
with pdfplumber.open(pdf) as d: pages=[{'page':i+1,'text':p.extract_text() or '', 'tables':p.extract_tables()} for i,p in enumerate(d.pages)]
base=json.load(open(root/'public/catalogs/nifog-v2.02.json'))['channels'][0]
records=[];coverage=[]
def clean(x):return re.sub(r'\s+',' ',x or '').strip()
def freq(s):
 m=re.fullmatch(r'(\d+\.\d+)\s*([NW]?)',s)
 return (int(Decimal(m[1])*1000000),m[2]) if m else (None,'')
def add(p,t,r,name,rx=None,tx=None,**kw):
 c=copy.deepcopy(base)
 for k,v in c.items():
  if isinstance(v,str):c[k]=''
  elif isinstance(v,bool):c[k]=False
  elif isinstance(v,list):c[k]=[]
 c.update(id=f'tn-2.2-p{p}-t{t}-r{r}',revision=1,sourceRevision=1,name=name,sourceId='tn-commfog-v2.2',service='Tennessee interoperability',band='HF' if rx and rx<30000000 else 'VHF low' if rx and rx<88000000 else 'VHF' if rx and rx<300000000 else 'UHF' if rx else 'Unknown',rxHz=rx,txHz=tx,inputHz=tx if rx!=tx else None,outputHz=rx if rx!=tx else None,rxBandwidthHz=None,txBandwidthHz=None,configuration='simplex' if rx==tx else 'repeater',classification='assignable',catalogReference=True,verification='verified',authorized=True,reviewer='Operator accepted local TN COMM FOG preload',verifiedAt='2026-12-09',distribution='restricted',sourceRow=f'TN COMM FOG v2.2 / printed p. {p-7} / PDF p. {p} / table {t} / row {r}',original={'sourceChecksum':sha,'pdfPage':p,'printedPage':p-7,'table':t,'row':r,'pageText':pages[p-1]['text']},conditions=pages[p-1]['text'])
 c.update(kw);records.append(c)
for page in pages:
 p=page['page'];before=len(records)
 for ti,table in enumerate(page['tables'],1):
  if p in list(range(14,22))+[23,24]+list(range(26,36))+[37,60,62]:
   for ri,raw in enumerate(table,1):
    row=[clean(next((v for v in raw[i:i+3] if v),'')) for i in range(0,len(raw),3)]
    if p==37:
     if len(row)!=6:continue
     rx,rw=freq(row[1]);tx,tw=freq(row[3]);name=f'{row[0]} {row[5]}';rt,tt=row[2],row[4];mode='';role='Amateur';notes=row[5]
    elif p in [60,62]:
     if len(row)<6:continue
     name=row[0];rx,rw=freq(row[1]);tx,tw=freq(row[3]);rt,tt=row[2],row[4];mode=row[5] if p==60 else '';role='';notes=row[-1]
    elif len(row)==7:
     name=row[0];role=row[1];rx,rw=freq(row[2]);tx,tw=freq(row[4]);rt,tt=row[3],row[5];mode=row[6];notes=''
    elif len(row)==6:
     name=row[0];role='';rx,rw=freq(row[1]);tx,tw=freq(row[3]);rt,tt=row[2],row[4];mode='';notes=row[5]
    else:continue
    if not rx or not tx:continue
    name=re.sub(r'\s+(?:\d+(?:,\d+)*|\*)$','',name)
    if name=='VEMS3403':name='VEMS340'
    if p in [23,24]:name+=' TMAC'+(' Direct' if p==24 else ' Repeater')
    add(p,ti,ri,name,rx,tx,rxWidth=rw,txWidth=tw,rxTone=rt,txTone=tt,mode=mode,roles=role,remarks=notes,service='Amateur radio' if p==37 else 'Tennessee interoperability')
  if p==36:
   for ri,raw in enumerate(table,1):
    row=[clean(next((v for v in raw[i:i+3] if v),'')) for i in range(0,len(raw),3)]
    if len(row)!=6:continue
    f,_=freq(row[0])
    if f:add(p,ti,ri,'TN HF '+row[0],f,f,mode='A',emission=row[3],remarks='Carrier frequency; assigned frequency '+row[1]+' MHz. '+row[5])
  if p in [71,72]:
   for ri,raw in enumerate(table[1:],2):
    for col in range(0,len(raw),3):
     if col+1<len(raw) and clean(raw[col+1]).isdigit():add(p,ti,f'{ri}-{col}',clean(raw[col]),configuration='trunked',system='TACN',talkgroup=clean(raw[col+1]),mode='D',inputHz=None,outputHz=None)
  coverage.append({'table':f'Printed p. {p-7}, table {ti}','status':'reviewed' if len(records)>before else 'pending','notes':'Source tables retained; explicit programming rows extracted. Blank/template/range-only entries are not invented.'})
for c in records:
 if c['name'].endswith('D'):
  b=next((b for b in records if b['name']==c['name'][:-1] and b['rxHz']==c['rxHz']),None)
  if b:c['linkedVariant']=b['id']
source=dict(id='tn-commfog-v2.2',name='Tennessee COMM FOG',edition='Version 2.2 — supplied local copy',checksum=sha,status='operational',distribution='restricted',reviewer='Operator supplied and accepted preload',verifiedAt='2026-12-09',coverage=coverage,history=['Preloaded from operator-supplied PDF locally. Edition is retained as supplied; not asserted current.'])
json.dump(dict(version=1,source=source,channels=records),open(out/'catalog.json','w'),indent=2)
json.dump(pages,open(out/'evidence.json','w'));(out/'source.pdf').write_bytes(pdf.read_bytes())
print('TN records',len(records),'amateur',sum(c['service']=='Amateur radio' for c in records),'talkgroups',sum(c['configuration']=='trunked' for c in records))
