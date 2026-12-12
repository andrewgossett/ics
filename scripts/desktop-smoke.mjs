// CI-only startup check on the platform's own packaged binary, with disposable data.
import {spawn} from 'node:child_process';import {mkdtemp,readFile,copyFile,mkdir} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
const [platform,arch]=process.argv.slice(2),dir=await mkdtemp(path.join(os.tmpdir(),'ics-smoke-'));
const binary=platform==='mac'?`release/${arch==='arm64'?'mac-arm64':'mac'}/ICS Workbook.app/Contents/MacOS/ICS Workbook`:'release/win-unpacked/ICS Workbook.exe';
const child=spawn(path.resolve(binary),[],{stdio:'inherit',env:{...process.env,ICS_DESKTOP_SMOKE:'1',ICS_SMOKE_DATA:dir}});const timer=setTimeout(()=>{child.kill();},90000);
const code=await new Promise(resolve=>child.on('exit',resolve));clearTimeout(timer);if(code!==0)throw Error('Packaged app startup failed: '+code);const result=JSON.parse(await readFile(path.join(dir,'smoke-result.json'),'utf8'));if(!result.ok)throw Error('Startup result did not pass');await mkdir('release',{recursive:true});await copyFile(path.join(dir,'smoke-result.json'),'release/smoke-result.json');console.log('Verified packaged startup on '+platform+' '+arch);
