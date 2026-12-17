const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=require('url').pathToFileURL(require('path').resolve('model/index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  let errors=[];
  for(const [width,height] of [[1200,900],[844,390],[390,844]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000});
   p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.goto(url);assert.deepEqual(errors,[]);
   const click=async i=>p.locator('section button').nth(i)[width<1000?'tap':'click']({timeout:3000});
   for(const i of [1,2,3,0]){
    await click(i);await p.waitForTimeout(360);
    assert(await p.locator('section button').nth(i).evaluate(e=>e.classList.contains('on')));
   }
   await click(5);await click(5);assert.equal(await p.evaluate(()=>CFG.motion.previewRates[rateIndex]),.5);
   await click(3);await click(4);
   assert(await p.evaluate(()=>paused));
   await p.evaluate(()=>{rig.pose('dance',CFG.motion.dance*10/25);draw()});
   await p.screenshot({path:'tools/out/motion-'+width+'.png'});
   if(width===1200){
    await p.evaluate(()=>{
     const sheet=document.createElement('canvas');sheet.width=1200;sheet.height=4*306;
     const c=sheet.getContext('2d');c.fillStyle='#ffeff6';c.fillRect(0,0,sheet.width,sheet.height);
     for(const [i,name] of ['idle','walk','run','dance'].entries()){
      for(let j=0;j<6;j++){
       yaw=i===0?j*.65:i===3?0:j<4?Math.PI/2:-.5;
       rig.pose(name,CFG.motion[name]*(i===3?[2,7,11,14,17,20][j]/25:j/6));
       draw();c.drawImage(canvas,300,75,600,760,j*200,i*306,240,304);
      }
     }
     document.body.replaceChildren(sheet)
    });
    await p.setViewportSize({width:1200,height:1224});await p.screenshot({path:'tools/out/poses.png'});
   }
   await p.close();
  }
  assert.deepEqual(errors,[]);console.log('Motion controls OK, no console errors');
 }finally{await browser.close()}
})()
