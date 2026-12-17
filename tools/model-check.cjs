const {chromium}=require('playwright-core'),path=require('path'),fs=require('fs');
(async()=>{let browser=await chromium.launch({channel:'chrome'});try{
 fs.mkdirSync('tools/out',{recursive:true});
 const p=await browser.newPage({viewport:{width:1080,height:900}});let errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.goto(require('url').pathToFileURL(path.resolve('model/index.html')).href);
 await p.evaluate(()=>{pause(true);rig.pose("idle",0);draw()});
 console.log(await p.evaluate(()=>renderer.info.render));
 for(let i=0;i<4;i++){
 if(i<3)await p.locator('nav button').nth(i).click();else await p.evaluate(()=>{yaw=-.56;draw()});
 await p.screenshot({path:'tools/out/view'+i+'.png',clip:{x:310,y:50,width:460,height:780}})
 }
 await p.evaluate(()=>{
 const board=document.createElement('canvas');board.width=1410;board.height=856;
 let c=board.getContext('2d'),fill=c.createLinearGradient(0,0,1410,856);
 fill.addColorStop(0,'#fff0f8');fill.addColorStop(.52,'#fff9f0');fill.addColorStop(1,'#eae6ff');
 c.fillStyle=fill;c.fillRect(0,0,1410,856);
 [0,1.57,Math.PI].forEach((a,i)=>{
  yaw=a;draw();c.drawImage(canvas,305,15,470,838,i*470,0,470,838);
 });
 document.body.replaceChildren(board);
});
 await p.setViewportSize({width:1410,height:856});await p.screenshot({path:'model/preview.png'});
 await p.setViewportSize({width:1080,height:900});await p.reload();
 await p.locator('aside button').first().click();await p.locator('nav button').last().click();await p.waitForTimeout(300);
 console.log(await p.evaluate(()=>[spin,yaw,zoom]),errors);if(errors.length)process.exitCode=1;
 await p.setViewportSize({width:390,height:790});await p.locator('aside button').last().click();await p.screenshot({path:'tools/out/mobile.png'});
 const phone=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 await phone.goto(p.url());
 await phone.locator('nav button').nth(1).tap();await phone.locator('aside button').first().tap();
 if(!await phone.evaluate(()=>zoom>1&&yaw===Math.PI/2))throw Error('touch');
 await phone.locator('aside button').last().tap();
 await phone.screenshot({path:'tools/out/landscape.png'});
}finally{await browser.close()}})()
