// CI/local startup check on an installed copy, with disposable incident data.
import {spawn} from 'node:child_process';import {mkdtemp,readFile,copyFile,mkdir,readdir} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
const [platform,arch]=process.argv.slice(2),dir=await mkdtemp(path.join(os.tmpdir(),'ics-smoke-'));
async function run(binary,args,env=process.env,timeout=120000){const child=spawn(binary,args,{stdio:'inherit',env});const timer=setTimeout(()=>child.kill(),timeout);try{const code=await new Promise((resolve,reject)=>{child.on('error',reject);child.on('exit',resolve);});if(code!==0)throw Error(binary+' failed: '+code);}finally{clearTimeout(timer);}}
const version=JSON.parse(await readFile('package.json','utf8')).version;
let binary,uninstaller;
if(platform==='mac'){
 const mount=path.join(dir,'mounted');await mkdir(mount);
 await run('hdiutil',['attach',path.resolve(`release/ICS-Workbook-${version}-mac-${arch}.dmg`),'-readonly','-nobrowse','-mountpoint',mount]);
 try{await run('ditto',[path.join(mount,'ICS Workbook.app'),path.join(dir,'ICS Workbook.app')]);}finally{await run('hdiutil',['detach',mount]);}
 binary=path.join(dir,'ICS Workbook.app/Contents/MacOS/ICS Workbook');
}else{
 const installer=path.resolve(`release/ICS-Workbook-${version}-win-${arch}.exe`),destination=path.join(dir,'installed');
 await run(installer,['/S','/D='+destination]);binary=path.join(destination,'ICS Workbook.exe');
 const files=await readdir(destination);const name=files.find(f=>/^Uninstall.*\.exe$/i.test(f));if(!name)throw Error('Installer did not create its uninstaller');uninstaller=path.join(destination,name);
}
const data=path.join(dir,'data');await mkdir(data);
await run(binary,[],{...process.env,ICS_DESKTOP_SMOKE:'1',ICS_SMOKE_DATA:data},90000);
const result=JSON.parse(await readFile(path.join(data,'smoke-result.json'),'utf8'));if(!result.ok)throw Error('Startup result did not pass');
if(uninstaller)await run(uninstaller,['/S']);
await mkdir('release',{recursive:true});await copyFile(path.join(data,'smoke-result.json'),`release/smoke-result-${platform}-${arch}.json`);console.log('Verified installed startup on '+platform+' '+arch);
