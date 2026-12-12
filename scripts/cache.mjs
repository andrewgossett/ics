import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())out.push(...await walk(p));else out.push(p);}return out;}
const files=(await walk('dist')).filter(p=>!p.endsWith('/sw.js')&&!p.includes('/fcc-index/'));const hash=createHash('sha256');for(const p of files)hash.update(await readFile(p));const version=hash.digest('hex').slice(0,16);const assets=['/',...files.map(p=>p.slice(4))];
await writeFile('dist/sw.js',`const CACHE='ics-${version}',ASSETS=${JSON.stringify(assets)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
// Waiting updates never activate automatically while existing tabs are open.
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='CACHE_STATUS')e.waitUntil(caches.open(CACHE).then(async c=>{const ready=(await Promise.all(ASSETS.map(p=>c.match(p)))).every(Boolean);e.source.postMessage({type:'CACHE_STATUS',ready,version:CACHE});}));});
self.addEventListener('fetch',e=>{if(new URL(e.request.url).pathname.startsWith('/api/'))return;if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request,{ignoreSearch:true,ignoreVary:true}))|| (e.request.mode==='navigate'?await c.match('/'):null)||fetch(e.request)));});`);
console.log('Versioned offline shell:',version,assets.length,'assets');
