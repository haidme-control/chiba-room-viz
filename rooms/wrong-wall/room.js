// ===== ROOM · The Wrong Wall (CHIBA R1 · Room 2 · Plate 02 · owner Chris Gundy) =====
// LAYOUT AS DATA (FRAMEWORK 10a): every plate number lives in layout.json next to this file, named as in the brief
// (bays, galleries, fields, IN / D1 / D2 / OUT, hull panels B1–B3, bins, docks T1 / T2, hood S, notch, CRADLE, PRESS, EMIT, targets T1 / T2 / S / T3).
// This file only builds from it; beats name places (route points) and targets (ids), never coordinates.
// World: x east 0..36 (three 12 m bays), z north (target wall, −6) … south (gallery wall, +6), y up. Plate y → z = 6 − y.
// Grenades are simulated: horizontal speed constant, vertical acceleration = the field the grenade is in (±1 g).
const LD=LAYOUT, LX=LY.X, HZ=LY.HZ, HY=LY.HY, H=HY;
const BAYX=LD.bays.map(b=>b.x), BAYW=LD.bays.map(b=>b.w);
const BLK=LY.z(LD.gallery.y1), WALLZ=-HZ, GZ=LY.z(LD.gallery.walkY);
const DOORS=Object.fromEntries(Object.entries(LD.doors).map(([n,d])=>[n,{x:d.wall==='W'?0:LX,z:LY.z(d.y+d.w/2),w:d.w,label:d.label}]));
const BULK=Object.entries(LD.bulkheads).filter(([n])=>n[0]!=='_').map(([n,d])=>({name:n,x:d.x,z:LY.z(d.y+d.w/2),w:d.w,t:d.t,label:d.label,opens:d.opens}));
const DZ=DOORS.IN.z;
const PANELS=Object.entries(LD.panels).filter(([n])=>n[0]!=='_').map(([name,p],b)=>({name,b,...p,cx:p.x+p.w/2}));
const REC=LD.recess, NOTCH=LD.notch, NR=NOTCH.recess, EM=LY.rect(LD.EMIT), SOF=LY.rect(LD.soffit), TR=LD.trunk, TRZ=LY.z(TR.y+TR.d/2);
// named anchors (draggables register themselves where they are built, so route points follow them in Edit layout)
for(const [n,d] of Object.entries(DOORS))LY.def(n,()=>({cx:d.x,cz:d.z}));
for(const b of BULK)LY.def(b.name,()=>({cx:b.x,cz:b.z}));
for(const p of PANELS)LY.def(p.name,()=>({cx:p.cx,cz:-HZ,hw:p.w/2,y:p.h/2}));
{const r=LY.rect(NOTCH);LY.def('notch',()=>({cx:r.cx,cz:r.cz,hw:r.w/2,hd:r.d/2}))}
LY.def('EMIT',()=>({cx:EM.cx,cz:EM.cz,hw:EM.w/2,hd:EM.d/2}));
const WP=n=>LY.route(n), pose=(n,yaw)=>LY.pose(n,yaw), ids=(...a)=>LY.ids(...a), TI=id=>LY.ids(id)[0];
// ---------- image textures (Framework/textures, FRAMEWORK 6b; each falls back to the procedural look when missing) ----------
// Names used: 'floor_industrial' 'floor_grate_variant' 'floor_service_spine_variant' 'walls_industrial' 'walls_variant_01_vertical_panels'
// 'walls_variant_02_horizontal_service' 'walls_variant_03_conduit_spine' 'wall_cracked_exposed_panel' 'door_upward_sci_fi' 'doorframe_industrial'
// 'door_downward_gray' 'console_pedestal_button' 'salvage_crate_blue' 'support_pillar_industrial' + new for this room: 'grenade_supply_bin' 'pressure_trunk_duct'
const TW=4;   // metres per walls_industrial tile (2 × 2 panels)
const SURF={ns:1.05,rk:1.5};   // Ceiling Run's normal strength / roughness contrast for walls and floor
const wallMat=(w,h,u0,v0,dark,name='walls_industrial')=>texMat(name,{rep:[w/TW,h/TW],off:[u0/TW,v0/TW],color:dark?0x5d666c:0xffffff,...SURF,mat:{side:THREE.DoubleSide}})||(dark?null:matWall);
// a wall piece built from 4 m wide strips on the world grid; each strip is the base wall or one of the three variants (fixed pseudo-random pick, as Ceiling Run)
const WVAR=['walls_industrial','walls_industrial','walls_variant_01_vertical_panels','walls_industrial','walls_variant_02_horizontal_service','walls_variant_03_conduit_spine'];
function wallPiece(w,h,x,y,z,ry,u0,v0,seed=0){const g=new THREE.Group();room.add(g);const dir=V(1,0,0).applyAxisAngle(V(0,1,0),ry);
 if(!TEX_AVAIL.walls_industrial){room.remove(g);return plane(w,h,matWall,x,y,z,0,ry)}
 let a=0;while(a<w-1e-6){const u=u0+a,cell=Math.floor(u/TW+1e-6),b=Math.min(w,(cell+1)*TW-u0);const cw=b-a;
  const n=WVAR[Math.abs(cell*7+seed*13+3)%WVAR.length],name=TEX_AVAIL[n]?n:'walls_industrial';
  const c=V(x,y,z).addScaledVector(dir,-w/2+a+cw/2);plane(cw,h,wallMat(cw,h,u,v0,false,name),c.x,c.y,c.z,0,ry,g);a=b}
 return g}
const decalOff=m=>{if(m){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2}return m};
const boxTex=(name,w,h,o={})=>texMat(name,{rep:[w/(o.tw||TW),h/(o.th||TW)],...SURF,...o});   // box faces: one tile per tw × th metres on the big faces

scene.add(new THREE.HemisphereLight(0x9fb4c4,0x1a2026,1.15));
const key=new THREE.DirectionalLight(0xfff1dd,1.5); key.position.set(LX/2+8,22,16); key.target.position.set(LX/2,0,0);
key.castShadow=true; key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera,{left:-(LX/2+4),right:LX/2+4,top:HZ+6,bottom:-(HZ+6),near:1,far:80}); key.shadow.bias=-0.0006;
scene.add(key,key.target);
for(const b of LD.bays){const f=new THREE.PointLight(0x7fc6ff,22,18,1.6);f.position.set(b.x+b.w/2,HY-1,1);scene.add(f)}

// ---------- shell ----------
const tFloor=texMat('floor_industrial',{rep:[LX/3,2*HZ/3],...SURF});   // 3 m tiles
const floor=plane(LX,2*HZ,tFloor||matFloor,LX/2,0,0,-Math.PI/2); if(!tFloor)floor.material.map.repeat.set(6,2);
for(const [n,i,j] of LD.decor.floorTiles){const mt=decalOff(texMat(n,SURF));if(mt)plane(3,3,mt,i*3+1.5,.003,LY.z(j*3+1.5),-Math.PI/2)}   // gallery variant tiles on the 3 m grid
const ceil=plane(LX,2*HZ,wallMat(LX,2*HZ,0,0,true)||matDark,LX/2,H,0,Math.PI/2);   // ceiling: the wall texture, darker
const wp=(w,h,x,y,z,ry,seed)=>wallPiece(w,h,x,y,z,ry,ry===Math.PI?-(x+w/2):ry?(ry>0?-(z+w/2):z-w/2):x-w/2,y-h/2,seed??(ry?1:0));
const frontOnly=o=>{o.traverse(m=>{if(m.material){m.material=m.material.clone();m.material.side=THREE.FrontSide}});return o};
const walls={};
walls.w=frontOnly(wp(2*HZ,H,0,H/2,0,Math.PI/2,2));   // front side only: the camera may start behind the entry wall
walls.e=wp(2*HZ,H,LX,H/2,0,-Math.PI/2,3);
walls.s=wp(LX,H,LX/2,H/2,HZ,Math.PI);
// target (north) wall, built around the breakable hull panels and the T3 recess (openings from layout.json)
const backW=(x0,x1,y0,y1)=>wp(x1-x0,y1-y0,(x0+x1)/2,(y0+y1)/2,WALLZ,0);
{const holes=[...PANELS.map(p=>({x0:p.x,x1:p.x+p.w,h0:0,h1:p.h})),{x0:REC.x,x1:REC.x+REC.w,h0:REC.h0,h1:REC.h1}].sort((a,b)=>a.x0-b.x0);let x=0;
 for(const o of holes){if(o.x0>x)backW(x,o.x0,0,H);if(o.h0>0)backW(o.x0,o.x1,0,o.h0);if(o.h1<H)backW(o.x0,o.x1,o.h1,H);x=o.x1}if(x<LX)backW(x,LX,0,H)}
// T3 recess behind the wall
{const rm=wallMat(2,2,0,0,true)||M(0x2b343b,{side:THREE.DoubleSide}),cx=REC.x+REC.w/2,rh=REC.h1-REC.h0,cy=(REC.h0+REC.h1)/2,zb=WALLZ-REC.depth,zm=WALLZ-REC.depth/2;
 plane(REC.w,rh,rm,cx,cy,zb);plane(REC.w,REC.depth,rm,cx,REC.h0,zm,-Math.PI/2);plane(REC.w,REC.depth,rm,cx,REC.h1,zm,Math.PI/2);
 plane(REC.depth,rh,rm,REC.x,cy,zm,0,Math.PI/2);plane(REC.depth,rh,rm,REC.x+REC.w,cy,zm,0,-Math.PI/2);
 box(REC.w+.2,.08,.08,M(0x38e1e6,{emissive:0x1fb6bb,emissiveIntensity:.5}),cx,REC.h1+.05,WALLZ+.04);box(REC.w+.2,.08,.08,M(0x38e1e6,{emissive:0x1fb6bb,emissiveIntensity:.5}),cx,REC.h0-.05,WALLZ+.04)}
// bulkheads: solid over the throw field, door + lintel over the gallery (they separate play spaces, not the pressure trunk)
// bulkhead ends inside the door post and the lintel is inset 3 cm from the posts: no coplanar faces with the frame
const bulk=[];for(const b of BULK){const zEnd=b.z-b.w/2-.12;bulk.push(box(b.t,H,zEnd+HZ,boxTex('walls_variant_03_conduit_spine',zEnd+HZ,H)||matCover,b.x,H/2,(zEnd-HZ)/2),box(b.t,H-3,b.w-.06,boxTex('walls_industrial',b.w,H-3,{color:0xb8c0c4})||matCover,b.x,(3+H)/2,b.z))}
const dIn=door(DOORS.IN.x+.05,0,DOORS.IN.z,Math.PI/2,DOORS.IN.label); dIn.leaf.visible=false;
const DR={};for(const b of BULK)DR[b.name]=door(b.x,0,b.z,Math.PI/2,b.label);DR.OUT=door(DOORS.OUT.x-.05,0,DOORS.OUT.z,-Math.PI/2,DOORS.OUT.label);
const D=Object.values(DR);
// door frames are 0.3 m deep like the bulkheads: make them 0.46 m so their faces stand 8 cm proud of the walls (no z-fighting)
for(const d of [dIn,...D])d.g.children.slice(0,3).forEach(m=>m.scale.z=1.55);
// textured doors (as Ceiling Run): leaf = centre square of door_upward_sci_fi; frame = doorframe_industrial with its opening cut out (alpha), replacing the teal posts
{const leafM=texMat('door_upward_sci_fi',{rep:[.66,1],off:[.17,0]});
 const cut=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#000';g.fillRect(.14*w,.18*h,.72*w,h)});
 const frM=texMat('doorframe_industrial',{mat:{alphaMap:cut,alphaTest:.5,side:THREE.DoubleSide}});
 for(const d of [dIn,...D]){if(leafM)d.leaf.material=leafM;
  if(frM){d.g.children.slice(0,3).forEach(c=>c.visible=false);const W_=3.3/.72,H_=3.4/.82;plane(W_,H_,frM,0,H_/2,.2,0,0,d.g);d.g.children[4].position.y=H_+.45}}}
// pressure trunk: one duct along the top of the gallery wall, through both bulkheads, with a vent in every bay
const trunk=box(LX,TR.h1-TR.h0,TR.d,texMat('pressure_trunk_duct',{rep:[LX/4,1],...SURF})||M(0x4a5a63,{metalness:.5,roughness:.5}),LX/2,(TR.h0+TR.h1)/2,TRZ);
const vents=[];for(const x of TR.vents){vents.push(box(1.6,.06,.7,M(0x11171b),x,TR.h0-.01,TRZ));sprite('PRESSURE TRUNK','#8fa3ae',x,TR.h0-.4,TRZ-.45,.5)}
// gallery boundary: player blocker, not glass (grenades pass); bay 2 bends it round the notch recess
const blkMat=new THREE.MeshBasicMaterial({color:0x38e1e6,transparent:true,opacity:.06,side:THREE.DoubleSide,depthWrite:false});
const NB=LD.bays.findIndex(b=>NOTCH.x>=b.x&&NOTCH.x<b.x+b.w), NZF=LY.z(NR.y1), NCX=NOTCH.x+NOTCH.w/2;
for(let b=0;b<BAYX.length;b++){const A=BAYX[b],AW=BAYW[b],last=b===BAYX.length-1;
 if(b===NB){const x1=A+AW-.24;plane(x1-NR.x1,3,blkMat,(NR.x1+x1)/2,1.5,BLK);plane(BLK-NZF,3,blkMat,NR.x1,1.5,(NZF+BLK)/2,0,Math.PI/2);
  stripe(NCX,NZF,NOTCH.w,.12,.012).rotation.z=0;stripe(NR.x1,(NZF+BLK)/2,.12,BLK-NZF).rotation.z=0;stripe((NR.x1+A+AW)/2,BLK,A+AW-NR.x1,.12).rotation.z=0}
 else{const x0=A+(b?.24:0),x1=A+AW-(!last?.24:0);plane(x1-x0,3,blkMat,(x0+x1)/2,1.5,BLK);stripe(A+AW/2,BLK,AW,.12).rotation.z=0}
 for(let x=A+.6;x<A+AW;x+=2.85){if(b===NB&&x<NR.x1+.1)continue;box(.08,1.1,.08,M(0x38e1e6,{emissive:0x1fb6bb,emissiveIntensity:.6}),x,.55,BLK)}}
for(const b of LD.bays)decal(b.label,'#cfe3ea',b.labelAt[0],.02,LY.z(b.labelAt[1]),.7);
// bay-3 soffit hanging at the boundary (section: lintel over the booth line)
box(SOF.w,LD.soffit.h1-LD.soffit.h0,SOF.d,boxTex('walls_variant_02_horizontal_service',SOF.w,LD.soffit.h1-LD.soffit.h0)||matCover,SOF.cx,(LD.soffit.h0+LD.soffit.h1)/2,SOF.cz);
// notch (bay 2, west end): a short recess of the gallery with an aperture wall facing the field (solid / slot 0.9–1.9 with brass edges / lintel)
{const r=LY.rect(NOTCH),nm=boxTex('walls_variant_02_horizontal_service',r.w,2.4,{color:0xc8ccce})||matCover;box(r.w,.9,r.d,nm,r.cx,.45,r.cz);box(r.w,.5,r.d,nm,r.cx,2.15,r.cz);box(r.w,.08,r.d+.02,M(0xf2b01e),r.cx,.9,r.cz);box(r.w,.08,r.d+.02,M(0xf2b01e),r.cx,1.9,r.cz);
 decal('NOTCH','#e0a23c',r.cx,.02,r.cz+.8,.55)}
// space outside the hull (seen through a breached panel)
const stars=new THREE.BufferGeometry();{const sp=[];for(let i=0;i<1400;i++){const v=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(220);sp.push(v.x+LX/2,v.y,v.z-60)}
 stars.setAttribute('position',new THREE.Float32BufferAttribute(sp,3))} scene.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0xcfe8ff,size:1.4,sizeAttenuation:false,fog:false})));
{const planet=new THREE.Mesh(new THREE.SphereGeometry(40,32,24),new THREE.MeshBasicMaterial({color:0x2b4a7a,fog:false}));planet.position.set(LX*5/6,-34,-160);scene.add(planet)}

// ---------- gravity field volumes (teal ↓ ship-down, violet ↑ up-field), from layout.json fields.bands ----------
const COL={down:0x38d9c0,up:0xa98bff};
const FIELDS=[];
function fieldVol(x0,x1,z0,z1,dir){x0+=x0>0?.24:0;x1-=x1<LX?.24:0;   // stop short of the bulkhead door posts (no coplanar faces)
 const c=dir<0?COL.down:COL.up,w=x1-x0,d=z1-z0;
 const m=box(w,H-.04,d,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:dir<0?.035:.075,depthWrite:false,side:THREE.DoubleSide}),(x0+x1)/2,H/2,(z0+z1)/2);m.castShadow=m.receiveShadow=false;
 const e=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.55}));m.add(e);
 const ar=sprite(dir<0?'↓':'↑',dir<0?'#38d9c0':'#b9a0ff',(x0+x1)/2,H-1.1,(z0+z1)/2,.8);
 const fl=decal(dir<0?'↓ SHIP-DOWN':'↑ UP-FIELD',dir<0?'#38d9c0':'#b9a0ff',(x0+x1)/2,.03,(z0+z1)/2,.75);
 const N=70,g=new THREE.BufferGeometry(),pos=new Float32Array(N*3);for(let i=0;i<N;i++)pos.set([x0+Math.random()*w,.2+Math.random()*(H-.4),z0+Math.random()*d],i*3);
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));const pts=new THREE.Points(g,new THREE.PointsMaterial({color:c,size:.07,transparent:true,opacity:.8,depthWrite:false}));scene.add(pts);
 const f={x0,x1,z0,z1,dir,parts:[m,ar,fl,pts],pts,set(on){this.parts.forEach(p=>p.visible=on)}};FIELDS.push(f);return f}
let F3UP=null;
LD.fields.bands.forEach((bands,b)=>{for(const q of [...bands].sort((p,r)=>p.y0-r.y0)){const f=fieldVol(BAYX[b],BAYX[b]+BAYW[b],LY.z(q.y1),LY.z(q.y0),q.dir==='up'?1:-1);if(q.shutter)F3UP=f}});
// field direction at a point (W.shutter = the shutter band is exposed); galleries are ship-down
function fieldDir(x,z){if(z>BLK)return -1;let b=BAYX.length-1;while(b>0&&x<BAYX[b])b--;const y=Math.min(HZ-z,2*HZ);   // beyond the target wall (recess) counts as the last band
 for(const q of LD.fields.bands[b])if(q.dir==='up'&&y>=q.y0&&y<=q.y1)return q.shutter?(W.shutter?1:-1):1;return -1}
// bay-3 ceiling emitter + latching shutter (two leaves that roll into the ends)
box(EM.w,.12,EM.d,M(0x2a2140,{emissive:0x6a4bd6,emissiveIntensity:.5}),EM.cx,H-.07,EM.cz);
const shutM=texMat('door_downward_gray',{rep:[2,1]})||M(0x5d6870,{metalness:.5,roughness:.45});   // rolling shutter leaves
const leaves=[box(EM.w/2,.1,EM.d+.05,shutM,EM.x0+EM.w/4,H-.2,EM.cz),box(EM.w/2,.1,EM.d+.05,shutM,EM.x1-EM.w/4,H-.2,EM.cz)];
leaves.forEach(l=>l.castShadow=false);
function setShutter(s){leaves[0].scale.x=leaves[1].scale.x=Math.max(.03,1-s);leaves[0].position.x=EM.x0+EM.w/4*leaves[0].scale.x;leaves[1].position.x=EM.x1-EM.w/4*leaves[1].scale.x}

// ---------- breakable hull panels B1–B3 (3 × 3 m, one per bay, east of the target) ----------
const rustTex=(crack)=>canvasTex(256,256,(g,w,h)=>{g.fillStyle='#7d4430';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle=`rgba(${40+Math.random()*60|0},${20+Math.random()*30|0},10,.25)`;g.fillRect(Math.random()*w,Math.random()*h,6,6)}
 g.strokeStyle='#2b1d18';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);g.strokeStyle=crack?'#ffb347':'#c0392b';g.lineWidth=crack?9:7;g.beginPath();g.moveTo(60,230);g.lineTo(140,120);g.lineTo(110,95);g.lineTo(200,20);g.stroke();
 if(crack){g.lineWidth=4;g.beginPath();g.moveTo(140,120);g.lineTo(230,150);g.moveTo(110,95);g.lineTo(30,70);g.moveTo(85,190);g.lineTo(20,200);g.moveTo(170,60);g.lineTo(240,80);g.stroke()}});
const TEX_OK=rustTex(false),TEX_CRACK=rustTex(true);
const panelTex=texMat('wall_cracked_exposed_panel',{mat:{emissive:0xff3b1a,emissiveIntensity:0}});   // Ceiling Run's hull-panel texture; the flashing crack is an overlay
const crackOv=canvasTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#ffb347';g.lineCap='round';g.lineWidth=9;g.beginPath();g.moveTo(60,230);g.lineTo(140,120);g.lineTo(110,95);g.lineTo(200,20);g.stroke();
 g.lineWidth=4;g.beginPath();g.moveTo(140,120);g.lineTo(230,150);g.moveTo(110,95);g.lineTo(30,70);g.moveTo(85,190);g.lineTo(20,200);g.moveTo(170,60);g.lineTo(240,80);g.stroke()});
const panels=PANELS.map(P_=>{const g=new THREE.Group();g.position.set(P_.cx,P_.h/2,WALLZ);room.add(g);
 const m=box(P_.w,P_.h,.12,panelTex?panelTex.clone():M(0xffffff,{map:TEX_OK,emissive:0xff3b1a,emissiveIntensity:0}),0,0,0,g);
 const ov=panelTex?plane(P_.w*.96,P_.h*.96,new THREE.MeshBasicMaterial({map:crackOv,transparent:true,depthWrite:false,color:0xffc070}),0,0,.07,0,0,g):null;if(ov)ov.visible=false;
 const dent=new THREE.Mesh(new THREE.SphereGeometry(.55,20,12,0,Math.PI*2,0,Math.PI/2),M(0x4a2a1e,{roughness:.9}));dent.rotation.x=-Math.PI/2;dent.scale.set(1,.25,1);dent.position.set(-.3,-.1,.0);g.add(dent);
 sprite(P_.name,'#e07a5a',0,P_.h/2+.4,.2,.4,g);return {g,m,dent,ov,b:P_.b,name:P_.name,P:P_}});
const PNL=Object.fromEntries(panels.map(p=>[p.name,p]));
function setPanel(p,st){p.st=st;p.g.visible=st!=='breach';p.dent.visible=st==='dent'||st==='crack';if(p.ov)p.ov.visible=st==='crack';else{p.m.material.map=st==='crack'?TEX_CRACK:TEX_OK;p.m.material.needsUpdate=true}p.m.material.emissiveIntensity=0}

// ---------- draggable layout: supply bins, target docks T1 / T2, hood S (+ screen), PRESS ----------
const BINS=Object.entries(LD.bins).filter(([n])=>/^bin\d/.test(n)), DOCKS=Object.entries(LD.docks).filter(([n])=>/^T\d/.test(n));
const binG=[],tgG=[];
const nadeMat=M(0x3d5a2a,{roughness:.5,metalness:.3});
BINS.forEach(([name,b],i)=>{const r=LY.rect(b),g=new THREE.Group();g.position.set(r.cx,0,r.cz);room.add(g);const bm=texMat('grenade_supply_bin',{...SURF,ns:.8})||M(0x4c7480);
 box(r.w,.06,r.d,bm,0,.03,0,g);box(r.w,b.h,.06,bm,0,b.h/2,-(r.d/2-.03),g);box(r.w,b.h,.06,bm,0,b.h/2,r.d/2-.03,g);box(.06,b.h,r.d,bm,-(r.w/2-.03),b.h/2,0,g);box(.06,b.h,r.d,bm,r.w/2-.03,b.h/2,0,g);
 for(let k=0;k<9;k++){const s=new THREE.Mesh(new THREE.SphereGeometry(.09,12,8),nadeMat);s.position.set(-.3+(k%3)*.3,.42+(k%2)*.05,-.22+Math.floor(k/3)*.22);g.add(s)}
 sprite('∞ GRENADES','#9fe6ff',0,1.05,0,.32,g);g.userData={kind:'bin',i,bay:b.bay,w:r.w,d:r.d,h:b.h,home:[r.cx,r.cz],name:'Supply bin, bay '+(b.bay+1),id:name};binG.push(g);
 LY.def(name,()=>({cx:g.position.x,cz:g.position.z,hw:r.w/2,hd:r.d/2}))});
const bracketM=texMat('support_pillar_industrial',{rep:[.5,.5],...SURF})||M(0x56636b,{metalness:.6,roughness:.4});
DOCKS.forEach(([name,t],i)=>{const r=LY.rect(t),g=new THREE.Group();g.position.set(r.cx,0,r.cz);room.add(g);
 if(t.kind==='ledge'){box(1.5,.16,1.2,bracketM,0,1.32,0,g);box(.16,.16,.8,bracketM,-.6,1.1,-.3,g);box(.16,.16,.8,bracketM,.6,1.1,-.3,g)}   // ledge under the docked T1
 else{box(1.5,.16,1.2,bracketM,0,4.08,0,g);box(.16,1.9,.16,bracketM,-.6,5.05,-.4,g);box(.16,1.9,.16,bracketM,.6,5.05,-.4,g)}   // T2 docks hanging: up is "down" in its field
 const lab=sprite(name,'#38e1e6',0,t.kind==='ledge'?4.2:1.4,.3,.6,g);
 g.userData={kind:'target',i,bay:LD.bays.findIndex(b=>r.cx>=b.x&&r.cx<b.x+b.w),w:r.w,d:r.d,h:t.kind==='ledge'?1.4:H,home:[r.cx,r.cz],name:'Target '+name+' (x only)',id:name,lab};tgG.push(g);
 LY.def(name,()=>({cx:g.position.x,cz:g.position.z,hw:r.w/2,hd:r.d/2}))});
// bonus S: a small docked robot hanging under a hood; a screen in front of it blocks every line from the main throwing spot
const SH=LD.S, SR=LY.rect(SH), SC=SH.screen;
const hoodG=new THREE.Group();hoodG.position.set(SR.cx,0,SR.cz);room.add(hoodG);
box(SR.w,SH.h1-SH.h0,SR.d,texMat('door_downward_gray',{color:0xd8b77a})||M(0x7b6a4c,{metalness:.4}),0,(SH.h0+SH.h1)/2,0,hoodG);box(.12,H-SH.pole,.12,bracketM,0,(SH.pole+H)/2,0,hoodG);
const screenM=texMat('walls_variant_01_vertical_panels',{rep:[SC.w/TW,SC.h/TW],...SURF})||M(0x4e5a62,{metalness:.4,roughness:.6});const screen=box(SC.w,SC.h,SC.t,screenM,SC.dx,SC.h/2,-SC.dy,hoodG);
box(SC.w,.08,SC.t+.02,M(0xf2b01e),SC.dx,SC.h+.02,-SC.dy,hoodG);
sprite('S · optional','#e0a23c',0,3.4,.2,.55,hoodG);
hoodG.userData={kind:'hood',i:0,w:SR.w,d:SR.d,h:SH.h1,home:[SR.cx,SR.cz],name:'Bonus hood S (+ screen)',id:'S'};
LY.def('S',()=>({cx:hoodG.position.x,cz:hoodG.position.z,hw:SR.w/2,hd:SR.d/2}));
// loot cradle by the bay-2 booth, fed by a chute from the trunk
const CRR=LY.rect(LD.CRADLE), CH=LD.CRADLE.chest;
const cradM=texMat('support_pillar_industrial',{rep:[.4,.4],color:0x55e0d2})||M(0x0f8f86);
const cradle=new THREE.Group();cradle.position.set(CRR.cx,0,CRR.cz);room.add(cradle);
box(CRR.w,.12,CRR.d,cradM,0,.06,0,cradle);box(.08,.5,CRR.d,cradM,-(CRR.w/2-.03),.25,0,cradle);box(.08,.5,CRR.d,cradM,CRR.w/2-.03,.25,0,cradle);box(.9,.5,.06,cradM,0,LD.CRADLE.chuteH+.2,-.1,cradle);
sprite('CRADLE','#38e1e6',0,.95,0,.3,cradle);
LY.def('CRADLE',()=>({cx:CRR.cx,cz:CRR.cz,hw:CRR.w/2,hd:CRR.d/2}));
const lootChest=box(CH.w,CH.h,CH.d,texMat('salvage_crate_blue',{mat:{emissive:0x0d2b66,emissiveIntensity:.35}})||M(0x2f6fc4,{emissive:0x0d2b66,emissiveIntensity:.6}),CRR.cx,.4,CRR.cz);
// PRESS pedestal (bay 3): latches the shutter open, not a timer
const PR=LY.rect(LD.PRESS);
const ped=new THREE.Group();ped.position.set(PR.cx,0,PR.cz);room.add(ped);
box(PR.w,LD.PRESS.h,PR.d,texMat('console_pedestal_button')||M(0x3a3f44),0,LD.PRESS.h/2,0,ped);const pBtn=box(.6,.18,.6,M(0x8b6bd6,{emissive:0x6a4bd6,emissiveIntensity:.8}),0,LD.PRESS.h+.09,0,ped);
sprite('PRESS','#b9a0ff',0,LD.PRESS.h+.55,0,.26,ped);ped.userData={kind:'button',i:0,w:PR.w,d:PR.d,h:LD.PRESS.h+.18,home:[PR.cx,PR.cz],name:'PRESS pedestal (shutter latch)',id:'PRESS'};
LY.def('PRESS',()=>({cx:ped.position.x,cz:ped.position.z,hw:PR.w/2,hd:PR.d/2}));

// ---------- targets: docked robots (the bays stay enemy-free; these never move or fire) ----------
// layout.json robots: T1, T2, S, T3 (x, y, h = root height, inv = hangs upside down, scale); RPOS rows [x, y, z, yaw]
const RPOS=LY.robotPos(); LD.robots.forEach((d,i)=>{RPOS[i][1]=d.h});
const TSCALE=LD.robots.map(d=>d.scale??1), TINV=LD.robots.map(d=>!!d.inv);
function poseTargets(){robots.forEach((r,i)=>{r.root.scale.setScalar(TSCALE[i]);if(TINV[i])r.root.rotation.set(Math.PI,Math.PI,0)})}
const TP=id=>{const r=robots[TI(id)];r.root.updateMatrixWorld(true);return r.world('Spine2')};   // aim point = docked robot's chest
function targetHit(id){const r=robots[TI(id)];r.state='dead';r.anim('rdie',{once:true,fade:.1});const c=TP(id);spark(c,0xffc04d,26,5);spark(c,0x38e1e6,14,3);SFX.die(c)}

// ---------- grenade ----------
const nade=new THREE.Mesh(new THREE.SphereGeometry(.085,14,10),M(0x3d5a2a,{emissive:0x7cff6a,emissiveIntensity:.25}));nade.castShadow=true;scene.add(nade);nade.visible=false;
const TN=161,trailG=new THREE.BufferGeometry();trailG.setAttribute('position',new THREE.BufferAttribute(new Float32Array(TN*3),3));trailG.setAttribute('color',new THREE.BufferAttribute(new Float32Array(TN*3),3));
const trail=new THREE.Line(trailG,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.95}));trail.frustumCulled=false;scene.add(trail);trailG.setDrawRange(0,0);
const ghostLines=[];
function clearTrails(){trailG.setDrawRange(0,0);ghostLines.splice(0).forEach(l=>{scene.remove(l);l.geometry.dispose()})}
// solve the throw: fixed flight time T, straight horizontal path; vertical speed chosen so the grenade ends on the target
function simulate(p0,dxz,vy,T,stopAtFloor=false){const n=TN-1,dt=T/n,pts=[p0.clone()];let y=p0.y,v=vy;
 for(let i=0;i<n;i++){const k=(i+.5)/n,x=p0.x+dxz.x*k,z=p0.z+dxz.z*k,a=9.81*fieldDir(x,z);y+=v*dt+.5*a*dt*dt;v+=a*dt;
  const q=V(p0.x+dxz.x*(i+1)/n,y,p0.z+dxz.z*(i+1)/n);pts.push(q);if(stopAtFloor&&y<=.09){q.y=.09;break}}return pts}
function solveThrow(p0,t,T){const dxz=V(t.x-p0.x,0,t.z-p0.z);const y0=simulate(p0,dxz,0,T).at(-1).y,y1=simulate(p0,dxz,1,T).at(-1).y;const vy=(t.y-y0)/(y1-y0);return {vy,dxz,pts:simulate(p0,dxz,vy,T)}}
const cDown=new THREE.Color(COL.down),cUp=new THREE.Color(COL.up),cGal=new THREE.Color(0xe8f0f2);
function boom(p){spark(p,0xffd27a,22,5);spark(p,0xff7a2a,14,3);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;puff(V(p.x+Math.cos(a)*.4,p.y,p.z+Math.sin(a)*.4))}SFX.blast(p);
 const l=new THREE.PointLight(0xffb15a,30,9);l.position.copy(p);scene.add(l);tween(.5,k=>l.intensity=30*(1-k)).then(()=>scene.remove(l),()=>scene.remove(l))}
const REL_THROW=.405, GRAB_PICK=.4375;   // release frame of Throw_idle, grab frame of Picking_Up (fraction of each clip)
const TT=LD.throws;   // flight times per target (tuning values)
// throw at a target point (or a function returning one); onEnd(p) runs at detonation
async function throwAt(tgt,T,onEnd){const t0=typeof tgt==='function'?tgt():tgt;await face(girl,t0,.3);
 const dur=girl.acts.throw.getClip().duration;girl.anim('throw',{once:true,fade:.15});await wait(dur*REL_THROW);
 girl.root.updateMatrixWorld(true);const p0=girl.world('RightHand'),t=typeof tgt==='function'?tgt():tgt;W.held=false;SFX.whoosh();
 const {pts}=solveThrow(p0,t,T),pa=trailG.attributes.position,ca=trailG.attributes.color;
 pts.forEach((p,i)=>{pa.setXYZ(i,p.x,p.y,p.z);const c=p.z>BLK?cGal:fieldDir(p.x,p.z)<0?cDown:cUp;ca.setXYZ(i,c.r,c.g,c.b)});pa.needsUpdate=ca.needsUpdate=true;
 nade.visible=true;await tween(T,k=>{const f=k*(pts.length-1),i=Math.min(pts.length-2,Math.floor(f));nade.position.lerpVectors(pts[i],pts[i+1],f-i);nade.rotation.x+=.3;trailG.setDrawRange(0,i+2)});
 nade.visible=false;boom(t);onEnd&&onEnd(t);await wait(Math.max(.2,dur*(1-REL_THROW)-T))}
// dashed explanatory arc (e.g. "shutter closed: falls short")
function ghost(p0,dxz,vy,T,col){const pts=simulate(p0,dxz,vy,T*1.6,true);const g=new THREE.BufferGeometry().setFromPoints(pts);
 const l=new THREE.Line(g,new THREE.LineDashedMaterial({color:col,dashSize:.25,gapSize:.18,transparent:true,opacity:.9}));l.computeLineDistances();scene.add(l);ghostLines.push(l);return pts.at(-1)}
async function pickUp(at,face_){await face(girl,face_,.25);const dur=girl.acts.pickup.getClip().duration;girl.anim('pickup',{once:true,fade:.2});await wait(dur*GRAB_PICK);SFX.clank(girl.pos);W.held=true;await wait(dur*(1-GRAB_PICK)*.8)}

// ---------- route points (live: layout.json route, they follow the draggables) ----------
const BIN_AT=i=>WP('bin'+(i+1)+'_take'), THROW_AT=i=>WP('bin'+(i+1)+'_throw'), BINP=i=>binG[i].position;
const PANEL_AIM=name=>LY.pt(name+' w0.2 u0.2 s0.05');   // a miss: just west of the panel centre, on its face
const AIM=id=>()=>TP(id);

// ---------- hull status (uses the engine's status panel) ----------
Object.assign(W,{misses:0,shutter:false,held:false,suck:0});
const MB=LD.missBudget;
function hull(n,txt){const e=$('press');e.style.display='block';W.misses=n;const col=n>=MB?'var(--red)':n>0?'var(--amber)':'var(--green)';$('pl').style.background=col;
 $('pt').textContent=txt||`Hull intact · misses ${n} / ${MB}`}

// ---------- room-wide venting (fail case): every bay vents through its trunk vent and the connectors into the breached panel ----------
const VN=320,vGeo=new THREE.BufferGeometry(),vPos=new Float32Array(VN*3),vRt=[];
const vMat=new THREE.PointsMaterial({color:0xd8e6ee,size:.14,map:puffTex,transparent:true,opacity:1,depthWrite:false});
const vPts=new THREE.Points(vGeo,vMat);vPts.visible=false;scene.add(vPts);vGeo.setAttribute('position',new THREE.BufferAttribute(vPos,3));
const VB=PNL.B1.P;   // the failure case breaches B1
function routeFor(i){const bay=i%3,A=BAYX[bay],s=V(A+1+Math.random()*(BAYW[bay]-2),.3+Math.random()*4,-HZ+1+Math.random()*10),br=V(VB.cx,VB.h/2,WALLZ-.2),out=V(VB.cx+(Math.random()-.5)*4,VB.h/2+(Math.random()-.5)*3,WALLZ-10);
 return bay===VB.b?[s,br,out]:[s,V(TR.vents[bay],TR.h0-.05,TRZ),V(TR.vents[VB.b],(TR.h0+TR.h1)/2,TRZ),V(VB.cx,TR.h0-.2,TRZ-.45),br,out]}   // other bays vent through their trunk vent and the connectors
function resetV(i){vRt[i]={r:routeFor(i),seg:0,k:0,sp:5+Math.random()*5};const p=vRt[i].r[0];vPos.set([p.x,p.y,p.z],i*3)}
for(let i=0;i<VN;i++)resetV(i);
function updVent(dt){if(!vPts.visible)return;for(let i=0;i<VN;i++){const R=vRt[i],a=R.r[R.seg],b=R.r[R.seg+1],L=a.distanceTo(b);R.k+=dt*R.sp*W.suck/Math.max(L,.1);
 if(R.k>=1){R.seg++;R.k=0;if(R.seg>=R.r.length-1){resetV(i);continue}}const p=V().lerpVectors(R.r[R.seg],R.r[R.seg+1],R.k);vPos.set([p.x,p.y,p.z],i*3)}vGeo.attributes.position.needsUpdate=true}

// ---------- camera shots (FRAMEWORK 10c): room shots on top of the engine library ----------
Object.assign(SHOTS,{
 throw:{back:4.4,up:2.4,side:1.1,look:4,ly:1.6},      // over the right shoulder at the throwing spot: hand, arc and target in one frame
 field_up:{back:4.4,up:2.8,side:1.1,look:4,ly:2.6},   // the same, looking up at the emitter while the shutter rolls open
 notch:{back:3.4,up:3.6,side:-2.6,look:5,ly:2.0},     // from the notch: camera on her right-hand side so it stays inside bay 2
});

// ---------- beats ----------
const doorTo=(d,open,inst)=>{const y=open?4.6:1.5;if(inst||W.silent){d.leaf.position.y=y;return Promise.resolve()}SFX.door();const y0=d.leaf.position.y;return tween(1,k=>d.leaf.position.y=lerp(y0,y,ease(k)))};
const BEATS=[
{t:'Take grenades from the bay-1 supply bin',s:'bay 1 · contact',st:{g:1,p:pose('start',Math.PI/2),anim:'idle'},
 run:async()=>{shot('run');say('Three isolated throw bays, no enemies. The player stays in the gallery; the cyan line is a player blocker, not glass — grenades pass through it.');
  await walk(girl,[WP('in_walk'),BIN_AT(0)],{speed:1.6});say('Every gallery has an infinite grenade bin (∞). Taking grenades never repairs hull damage.');
  await pickUp(BIN_AT(0),BINP(0))}},
{t:'Hit T1 under normal gravity',s:'bay 1 · throw',st:{g:1,held:true,p:pose('bin1_take',0),anim:'pickup',animEnd:true},
 run:async()=>{shot('throw');say('Bay 1 is all teal: ship-down. A normal lob reaches the docked target T1 on the far wall.');
  await walk(girl,[THROW_AT(0)],{speed:1.4});
  await throwAt(AIM('T1'),TT.T1,()=>{targetHit('T1');say('Hit. Valid hits never count as misses. T1 opens D1.')});
  await doorTo(DR.D1,true)}},
{t:'Bay 2: bend the throw with the up-field',s:'bay 2 · one boundary',st:{g:1,dead:ids('T1'),open:['D1'],p:pose('d1_in',Math.PI/2),anim:'throw',animEnd:true},
 run:async()=>{shot('run');say('Bay 2 has one boundary: teal ship-down near the gallery, violet up-field beyond it. A lob at T2 would fly into the ceiling.');
  await walk(girl,[WP('d1_walk'),BIN_AT(1)],{speed:1.6});await pickUp(BIN_AT(1),BINP(1));
  await walk(girl,[THROW_AT(1)],{speed:1.4});shot('throw');
  say('So the player throws low and flat: the grenade dips in the teal band, then the up-field bends it upward into T2, docked hanging under its bracket.');
  await throwAt(AIM('T2'),TT.T2,()=>{targetHit('T2');say('T2 hit: D2 opens. Trail colour shows which field the grenade was in.')});await doorTo(DR.D2,true)}},
{t:'Optional: notch shot at hidden S',s:'bonus · optional',note:'The plate shows only the hood over S. A screen in front of the hood was added so that S provably cannot be hit from the main throwing spot (acceptance criterion); the notch got a slotted aperture wall as the "side aperture" from the brief. Proposed — to confirm with the room owner.',
 st:{g:1,dead:ids('T1','T2'),open:['D1','D2'],p:pose('bin2_throw',Math.PI),anim:'throw',animEnd:true},
 run:async()=>{shot('run');say('OPTIONAL. The small target S hangs under a hood, behind a screen: no line from the main spot reaches it.');
  await walk(girl,[BIN_AT(1)],{speed:1.6});await pickUp(BIN_AT(1),BINP(1));
  say('From the left-hand notch the player throws through the side aperture, past the screen\'s west edge; the up-field lifts the grenade under the hood.');
  await walk(girl,[WP('notch_in'),WP('notch_throw')],{speed:1.4});shot('notch');
  await throwAt(AIM('S'),TT.S,()=>{targetHit('S');say('S hit — not a miss. The cradle by the booth receives the optional chest.')});
  lootChest.visible=true;await tween(.7,k=>lootChest.position.y=lerp(LD.CRADLE.chuteH,.4,k*k));SFX.land();puff(lootChest.position);
  shot('run');await walk(girl,[WP('notch_out'),WP('cradle_take')],{speed:1.6});await face(girl,cradle.position,.25);const dur=girl.acts.pickup.getClip().duration;girl.anim('pickup',{once:true,fade:.2});
  await wait(dur*GRAB_PICK);lootChest.visible=false;SFX.seal();say('Chest taken: regular scrap + one good scrap. It never gates progression.');await wait(dur*(1-GRAB_PICK)*.8)}},
{t:'Bay 3: find the missing field',s:'bay 3 · PRESS',st:{g:1,dead:ids('T1','T2','S'),open:['D1','D2'],p:pose('d2_in',Math.PI/2),anim:'throw',animEnd:true},
 run:async()=>{shot('run');say('Bay 3: T3 sits in a recess. The middle band is dark — its up-field emitter is behind a closed shutter.');
  await walk(girl,[WP('press_nw'),WP('press_n'),THROW_AT(2)],{speed:1.6});/* round the PRESS pedestal's north side (Orlin, Dec 10) */shot('throw');await face(girl,TP('T3'),.3);
  {const p0=girl.pos.clone().add(V(0,LD.throws.releaseH,0)),t=TP('T3'),{vy,dxz}=(()=>{W.shutter=true;const s=solveThrow(p0,t,TT.T3);W.shutter=false;return s})();ghost(p0,dxz,vy,TT.T3,0xe0a23c)}
  say('Dotted: the same low line with the shutter closed simply drops to the deck. Without the extra field there is no route to the recess.');await wait(2.2);
  await walk(girl,[WP('press')],{speed:1.6});await face(girl,ped.position,.25);SFX.button();await play(girl,'push1',1.3);await face(girl,WP('emit_look'),.5);shot('field_up');
  pBtn.material.color.set(0xd9ccff);W.shutter=true;SFX.grav(true);await tween(1.2,k=>setShutter(k));F3UP.set(true);clearTrails();
  flash('FIELD EXPOSED ↑','shutter latched · not a timer','#a98bff');say('The physical button latches the shutter open: down / up / down. It stays open — no timer.');await wait(1.4)}},
{t:'Down / up / down into T3',s:'bay 3 · throw',st:{g:1,dead:ids('T1','T2','S'),open:['D1','D2'],shutter:true,p:pose('press',0),anim:'push1',animEnd:true},
 run:async()=>{shot('run');await walk(girl,[BIN_AT(2)],{speed:1.6});await pickUp(BIN_AT(2),BINP(2));
  await walk(girl,[THROW_AT(2)],{speed:1.4});shot('throw');
  say('Low and flat again: teal drops it, violet lifts it, the last teal band brings it level into the recessed T3.');
  await throwAt(AIM('T3'),TT.T3,()=>{targetHit('T3');say('T3 hit. With T3 complete and the player at 1.0 g ship-down, EXIT unlocks.')});await doorTo(DR.OUT,true)}},
{t:'Exit at standard gravity',s:'exit',st:{g:1,dead:ids('T1','T2','S','T3'),open:['D1','D2','OUT'],shutter:true,p:pose('bin3_throw',Math.PI),anim:'throw',animEnd:true},
 run:async()=>{shot('run');say('The galleries are standard ship-down throughout, so the exit condition (objective + 1.0 g toward −Z) is met.');
  await walk(girl,[WP('exit_walk'),WP('exit')],{speed:1.6});girl.anim('idle');say('Room complete → safe room. Hull panels untouched: misses 0 / '+MB+'.')}},
];

// ---------- failure case: three misses on one panel → breach → room-wide ejection → fresh attempt ----------
async function failPrelude(){shot('run');say('Failure case (Bay 1). Misses that strike a marked rust panel damage it: dent → flashing crack → breach on the third miss.');
 await walk(girl,[WP('in_walk'),BIN_AT(0)],{speed:1.6});await pickUp(BIN_AT(0),BINP(0));await walk(girl,[THROW_AT(0)],{speed:1.4});
 shot('throw');const P1=PNL.B1;
 await throwAt(()=>PANEL_AIM('B1'),TT.panel,()=>{setPanel(P1,'dent');SFX.slam(P1.g.position);hull(1,'Panel B1: DENT · misses 1 / '+MB);say('Miss 1: the panel dents.')});
 say('Back to the bin. Resupplying grenades does not repair the hull.');await walk(girl,[BIN_AT(0)],{speed:1.6});await pickUp(BIN_AT(0),BINP(0));await walk(girl,[THROW_AT(0)],{speed:1.4});
 await throwAt(()=>PANEL_AIM('B1'),TT.panel,()=>{setPanel(P1,'crack');SFX.crack(P1.g.position);W.alarm=true;hull(2,'Panel B1: FLASHING CRACK · misses 2 / '+MB);say('Miss 2: a flashing crack. One more miss on this panel vents every bay.')});
 await walk(girl,[BIN_AT(0)],{speed:1.6});await pickUp(BIN_AT(0),BINP(0));await walk(girl,[THROW_AT(0)],{speed:1.4});
 await throwAt(()=>PANEL_AIM('B1'),TT.panel,()=>{setPanel(P1,'breach');hull(3,'Panel B1: BREACH · all bays venting');SFX.boom();flash('HULL BREACH','third miss · panel B1 blown out','#ff3b30');
  vPts.visible=true;W.suck=1;W.shake=.07});
 say('The bulkheads separate play spaces, not the pressure trunk: Bays 2 and 3 vent through the trunk and connectors into the breach.');
 girl.anim('brace',{fade:.2});const a=girl.pos.clone(),ab=WP('fail_brace');await tween(1.4,k=>girl.pos.lerpVectors(a,ab,k*k));
 flash('EJECTED','room-wide venting · pulled through B1','#ff3b30');ROOM.camBounds.z[0]=-40;shot('run',()=>WP('eject_out'));girl.anim('float',{fade:.2});/* camera behind her on the line out through B1 while she tumbles (Orlin, Dec 10: no swing through D1 / the wall) */const b=girl.pos.clone(),c=WP('eject_hole'),d=WP('eject_out');
 await tween(1.6,k=>{const kk=k*k;girl.pos.lerpVectors(b,c,kk);girl.pos.y=lerp(b.y,c.y,kk)+.8*Math.sin(Math.PI*k);girl.pitch.rotation.x=-1.2*k;girl.setYaw(girl.yaw+.03)});
 await tween(1.8,k=>{girl.pos.lerpVectors(c,d,k);girl.pitch.rotation.x-=.05;girl.setYaw(girl.yaw+.05)});
 W.shake=0;say('Death → back to the preceding safe room. A fresh attempt restores targets, panels, fields, gates and the chest.');await wait(2.6);
 ROOM.camBounds.z[0]=-HZ+.3;setWorld(BEATS[0].st);shot('run');say('Fresh attempt.');await wait(.8)}

// ---------- ROOM hooks ----------
const mapLab=[['IN',DOORS.IN.x+.3,DOORS.IN.z-.27],...BULK.map(b=>[b.label,b.x-.8,BLK-.4]),['OUT',LX-1.6,BLK-.4],
 ...LD.robots.map((d,i)=>[d.id,RPOS[i][0]+(d.inv&&TSCALE[i]<1?.7:-.6),d.inv&&TSCALE[i]<1?RPOS[i][2]+1.2:-HZ+1.8])];
const ROOM={
 size:{x:[0,LX],z:[-HZ,HZ]},
 camBounds:{x:[-3,LX-.3],z:[-HZ+.3,HZ-.3],y:[.8,H-.4]},
 robots:RPOS,
 hideInFree:[walls.s,ceil,trunk],
 fail:{beat:0,prelude:failPrelude},
 gLabel:()=>'ship-down (−Z) · galleries never change',
 apply(s){poseTargets();W.held=!!s.held;W.shutter=!!s.shutter;W.suck=0;W.shake=0;vPts.visible=false;nade.visible=false;clearTrails();
  setShutter(W.shutter?1:0);F3UP.set(W.shutter);pBtn.material.color.set(W.shutter?0xd9ccff:0x8b6bd6);
  for(const [n,d] of Object.entries(DR))doorTo(d,(s.open||[]).includes(n),true);
  panels.forEach(p=>setPanel(p,'ok'));hull(0);
  lootChest.visible=false;lootChest.position.set(CRR.cx,.4,CRR.cz)},
 tick(dt){if(W.held){girl.root.updateMatrixWorld(true);nade.position.copy(girl.world('RightHand')).add(V(0,-.05,0));nade.visible=true}
  for(const f of FIELDS){if(!f.pts.visible)continue;const a=f.pts.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)+(f.dir<0?-1:1)*dt*.9;if(y<.15)y=H-.2;if(y>H-.15)y=.2;a.setY(i,y)}a.needsUpdate=true}
  panels.forEach(p=>{if(p.st==='crack'){const on=Math.floor(simT*4)%2;p.m.material.emissiveIntensity=on?.9:.1;if(p.ov)p.ov.material.opacity=on?1:.35}});updVent(dt)},
 drawMap(){rect(0,-HZ,LX,HZ,'#26323a','#5b6b77');
  for(const f of FIELDS)if(f.pts.visible)rect(f.x0,f.z0,f.x1,f.z1,f.dir<0?'rgba(56,217,192,.16)':'rgba(169,139,255,.30)');
  rect(0,BLK,LX,HZ,'#2f3d46');rect(NR.x0,LY.z(NR.y1),NR.x1,LY.z(NR.y0),'#2f3d46');
  BULK.forEach(b=>rect(b.x-.15,-HZ,b.x+.15,BLK,'#8fa3ae'));
  panels.forEach(p=>{mg.fillStyle=p.st==='breach'?'#ff4d42':p.st==='ok'?'#a04a40':'#ffb627';mg.fillRect(mx(p.P.x),mz(-HZ)-4,mx(p.P.x+p.P.w)-mx(p.P.x),8)});
  binG.forEach(g=>{const u=g.userData;rect(g.position.x-u.w/2,g.position.z-u.d/2,g.position.x+u.w/2,g.position.z+u.d/2,'#4c7480')});
  robots.forEach((r,i)=>dot(RPOS[i][0],RPOS[i][2],5,r.state==='dead'?'#3a5a5c':LD.robots[i].id==='S'?'#e0a23c':'#38e1e6'));
  {const h=hoodG.position;rect(h.x+SC.dx-SC.w/2,h.z-SC.dy-SC.t/2,h.x+SC.dx+SC.w/2,h.z-SC.dy+SC.t/2,'#9fb0ba')}
  mg.fillStyle='#8b6bd6';mg.fillRect(mx(ped.position.x)-5,mz(ped.position.z)-5,10,10)},
 mapLabels:mapLab,
 edit:{
  drags:()=>[...binG,...tgG,hoodG,ped],
  bounds:{x:[.6,LX-.6],z:[-HZ+.1,HZ-.1]},
  onMoved:g=>{const u=g.userData,p=g.position;
   if(u.kind==='bin'){const A=BAYX[u.bay];p.x=clamp(p.x,A+LD.bins.drag[0],A+LD.bins.drag[1]);p.z=u.home[1]}
   if(u.kind==='target'){const A=BAYX[u.bay],k=TI(u.id);p.x=clamp(p.x,A+LD.docks.drag[0],A+LD.docks.drag[1]);p.z=u.home[1];RPOS[k][0]=p.x;robots[k].root.position.x=p.x;robots[k].base&&(robots[k].base.x=p.x)}
   if(u.kind==='hood'){const k=TI('S'),dx=RPOS[k][0]-p.x,dz=RPOS[k][2]-p.z;p.x=clamp(p.x,SH.drag.x[0],SH.drag.x[1]);p.z=clamp(p.z,LY.z(SH.drag.y[1]),LY.z(SH.drag.y[0]));
    const o=LD.robots[k];RPOS[k][0]=p.x+(o.x-(SR.cx));RPOS[k][2]=p.z+(LY.z(o.y)-SR.cz);robots[k].root.position.set(RPOS[k][0],RPOS[k][1],RPOS[k][2])}
   if(u.kind==='button'){p.x=clamp(p.x,LD.PRESS.drag[0],LD.PRESS.drag[1]);p.z=u.home[1]}
   u.helper.update()},
  check:checkWW,
  copyHeader:'The Wrong Wall layout (metres; x = west→east 0–36, y = north→south −6…+6; heights fixed)',
 },
};

// edit-mode validity: every throw needs a clean arc inside the 6 m bay; S must stay unreachable from the main spot
function arcProblem(p0,t,T,ignoreScreen){const {pts}=solveThrow(p0,t,T),h=hoodG.position,sz=h.z-SC.dy;
 for(const q of pts){if(q.y<.08)return 'hits the deck';if(q.y>H-.25)return 'hits the ceiling';
  if(!ignoreScreen&&q.x>h.x+SC.dx-SC.w/2-.05&&q.x<h.x+SC.dx+SC.w/2+.05&&Math.abs(q.z-sz)<.1&&q.y<SC.h+.05)return 'blocked by the S screen';
  if(q.x>SOF.x0&&q.z>SOF.z0&&q.z<SOF.z1&&q.y>LD.soffit.h0)return 'hits the soffit'}return null}
function aimPt(id){const k=TI(id),d=LD.robots[k];return V(RPOS[k][0],d.aimH,RPOS[k][2]+(d.aimS||0))}
function checkWW(){const warn=[],old=W.shutter;W.shutter=true;
 const rel=i=>THROW_AT(i).add(V(0,LD.throws.releaseH,-.4));
 [[0,'T1'],[1,'T2'],[2,'T3']].forEach(([b,id])=>{const pr=arcProblem(rel(b),aimPt(id),TT[id]);const g=tgG.find(g=>g.userData.id===id);if(g)g.userData.lab.material.color.set(pr?0xff3b30:0xffffff);if(pr)warn.push(`${id}: arc ${pr}`)});
 {const pr=arcProblem(WP('notch_throw').add(V(.1,LD.throws.releaseH,-.3)),aimPt('S'),TT.S);if(pr)warn.push('S from the notch: arc '+pr)}
 {const h=hoodG.position,a=rel(1),b=aimPt('S'),zz=h.z-SC.dy,k=(zz-a.z)/(b.z-a.z),x=a.x+(b.x-a.x)*k;if(!(k>0&&k<1&&x>h.x+SC.dx-SC.w/2&&x<h.x+SC.dx+SC.w/2))warn.push('S is in direct line from the main throwing spot (screen no longer covers it)')}
 W.shutter=old;$('editwarn').textContent=warn.length?'Check — '+warn.join(' · '):''}

// ---------- tools/check_room.py + engine camera: solid things (the hero and the camera must not pass through them), places the camera may be, target names ----------
const bx=(name,kind,x0,x1,y0,y1,z0,z1)=>({name,kind,box:[x0,x1,y0,y1,z0,z1]});
ROOM.solids=()=>{const out=[];
 for(const b of BULK){const zEnd=b.z-b.w/2-.12;out.push(bx('bulkhead '+b.name,'prop',b.x-b.t/2,b.x+b.t/2,0,H,-HZ,zEnd),bx('lintel '+b.name,'prop',b.x-b.t/2,b.x+b.t/2,3,H,b.z-b.w/2,b.z+b.w/2))}
 out.push(...LY.solidsOf(binG,'prop'));
 for(const g of tgG){const p=g.position,u=g.userData,y0=u.h<H?1.24:4.0;out.push(bx('dock '+u.id,'prop',p.x-u.w/2,p.x+u.w/2,y0,u.h<H?1.4:H,p.z-u.d/2,p.z+u.d/2))}
 {const h=hoodG.position;out.push(bx('hood S','prop',h.x-SR.w/2,h.x+SR.w/2,SH.h0,H,h.z-SR.d/2,h.z+SR.d/2),bx('S screen','prop',h.x+SC.dx-SC.w/2,h.x+SC.dx+SC.w/2,0,SC.h+.06,h.z-SC.dy-SC.t/2,h.z-SC.dy+SC.t/2))}
 {const r=LY.rect(NOTCH);out.push(bx('notch aperture wall','prop',r.x0,r.x1,0,2.4,r.z0-.01,r.z1+.01))}
 out.push(bx('soffit','prop',SOF.x0,SOF.x1,LD.soffit.h0,LD.soffit.h1,SOF.z0,SOF.z1),bx('pressure trunk','prop',0,LX,TR.h0,TR.h1,TRZ-TR.d/2,TRZ+TR.d/2));
 out.push(bx('cradle','prop',CRR.x0,CRR.x1,0,.5,CRR.z0,CRR.z1));
 out.push(...LY.solidsOf([ped],'prop'));
 for(const [n,d] of Object.entries(DR))out.push(...LY.doorSolid(n,d));
 return out};
// the room, the strip behind the entry wall where the camera may start, and (once a panel is blown out) the panel hole and the space outside the hull
ROOM.spaces=()=>{const S=[[0,LX,0,H,-HZ,HZ],[-3.5,0,0,H,-HZ,HZ]];for(const p of panels)if(p.st==='breach')S.push([p.P.x,p.P.x+p.P.w,0,p.P.h,-HZ-.5,-HZ+.01],[-30,LX+30,-30,40,-80,-HZ-.5]);return S};
ROOM.robotIds=LY.robotIds();

// ---------- atmosphere (engine 06b, FRAMEWORK 6c): Ceiling Run's values — light blue-white haze, slow mist, distance blur + camera-turn motion blur, chromatic aberration ----------
setupAtmos({fog:[0xa8c2d4,.009],mist:{x:[0,LX],y:[.4,H-.6],z:[-HZ+.8,HZ-.8]},dof:{near:25.5,far:30.5,lead:20.5,maxPx:3.15,mb:.42,mbMax:11.2,ca:4.2}});

// ---------- sound (FRAMEWORK 6d): Orlin's recorded set, Ceiling Run's SFX.use block with its names and gains (its intro voice-over left out) ----------
// Not in the set, still synthesised (engine 04_sfx.js): whoosh (grenade throw; rendered for remaking in sounds/wrong-wall_new/), clank (grenade pickup) and boom (hull breach),
// the same synth as Gravity Step's 18_patch_panel_clank / 17_hull_rupture_boom (sounds/gravity-step_new/); loops hum, wind / rumble (venting).
const HEAR={hero:true,near:3,far:20,min:.05};
SFX.use({shot:['01_rifle_shot_1',.34],laser:['02_robot_laser',.75],slam:['03_robot_landing_slam',1.3],die:['04_robot_death',.17,{hero:true,near:5,far:30,min:.05}],land:['05_hero_dive_roll_land',.3],
 stepLight:['06_footstep_walk',.11],'stepLight:run':['07_footstep_run',.23],step:['08_footstep_heavy',.25],blast:['09_barrel_explosion',2.0],button:['10_button_console',.32],crack:['11_hull_panel_crack',.2],'grav:up':['13_field_on_ceiling_up',.62],'grav:down':['14_field_on_walls_down',.65],
 door:['12_door_shutter_motor',.16],seal:['15_breach_seal',.9],zap:['16_electric_strip_zap',2.0,HEAR],alarm:['L2_alarm',6]});

// test hook (Playwright): move a draggable exactly as Edit layout does
window.__ww={move:(g,x,z)=>moveTo(g,x,z),binG,tgG,hoodG,ped,warn:()=>$('editwarn').textContent,LY,WP};
