const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=require('url').pathToFileURL(require('path').resolve('index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome'}), errors=[];
 try{
 for(const phone of [false,true]){
 const p=await b.newPage({viewport:phone?{width:844,height:390}:{width:1100,height:690},isMobile:phone,hasTouch:phone});
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const shot=n=>p.screenshot({path:'tools/out/cat-'+(phone?'mobile-':'')+n+'.png'});
 await p.goto(url);
 await p.evaluate(()=>{CFG.bot.endings={night:1};CFG.bot.skill=1;CFG.cats.botDelay=1000;__game.start();__game.setAuto(true);__game.setSpeed(24)});
 await p.waitForSelector('.burr',{timeout:45000});
 await p.evaluate(()=>{__game.setSpeed(1);__game.setAuto(false)});
 await shot('busya');
 assert.equal(await p.locator('.cat-header b').innerText(),'0 / 15');
 const tap=(x,y)=>phone?p.touchscreen.tap(x,y):p.mouse.click(x,y);
 const hit=async()=>{
   const r=await p.locator('.burr').first().boundingBox();await tap(r.x+r.width/2,r.y+r.height/2);
 };
 await tap(95,150);await shot('mad');
 await hit();await shot('joy');
 console.log('first',await p.locator('.cat-header').innerText());
 if(phone){
   for(let i=0;i<4;i++)await tap(95,150);
   await p.waitForTimeout(430);await shot('scratch');
   await p.waitForFunction(()=>__game.state().tasksLost===1);
   await p.evaluate(()=>{__game.setSpeed(15);__game.setAuto(true)});
   await p.waitForSelector('.burr');
   await p.evaluate(()=>{__game.setAuto(false);__game.setSpeed(24)});
   await p.waitForFunction(()=>__game.state().tasksLost===2);
   console.log('scratches, retry, timeout passed');
 }else{
   await p.keyboard.press('p');const t=await p.locator('.cat-header time').innerText();
   await p.waitForTimeout(1150);assert.equal(await p.locator('.cat-header time').innerText(),t);await p.keyboard.press('p');
   for(let i=0;i<14;i++)await hit();
   await p.waitForFunction(()=>document.querySelector('.cat-header strong')?.textContent==='Эймос');
   await shot('amos');
   for(let i=0;i<15;i++)await hit();
   await p.waitForFunction(()=>__game.state().step==='tv');
   await p.evaluate(()=>{__game.setAuto(true);__game.setSpeed(24)});
   await p.waitForFunction(()=>__game.state().ending==='night');
   assert.equal(await p.evaluate(()=>__game.state().tasksWon),4);console.log('four wins');
 }
 await p.close()
 }
 assert.deepEqual(errors,[]);console.log('Cats OK');
 }finally{await b.close()}
})()
