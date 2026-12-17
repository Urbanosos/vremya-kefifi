// Local file tests. Scenario overrides live only in these disposable pages.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=require('url').pathToFileURL(require('path').resolve('index.html')).href;
const fs=require('fs');fs.mkdirSync('tools/out',{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:1120,height:720}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const shot=name=>p.screenshot({path:'tools/out/3d-'+name+'.png'});
  const state=()=>p.evaluate(()=>__game.state());
  const until=async fn=>p.waitForFunction(fn,null,{timeout:35000});
  async function intro(mood){
   await p.goto(url);assert.deepEqual(errors,[]);
   await p.evaluate(n=>{
    CFG.mood.start=n;CFG.mood.decayPerSec=0;
    __game.start();__game.setSpeed(5)
   },mood);
   await until(()=>__game.state().dialog);
   await p.evaluate(()=>{
    __game.setSpeed(1);
    for(let i=0;i<20&&Dialog.isOpen();i++)Dialog.key('Space');
    Player.st.yaw=Math.atan2(Player.st.x-Kefifi.st.x,Player.st.z-Kefifi.st.z);
    Player.st.pitch=-.31;
   });
   await p.waitForTimeout(600)
  }
  for(const [mood,face,motion] of [[70,'normal','idle'],[75,'happy','idle'],[95,'happy','dance'],[34,'angry','idle']]){
   await intro(mood);const st=await state();
   console.log(mood,st.kefifiFace,st.kefifiMotion);
   assert.equal(st.kefifiFace,face);assert.equal(st.kefifiMotion,motion);
   await shot(motion==='dance'?'joy':face);
  }
  await p.evaluate(()=>{CFG.mood.decayPerSec=100;CFG.chase.startDelay=.3;__game.setSpeed(4)});
  await until(()=>__game.state().chase==='warn'&&Dialog.isOpen());
  await p.evaluate(()=>{
   __game.setSpeed(.5);for(let i=0;i<8&&Dialog.isOpen();i++)Dialog.key('Space');
  });
  await until(()=>__game.state().kefifiMotion==='run');
  assert.equal((await state()).kefifiFace,'angry');await p.waitForTimeout(550);await shot('run');
  await until(()=>__game.state().screamers===1);
  assert.equal((await state()).kefifiFace,'scream');await shot('caught');
  await p.evaluate(()=>__game.setSpeed(6));await until(()=>__game.state().ending==='bad');
  await intro(70);
  await p.evaluate(()=>{CFG.bot.endings={night:1};CFG.bot.skill=1;__game.start();__game.setAuto(true);__game.setSpeed(12)});
  await until(()=>Mini.danceStage()&&__game.state().kefifiMotion==='dance');
  await p.evaluate(()=>__game.setSpeed(1));await p.waitForTimeout(450);await shot('stage');
  await p.keyboard.press('p');const t=(await state()).time;await p.waitForTimeout(250);assert.equal((await state()).time,t);await p.keyboard.press('p');
  await p.evaluate(()=>__game.setSpeed(12));await until(()=>__game.state().kefifiMotion==='walk');
  await p.evaluate(()=>{__game.setSpeed(.75);__game.setAuto(false)});await p.waitForTimeout(720);await shot('pass');
  await p.evaluate(()=>{Player.st.yaw=Math.PI;Player.st.pitch=-.22});
  await until(()=>__game.state().kz>2);
  await shot('walk');await p.evaluate(()=>__game.setAuto(true));
  await p.evaluate(()=>__game.setSpeed(24));await until(()=>__game.state().ending!==null);
  const end=await state();console.log(end);assert.equal(end.ending,'night');
  // Returning to the menu must detach the dance stage and clear its callback.
  await p.evaluate(()=>{__game.start();__game.setSpeed(12)});
  await until(()=>!!Mini.danceStage());
  await p.keyboard.press('p');await p.locator('#menuBtn').click();
  await until(()=>__game.state().scene==='menu'&&!Mini.active()&&!document.querySelector('#game').classList.contains('dancing'));
  await p.evaluate(()=>{__game.start();__game.setSpeed(20)});
  await until(()=>!!document.querySelector('.mg-letters .grid'));
  await p.evaluate(()=>{CFG.bot.skill=0;__game.setSpeed(6)});
  await until(()=>__game.state().screamers===1);
  assert.equal((await state()).kefifiFace,'scream');
  await until(()=>__game.state().kefifiFace==='normal');
  console.log('Restart and letters loss OK');
  assert.deepEqual(errors,[]);console.log('Integrated avatar OK, no console errors');
 }catch(e){console.error(errors);throw e}finally{await b.close()}
})()
