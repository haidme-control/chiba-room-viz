// ===== ROOM · TEMPLATE — copy this folder to rooms/<room-slug>/ and replace everything below =====
// LAYOUT AS DATA (FRAMEWORK 10a): every plate number lives in layout.json next to this file, named as in the brief (C1, A, B, R1 …).
// This file only builds from it; beats name places (route points in layout.json) and robots (ids), never coordinates.
// New plate revision = edit layout.json → python build.py <room> → python tools/check_room.py <room>.
// World coordinates: x east (0 = west wall, door A), z north (negative) → south (positive), y up, metres; room centred on z = 0.
// Everything from the engine is in scope: THREE, V/P, M (material), box/plane/door/stripe/decal/sprite, walk/roll/jump/face/play,
// shoot/robotShoot/dropWave, follow, say/flash/setG/holdBar, tween/wait, SFX.*, girl, robots, W, simT, LY (layout) ...
const LD=LAYOUT, LX=LY.X, HZ=LY.HZ, HY=LY.HY;
const DOORS=Object.fromEntries(Object.entries(LD.doors).map(([n,d])=>[n,{x:d.wall==='W'?0:LX,z:LY.z(d.y+d.w/2),w:d.w,label:d.label}]));
LY.def('A',()=>({cx:DOORS.A.x,cz:DOORS.A.z}));LY.def('B',()=>({cx:DOORS.B.x,cz:DOORS.B.z}));   // more named things: LY.def(name, ()=>({cx,cz,hw,hd}))
const WP=n=>LY.route(n), pose=(n,yaw)=>LY.pose(n,yaw), rb=id=>LY.rb(id), ids=(...a)=>LY.ids(...a);

// ---------- lights (follow the room size) ----------
scene.add(new THREE.HemisphereLight(0x9fb4c4,0x1a2026,1.1));
const key=new THREE.DirectionalLight(0xfff1dd,1.6); key.position.set(LX/2+8,24,14); key.target.position.set(LX/2,0,0);
key.castShadow=true; key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera,{left:-(LX/2+4),right:LX/2+4,top:HZ+3,bottom:-(HZ+3),near:1,far:70}); key.shadow.bias=-0.0006;
scene.add(key,key.target);
const fill=new THREE.PointLight(0x5fb6ff,40,40,1.6); fill.position.set(LX/3,HY-2,3); scene.add(fill);

// ---------- textures (shared Framework/textures/, see FRAMEWORK 6b) ----------
// Name each file as a quoted string (here or in layout.json) so build.py ships it; always keep a procedural fallback (||) so the room runs without the file.
// Missing a texture the plate needs? List it for Orlin (name, what it shows, tile size) — he makes <name>.png + _normal + _roughness.
const SURF={ns:1.05,rk:1.5};                         // Ceiling Run's normal strength / roughness contrast
const tFloor=texMat('floor_industrial',{rep:[LX/3,2*HZ/3],...SURF})||matFloor;   // 3 m tiles
const tWall=texMat('walls_industrial',{rep:[LX/4,HY/4],...SURF})||matWall;       // 4 m strips
const tCeil=texMat('walls_industrial',{rep:[LX/4,2*HZ/4],color:0x5d666c,...SURF})||matDark;
const tCover=texMat('cover_crate_yellow_lid')||matCover;

// ---------- room shell (layout.json room: length × width × height) ----------
const floor=plane(LX,2*HZ,tFloor,LX/2,0,0,-Math.PI/2); if(tFloor===matFloor)floor.material.map.repeat.set(4,2);
const ceil=plane(LX,2*HZ,tCeil,LX/2,HY,0,Math.PI/2);
const walls={w:plane(2*HZ,HY,tWall.clone(),0,HY/2,0,0,Math.PI/2),e:plane(2*HZ,HY,tWall,LX,HY/2,0,0,-Math.PI/2),s:plane(LX,HY,tWall,LX/2,HY/2,HZ,0,Math.PI),n:plane(LX,HY,tWall,LX/2,HY/2,-HZ,0,0)};
walls.w.material.side=THREE.FrontSide;               // camera may sit behind the entry
const dIn=door(DOORS.A.x+.05,0,DOORS.A.z,Math.PI/2,DOORS.A.label); dIn.leaf.visible=false;
const dOut=door(DOORS.B.x-.05,0,DOORS.B.z,-Math.PI/2,DOORS.B.label);

// ---------- draggable layout objects (Edit layout) ----------
// Each draggable is a Group at floor height with userData {kind,i,w,d,h,home:[x,z],name,id}; LY.def makes it a live anchor, so route points follow it.
const coverG=Object.entries(LD.covers).map(([name,c],i)=>{const r=LY.rect(c),g=new THREE.Group();g.position.set(r.cx,0,r.cz);room.add(g);
 box(r.w,c.h,r.d,tCover,0,c.h/2,0,g);box(r.w,.08,r.d+.02,M(0xf2b01e),0,c.h,0,g);
 g.userData={kind:'cover',i,w:r.w,d:r.d,h:c.h,home:[r.cx,r.cz],name:c.title||'Cover '+name,id:name};
 LY.def(name,()=>({cx:g.position.x,cz:g.position.z,hw:r.w/2,hd:r.d/2}));return g});

// ---------- robots: from layout.json (ids R1 …); zone robots get their spot here (and again after Edit layout) ----------
LY.keepOut=()=>[[DOORS.B.x-3,DOORS.B.x,DOORS.B.z-1.7,DOORS.B.z+1.7]];   // no robot lands in the exit; add hazards here (covers are automatic)
// LY.blockers=()=>[[x0,x1,y0,y1,z0,z1]];   // extra things a firing line may not cross (covers are automatic)
const RPOS=LY.robotPos();

// ---------- beats ----------
// st = state to jump straight into this beat: g, p:pose('route_name',yaw), anim, hideRobots, combat, dead:ids('R1-R3'), gone:ids(...), alarm, animEnd
// run = async script. Always third-person: named shots only: shot('run'), shot('cover', rb('R1')) (engine SHOTS; add room shots with Object.assign(SHOTS,{...})).
//   With a target (robot, point, ()=>WP('x')) the camera stands behind her on the line to the target; covers / walls push it to the other shoulder or closer.
//   Places: WP('route_name'); robots: rb('R1').
// note = shows a "Changed from the brief" box for this beat.
const BEATS=[
{t:'Enter the room',s:'approach',st:{g:1,hideRobots:true,p:pose('start',Math.PI/2),anim:'idle'},
 run:async()=>{shot('run');say('What the player sees and wants on entering.');
  const drops=dropWave(ids('R1','R2'));await walk(girl,[WP('c1_sw'),WP('c1_back')],{speed:1.6});   /* round C1's south-west corner, not through it */girl.anim('idle');drops.catch(()=>{})}},
{t:'Clear the robots',s:'combat',st:{g:1,combat:true,p:pose('c1_back',Math.PI),anim:'idle'},
 run:async()=>{shot('cover',rb('R1'));W.combat=true;say('The cue, the action, the consequence.');
  await shoot(rb('R1'));shot('run');await walk(girl,[WP('c1_se'),WP('c2_back')],{anim:'run',speed:3});shot('cover',rb('R2'));await shoot(rb('R2'));W.combat=false}},
{t:'Exit',s:'exit',st:{g:1,dead:ids('R1-R2'),p:pose('c2_back',Math.PI/2),anim:'idle'},
 run:async()=>{shot('run',()=>WP('exit'));say('What completes the encounter.');SFX.door();await tween(1,k=>dOut.leaf.position.y=1.5+3.1*ease(k));
  await walk(girl,[WP('exit')],{speed:1.6});girl.anim('idle')}},
];

// ---------- ROOM: hooks the engine calls ----------
const ROOM={
 size:{x:[0,LX],z:[-HZ,HZ]},
 camBounds:{x:[-3,LX-.6],z:[-HZ+.6,HZ-.6],y:[.8,HY-.5]},
 robots:RPOS,
 hideInFree:[walls.s,ceil],
 // fail:{beat:1,prelude:async()=>{...}},       // optional "show failure case" button
 // gLabel:v=>'ship-down (−Z)',                 // optional text under the gravity number
 apply(s){dOut.leaf.position.y=s.doorOpen?4.6:1.5},   // reset room-specific objects for a beat's start state
 tick(dt){},                                   // per-frame room animation (dt = 0 while paused); W.blink = alarm blink
 drawMap(){rect(0,-HZ,LX,HZ,'#26323a','#5b6b77');coverG.forEach(g=>{const {x,z}=g.position,u=g.userData;rect(x-u.w/2,z-u.d/2,x+u.w/2,z+u.d/2,'#55626b')})},
 mapLabels:[[DOORS.A.label,DOORS.A.x+.3,DOORS.A.z-.6],[DOORS.B.label,DOORS.B.x-1.6,DOORS.B.z-.6]],
 edit:{
  drags:()=>coverG,
  bounds:{x:[2,LX-2],z:[-HZ+.4,HZ-.4]},
  // blockers:g=>[[x0,x1,z0,z1]],              // no-go footprints for g
  onMoved:g=>LY.placeRobots(RPOS),            // zone robots pick new spots when a cover moves (keep attached things in sync here too)
  // check:()=>{$('editwarn').textContent=''}, // reach / validity warnings
  copyHeader:'New Room layout (metres; x = west→east, y = north→south; heights fixed)',
 },
};
// tools/check_room.py + engine camera / lasers: things nothing may pass through (cover | prop | target | door), places the camera may be, robot names
ROOM.solids=()=>[...LY.solidsOf(coverG),...LY.doorSolid('B',dOut)];
ROOM.spaces=()=>[[0,LX,0,HY,-HZ,HZ],[-3.5,0,0,HY,-HZ,HZ]];   // the room + the strip behind the entry wall where the camera may start
ROOM.robotIds=LY.robotIds();

// ---------- atmosphere (engine 06b, FRAMEWORK 6c): fog + mist + distance blur + camera-turn motion blur ----------
// Must come after const ROOM (mist uses ROOM.size). Explosions: explodeFX(p)+SFX.blast(p); landings: landFX(p,normal); hits: hitReact(r) (shoot() already does).
setupAtmos();
