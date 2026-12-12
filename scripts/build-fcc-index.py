"""Build frequency lookup shards from FCC public ULS land-mobile license archive.
Schema: FCC public_access_database_definitions_sql_20250417.txt.
No inference of actual transmitter activity or permission to operate.
"""
import json,zipfile,pathlib,datetime,hashlib,collections
from decimal import Decimal,InvalidOperation
root=pathlib.Path(__file__).resolve().parents[1];z=zipfile.ZipFile(root/'local-data/l_LMpriv.zip');out=root/'local-data/fcc-index';out.mkdir(exist_ok=True)
def rows(name):
 with z.open(name+'.dat') as f:
  for line in f:
   x=line.decode('latin1').rstrip('\r\n').split('|')
   if len(x)>5 and x[0]==name:yield x
active={r[1]:{'callSign':r[4],'licenseStatus':r[5],'serviceCode':r[6],'expires':r[8]} for r in rows('HD') if r[5]=='A'}
freqs=set()
for p in [root/'public/catalogs/nifog-v2.02.json',root/'local-data/tn-catalog/catalog.json']:
 if p.exists():
  for c in json.load(open(p))['channels']:
   freqs.update(c[k] for k in ['rxHz','txHz','inputHz','outputHz'] if c[k])
fr=[];keys=set();ids=set()
for r in rows('FR'):
 if r[1] not in active or len(r)<28 or r[27]=='D':continue
 try:hz=int(Decimal(r[10])*1000000)
 except (InvalidOperation,ValueError):continue
 if hz not in freqs:continue
 key=(r[1],r[6]);keys.add(key);ids.add(r[1]);fr.append((hz,key,r[8],r[15],r[16]))
locations={}
def coord(r,i):
 try:
  if not r[i] or r[i+3] not in ['N','S','E','W']:return None
  return round((float(r[i])+float(r[i+1] or 0)/60+float(r[i+2] or 0)/3600)*(-1 if r[i+3] in ['S','W'] else 1),7)
 except ValueError:return None
for r in rows('LO'):
 if (r[1],r[8]) in keys and len(r)>49 and r[48]!='D':locations[r[1],r[8]]={'siteType':r[6],'location':', '.join(filter(None,[r[11],r[12],r[13],r[14]])),'state':r[14],'latitude':coord(r,19),'longitude':coord(r,23),'area':r[16],'radiusKm':r[15]}
contacts={}
for r in rows('EN'):
 if r[1] in ids and r[5] in ['L','CL']:
  contacts.setdefault(r[1],{})['licensee' if r[5]=='L' else 'contact']={'name':r[7] or ' '.join(filter(None,r[8:12])),'phone':r[12],'email':r[14],'address':', '.join(filter(None,[r[15],r[16],r[17],r[18]]))}
shards=collections.defaultdict(list);seen=set()
for hz,key,station,power,erp in fr:
 loc=locations.get(key)
 if not loc:continue
 ident=f'{key[0]}-{key[1]}-{hz}-{station}'
 if ident in seen:continue
 seen.add(ident);record={'id':ident,'frequencyHz':hz,'licenseId':key[0],'locationNumber':key[1],**active[key[0]],**loc,**contacts.get(key[0],{}),'stationClass':station,'powerWatts':power,'erpWatts':erp,'source':'FCC ULS','sourceUrl':'https://wireless2.fcc.gov/UlsApp/UlsSearch/license.jsp?licKey='+key[0],'activity':'Licensed site — activity unconfirmed'}
 shards[hz].append(record)
for hz,rs in shards.items():json.dump(rs,open(out/(str(hz)+'.json'),'w'),separators=(',',':'))
manifest={'version':1,'retrieved':'2026-12-09','sourceUrl':'https://data.fcc.gov/download/pub/uls/complete/l_LMpriv.zip','sourceDate':z.read('counts').decode('latin1').splitlines()[0],'sha256':hashlib.sha256((root/'local-data/l_LMpriv.zip').read_bytes()).hexdigest(),'scope':'Active-status private land-mobile licenses, exact catalog frequencies. Includes licensed fixed sites and mobile operating areas. Excludes amateur/GMRS repeater directories, federal and market-based licenses. Not a live activity database.','coveredHz':sorted(freqs),'filesHz':sorted(shards),'records':sum(map(len,shards.values()))}
json.dump(manifest,open(out/'manifest.json','w'));print(manifest['records'],'records',len(shards),'frequency files')
