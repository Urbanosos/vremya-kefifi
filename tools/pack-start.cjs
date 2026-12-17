// Render launcher sizes from the same illustration as the menu, without a network connection.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage();
  const files=await page.evaluate(async src=>{
    const image=new Image();image.src=src;await image.decode();
    const canvas=document.createElement('canvas'),out={};
    for(const size of [512,192,180,48]){
      canvas.width=canvas.height=size;
      const ctx=canvas.getContext('2d',{alpha:false});
      ctx.imageSmoothingQuality='high';
      ctx.fillStyle='#ffbad7';ctx.fillRect(0,0,size,size);
      const side=size===48?302:410;
      ctx.drawImage(image,515-side/2,337-side/2,side,side,0,0,size,size);
      out['icon-'+size+'.png']=canvas.toDataURL();
    }
    const art=document.createElement('canvas');art.width=image.width;art.height=image.height;
    art.getContext('2d').drawImage(image,0,0);
    out['kefifi.webp']=art.toDataURL('image/webp',.94);
    return out;
  },'data:image/png;base64,'+fs.readFileSync('assets/start/kefifi.png','base64'));
  for(const [name,url] of Object.entries(files))fs.writeFileSync('assets/start/'+name,Buffer.from(url.split(',')[1],'base64'));
 }finally{await browser.close()}
})();
