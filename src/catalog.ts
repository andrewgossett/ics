import {completeReferenceTones} from './catalog-tones';
import {seedSupplement,type SourceSupplement} from './source-supplements';
import {applyInteropDefaults} from './p25-configuration';
import {completeReferenceModes} from './channel-defaults';
import {seedCatalogLibraries} from './catalog-libraries';
import {completeBundledBandwidths} from './catalog-bandwidth';
import {validateState,type State,type Source,type Channel} from './model';
export interface Catalog {version:number;source:Source;channels:Channel[]}
export function seedCatalog(current:State,catalog:Catalog):{state:State;changed:boolean}{
 if(catalog.version!==1||catalog.source.id!=='nifog-v2.02'||!catalog.channels.length)throw Error('Unsupported reference catalog.');
 const next=structuredClone(current),ids=new Set(next.inventory.map(c=>c.id));let changed=false;
 for(const channel of catalog.channels){if(channel.sourceId!==catalog.source.id||channel.distribution!=='public'||channel.verification!=='unresolved'||channel.authorized||channel.active||!channel.catalogReference)throw Error('Reference catalog contains unexpected operational state.');if(!ids.has(channel.id)){next.inventory.push(structuredClone(channel));ids.add(channel.id);changed=true;}}
 if(!next.sources.some(s=>s.id===catalog.source.id)){next.sources=next.sources.filter(s=>!(s.id==='nifog'&&s.status==='missing'));next.sources.push(structuredClone(catalog.source));changed=true;}
 const existingSource=next.sources.find(s=>s.id===catalog.source.id)!;
 if(existingSource.checksum!==catalog.source.checksum){const prior=existingSource.checksum;existingSource.checksum=catalog.source.checksum;existingSource.history=[...new Set([...existingSource.history,...catalog.source.history])];for(const c of next.inventory)if(c.sourceId===catalog.source.id&&c.catalogReference&&c.original.sourceChecksum===prior)c.original.sourceChecksum=catalog.source.checksum;changed=true;}
 // Accept unchanged bundled source records per the operator's preload policy.
 const accept=(c:Channel)=>{const original=catalog.channels.find(x=>x.id===c.id);if(!original||c.classification!=='assignable'||c.revision!==original.revision||c.verification!=='unresolved')return;const ignored=new Set(['verification','authorized','reviewer','verifiedAt']);if(Object.keys(original).some(k=>!ignored.has(k)&&JSON.stringify(c[k as keyof Channel])!==JSON.stringify(original[k as keyof Channel])))return;c.verification='verified';c.authorized=true;c.reviewer='Bundled NIFOG reference accepted by operator';c.verifiedAt='2026-12-09';changed=true;};
 next.inventory.forEach(accept);
 // Update draft source status only; keep operating values and issued history intact.
 next.plans.filter(p=>p.workflow!=='locked'&&p.workflow!=='carried').forEach(p=>p.rows.forEach(r=>{if(r.channel&&!Object.keys(r.overrides).length)accept(r.channel);}));
 changed=completeBundledBandwidths(next,catalog.channels)||changed;validateState(next);return {state:next,changed};
}
export async function loadReferenceCatalog(state:State){const response=await fetch('/catalogs/nifog-v2.02.json');if(!response.ok)throw Error('NIFOG reference catalog is unavailable. Reopen online to finish caching.');const catalog:Catalog=await response.json();const references=[...catalog.channels];const seeded=seedCatalog(state,catalog);
 const aux=await fetch('/catalogs/auxfog-source.json');if(aux.ok){const source=await aux.json();if(source.id==='auxfog-v1.1'&&!seeded.state.sources.some(s=>s.id===source.id)){seeded.state.sources.push(source);seeded.changed=true;}}
 const local=await fetch('/local-catalogs/tn/catalog.json');
 if(local.ok&&local.headers.get('content-type')?.includes('application/json')){const incoming:Catalog=await local.json();references.push(...incoming.channels);if(incoming.source.id!=='tn-commfog-v2.2'||incoming.source.distribution!=='restricted')throw Error('Unexpected local Tennessee catalog.');const next=structuredClone(seeded.state);for(const c of incoming.channels){if(c.sourceId!==incoming.source.id||c.distribution!=='restricted'||!c.catalogReference||c.active)throw Error('Unexpected Tennessee reference state.');if(!next.inventory.some(x=>x.id===c.id)){next.inventory.push(c);seeded.changed=true;}}if(!next.sources.some(x=>x.id===incoming.source.id)){next.sources=next.sources.filter(x=>!(x.status==='missing'&&/tennessee/i.test(x.name)));next.sources.push(incoming.source);seeded.changed=true;}const withoutPlaceholder=next.sources.filter(x=>!(x.id==='tn'&&x.status==='missing'));if(withoutPlaceholder.length!==next.sources.length){next.sources=withoutPlaceholder;seeded.changed=true;}seeded.changed=completeBundledBandwidths(next,incoming.channels)||seeded.changed;validateState(next);seeded.state=next;}
 seeded.changed=completeReferenceTones(seeded.state)||seeded.changed;seeded.changed=applyInteropDefaults(seeded.state,references)||seeded.changed;seeded.changed=completeReferenceModes(seeded.state)||seeded.changed;seeded.changed=seedCatalogLibraries(seeded.state)||seeded.changed;const supplement=await fetch('/local-catalogs/supplements/bundle.json');if(supplement.ok&&supplement.headers.get('content-type')?.includes('application/json'))seeded.changed=seedSupplement(seeded.state,await supplement.json() as SourceSupplement)||seeded.changed;validateState(seeded.state);return seeded;}
