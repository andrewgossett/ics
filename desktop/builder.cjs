module.exports={
 appId:'org.icsworkbook.desktop',productName:'ICS Workbook',asar:true,
 directories:{output:'release'},files:['desktop/*.cjs','dist-public/**/*','package.json','DISCLAIMER.md','THIRD_PARTY_NOTICES.md'],
 extraMetadata:{main:'desktop/main.cjs'},artifactName:'ICS-Workbook-${version}-${os}-${arch}.${ext}',
 mac:{target:['dmg','zip'],category:'public.app-category.productivity',identity:process.env.ICS_MAC_SIGN_IDENTITY||null,hardenedRuntime:!!process.env.ICS_MAC_SIGN_IDENTITY,notarize:false},
 dmg:{title:'ICS Workbook',contents:[{x:130,y:180,type:'file'},{x:410,y:180,type:'link',path:'/Applications'}]},
 win:{target:[{target:'nsis',arch:['x64']}],signAndEditExecutable:true},
 nsis:{oneClick:false,perMachine:false,allowToChangeInstallationDirectory:true,createDesktopShortcut:true,createStartMenuShortcut:true,deleteAppDataOnUninstall:false},
 publish:null
};
