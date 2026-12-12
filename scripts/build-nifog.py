"""Reproducible reference extraction. Every row remains unverified and inactive.
Requires the public NIFOG v2.02 PDF; never reads private Tennessee data.
"""
import json,re,hashlib,pathlib
from decimal import Decimal
import pdfplumber
from pypdf import PdfReader
ROOT=pathlib.Path(__file__).resolve().parents[1]
PDF=ROOT/'local-data/nifog-v2.02.pdf'
OUT=ROOT/'public/catalogs';OUT.mkdir(exist_ok=True)
sha=hashlib.sha256(PDF.read_bytes()).hexdigest()
texts=[p.extract_text() for p in PdfReader(PDF).pages]
with pdfplumber.open(PDF) as doc: tables={i+1:p.extract_tables() for i,p in enumerate(doc.pages)}
records=[];coverage=[];handled=set()
def clean(v):return re.sub(r'\s+',' ',str(v or '')).strip()
def hz(v,unit='MHz'):
 s=clean(v)
 if not re.fullmatch(r'\d+(?:\.\d+)?',s):return None
 n=Decimal(s)*(1000 if unit=='kHz' else 1000000)
 return int(n) if n==int(n) and n>0 else None
def band(f):return 'Unknown' if f is None else 'HF' if f<30000000 else 'VHF low' if f<88000000 else 'VHF' if f<300000000 else 'UHF' if f<1000000000 else 'SHF'
def add(p,t,r,name,rx=None,tx=None,raw=None,**kw):
 ident=f'nifog-2.02-p{p}-t{t}-r{r}-'+hashlib.sha256(str(name).encode()).hexdigest()[:8]
 row=dict(id=ident,revision=1,name=clean(name),aliases=[],service='NIFOG reference',band=band(rx or tx),configuration='simplex' if rx==tx else 'repeater',classification='assignable',rxHz=rx,txHz=tx,inputHz=None,outputHz=None,rxBandwidthHz=None,txBandwidthHz=None,rxWidth='',txWidth='',rxTone='',txTone='',emission='',modulation='',colorCode='',slot='',mode='',roles='',eligible='',geography='',site='',start='',end='',system='',talkgroup='',carriers=[],linkedVariant='',critical=False,active=False,catalogReference=True,verification='unresolved',authorized=False,reviewer='',verifiedAt='',sourceId='nifog-v2.02',sourceRevision=1,sourceRow=f'NIFOG v2.02 / printed p. {p} / PDF p. {p+7} / table {t} / row {r}',original={'cells':raw,'pageText':texts[p+6],'pdfPage':p+7,'printedPage':p,'table':t,'row':r,'sourceChecksum':sha},conditions=f'Reference only; verify source values, service eligibility, licensing, coordination, geography and power before operational use. See NIFOG printed page {p} and applicable introductory conditions, pp. 1–27. Listing does not establish a nearby active transmitter.',remarks='',distribution='public')
 row.update(kw)
 records.append(row);return row
# Tables with explicit subscriber RX/TX columns, including all nationwide mutual aid,
# federal, MED, air-ground, deployable RF carriers and SAR command variants.
for p in range(28,117):
 for ti,table in enumerate(tables[p+7],1):
  headers=None;index=-1
  for ri,row in enumerate(table):
   norm=[clean(v) for v in row]
   if any('Mobile RX' in v and 'Freq' in v for v in norm) and any('Mobile TX' in v and 'Freq' in v for v in norm):headers=norm;index=ri;break
  if not headers:continue
  cols={key:next((i for i,v in enumerate(headers) if re.search(pattern,v)),None) for key,pattern in {'name':'Channel Name','rx':'Mobile RX.*Freq','tx':'Mobile TX.*Freq','rxt':'Mobile RX.*(?:CTCSS|NAC)','txt':'Mobile TX.*(?:CTCSS|NAC)'}.items()}
  lastrole='';lasttone={'rxt':'','txt':''};count=0
  for ri,row in enumerate(table[index+1:],index+2):
   val=lambda k:clean(row[cols[k]]) if cols[k] is not None and cols[k]<len(row) else ''
   rx,tx=hz(val('rx')),hz(val('tx'))
   if rx is None or tx is None or not val('name'):continue
   role=clean(row[0]);lastrole=role or lastrole
   tones={}
   for k in ['rxt','txt']:
    v=val(k)
    if v in ['“ ”','" "','〃']:v=lasttone[k]
    if v:lasttone[k]=v
    tones[k]=v
   page=texts[p+6];digital=any('$' in v for v in tones.values());analog='Analog' in role or ('11K0F3E' in page and not digital) or ('16K0F3E' in page and not digital and p!=63)
   emission='8K10F1E' if digital and '8K10F1E' in page else '11K0F3E' if analog and '11K0F3E' in page else '16K0F3E' if analog and '16K0F3E' in page else ''
   bw={'8K10F1E':8100,'11K0F3E':11000,'16K0F3E':16000}.get(emission)
   c=add(p,ti,ri,val('name'),rx,tx,row,roles=lastrole,rxTone=tones['rxt'],txTone=tones['txt'],mode='D' if digital else 'A' if analog else '',emission=emission,rxBandwidthHz=bw,txBandwidthHz=bw,rxWidth='W' if bw==16000 else 'N' if bw else '',txWidth='W' if bw==16000 else 'N' if bw else '')
   # Physical legs follow explicit mobile programming; installed site remains unknown.
   if rx!=tx:c.update(inputHz=tx,outputHz=rx)
   if p==54:c.update(name='Deployable RF '+val('name'),system='$101 / WACN $BF7CC',classification='unresolved')
   count+=1
  coverage.append(dict(table=f'Printed p. {p}, table {ti}: mobile RX/TX channel table',status='pending',notes=f'{count} channel rows extracted; source values and operating conditions require reviewer verification. Raw table preserved.'));handled.add((p,ti))
# Deployable talkgroups remain distinct from physical carrier records.
for p in range(55,59):
 for ti,table in enumerate(tables[p+7],1):
  for ri,row in enumerate(table,1):
   if len(row)>=5 and clean(row[0]).isdigit() and clean(row[3]).isdigit():add(p,ti,ri,row[1],raw=row,configuration='trunked',system='$101 / WACN $BF7CC',talkgroup=clean(row[3]),eligible=clean(row[2]),mode='D',classification='assignable')
  handled.add((p,ti))
# Marine table is ship TX then ship RX (opposite the preceding mobile tables).
for p in range(89,94):
 for ti,table in enumerate(tables[p+7],1):
  last=None
  for ri,row in enumerate(table,1):
   if len(row)!=4:continue
   tx,rx=hz(row[1]),hz(row[2]);name=clean(row[0])
   if name and (tx or rx):
    last=add(p,ti,ri,'Marine '+name,rx,tx,row,service='Marine',roles=clean(row[3]),mode='A',emission='16K0F3E',rxBandwidthHz=16000,txBandwidthHz=16000,rxWidth='W',txWidth='W',configuration='simplex' if rx==tx else 'receiver' if tx is None else 'repeater',classification='receive-only' if tx is None else 'assignable')
   elif last and not any(clean(v) for v in row[:3]) and clean(row[3]):last['roles']+=' '+clean(row[3]);last['original'].setdefault('continuations',[]).append(row)
   if last and re.search(r'AIS|digital selective',last['roles'],re.I):last.update(mode='D',modulation='AIS' if 'AIS' in last['roles'] else 'DSC',emission='',rxBandwidthHz=None,txBandwidthHz=None,rxWidth='',txWidth='')
  handled.add((p,ti))
# Personal-service tables. GMRS main channels include BOTH simplex and repeater variants.
for p,label in [(113,'MURS'),(114,'CB'),(115,'FRS'),(116,'GMRS')]:
 for ti,table in enumerate(tables[p+7],1):
  for ri,row in enumerate(table,1):
   for col in range(0,len(row)-1,2):
    number=clean(row[col]).rstrip('*');f=hz(row[col+1])
    if not number.isdigit() or not f:continue
    mode='A' if label=='FRS' else '';bw=12500 if label=='FRS' else None
    add(p,ti,f'{ri}.{col}',label+' '+number,f,f,row,service=label,mode=mode,rxBandwidthHz=bw,txBandwidthHz=bw,rxWidth='N' if bw else '',txWidth='N' if bw else '')
    if label=='GMRS' and col==4 and len(row)>6 and hz(row[6]):add(p,ti,f'{ri}.{col}.R',label+' '+number+' repeater',f,hz(row[6]),row,service=label,inputHz=hz(row[6]),outputHz=f)
  handled.add((p,ti))
# Receive-only references are NOT automatically included as local active receivers.
for ri,f in enumerate(tables[44][0][1],1):
 if hz(f):add(37,1,ri,'NOAA Weather '+clean(f),hz(f),None,[f],service='Weather',configuration='receiver',classification='receive-only')
handled.add((37,1))
for ti,table in enumerate(tables[105],1):
 for ri,row in enumerate(table,1):
  for col,v in enumerate(row):
   if hz(v):add(98,ti,f'{ri}.{col}',f'{["WWV","WWVH","CHU"][col]} {clean(v)} MHz',hz(v),None,row,service='Time / frequency standard',configuration='receiver',classification='receive-only')
 handled.add((98,ti))
# HF disaster / long-distance: kHz carrier frequencies, distinct eligibility annotations retained.
for p in [99,100]:
 for ti,table in enumerate(tables[p+7],1):
  for ri,row in enumerate(table,1):
   for col in range(0,len(row)-1,2):
    f=hz(row[col],'kHz')
    if f:add(p,ti,f'{ri}.{col}',('HF Disaster ' if p==99 else 'HF Long Distance ')+clean(row[col])+' kHz',f,f,row,service='HF',mode='A',modulation='USB',emission='2K80J3E',roles=clean(row[col+1]))
  handled.add((p,ti))
# Aviation's three explicitly listed nationwide references.
for ti,table in enumerate(tables[86],1):
 for ri,row in enumerate(table,1):
  nums=[v for v in row if hz(v)]
  if len(nums)==1:
   f=hz(nums[0]);role=' '.join(clean(v) for v in row if v and not hz(v));add(79,ti,ri,'Aviation '+clean(nums[0]),f,f,row,service='Aviation',mode='A',modulation='AM',roles=role)
 handled.add((79,ti))
# Distress table explicitly labels units within each cell.
for ti,table in enumerate(tables[108],1):
 for ri,row in enumerate(table,1):
  for col,v in enumerate(row):
   m=re.match(r'([\d.]+)\s*(kHz|MHz)',clean(v))
   if m:
    f=hz(m[1],m[2]);add(101,ti,f'{ri}.{col}',('Maritime DSC ' if col==0 else 'Maritime distress voice ')+m[1]+' '+m[2],f,None,row,service='Maritime distress',mode='D' if col==0 else 'A',configuration='receiver',classification='protected',critical=True)
 handled.add((101,ti))
# Amateur calling table.
for ti,table in enumerate(tables[112],1):
 for ri,row in enumerate(table,1):
  if len(row)==3 and hz(row[1]):
   mode=clean(row[2]);f=hz(row[1]);add(105,ti,ri,'Amateur '+clean(row[0])+' '+clean(row[1])+' '+mode,f,f,row,service='Amateur',band=clean(row[0]),mode='D' if 'Digital' in mode else 'A',modulation=mode,eligible='Appropriately licensed amateur operators')
 handled.add((105,ti))
# Amateur emergency, 60m carrier/center distinctions, ALE and hurricane nets.
for p in [103,104]:
 for ti,table in enumerate(tables[p+7],1):
  for ri,row in enumerate(table,1):
   if p==103 and ti==2:
    if len(row)==2 and hz(row[0],'kHz') and hz(row[1],'kHz'):
     f=hz(row[0],'kHz');add(p,ti,ri,'Amateur 60m '+clean(row[0])+' kHz carrier',f,f,row,service='Amateur',modulation='USB / CW / digital per source',remarks='Center '+clean(row[1])+' kHz; source rules apply')
    continue
   for col,v in enumerate(row):
    text=clean(v)
    if p==104 and ti in [1,2]:
     f=hz(text,'kHz')
     if f:add(p,ti,f'{ri}.{col}',('Amateur ALE HFL ' if ti==1 else 'Amateur ALE HFN ')+text+' kHz',f,f,row,service='Amateur',modulation='USB carrier reference',remarks='ALE signal center offset +1625 Hz per source')
    else:
     if not re.search(r'\b(?:USB|LSB)\b',text):continue
     for j,m in enumerate(re.finditer(r'\b\d{4,5}(?:\.\d+)?\b',text)):
      f=hz(m[0],'kHz');add(p,ti,f'{ri}.{col}.{j}','Amateur emergency '+m[0]+' kHz',f,f,row,service='Amateur',mode='A',modulation='LSB' if 'LSB' in text else 'USB',roles=text)
  handled.add((p,ti))
# Business frequency list uses a reliable text column; table extraction omits alternate rows.
for ri,line in enumerate(texts[101].splitlines(),1):
 m=re.match(r'^\s*(\d+\.\d+)\s+(IB|IS)\s*(.*)',line)
 if m:
  f=hz(m[1]);add(95,'text',ri,'Business '+m[1]+' '+m[3],f,f,[line],service='Business',roles=m[2]+' '+m[3],configuration='simplex' if f<469000000 else 'receiver',classification='unresolved' if f>=469000000 else 'assignable')
# Railroad explicit channel series; derivation and the exact source statement remain attached.
for number in range(7,98):
 f=160215000+(number-7)*15000;add(96,'series',number,f'Railroad {number:03d}',f,f,['160.2150(ch.007)-161.5650(ch.097), every 15 kHz'],service='Railroad',remarks='Derived from the explicit channel range and 15 kHz increment in the source; verify local modulation.')
# Unstructured lists are retained as reference records (RX reference only, TX never guessed).
for p in [64,80,95,96,97,102]:
 existing={c['rxHz'] for c in records if f'printed p. {p} /' in c['sourceRow']}
 for ri,line in enumerate(texts[p+6].splitlines(),1):
  for j,m in enumerate(re.finditer(r'(?<![\d.])(\d{2,3}\.\d{1,5})(?![\d.])',line)):
   f=hz(m[1])
   if f in existing or not 27000000<=f<=1000000000:continue
   # Only lines describing frequency references, not rules or telephone numbers.
   if any(s in line for s in ['CFR','47CFR','http','FCC rules','NTIA Manual']):continue
   add(p,'text-reference',f'{ri}.{j}',f'NIFOG p{p} reference {m[1]} MHz',f,None,[line],configuration='receiver',classification='unresolved',remarks='Unstructured source reference: TX, pairing and operating settings unresolved.');existing.add(f)
# Explicit Alaska carrier/center reference and abbreviated SAR list (not tone codes).
add(102,'text','alaska','Alaska Emergency 5167.5 kHz carrier',5167500,5167500,['5167.5 kHz USB carrier frequency, 5168.9 kHz assigned (center) frequency'],service='HF',mode='A',modulation='USB',remarks='Within or near Alaska only; see source eligibility, geography and 150W PEP limit. Center 5168.9 kHz.')
for idx,f in enumerate(['155.1600','155.1750','155.2050','155.2200','155.2350','155.2650','155.2800','155.2950'],1):
 add(97,'text','land-sar-'+str(idx),'Land SAR reference '+f,hz(f),hz(f),['155.1600, .1750, .2050, .2200, .2350, .2650, .2800, or .2950'],service='SAR',classification='unresolved',remarks='Source lists typical SAR frequencies, not exclusive SAR channels; licensing and local coordination required.')
# Complete a table-by-table checklist for every table with extracted channel rows.
covered={c['table'].split(':')[0] for c in coverage}
for p,t in sorted(handled):
 label=f'Printed p. {p}, table {t}'
 if label not in covered:
  count=sum(1 for c in records if c['original']['printedPage']==p and c['original']['table']==t)
  coverage.append({'table':label,'status':'pending','notes':f'{count} reference rows extracted. Raw cells retained; verify mapping, conditions and completeness before operational use.'})
# Preserve every extracted table in the source evidence bundle, including ranges, rules,
# tone-code tables, site references and material not safely convertible to channel records.
evidence=[]
for pdfpage,ts in tables.items():
 p=pdfpage-7
 if p<1:continue
 for ti,table in enumerate(ts,1):
  evidence.append({'printedPage':p,'pdfPage':pdfpage,'table':ti,'rows':table})
  if 18<=p<=120 and (p,ti) not in handled:
   coverage.append({'table':f'Printed p. {p}, table {ti}', 'status':'pending','notes':'Raw table retained for coverage review. May contain conditions, ranges, channel references or non-channel data; no unsupported programming values inferred.'})
# Retain direct variants as separately sourced records and add links only where frequencies agree.
for c in records:
 if c['name'].endswith('D'):
  base=next((b for b in records if b['name']==c['name'][:-1] and b['rxHz']==c['rxHz'] and b['sourceId']==c['sourceId']),None)
  if base:c['linkedVariant']=base['id'];base['linkedVariant']=c['id']
source={'id':'nifog-v2.02','name':'CISA NIFOG','edition':'v2.02 / January 2025','checksum':sha,'status':'staged','distribution':'public','reviewer':'','verifiedAt':'','coverage':coverage,'history':['Public agency mirror: https://portal.ct.gov/cfpc/-/media/despp/dset/cts/cisa-resources/nifog_final_03dec24.pdf','Reference catalog extracted 2026-12-09. All rows remain unverified, unauthorized and inactive. Original PDF and all extracted tables included for review.']}
# Resolve MED tone table footnotes while preserving original cells/page text.
for c in records:
 if c['name'].startswith('MED-') and 41 <= c['original']['printedPage'] <= 44:
  for k in ['rxTone','txTone']:
   if c[k] == 'See Notes': c[k] = '156.7'
  c['remarks'] = '156.7 interop; local tones may differ.'
  c['conditions'] += ' NIFOG recommends 156.7 Hz CTCSS on receive and transmit for interoperability. Local plans may specify different tones. Confirm local programming; these MED frequencies require licensing.'
json.dump({'version':1,'source':source,'channels':records},open(OUT/'nifog-v2.02.json','w'),ensure_ascii=False,indent=2)
json.dump({'sha256':sha,'pages':[{'pdfPage':i+1,'printedPage':i-6,'text':t} for i,t in enumerate(texts)],'tables':evidence},open(OUT/'nifog-evidence.json','w'),ensure_ascii=False,indent=2)
(OUT/'nifog-v2.02.pdf').write_bytes(PDF.read_bytes())
print('Reference records:',len(records),'coverage items:',len(coverage),'raw tables:',len(evidence),'sha256:',sha)
from collections import Counter
print(Counter(c['service'] for c in records))
