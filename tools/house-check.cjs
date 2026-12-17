const {chromium}=require('playwright-core'),fs=require('fs');
const out=process.argv[2]||'tools/out/house';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome'}), errors=[];
 try{
 const p=await b.newPage({viewport:{width:1040,height:650}});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href);
 await p.evaluate(()=>{CFG.mood.start=85; CFG.mood.decayPerSec=0; __game.start(); __game.setSpeed(5)});
 await p.waitForFunction(()=>__game.state().dialog);
 await p.evaluate(()=>{__game.setSpeed(1);for(let i=0;i<20&&Dialog.isOpen();i++)Dialog.key('Space')});
 await p.addStyleTag({content:'body > *:not(canvas):not(:has(canvas)), #hud,#moodBar,#hintKeys{visibility:hidden!important}'});
 for(const v of [['kids',.08,1.32,-.6,-1,-.27],['desk',-.85,-.54,1.7,.3,-.24],['parents',2.94,1.38,4.2,-.55,-.28],['bath',-3.3,1.45,-2.87,.25,-.46],['hall',-2,2.4,5,2.55,-.13],['kitchen',-1.6,4.12,-4.7,5.55,-.25],['dining',-2,7.85,-4.1,5.2,-.23],['living',-2.1,4.12,.1,6,-.24],['tv',-.14,4.33,1.4,6,-.29]]){
 await p.evaluate(([,x,z,a,c,pitch])=>Object.assign(Player.st,{x,z,yaw:Math.atan2(x-a,z-c),pitch}),v);
 await p.waitForTimeout(240);
 await p.screenshot({path:out+'/'+v[0]+'.png'});
 }
 if(errors.length)throw Error(errors.join('\n'));
 }finally{await b.close()}
})()
