"""Reconcile operator-supplied sources; keep private documents in local-data only."""
from pathlib import Path
import json, re, hashlib, copy, shutil, os
from pypdf import PdfReader
from docx import Document
R=Path(__file__).resolve().parents[1]; D=Path(os.environ.get('ICS_TN_SOURCE_DIR',str(R/'local-data/source-documents'))); O=R/'local-data/tn-supplements'; O.mkdir(exist_ok=True)
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
files=[('tacn-district','TACN Interoperability Dist Talk Groups.pdf','TACN district interoperability talkgroups','Supplied table; date not stated'),('tacn-mutual-aid','TACN Mutual Aid Talk Groups FD-EMS-LE.pdf','TACN mutual aid — Fire, EMS and Law','Supplied table; date not stated'),('tacn-air-ground','TACN_Air to Ground 700 MHz Plan 12-16-2021 Corrected LZ Ch.pdf','TACN 700 MHz air-ground plan','November 30, 2021; corrected LZ copy dated December 16, 2021 in filename'),('tacn-district-map','TACN-TVRCS Dist Talk Group Chs Map.pdf','TACN / TVRCS district assignments','Appendix 7, printed pages 21–22; date not stated'),('tn-commfog-corrections','Tennessee COMM FOG V2 Correction as of 11-15-2017.docx','Tennessee COMM FOG v2 corrections','November 15, 2017')]
sources=[];texts={};documents={}
for sid,filename,title,edition in files:
 p=D/filename; dest=sid+p.suffix;shutil.copyfile(p,O/dest);documents[sid]=dest
 pages=[p.extract_text() for p in PdfReader(p).pages] if p.suffix=='.pdf' else ['\n'.join(x.text for x in Document(p).paragraphs)]
 texts[sid]=pages
 sources.append(dict(id=sid,name=title,edition=edition,checksum=digest(p),status='staged',distribution='restricted',reviewer='Operator supplied source',verifiedAt='2026-12-11',coverage=[],history=[f'Operator supplied {filename} on 2026-12-11. Operator designated these supplied documents as controlling over older catalog conflicts. Retained locally for offline use; publication date is not inferred from import date.']))
json.dump(texts,open(O/'evidence.json','w'),indent=2)
base=json.load(open(R/'local-data/tn-catalog/catalog.json')); bytg={c['talkgroup']:c for c in base['channels'] if c['system']=='TACN' and c['talkgroup']}; channels=[];updates=[];libraries=[]
def source(sid):return next(s for s in sources if s['id']==sid)
def coverage(sid,table,notes,status='reviewed'):source(sid)['coverage'].append(dict(table=table,status=status,notes=notes))
def member(c,zone='',position=''):return dict(channelId=c['id'],revision=c['revision'],programmed=False,access=False,zone=zone,position=str(position),purpose='any')
def library(key,name,cs,sid,notes='',zone=''):
 libraries.append(dict(id='source-library:'+key,name=name,kind='217',entity=source(sid)['name'] if sid in documents else name,contact='',radioCount=0,coverageNotes=notes,notes='Source-based ICS-217 reference. Confirm radio programming, system access and local assignment. '+notes,members=[member(c,zone,c.get('original',{}).get('channelPosition','')) for c in cs]))
def blank(name,sid):
 c=copy.deepcopy(base['channels'][0])
 for k,v in c.items():
  if isinstance(v,bool):c[k]=False
  elif isinstance(v,str):c[k]=''
  elif isinstance(v,list):c[k]=[]
 c.update(id=sid+':'+re.sub('[^a-z0-9]+','-',name.lower()).strip('-'),revision=1,sourceRevision=1,name=name,sourceId=sid,sourceRow=source(sid)['name'],original={},rxHz=None,txHz=None,inputHz=None,outputHz=None,rxBandwidthHz=None,txBandwidthHz=None,classification='assignable',configuration='trunked',catalogReference=True,verification='verified',authorized=True,reviewer='Operator accepted supplied reference',verifiedAt='2026-12-11',distribution='restricted',mode='D',modulation='P25',system='TACN',band='700 / 800 MHz',service='Tennessee interoperability',conditions='Confirm TACN system/talkgroup access and participant radio programming; reference data does not establish system coverage or permission.')
 return c
mapping={1:5,2:1,3:2,4:6,5:3,6:7,7:8,8:4}
for sid,pattern in [('tacn-district',r'(\dTNDIST\d|TN Zone Ch \d|NWGA Ch \d)\s+(\d+)'),('tacn-mutual-aid',r'((?:Law|Fire|EMS) Mutl Aid \d+)\s+(\d+)')]:
 for name,tg in re.findall(pattern,texts[sid][0]):
  old=bytg.get(tg);c=copy.deepcopy(old) if old else blank(name,sid)
  assert old is None or old['name']==name,(name,tg,old['name'])
  c.update(name=name,talkgroup=tg,mode='D',modulation='P25',band='700 / 800 MHz')
  refs=[sid];notes=[];pos=''
  if sid=='tacn-mutual-aid':
   num=int(name.split()[-1]);district=(num-1)//3+1;c['roles']=name.split()[0]+' mutual aid';pos=(num-1)%3+1
   notes=[f'IOP District {district}: mutual-aid channels {(district-1)*3+1}–{district*3}, per operator-supplied grouping.'];c['original']['mutualAidDistrict']=district
  elif 'TNDIST' in name:
   pos,district=map(int,re.fullmatch(r'(\d)TNDIST(\d)',name).groups());c['roles']='District interoperability';notes=[f'Channel {pos}; IOP TN District {district}. First digit is the channel position, not district.'];c['original']['iopDistrict']=district
  else:district=None;notes=['Statewide zone' if name.startswith('TN Zone') else 'Northwest Georgia'];c['roles']='Interoperability';pos=int(name[-1])
  if district:
   c['geography']=f'TN IOP District {district}';notes.append(f'Supplied Appendix 7 crosswalk: IOP {district} → THP {mapping[district]}. Confirm current district numbering with TACN; do not assume IOP and THP numbers are identical.');refs.append('tacn-district-map')
  c['remarks']=' '.join(notes);c['original'].update(supplementSources=refs,channelPosition=pos,supplementPageText=texts[sid][0],supplementChecksum=source(sid)['checksum'])
  c['sourceRow']+='; '+source(sid)['name']+' / PDF p.1'
  channels.append(c)
  if old:updates.append(dict(channelId=c['id'],before=old,after=c,reason='TACN source reconciliation and district labels',controllingFields=['name','system','talkgroup','mode','band','modulation','roles','geography','remarks','sourceRow']))
 coverage(sid,'Talkgroup aliases and decimal IDs',f'{sum(sid in c["original"].get("supplementSources",[]) for c in channels)} aliases matched to supplied table. Existing TACN IDs reused; carrier frequencies and NACs are not inferred for talkgroups.')
districtcs=[c for c in channels if 'tacn-district' in c['original'].get('supplementSources',[])];mutualcs=[c for c in channels if 'tacn-mutual-aid' in c['original'].get('supplementSources',[])]
assert len(districtcs)==72 and len(mutualcs)==72
library('tacn-district','TACN · District interoperability · All',districtcs,'tacn-district')
library('tacn-mutual-aid','TACN · Mutual aid · All',mutualcs,'tacn-mutual-aid','Groups of three per district are from the operator’s accompanying notes.')
for d in range(1,9):
 cs=[c for c in channels if c['original'].get('iopDistrict')==d or c['original'].get('mutualAidDistrict')==d]
 library(f'tacn-district-{d}',f'TACN · IOP District {d} · Interop + Fire / EMS / Law',cs,'tacn-district',f'17 talkgroups: eight district interop plus three each Fire, EMS and Law. Appendix crosswalk lists THP {mapping[d]}; confirm current mapping.',f'TN IOP {d}')
for role in ['Law','Fire','EMS']:library('tacn-mutual-'+role.lower(),'TACN · '+role+' mutual aid · All districts',[c for c in mutualcs if c['name'].startswith(role)],'tacn-mutual-aid')
mapcs=[c for c in districtcs if not 'TNDIST' in c['name'] or int(c['name'][0])<=4]
library('tacn-district-map','TACN / TVRCS · Appendix 7 district crosswalk',mapcs,'tacn-district-map','Includes a district map image and assignment crosswalk. Names cross-referenced to the supplied TACN ID table; TVRCS IDs are not separately supplied.')
coverage('tacn-district-map','Appendix 7, printed pp.21–22','40 named assignments cross-referenced to TACN IDs. IOP→THP mapping retained explicitly; no county polygons or independent TVRCS IDs invented.')
# Eight physical pairs, represented as both paired and direct subscriber programming.
ag=[];agpages=texts['tacn-air-ground'];freqs=re.findall(r'(7AG\d+D?)\s+Air to Ground(?: Direct)?(?:\s+Landing Zone Ops)?\s+(\d{3}\.\d{5})\s+(\d{3}\.\d{5})',agpages[4])
assert len(freqs)==16,len(freqs)
for name,rx,tx in freqs:
 c=blank(name,'tacn-air-ground');rx=int(rx.replace('.',''))*10;tx=int(tx.replace('.',''))*10
 c.update(rxHz=rx,txHz=tx,inputHz=tx if rx!=tx else None,outputHz=rx if rx!=tx else None,configuration='simplex' if rx==tx else 'repeater',system='',band='700 MHz',service='Aviation',rxTone='$293',txTone='$293',rxWidth='N',txWidth='N',rxBandwidthHz=8100,txBandwidthHz=8100,emission='8K10F1E',roles='Landing zone coordination' if '88' in name else 'Air-ground',geography='Tennessee; coordinate with TACN',sourceRow='TACN 700 MHz Air to Ground / PDF p.5 programming; pp.3–4, 6–7 conditions',original=dict(pdfPage=5,pageText='\n'.join(agpages[2:7]),sourceChecksum=source('tacn-air-ground')['checksum'],supplementSources=['tacn-air-ground']),conditions='Source plan: coordinate licensing and use with TACN; FCC authority or TACN MOU required. These are not blanket interoperability channels. Airborne operations at/below 1500 ft AGL and 2 W ERP. P25 Phase 1, NAC $293. Retain plan power, encryption and notification conditions. Confirm current license and coordination; WRXXXXXX in the plan is a placeholder, not a call sign.',remarks='7AG88D is the corrected direct/simplex landing-zone recommendation (p.4 and p.5); older p.2 and p.6 references to 7AG68D remain in the source and require TACN clarification for notification exceptions.' if '88' in name else 'Source plan recommends direct programming at minimum. Paired entry does not establish an installed or operating repeater.')
 if name.endswith('D'):
  ds={'58':[1,7],'60':[2,8],'78':[3,5],'80':[4,6]}.get(name[3:-1]);
  if ds:c['remarks']+=f' TDOSHS/THP districts {ds[0]} and {ds[1]} recommended in plan p.4 (not IOP district numbering).'
 ag.append(c)
for name in ['LZONE1','LZONE2','AIR MED1','AIR MED2']:
 c=blank(name,'tacn-air-ground');c.update(classification='unresolved',verification='unresolved',authorized=False,reviewer='',verifiedAt='',roles='Landing zone coordination' if name.startswith('LZONE') else 'Air EMS coordination',sourceRow='TACN Air to Ground / PDF p.4',original=dict(pdfPage=4,pageText=agpages[3],sourceChecksum=source('tacn-air-ground')['checksum'],supplementSources=['tacn-air-ground']),remarks='Named in the plan; numeric talkgroup ID is not supplied. Confirm TACN ID and access before assignment.');ag.append(c)
channels+=ag
for c in ag:
 mate=next((x for x in ag if x['name']==(c['name'][:-1] if c['name'].endswith('D') else c['name']+'D')),None)
 if mate:c['linkedVariant']=mate['id']
library('tacn-air-ground','TACN · 700 MHz air-ground · Complete plan',ag,'tacn-air-ground','16 conventional programming variants plus four named trunked references with IDs to confirm. 7AG88D is the corrected simplex landing-zone recommendation.')
library('tacn-air-ground-direct','TACN · 700 MHz air-ground · Direct / simplex',[c for c in ag if c['configuration']=='simplex'],'tacn-air-ground')
library('tacn-air-ground-paired','TACN · 700 MHz air-ground · Paired',[c for c in ag if c['configuration']=='repeater'],'tacn-air-ground','Paired programming is not evidence that a repeater exists.')
library('tacn-landing-zone','TACN · Landing zone / Air EMS',[c for c in ag if '88' in c['name'] or c['configuration']=='trunked'],'tacn-air-ground','Prefer 7AG88D for direct LZ coordination, subject to TACN coordination and authorization.')
coverage('tacn-air-ground','Programming and source conflicts','16 exact RX/TX variants; narrow P25 Phase 1 8K10F1E and NAC $293. 7AG88D correction retained. Older 7AG68D notification exception and placeholder license are not treated as current authority.')
coverage('tacn-air-ground','Named trunked references','LZONE1, LZONE2, AIR MED1, AIR MED2 included as unresolved IDs, not invented programming.','pending')
# The correction sheet is older than 2.2; audit all referenced rows, alter only wrong values.
corrected=[]
for old in base['channels']:
 if not re.fullmatch(r'VTAC3[3-8]|UTAC42D?|UEMSTACD',old['name']):continue
 c=copy.deepcopy(old);c['original']['supplementSources']=['tn-commfog-corrections'];c['original']['correctionText']=texts['tn-commfog-corrections'][0]
 if c['name'].startswith('VTAC'):c['rxTone']=c['rxTone'].replace('136.5','156.7')
 elif c['name']=='UEMSTACD':
  c['rxTone']=c['rxTone'].replace('127.3','156.7');c['txTone']=c['txTone'].replace('127.3','156.7')
 else:
  c['txHz']=453712500 if c['name'].endswith('D') else 458712500;c['inputHz']=None if c['name'].endswith('D') else c['txHz'];c['outputHz']=None if c['name'].endswith('D') else c['rxHz'];c['configuration']='simplex' if c['name'].endswith('D') else 'repeater'
 c['remarks']=(c['remarks']+' Checked against supplied November 15, 2017 correction sheet. UTAC42D direct TX also reconciled to matching RX and NIFOG.').strip();c['sourceRow']+='; TN COMM FOG v2 correction sheet (2017)'
 updates.append(dict(channelId=c['id'],before=old,after=c,reason='TN COMM FOG correction sheet',controllingFields=['sourceRow','remarks']+(['rxTone'] if c['name'].startswith('VTAC') else ['rxTone','txTone'] if c['name']=='UEMSTACD' else ['rxHz','txHz','inputHz','outputHz','configuration'])));corrected.append(c)
library('tn-commfog-corrections','TN COMM FOG · Corrected / audited channels',corrected,'tn-commfog-corrections','Includes already-correct duplicate rows for source traceability. Operating snapshots retain their pinned revision; refresh explicitly.')
coverage('tn-commfog-corrections','VTAC33–38, UTAC42 / direct and UEMSTACD',f'{len(corrected)} source rows audited. Four rows contain corrections: UTAC42 paired TX, UTAC42D direct TX, and two UEMSTACD tone rows. Digital NAC portions retained.')
# Refresh exact user-supplied NIFOG bytes after confirming all extracted page text matches.
p=D/'NIFOG 2.02 Jan 2025.pdf';npath=R/'public/catalogs/nifog-v2.02.json';n=json.load(open(npath));oldsha=n['source']['checksum'];sha=digest(p)
assert [re.sub(r'\s+',' ',p.extract_text()) for p in PdfReader(R/'public/catalogs/nifog-v2.02.pdf').pages]==[re.sub(r'\s+',' ',p.extract_text()) for p in PdfReader(p).pages]
n['source']['checksum']=sha
note='Operator supplied NIFOG 2.02 Jan 2025.pdf on 2026-12-11. All 192 extracted pages match the previously bundled v2.02 text; exact supplied PDF retained. No frequency changes inferred. Prior file SHA-256: '+oldsha
if oldsha!=sha:n['source']['history'].append(note)
for c in n['channels']:c['original']['sourceChecksum']=sha
json.dump(n,open(npath,'w'),indent=2,ensure_ascii=False)
epath=R/'public/catalogs/nifog-evidence.json';e=json.load(open(epath));e['sha256']=sha;json.dump(e,open(epath,'w'),indent=2,ensure_ascii=False)
shutil.copyfile(p,R/'public/catalogs/nifog-v2.02.pdf');shutil.copyfile(p,R/'local-data/nifog-v2.02.pdf')
library('nifog-v2.02','NIFOG · Complete source ICS-217',n['channels'],'nifog-v2.02')
library('tn-commfog-v2.2','TN COMM FOG · Complete source ICS-217',base['channels'],'tn-commfog-v2.2')
json.dump(dict(version=1,id='tn-supplements-2026-12-11',sources=sources,documents=documents,channels=channels,updates=updates,libraries=libraries),open(O/'bundle.json','w'),indent=2,ensure_ascii=False)
print(len(channels),'channel references;',len(updates),'reconciled existing records;',len(libraries),'ICS-217 libraries;',len(sources),'additional sources')
