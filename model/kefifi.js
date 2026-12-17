// Y up, face towards +Z. Reference proportions from the 7.5 s frame.
function makeKefifi(T){
 const root=new T.Group(), V=T.Vector3, pi=Math.PI, tau=2*pi, {sin,cos,pow,abs}=Math;
 const skin=0xffdbb8, pink=0xff9ecb, rose=0xe85a9e, mint=0x70dedc, ice=0xb3edff,
 white=0xfff9ff, lilac=0xc4a2ed, gold=0xffdb69, honey=0xe9aa36, lemon=0xffec94, dark=0x261730;
 const colors=[pink,ice,white,lilac,mint,lemon], mat=new Map();
 let part;
 function group(name){part=new T.Group();part.name=name;root.add(part)}
 function mesh(g,c,x=0,y=0,z=0){
  if(!mat.has(c))mat.set(c,new T.MeshStandardMaterial({color:c,roughness:.65,side:T.DoubleSide}));
  let m=new T.Mesh(g,mat.get(c));part.add(m);m.position.set(x,y,z);return m
 }
 function ball(c,x,y,z,w,h=w,d=w,n=16){
  let m=mesh(new T.SphereGeometry(1,n,Math.max(5,n/2|0)),c,x,y,z);m.scale.set(w,h,d);return m
 }
 function rod(c,a,b,r,r2=r,n=16){
  let p=new V(...a),q=new V(...b),v=q.clone().sub(p);
  let m=mesh(new T.CylinderGeometry(r2,r,v.length(),n),c,...p.lerp(q,.5).toArray());
  m.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return m
 }
 function line(c,r,pts,closed=false,n=pts.length*3){
  let curve=new T.CatmullRomCurve3(pts.map(p=>new V(...p)),closed);
  return mesh(new T.TubeGeometry(curve,n,r,7,closed),c)
 }
 const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/n,i));
 const signed=(v,p)=>Math.sign(v)*pow(abs(v),p);
 // Closed horizontal rings, from bottom to top. Optional fluting and hem waves.
 function loft(c,x,y,z,rows,p=1,n=36,warp){
  let pos=[],idx=[];
  rows.forEach(([h,w,d,dx=0,dz=0],j)=>{
   for(let i=0;i<n;i++){
    let a=i*tau/n, [f,l]=warp?warp(a,j):[1,0];
    pos.push(dx+w*f*signed(sin(a),p),h+l,dz+d*f*signed(cos(a),p));
    let k=j*n+i,b=j*n+(i+1)%n;
    if(j)idx.push(k-n,b-n,k,k,b-n,b);
    if(i>0&&i<n-1){if(!j)idx.push(0,b,k);if(j===rows.length-1)idx.push(j*n,k,b)}
   }
  });
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return mesh(g,c,x,y,z)
 }
 function star(c,x,y,z,r,points=5){
  const s=new T.Shape();seq(points*2,(t,i)=>{let l=i%2?r*.38:r;s[i?'lineTo':'moveTo'](l*sin(t*tau),l*cos(t*tau))});s.closePath();
  return mesh(new T.ExtrudeGeometry(s,{depth:1,bevelSegments:1,bevelThickness:.6,bevelSize:.6}),c,x,y,z)
 }
 // The facial shapes are authored in head space, then converted to local
 // vertex deltas so they work with the same blink and neck bones in all clips.
 const faceNames=['Happy','Angry','Scream'];
 const unchanged=v=>v;
 const hide=v=>{v.z-=32;return v};
 function shape(m,happy,angry,scream=hide){
  m.updateMatrix();
  const inv=m.matrix.clone().invert(),g=m.geometry,a=g.attributes.position;
  g.morphAttributes.position=[happy,angry,scream].map((fn,k)=>{
   const data=new Float32Array(a.count*3);
   for(let i=0;i<a.count;i++){
    const v=new V().fromBufferAttribute(a,i).applyMatrix4(m.matrix);
    (fn||unchanged)(v).applyMatrix4(inv).toArray(data,i*3);
   }
   const target=new T.BufferAttribute(data,3);target.name=faceNames[k];return target
  });
  m.updateMorphTargets();
  return m;
 }
 // Details exclusive to a face rest inside the head, behind the skin.
 function detail(m,index){
  m.position.z-=32;
  const keys=[unchanged,unchanged,unchanged];keys[index]=v=>{v.z+=32;return v};
  return shape(m,...keys)
 }
 group('Head');
 rod(skin,[0,344,0],[0,401,0],24);
 loft(skin,0,0,0,[[380,39,39],[382,52,48],[392,60,54],[404,62,55],[457,62,55],[478,53,48],[483,34,32]],.67,64);
 for(let s of [-1,1]){
  let x=29*s;
  ball(skin,62*s,421,0,9,13,6);
  function blush(v){v.x=x+(v.x-x)*1.25;v.y=409+(v.y-403)*2.6;v.z+=4;return v}
  shape(ball(0xffafa9,38*s,403,51,10,3,1.3),blush,blush);
  for(let i=-1;i<=1;i++)detail(line(0xfb8698,.65,[[s*(36+i*4),406,57],[s*(38+i*4),410,57]]),0);
  function brows(v){v.y=437+.47*(s*v.x-14)+(v.y-455)*.45;v.z=62+(v.z-54)*.25;return v}
  shape(line(0x754133,1.7,[[s*14,455,56],[s*29,461,55],[s*42,459,51]]),null,brows);
  group("Eye "+s);
  ball(dark,x,425,52,22,23,4,32);
  ball(white,x,423,54,20,20,3,32);
  ball(0x171421,x-s*2,424,56,16,20,3,32);
  ball(0x5d415d,x-s*2,413,58,12,7,1);
  ball(0x16121d,x-s*2,417,59,12,9,1);
  ball(white,x+5,434,60,6.5,6,1);
  ball(white,x-8,415,60,2.4,2.6,1);
  // Keep the swept lashes below the upper rim and behind the glasses.
  const ink=0x100b19;
  line(ink,2.9,[[s*11,435,58],[s*22,442,58],[s*35,442,58],[s*44,436,57],[s*48,426,55],[s*48,418,54]]);
  function lash(x,y,dx,dy,w){
   const shape=new T.Shape();
   shape.moveTo(0,-w);
   shape.quadraticCurveTo(dx*.86,-w*.45,dx,dy);
   shape.quadraticCurveTo(dx*.55,dy*.35+w*.48,0,w);
   shape.quadraticCurveTo(-w*1.35,0,0,-w);
   shape.closePath();
   const m=mesh(new T.ExtrudeGeometry(shape,{depth:2,bevelEnabled:false,curveSegments:8}),ink,s*x,y,59);
   if(s<0){m.rotation.y=Math.PI;m.position.z+=2}
  }
  lash(38,440,15,9,3.8);
  lash(42,434,20,9,4.1);
  lash(46,426,17,8,3.7);
  lash(46,419,11,-4,2.1);
  function joy(v){
   v.y=429+(v.y-425)*.84;
   return v
  }
  function scowl(v){
   v.y=426+(v.y-425)*.60+(s*v.x-29)*.21;
   return v
  }
  for(const [i,m] of part.children.entries()){
   // Keep a pupil in view until the wine-coloured iris covers it.
   const lower=v=>{scowl(v);v.z-=4;return v};
   shape(m,joy,i>=2&&i<=4?lower:i===5||i===6?hide:scowl)
  }
  // Flower-shaped green catchlights, like the happy portrait.
  const fx=x-7,fy=422;
  for(let k=0;k<5;k++){
   const a=k*tau/5;
   detail(ball(0x91e751,fx+3.6*sin(a),fy+3.6*cos(a),61,2.7,2.7,1,10),0)
  }
  detail(ball(0xffffbd,fx,fy,62,2.4,2.4,.8),0);
  detail(star(white,x+9,421,61,3,4),0);
  detail(ball(white,x-10,431,61,1.4),0);
  const tilt=m=>{m.rotation.z=s*.21;return m};
  detail(tilt(ball(0x7e314d,x-s*2,426,57,16.5,12,2.3,32)),1);
  detail(tilt(ball(0x481e33,x-s*2,429,59,15.2,9,1,32)),1);
  detail(tilt(ball(0xb24e74,x-s*2,419,59,11.8,3.8,.7,24)),1);
  detail(ball(white,x+9*s,429,61,5,4.7,1),1);
  detail(ball(0xffdceb,x-3*s,428,61,1.3),1);
  part=root.children[0];
 }
 function smile(v){
  v.y=397+(v.y-397)*1.04+.033*v.x*v.x;v.x*=1.43;return v
 }
 function pout(v){
  v.x*=.60;v.y=398+(v.y-397)*.68;return v
 }
 shape(ball(0x71354b,0,397,55,8.7,9.3,1,32),smile,pout);
 shape(ball(0xff9da4,0,395,56,7.8,7.5,1,32),smile,pout);
 for(let s of [-1,1])shape(rod(white,[s*5,402,57],[s*5,399,57],1.6,.1),smile,pout);
 detail(ball(0xffccd1,0,392,57,7,2,.6),0);
 detail(ball(0xa34b5b,0,410,56,1.2,.9,.6),1);
 // A fitted dark shell replaces the visible skin on the jumpscare.
 const shell=loft(0x100c16,0,0,0,[[379,40,40],[381,53,49],[391,61,55],[403,63,56],[458,63,56],[479,54,49],[484,35,33]],.67,64);
 shell.scale.set(.86,.86,.86);shell.position.y=60;
 shape(shell,null,null,v=>{v.x/=.86;v.z/=.86;v.y=(v.y-60)/.86;return v});
 for(let s of [-1,1]){
  detail(ball(0x0b0810,28*s,430,54,21,19,3),2);
  detail(ball(0x9d1122,27*s,429,57,1.65,2.4,.6),2);
  detail(line(0x8d0d1d,2.6,[[s*22,394,56],[s*34,401,54],[s*42,410,52],[s*46,417,49]]),2);
  detail(line(0xdb1326,1.3,[[s*24,394,58],[s*36,403,55],[s*42,408,53]]),2);
 }
 function grin(c,w,h,z,offset){
  const m=ball(c,0,0,0,w,h,2,48),a=m.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i);
   a.setY(i,a.getY(i)+x*x*10/h);
   a.setZ(i,a.getZ(i)-x*x*2);
  }
  m.geometry.computeVertexNormals();m.position.set(0,395+offset,z);detail(m,2);
 }
 grin(0x7b0718,34,14,55,0);grin(0xd21629,30,11,57,-1);
 grin(0x270b18,28,5.5,59,3);grin(0xff6573,17,3.5,59,-6);
 for(let j=-4;j<=4;j++){
  const x=j*5.25,y=400+(x*x)*.012;
  const tooth=ball(j%2?0xeee2d8:0xfff9ef,x,y+1,61-x*x*.004,2.73,3.4+.9*cos(j*2),1.6);
  tooth.rotation.z=x*.021;detail(tooth,2);
  if(abs(j)<4)detail(ball(0xffc8c0,x,393+x*x*.008,61-x*x*.003,2.6,1.6,1),2);
 }
 group('Glasses');
 for(let s of [-1,1]){
  const points=[[5,441],[17,450],[50,454],[70,449],[63,414],[48,406],[23,406],[11,414]].map(([x,y])=>[x*s,y,69-x*.06]);
  line(pink,1.8,points,true,48);
  line(0xffb4d7,3,[[4*s,441,69],[25*s,452,68],[65*s,452,65],[71*s,449,61]]);
  line(pink,2.4,[[70*s,448,65],[71*s,444,40],[66*s,435,-9]]);
  star(white,52*s,404,72,13,4);star(white,70*s,422,68,6,4);star(ice,61*s,393,67,4,4);
 }
 line(pink,2.5,[[-7,438,69],[0,442,70],[7,438,69]]);
 group('Hair cap');
 ball(gold,0,456,-17,82,74,68,40);
 ball(gold,0,422,-45,72,46,43,32);
 // Swept, tapered locks with longitudinal highlights.
 function lock(path,width,depth,c,shine=true){
  let curve=new T.CatmullRomCurve3(path.map(a=>new V(...a)));
  let pts=curve.getPoints(32),pos=[],idx=[],streak=[];
  pts.forEach((v,i)=>{
   let t=i/32,w=pow(sin(pi*(.17+.83*t)),.56),u=curve.getTangent(t);
   let a=new V(-u.y,u.x,0).normalize(),b=new V().crossVectors(u,a).normalize();
   for(let j=0;j<12;j++){
    let ang=j*tau/12,q=v.clone().addScaledVector(a,width*cos(ang)*w).addScaledVector(b,depth*sin(ang)*w);
    pos.push(...q.toArray());let k=i*12+j,l=i*12+(j+1)%12;
    if(i)idx.push(k-12,l-12,k,k,l-12,l);
    if(j===3&&i>1&&i<28)streak.push(q.toArray());
   }
  });
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();mesh(g,c);
  if(shine)line(lemon,.92,streak,false,30)
 }
 for(let s of [-1,1]){
  group('Fringe '+s);
  for(let i=0;i<6;i++){
   let x=5+i*9;
   lock([[s*3,504,25],[s*x*.62,489,51],[s*x,463,61-i*.6],[s*(x+2),438+i*1.6,61-i*.8]],8,6,i%2?0xffde6d:0xffe57a);
  }
  lock([[s*16,509,24],[s*53,486,43],[s*64,438,45],[s*58,389,45],[s*34,368,48]],14,12,gold);
  lock([[s*44,501,12],[s*72,468,22],[s*78,412,21],[s*91,384,15],[s*111,386,10]],12,12,0xffdf71);
  group('Curls '+s);
  ball(pink,s*73,487,-42,27,25,25);
  for(let j=0;j<2;j++){
   let strand=seq(54,t=>[s*(62+10*t+21*sin(t*tau*2.15+j*pi)),474-t*(253-j*10),-90-19*cos(t*tau*2.15+j*pi)]);
   lock(strand,16,13,j?0xffdc65:0xffe786);
  }
  for(let j=0;j<4;j++){
   let path=seq(49,t=>{
    let a=t*tau*2.1+j*pi*.5,r=(j===3?33:26)*Math.min(t*9,1);
    return [s*(72+19*sin(pi*t)+r*cos(a)+6*t),483+10*sin(t*pi*3)-t*(j===2?211:270-j*8),-52+r*sin(a)-22*t]
   });
   lock(path,20,19,[gold,0xffe482,0xf6c24b,0xffd662][j]);
  }
  for(let j=0;j<3;j++){
   let y=458-j*65;
   lock([[s*75,y,-51],[s*128,y-14,-38],[s*137,y-45,-16],[s*115,y-65,1],[s*89,y-61,-22]],5,5,gold,false);
   lock([[s*98,y-15,-53],[s*82,y-52,-9],[s*115,y-78,2],[s*141,y-65,8]],8,7,0xffda63);
  }
 }
 group('Dress');
 loft(0x87d9e3,0,0,0,[[237,44,32],[251,40,29],[296,45,32],[347,53,35],[361,44,28],[367,26,24]],.68,64);
 loft(pink,0,0,0,[[309,47,34],[315,48,35],[342,52,36],[350,45,34]],.7,64);
 for(let s of [-1,1]){
  line(ice,6,[[39*s,344,32],[38*s,362,14],[38*s,363,-15],[39*s,344,-32]]);
  for(let i=0;i<5;i++){
   let x=s*(i*8+4);
   line(i%2?ice:mint,1.1,[[x,309,33-i*.9],[x*.92,274,31-i*.9],[x*.9,245,30-i*.85]]);
   ball(white,x,314,35-i*.95,4,3,2,10)
  }
 }
 for(let i=0;i<17;i++){
  let a=(i/16-.5)*pi;ball(i%2?white:lemon,35*sin(a),365-23*cos(a),37*cos(a)+2,3.8,3.8,3.8,10)
 }
 star(lemon,0,339,43,9);ball(pink,0,340,46,3);
 for(let i=0;i<3;i++)ball(white,0,326-13*i,37,3);
 group('Skirt');
 for(let [y,c,w] of [[207,white,72],[212,ice,74],[218,pink,75]]){
  loft(c,0,y,0,[[0,w,w*.69],[5,w-1,w*.68],[16,w-11,43],[238-y,52,37],[247-y,42,32]],1,144,(a,j)=>[1+.098*cos(a*12)*(1-j/4),3*sin(a*12)*(1-j/4)]);
 }
 loft(rose,0,0,0,[[241,44,34],[247,44,34]],1);
 seq(24,(t,i)=>{
  let a=t*tau,r=i%2?59:77;ball(white,r*sin(a),i%2?234:226,r*.7*cos(a),2.6,2.6,2.6,8)
 });
 for(let s of [-1,1])ball(ice,-23+s*9,244,34,11,7,5).rotation.z=s*.48;
 ball(white,-23,244,39,5);
 for(let s of [-1,1]){
  group('Arm '+s);
  let a=[s*56,333,0],b=[s*76,283,3],d=[s*94,218,14];
  rod(skin,a,b,18,14);ball(skin,...a,18);ball(skin,...b,14);
  for(let i=0;i<4;i++)rod(i%3?pink:white,[s*(62+i*1.6),319-4*i,1],[s*(64+i*1.6),315-4*i,1],18,18);
  group("Forearm "+s);rod(skin,b,d,14,12);rod(skin,d,[s*94,205,15],11);
  group("Beads "+s);
  for(let j=0;j<4;j++)seq(15,(t,i)=>{
   let a=t*tau;ball(colors[(j+i)%6],s*(88+j*1.15+14*cos(a)),237-j*5+4*cos(a),12+14*sin(a),3.7,3.7,3.7,8)
  });
  star(lilac,s*100,229,26,7);
  group("Hand "+s);
  let hand=mesh(new T.TorusGeometry(13,7.6,10,26,pi*1.34),skin,s*94,193,16);
  hand.rotation.z=-pi*.17;hand.scale.z=1.65;
  group('Leg '+s);
  let x=30*s;
  loft(skin,x,0,0,[[130,23,23,6*s],[165,24,24,3*s],[216,26,26]],.27);
  loft(ice,x,0,0,[[195,27,27],[224,27,27]],.25);
  loft(white,x,0,0,[[130,24,24,6*s],[153,25,25,4*s],[160,25,25,4*s]],.26,64,(a,j)=>[1,j===2?3*sin(16*a):0]);

  ball(s<0?ice:pink,x,181,25,13,7,2).rotation.z=-.42*s;
  ball(white,x,181,27,5,6,1).rotation.z=-.42*s;
  group('Shin '+s);
  ball(white,x+s*6,130,0,24,22,24);
  loft(white,x,0,0,[[82,23,23,10*s],[131,24,24,6*s]],.26);
  for(let i=-1;i<2;i++)ball(colors[i+1],x+s*6+i*13,124,24,2,6,1);
  x=41*s;
  for(let j=0;j<6;j++){
   if(j===0)group("Boot "+s);
   if(j===2)part=root.children.find(g=>g.name==="Shin "+s);
   let w=28+.5*sin(j*2);
   loft(j===5?mint:j%2?0xffd5ec:0xd9eeff,x,18*j,-2,[[0,w,31],[15,w+.6,32],[20,w,31]],.27)
  }
  loft(white,x,0,-2,[[106,30,33],[110,30,33]],.27);
  ball(ice,x,37,0,27,19,29);
  part=root.children.find(g=>g.name==="Boot "+s);
  ball(0xbdeff3,x,23,39,34,24,34);
  for(let k of [-1,1]){
   ball(ice,x+23*k,43,43,12,13,10);ball(white,x+23*k,44,49,8);
   ball(0x783c50,x+21*k,18,65,5,7,4);ball(white,x+21*k+1,21,69,1.7)
  }
  ball(white,x,15,71,13,10,6);ball(pink,x,18,77,5,4,3);
  line(0x8b5963,1,[[x-7,14,76],[x,10,77],[x+7,14,76]]);
  ball(pink,x,49,42,13,10,12);ball(0xffc7ea,x,59,42,5)
 }
 function cupcake(x,y,z,r,c,f){
  loft(c,x,y,z,[[0,r*.62,r*.62],[r*1.38,r,r],[r*1.52,r*1.05,r*1.05]],1,96,a=>[1+.045*cos(24*a),0]);
  ball(0xf6c991,x,y+1.56*r,z,r*.96,r*.32,r*.96);
  let path=seq(88,t=>[x+r*(.79-.75*t)*cos(3.55*t*tau),y+r*(1.78+1.32*t+.36*t**9),z+r*(.79-.75*t)*sin(3.55*t*tau)]);
  line(f,r*.255,path,false,100);ball(f,...path.at(-1),r*.255);line(white,r*.065,path.slice(0,79).map(([u,v,w])=>[x+(u-x)*1.24,v+3,z+(w-z)*1.24]),false,100);
  seq(12,(t,i)=>{let [a,b,d]=path[i*6];ball(colors[i%6],x+(a-x)*1.35,b+4,z+(d-z)*1.35,2.6,3,2.6,8)})
 }
 group("Strap");
 line(mint,6,[[-44,357,9],[-33,350,43],[10,298,48],[58,235,58],[71,244,10],[50,257,-35],[0,309,-40],[-44,354,-26]],true,72);
 for(let j=0;j<8;j++)ball(colors[j%6],-30+j*11,345-j*13,50+j*1.5,3);
 group("Cupcake bag");
 cupcake(61,191,66,31,0x3fcaca,0xf16ab4);star(lemon,76,275,84,6);
 group('Candy crown');
 line(pink,7,seq(21,t=>[78*cos(t*pi),445+81*sin(t*pi),0]));
 cupcake(27,515,-8,31,mint,white);ball(0xee81b9,39,620,-6,16);
 rod(pink,[23,503,9],[29,550,60],9);
 for(let s of [-1,1])line(pink,5,[[s*61,469,0],[s*55,509,18],[s*49+16,544,38]]);
 for(let s of [-1,1]){
  let x=s*53+(s<0?19:22),y=s<0?558:548,z=39;
  rod(white,[x+s*31,y-70,z-6],[x,y,z],2.6);
  ball(white,x,y,z,28,28,8,28);
  line(s<0?pink:lilac,2.9,seq(90,t=>[x+27*t*cos(t*tau*2.7),y+27*t*sin(t*tau*2.7),z+8-t*t*3]),false,100)
 }
 rod(white,[-134,467,27],[-66,536,27],4);
 for(let i=0;i<5;i++)rod(lilac,[-134+i*10,467+i*10,27],[-129+i*10,472+i*10,27],4.3);
 for(let i=0;i<4;i++)ball(i%2?ice:mint,-85+i*8,518+i*8,27,27,14,24).rotation.z=-.76;
 ball(pink,-9,540,41,13);
 for(let s of [-1,1])ball(pink,s*37,519,27,19,12,17);
 let badge=new T.Shape();badge.moveTo(-12,-27);for(let p of [[-21,8],[-11,25],[10,25],[21,8],[10,-27]])badge.lineTo(...p);badge.closePath();
 mesh(new T.ExtrudeGeometry(badge,{depth:4,bevelSize:2,bevelThickness:2}),0x469ba9,29,552,58).rotation.z=-.14;
 line(lilac,3,[[25,537,66],[31,568,66]]);line(lilac,3,[[17,558,66],[41,554,66]]);
 star(white,-61,481,65,13,4);star(ice,-34,503,68,6,4);
 return root
}
if(typeof module!=='undefined')module.exports=makeKefifi;
