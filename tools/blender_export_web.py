import bpy
R='/mnt/user-data/uploads/AI_Videos/Models/Model2/'
GIRL={'idle':'ShooterPack/rifle aiming idle.fbx','heavy':'NormalLocomotionPack/Walking_Forward_Heavy.fbx','run':'ShooterPack/rifle run.fbx',
'fire':'firing rifle.fbx','strafe':'ShooterPack/strafe.fbx','walk':'ShooterPack/walking.fbx','jump':'ShooterPack/jump forward.fbx',
'push2':'Actions/Pushing_Big_Button_with_two_hands.fbx','push1':'Actions/Pushing_Button_with_one_hand.fbx','brace':'Actions/Brace1.fbx',
'crouch':'Actions/Brace2.fbx','repair':'Actions/Repair_with_weapon.fbx','land':'Actions/Hard_Landing.fbx','hit':'Actions/Hit_Reaction.fbx',
'float':'FloatingFalling/Floating.fbx','fly':'FloatingFalling/Floating_Forward_faster.fbx','normwalk':'NormalLocomotionPack/Walking_Forward_Normal.fbx'}
ROBOT={'rwalk':'HeavyLocomotionPack/mutant walking.fbx','ridle':'HeavyLocomotionPack/mutant breathing idle.fbx'}
def grab(arm,mapping):
    acts=[]
    for name,f in mapping.items():
        before=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=R+f); new=set(bpy.data.objects)-before
        a=[o for o in new if o.type=='ARMATURE'][0].animation_data.action
        a.name=name; a.use_fake_user=True; acts.append(a)
        for o in new: bpy.data.objects.remove(o,do_unlink=True)
    arm.animation_data_create()
    for a in acts:
        tr=arm.animation_data.nla_tracks.new(); tr.name=a.name
        st=tr.strips.new(a.name,int(a.frame_range[0]),a); 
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
# robot
bpy.ops.wm.open_mainfile(filepath='/home/claude/robot/robot.blend')
arm=bpy.data.objects['RobotRig']
if arm.animation_data: arm.animation_data.action=None
grab(arm,ROBOT)
export('/home/claude/gs/assets/robot.glb',[arm,bpy.data.objects['Robot'],bpy.data.objects['LaserEye']])
