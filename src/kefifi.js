// One offline avatar and one WebGL context, shared by the house and dance stage.
window.Kefifi = (function () {
  const T = THREE, K = CFG.kefifi;
  const st = { x: K.x, z: K.z, path: [], speed: K.walkSpeed, face: 'normal', hop: 0,
    motion: 'idle', dancing: false, yaw: 0 };
  const group = new T.Group(), stage = new T.Scene(), lens = new T.OrthographicCamera(-1,1,1,-1,.01,10);
  const visibility = { value: 1 };
  const radius = .3;
  let sofa, room, model, rig, barEl, fillEl, heading = 0;
  const moodFace = mood => mood >= K.happyAt ? 'happy' : mood < K.angryBelow ? 'angry' : 'normal';

  // Bake primitives in each rigid group into a single draw call. Keep the three
  // face shapes in exactly the same vertex order as the base mesh.
  function batch(root) {
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    // At a narrow doorway the NPC path can cross the camera. Use one screen-space
    // fade for all layers, so hair and eyes never show through the head.
    material.onBeforeCompile = shader => {
      shader.uniforms.avatarVisibility = visibility;
      shader.fragmentShader = 'uniform float avatarVisibility;\n' + shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
         if (avatarVisibility < 1.0) {
           float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711,0.00584))));
           if (noise >= avatarVisibility) discard;
         }`);
    };
    const v = new T.Vector3(), normal = new T.Matrix3();
    for (const part of root.children) {
      const meshes = part.children.slice();
      const count = meshes.reduce((n,m) => n + m.geometry.attributes.position.count, 0);
      const positions = new Float32Array(count*3), colors = new Float32Array(count*3);
      const normals = new Float32Array(count*3), indices = [];
      const names = meshes.find(m=>m.morphTargetInfluences)?.geometry.morphAttributes.position.map(a=>a.name) || [];
      const shapes = names.map(name=>{
        const attr = new T.BufferAttribute(new Float32Array(count*3),3);
        attr.name = name;
        return attr;
      });
      let base = 0;
      for (const m of meshes) {
        m.updateMatrix();
        normal.getNormalMatrix(m.matrix);
        const g = m.geometry, a = g.attributes;
        for (let i=0;i<a.position.count;i++) {
          const offset = (base+i)*3;
          v.fromBufferAttribute(a.position,i).applyMatrix4(m.matrix).toArray(positions,offset);
          v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(normals,offset);
          m.material.color.toArray(colors,offset);
          for (let j=0;j<shapes.length;j++) {
            const target = g.morphAttributes.position?.[j] || a.position;
            v.fromBufferAttribute(target,i).applyMatrix4(m.matrix).toArray(shapes[j].array,offset);
          }
        }
        for (let i=0;i<(g.index?.count || a.position.count);i++) indices.push(base+(g.index ? g.index.getX(i) : i));
        base += a.position.count;
        g.dispose();
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(positions,3));
      g.setAttribute('normal',new T.BufferAttribute(normals,3));
      g.setAttribute('color',new T.BufferAttribute(colors,3));
      g.setIndex(indices);
      if (shapes.length) g.morphAttributes.position = shapes;
      part.clear().add(new T.Mesh(g,material));
    }
  }

  function init(scene, sofaBounds) {
    sofa = sofaBounds;
    room = scene;
    model = makeKefifi(T);
    batch(model);
    rig = rigKefifi(T,model,CFG.motion);
    model.scale.setScalar(K.height / 637);
    group.add(model);
    const shadow = new T.Mesh(new T.CircleGeometry(.28,24),
      new T.MeshBasicMaterial({ color:0x240e26, transparent:true, opacity:.18, depthWrite:false }));
    shadow.rotation.x = -Math.PI/2; shadow.position.y = .006; group.add(shadow);
    room.add(group);
    const key = new T.DirectionalLight(0xfff6e1,1.8);
    key.position.set(-5,9,6);
    stage.add(key,new T.HemisphereLight(0xfffaff,0xffeeee,1.85));
    lens.position.set(0,K.height*.5,4);
    barEl = document.getElementById('moodBar'); fillEl = document.getElementById('moodFill');
  }

  function setFace(name) { st.face = name; rig.setFace(name); }
  function place(x,z) {
    st.x=x; st.z=z; st.path=[]; st.hop=0;
    st.yaw=heading=Math.atan2(Player.st.x-x,Player.st.z-z);
    st.motion='idle'; rig.play('idle', true);
    group.position.set(x,0,z); group.rotation.y=st.yaw;
  }
  function walkTo(x,z,speed=K.walkSpeed) {
    const points = Nav.path(st.x,st.z,x,z);
    st.path = Nav.sofaPath(st, points, sofa, radius + .1);
    st.speed = speed;
  }
  function walking() { return st.path.length>0; }
  function setDancing(on) { st.dancing = on; }
  function hop() { st.hop=K.hopSeconds; }
  function update(dt,cam,hunt=false,caught=false) {
    const onStage = !!Mini.danceStage();
    if (caught) st.path.length=0;
    while (walking() && Math.hypot(st.path[0].x-st.x,st.path[0].z-st.z)<.03) st.path.shift();
    const moving = walking();
    if (moving) {
      const p=st.path[0], dx=p.x-st.x, dz=p.z-st.z, d=Math.hypot(dx,dz);
      const fraction=Math.min(1,st.speed*dt/d);
      st.x+=dx*fraction; st.z+=dz*fraction;
      heading=Math.atan2(dx,dz);
    } else if (!onStage && (caught || Dialog.isOpen() ||
        Nav.zoneOf(st.x,st.z) === Nav.zoneOf(Player.st.x,Player.st.z))) {
      // The camera is updated after this tick and may still belong to the previous run.
      heading=Math.atan2(Player.st.x-st.x,Player.st.z-st.z);
    }
    const diff=heading-st.yaw;
    st.yaw+=T.MathUtils.clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-K.turnRate*dt,K.turnRate*dt);
    st.motion=onStage?'dance':moving?(hunt?'run':'walk'):st.dancing?'dance':'idle';
    rig.play(st.motion);
    let rate=1;
    if (onStage) rate=CFG.motion.dance*CFG.dance.bpm/(60*CFG.dance.beatsPerLoop);
    else if (moving) rate=st.speed/(hunt?CFG.chase.speed:K.walkSpeed);
    rig.advance(dt*rate);
    st.hop=Math.max(0,st.hop-dt);
    model.position.y=K.hopHeight*Math.sin(Math.PI*st.hop/K.hopSeconds);
  }

  function render(renderer,camera,slot) {
    const distance = Math.hypot(camera.position.x-st.x,camera.position.z-st.z);
    visibility.value = slot ? 1 : T.MathUtils.smoothstep(distance,.28,.54);
    group.visible = visibility.value > 0 && !Dialog.showsPortrait();
    const target=slot?stage:room;
    if (group.parent!==target) {
      target.add(group);
      renderer.domElement.classList.toggle('dancing',!!slot);
    }
    if (slot) {
      // Keep the camera anchored to the stage. Only the rig moves with the beat.
      // Project into that area without creating another renderer or WebGL context.
      const rect=slot.getBoundingClientRect();
      const unit=K.height*1.08/Math.max(1,Math.min(rect.height,rect.width/.67));
      const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
      lens.left=-x*unit; lens.right=(innerWidth-x)*unit;
      lens.top=y*unit; lens.bottom=(y-innerHeight)*unit;
      lens.updateProjectionMatrix();
      group.position.set(0,0,0); group.rotation.y=0;
      renderer.render(stage,lens);
    } else {
      group.position.set(st.x,0,st.z); group.rotation.y=st.yaw;
      renderer.render(room,camera);
    }
  }

  const v=new T.Vector3();
  function updateBar(cam,mood,visible) {
    if (!visible) { barEl.style.display='none'; return; }
    cam.updateMatrixWorld();
    v.set(st.x,K.height+.15+model.position.y,st.z).project(cam);
    const show = v.z>=-1 && v.z<1 && Math.abs(v.x)<1.1 && Math.abs(v.y)<1.1;
    barEl.style.display=show?'block':'none';
    if (!show) return;
    barEl.style.left=((v.x+1)/2*innerWidth)+'px';
    barEl.style.top=((1-v.y)/2*innerHeight)+'px';
    fillEl.style.width=Math.max(0,Math.min(100,mood))+'%';
    const face=moodFace(mood);
    fillEl.style.background=face==='happy'?'#7fdc9a':face==='angry'?'#ff6b81':'#ffd166';
    barEl.querySelector('.face').textContent=face==='happy'?'😊':face==='angry'?'😠':'😐';
  }
  return {st,init,setFace,place,walkTo,walking,setDancing,hop,update,render,updateBar,moodFace,radius};
})();
