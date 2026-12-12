const {app, BrowserWindow, protocol, net, shell, Menu, dialog, session} = require('electron');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {assetPath} = require('./paths.cjs');
const origin = 'ics://workbook';
protocol.registerSchemesAsPrivileged([{scheme:'ics', privileges:{standard:true, secure:true, supportFetchAPI:true, corsEnabled:true, stream:true}}]);
app.setName('ICS Workbook');
if (process.env.ICS_SMOKE_DATA) app.setPath('userData', process.env.ICS_SMOKE_DATA);
if (!app.requestSingleInstanceLock()) app.quit();
let window;
const external = url => {try {const u=new URL(url);if (['https:','http:','mailto:'].includes(u.protocol)) void shell.openExternal(u.href);} catch {}};
function secureContents(contents) {
  contents.on('will-navigate',(event,url)=>{if(!url.startsWith(origin+'/')&&!url.startsWith('blob:'+origin+'/')){event.preventDefault();external(url);}});
  contents.setWindowOpenHandler(({url})=>{if(url.startsWith('blob:'+origin+'/')||url.startsWith(origin+'/'))return {action:'allow',overrideBrowserWindowOptions:{webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}}};external(url);return {action:'deny'};});
}
app.on('web-contents-created',(_,contents)=>secureContents(contents));
app.on('second-instance',()=>{if(window){window.show();window.focus();}});
app.whenReady().then(async()=>{
  const root=path.join(app.getAppPath(),'dist-public');
  protocol.handle('ics',async request=>{
    try {
      const url=new URL(request.url);
      if(url.hostname!=='workbook')return new Response('Not found',{status:404});
      if(url.pathname==='/api/geocode'){
        if(request.method!=='GET')return new Response('GET required',{status:405});
        const address=url.searchParams.get('address')?.trim();if(!address||address.length>500)return new Response('Invalid address',{status:400});
        const upstream=new URL('https://geocoding.geo.census.gov/geocoder/locations/onelineaddress');upstream.search=new URLSearchParams({address,benchmark:'Public_AR_Current',format:'json'}).toString();
        const result=await net.fetch(upstream.href,{signal:AbortSignal.timeout(15000)});return new Response(await result.text(),{status:result.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
      }
      if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
      const response=await net.fetch(pathToFileURL(assetPath(root,request.url)).href);const headers=new Headers(response.headers);headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https:; worker-src 'self' blob:; frame-src 'self' blob:; object-src 'none'; base-uri 'self'");return new Response(response.body,{status:response.status,headers});
    } catch {return new Response('Local asset unavailable',{status:404});}
  });
  session.defaultSession.setPermissionRequestHandler((_webContents,_permission,callback)=>callback(false));
  session.defaultSession.setPermissionCheckHandler(()=>false);
  session.defaultSession.on('will-download',(_event,item)=>{item.setSaveDialogOptions({defaultPath:path.join(app.getPath('downloads'),path.basename(item.getFilename()))});});
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform==='darwin'?[{role:'appMenu'}]:[]),
    {label:'File',submenu:[{label:'Back up your work',click:()=>dialog.showMessageBox(window,{type:'info',message:'Download a workbook backup',detail:'Open Backup & settings → Create backup. Save the encrypted file in your incident folder and keep its passphrase separately. PDFs alone cannot restore editable forms.'})},{role:'close'}]},
    {role:'editMenu'},{role:'viewMenu'},{role:'windowMenu'},
    {label:'Help',submenu:[{label:'User guide',click:()=>external('https://github.com/andrewgossett/ics#readme')},{label:'Download updates',click:()=>external('https://github.com/andrewgossett/ics/releases')},{label:'About / no warranty',click:()=>dialog.showMessageBox(window,{message:'ICS Workbook '+app.getVersion(),detail:'Provided AS IS, without warranties of any kind. You must independently verify all forms, frequencies, permissions, maps, calculations and operational decisions. No government endorsement. Keep downloaded backups. See the user guide for limitations.'})}]}
  ]));
  window=new BrowserWindow({width:1440,height:1000,minWidth:900,minHeight:650,title:'ICS Workbook',backgroundColor:'#f4f5f0',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
  await window.loadURL(origin+'/');
  if(process.env.ICS_DESKTOP_SMOKE==='1'){
    setTimeout(async()=>{try{const result=await window.webContents.executeJavaScript(`({title:document.title, text:document.body.innerText, insecure:typeof require!=='undefined'})`);if(result.insecure||!result.text.includes('What are you here to build?')||!result.text.includes('Saved on this device'))throw Error('Desktop startup check failed');require('node:fs').writeFileSync(path.join(app.getPath('userData'),'smoke-result.json'),JSON.stringify({ok:true,version:app.getVersion(),platform:process.platform,arch:process.arch}));console.log('DESKTOP_SMOKE_OK');app.exit(0);}catch(e){console.error(String(e));app.exit(1);}},10000);
  }
});
app.on('window-all-closed',()=>app.quit());
