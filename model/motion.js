// Rest pivots in model space. Rigid parts preserve the avatar's block proportions.
function rigKefifi(T,model,timing){
 const joints=[],byName={},parts=new Map(model.children.map(m=>[m.name,m]));
 function joint(name,parent,x,y,z,...groups){
  const bone=new T.Bone(),origin=new T.Vector3(x,y,z);
  bone.name=name;
  bone.position.copy(origin);
  if(parent)bone.position.sub(parent.origin);
  (parent||model).add(bone);
  bone.origin=origin;bone.rest=bone.position.clone();bone.groups=groups;
  for(const key of groups){
   const mesh=parts.get(key);
   if(!mesh)throw Error('Missing part: '+key);
   mesh.position.copy(origin).negate();bone.add(mesh);
  }
  joints.push(bone);byName[name]=bone;return bone;
 }
 const hips=joint('Hips',null,0,216,0);
 const body=joint('Spine',hips,0,239,0,'Dress','Strap');
 const head=joint('Neck',body,0,376,0,'Head','Glasses','Hair cap','Candy crown');
 const skirt=joint('SkirtSwing',body,0,245,0,'Skirt');
 const bag=joint('Purse',body,58,246,61,'Cupcake bag');
 const sides=[-1,1].map(s=>{
  const id=s<0?'.R':'.L',at=(n,p,x,y,z,g)=>joint(n+id,p,s*x,y,z,g+' '+s);
  const thigh=at('Thigh',hips,30,216,0,'Leg');
  const knee=at('Knee',thigh,36,130,0,'Shin');
  const ankle=at('Ankle',knee,41,37,0,'Boot');
  const arm=at('Shoulder',body,56,333,0,'Arm');
  const elbow=at('Elbow',arm,76,283,3,'Forearm');
  return {s,thigh,knee,ankle,arm,elbow,
   wrist:at('Wrist',elbow,94,208,15,'Hand'),
   beads:at('Bracelets',elbow,90,230,12,'Beads'),
   eye:at('Blink',head,29,424,53,'Eye'),
   fringe:at('Bangs',head,30,494,23,'Fringe'),
   curls:at('Ringlets',head,73,487,-42,'Curls')};
 });
 const {sin,cos,PI,max,min,abs,acos,atan2,hypot}=Math,tau=2*PI;
 const clamp=(n,l,h)=>max(l,min(n,h));
 // Source frame, turn (degrees), lean, arm spread R/L, forward reach, elbow bend,
 // right/left heel lift, lateral shift, bounce. One revolution per 25 frames.
 const beats=[
 [0,0,-.12,.45,-.04,.58,1.14,0,0,8,0],
 [2,0,-.04,.12,.08,.82,1.29,0,0,-7,-4],
 [4,0,.06,.02,.1,.76,1.32,0,0,1,1],
 [6,0,0,.12,.12,.36,.95,0,0,0,-12],
 [7,0,0,1.26,1.26,.12,.35,0,0,0,0],
 [8,-6,-.19,1.45,1.5,.14,.4,0,10,7,1],
 [9,-9,-.08,1.24,1.5,.16,.53,0,4,0,-9],
 [10,-13,.06,1.52,1.56,.21,.6,0,24,-14,9],
 [11,-37,.1,1.5,1.46,.21,.55,0,61,-22,13],
 [12,-80,.08,1.36,1.46,.2,.4,0,77,-23,6],
 [13,-113,.04,1.38,1.33,.16,.38,0,55,-16,0],
 [14,-146,.03,1.28,1.18,.21,.42,0,26,-8,-7],
 [15,-181,0,1.2,1.23,.1,.45,10,0,4,-5],
 [16,-215,-.04,1.48,1.33,.13,.43,38,0,15,0],
 [17,-256,-.09,1.45,1.28,.16,.5,59,0,19,6],
 [18,-291,-.06,1.28,1.28,.1,.5,34,0,16,2],
 [19,-335,.02,1.22,1.33,.19,.4,6,0,8,-9],
 [20,-360,0,1.2,1.2,.23,.43,0,0,0,0],
 [21,-367,.06,.15,.13,.52,.9,0,0,-6,-8],
 [22,-362,.08,.04,.03,.77,1.24,0,0,-9,-2],
 [24,-360,-.04,.29,.12,.74,1.22,0,0,4,-4]
 ];
 function dancePose(f){
  const n=beats.length;
  let i=beats.findIndex(row=>row[0]>f);if(i<0)i=n;
  function value(k,col){
   const loop=Math.floor(k/n);
   return beats[(k+n)%n][col]+(col===0?25:col===1?-360:0)*loop;
  }
  const t=(f-value(i-1,0))/(value(i,0)-value(i-1,0));
  return beats[0].map((_,c)=>{
   const [a,b,d,e]=[-2,-1,0,1].map(k=>value(i+k,c));
   return b+.5*t*(d-a+t*(2*a-5*b+4*d-e+t*(3*(b-d)+e-a)));
  });
 }
 // Solve thigh and shin angles for a target ankle. Allow toe roll before liftoff.
 function step({thigh,knee,ankle},z,height,pitch,spread){
  const a=86,b=93;
  const sole=max(37*cos(pitch)+34*abs(sin(pitch)),14*cos(pitch)+73*sin(pitch)+24);
  const down=216+hips.position.y-hips.rest.y-height-sole;
  const dist=clamp(hypot(z,down),abs(a-b)+.01,a+b);
  const bend=acos(clamp((dist*dist-a*a-b*b)/(2*a*b),-1,1));
  const angle=-atan2(z,down)-atan2(b*sin(bend),a+b*cos(bend));
  thigh.rotation.set(angle,0,spread,'ZXY');
  knee.rotation.x=bend;ankle.rotation.set(pitch-angle-bend,0,-spread);
 }
 function pose(mode,seconds){
  const u=(seconds/timing[mode])%1,p=tau*u,run=mode==='run',moving=run||mode==='walk',dance=mode==='dance';
  const d=dance?dancePose(25*u):null;
  const turn=dance?d[1]*PI/180:0;
  const twirl=dance?clamp(abs(dancePose(25*u+.01)[1]-dancePose(25*u)[1])/.36,0,1):0;
  const phase=dance?p*4:p, swing=sin(phase), bounce=cos(2*phase);
  const strength=moving?(run?1:.52):dance?.77:.075;
  const lean=moving?(run?.21:.045):dance?.035*cos(phase):.018*sin(p);
  const roll=dance?d[2]:moving?.045*swing:.021*sin(p);
  const lift=moving?(run?-14+12*bounce:-10-5*bounce):dance?d[10]-4:-2+1.6*sin(p);
  hips.position.set(dance?d[9]:moving?-5*swing:3*sin(p),216+lift,0);
  hips.rotation.y=turn;
  body.rotation.set(lean,moving?-.12*cos(p):.07*sin(phase),roll,'YXZ');
  head.rotation.set(-lean*.72+.03*sin(phase*2-.5),-.7*body.rotation.y+.04*sin(phase),roll*.42);
  const lag=sin(2*phase-1.1);
  skirt.rotation.set(-lean+.09*strength*lag,-twirl*.22+strength*.11*cos(phase-.65),-.8*roll+.09*strength*sin(phase-.8));
  skirt.scale.set(1+.15*twirl,1-.16*twirl+.045*strength*lag,1+.18*twirl+.1*strength);
  bag.rotation.set(-.24*strength*sin(phase-.8),.17*strength*swing,.22*strength*sin(phase-1)+roll);
  bag.position.copy(bag.rest);bag.position.y+=strength*6*lag;bag.position.z+=strength*(12+10*sin(phase-.6));
  for(const a of sides){
   const {s,arm,elbow,wrist,beads,eye,fringe,curls}=a;
   const q=p+(s<0?PI:0),forward=cos(q);
   const airborne=max(0,-sin(q));
   const heel=dance?max(0,d[s<0?7:8]):0;
   if(moving){
    const flight=run?max(0,bounce-.35)*22:0;
    const z=(run?79:64)*forward-(run?34:7)*airborne*airborne;
    const pitch=airborne*(run?.85:.34)*(1-.68*forward);
    step(a,z,flight+(run?59:18)*airborne**2,pitch,0);
   }else step(a,-heel*.99,heel,heel*.011,dance?s*heel*.0035:0);
   const spread=dance?d[s<0?3:4]:moving?.045+.025*forward:.025*sin(p);
   const reach=dance?-d[5]:moving?(run?.84:.49)*forward+(run?.28:.06):-.035*sin(p);
   arm.rotation.set(reach,0,s*spread,'ZXY');
   elbow.rotation.set(dance?-d[6]:moving?(run?-1.26+.2*forward:-.35+.14*forward):-.08,
    dance?-s*.49*d[5]:s*.04,dance?-s*.24*d[5]:0,'YXZ');
   wrist.rotation.set(.16*strength*sin(phase-.4),0,s*.14*strength*cos(2*phase));
   beads.position.y=beads.rest.y+2.2*strength*sin(2*phase-.6*s);
   curls.rotation.set(strength*(.13+.14*sin(2*phase-.92+s*.21))+.1*lean,
     twirl*.32+.09*strength*sin(phase-.7),-roll*.8+s*(.17*twirl+.06*strength*lag)+.047*strength*cos(phase));
   fringe.rotation.set(.06*strength*lag,0,-roll*.33+.02*strength*cos(phase));
   const blink=clamp(1-abs(u-.72)*timing[mode]/.098,0,1);
   eye.scale.y=1-.94*(moving?0:blink*blink);
  }
 }
 // Facial weights update separately so motion can be paused or switched.
 const facial=[];
 model.traverse(m=>{if(m.morphTargetDictionary?.Happy!==undefined)facial.push(m)});
 const expressions=['normal','happy','angry','scream'];
 let expression='normal',progress=1;
 const weights=[0,0,0],start=[0,0,0];
 function setFace(name,instant=false){
  if(!expressions.includes(name))throw Error('Unknown expression: '+name);
  if(name===expression&&!instant)return;
  progress=instant||name==='scream'||expression==='scream'?1:0;
  expression=name;
  start.splice(0,3,...weights);
  advanceFace(0);
 }
 function advanceFace(dt){
  progress=min(1,progress+dt/timing.blend);
  const k=progress*progress*(3-2*progress);
  for(let i=0;i<3;i++)weights[i]=start[i]*(1-k)+(expressions[i+1]===expression?k:0);
  for(const m of facial)for(let i=0;i<3;i++)m.morphTargetInfluences[i]=weights[i];
 }
 const tracks=joints.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
 let mode='idle',clock=0,fade=1;
 function play(next,instant=false){
  if(instant){mode=next;clock=0;fade=1;pose(mode,0);return}
  if(mode===next)return;
  for(const f of tracks){f.p.copy(f.b.position);f.q.copy(f.b.quaternion);f.s.copy(f.b.scale)}
  mode=next;clock=0;fade=0;
 }
 function advance(dt){
  if(progress<1)advanceFace(dt);
  clock+=dt;fade=min(1,fade+dt/timing.blend);pose(mode,clock);
  if(fade<1)for(const {b,p,q,s} of tracks){
   const w=1-fade*fade*(3-2*fade);
   b.position.lerp(p,w);b.quaternion.slerp(q,w);b.scale.lerp(s,w);
  }
 }
 return {joints,byName,play,advance,pose,setFace,advanceFace,expressions,get changing(){return progress<1}};
}
if(typeof module!=='undefined')module.exports=rigKefifi;
