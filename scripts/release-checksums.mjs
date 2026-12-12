import {readdir,readFile,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
for(const name of await readdir('release'))if(/\.(dmg|zip|exe)$/.test(name)){const hash=createHash('sha256').update(await readFile('release/'+name)).digest('hex');await writeFile('release/'+name+'.sha256',hash+'  '+name+'\n');}
