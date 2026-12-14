import bpy
R='/mnt/user-data/uploads/AI_Videos/Models/Model2/'
GIRL={'idle':'ShooterPack/rifle aiming idle.fbx','heavy':'NormalLocomotionPack/Walking_Forward_Heavy.fbx','run':'ShooterPack/rifle run.fbx',
'fire':'firing rifle.fbx','strafe':'ShooterPack/strafe.fbx','walk':'ShooterPack/walking.fbx','jump':'ShooterPack/jump forward.fbx',
'push2':'Actions/Pushing_Big_Button_with_two_hands.fbx','push1':'Actions/Pushing_Button_with_one_hand.fbx','brace':'Actions/Brace1.fbx',
'crouch':'Actions/Brace2.fbx','repair':'Actions/repair.fbx','land':'Actions/Hard_Landing.fbx','hit':'Actions/Hit_Reaction.fbx',
'float':'FloatingFalling/Floating.fbx','fly':'FloatingFalling/Floating_Forward_faster.fbx','normwalk':'NormalLocomotionPack/Walking_Forward_Normal.fbx','jumpn':'NormalLocomotionPack/Jump_Normal.fbx','brace4':'Actions/brace4.fbx','roll':'Actions/Running_Dive_Roll.fbx','look':'Actions/Looking Around.fbx'}
ROBOT={'rwalk':'HeavyLocomotionPack/mutant walking.fbx','ridle':'HeavyLocomotionPack/mutant breathing idle.fbx'}
import math
def rest_diff(a,b):
    m=0
    for bn in a.data.bones:
        if bn.name in b.data.bones:
            x=b.data.bones[bn.name].matrix_local.to_quaternion().rotation_difference(bn.matrix_local.to_quaternion()).angle; m=max(m,min(x,2*math.pi-x))
    return math.degrees(m)
def retarget(arm,src,act,name):
    """Clip authored on a rig with a different rest pose (Mixamo Shooter Pack, T-pose): copy every bone's WORLD rotation
    (and the hips' world location) from the source rig onto ours, then bake visually, so the pose matches Mixamo's preview."""
    src.animation_data.action=act
    if act.slots: src.animation_data.action_slot=act.slots[0]
    arm.animation_data_create(); arm.animation_data.action=None
    for pb in arm.pose.bones:
        if pb.name not in src.pose.bones: continue
        c=pb.constraints.new('COPY_ROTATION'); c.target=src; c.subtarget=pb.name; c.target_space='WORLD'; c.owner_space='WORLD'
        if pb.name.endswith('Hips'):
            c2=pb.constraints.new('COPY_LOCATION'); c2.target=src; c2.subtarget=pb.name; c2.target_space='WORLD'; c2.owner_space='WORLD'
    for o in bpy.context.view_layer.objects: o.select_set(False)
    bpy.context.view_layer.objects.active=arm; arm.select_set(True)
    bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
    f0,f1=int(act.frame_range[0]),int(act.frame_range[1])
    bpy.ops.nla.bake(frame_start=f0,frame_end=f1,only_selected=True,visual_keying=True,clear_constraints=True,use_current_action=False,bake_types={'POSE'})
    bpy.ops.object.mode_set(mode='OBJECT')
    out=arm.animation_data.action; arm.animation_data.action=None
    for pb in arm.pose.bones:
        for c in list(pb.constraints): pb.constraints.remove(c)
    return out

# ---- Unreal (GASP / UEFN mannequin) clips, retargeted by bone map + world-rotation delta, hips height from pelvis-above-root ----
UE_DIR='/mnt/user-data/uploads/AI_Videos/Models/Orig/ChibaExports/Game/GASPALS/Characters/UEFN_Mannequin/Animations/'
UE_MAP={'pelvis':'Hips','spine_01':'Spine','spine_03':'Spine1','spine_05':'Spine2','neck_01':'Neck','head':'Head',
 'clavicle_l':'LeftShoulder','upperarm_l':'LeftArm','lowerarm_l':'LeftForeArm','hand_l':'LeftHand',
 'clavicle_r':'RightShoulder','upperarm_r':'RightArm','lowerarm_r':'RightForeArm','hand_r':'RightHand',
 'thigh_l':'LeftUpLeg','calf_l':'LeftLeg','foot_l':'LeftFoot','ball_l':'LeftToeBase',
 'thigh_r':'RightUpLeg','calf_r':'RightLeg','foot_r':'RightFoot','ball_r':'RightToeBase'}
UE_CLIPS={'uewalk':('Walk/M_Neutral_Walk_Loop_F.FBX',1,121),
 'uejump':('Jump/M_Neutral_Jump_F_Start_Run_Lfoot.FBX',1,28),
 'ueland':('Jump/M_Neutral_Jump_F_Land_Run_Heavy_Lfoot.FBX',22,60),
 'uelandst':('Jump/M_Neutral_Jump_F_Land_Stand_Heavy_Lfoot.FBX',22,80),
 'ueflail':('Flail/M_Neutral_Flail.FBX',1,22)}
def ue_retarget(arm,name,path,f0,f1):
    import mathutils
    before=set(bpy.data.objects); bacts=set(bpy.data.actions); bpy.ops.import_scene.fbx(filepath=UE_DIR+path); new=set(bpy.data.objects)-before
    src=[o for o in new if o.type=='ARMATURE'][0]; act=max(set(bpy.data.actions)-bacts,key=lambda x:x.frame_range[1]-x.frame_range[0])
    src.animation_data.action=act
    if act.slots: src.animation_data.action_slot=act.slots[0]
    sc=bpy.context.scene
    arm.animation_data_create(); arm.animation_data.action=None
    for pb in arm.pose.bones: pb.rotation_mode='QUATERNION'; pb.rotation_quaternion=(1,0,0,0); pb.location=(0,0,0)
    sc.frame_set(f0); bpy.context.view_layer.update()
    rest_s={b.name:(src.matrix_world@b.matrix_local).to_quaternion() for b in src.data.bones}
    rest_g={b.name:(arm.matrix_world@b.matrix_local).to_quaternion() for b in arm.data.bones}
    src_rest_pel=(src.matrix_world@src.data.bones['pelvis'].head_local).z-src.matrix_world.translation.z
    g_rest_hips=(arm.matrix_world@arm.data.bones['mixamorig:Hips'].head_local).z
    k_h=g_rest_hips/0.931
    inv={'mixamorig:'+v:k for k,v in UE_MAP.items()}
    act_out=bpy.data.actions.new(name); arm.animation_data.action=act_out
    for i,f in enumerate(range(f0,f1+1)):
        sc.frame_set(f); bpy.context.view_layer.update()
        for pb in arm.pose.bones:
            k=inv.get(pb.name)
            if not k: continue
            ws=(src.matrix_world@src.pose.bones[k].matrix).to_quaternion()
            target=(ws@rest_s[k].inverted())@rest_g[pb.name]
            par=pb.parent
            pw=(arm.matrix_world@par.matrix).to_quaternion() if par else arm.matrix_world.to_quaternion()
            prest=(arm.matrix_world@par.bone.matrix_local).to_quaternion() if par else arm.matrix_world.to_quaternion()
            local=(pw@(prest.inverted()@rest_g[pb.name])).inverted()@target
            pb.rotation_quaternion=local; pb.keyframe_insert('rotation_quaternion',frame=1+i)
            if pb.name.endswith('Hips'):
                bpy.context.view_layer.update()
                pel_rel=(src.matrix_world@src.pose.bones['pelvis'].head).z-src.matrix_world.translation.z
                hw=arm.matrix_world@pb.head; tgt=mathutils.Vector((hw.x,hw.y,arm.matrix_world.translation.z+pel_rel*k_h))
                m=pb.matrix.copy(); m.translation=arm.matrix_world.inverted()@tgt; pb.matrix=m
                pb.keyframe_insert('location',frame=1+i)
            bpy.context.view_layer.update()
    arm.animation_data.action=None
    for o in new: bpy.data.objects.remove(o,do_unlink=True)
    act_out.use_fake_user=True; print('UE_RT',name,f1-f0+1); return act_out

def grab(arm,mapping):
    acts=[]
    for name,f in mapping.items():
        before=set(bpy.data.objects); bacts=set(bpy.data.actions); bpy.ops.import_scene.fbx(filepath=R+f); new=set(bpy.data.objects)-before
        a=max(set(bpy.data.actions)-bacts,key=lambda x:x.frame_range[1]-x.frame_range[0])
        src=[o for o in new if o.type=='ARMATURE'][0]
        d=rest_diff(arm,src)
        if d>1.0:
            a=retarget(arm,src,a,name); print('RETARGET',name,round(d,1))
        a.name=name; a.use_fake_user=True; acts.append(a)
        for o in new: bpy.data.objects.remove(o,do_unlink=True)
    if mapping is GIRL:
        for nm,(pth,a0,a1) in UE_CLIPS.items(): acts.append(ue_retarget(arm,nm,pth,a0,a1))
    arm.animation_data_create()
    for a in acts:
        tr=arm.animation_data.nla_tracks.new(); tr.name=a.name
        st=tr.strips.new(a.name,int(a.frame_range[0]),a)
    arm.animation_data.action=None
def export(path,objs):
    for o in bpy.context.scene.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.export_scene.gltf(filepath=path,use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_image_format='JPEG',export_jpeg_quality=85)
# girl
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=R+'Girl_mixamo.fbx')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; arm.name='Girl'
if arm.animation_data: arm.animation_data.action=None
for img in [i for i in bpy.data.images if i.type=='IMAGE']:
    if img.size[0]>1024: img.scale(1024,1024)
grab(arm,GIRL)
export('/home/claude/gs/assets/girl.glb',[arm]+[o for o in bpy.data.objects if o.type=='MESH'])
