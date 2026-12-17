// Exercise two releases on localhost without changing the shipped version.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const types={js:'text/javascript',html:'text/html',css:'text/css',png:'image/png',jpg:'image/jpeg',webmanifest:'application/manifest+json',webp:'image/webp'};
const version=fs.readFileSync('index.html','utf8').match(/id="gameVersion">v([^<]+)/)[1];
assert.ok(fs.readFileSync('sw.js','utf8').includes("prefix + '"+version+"'"));
let next=false;
const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.slice('/kefifi/'.length)||'index.html';
 if(!/^(index\.html|style\.css|manifest\.webmanifest|sw\.js|(?:lib|assets|model|src)\/[\w./-]+)$/.test(file)||!fs.existsSync(file)){
   res.writeHead(404);res.end();return;
 }
 res.setHeader('Content-Type',types[file.split('.').pop()]);
 res.setHeader('Cache-Control','no-store');
 if(next&&['index.html','sw.js'].includes(file))return res.end(fs.readFileSync(file,'utf8').replace(version,version+'-test'));
 fs.createReadStream(file).pipe(res);
});
fs.mkdirSync('tools/out',{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[];
 try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/kefifi/';
 for(const phone of [true,false]){
  next=false;
  const p=await b.newPage({viewport:phone?{width:844,height:390}:{width:1280,height:720},hasTouch:phone,isMobile:phone});
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const ready=()=>p.waitForFunction(()=>document.querySelector('#offlineStatus').textContent.includes('✓'));
  const shot=n=>p.screenshot({path:'tools/out/update-'+(phone?'phone-':'pc-')+n+'.png'});
  await p.goto(base);await ready();
  assert.equal(await p.isVisible('#updateNotice'),false);
  await shot('menu');
  if(phone)await p.tap('#startBtn');
  next=true;
  await p.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
  await p.waitForFunction(()=>!document.querySelector('#updateLink').hidden);
  if(phone){
    assert.equal(await p.isVisible('#updateNotice'),false);
    await p.keyboard.press('p');await p.tap('#menuBtn');
  }
  await p.waitForSelector('#updateNotice[open]');await shot('offer');
  await p.click('#laterUpdate');assert.equal(await p.isVisible('#updateNotice'),false);
  assert.equal(await p.textContent('#gameVersion'),'v'+version);
  await p.click('#updateLink');
  await p.click('#applyUpdate');
  await p.waitForFunction(()=>document.querySelector('#gameVersion')?.textContent.endsWith('-test'));
  await ready();
  await p.context().setOffline(true);await p.reload();await ready();
  assert.equal(await p.textContent('#gameVersion'),'v'+version+'-test');
  assert.equal(await p.isVisible('#updateNotice'),false);
  console.log(phone?'phone':'PC','later, apply, offline OK');
  await p.close();
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close();server.close()}
})()
