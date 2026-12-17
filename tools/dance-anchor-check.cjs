const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=require('url').pathToFileURL(require('path').resolve('index.html')).href;
require('fs').mkdirSync('tools/out',{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[];
 try{
 for(const [width,height] of [[1280,720],[844,390]]){
 const p=await b.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.goto(url);
 await p.evaluate(()=>{
   CFG.bot.skill=1;CFG.bot.endings={night:1};__game.start();__game.setAuto(true);__game.setSpeed(5);
   window.framesSeen=[];const render=Kefifi.render;
   Kefifi.render=(renderer,camera,slot)=>{
     render(renderer,camera,slot);
     if(slot){
       const r=slot.getBoundingClientRect();
       framesSeen.push([r.x,r.y,r.width,r.height,Kefifi.st.motion]);
     }
   };
 });
 await p.waitForFunction(()=>framesSeen.length>5);
 await p.screenshot({path:'tools/out/dance-'+width+'.png'});
 await p.waitForFunction(()=>__game.state().step==='cook');
 const result=await p.evaluate(()=>[framesSeen.length,new Set(framesSeen.map(row=>JSON.stringify(row.slice(0,4)))).size,framesSeen.some(row=>row[4]==='dance'),__game.state().tasksWon]);
 console.log(width,result);assert.ok(result[0]>10);assert.deepEqual(result.slice(1),[1,true,1]);
 await p.close();
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})()
