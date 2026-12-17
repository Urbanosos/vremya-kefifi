// Render a synchronized comparison from the same Three.js rig as the viewer.
const {chromium}=require('playwright-core'),fs=require('fs');
const url=require('url').pathToFileURL(require('path').resolve('model/index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:360,height:480}});
  await p.goto(url);
  await p.evaluate(()=>{
   pause(true);
   renderer.setSize(300,420);
   window.board=document.createElement('canvas');board.width=900;board.height=452;
   window.frame=t=>{
    const c=board.getContext('2d'),g=c.createLinearGradient(0,0,900,450);
    g.addColorStop(0,'#ffecf6');g.addColorStop(.5,'#fff7ec');g.addColorStop(1,'#eee8ff');
    c.fillStyle=g;c.fillRect(0,0,900,452);
    c.textAlign='center';c.font='600 18px system-ui';c.fillStyle='#753764';
    Object.assign(cam,{top:380,bottom:-380,left:-380*300/420,right:380*300/420});
    cam.updateProjectionMatrix();cam.position.set(0,465,1800);cam.lookAt(0,310,0);
    ['walk','run','dance'].forEach((name,i)=>{
     rig.pose(name,t*[4,6,1][i]*CFG.motion[name]);
     girl.rotation.y=[-.63,1.21,0][i];renderer.render(scene,cam);
     c.drawImage(canvas,300*i,0);c.fillText(['Ходьба','Бег','Танец'][i],300*i+150,430)
    });
    return board.toDataURL().split(',')[1]
   }
  });
  fs.mkdirSync('tools/out/motion',{recursive:true});
  for(let i=0;i<75;i++){
   const data=await p.evaluate(t=>frame(t),i/75);
   fs.writeFileSync('tools/out/motion/'+i+'.png',Buffer.from(data,'base64'));
  }
 }finally{await browser.close()}
})()
