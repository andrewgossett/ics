import {access,cp,mkdir} from 'node:fs/promises';
try{await access('local-data/fcc-index/manifest.json');await mkdir('dist/fcc-index',{recursive:true});await cp('local-data/fcc-index','dist/fcc-index',{recursive:true});}catch{}
try{await access('local-data/tn-supplements/bundle.json');await mkdir('dist/local-catalogs/supplements',{recursive:true});await cp('local-data/tn-supplements','dist/local-catalogs/supplements',{recursive:true});console.log('Included operator-supplied TACN sources and ICS-217 libraries.');}catch{}
try {await access('local-data/tn-catalog/catalog.json');} catch {process.exit(0);}
await mkdir('dist/local-catalogs/tn',{recursive:true});
await cp('local-data/tn-catalog','dist/local-catalogs/tn',{recursive:true});
console.log('Included operator-supplied Tennessee catalog in this PRIVATE LOCAL build.');
