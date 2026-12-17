// Local-only PWA test. Persist the browser profile but stop the origin before reopening.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const types={js:'text/javascript',html:'text/html',css:'text/css',png:'image/png',jpg:'image/jpeg',webp:'image/webp',webmanifest:'application/manifest+json'};
const profile=fs.mkdtempSync('tools/node_modules/offline-test-');
fs.mkdirSync('tools/out',{recursive:true});
const errors=[];
const server=http.createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const file=path.slice('/kefifi/'.length)||'index.html';
  if(!path.startsWith('/kefifi/')||!(/^(index\.html|style\.css|manifest\.webmanifest|sw\.js|(?:lib|assets|model|src)\/[\w./-]+)$/.test(file))||!fs.existsSync(file)){
    res.writeHead(404);res.end();return;
  }
  res.setHeader('Content-Type',types[file.split('.').pop()]);
  res.end(fs.readFileSync(file));
});
let ctx;
async function browser(){
  ctx=await chromium.launchPersistentContext(profile,{channel:'chrome',headless:true,
    viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const p=ctx.pages()[0];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  return p;
}
(async()=>{
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/kefifi/';
  const ready=async p=>{
    await p.waitForFunction(()=>document.querySelector('#offlineStatus')?.textContent.includes('✓'),null,{timeout:15000});
    return p.evaluate(async()=>{
      const key=(await caches.keys()).find(k=>k.startsWith('kefifi:'));
      return (await (await caches.open(key)).keys()).map(r=>r.url);
    });
  };
  let p=await browser();
  await p.goto(base);
  const files=await ready(p);
  console.log('saved',files.length);
  assert.ok(files.every(url=>url.startsWith(base)));
  assert.ok(files.includes(base+'assets/start/icon-512.png'));
  await ctx.close();ctx=null;
  await new Promise(resolve=>server.close(resolve));
  p=await browser();
  await ctx.setOffline(true);
  const shot=name=>p.screenshot({path:'tools/out/offline-'+name+'.png'});
  for(const path of ['index.html?installed=1','']){
    const response=await p.goto(base+path);
    assert.ok(response.fromServiceWorker());
    assert.deepEqual(await ready(p),files);
  }
  const bad=await p.evaluate(async urls=>{
    const missed=[];
    for(const url of urls){
      try{const response=await fetch(url,{cache:'no-store'});
        if(!response.ok||!(await response.arrayBuffer()).byteLength)missed.push(url);
      }catch{missed.push(url)}
    }
    return missed;
  },files);
  assert.deepEqual(bad,[]);
  await shot('menu');await p.tap('#startBtn');
  await p.waitForFunction(()=>__game.state().dialog);await p.waitForTimeout(500);await shot('dialog');
  await p.evaluate(()=>{CFG.bot.endings={night:1};CFG.bot.skill=1;__game.start();__game.setAuto(true);__game.setSpeed(18)});
  await p.waitForSelector('.burr',{timeout:45000});await shot('cats');
  await p.waitForFunction(()=>__game.state().ending,null,{timeout:45000});
  const state=await p.evaluate(()=>__game.state());console.log(state.ending,state.tasksWon);
  assert.equal(state.tasksWon,4);assert.equal(state.ending,'night');
  assert.deepEqual(errors,[]);console.log('Offline restart OK');
 }catch(e){console.error(errors);throw e}
 finally{
  if(ctx)await ctx.close();
  if(server.listening)server.close();
  fs.rmSync(profile,{recursive:true,force:true});
 }
})();
