// Static apartment finish. UVs are in metres, all maps work from file://.
window.Interior = function (scene, obj, mat) {
  const T = THREE, maps = {}, cache = {}, pi = Math.PI;
  const scales = {floor:3, boards:2, wall:1.55, oak:1.2, cloth:.45, damask:.65, stone:1.6, tile:1.2};
  for (const [id, url] of Object.entries(InteriorMaps)) {
    const tex = new T.TextureLoader().load(url, t => {
      if (id === 'floor' || id === 'oak') return;
      // Preserve weave and mineral grain while tinting each piece separately.
      const c = document.createElement('canvas');
      c.width = t.image.width;
      c.height = t.image.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(t.image,0,0);
      const img = ctx.getImageData(0,0,c.width,c.height), p = img.data;
      let avg = 0;
      for(let i=0;i<p.length;i+=4) avg += p[i];
      avg /= p.length/4;
      for(let i=0;i<p.length;i+=4) p[i]=p[i+1]=p[i+2]=218+(p[i]-avg)*(id==='damask'?4:id==='cloth'?1.5:id==='wall'?.39:id==='tile'?.65:1.1);
      ctx.putImageData(img,0,0);
      t.image=c;
      t.needsUpdate=true;
    });
    tex.wrapS=tex.wrapT=['cloth','wall'].includes(id)?T.MirroredRepeatWrapping:T.RepeatWrapping;
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    tex.repeat.setScalar(1/scales[id]);
    maps[id]=tex;
  }
  function finish(id,color='#ffffff') {
    return cache[id+color] ||= new T.MeshPhongMaterial({map:maps[id],color,
      specular:['stone','tile','floor','boards'].includes(id)?0x282421:0x090807,shininess:26});
  }
  const wood=finish('oak'), dark=finish('oak','#8c695e'), brass=new T.MeshPhongMaterial({color:0xc39a62,specular:0xffe6bd,shininess:48});
  const cloth=c=>finish('cloth',c);
  function put(geo,m,x,y,z,parent=scene){
    const mesh=new T.Mesh(geo,typeof m==='string'?mat(m):m);
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function box(w,h,d,m,x,y,z,parent,r=0) {
    const step = Math.max(w,h,d)>2.2 ? .14 : .105;
    r=Math.min(r,w*.48,h*.48,d*.48);
    const count=v=>Math.max(r?5:1,Math.ceil(v/step));
    const geo=new T.BoxGeometry(w,h,d,count(w),count(h),count(d));
    const {position:p,normal:n,uv}=geo.attributes;
    const v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(w/2-r,h/2-r,d/2-r);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);
      if(r){
        // Concentrate two edge loops on the bevel, retain flat face normals.
        for(const [axis,len] of [['x',w],['y',h],['z',d]]){
          const k=count(len), u=(v[axis]/len+.5)*k;
          const margin=Math.min(u,k-u);
          v[axis]=Math.sign(v[axis])*(margin<2?len/2-r*margin/2:(len/2-r)*(k-2*margin)/(k-4));
        }
        a.set(Math.sign(v.x)*Math.min(b.x,Math.abs(v.x)),Math.sign(v.y)*Math.min(b.y,Math.abs(v.y)),Math.sign(v.z)*Math.min(b.z,Math.abs(v.z)));
        v.sub(a).normalize();
        n.setXYZ(i,v.x,v.y,v.z);
        v.multiplyScalar(r).add(a);p.setXYZ(i,v.x,v.y,v.z);
      }
      if(m.map) uv.setXY(i,Math.abs(n.getX(i))>.7?v.z+z:v.x+x,Math.abs(n.getY(i))>.7?v.z+z:v.y+y);
    }
    const mesh=put(geo,m,x,y+h/2,z,parent);
    mesh.userData.solid=true;
    return mesh;
  }
  const soft=(w,h,d,c,x,y,z,g)=>box(w,h,d,cloth(c),x,y,z,g,.085);
  const cyl=(r,h,m,x,y,z,g,r2=r)=>put(new T.CylinderGeometry(r,r2,h,24),m,x,y+h/2,z,g);
  const ring=(r,t,m,x,y,z,g)=>put(new T.TorusGeometry(r,t,6,36),m,x,y,z,g);
  function pipe(points,r,m,g){
    const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    return put(new T.TubeGeometry(curve,20,r,7),m,0,0,0,g);
  }
  function panel(w,h,n,m,material,fn,g){
    const geo=new T.PlaneGeometry(w,h,n,m), {position:p,uv}=geo.attributes;
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      p.setXYZ(i,...fn(u,v));uv.setXY(i,u*w,v*h);
    }
    geo.computeVertexNormals();
    const fabric=material.clone();fabric.side=T.DoubleSide;
    return put(geo,fabric,0,0,0,g);
  }
  function duvet(x,z,w,d,y,c,g){
    panel(w+.5,d+.3,68,48,cloth(c),(u,v)=>{
      const a=2*u-1, s=Math.max(0,Math.abs(a)-.8)*5,t=Math.max(0,v-.84)/.16;
      const drop=Math.max(s,t), f=.009*Math.sin(36*a+8*v)+.006*Math.sin(53*v+9*a)+.014*Math.sin(13*a-6*v);
      return [x+Math.sign(a)*(Math.min(.8,Math.abs(a))*w/.8/2+s*(.05+f)),
        y+f+.035*Math.exp(-((v-.08)**2)*500)-.29*drop**1.5,
        z-d/2+Math.min(v/.84,1)*d+t*(.05+f)];
    },g);
  }
  function windowDress(x,z,ry,c,w){
    const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=ry;
    box(w+.14,.045,.113,'#fbf8ee',0,.86,.041,g,.01);
    box(w+.72,.025,.025,brass,0,2.4,.155,g);
    for(const side of [-1,1]){
      box(.05,1.35,.07,'#fff',side*w/2,.88,.04,g);
      panel(.52,2.36,60,24,cloth(c),(u,v)=>[
        side*(w/2+.065)+(u-.5)*(.53-.12*v)+.025*Math.sin(v*5),
        .035+2.35*v+.014*Math.sin(19*u)*(1-v),
        .154+(.045+.02*(1-v))*Math.sin(11*pi*u+.5*Math.sin(5*v))],g);
      for(let i=0;i<6;i++)ring(.026,.004,brass,side*(w/2+.065)+(i-2.5)*.069,2.39,.155,g).rotation.y=pi/2;
    }
  }
  function skyline(){
    const c=document.createElement('canvas');c.width=c.height=512;
    const ctx=c.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,410);
    grad.addColorStop(0,'#67749c');grad.addColorStop(.8,'#ffe5da');grad.addColorStop(1,'#ffb781');
    ctx.fillStyle=grad;ctx.fillRect(0,0,512,512);
    for(let i=0;i<15;i++){
      const h=245+(i*71)%140;
      ctx.fillStyle=i%2?'#535471':'#41455e';ctx.fillRect(i*36,h,36,300);
      ctx.fillStyle='#ffdf98';
      for(let j=0;j<39;j++)if((i*3+j*13)%11<4)ctx.fillRect(i*36+4+j%3*10,h+11+Math.floor(j/3)*16,5,7);
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    for(const pane of [obj.windowGlass,...obj.extraWindows])pane.material.map=map;
  }
  // Bake contact shading into static vertices once. Batch by room and surface,
  // leaving the scripted props and all emissive/transparent meshes independent.
  function floorShadows(contacts){
    // One transparent overlay for broad penumbrae and small feet on the floor.
    const c=document.createElement('canvas');c.width=2048;c.height=1712;
    const ctx=c.getContext('2d');
    ctx.scale(c.width/12.3,c.height/10.3);ctx.translate(6.1,1.8);
    const shadows=[
      [-3.7,5.5,1.61,1.37,.64],[-.59,6,1.13,1.95,.74],[.6,6,.66,.85,.58],
      [-1.25,-.68,1.49,1.7,.8],[4.1,-.58,1.68,1.83,.81],[1.2,.95,.58,.54,.56],
      [-3.05,.29,.52,.7,.62],[-5.05,.29,.52,.7,.62],[-.35,-1.4,.33,.32,.6],
      ...contacts
    ];
    for(const [x,z,w,d,a] of shadows){
      ctx.save();ctx.translate(x,z);ctx.scale(w,d);
      const grad=ctx.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,'rgba(24,12,10,'+a+')');
      grad.addColorStop(.52,'rgba(24,12,10,'+a*.46+')');
      grad.addColorStop(1,'rgba(24,12,10,0)');
      ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    put(new T.PlaneGeometry(12.3,10.3),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),.05,.015,3.35).rotation.x=-pi/2;
  }
  function bake(){
    skyline();
    scene.updateMatrixWorld(true);
    const skip=new Set([obj.remote,obj.tv,obj.wardrobeDoor,obj.key,obj.flame,obj.fanBlades]);
    const meshes=[], solids=[], batches=new Map(), contacts=[];
    function visit(o){
      if(skip.has(o))return;
      if(o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial && !o.material.emissive?.getHex()){
        const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);
        geo.computeBoundingBox();
        const b=geo.boundingBox;
        meshes.push({geo,b,o});
        if(b.min.y<.02 && b.max.y>.028 && b.max.x-b.min.x<.4 && b.max.z-b.min.z<.4){
          contacts.push([(b.max.x+b.min.x)/2,(b.max.z+b.min.z)/2,.13,.13,.66]);
        }
        if(o.userData.solid && b.getSize(new T.Vector3()).length()>.16)solids.push(b);
      }
      o.children.forEach(visit);
    }
    visit(scene);
    floorShadows(contacts);
    for(const {geo,b,o} of meshes){
      const center=b.getCenter(new T.Vector3()),m=o.material;
      const zone=center.z<1.8?(center.x<-2?'bath':center.x>2?'parents':'kids'):center.z<3.4?'hall':center.x<-2?'kitchen':'living';
      const key=zone+':'+(m.map?.uuid||'flat')+':'+m.side+':'+m.type;
      if(!batches.has(key))batches.set(key,{m,parts:[],vertices:0,indices:0});
      const batch=batches.get(key);
      const {position:p,normal:n}=geo.attributes;
      const bounds=b.clone().expandByScalar(.39);
      const near=solids.filter(q=>q!==b && q.intersectsBox(bounds));
      const colors=new Float32Array(p.count*3);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
        let shade=0;
        for(const q of near){
          const dx=Math.max(q.min.x-x,0,x-q.max.x),dy=Math.max(q.min.y-y,0,y-q.max.y),dz=Math.max(q.min.z-z,0,z-q.max.z);
          const dist=dx*dx+dy*dy+dz*dz;
          if(dist>.16)continue;
          if(n.getX(i)*(n.getX(i)>0?q.max.x-x:q.min.x-x)+n.getY(i)*(n.getY(i)>0?q.max.y-y:q.min.y-y)+n.getZ(i)*(n.getZ(i)>0?q.max.z-z:q.min.z-z)<.003)continue;
          shade=Math.max(shade,.68/(1+dist*43));
        }
        const ao=(1-shade)*(1-.26*Math.exp(-y*6)*(1-Math.max(n.getY(i),0)));
        m.color.toArray(colors,3*i);
        for(let j=0;j<3;j++)colors[3*i+j]*=ao;
      }
      batch.parts.push({geo,colors});batch.vertices+=p.count;batch.indices+=geo.index?.count||p.count;
      o.removeFromParent();
    }
    for(const {parts,m,vertices,indices} of batches.values()){
      const geo=new T.BufferGeometry();
      for(const name of ['position','normal','color','uv']){
        const k=name==='uv'?2:3;
        geo.setAttribute(name,new T.BufferAttribute(new Float32Array(vertices*k),k));
      }
      const idx=new (vertices>65535?Uint32Array:Uint16Array)(indices);
      let offset=0,j=0;
      for(const {geo:g,colors} of parts){
        for(const name of ['position','normal','uv'])geo.attributes[name].array.set(g.attributes[name].array,offset*g.attributes[name].itemSize);
        geo.attributes.color.array.set(colors,offset*3);
        const count=g.attributes.position.count;
        if(g.index)for(const v of g.index.array)idx[j++]=offset+v;
        else for(let v=0;v<count;v++)idx[j++]=offset+v;
        offset+=count;
      }
      geo.setIndex(new T.BufferAttribute(idx,1));
      const material=m.clone();material.vertexColors=true;material.color.set(0xffffff);
      put(geo,material,0,0,0);
    }
  }
  return {box,soft,wood,dark,brass,cloth,cyl,ring,pipe,finish,duvet,windowDress,bake,put};
};
