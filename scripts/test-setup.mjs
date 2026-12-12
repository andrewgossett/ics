import {mkdirSync} from 'node:fs';
for(const folder of ['tmp/fema','tmp/pdfs','tmp/screenshots','tmp/email-import-tests'])mkdirSync(folder,{recursive:true});
