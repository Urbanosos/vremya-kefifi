import bpy, json, pathlib, bmesh
from mathutils import Quaternion, Vector
base=pathlib.Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='Kefifi'
materials={}
for data in json.loads((base/'tools/out/kefifi.json').read_text()):
    mesh=bpy.data.meshes.new(data['name'])
    mesh.from_pydata(data['verts'],[],data['faces'])
    for c in data['materials']:
        if c not in materials:
            mat=bpy.data.materials.new('Candy '+c)
            rgba=[((b/255+.055)/1.055)**2.4 if b>10 else b/3294.6 for b in bytes.fromhex(c)]+[1.]
            mat.diffuse_color=rgba
            mat.use_nodes=True
            bs=mat.node_tree.nodes.get('Principled BSDF')
            bs.inputs['Base Color'].default_value=rgba
            bs.inputs['Roughness'].default_value=.65
            materials[c]=mat
        mesh.materials.append(materials[c])
    mesh.polygons.foreach_set('material_index',data['indices'])
    bm=bmesh.new()
    bm.from_mesh(mesh)
    # Preserve vertex correspondence for facial morph targets.
    if not data['shapes']:
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000002)
    for f in bm.faces: f.smooth=True
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj=bpy.data.objects.new(mesh.name,mesh)
    scene.collection.objects.link(obj)
    center=sum((v.co for v in mesh.vertices),obj.location.copy())/len(mesh.vertices)
    for v in mesh.vertices:v.co-=center
    obj.location=center
    if data['shapes']:
        obj.shape_key_add(name='Basis')
        for label,coords in data['shapes'].items():
            key=obj.shape_key_add(name=label,from_mix=False)
            assert len(coords)==len(key.data)
            for point,xyz in zip(key.data,coords):
                point.co=Vector(xyz)-center
motion=json.loads((base/'tools/out/motion.json').read_text())
scene.render.fps=motion['fps']
rig=bpy.data.objects.new('KefifiRig',bpy.data.armatures.new('KefifiRig'))
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
edit=rig.data.edit_bones
for b in motion['bones']:
    bone=edit.new(b['name'])
    bone.head=b['origin']
    bone.tail=bone.head+Vector((0,.06,0))
    if b['parent']:bone.parent=edit[b['parent']]
# Aim the major bones at their next joint for convenient editing in pose mode.
for name,target in [('Hips','Spine'),('Spine','Neck')]+[
        (a+s,b+s) for s in ('.L','.R') for a,b in
        [('Thigh','Knee'),('Knee','Ankle'),('Shoulder','Elbow'),('Elbow','Wrist')]]:
    edit[name].tail=edit[target].head
edit['Neck'].tail=edit['Neck'].head+Vector((0,0,.33))
for s in ('.L','.R'):
    for name in ['Ringlets','Bangs','Wrist']:
        bone=edit[name+s]
        bone.tail=bone.head+Vector((0,0,-.42 if name=='Ringlets' else -.08))
    bone=edit['Ankle'+s]
    bone.tail=bone.head+Vector((0,-.18,-.07))
bpy.ops.object.mode_set(mode='OBJECT')
basis={b.name:b.matrix_local.to_quaternion() for b in rig.data.bones}
for b in motion['bones']:
    for name in b['groups']:
        obj=scene.objects[name]
        vg=obj.vertex_groups.new(name=b['name'])
        vg.add(range(len(obj.data.vertices)),1,'REPLACE')
        obj.parent=rig
        obj.modifiers.new('KefifiRig','ARMATURE').object=rig
rig.animation_data_create()
for name,frames in motion['actions'].items():
    action=bpy.data.actions.new(name.title())
    action.use_fake_user=True
    rig.animation_data.action=action
    previous={}
    for frame,transforms in enumerate(frames):
        for info,(translation,rotation,scale) in zip(motion['bones'],transforms):
            b=rig.pose.bones[info['name']]
            basis_q=basis[b.name]
            b.location=basis_q.inverted() @ Vector(translation)
            q=basis_q.inverted() @ Quaternion(rotation) @ basis_q
            if b.name in previous and previous[b.name].dot(q)<0:q.negate()
            previous[b.name]=q
            b.rotation_quaternion=q
            b.scale=scale
            for key in ('location','rotation_quaternion','scale'):
                b.keyframe_insert(data_path=key,frame=frame,group=b.name)
    for f in action.fcurves:
        for point in f.keyframe_points:point.interpolation='LINEAR'
rig.animation_data.action=bpy.data.actions['Dance']
scene.frame_start=0
scene.frame_end=len(motion['actions']['dance'])-2
scene.frame_set(0)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.color_type='MATERIAL'
            space.region_3d.view_location=(0,0,.95)
            space.region_3d.view_distance=3.1
            space.region_3d.view_rotation=Quaternion((.707107,.707107,0,0))
            space.region_3d.view_perspective='ORTHO'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'model/Kefifi.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'model/Kefifi.glb'),export_format='GLB',export_animation_mode='ACTIONS',export_frame_range=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps=motion["fps"]
bpy.ops.import_scene.gltf(filepath=str(base/'model/Kefifi.glb'))
print('GLB CHECK',len(bpy.context.scene.objects),sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH'))
# Blender may add an Icosphere for bone display on import. Check bound meshes by name.
bound={o.name:o for o in bpy.context.scene.objects if o.type=='MESH' and o.find_armature()}
assert set(bound)=={g['name'] for g in json.loads((base/'tools/out/kefifi.json').read_text())}
arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
assert len(arm.data.bones)==len(motion['bones'])
print('Bones',len(arm.data.bones),'Actions',[(a.name,list(a.frame_range)) for a in bpy.data.actions])
assert len(bpy.data.actions)==4

for action in bpy.data.actions:
    arm.animation_data.action=action
    arm.animation_data.use_nla=False
    frames=motion['actions'][action.name.lower()]
    assert abs(action.frame_range[1]-(len(frames)-1))<.01
    for frame in [0,len(frames)//3,len(frames)//2,len(frames)-1]:
        bpy.context.scene.frame_set(frame)
        graph=bpy.context.evaluated_depsgraph_get()
        for name,expected in motion['samples'][action.name.lower()][str(frame)].items():
            obj=bound[name].evaluated_get(graph)
            actual=sum((obj.matrix_world @ Vector(v) for v in obj.bound_box),Vector())/8
            assert (actual-Vector(expected)).length<.015,(action.name,frame,name,actual,expected)
print('All four clips match the source poses')

for name in ['Head','Eye -1','Eye 1']:
    keys=bound[name].data.shape_keys.key_blocks
    print(name, list(keys.keys()))
    for label in ('Happy','Angry','Scream'):
        assert any((v.co-w.co).length>.001 for v,w in zip(keys[label].data,keys[0].data))
