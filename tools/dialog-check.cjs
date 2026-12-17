const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=require('url').pathToFileURL(require('path').resolve('index.html')).href;
require('fs').mkdirSync('tools/out',{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[];
 try{
 for(const [width,height] of [[1280,720],[844,390],[568,320]]){
 const p=await b.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.goto(url);await p.evaluate(()=>__game.start());await p.waitForFunction(()=>Dialog.isOpen());
 const shot=async n=>{
  await p.waitForTimeout(300);
  const a=await p.evaluate(()=>{
   const img=document.getElementById('dlgPortrait'),box=document.querySelector('#dialog .box').getBoundingClientRect();
   return [img.src.split('/').pop(),img.naturalWidth,box.top,box.bottom,__game.state().kefifiFace];
  });
  if(n!=='choices'){assert.equal(a[0],n+'.webp');assert.equal(a[4],n)}
  assert.ok(a[1]>0&&a[2]>=0&&a[3]<=height);
  await p.screenshot({path:'tools/out/dialog-'+width+'-'+n+'.png'});
 };
 const advance=()=>p.evaluate(()=>Dialog.key('Space'));
 for(let i=0;i<7;i++){
  await advance();
  if([0,1,5].includes(i))await shot(['happy','normal',null,null,null,'angry'][i]);
  if(i===6)assert.equal(await p.locator('#dlgPortrait').isVisible(),false);
  await advance();
 }
 await p.evaluate(()=>{while(Dialog.isOpen())Dialog.key('Space');Dialog.ask({who:'kefifi',face:'happy',text:'Ой, какие же вы грязные, пушистые! Можешь, пожалуйста, помочь их вычесать? А то я не очень умею.'},[{label:'Давай!'},{label:'Потом'}],()=>{});Dialog.key('Space')});
 await shot('choices');await p.locator('#dlgChoices .choice').first().click();
 await p.close();console.log(width,'OK');
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})()
