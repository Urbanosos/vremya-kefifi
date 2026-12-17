const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=require('url').pathToFileURL(require('path').resolve('index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome'}), errors=[];
 try{
 const mobile=process.argv.includes('--mobile');
 const p=await b.newPage(mobile?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:980,height:600}});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const shot=n=>p.screenshot({path:'tools/out/route-'+(mobile?'mobile-':'')+n+'.png'});
 await p.goto(url);
 await p.evaluate(()=>{CFG.mood.start=1;CFG.mood.decayPerSec=100;CFG.chase.startDelay=.1;__game.start();__game.setSpeed(8)});
 const until=f=>p.waitForFunction(f);
 await until(()=>Dialog.isOpen());
 await p.evaluate(()=>{for(let i=0;i<20&&Dialog.isOpen();i++)Dialog.key('Space')});
 await until(()=>__game.state().chase&&Dialog.isOpen());
 await p.evaluate(()=>{for(let i=0;i<10&&Dialog.isOpen();i++)Dialog.key('Space')});
 await until(()=>__game.state().ending==='bad');
 await p.evaluate(()=>{CFG.mood.start=70;CFG.mood.decayPerSec=0;__game.setSpeed(1)});
 if(mobile)await p.locator('#againBtn').tap();else await p.locator('#againBtn').click();
 const angle=()=>p.evaluate(()=>{const a=Player.st,k=Kefifi.st;return [a.x,a.z,k.x,k.z,k.yaw,Math.cos(k.yaw-Math.atan2(a.x-k.x,a.z-k.z))]});
 assert.ok((await angle())[5]>.99);await shot('restart');
 await until(()=>Dialog.isOpen());
 await p.evaluate(()=>{for(let i=0;i<20&&Dialog.isOpen();i++)Dialog.key('Space')});
 await p.waitForTimeout(500);console.log('after greeting',await angle());await shot('after');
 await p.evaluate(()=>{Object.assign(Player.st,{x:.26,z:-1.22,yaw:Math.PI,pitch:-.32})});
 await p.waitForTimeout(630);assert.ok((await angle())[5]>.99);await shot('other');
 await p.evaluate(()=>{
   CFG.bot.endings={night:1};CFG.bot.skill=1;
   window.trace=[];
   const tick=Kefifi.update;
   Kefifi.update=(...args)=>{
     tick(...args);
     const {x,z}=Kefifi.st;
     const step=__game.state().step;
     if(step==='tv'||step==='candle')trace.push({x,z,step});
   };
   __game.start();__game.setAuto(true);__game.setSpeed(22);
 });
 await until(()=>trace.some(p=>p.step==='tv'&&p.z>5.1));
 await p.evaluate(()=>{__game.setSpeed(1);__game.setAuto(false);Object.assign(Player.st,{x:-2.36,z:4.15,yaw:-2.8,pitch:-.27})});
 await p.waitForTimeout(300);await shot('aisle');
 await until(()=>Kefifi.st.z>7.44);
 await p.evaluate(()=>Object.assign(Player.st,{x:-2.32,z:6.8,yaw:-2.1,pitch:-.25}));
 await p.waitForTimeout(570);await shot('corner');
 await p.evaluate(()=>{__game.setSpeed(20);__game.setAuto(true)});
 await until(()=>__game.state().ending);
 const result=await p.evaluate(()=>({
   end:__game.state().ending,
   arrived:trace.some(p=>Math.hypot(p.x-.8,p.z-7.3)<.04),
   clear:trace.every(({x,z})=>Math.hypot(Math.max(-1.05-x,0,x+.15),Math.max(4.85-z,0,z-7.15))>=Kefifi.radius),
   count:trace.length
 }));
 console.log(result,errors);assert.deepEqual(errors,[]);assert.ok(result.arrived&&result.clear&&result.end==='night');
 }finally{await b.close()}
})()
