// ===== ROOM · Ceiling Run (CHIBA R1 · Room 4 · Plate 04 · owner John Han) =====
// Coordinates: x west→east 0..48 (A / loading door at x 0, B / extraction at x 48), z north −6 … south +6, y up 0..9.
// Plate mapping: plate y (0 = south wall … 12 = north wall) → z = 6 − y. Plate heights are y here.
// The player is ship-down (1 g, −Z) for the whole room; only the enemy lanes (ceiling slab, side-wall strips) have local fields.
// LAYOUT AS DATA: every plate number lives in layout.json next to this file (named as in the brief: C1…C6, S, F, E, P1…P3, A, B, R1…R20).
// This file only builds from it. Beats name places (route points in layout.json, e.g. 'c2_peek' = 'C2.W s1.3'), never coordinates,
// so a new plate revision = edit layout.json → python build.py ceiling-run → python tools/check_room.py ceiling-run.
const LD=LAYOUT, LX=LY.X, HZ=LY.HZ, HY=LY.HY;
// doors A / B on the end walls (plate: 3 m hatches at y 6..9)
const DOORS=Object.fromEntries(Object.entries(LD.doors).map(([n,d])=>[n,{x:d.wall==='W'?0:LX,z:LY.z(d.y+d.w/2),w:d.w,label:d.label}]));
const DZ=DOORS.A.z, DZB=DOORS.B.z;
// F (fake floor; only the centre inside the rim drops) and the service channel + ramp slot (not on the plate)
const FR=LY.rect(LD.F), RIM=LD.F.rim;
const HOLE={x0:FR.x0+RIM,x1:FR.x1-RIM,z0:FR.z0+RIM,z1:FR.z1-RIM}, SLOT={x0:FR.x1-RIM,x1:FR.x1-RIM+LD.ramp.len,z0:LY.z(LD.ramp.y+LD.ramp.d),z1:LY.z(LD.ramp.y)}, PITY=-LD.ramp.pit;
const HW=HOLE.x1-HOLE.x0, HCX=(HOLE.x0+HOLE.x1)/2, SCX=(SLOT.x0+SLOT.x1)/2, SCZ=(SLOT.z0+SLOT.z1)/2, SLEN=SLOT.x1-SLOT.x0;
// electric strip E
const ER=LY.rect(LD.E);
// enemy fields: ceiling slab + side-wall strips
const CF=LY.rect(LD.fields.ceiling), WFN=LD.fields.N, WFS=LD.fields.S;
// hull panels P1–P3 (wall, x from A, 3 × 3 m) with their barrels; a panel with a shutter has a real opening in the wall behind it
const PANELS=Object.entries(LD.panels).map(([name,p])=>({name,...p,cx:p.x+p.w/2,side:LY.wallSign(p.wall)}));
// named anchors for position specs (covers and S are added where they are built, so they follow Edit layout)
LY.def('A',()=>({cx:DOORS.A.x,cz:DOORS.A.z}));LY.def('B',()=>({cx:DOORS.B.x,cz:DOORS.B.z}));
LY.def('F',()=>({cx:FR.cx,cz:FR.cz,hw:FR.w/2,hd:FR.d/2,parts:{pit:()=>V(FR.cx,PITY,FR.cz)}}));
LY.def('ramp',()=>({cx:SCX,cz:SCZ,hw:SLEN/2,hd:(SLOT.z1-SLOT.z0)/2,parts:{low:()=>V(SLOT.x0,PITY,SCZ),top:()=>V(SLOT.x1,0,SCZ)}}));
LY.def('E',()=>({cx:ER.cx,cz:ER.cz,hw:ER.w/2,hd:ER.d/2}));
for(const p of PANELS)LY.def(p.name,()=>({cx:p.cx,cz:p.side*HZ,hw:p.w/2}));
const WP=n=>LY.route(n), pose=(n,yaw)=>()=>[...WP(n).toArray(),yaw];   // beats: WP('c2_peek') → live point; st.p: pose('c2_peek',yE)
// ---------- image textures (Framework/textures; each falls back to the procedural look when missing) ----------
// Names used: 'floor_industrial' 'floor_grate_variant' 'floor_cable_channel_variant' 'floor_service_spine_variant' 'walls_industrial'
// 'cover_crate_yellow_lid' 'cover_crate_orange_lid' 'floor_cracked_unstable_panel' 'floor_electrified_texture' 'electrode_sci_fi_texture'
// 'barrel_explosive_red' 'wall_cracked_exposed_panel' 'door_upward_sci_fi' 'doorframe_industrial' 'vent_open_deep_robot_entrance'
// wall variety: 'walls_variant_01_vertical_panels' 'walls_variant_02_horizontal_service' 'walls_variant_03_conduit_spine'
const TW=4;   // metres per walls_industrial tile (2 × 2 panels)
const SURF={ns:1.05,rk:1.5};   // walls, floor, electrodes: normal 0.7 → 1.05 and roughness contrast ×1.5 (Orlin: +50 %)
const wallMat=(w,h,u0,v0,dark,name='walls_industrial')=>texMat(name,{rep:[w/TW,h/TW],off:[u0/TW,v0/TW],color:dark?0x5d666c:0xffffff,...SURF,mat:{side:THREE.DoubleSide}})||(dark?null:matWall);
// a wall piece built from 4 m wide strips on the world grid; each strip is the base wall or one of the three variants (fixed pseudo-random pick)
const WVAR=['walls_industrial','walls_industrial','walls_variant_01_vertical_panels','walls_industrial','walls_variant_02_horizontal_service','walls_variant_03_conduit_spine'];
function wallPiece(w,h,x,y,z,ry,u0,v0,seed=0){const g=new THREE.Group();room.add(g);const dir=V(1,0,0).applyAxisAngle(V(0,1,0),ry);
 if(!TEX_AVAIL.walls_industrial){room.remove(g);return plane(w,h,matWall,x,y,z,0,ry)}
 let a=0;while(a<w-1e-6){const u=u0+a,cell=Math.floor(u/TW+1e-6),b=Math.min(w,(cell+1)*TW-u0);const cw=b-a;
  const n=WVAR[Math.abs(cell*7+seed*13+3)%WVAR.length],name=TEX_AVAIL[n]?n:'walls_industrial';
  const c=V(x,y,z).addScaledVector(dir,-w/2+a+cw/2);plane(cw,h,wallMat(cw,h,u,v0,false,name),c.x,c.y,c.z,0,ry,g);a=b}
 return g}
const decalOff=m=>{if(m){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2}return m};
scene.add(new THREE.HemisphereLight(0xa9bccb,0x232a30,1.6));
const key=new THREE.DirectionalLight(0xfff1dd,1.35); key.position.set(LX/2+6,26,14); key.target.position.set(LX/2,0,0);
key.castShadow=true; key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera,{left:-(LX/2+6),right:LX/2+6,top:HZ+10,bottom:-(HZ+10),near:1,far:90}); key.shadow.bias=-0.0006;
scene.add(key,key.target);
for(let i=0;i<4;i++){const f=new THREE.PointLight(0x9fd2ff,34,24,1.5);f.position.set(LX*(2*i+1)/8,HY-2,0);scene.add(f)}   // four fills along the room

// ---------- floor with two openings: the fake-floor collapse hole (F) and the ramp slot back to the fight ----------
{const sh=new THREE.Shape();sh.moveTo(0,HZ);sh.lineTo(LX,HZ);sh.lineTo(LX,-HZ);sh.lineTo(0,-HZ);sh.lineTo(0,HZ);
 for(const h of [HOLE,SLOT]){const p=new THREE.Path();p.moveTo(h.x0,-h.z0);p.lineTo(h.x0,-h.z1);p.lineTo(h.x1,-h.z1);p.lineTo(h.x1,-h.z0);p.lineTo(h.x0,-h.z0);sh.holes.push(p)}
 const t=gridTex('#3a454e','#5b6b77',[1/6,1/6]);const m=new THREE.Mesh(new THREE.ShapeGeometry(sh),texMat('floor_industrial',{rep:[1/3,1/3],...SURF})||M(0xffffff,{map:t}));m.rotation.x=-Math.PI/2;m.receiveShadow=true;room.add(m)}
// floor variety: single 3 × 3 m variant tiles on the 3 m grid, plus a cable channel run along the north side (kept off F, E, the slot and the door marks)
for(const [n,i,j] of LD.decor.floorTiles){   // layout.json decor.floorTiles: [texture, column from A, row from the north wall]
 const mt=decalOff(texMat(n,SURF));if(mt)plane(3,3,mt,i*3+1.5,.003,-HZ+j*3+1.5,-Math.PI/2)}
// service channel under F + ramp up through the slot (only the cracked centre breaks; the rim stays walkable)
const chanM=M(0x20282e,{side:THREE.DoubleSide});
{const CL=SLOT.z1-HOLE.z0,D=-PITY;   // channel: from F's hole south to the slot, then east up the ramp
 plane(HW,CL,wallMat(HW,CL,0,0,true)||matDeck,HCX,PITY,(HOLE.z0+SLOT.z1)/2,-Math.PI/2);   // channel floor: the darkened ceiling texture
 plane(CL,D,chanM,HOLE.x0,PITY/2,(HOLE.z0+SLOT.z1)/2,0,Math.PI/2);plane(HW,D,chanM,HCX,PITY/2,HOLE.z0);plane(SLOT.z0-HOLE.z0,D,chanM,HOLE.x1,PITY/2,(HOLE.z0+SLOT.z0)/2,0,Math.PI/2);
 plane(SLEN,D,chanM,SCX,PITY/2,SLOT.z0);plane(SLOT.x1-HOLE.x0,D,chanM,(HOLE.x0+SLOT.x1)/2,PITY/2,SLOT.z1);
 plane(HW,SLOT.z1-HOLE.z1,chanM,HCX,-.02,(HOLE.z1+SLOT.z1)/2,Math.PI/2)}   // tunnel roof under the solid floor
{const g=new THREE.Group(),L=Math.hypot(SLEN,-PITY),RW=SLOT.z1-SLOT.z0;g.position.set(SCX,PITY/2,SCZ);g.rotation.z=Math.atan2(-PITY,SLEN);room.add(g);
 const rm=texMat('ramp_industrial',{rep:[L/1.4,1],...SURF});   // grip bars turned across the slope, one 1.4 m tile per 1.4 m of ramp
 if(rm){for(const t of [rm.map,rm.normalMap,rm.roughnessMap])if(t){t.center.set(.5,.5);t.rotation=Math.PI/2}plane(L,RW,rm,0,0,0,-Math.PI/2,0,g)}
 else{plane(L,RW,matDeck,0,0,0,-Math.PI/2,0,g);for(let i=1;i<8;i++)box(.06,.04,RW-.1,M(0xf2b01e),-L/2+i*L/8,.02,0,g)}}
stripe(SCX,SLOT.z0-.1,SLEN,.14).rotation.z=0;stripe(SCX,SLOT.z1+.1,SLEN,.14).rotation.z=0;decal('RAMP ↑','#e0a23c',SCX,.02,SLOT.z0-.65,.5);
// F panel: sandy rim (walkable) + cracked centre tile that drops
const sandM=M(0xbdac86,{roughness:.9});
for(const [x0,x1,z0,z1] of [[FR.x0,FR.x1,FR.z0,HOLE.z0],[FR.x0,FR.x1,HOLE.z1,FR.z1],[FR.x0,HOLE.x0,HOLE.z0,HOLE.z1],[HOLE.x1,FR.x1,HOLE.z0,HOLE.z1]])plane(x1-x0,z1-z0,decalOff(texMat('floor_cracked_unstable_panel',{rep:[(x1-x0)/FR.w,(z1-z0)/FR.d],off:[(x0-FR.x0)/FR.w,(FR.z1-z1)/FR.d]}))||sandM,(x0+x1)/2,.008,(z0+z1)/2,-Math.PI/2);   // one texture across the whole 3 × 3 m F
const crackTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#b09c74';g.fillRect(0,0,w,h);g.strokeStyle='#4a3d28';g.lineWidth=5;g.strokeRect(4,4,w-8,h-8);g.lineWidth=4;g.beginPath();
 for(const [a,b] of [[[128,128],[30,40]],[[128,128],[230,60]],[[128,128],[200,230]],[[128,128],[40,210]],[[80,90],[20,120]],[[180,170],[250,150]]]){g.moveTo(...a);g.lineTo(...b)}g.stroke()});
// the cracked centre (60 % of the texture) is four triangular pieces split along the X crack; they break apart when stepped on
const FT_C=V(FR.cx,.01,FR.cz),FT_H=HW/2-.01;
const fTileM=texMat('floor_cracked_unstable_panel',{rep:[HW/FR.w/(2*FT_H),HW/FR.w/(2*FT_H)],off:[.5,.5]})||M(0xffffff,{map:crackTex,roughness:.9});   // cap UVs are shape metres → texture crop .2..8
const fPieces=[[-1,1,1,1],[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1]].map(([ax,ay,bx,by])=>{const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(ax*FT_H,ay*FT_H);sh.lineTo(bx*FT_H,by*FT_H);sh.lineTo(0,0);
 const g=new THREE.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:false});g.translate(0,0,-.08);g.rotateX(-Math.PI/2);   // top cap at y 0, shape y → −z
 const m=new THREE.Mesh(g,fTileM);m.castShadow=m.receiveShadow=true;room.add(m);m.userData.dir=V((ax+bx)/2,0,-(ay+by)/2).normalize();return m});
function resetTile(){for(const m of fPieces){m.position.copy(FT_C);m.rotation.set(0,0,0)}}
resetTile();
const fTile=fPieces[0];   // minimap: the hole shows open once the pieces have dropped
async function breakTile(){const t0=simT;for(const [i,m] of fPieces.entries()){const d=m.userData.dir,rx=(Math.random()-.5)*1.6,rz=(Math.random()-.5)*1.6,dl=i*.05;
  tween(.75+dl,k=>{const q=Math.max(0,k*(.75+dl)-dl)/.75;m.position.set(FT_C.x+d.x*q*.35,FT_C.y-q*q*2.35,FT_C.z+d.z*q*.35);m.rotation.set(rx*q,0,rz*q)}).catch(()=>{})}
 for(let i=0;i<5;i++)puff(FT_C.clone().add(V((Math.random()-.5)*1.4,0,(Math.random()-.5)*1.4)));spark(FT_C.clone(),0xd9c9a0,14,2.5)}
if(!TEX_AVAIL.floor_cracked_unstable_panel)decal('F','#7a6440',FR.cx,.02,FR.z0+.32,.35);

// ---------- walls, ceiling, doors ----------
const wp=(w,h,x,y,z,ry)=>wallPiece(w,h,x,y,z,ry,ry?-(x+w/2):x-w/2,y-h/2,ry?1:0);
// side walls: full-height pieces, with an opening (above it a short piece) behind every panel that has a shutter (P2 south, P3 north)
function sideWall(wall){const z=LY.wallSign(wall)*HZ,ry=wall==='N'?0:Math.PI,out=[];let x=0;
 for(const p of PANELS.filter(p=>p.wall===wall&&p.shutter).sort((a,b)=>a.x-b.x)){if(p.x>x)out.push(wp(p.x-x,HY,(x+p.x)/2,HY/2,z,ry));out.push(wp(p.w,HY-p.h,p.cx,p.h+(HY-p.h)/2,z,ry));x=p.x+p.w}
 if(x<LX)out.push(wp(LX-x,HY,(x+LX)/2,HY/2,z,ry));return out}
const wallN=sideWall('N'), wallS=sideWall('S');
const endW=(x,ry,dz)=>{const a=HZ+dz-1.65,b=HZ-dz-1.65,c=HY-3.55,sd=x?2:3;wallPiece(a,HY,x,HY/2,-HZ+a/2,ry,0,0,sd);wallPiece(b,HY,x,HY/2,HZ-b/2,ry,8,0,sd);wallPiece(3.3,c,x,3.55+c/2,dz,ry,4.4,3.55,sd)};
endW(0,Math.PI/2,DZ);endW(LX,-Math.PI/2,DZB);
const dA=door(DOORS.A.x+.05,0,DZ,Math.PI/2,DOORS.A.label), dB=door(DOORS.B.x-.05,0,DZB,-Math.PI/2,DOORS.B.label);
// textured doors: leaf = centre square of door_upward_sci_fi; frame = doorframe_industrial with its opening cut out (alpha), replacing the teal posts
{const leafM=texMat('door_upward_sci_fi',{rep:[.66,1],off:[.17,0]});
 const cut=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#000';g.fillRect(.14*w,.18*h,.72*w,h)});
 const frM=texMat('doorframe_industrial',{mat:{alphaMap:cut,alphaTest:.5,side:THREE.DoubleSide}});
 for(const d of [dA,dB]){if(leafM)d.leaf.material=leafM;
  if(frM){d.g.children.slice(0,3).forEach(c=>c.visible=false);const W_=3.3/.72,H_=3.4/.82;plane(W_,H_,frM,0,H_/2,.2,0,0,d.g);d.g.children[4].position.y=H_+.45}}}
// short dark lock corridors behind A and B
for(const [x,dz] of [[-3,DZ],[LX+3,DZB]]){plane(6,3.3,matDeck,x,0,dz,-Math.PI/2);plane(6,3.4,chanM,x,1.7,dz-1.65);plane(6,3.4,chanM,x,1.7,dz+1.65);plane(6,3.3,chanM,x,3.4,dz,Math.PI/2)}
plane(3.3,3.4,chanM,-6,1.7,DZ,0,Math.PI/2);plane(3.3,3.4,chanM,LX+6,1.7,DZB,0,-Math.PI/2);
const ceilM=M(0xffffff,{map:gridTex('#2a333b','#3b4852',[8,2]),side:THREE.DoubleSide});
const ceil=plane(LX,HZ*2,wallMat(LX,HZ*2,0,0,true)||ceilM,LX/2,HY,0,Math.PI/2);   // ceiling: the wall texture, darker
decal(DOORS.A.label,'#38e1e6',DOORS.A.x+2,.02,DZ,.6);decal(DOORS.B.label,'#38e1e6',DOORS.B.x-2,.02,DZB,.6);
// extraction beacon over B: visible from the start; amber = locked, green = open
const beaconL=new THREE.PointLight(0xffb627,14,14,1.6);beaconL.position.set(LX-.8,4.4,DZB);scene.add(beaconL);
const beaconM=M(0xffb627,{emissive:0xffb627,emissiveIntensity:1.4});const beacon=box(.5,.5,.5,beaconM,LX-.3,4.3,DZB);
const bLock=sprite('EXTRACTION · LOCKED','#ffb627',LX-.6,5.4,DZB,.75), bOpen=sprite('EXTRACTION OPEN','#38d9c0',LX-.6,5.4,DZB,.75);
function setExit(open){bLock.visible=!open;bOpen.visible=open;beaconM.color.set(open?0x38d9c0:0xffb627);beaconM.emissive.set(open?0x38d9c0:0xffb627);beaconL.color.set(open?0x38d9c0:0xffb627)}
// space outside the hull (seen through a breached panel)
{const g=new THREE.BufferGeometry(),sp=[];for(let i=0;i<1400;i++){const v=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(220);sp.push(v.x+LX/2,v.y,v.z+40)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xcfe8ff,size:1.4,sizeAttenuation:false})))}

// ---------- local enemy fields (violet): ceiling slab x 15..33 (plate y 3..9) and side-wall strips x 9..39 ----------
const VIOL=0xa98bff, FIELDV=[];
function fieldBox(x0,x1,y0,y1,z0,z1,dir){const w=x1-x0,h=y1-y0,d=z1-z0;
 const m=box(w,h,d,new THREE.MeshBasicMaterial({color:VIOL,transparent:true,opacity:.05,depthWrite:false,side:THREE.DoubleSide}),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.castShadow=m.receiveShadow=false;
 const e=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:VIOL,transparent:true,opacity:.35}));m.add(e);
 const N=90,g=new THREE.BufferGeometry(),pos=new Float32Array(N*3);for(let i=0;i<N;i++)pos.set([x0+Math.random()*w,y0+Math.random()*h,z0+Math.random()*d],i*3);
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));const pts=new THREE.Points(g,new THREE.PointsMaterial({color:VIOL,size:.07,transparent:true,opacity:.5,depthWrite:false}));scene.add(pts);
 const f={m,e,pts,dir,lim:[x0,x1,y0,y1,z0,z1]};FIELDV.push(f);return f}
const FC=fieldBox(CF.x0,CF.x1,HY-.52,HY-.05,CF.z0,CF.z1,V(0,1,0));   // 80 % thinner than the first pass (was 6.6..8.95)
const FWN=fieldBox(WFN.x0,WFN.x1,.05,HY-.05,-HZ+.05,-HZ+.3,V(0,0,-1)), FWS=fieldBox(WFS.x0,WFS.x1,.05,HY-.05,HZ-.3,HZ-.05,V(0,0,1));   // 0.25 m deep (was 1.25)
// arrows: offsets from each field's west end (they move with the field)
const ceilArrows=[];for(const dx of [2,6,10,14,17])for(const dz of [-1.8,1.8])ceilArrows.push(sprite('↑','#b9a0ff',CF.x0+dx,HY-.9,CF.cz+dz,.7));
const wallArrows=[...[3,9,15,21,27].map(dx=>sprite('←','#b9a0ff',WFN.x0+dx,4.2,-HZ+.55,.6)),...[1.8,5.8].map(dx=>sprite('→','#b9a0ff',WFS.x0+dx,4.2,HZ-.55,.6))];
{const t=(txt,x,y,z,ry)=>{const m=plane(4,1,new THREE.MeshBasicMaterial({map:labelTex(txt,'#b9a0ff'),transparent:true,depthWrite:false}),x,y,z,0,ry);return m};
 FWN.lab=t('WALL FIELD',(WFN.x0+WFN.x1)/2,HY-1.4,-HZ+.03,0);FWS.lab=t('WALL FIELD',(WFS.x0+WFS.x1)/2,HY-1.4,HZ-.03,Math.PI);
 FC.lab=plane(5,1.25,new THREE.MeshBasicMaterial({map:labelTex('CEILING FIELD ↑','#b9a0ff'),transparent:true,depthWrite:false}),CF.cx,HY-.03,CF.cz,Math.PI/2);}
// fields stay hidden until their big callout (CEILING FIELD / WALL FIELDS) fires, then pulse slowly
function setFields(c,w){const pl=.55+.45*Math.sin(simT*1.8);
 for(const [f,on] of [[FC,c],[FWN,w],[FWS,w]]){f.m.visible=f.pts.visible=on;if(f.lab)f.lab.visible=on;if(on){f.m.material.opacity=.14*pl;f.e.material.opacity=.9*pl;f.pts.material.opacity=.85*pl}}
 ceilArrows.forEach(a=>{a.visible=c;a.material.opacity=pl});wallArrows.forEach(a=>{a.visible=w;a.material.opacity=pl})}

// ---------- three barrel / hull-panel pairs (3 × 3 m), beside the side-wall spawn lanes ----------
const rustTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#7d4430';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle=`rgba(${40+Math.random()*60|0},${20+Math.random()*30|0},10,.25)`;g.fillRect(Math.random()*w,Math.random()*h,6,6)}
 g.strokeStyle='#2b1d18';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);g.strokeStyle='#c0392b';g.lineWidth=7;g.beginPath();g.moveTo(60,230);g.lineTo(140,120);g.lineTo(110,95);g.lineTo(200,20);g.stroke()});
const HULLP=PANELS.map(P_=>{const x=P_.cx,side=P_.side,z=side*HZ,g=new THREE.Group();g.position.set(x,P_.h/2,z-side*.07);g.rotation.y=side>0?Math.PI:0;room.add(g);
 box(P_.w,P_.h,.12,texMat('wall_cracked_exposed_panel')||M(0xffffff,{map:rustTex}),0,0,0,g);sprite(P_.name,'#e07a5a',0,1.9,.25,.4,g);
 const b=new THREE.Group();b.position.set(x,0,z-side*P_.barrel);room.add(b);
 const bSide=texMat('barrel_explosive_red',{rep:[.71,.86],off:[0,.09]});   // atlas: side left, top cap upper right, bottom cap lower right
 if(bSide){const cyl=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,1.15,28),[bSide,texMat('barrel_explosive_red',{rep:[.26,.39],off:[.72,.555]}),texMat('barrel_explosive_red',{rep:[.26,.39],off:[.72,.125]})]);
  cyl.position.y=.575;cyl.castShadow=true;b.add(cyl)}
 else{const cyl=new THREE.Mesh(new THREE.CylinderGeometry(.4,.4,1,18),M(0xb64d2f,{metalness:.3,roughness:.5}));cyl.position.y=.5;cyl.castShadow=true;b.add(cyl);
 for(const y of [.15,.85]){const r=new THREE.Mesh(new THREE.TorusGeometry(.405,.035,6,18),M(0x3a2a22));r.rotation.x=Math.PI/2;r.position.y=y;b.add(r)}}
 sprite('!','#ffb627',0,1.45,0,.45,b);return {g,b,x,z,side,home:g.position.clone(),name:P_.name,w:P_.w,h:P_.h,shutter:!!P_.shutter}});
const PIX=Object.fromEntries(HULLP.map((H,i)=>[H.name,i])), P2=HULLP[PIX.P2];   // panel name → index (W.ventI, SHUT)
// emergency shutters behind P2 and P3, hidden outside the wall until they drop
const SHUT=HULLP.map(H=>H.shutter?box(H.w+.2,H.h+.2,.16,texMat('door_downward_gray',{rep:[.8,1],off:[.1,0]})||M(0x5d6870,{metalness:.5,roughness:.45}),H.x,H.h+1.9,H.side*(HZ+.14)):null);
const SHUT_UP=i=>HULLP[i].h+1.9, SHUT_DOWN=i=>HULLP[i].h/2;   // shutter parked above the opening (outside the wall) / dropped over it
function setHull(i,st){const H=HULLP[i];H.g.visible=st==='ok';H.b.visible=st==='ok';H.g.position.copy(H.home);H.g.rotation.set(0,H.side>0?Math.PI:0,0);if(SHUT[i])SHUT[i].position.y=st==='sealed'?SHUT_DOWN(i):SHUT_UP(i)}
const barrelPt=n=>{const b=HULLP[PIX[n]].b.position;return V(b.x,.6,b.z)};

// ---------- electric strip E (plate x 23..26.6, y 3..4) with coil ----------
const E0=ER.x0,E1=ER.x1,EZ0=ER.z0,EZ1=ER.z1;
const eTexM=texMat('floor_electrified_texture',{rep:[1,.36],off:[0,.32],mat:{emissive:0xffffff,emissiveIntensity:.15}});   // middle band with the arcs
if(eTexM){eTexM.emissiveMap=TEX('floor_electrified_texture',{rep:[1,.36],off:[0,.32]});plane(E1-E0+.4,EZ1-EZ0+.4,decalOff(eTexM),(E0+E1)/2,.012,(EZ0+EZ1)/2,-Math.PI/2)}
else box(E1-E0+.4,.04,EZ1-EZ0+.4,M(0x15191c),(E0+E1)/2,.02,(EZ0+EZ1)/2);
stripe((E0+E1)/2,EZ0-.25,E1-E0+.4,.12).rotation.z=0;stripe((E0+E1)/2,EZ1+.25,E1-E0+.4,.12).rotation.z=0;
const zigM=M(0x2a3a44,{emissive:0x7fe9ff,emissiveIntensity:.2}),zig=[];
{const pts=[[E0,EZ1],[E0+(E1-E0)/3,EZ0],[E0+2*(E1-E0)/3,EZ1],[E1,EZ0]];for(let i=0;i<3;i++){const a=V(pts[i][0],.07,pts[i][1]),b=V(pts[i+1][0],.07,pts[i+1][1]);const L=a.distanceTo(b);
 const m=box(L,.05,.12,zigM,(a.x+b.x)/2,.07,(a.z+b.z)/2);m.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);m.visible=!eTexM;zig.push({a,b})}}
const coilTex=texMat('electrode_sci_fi_texture',{rep:[2,1],...SURF,mat:{emissive:0xffffff,emissiveIntensity:.3}});   // full tileable coil, wrapped twice round the post
if(coilTex)coilTex.emissiveMap=TEX('electrode_sci_fi_texture',{rep:[2,1]});
const coilM=coilTex||M(0x3b4952,{emissive:0x7fe9ff,emissiveIntensity:.1,metalness:.6});
const COILS=[V(E0+.25,0,EZ0-.55),V(E1-.25,0,EZ0-.55)];   // between the strip and the island, clear of the crossing line
for(const c of COILS){if(coilTex){const capM=M(0x2f3a42,{metalness:.7,roughness:.4});const p=new THREE.Mesh(new THREE.CylinderGeometry(.26,.26,1.6,28),[coilM,capM,capM]);
  p.position.set(c.x,.8,c.z);p.castShadow=true;room.add(p);continue}
 const p=new THREE.Mesh(new THREE.CylinderGeometry(.14,.2,1.5,12),coilM);p.position.set(c.x,.75,c.z);p.castShadow=true;room.add(p);
 for(let k=0;k<4;k++){const r=new THREE.Mesh(new THREE.TorusGeometry(.2,.04,6,16),coilM);r.rotation.x=Math.PI/2;r.position.set(c.x,.5+k*.28,c.z);room.add(r)}}
decal('E','#7fe9ff',(E0+E1)/2,.06,EZ1+.75,.35);
const eLight=new THREE.PointLight(0x7fe9ff,0,8,1.5);eLight.position.set((E0+E1)/2,1.2,(EZ0+EZ1)/2);scene.add(eLight);
const E_PER=3.6,E_BUZZ=.6,E_ARC=1.6;   // per cycle: buzz 0.6 s → discharge 1.0 s → quiet 2.0 s
const ePhase=()=>(((simT-(W.eT0||0))%E_PER)+E_PER)%E_PER;
// atmosphere (engine 06b): light blue-white haze, 46 slow mist banks drifting east, depth-of-field from max(25.5 m, hero + 20.5 m) + camera-turn motion blur (+40 %)
setupAtmos({fog:[0xa8c2d4,.009],mist:{n:46,x:[0,LX],y:[.4,6.9],z:[-HZ+.8,HZ-.8]},dof:{near:25.5,far:30.5,lead:20.5,maxPx:3.15,mb:.42,mbMax:11.2,ca:4.2}});   // ca: chromatic aberration, 4.2 px at the corners (1080p; +40 %)
// recorded sounds from Framework/sounds/ceiling-run_current (Orlin, Dec 9). Gains match each file's loudness to the synth it replaces;
// loops (alarm) keep their state-driven volume and the gain scales the file. Not listed here = still synthesised (hum, suction wind/rumble).
const HEAR={hero:true,near:3,far:20,min:.05};   // E strip: full within 3 m of the hero, fading out by 20 m (robot deaths: 5 → 30 m)
SFX.use({shot:['01_rifle_shot_1',.34],laser:['02_robot_laser',.75],slam:['03_robot_landing_slam',1.3],die:['04_robot_death',.17,{hero:true,near:5,far:30,min:.05}],land:['05_hero_dive_roll_land',.3],
 stepLight:['06_footstep_walk',.11],'stepLight:run':['07_footstep_run',.23],step:['08_footstep_heavy',.25],blast:['09_barrel_explosion',2.0],button:['10_button_console',.32],crack:['11_hull_panel_crack',.2],'grav:up':['13_field_on_ceiling_up',.62],'grav:down':['14_field_on_walls_down',.65],
 door:['12_door_shutter_motor',.16],seal:['15_breach_seal',.9],zap:['16_electric_strip_zap',2.0,HEAR],alarm:['L2_alarm',6],vo_intro:['Intro_voice',.7]});   // vo_intro: Orlin's intro voice-over (beat 1, before she moves)
// breakable hull panels P1–P3: small yellow electric sparks pop out at a random spot on the intact panel every now and then
function panelSparks(dt){for(const H of HULLP){if(!H.g.visible)continue;H.st=(H.st??Math.random())-dt;if(H.st>0)continue;H.st=.25+Math.random()*.9;
 const p=H.g.localToWorld(V((Math.random()-.5)*2.7,(Math.random()-.5)*2.7,.1));spark(p,0xffd23a,5+Math.floor(Math.random()*6),1.6+Math.random()*1.6);
 const q=p.clone().add(V((Math.random()-.5)*.35,(Math.random()-.5)*.35,(Math.random()-.5)*.1));let a=p;for(let i=1;i<=3;i++){const b=V().lerpVectors(p,q,i/3).add(V((Math.random()-.5)*.06,(Math.random()-.5)*.06,0));beam(a,b,0xffe066,.012,.07);a=b}}}
function arcBolt(a,b){let p=a.clone();const n=6;for(let i=1;i<=n;i++){const q=V().lerpVectors(a,b,i/n);if(i<n)q.add(V((Math.random()-.5)*.35,(Math.random()-.5)*.35,(Math.random()-.5)*.35));beam(p,q,0x9fe8ff,.025,.11);p=q}}

// ---------- draggable layout: six covers (plate: 2.7 × 1.4 × 2.1 m, alternating) + salvage S behind the middle island ----------
const SKIN={yellow:'cover_crate_yellow_lid',orange:'cover_crate_orange_lid'};   // checkerboard: right side C1 Y / C5 O, left side C2 O / C4 Y / C6 O, island C3 Y
const COV={};
const coverG=Object.entries(LD.covers).map(([name,c],i)=>{const r=LY.rect(c),x=r.cx,z=r.cz,g=new THREE.Group();g.position.set(x,0,z);room.add(g);
 const cn=SKIN[c.skin]||SKIN.orange,cs=texMat(cn);
 if(cs){const top=texMat(cn,{rep:[1,.2],off:[0,.79]});box(r.w,c.h,r.d,[cs,cs,top,matDark,cs,cs],0,c.h/2,0,g)}   // sides: crate front; top: the lid strip
 else{box(r.w,c.h,r.d,matCover,0,c.h/2,0,g);box(r.w+.02,.1,r.d+.02,M(0xf2b01e),0,c.h,0,g);box(r.w+.02,.1,r.d+.02,M(0x2b343b),0,.05,0,g)}
 sprite(c.label||name,'#9fb0ba',0,c.h+.45,0,.4,g);
 g.userData={kind:'cover',i,w:r.w,d:r.d,h:c.h,home:[x,z],name:c.title||'Cover '+name,id:name};COV[name]=g;
 LY.def(name,()=>({cx:g.position.x,cz:g.position.z,hw:r.w/2,hd:r.d/2}));return g});
const S_HOME=LY.rect(LD.S);   // layout.json: S sits 1.6 m north of (behind) the middle island C3
const crateG=new THREE.Group();crateG.position.set(S_HOME.cx,0,S_HOME.cz);room.add(crateG);
const salM=texMat('salvage_crate_blue',{...SURF});if(salM){salM.emissive=new THREE.Color(0x0d2b66);salM.emissiveIntensity=.25}   // ChatGPT-made texture (Dec 10), a faint blue glow keeps the optional chest readable
const crateBox=box(S_HOME.w,LD.S.h,S_HOME.d,salM||M(0x2f6fc4,{emissive:0x0d2b66,emissiveIntensity:.6}),0,.28,0,crateG);
const crateLab=sprite('S · optional','#e0a23c',0,1.0,0,.4,crateG);
crateG.userData={kind:'crate',i:0,w:S_HOME.w,d:S_HOME.d,h:LD.S.h,home:[S_HOME.cx,S_HOME.cz],name:'Salvage S (optional chest)',id:'S'};
LY.def('S',()=>({cx:crateG.position.x,cz:crateG.position.z,hw:S_HOME.w/2,hd:S_HOME.d/2}));

// ---------- robots: 20 slots across three waves. kind f = floor, c = ceiling (local up-field), n/s = north/south wall strip ----------
// layout.json robots: R1…R20 with wave and surface (floor / ceiling: plate x, y · N / S wall: x, height h); optional "at" spec instead of x/y
const RKOF={floor:'f',ceiling:'c',N:'n',S:'s'};
// zone robots (layout.json "zones", FRAMEWORK 10c point 6) never land on F, E, the ramp slot or in a door lock (covers are automatic)
LY.keepOut=()=>[[FR.x0,FR.x1,FR.z0,FR.z1],[E0-.6,E1+.6,EZ0-.3,EZ1+.3],[SLOT.x0-.2,SLOT.x1,SLOT.z0-.2,SLOT.z1],[DOORS.A.x,DOORS.A.x+3,DZ-1.7,DZ+1.7],[DOORS.B.x-3,DOORS.B.x,DZB-1.7,DZB+1.7]];
const RPOS=LY.robotPos(.03);   // [x,y,z,yaw] per robot; zone robots get their spot here and again after Edit layout
const RDEF=RPOS.map((p,i)=>[RKOF[LY.robotSurface(i)],p[0],p[1],p[2]]);
const RKIND=RDEF.map(d=>d[0]);
const WAVE_OF=LD.robots.map(d=>d.wave), BUDGET=[0,...LD.waveBudget];
const RIX=Object.fromEntries(LD.robots.map((d,i)=>[d.id,i]));
// robots by name: rb('R7') → robot · ids('R1-R5','R7') → indices (for st.dead / wait / gone)
const ids=(...a)=>a.flatMap(s=>{const m=/^R(\d+)-R(\d+)$/.exec(s);if(m){const o=[];for(let i=+m[1];i<=+m[2];i++)o.push(RIX['R'+i]);return o}
 if(!(s in RIX))throw new Error('unknown robot '+s);return [RIX[s]]}), rb=id=>robots[RIX[id]];
const UPV={f:V(0,1,0),c:V(0,-1,0),n:V(0,0,1),s:V(0,0,-1)};
// hatches (ceiling hatch above every floor and ceiling spawn, wall hatch for wall units), warning lamps, boot silhouettes
const bootTex=canvasTex(128,128,(g,w,h)=>{g.shadowColor='#b9a0ff';g.shadowBlur=14;g.fillStyle='rgba(185,160,255,.95)';
 for(const x of [38,90]){g.beginPath();g.ellipse(x,44,15,24,0,0,7);g.fill();g.beginPath();g.ellipse(x,96,13,16,0,0,7);g.fill();g.fillRect(x-10,50,20,40)}});
const lampM=()=>M(0x5a1a14,{emissive:0xff3b30,emissiveIntensity:0});
const hatchAt=(o,k,x,y,z)=>{const g=o.g;if(k==='f'||k==='c'){g.position.set(x,HY-.01,z);g.rotation.x=Math.PI/2}else{g.position.set(x,y,z);if(k==='s')g.rotation.y=Math.PI}
 if(o.boot){o.boot.position.set(x,y,z).addScaledVector(UPV[k],.03);o.boot.lookAt(V(x,y,z).add(UPV[k]))}};
const HATCH=RDEF.map(([k,x,y,z],i)=>{const n=UPV[k],o={};const g=new THREE.Group();room.add(g);o.g=g;
 if(k==='f'||k==='c'){g.position.set(x,HY-.01,z);g.rotation.x=Math.PI/2}else{g.position.set(x,y,z);if(k==='s')g.rotation.y=Math.PI}
 const vm=texMat('vent_open_deep_robot_entrance',(k==='f'||k==='c')?{color:0x5d666c}:{});   // ceiling hatches darkened like the ceiling
 if(vm)plane(1.8,1.8,decalOff(vm),0,0,.01,0,0,g);
 else{plane(1.5,1.5,M(0x0d1114),0,0,0,0,0,g);const fr=M(0xe0a23c);box(1.7,.08,.04,fr,0,.8,.01,g);box(1.7,.08,.04,fr,0,-.8,.01,g);box(.08,1.7,.04,fr,.8,0,.01,g);box(.08,1.7,.04,fr,-.8,0,.01,g)}
 o.lamp=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),lampM());o.lamp.position.set(1.05,.85,.06);g.add(o.lamp);
 if(k!=='f'){o.boot=plane(1.6,1.6,new THREE.MeshBasicMaterial({map:bootTex,transparent:true,depthWrite:false,side:THREE.DoubleSide}),0,0,0);o.boot.position.set(x,y,z).addScaledVector(n,.03);
  o.boot.lookAt(V(x,y,z).add(n));o.boot.visible=false}
 return o});

function orientRobot(r,dt,inst){const n=UPV[RKIND[r.idx]];let f=girl.pos.clone().add(V(0,1,0)).sub(r.root.position);f.addScaledVector(n,-f.dot(n));
 if(f.lengthSq()<1e-4)f=V(1,0,0);f.normalize();const off=r.cur===r.acts.rshoot?SHOOT_OFF:IDLE_OFF;f.applyAxisAngle(n,-off);
 const x=V().crossVectors(n,f),m=new THREE.Matrix4().makeBasis(x,n,f),q=new THREE.Quaternion().setFromRotationMatrix(m);
 if(inst||!r.q)r.q=q;else r.q.slerp(q,Math.min(1,dt*4));r.root.quaternion.copy(r.q)}
// ceiling and wall units come out of their own hatch, feet-first onto their surface
async function emerge(r){const n=UPV[RKIND[r.idx]],home=V(...r.home.slice(0,3)),from=home.clone().addScaledVector(n,-2.4);
 r.root.visible=true;r.state='dropping';r.anim('ridle',{fade:0});r.root.position.copy(from);orientRobot(r,0,true);SFX.door();
 await tween(.8,k=>{r.root.position.lerpVectors(from,home,ease(k))});r.root.position.copy(home);
 r.anim('rland',{once:true,fade:.04});W.pulse=.15;SFX.slam(home);landFX(home,n);
 spark(home.clone().addScaledVector(n,.2),0xc8b0ff,16,3);
 await wait(r.acts.rland.getClip().duration*.85);if(r.state==='dropping'){r.anim('ridle',{fade:.35});r.state='alive'}}
async function emergeWave(order){const all=[];for(const i of order){all.push(RKIND[i]==='f'?dropRobot(robots[i]):emerge(robots[i]));await wait(.6+Math.random()*.3)}await Promise.all(all)}
const spawn=(...names)=>{emergeWave(ids(...names)).catch(()=>{})};
function setTele(...names){W.tele=new Set(ids(...names))}

// ---------- hero combat helpers ----------
const aimPt=r=>{r.root.updateMatrixWorld(true);return r.world('Spine2')};
// crouched at a cover edge (Crouch Rapid Fire) or standing; the spine pitches toward ceiling / wall targets
async function fireAt(r,{shots=6,crouch=true,kill=true}={}){while(r.state==='waiting'||r.state==='dropping')await wait(.1);if(r.state!=='alive')return;
 await face(girl,r.root.position,.25);girl.anim(crouch?'crouchfire':'fire',{fade:.15});
 const t=aimPt(r),h=crouch?1.0:1.45,ap=clamp(Math.atan2(t.y-h,Math.hypot(t.x-girl.pos.x,t.z-girl.pos.z)),-.2,1.0),a0=W.aimP;await tween(.18,k=>W.aimP=lerp(a0,ap,k));
 for(let i=0;i<shots;i++){const m=V();muzzle.getWorldPosition(m);const tg=aimPt(r).add(V((Math.random()-.5)*(kill?.35:2.2),(Math.random()-.5)*(kill?.35:1.6),(Math.random()-.5)*(kill?.35:2.2)));
  beam(m,tg,0xffd27a,.03,.08);SFX.shot(girl.pos);spark(tg,0xffc04d,6,2.5);if(i===0&&kill)hitReact(r);await wait(.13)}
 if(kill&&r.state==='alive')robotDead(r);tween(.3,k=>W.aimP=lerp(ap,0,k)).catch(()=>{});girl.anim(crouch?'crouchidle':'idle',{fade:.25})}
async function fireAtPoint(p,shots=4){await face(girl,p,.25);girl.anim('fire',{fade:.15});
 for(let i=0;i<shots;i++){const m=V();muzzle.getWorldPosition(m);beam(m,p,0xffd27a,.03,.08);SFX.shot(girl.pos);spark(p,0xffc04d,6,2.5);await wait(.13)}}
// health uses the hold-bar panel directly: holdBar() would set W.hold, which drives the engine's repair tone (a constant pitch-shifting drone)
function setHP(v){W.hp=clamp(v,0,1);W.hold=null;$('bart').textContent='Health';$('bar').style.display='block';$('bf').style.width=(W.hp*100)+'%'}
async function takeHit(r,dmg=.18){if(r.state!=='alive')return;r.fireT=3;robotShoot(r,true);await wait(SHOT_AT+.03);setHP(W.hp-dmg);girl.anim('hit',{once:true,fade:.08});W.pulse=.12;await wait(.75)}
async function pickCrate(){await face(girl,crateG.position,.25);const dur=girl.acts.pickup.getClip().duration;girl.anim('pickup',{once:true,fade:.2});await wait(dur*.4375);
 crateG.visible=false;SFX.seal();await wait(dur*.5625*.8)}
async function untilQuiet(){while(ePhase()<E_BUZZ||ePhase()>=E_ARC)await wait(.05);while(ePhase()<E_ARC)await wait(.03)}

// ---------- wave status (engine status panel) ----------
Object.assign(W,{wave:0,waveT:90,hp:1,aimP:0,tele:new Set(),ceilOn:false,wallOn:false,suck:0});
const T_RATE=2.5, T_MIN=6;   // display clock runs compressed; it never reaches 0 by itself (the last beat finishes the final window)
function setWave(n,t=90){W.wave=n;W.waveT=t}
const fmt=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function waveHud(){const e=$('press');e.style.display='block';const alive=robots.filter(r=>r.root.visible&&(r.state==='alive'||r.state==='dropping')).length;
 let txt,col;
 if(W.wave===-1){txt='DEAD · waves cancelled · encounter resets';col='var(--red)'}
 else if(W.wave===0){txt='Survival: 3 waves × 90 s · max 6 alive';col='var(--ink)'}
 else if(W.wave<=3){const dep=robots.filter((r,i)=>WAVE_OF[i]===W.wave&&r.state!=='waiting').length;
  txt=`WAVE ${W.wave} / 3 · ${fmt(W.waveT)} left (compressed) · ${alive} alive · max 6 · deployed ${dep} of ${BUDGET[W.wave]}`;col='var(--amber)'}
 else{txt=`Final window over · reinforcements stopped · EXIT OPEN · ${alive} stragglers`;col='var(--green)'}
 $('pt').textContent=txt;$('pl').style.background=col}

// ---------- breach: suction toward an open panel (W.ventI = 1 for P2, 2 for P3; local, ~4 s) ----------
const VN=240,vGeo=new THREE.BufferGeometry(),vPos=new Float32Array(VN*3),vRt=[];
const vPts=new THREE.Points(vGeo,new THREE.PointsMaterial({color:0xd8e6ee,size:.14,map:puffTex,transparent:true,depthWrite:false}));vPts.visible=false;scene.add(vPts);
vGeo.setAttribute('position',new THREE.BufferAttribute(vPos,3));
function resetV(i){const H=HULLP[W.ventI??PIX.P2],sd=H.side,R_=Math.random;const s=V(clamp(H.x-7+R_()*14,.5,LX-.5),.3+R_()*5,sd*(HZ-.5-6.5*R_())),br=V(H.x+(R_()-.5)*2.4,.4+R_()*2.4,sd*(HZ+.1)),out=V(H.x+(R_()-.5)*6,1.5+(R_()-.5)*4,sd*(HZ+14));
 vRt[i]={r:[s,br,out],seg:0,k:0,sp:5+Math.random()*6};vPos.set([s.x,s.y,s.z],i*3)}
for(let i=0;i<VN;i++)resetV(i);
function updVent(dt){if(!vPts.visible)return;for(let i=0;i<VN;i++){const R=vRt[i],a=R.r[R.seg],b=R.r[R.seg+1];R.k+=dt*R.sp*W.suck/Math.max(a.distanceTo(b),.1);
 if(R.k>=1){R.seg++;R.k=0;if(R.seg>=R.r.length-1){resetV(i);continue}}const p=V().lerpVectors(R.r[R.seg],R.r[R.seg+1],R.k);vPos.set([p.x,p.y,p.z],i*3)}vGeo.attributes.position.needsUpdate=true}
function boomAt(p){explodeFX(p);SFX.blast(p);
 const l=new THREE.PointLight(0xff9a3a,90,16);l.position.copy(p).add(V(0,1,0));scene.add(l);tween(.8,k=>l.intensity=90*(1-k)*(1-k)).then(()=>scene.remove(l),()=>scene.remove(l))}
async function suckOut(r,delay,pn='P2'){const H=HULLP[PIX[pn]];await wait(delay);if(r.state==='gone')return;const wasDead=r.state==='dead';r.free=true;r.state='sucked';if(!wasDead)r.anim('rdie',{once:true,fade:.1});
 const a=r.root.position.clone(),b=V(H.x+(Math.random()-.5)*1.2,1.4,H.side*HZ),c=V(H.x+(Math.random()-.5)*5,1+Math.random()*3,H.side*(HZ+16));
 await tween(1.5,k=>{r.root.position.lerpVectors(a,b,k*k);r.root.rotateX(.07);r.root.rotateZ(.03)});
 await tween(1.3,k=>{r.root.position.lerpVectors(b,c,k);r.root.rotateX(.1);r.root.rotateY(.05)});r.root.visible=false;r.state='gone'}

// ---------- beats ----------
const ALL=LD.robots.map(d=>d.id);   // every robot, by id
const doorTo=(d,open,inst)=>{const y=open?4.6:1.5;if(inst||W.silent){d.leaf.position.y=y;return Promise.resolve()}SFX.door();const y0=d.leaf.position.y;return tween(1,k=>d.leaf.position.y=lerp(y0,y,ease(k)))};
// route 'b_run' (layout.json): on the straight line from C5's far side to door B, clear of C6: beat 8 ends here mid-run
const RUN_=(pts,speed=3.8)=>walk(girl,pts,{anim:'run',speed});
const crouch=()=>girl.anim('crouchidle',{fade:.25});
const yE=Math.PI/2, yW=-Math.PI/2;
async function blowPanel(pn,sub){const i=PIX[pn],H=HULLP[i],bp=V(H.b.position.x,.6,H.b.position.z);boomAt(bp);H.b.visible=false;
 flash('HULL BREACH · LOCAL',sub,'#ff3b30');W.ventI=i;for(let k=0;k<VN;k++)resetV(k);W.suck=1;W.shake=.05;W.alarm=true;vPts.visible=true;
 const g0=H.g.position.clone();tween(1.4,k=>{H.g.position.set(g0.x,g0.y+k*.5,g0.z+H.side*k*9);H.g.rotation.x=-H.side*k*2.4}).then(()=>H.g.visible=false).catch(()=>{})}
async function sealPanel(pn){const i=PIX[pn];SFX.seal();await tween(1.2,k=>SHUT[i].position.y=lerp(SHUT_UP(i),SHUT_DOWN(i),ease(k)));W.suck=0;W.shake=0;W.alarm=false;vPts.visible=false}
// room shots (engine SHOTS has run, cover, cover_left, low, look_up, tight, overhead)
Object.assign(SHOTS,{
 brace_p3:{back:3,up:2,side:-3,look:4,ly:1},              // brace south of C5, looking past its east end at P3
 brace_p2:{back:2,up:2,side:-2,look:2,ly:1},              // same spot, turned toward P2 so the pull-out reads
 tight_wall:{back:2.2,up:2.0,side:-4.2,look:.9,ly:1.0},   // C4 sits 1.6 m off the north wall: low and close so the hero stays in frame
});
const BEATS=[
{t:'Enter: wave 1 drops into the floor lanes',s:'A · wave 1',st:{g:1,p:pose('start',yE),anim:'idle',wait:ids(...ALL),wave:0},
 run:async()=>{shot('run');say('One straight 48 m freight passage from loading door A to extraction B. The exit beacon stays visible. Player gravity stays 1 g ship-down for the whole room.');
  SFX.voice('vo_intro').catch(()=>{});   // intro voice-over: plain background clip, nothing waits for it
  await wait(1.6);setWave(1,90);W.combat=true;W.alarm=true;flash('WAVE 1 / 3','90 s window · floor robots','#ffb627');spawn('R1','R2','R3');
  say('Survival, not a kill quota: three 90 s windows. Robots drop in trios through the ceiling hatches; at most six are alive at once.');
  await RUN_([WP('w1_step'),WP('c1_peek')]);W.alarm=false;crouch();await wait(.6)}},
{t:'Advance between alternating cover',s:'floor fight',st:{g:1,p:pose('c1_peek',yE),anim:'crouchidle',combat:true,wait:ids('R4-R20'),wave:1,wt:82},
 run:async()=>{shot('cover');say('Crouched at the edge of C1 she trades fire with the floor lane.');
  await fireAt(rb('R2'));await fireAt(rb('R1'));say('Losses are replaced from the wave budget (6): the next trio drops while she moves.');spawn('R4','R5','R6');
  shot('run');await RUN_([WP('c1_c2_run')]);await roll(girl,WP('c2_roll_to'));await RUN_([WP('c2_peek')],3);crouch();
  shot('cover');await fireAt(rb('R3'));await takeHit(rb('R5'));say('Staying in one place gets punished: keep moving, keep changing cover.');crouch();
  await fireAt(rb('R4'));await fireAt(rb('R5'))}},
{t:'Wave 2: attacks move to the ceiling',s:'ceiling',st:{g:1,p:pose('c2_peek',yE),anim:'crouchidle',combat:true,dead:ids('R1-R5'),wait:ids('R7-R20'),wave:1,wt:42,hp:.82},
 run:async()=>{shot('run');setTele('R7','R8','R9');W.alarm=true;
  say('Telegraph: warning lights around the ceiling hatches, violet arrows in the ceiling field and boot silhouettes where the units will stand.');await wait(2.6);
  setWave(2,90);W.ceilOn=true;W.alarm=false;SFX.grav(true);flash('CEILING FIELD ↑','enemy lane only · player stays ship-down','#a98bff');spawn('R7','R8','R9');
  shot('look_up');await wait(1.2);say('Ceiling units stand on a local upward field: the shots now come from above.');setTele();
  await takeHit(rb('R7'),.18);crouch();await fireAt(rb('R7'));await fireAt(rb('R6'));spawn('R10');
  say('C2 no longer covers her from above. The middle island blocks one angle, never both: she breaks for it.');
  shot('run');await RUN_([WP('c2_out'),WP('to_island'),WP('c3_peek')]);crouch();await wait(.4)}},
{t:'Optional: salvage S behind the island',s:'S · optional',st:{g:1,p:pose('c3_peek',yE),anim:'crouchidle',combat:true,dead:ids('R1-R7'),wait:ids('R11-R20'),wave:2,wt:64,hp:.64,ceilOn:true},
 run:async()=>{shot('look_up');say('OPTIONAL. Salvage S sits behind the island, open to the ceiling lane: a combat risk, not a puzzle or exit requirement.');
  await fireAt(rb('R8'));shot('run');await RUN_([WP('s_pick')],2.6);await pickCrate();
  say('Taken: regular scrap + 1 good scrap. Chests and score never gate the exit.');setTele('R12');spawn('R11');await wait(.9);spawn('R12');await wait(.6);setTele();crouch();await wait(.6)}},
{t:'Electric strip: cross in the quiet interval',s:'E · hazard',st:{g:1,p:pose('s_pick',yE),anim:'pickup',animEnd:true,combat:true,dead:ids('R1-R8'),wait:ids('R13-R20'),wave:2,wt:41,hp:.64,ceilOn:true,crateGone:true},
 run:async()=>{shot('run');say('Electric strip E in the middle cover lane: a buzzing strip and a flashing coil announce every discharge.');
  await RUN_([WP('c3_w_north'),WP('c3_w_south')],3);crouch();
  shot('cover');await fireAt(rb('R11'));await fireAt(rb('R10'));
  say('She waits for the discharge to end and crosses in the quiet gap. The far side of the island is the safe alternative route.');
  await face(girl,WP('e_look'),.3);await untilQuiet();shot('run');await RUN_([WP('e_west'),WP('e_east'),WP('past_e')],4.6);girl.anim('idle',{fade:.2})}},
{t:'Wave 3: flankers on the side walls',s:'walls',st:{g:1,p:pose('past_e',yE),anim:'idle',combat:true,dead:ids('R1-R8','R10','R11'),wait:ids('R13-R20'),wave:2,wt:11,hp:.64,ceilOn:true,crateGone:true},
 run:async()=>{shot('run');setTele('R13','R14','R16');W.alarm=true;say('Wave 3 telegraph: silhouettes on both side walls, arriving behind the ceiling ones rather than all at once.');await wait(2.3);
  setWave(3,90);W.wallOn=true;W.alarm=false;SFX.grav(false);flash('WALL FIELDS ⟷','flankers on the side walls · local ±Y','#a98bff');
  (async()=>{await emerge(rb('R13'));await wait(.5);await emerge(rb('R14'));await wait(.5);await emerge(rb('R16'))})().catch(()=>{});
  await wait(1.0);say('North wall, south wall and ceiling: in the open she is exposed to several firing angles at once.');setTele();await takeHit(rb('R13'),.18);
  await roll(girl,WP('c4_roll_to'));await RUN_([WP('c4_nw'),WP('c4_peek')],3);crouch();   // round C4's west end, not through it
  say('Behind C4 the south wall and the floor are blocked. She takes the north-wall flanker first; the others will have to wait.');shot('low',rb('R13'),{tilt:false});camSnap=true;await face(girl,rb('R13').root.position,.25);   // shot aimed at R13: the camera cuts straight to its spot behind her, whichever way she is turned (no swing through C4)   // cut, don't swing through C4; low, on the floor behind her in the 1.6 m gap between C4 and the north wall
  await fireAt(rb('R13'));spawn('R17');await wait(.8)}},
{t:'Optional: shoot the barrel, vent one flank',s:'P2 breach · optional',note:'The brief says a breach briefly draws exposed robots and players outside, but not how it ends. Assumed here: an emergency shutter reseals P2 after about 4 s, so the room stays playable. To confirm with John Han.',
 st:{g:1,p:pose('c4_peek',yE),anim:'crouchidle',combat:true,dead:ids('R1-R8','R10','R11','R13'),wait:ids('R15','R18','R19','R20'),wave:3,wt:66,hp:.46,ceilOn:true,wallOn:true,crateGone:true},
 run:async()=>{shot('cover_left',{side:-1.8});say('OPTIONAL. Barrel P2 sits beside the south-wall spawn lane, with several units exposed near it.');
  await RUN_([WP('c4_nw'),WP('c4_lean')],2.6);   // round C4's west end
  await fireAtPoint(barrelPt('P2'),4);   // restored Dec 10 (an earlier edit had left this shot inside a comment)
  blowPanel('P2','panel P2 open · exposed units pulled out');
  suckOut(rb('R11'),1.3).catch(()=>{});suckOut(rb('R17'),1.7).catch(()=>{});suckOut(rb('R14'),2.1).catch(()=>{});suckOut(rb('R6'),2.5).catch(()=>{});suckOut(rb('R16'),2.9).catch(()=>{});suckOut(rb('R9'),3.3).catch(()=>{});
  girl.anim('idle',{fade:.3});await wait(2.0);   // hold on the barrel: the blast and the panel opening read before she runs for cover   // the two wrecks nearest P2 go out too
  await RUN_([WP('c4_nw'),WP('c4_peek')],3.4);shot('brace_p2');girl.anim('brace',{fade:.15});await face(girl,LY.pt('P2'),.2);const a=girl.pos.clone();await tween(1.6,k=>girl.pos.lerpVectors(a,a.clone().add(V(-.15,0,.12)),ease(k)));
  say('Only this flank vents: a local event, not Room 2\'s room-wide failure. Behind cover she holds on; the exposed robots go out.');await wait(3.0);
  await sealPanel('P2');
  say('The emergency shutter seals P2. The breach never gates extraction; P1 and P3 are still intact.');crouch();
  spawn('R18','R19');await wait(1.2);spawn('R15');await wait(.6)}},
{t:'P3 from C5, then run for B',s:'P3 · to B',st:{g:1,p:pose('c4_peek',yE),anim:'crouchidle',combat:true,dead:ids('R1-R11','R13'),gone:ids('R6','R9','R11','R14','R16','R17'),wait:ids('R20'),wave:3,wt:38,hp:.46,ceilOn:true,wallOn:true,crateGone:true,breach:'sealed'},
 run:async()=>{shot('run');say('She keeps moving toward B along the alternating cover.');
  await RUN_([WP('c4_ne'),WP('c5_approach'),WP('c5_peek')]);crouch();
  shot('cover',{ly:1.4});await fireAt(rb('R18'));await fireAt(rb('R19'));spawn('R20');
  say('OPTIONAL, again: a fresh robot drops right beside barrel P3. She works round to the far edge of C5 for a clear line to the barrel.');shot('run');
  await RUN_([WP('c5_sw'),WP('c5_s'),WP('c5_edge')],3.4);
  shot('cover_left');await fireAtPoint(barrelPt('P3'),4);
  blowPanel('P3','panel P3 open · exposed units and wrecks pulled out');
  suckOut(rb('R18'),1.3,'P3').catch(()=>{});suckOut(rb('R20'),1.7,'P3').catch(()=>{});suckOut(rb('R19'),2.2,'P3').catch(()=>{});
  await wait(1.0);await RUN_([WP('c5_brace')],3);   // 1 s on the opening P3, then into cover
  shot('brace_p3');girl.anim('brace',{fade:.15});await face(girl,LY.pt('P3'),.2);
  {const a=girl.pos.clone();await tween(1.6,k=>girl.pos.lerpVectors(a,a.clone().add(V(.1,0,-.15)),ease(k)))}
  say('C5 shelters her from the pull; the robot by the barrel and the two wrecks next to it go out through P3.');await wait(3.0);
  await sealPanel('P3');say('The shutter seals P3. Now she heads for B.');crouch();await wait(.6);
  shot('run');say('B stays locked until the final window ends: she runs for it as the last seconds tick out.');
  {const t0=W.waveT;tween(2.2,k=>W.waveT=lerp(t0,0,k)).catch(()=>{})}
  await RUN_([WP('c5_out'),WP('b_run')])}},   // ends mid-run; beat 9 (flow) carries straight on through the opening door
{t:'Extraction opens: leave alive',s:'exit',flow:true,note:'Timing compressed: the final window runs out while she is already running for B, so the door opens just as she reaches it and she goes straight through (no wait at B).',st:{g:1,p:pose('b_run',yE),anim:'run',combat:true,dead:ids('R1-R11','R13'),gone:ids('R6','R9','R11','R14','R16-R20'),wave:3,wt:.5,hp:.46,ceilOn:true,wallOn:true,crateGone:true,breach:'sealed',breach3:'sealed'},
 run:async()=>{shot('run');setWave(4);setExit(true);flash('EXTRACTION OPEN','final window over · reinforcements stop','#38d9c0');SFX.button();doorTo(dB,true).catch(()=>{});
  say('Reinforcements stop and B unlocks as she reaches it. Two robots are still alive: there is no kill quota, she only has to cross alive.');
  await RUN_([WP('b_door'),WP('b_out')],3.6);W.combat=false;girl.anim('idle',{fade:.3});
  say('Out through B at 1.0 g ship-down → safe room. Room complete.');await wait(1.2)}},
];

// ---------- failure case: cracked floor drop (local recovery) → caught in the open → death resets the encounter ----------
const FAIL_ST={g:1,p:pose('c2_peek',yE),anim:'crouchidle',combat:true,dead:ids('R1-R5','R7'),wait:ids('R9-R20'),wave:2,wt:80,hp:.82,ceilOn:true};
async function failPrelude(){setWorld(FAIL_ST);shot('run');say('Failure case. Under fire from the ceiling she cuts straight for the island, across the sandy F panel.');await wait(.8);
 await RUN_([WP('fail_cut'),WP('fail_step')],3.4);
 SFX.crack(girl.pos);breakTile();
 shot('overhead');girl.anim('fall',{fade:.08});const a=girl.pos.clone(),b=WP('fail_land');await tween(.62,k=>{girl.pos.lerpVectors(a,b,k);girl.pos.y=lerp(a.y,PITY,k*k)});
 girl.anim('land',{once:true,fade:.06});SFX.land();landDust(girl.pos);W.pulse=.2;flash('FLOOR GAVE WAY','cracked centre only · short drop','#ffb627');
 say('Only the cracked centre breaks: a short drop into the service channel, not a death pit. The rim of F stays walkable.');await wait(1.6);ROOM.camBounds.y[0]=-1.4;await face(girl,WP('fail_look'),.3);
 shot('tight');await RUN_([WP('pit_south'),WP('ramp_low'),WP('ramp_out')],2.6);ROOM.camBounds.y[0]=.8;shot('run');
 spawn('R9');say('The side ramp returns her to the fight — but now she is in the open, under the ceiling lane, with no cover between her and three angles.');girl.anim('idle',{fade:.2});
 await fireAt(rb('R8'),{crouch:false,kill:false,shots:4});await takeHit(rb('R8'),.2);await takeHit(rb('R6'),.2);await takeHit(rb('R9'),.2);
 await fireAt(rb('R6'),{crouch:false,kill:false,shots:3});await takeHit(rb('R8'),.25);
 W.combat=false;setHP(0);girl.anim('die',{once:true,fade:.12});girl.acts.die.time=1.0;W.wave=-1;flash('KILLED','death cancels the waves · encounter resets','#ff3b30');
 say('Death cancels all waves and resets the encounter: back to the preceding safe room. Earlier room completions stay intact.');await wait(3.4);
 setWorld(BEATS[0].st);shot('run');say('Fresh attempt: wave 1 again, full health, every robot back in its hatch.');await wait(1.0)}

// ---------- ROOM hooks ----------
const ROOM={
 size:{x:[0,LX],z:[-HZ,HZ]},
 camBounds:{x:[.4,LX-.4],z:[-HZ+.3,HZ-.3],y:[.8,HY-.5]},
 robots:RPOS,
 hideInFree:[ceil,...wallS],
 fail:{beat:0,prelude:failPrelude},
 gLabel:()=>'ship-down (−Z) · only enemy lanes have local fields',
 ready(){robots.forEach((r,i)=>r.idx=i)},
 apply(s){robots.forEach((r,i)=>{r.idx=i;r.free=false;r.q=null;r.root.scale.setScalar(1);if((s.wait||[]).includes(i)){r.state='waiting';r.root.visible=false}
   if(RKIND[i]!=='f'&&r.root.visible)orientRobot(r,0,true)});
  W.wave=s.wave||0;W.waveT=s.wt??90;setHP(s.hp??1);W.aimP=0;W.tele=new Set(s.tele||[]);W.ceilOn=!!s.ceilOn;W.wallOn=!!s.wallOn;W.suck=0;W.shake=0;W.eT0=simT;
  vPts.visible=false;setHull(PIX.P2,s.breach||'ok');setHull(PIX.P3,s.breach3||'ok');W.ventI=PIX.P2;crateG.visible=!s.crateGone;setExit(false);doorTo(dA,true,true);doorTo(dB,false,true);
  resetTile();ROOM.camBounds.y[0]=.8;waveHud()},
 tick(dt){
  // compressed wave clock
  if(W.wave>=1&&W.wave<=3&&W.waveT>T_MIN)W.waveT=Math.max(T_MIN,W.waveT-dt*T_RATE);waveHud();
  // ceiling / wall units: oriented on their own surface, facing the hero
  for(const r of robots){if(RKIND[r.idx]==='f'||!r.root.visible||r.free)continue;
   if(r.state==='alive'||r.state==='dropping')orientRobot(r,dt,false);else if(r.q)r.root.quaternion.copy(r.q);else orientRobot(r,0,true)}
  // aim pitch: bend the spine toward high targets
  if(W.aimP){for(const n of ['Spine','Spine1','Spine2']){const b=girl.bone(n);if(b)b.rotateX(-W.aimP/3)}}
  // telegraph: blinking lamps + pulsing boot silhouettes
  const bl=Math.floor(simT*4)%2===0;
  HATCH.forEach((h,i)=>{const r=robots[i];const on=W.tele.has(i)||(r&&r.state==='dropping');h.lamp.material.emissiveIntensity=on?(bl?2.2:.2):0;
   if(h.boot){h.boot.visible=W.tele.has(i);h.boot.material.opacity=.45+.45*Math.sin(simT*8)}});
  const tc=[...W.tele].some(i=>RKIND[i]==='c'),tw=[...W.tele].some(i=>RKIND[i]==='n'||RKIND[i]==='s');
  setFields(W.ceilOn,W.wallOn);
  for(const f of FIELDV){const a=f.pts.geometry.attributes.position,[x0,x1,y0,y1,z0,z1]=f.lim;for(let i=0;i<a.count;i++){
   if(f.dir.y){let y=a.getY(i)+dt*.8;if(y>y1)y=y0;a.setY(i,y)}else{let z=a.getZ(i)+f.dir.z*dt*.6;if(z<z0)z=z1;if(z>z1)z=z0;a.setZ(i,z)}}a.needsUpdate=true}
  // electric strip cycle
  const ph=ePhase(),buzz=ph<E_BUZZ,arc=ph>=E_BUZZ&&ph<E_ARC;
  zigM.emissive.set(arc?0xbff4ff:buzz?0xffb627:0x7fe9ff);zigM.emissiveIntensity=arc?2.2:buzz?(Math.floor(simT*14)%2?1.4:.3):.15;
  if(coilTex)coilM.emissiveIntensity=arc?1.6:buzz?(Math.floor(simT*10)%2?1.0:.35):.3;else coilM.emissiveIntensity=arc?2.0:buzz?(Math.floor(simT*10)%2?1.2:.1):.08;
  if(eTexM)eTexM.emissiveIntensity=arc?(1.4+Math.random()*.6):buzz?(Math.floor(simT*14)%2?.7:.15):.08;eLight.intensity=arc?(6+Math.random()*10):buzz?2:0;
  if(arc&&dt>0){W.arcT=(W.arcT||0)-dt;if(W.arcT<=0){W.arcT=.1;const z=zig[Math.floor(Math.random()*3)],c=COILS[Math.floor(Math.random()*2)];
   arcBolt(c.clone().add(V(0,1.5,0)),V().lerpVectors(z.a,z.b,Math.random()));if(Math.random()<.5)arcBolt(COILS[0].clone().add(V(0,1.45,0)),COILS[1].clone().add(V(0,1.45,0)))}
   if(!W.arcOn){W.arcOn=true;SFX.zap(eLight.position)}}else W.arcOn=false;
  if(dt>0)panelSparks(dt);updVent(dt)},
 drawMap(){rect(0,-HZ,LX,HZ,'#26323a','#5b6b77');
  rect(CF.x0,CF.z0,CF.x1,CF.z1,W.ceilOn?'rgba(169,139,255,.28)':'rgba(169,139,255,.10)');
  rect(WFN.x0,-HZ,WFN.x1,-HZ+1.3,W.wallOn?'rgba(169,139,255,.28)':'rgba(169,139,255,.10)');rect(WFS.x0,HZ-1.3,WFS.x1,HZ,W.wallOn?'rgba(169,139,255,.28)':'rgba(169,139,255,.10)');
  rect(FR.x0,FR.z0,FR.x1,FR.z1,'#8d7a55');rect(HOLE.x0,HOLE.z0,HOLE.x1,HOLE.z1,fTile.position.y<-.5?'#0d1114':'#b09c74');rect(SLOT.x0,SLOT.z0,SLOT.x1,SLOT.z1,'#0d1114');
  rect(E0,EZ0,E1,EZ1,ePhase()>=E_BUZZ&&ePhase()<E_ARC?'#bff4ff':'#2f6f80');
  coverG.forEach(g=>{const {x,z}=g.position,u=g.userData;rect(x-u.w/2,z-u.d/2,x+u.w/2,z+u.d/2,'#55626b')});
  HULLP.forEach((p,i)=>{mg.fillStyle=SHUT[i]&&!p.g.visible?(SHUT[i].position.y<2?'#8fa3ae':'#ff4d42'):'#a04a40';mg.fillRect(mx(p.x-p.w/2),mz(p.z)-4,mx(p.x+p.w/2)-mx(p.x-p.w/2),8);if(p.b.visible){mg.fillStyle='#ffb627';mg.fillRect(mx(p.b.position.x)-5,mz(p.b.position.z)-5,10,10)}});
  if(crateG.visible)dot(crateG.position.x,crateG.position.z,5,'#2f6fc4');
  {const a=DOORS.A.w/2,b=DOORS.B.w/2;mg.fillStyle=bOpen.visible?'#38d9c0':'#ffb627';mg.fillRect(mx(LX)-6,mz(DZB-b),6,mz(DZB+b)-mz(DZB-b));mg.fillStyle='#38e1e6';mg.fillRect(mx(0),mz(DZ-a),6,mz(DZ+a)-mz(DZ-a))}},
 mapLabels:[['A',DOORS.A.x+.6,DZ-1.9],['B',DOORS.B.x-1.4,DZB-1.9],['F',FR.x0+.2,FR.z1+.9],['E',E0+.6,EZ1+1.0],['S',S_HOME.cx-1.35,S_HOME.cz-.7],['CEILING ↑',CF.x0+4,CF.cz-.4],['WALL',WFN.x0+1,-HZ+2.4]],
 edit:{
  drags:()=>[...coverG,crateG],
  bounds:{x:[1.5,LX-1.5],z:[-HZ+.2,HZ-.2]},
  blockers:()=>[[FR.x0,FR.x1,FR.z0,FR.z1],[E0-.6,E1+.6,EZ0-.3,EZ1+.3],[SLOT.x0-.2,SLOT.x1,SLOT.z0-.2,SLOT.z1],[DOORS.A.x,DOORS.A.x+3,DZ-1.7,DZ+1.7],[DOORS.B.x-3,DOORS.B.x,DZB-1.7,DZB+1.7],
   ...HULLP.map(p=>[p.b.position.x-.5,p.b.position.x+.5,p.b.position.z-.5,p.b.position.z+.5])],
  onMoved:g=>{g.userData.helper.update();if(LD.zones){LY.placeRobots(RPOS);RPOS.forEach((p,i)=>{if(LD.robots[i].zone){RDEF[i][1]=p[0];RDEF[i][2]=p[1];RDEF[i][3]=p[2];hatchAt(HATCH[i],RDEF[i][0],p[0],p[1],p[2])}})}},   // zone robots and their hatches follow moved covers
  check(){const w=[],c=coverG.map(g=>g.position),s=crateG.position,inLane=p=>p.x>CF.x0&&p.x<CF.x1&&p.z>CF.z0&&p.z<CF.z1;
   for(let i=1;i<c.length;i++){const d=c[i].x-c[i-1].x;if(d>11)w.push(`${coverG[i-1].userData.id}→${coverG[i].userData.id}: ${d.toFixed(1)} m exposed run`)}
   if(s.distanceTo(COV.C3.position)>3.2)w.push('S is no longer behind the middle island');
   if(!inLane(s))w.push('S is outside the ceiling lane (brief: open to the ceiling lane)');
   const inC=c.filter(inLane).length;if(!inC)w.push('no cover under the ceiling lane');
   $('editwarn').textContent=w.length?'Check — '+w.join(' · '):''},
  copyHeader:'Ceiling Run layout (metres; x = west→east 0–48 from A, y = north→south −6…+6; heights fixed)',
 },
};
// tools/check_room.py: solid things the hero and the camera must not pass through, and shots must not cross (live: covers follow Edit layout)
ROOM.solids=()=>[...coverG.map(g=>{const u=g.userData,p=g.position;return {name:u.id,kind:'cover',box:[p.x-u.w/2,p.x+u.w/2,0,u.h,p.z-u.d/2,p.z+u.d/2]}}),
 ...(crateG.visible?[{name:'S',kind:'prop',box:[crateG.position.x-S_HOME.w/2,crateG.position.x+S_HOME.w/2,0,LD.S.h,crateG.position.z-S_HOME.d/2,crateG.position.z+S_HOME.d/2]}]:[]),
 ...COILS.map((c,i)=>({name:'E coil '+(i+1),kind:'prop',box:[c.x-.26,c.x+.26,0,1.6,c.z-.26,c.z+.26]})),
 ...HULLP.filter(H=>H.b.visible).map(H=>({name:'barrel '+H.name,kind:'target',box:[H.b.position.x-.36,H.b.position.x+.36,0,1.15,H.b.position.z-.36,H.b.position.z+.36]})),
 ...[['A',dA],['B',dB]].filter(([n,d])=>d.leaf.position.y<3).map(([n,d])=>{const b=new THREE.Box3().setFromObject(d.leaf);return {name:'door '+n,kind:'door',box:[b.min.x,b.max.x,b.min.y,b.max.y,b.min.z,b.max.z]}})];
ROOM.robotIds=LD.robots.map(d=>d.id);
// places the camera may be: the room, the channel under F + ramp slot, the lock corridors behind A and B
ROOM.spaces=()=>[[0,LX,0,HY,-HZ,HZ],[HOLE.x0,SLOT.x1,PITY,0,HOLE.z0,SLOT.z1],[-6,0,0,3.4,DZ-1.65,DZ+1.65],[LX,LX+6,0,3.4,DZB-1.65,DZB+1.65]];
window.__cr={dof:DOF,move:(g,x,z)=>moveTo(g,x,z),coverG,crateG,warn:()=>$('editwarn').textContent,LY,WP};
