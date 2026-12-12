import {spawnSync} from 'node:child_process';
import {cp,mkdir,access,writeFile} from 'node:fs/promises';
const run=(file,args)=>{const r=spawnSync(process.execPath,[file,...args],{stdio:'inherit'});if(r.status!==0)process.exit(r.status??1);};
run('node_modules/typescript/bin/tsc',['--noEmit']);
run('node_modules/vite/bin/vite.js',['build','--outDir','dist-public']);
// Never copy local Tennessee catalogs, incidents, test downloads or backups here.
let fcc=false;
try{await access('local-data/fcc-index/manifest.json');await mkdir('dist-public/fcc-index',{recursive:true});await cp('local-data/fcc-index','dist-public/fcc-index',{recursive:true});fcc=true;}catch{}
await writeFile('dist-public/build-info.json',JSON.stringify({edition:'public',fccSnapshotIncluded:fcc,localTennesseeSourcesIncluded:false},null,2));
console.log('Public build ready; FCC snapshot: '+(fcc?'included':'not installed'));
