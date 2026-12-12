"""Build geographic, all-frequency fixed-site shards from the installed ULS archive.
Default TN; pass state abbreviations as arguments to install additional states.
"""
import sys,json,zipfile,pathlib,collections
from decimal import Decimal,InvalidOperation
root=pathlib.Path(__file__).resolve().parents[1]
z=zipfile.ZipFile(root/'local-data/l_LMpriv.zip');out=root/'local-data/fcc-index';out.mkdir(exist_ok=True)
states=set(sys.argv[1:] or ['TN'])
def rows(name):
 with z.open(name+'.dat') as f:
  for line in f:
   r=line.decode('latin1').rstrip('\r\n').split('|')
   if len(r)>5:yield r
def coord(r,i):
 try:
  if not r[i] or r[i+3] not in ['N','S','E','W']:return None
  return round((float(r[i])+float(r[i+1] or 0)/60+float(r[i+2] or 0)/3600)*(-1 if r[i+3] in ['S','W'] else 1),7)
 except ValueError:return None
active={r[1]:{'callSign':r[4],'licenseStatus':r[5],'serviceCode':r[6],'expires':r[8]} for r in rows('HD') if r[5]=='A'}
locations={}
for r in rows('LO'):
 if len(r)>49 and r[1] in active and r[14] in states and r[6]=='F' and r[48]!='D':
  lat,lon=coord(r,19),coord(r,23)
  if lat is not None and lon is not None:locations[r[1],r[8]]={'siteType':'F','location':', '.join(filter(None,[r[11],r[12],r[13],r[14]])),'state':r[14],'latitude':lat,'longitude':lon,'area':r[16],'radiusKm':r[15]}
ids={k[0] for k in locations};contacts={}
for r in rows('EN'):
 if r[1] in ids and r[5] in ['L','CL']:contacts.setdefault(r[1],{})['licensee' if r[5]=='L' else 'contact']={'name':r[7] or ' '.join(filter(None,r[8:12])),'phone':r[12],'email':r[14],'address':', '.join(filter(None,[r[15],r[16],r[17],r[18]]))}
shards=collections.defaultdict(list);seen=set()
for r in rows('FR'):
 if len(r)<28 or r[27]=='D':continue
 key=(r[1],r[6]);loc=locations.get(key)
 if not loc:continue
 try:hz=int(Decimal(r[10])*1000000)
 except (InvalidOperation,ValueError):continue
 if hz<=0:continue
 ident=f'{key[0]}-{key[1]}-{hz}-{r[8]}'
 if ident in seen:continue
 seen.add(ident)
 shards[loc['state']].append({'id':ident,'frequencyHz':hz,'licenseId':key[0],**active[key[0]],**loc,**contacts.get(key[0],{}),'stationClass':r[8],'powerWatts':r[15],'erpWatts':r[16],'source':'FCC ULS','sourceUrl':'https://wireless2.fcc.gov/UlsApp/UlsSearch/license.jsp?licKey='+key[0],'activity':'Licensed fixed site — activity unconfirmed'})
for state in states:json.dump(shards[state],open(out/f'nearby-{state}.json','w'),separators=(',',':'))
json.dump({'states':sorted(states),'sourceDate':z.read('counts').decode('latin1').splitlines()[0],'scope':'All frequencies in active-status private land-mobile fixed-site records for installed states. Excludes mobile areas, federal, amateur, market-based and other ULS services. Licensed, not confirmed on-air.'},open(out/'nearby-manifest.json','w'))
print({s:len(shards[s]) for s in states})
