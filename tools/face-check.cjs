const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs');
const url=require('url').pathToFileURL(require('path').resolve('model/index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('tools/out',{recursive:true});
  const errors=[];
  for(const [width,height] of [[1200,900],[844,390],[390,844]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000});
   p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.goto(url);assert.deepEqual(errors,[]);
   const click=async (group,i)=>p.locator(group+' button').nth(i)[width<1000?'tap':'click']({timeout:3000});
   await click('section',4);await click('#faces',4);
   for(const i of [1,2,3,0]){
    await click('#faces',i);
    await p.waitForFunction(()=>!rig.changing,null,{timeout:3000});
    assert(await p.evaluate(i=>{let count=0;girl.traverse(m=>{if(m.morphTargetInfluences?.every((v,k)=>v===+(i===k+1)))count++});return count>20&&paused},i));
    if(i===1)await p.screenshot({path:'tools/out/face-'+width+'.png'});
   }
   await click('#faces',4);
   await p.screenshot({path:'tools/out/figure-'+width+'.png'});
   if(width===1200){
    const sheet=await p.evaluate(()=>{
     const board=document.createElement('canvas');board.width=1280;board.height=1152;
     const c=board.getContext('2d');c.fillStyle='#ffeff6';c.fillRect(0,0,1280,1152);
     zoom=3.45;pitch=.02;
     for(let i=0;i<4;i++){
      rig.pose(modes[i],i===3?.5:.2);girl.updateMatrixWorld(true);
      const v=rig.byName.Neck.localToWorld(new T.Vector3(0,45,38));
      center=v.y;
      for(let j=0;j<4;j++){
       rig.setFace(rig.expressions[j],true);draw();
       c.drawImage(canvas,Math.round(600+v.x*3.85-320),162,640,576,j*320,i*288,320,288);
      }
     }
     return board.toDataURL().split(',')[1]
    });
    fs.writeFileSync('tools/out/faces.png',Buffer.from(sheet,'base64'));
    const line=await p.evaluate(async data=>{
     const src=new Image();src.src=data;await src.decode();
     const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=334;
     const c=canvas.getContext('2d');c.fillStyle='#ffeff6';c.fillRect(0,0,1280,334);
     c.drawImage(src,0,0);c.fillRect(0,288,1280,46);
     c.font='600 21px system-ui';c.fillStyle='#70335e';c.textAlign='center';
     for(let i=0;i<4;i++)c.fillText(faceButtons[i].textContent,i*320+160,317);
     return canvas.toDataURL().split(',')[1]
    },'data:image/png;base64,'+sheet);
    fs.writeFileSync('model/expressions.png',Buffer.from(line,'base64'));
   }
   await p.close();
  }
  assert.deepEqual(errors,[]);console.log('Face controls OK, no console errors');
 }finally{await browser.close()}
})()
