// Local, articulated tabbies. +X points towards the tail, +Z towards the player.
window.Cats = (() => {
  const T=THREE, C=CFG.cats, pi=Math.PI;
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group(); parent.add(g);g.position.set(x,y,z);return g;
  };
  const fur=new T.MeshLambertMaterial({vertexColors:true});
  // Combine the rigid details on each joint into a single draw call.
  function join(g){
    const points=[],normals=[],colors=[];
    for(const mesh of [...g.children]){
      if(!mesh.isMesh)continue;
      mesh.updateMatrix();
      const geo=mesh.geometry.applyMatrix4(mesh.matrix),{position,normal}=geo.attributes;
      const col=new T.Color(mesh.userData.color);
      for(const i of geo.index.array){
        points.push(position.getX(i),position.getY(i),position.getZ(i));
        normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
        colors.push(col.r,col.g,col.b);
      }
      g.remove(mesh);geo.dispose();
    }
    const geo=new T.BufferGeometry();
    for(const [name,arr] of Object.entries({position:points,normal:normals,color:colors}))
      geo.setAttribute(name,new T.Float32BufferAttribute(arr,3));
    g.add(new T.Mesh(geo,fur));
  }
  function part(g,geo,c,x,y,z,w,h,d,r=0){
    const o=new T.Mesh(geo,fur);o.userData.color=c;o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=r;g.add(o);return o;
  }
  const puff=(g,c,x,y,z,w,h,d,r)=>part(g,new T.SphereGeometry(1,w>.3?24:12,w>.3?16:9),c,x,y,z,w,h,d,r);
  const tuft=(g,c,x,y,z,w,h,d,r)=>part(g,new T.ConeGeometry(1,2,12),c,x,y,z,w,h,d,r);
  function stroke(g,c,r,...points){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    part(g,new T.TubeGeometry(path,10,r,6),c,0,0,0,1,1,1);
  }
  function model(parent,gold,girl){
    const coat=gold?0xc68a50:0x716056, shade=gold?0x69402c:0x332b31, light=gold?0xf0bc7f:0xb7a090;
    const milk=0xfff1d8, ink=0x291e28, rose=0xf28c90;
    const root=group(parent),body=group(root),head=group(body,-.78,1.27,.14);
    const open=group(head),joy=group(head),mad=group(head),ears=[],legs=[];
    puff(body,coat,.17,.83,0,1.06,.64,.59);
    puff(body,light,.04,.62,.08,.91,.39,.53);
    for(let i=0;i<6;i++){
      const x=-.36+i*.25,y=1.42-.32*(x-.17)**2;
      puff(body,shade,x,y-.14,0,.08,.19,.42,-.22);
      for(const s of [-1,1]){
        tuft(body,shade,x,y-.28,s*.43,.08,.21,.057,pi+.23);
        tuft(body,coat,x+.07,y-.04,s*.16,.135,.18,.16,-1.16);
      }
    }
    for(const s of [-1,1])for(const x of [-.54,.8]){
      const leg=group(root,x+(s<0?-.255:0),s<0?.69:.63,s*.32);legs.push(leg);
      puff(leg,s<0?shade:coat,0,-.17,0,.194,.398,.18);
      puff(leg,shade,0,-.275,0,.184,.053,.176);
      puff(leg,s<0?0xcdbbab:milk,-.052,-.502,.01,.217,.132,.179);
      for(let j=-1;j<2;j++)puff(leg,s<0?0xcdbbab:milk,-.15,-.531,j*.089,.121,.092,.084);
      join(leg);
    }
    const tail=group(body,.93,.84,-.13);
    for(let i=0;i<10;i++){
      const a=i*.19;
      puff(tail,i===9?shade:i%3===1?shade:coat,.77*Math.sin(a),.8*(1-Math.cos(a)),0,.255,.229,.23,a);
      for(const side of [-1,1]){
        const radial=.77+side*.19;
        tuft(tail,i%3===1?shade:coat,radial*Math.sin(a),.8-radial*Math.cos(a),.044,.086,.131,.079,a-pi/2-side*.5);
      }
    }
    join(tail);
    for(let i=0;i<13;i++){
      const x=-.35+i*.104, y=.257+.34*(x-.06)**2;
      tuft(body,light,x,y+.015,.156,.095,.134,.109,pi+.48+.25*Math.sin(i*31));
    }
    puff(body,milk,-.61,.78,.26,.487,.527,.414);
    for(let i=-3;i<=3;i++)tuft(body,i%2?milk:0xf5dfbe,-.63+i*.119,.644+.022*i*i,.53,.133,.237,.135,pi+i*.17);
    puff(head,coat,0,.016,0,.674,.565,.528);
    for(let i=-2;i<=2;i++){
      const x=i*.108;
      tuft(head,shade,x,.393,.392-.8*x*x,.059,.174-.024*Math.abs(i),.053,pi+i*.14);
    }
    for(const s of [-1,1]){
      const ear=group(head,.406*s,.365,0);ears.push(ear);
      tuft(ear,shade,0,.145,0,.264,.307,.157,-s*.32);
      tuft(ear,rose,.008*s,.155,.069,.18,.211,.119,-s*.32);
      tuft(ear,light,.095*s,.393,0,.059,.139,.049,-s*.38);
      for(let j=0;j<3;j++)tuft(ear,milk,s*(j-1)*.056,.077,.166,.035,.092,.034,-s*.55);
      join(ear);
      puff(head,light,.436*s,-.138,.19,.262,.248,.246);
      for(let i=0;i<4;i++)tuft(head,i===1?shade:i===3?milk:light,(.61-i*.039)*s,.007-i*.093,.208,.114,.18,.141,-s*(1.65+i*.18));
      const x=.263*s;
      puff(open,ink,x,.055,.471,.173,.197,.091);
      puff(open,gold?0xeabc4a:0xa7bf80,x,.048,.501,.149,.174,.089);
      puff(open,0x231928,x,.061,.55,.109,.147,.061);
      puff(open,0xffffff,x-.048,.134,.61,.039,.043,.018);
      puff(open,0xfffaeb,x+.04,.023,.61,.019,.019,.012);
      stroke(joy,ink,.025,[x-.124,.027,.535],[x,.104,.556],[x+.124,.027,.535]);
      puff(joy,rose,s*.417,-.087,.466,.083,.034,.024);
      puff(mad,ink,x,.028,.492,.14,.064,.067,s*.36);
      puff(mad,0xffdb68,x,.027,.553,.027,.04,.016);
      stroke(mad,shade,.032,[s*.114,.061,.555],[s*.282,.131,.536],[s*.431,.196,.439]);
      if(girl)for(const face of [open,joy,mad])for(let i=0;i<3;i++){
        const y=(face===open?.115:.04)+i*.04;
        stroke(face,ink,.017,[s*(.372-i*.016),y,.525],[s*(.456-i*.022),y+.025,.516],[s*(.506-i*.028),y+.072+i*.01,.505]);
      }
      puff(head,milk,s*.112,-.183,.493,.177,.133,.107);
      stroke(head,ink,.012,[0,-.18,.603],[s*.072,-.231,.602],[s*.137,-.208,.598]);
      for(let j=0;j<3;j++)stroke(head,0xfff7dc,.007,[s*.237,-.177-j*.029,.571],[s*.496,-.147-j*.061,.563],[s*.796,-.124-j*.101,.511]);
    }
    for(const s of [-1,1])for(let i=0;i<5;i++){
      tuft(head,i%2?milk:light,s*(.528-i*.056),-.246-i*.035,.277,.088,.137,.092,-s*(2.03+i*.105));
    }
    puff(head,milk,0,-.276,.387,.212,.118,.128);
    puff(head,0x9b5050,0,-.118,.601,.082,.051,.041);
    tuft(head,0xa35654,0,-.146,.606,.069,.045,.038,pi);
    puff(joy,rose,0,-.256,.59,.056,.059,.024);
    for(const g of [body,head,open,joy,mad])join(g);
    function pose(t,face='idle',walk=0,asleep=false,swipe=0){
      const phase=t*C.stride, happy=face==='happy', angry=face==='angry';
      body.position.y=.019*Math.sin(t*C.breathe)+walk*.047*Math.abs(Math.sin(phase));
      tail.rotation.z=.24*Math.sin(t*C.wag*(angry?2:1))-(asleep?.24:0);
      tail.rotation.y=asleep?1.64:0;
      head.rotation.z=happy?.135:angry?-.08:.042*Math.sin(t*C.wag);
      head.position.y=asleep?.82:1.27+(happy?.047:0);
      head.rotation.y=-walk*.95;
      open.visible=!asleep&&!happy&&!angry;joy.visible=happy||asleep;mad.visible=angry;
      ears.forEach((g,i)=>g.rotation.z=(i?1:-1)*(angry?-1.03:asleep?-.46:.047*Math.sin(phase)));
      legs.forEach((g,i)=>{g.rotation.z=walk*.48*Math.sin(phase+(i===1||i===2?pi:0));g.rotation.x=i===2?-swipe*1.95:0});
    }
    pose(0);
    return {root,pose};
  }
  const stage=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.1,20);
  lens.position.z=6;
  stage.add(new T.HemisphereLight(0xfff6ef,0xffdbeb,1.94));
  const key=new T.DirectionalLight(0xfff2db,2.1);key.position.set(-3,4,5);stage.add(key);
  const rim=new T.DirectionalLight(0xffe6c6,2.3);rim.position.set(1,2,-3);stage.add(rim);
  const names=['Буся','Эймос'];
  let room,pets,session=null,clock=0;
  function init(scene){
    room=scene;
    pets=[model(room,true,true),model(room,false,false)];
    for(const pet of pets){
      const shadow=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({transparent:true,opacity:.18,color:0x471727,depthWrite:false}));
      shadow.rotation.x=-pi/2;shadow.position.y=.018;shadow.scale.set(1.48,.61,1);
      pet.root.add(shadow);pet.shadow=shadow;
    }
    home(0);
  }
  function home(dt,waiting=false){
    if(session)return;
    clock+=dt;
    pets.forEach(({root,pose,shadow},i)=>{
      const t=clock+i*C.cycle*.51, phase=t%C.cycle/C.cycle;
      const out=phase<.25,rest=phase<.5&&!out,back=phase>=.5&&phase<.75;
      const k=waiting?1:out?phase*4:rest?1:back?3-phase*4:0;
      const asleep=k===0, moving=!waiting&&(out||back);
      const side=i?1:-1;
      // The sofa has a solid back. Jump to the aisle, then walk around an arm.
      const route=[[-.39,6+side*.31],[.068,6+side*.31],[.068,6+side*1.52],
        [-1.87,6+side*1.52],[-1.87,6+side*.85]];
      const u=Math.min(3.99999,k*4), seg=Math.floor(u), f=u-seg;
      const [x,z]=route[seg], dx=route[seg+1][0]-x,dz=route[seg+1][1]-z;
      const jump=Math.min(1,u);
      root.scale.setScalar(i?.236:.216);
      root.position.set(x+f*dx,.437*(1-jump)+.31*Math.sin(pi*jump)+.014,z+f*dz);
      root.rotation.y=moving?Math.atan2(dz,-dx)+(back?pi:0):asleep?pi+side*.38:-.51;
      root.scale.y*=asleep?.64:1;
      shadow.visible=asleep||jump===1;
      pose(t,waiting?'idle':rest?'happy':'idle',moving?1:0,asleep);
    });
  }
  function reset(){
    if(!session)return;
    session.el.removeEventListener('pointerdown',press);
    session.el.removeEventListener('click',keyboardClick);
    session.el.classList.remove('scratched');
    document.getElementById('game').classList.remove('grooming');
    for(const p of pets){room.add(p.root);p.root.visible=true}
    session=null;home(0);
  }
  // Coordinates use the same orthographic projection as the coat.
  const sites=[[-1.16,1.58],[-.65,1.66],[-.17,1.29],[.29,1.27],[.78,1.18],
    [-.95,.78],[-.51,.83],[-.05,.86],[.43,.86],[.93,.77],
    [-.63,.37],[-.205,.49],[.26,.49],[.8,.34],[1.55,1.22]];
  function round(index){
    const s=session;
    Object.assign(s,{index,remaining:C.seconds,hits:0,face:'idle',reaction:0,bot:C.botDelay,phase:'brush',elapsed:0});
    s.board.replaceChildren();
    s.label.textContent=names[index];
    for(const [j,p] of pets.entries()){
      p.root.visible=j===index;
      p.shadow.visible=false;
      p.root.position.set(0,0,0);p.root.rotation.y=0;p.root.scale.setScalar(1);
      p.pose(0);
    }
    s.queue=[];
    for(let i=0;i<C.count;i++)s.queue.push(sites[i%sites.length]);
    for(let i=s.queue.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[s.queue[i],s.queue[j]]=[s.queue[j],s.queue[i]];
    }
    fill();score();
  }
  function fill(){
    const s=session;
    while(s.queue.length&&s.board.childElementCount<C.visible){
      const [x,y]=s.queue.pop();
      const b=document.createElement('button');
      b.className='burr';if(x>1.3)b.dataset.tail='true';b.setAttribute('aria-label','Вычесать колючку');
      b.style.left=(50+x*20)+'%';b.style.top=((2.68-y)/3.18*100)+'%';
      b.innerHTML='<svg viewBox="0 0 42 42" aria-hidden="true"><path fill="#9c5935" stroke="#65331d" stroke-linejoin="round" stroke-width="2" d="M21 3l4 9 10-5-4 11 8 4-10 4 3 10-10-6-6 9-2-10-11 1 8-9-7-8 12 2Z"/><circle cx="21" cy="21" r="7" fill="#db9140"/><circle cx="18" cy="19" r="2" fill="#ffe5aa"/></svg>';
      s.board.append(b);
    }
  }
  function score(){
    const s=session;
    s.counter.textContent=s.hits+' / '+C.count;
    s.timer.textContent=Math.ceil(s.remaining)+' с';
    s.mistakes.textContent='Промахи  '+s.misses+' / '+C.misses;
    s.hint.textContent=s.phase==='leave'?'Мур-р-р!':s.phase==='scratch'?'Ой, царапки!':s.face==='angry'?'Ш-ш-ш! Осторожнее!':s.face==='happy'?'Мур-р-р!':'Нажимай на колючки в кружочках';
    s.el.style.setProperty('--time-left',s.remaining/C.seconds);
  }
  function conclude(win){
    const s=session;s.phase=win?'leave':'scratch';s.elapsed=0;
    s.board.replaceChildren();s.face=win?'happy':'angry';
    if(!win){s.el.classList.add('scratched');Sfx.scratch()}
    score();
  }
  function brush(b){
    const s=session;
    if(!s||s.phase!=='brush')return;
    s.reaction=C.reaction;
    if(b&&s.board.contains(b)){
      b.remove();s.hits++;s.face='happy';Sfx.purr();
      if(s.hits===C.count)return conclude(true);
      fill();
    }else{
      s.face='angry';s.misses++;Sfx.bad();
      if(s.misses>=C.misses)return conclude(false);
    }
    score();
  }
  function press(e){
    if(e.button!==0||!e.isPrimary||__game.state().scene!=='play')return;
    e.preventDefault();brush(e.target.closest('.burr'));
  }
  function keyboardClick(e){
    if(e.detail===0&&e.target.closest('.burr')&&__game.state().scene==='play')brush(e.target.closest('.burr'));
  }
  function start(el,finish){
    el.innerHTML='<div class="cat-header"><strong></strong><b></b><span></span><time></time><i></i></div><div class="cat-board"></div><div class="cat-tip"></div><div class="cat-claws"></div>';
    session={el,finish,misses:0,board:el.querySelector('.cat-board'),label:el.querySelector('strong'),counter:el.querySelector('b'),mistakes:el.querySelector('span'),timer:el.querySelector('time'),hint:el.querySelector('.cat-tip')};
    document.getElementById('game').classList.add('grooming');
    el.addEventListener('pointerdown',press);
    el.addEventListener('click',keyboardClick);
    for(const p of pets)stage.add(p.root);
    round(0);
  }
  function update(dt,auto){
    const s=session;if(!s)return;
    s.elapsed+=dt;
    const {root,pose}=pets[s.index];
    if(s.phase==='brush'){
      s.remaining=Math.max(0,s.remaining-dt);
      s.reaction-=dt;
      if(s.reaction<=0)s.face='idle';
      if(!s.remaining)conclude(false);
      else if(auto&&(s.bot-=dt)<=0){
        s.bot=C.botDelay;
        brush(Math.random()<CFG.bot.skill?s.board.firstElementChild:null);
      }
      score();
    }
    const leaving=s.phase==='leave', scratching=s.phase==='scratch';
    const progress=Math.min(1,s.elapsed/(leaving?C.depart:C.scratch));
    const swipe=scratching?Math.sin(progress*pi):0;
    root.position.x=leaving?-5*progress**2:0;
    root.scale.setScalar(1+.22*swipe);
    pose(s.elapsed,s.face,leaving?1:0,false,swipe);
    const tailTarget=s.board.querySelector('[data-tail]');
    if(tailTarget){
      const angle=.24*Math.sin(s.elapsed*C.wag*(s.face==='angry'?2:1));
      tailTarget.style.left=(50+(.93+.72*Math.cos(angle)-.38*Math.sin(angle))*20)+'%';
      tailTarget.style.top=((1.84-.38*Math.cos(angle)-.72*Math.sin(angle))/3.18*100)+'%';
    }
    if((leaving||scratching)&&progress>=1){
      if(leaving&&s.index===0)return round(1);
      s.phase='done';
      s.finish(leaving,leaving?'Буся и Эймос вычесаны!':s.remaining?'Слишком много промахов':'Время вышло');
    }
  }
  function render(renderer){
    if(!session)return false;
    const rect=session.board.getBoundingClientRect(), unit=5/rect.width;
    lens.left=-innerWidth*.5*unit;lens.right=-lens.left;
    lens.top=2.68+rect.top*unit;lens.bottom=lens.top-innerHeight*unit;
    lens.updateProjectionMatrix();renderer.render(stage,lens);return true;
  }
  return {init,reset,home,start,update,render};
})();
