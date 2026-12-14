"""Add new Mixamo clips to the shared girl GLB without re-running the whole export.
1) Blender: import Girl_mixamo.fbx, bring each new FBX clip onto its rig (retargeted if the rest pose differs > 1°),
   export an animation-only GLB (same rig, same bone names).
2) tools/merge_clips.py copies those animations into assets/girl.b64.txt (node targets matched by name).
Run:  python3 tools/blender_add_clips.py <Model2 dir> <out.glb> name=relative.fbx[@first-last] ...
"""
import sys, math, bpy
R = sys.argv[1].rstrip('/') + '/'
OUT = sys.argv[2]
import os
BASE = os.environ.get('BASE', 'Girl_mixamo.fbx')   # robot clips: BASE=RobotModel/Robot_5k_rigged.fbx, then merge_clips.py into assets/robot.b64.txt
NEW = dict(a.split('=', 1) for a in sys.argv[3:])

def rest_diff(a, b):
    m = 0
    for bn in a.data.bones:
        if bn.name in b.data.bones:
            x = b.data.bones[bn.name].matrix_local.to_quaternion().rotation_difference(bn.matrix_local.to_quaternion()).angle
            m = max(m, min(x, 2 * math.pi - x))
    return math.degrees(m)

def retarget(arm, src, act):
    src.animation_data.action = act
    if getattr(act, 'slots', None): src.animation_data.action_slot = act.slots[0]
    arm.animation_data_create(); arm.animation_data.action = None
    for pb in arm.pose.bones:
        if pb.name not in src.pose.bones: continue
        c = pb.constraints.new('COPY_ROTATION'); c.target = src; c.subtarget = pb.name; c.target_space = 'WORLD'; c.owner_space = 'WORLD'
        if pb.name.endswith('Hips'):
            c2 = pb.constraints.new('COPY_LOCATION'); c2.target = src; c2.subtarget = pb.name; c2.target_space = 'WORLD'; c2.owner_space = 'WORLD'
    for o in bpy.context.view_layer.objects: o.select_set(False)
    bpy.context.view_layer.objects.active = arm; arm.select_set(True)
    bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
    f0, f1 = int(act.frame_range[0]), int(act.frame_range[1])
    bpy.ops.nla.bake(frame_start=f0, frame_end=f1, only_selected=True, visual_keying=True, clear_constraints=True, use_current_action=False, bake_types={'POSE'})
    bpy.ops.object.mode_set(mode='OBJECT')
    out = arm.animation_data.action; arm.animation_data.action = None
    return out

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=R + BASE)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; arm.name = 'Rig'
if arm.animation_data: arm.animation_data.action = None
acts = []
for name, f in NEW.items():
    cut = None
    if '@' in f: f, rng = f.split('@'); cut = tuple(float(x) for x in rng.split('-'))   # name=file.fbx@1-38 keeps frames 1..38 only
    before = set(bpy.data.objects); bacts = set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=R + f)
    new = set(bpy.data.objects) - before
    a = max(set(bpy.data.actions) - bacts, key=lambda x: x.frame_range[1] - x.frame_range[0])   # skip Mixamo's empty 2-frame action
    src = [o for o in new if o.type == 'ARMATURE'][0]
    d = rest_diff(arm, src)
    print('CLIP', name, 'frames', a.frame_range[:], 'rest diff', round(d, 2))
    if d > 1.0:
        a = retarget(arm, src, a); print('RETARGET', name)
    if cut:
        fcs = list(getattr(a, 'fcurves', []) or [])
        for ly in getattr(a, 'layers', []):          # Blender 4.4+ layered actions keep curves in channel bags
            for st in ly.strips:
                for cb in st.channelbags: fcs += list(cb.fcurves)
        for fc in fcs:
            for kp in [k for k in fc.keyframe_points if k.co.x < cut[0] or k.co.x > cut[1]][::-1]: fc.keyframe_points.remove(kp)
        a.use_frame_range = True; a.frame_start, a.frame_end = cut
        print('CUT', name, cut, a.frame_range[:], len(fcs), 'curves')
    a.name = name; a.use_fake_user = True; acts.append(a)
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
arm.animation_data_create()
for a in acts:
    tr = arm.animation_data.nla_tracks.new(); tr.name = a.name
    tr.strips.new(a.name, int(a.frame_range[0]), a)
arm.animation_data.action = None
for o in bpy.context.scene.objects: o.select_set(False)
arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS')
print('WROTE', OUT)
