// Bake each group's primitives into a single multi-material mesh for Blender.
const T=require('../lib/three.min.js'),root=require('../model/kefifi.js')(T);
root.updateMatrixWorld(true);
const groups=root.children.map(group=>{
 const verts=[],faces=[],materials=[],indices=[],shapes={};
 if(group.children.some(m=>m.morphTargetInfluences)){
  for(const name of ['Happy','Angry','Scream'])shapes[name]=[];
 }
 function position(attr,i,m){
  const {x,y,z}=new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld);
  return [x,-z,y].map(v=>+(v*.003).toFixed(7));
 }
 for(const m of group.children){
  const g=m.geometry,base=verts.length,c=m.material.color.getHexString();
  if(!materials.includes(c))materials.push(c);
  const a=g.attributes.position;
  for(let i=0;i<a.count;i++){
   verts.push(position(a,i,m));
   for(const name in shapes){
    const target=g.morphAttributes.position?.[m.morphTargetDictionary?.[name]];
    shapes[name].push(target?position(target,i,m):verts[base+i]);
   }
  }
  for(let i=0;i<(g.index?.count||a.count);i+=3){
   faces.push([0,1,2].map(j=>base+(g.index?g.index.getX(i+j):i+j)));
   indices.push(materials.indexOf(c))
  }
 }
 return {name:group.name,verts,faces,materials,indices,shapes};
});
require('fs').mkdirSync('tools/out',{recursive:true});
require('fs').writeFileSync('tools/out/kefifi.json',JSON.stringify(groups));
// Convert the very same joint transforms used by the viewer to Blender Z-up.
global.window={};
require('../src/config.js');
const timing=window.CFG.motion;
const rig=require('../model/motion.js')(T,root,timing);
const convert=v=>[v.x*.003,-v.z*.003,v.y*.003];
const bones=rig.joints.map(b=>({name:b.name,parent:b.parent.isBone?b.parent.name:null,origin:convert(b.origin),groups:b.groups}));
const fps=30,actions={},samples={};
for(const name of ['idle','walk','run','dance']){
 samples[name]={};
 const n=Math.round(fps*timing[name]);
 actions[name]=Array.from({length:n+1},(_,i)=>{
  rig.pose(name,i===n?0:timing[name]*i/n);
  if([0,Math.floor((n+1)/3),Math.floor((n+1)/2),n].includes(i)){
   root.updateMatrixWorld(true);
   const expected=samples[name][i]={};
   for(const bone of rig.joints)for(const obj of bone.children)if(!obj.isBone){
    expected[obj.name]=convert(new T.Box3().setFromObject(obj,true).getCenter(new T.Vector3()));
   }
  }
  return rig.joints.map(b=>{
   const q=b.quaternion;
   return [convert(b.position.clone().sub(b.rest)),[q.w,q.x,-q.z,q.y],[b.scale.x,b.scale.z,b.scale.y]];
  });
 });
}
require('fs').writeFileSync('tools/out/motion.json',JSON.stringify({bones,actions,fps,samples}));
