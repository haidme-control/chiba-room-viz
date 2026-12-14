// ===== ROOM · Gravity Step (CHIBA R1 · Room 5 · Plate 05 · owner Guyllaume Demers) =====
// LAYOUT AS DATA (FRAMEWORK 10a): every number of the room lives in layout.json next to this file, named as in the brief / Plate 05
// (A, B, C1–C3, BTN, P1–P3, deck, baffle, HG, R, breach, EXD, catch, lift, R1–R6). This file only builds from it; beats name places
// (route points in layout.json) and robots (ids), never coordinates. New plate revision = edit layout.json → build → tools/check_room.py.
// World: x east 0..36 (A / IN on the west wall), z north −9 … south +9 (the breach wall is north), y up 0..15. Plate y → z = 9 − y.
const LD=LAYOUT, LX=LY.X, HZ=LY.HZ, HY=LY.HY;
const DOORS=Object.fromEntries(Object.entries(LD.doors).map(([n,d])=>[n,{x:d.wall==='W'?0:LX,z:LY.z(d.y+d.w/2),y:d.h||0,w:d.w,label:d.label}]));
LY.def('A',()=>({cx:DOORS.A.x,cz:DOORS.A.z,y:DOORS.A.y}));LY.def('B',()=>({cx:DOORS.B.x,cz:DOORS.B.z,y:DOORS.B.y}));
const WP=n=>LY.route(n), pose=(n,yaw)=>LY.pose(n,yaw), rb=id=>LY.rb(id), ids=(...a)=>LY.ids(...a);
const PT=s=>LY.pt(s);                                                   // a position spec → live point (faces, decals)
const rectY=(o,top)=>{const r=LY.rect(o);return {...r,top:top??o.top}};   // plate rectangle + its walking height (y from the south wall or yN from the north wall)
const ZL=(list,y)=>list.fromN?LY.zN(y):LY.z(y), ZO=o=>o.yN!=null?LY.zN(o.yN):LY.z(o.y);   // point lists / single points in either frame
const DECK=rectY(LD.deck), EXD=rectY(LD.EXD), CATCH=rectY(LD.catch), LIFT=LY.rect(LD.lift), LANE=LY.rect(LD.lane), RS=LY.rect(LD.R);
const BRK=LD.breach, BRX=BRK.x+BRK.w/2, BRY=BRK.h0+BRK.h/2;              // breach centre (x, height) on the north wall
LY.def('deck',()=>({cx:DECK.cx,cz:DECK.cz,hw:DECK.w/2,hd:DECK.d/2,y:DECK.top}));
LY.def('EXD',()=>({cx:EXD.cx,cz:EXD.cz,hw:EXD.w/2,hd:EXD.d/2,y:EXD.top}));
LY.def('catch',()=>({cx:CATCH.cx,cz:CATCH.cz,hw:CATCH.w/2,hd:CATCH.d/2,y:CATCH.top}));
LY.def('lift',()=>({cx:LIFT.cx,cz:LIFT.cz,hw:LIFT.w/2,hd:LIFT.d/2,y:CATCH.top}));
LY.def('R',()=>({cx:RS.cx,cz:RS.cz,hw:RS.w/2,hd:RS.d/2,y:DECK.top}));
LY.def('HG',()=>({cx:LD.HG.cx,cz:LD.HG.cyN!=null?LY.zN(LD.HG.cyN):LY.z(LD.HG.cy),y:DECK.top}));
LY.def('breach',()=>({cx:BRX,cz:-HZ,hw:BRK.w/2,y:DECK.top}));
const BAF=LD.baffle, BAFZ=ZO(BAF);
LY.def('baffle',()=>({cx:BAF.x+BAF.w/2,cz:BAFZ,hw:BAF.w/2,hd:BAF.t/2,y:DECK.top}));

// ---------- lights (follow the room size) ----------
scene.add(new THREE.HemisphereLight(0x9fb4c4,0x1a2026,1.1));
const key=new THREE.DirectionalLight(0xfff1dd,1.6); key.position.set(LX*5/6,2*HY,HZ+11); key.target.position.set(LX/2,0,-2);
key.castShadow=true; key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera,{left:-(LX/2+6),right:LX/2+6,top:HZ+7,bottom:-(HZ+7),near:1,far:90}); key.shadow.bias=-0.0006;
scene.add(key,key.target);
const fill=new THREE.PointLight(0x5fb6ff,40,40,1.6); fill.position.set(LX*2/9,HY-5,4); scene.add(fill);
const fill2=new THREE.PointLight(0x9ad1ff,50,36,1.6); fill2.position.set(BRX+2,HY-2,-3); scene.add(fill2);

// ---------- image textures (shared Framework/textures, FRAMEWORK 6b; each falls back to the procedural look) ----------
// Names used: 'floor_industrial' 'floor_grate_variant' 'floor_service_spine_variant' 'floor_cable_channel_variant' 'walls_industrial'
// 'walls_variant_01_vertical_panels' 'walls_variant_02_horizontal_service' 'walls_variant_03_conduit_spine' 'cover_crate_yellow_lid' 'cover_crate_orange_lid'
// 'salvage_crate_blue' 'wall_cracked_exposed_panel' 'barrel_explosive_red' 'door_upward_sci_fi' 'doorframe_industrial' 'electrode_sci_fi_texture'
// made by ChatGPT (Rooms Textures) on Dec 10: 'console_pedestal_button' 'repair_socket_teal' 'baffle_observation_shield' 'support_pillar_industrial'
const TW=4, SURF={ns:1.05,rk:1.5};   // as Ceiling Run: 4 m wall strips, normal strength 1.05, roughness contrast 1.5
const wallMat=(w,h,u0,v0,dark,name='walls_industrial')=>texMat(name,{rep:[w/TW,h/TW],off:[u0/TW,v0/TW],color:dark?0x5d666c:0xffffff,...SURF,mat:{side:THREE.DoubleSide}})||(dark?null:matWall);
const WVAR=['walls_industrial','walls_industrial','walls_variant_01_vertical_panels','walls_industrial','walls_variant_02_horizontal_service','walls_variant_03_conduit_spine'];
function wallPiece(w,h,x,y,z,ry,u0,v0,seed=0,fb=matWall){const g=new THREE.Group();room.add(g);const dir=V(1,0,0).applyAxisAngle(V(0,1,0),ry);
 if(!TEX_AVAIL.walls_industrial){room.remove(g);return plane(w,h,fb,x,y,z,0,ry)}
 let a=0;while(a<w-1e-6){const u=u0+a,cell=Math.floor(u/TW+1e-6),b=Math.min(w,(cell+1)*TW-u0);const cw=b-a;
  const n=WVAR[Math.abs(cell*7+seed*13+3)%WVAR.length],name=TEX_AVAIL[n]?n:'walls_industrial';
  const c=V(x,y,z).addScaledVector(dir,-w/2+a+cw/2);plane(cw,h,wallMat(cw,h,u,v0,false,name),c.x,c.y,c.z,0,ry,g);a=b}
 return g}
const decalOff=m=>{if(m){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2}return m};
// a deck / platform slab: grate on top, darkened wall strip on the sides
const slabMats=(w,d,t)=>{const top=texMat('floor_grate_variant',{rep:[w/3,d/3],...SURF}),sx=texMat('walls_industrial',{rep:[d/TW,t/TW],color:0x8a949b,...SURF}),sz=texMat('walls_industrial',{rep:[w/TW,t/TW],color:0x8a949b,...SURF});
 return top&&sx&&sz?[sx,sx,top,matDark,sz,sz]:null};
const legMat=(h)=>texMat('support_pillar_industrial',{rep:[.5,h/3],off:[.25,0],...SURF})||matDark;   // centre strip of the panel, one 3 m tile per 3 m of post

// ---------- room shell (layout.json room: 36 × 18 × 15) ----------
const tFloor=texMat('floor_industrial',{rep:[LX/3,2*HZ/3],...SURF});
const floor=plane(LX,2*HZ,tFloor||matFloor,LX/2,0,0,-Math.PI/2); if(!tFloor)floor.material.map.repeat.set(6,3);
for(const [n,i,j] of (LD.decor.floorTiles||[])){const mt=decalOff(texMat(n,SURF));if(mt)plane(3,3,mt,i*3+1.5,.003,-HZ+j*3+1.5,-Math.PI/2)}   // variant tiles on the 3 m grid
const ceil=plane(LX,2*HZ,wallMat(LX,2*HZ,0,0,true)||matDark,LX/2,HY,0,Math.PI/2);
const walls={};
walls.w=wallPiece(2*HZ,HY,0,HY/2,0,Math.PI/2,0,0,3,matWall.clone()); (walls.w.isMesh?[walls.w]:walls.w.children).forEach(m=>{m.material=m.material.clone();m.material.side=THREE.FrontSide});   // seen only from inside, so the camera can sit behind the entry
walls.e=wallPiece(2*HZ,HY,LX,HY/2,0,-Math.PI/2,0,0,2);
walls.s=wallPiece(LX,HY,LX/2,HY/2,HZ,Math.PI,0,0,1);
// north hull with the 6 × 6 m breach opening (plate: x 21..27, h 6..12)
const nw=new THREE.Group(); room.add(nw);
{const x0=BRK.x,x1=BRK.x+BRK.w,h0=BRK.h0,h1=BRK.h0+BRK.h;
 const wpN=(w,h,x,y)=>{const p=wallPiece(w,h,x,y,-HZ,0,x-w/2,y-h/2,0);room.remove(p);nw.add(p);return p};
 wpN(x0,HY,x0/2,HY/2);wpN(LX-x1,HY,(x1+LX)/2,HY/2);wpN(BRK.w,h0,BRX,h0/2);wpN(BRK.w,HY-h1,BRX,(h1+HY)/2)}
// doors: A (IN, open) on the west wall, B (OUT) on the east wall at +9
const dIn=door(DOORS.A.x+.05,DOORS.A.y,DOORS.A.z,Math.PI/2,DOORS.A.label); dIn.leaf.visible=!LD.doors.A.open;
const dOut=door(DOORS.B.x-.05,DOORS.B.y,DOORS.B.z,-Math.PI/2,DOORS.B.label);
{const leafM=texMat('door_upward_sci_fi',{rep:[.66,1],off:[.17,0]});   // textured doors as in Ceiling Run: leaf = centre square, frame with its opening cut out
 const cut=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#000';g.fillRect(.14*w,.18*h,.72*w,h)});
 const frM=texMat('doorframe_industrial',{mat:{alphaMap:cut,alphaTest:.5,side:THREE.DoubleSide}});
 for(const d of [dIn,dOut]){if(leafM)d.leaf.material=leafM;
  if(frM){d.g.children.slice(0,3).forEach(c=>c.visible=false);const W_=3.3/.72,H_=3.4/.82;plane(W_,H_,frM,0,H_/2,.2,0,0,d.g);d.g.children[4].position.y=H_+.45}}}
// entry collar: 3 m of ship-down, then the 2 g stripe across the path; floor labels
{const c=LD.collars.A;stripe(DOORS.A.x+c.len,DOORS.A.z,c.stripe.w,c.stripe.d).rotation.z=0}
const DEC=[];for(const [t,at,s,col] of LD.decor.decals){const p=PT(at);DEC.push(decal(t,col,p.x,p.y+(p.y?.03:.02),p.z,s,-Math.PI/2))}

// ---------- draggable layout: covers C1–C3, the deck button BTN, platforms P1–P3 (Edit layout drags these; height is locked) ----------
const SKIN={yellow:'cover_crate_yellow_lid',orange:'cover_crate_orange_lid'};
const coverG=Object.entries(LD.covers).map(([name,c],i)=>{const r=LY.rect(c),g=new THREE.Group();g.position.set(r.cx,0,r.cz);room.add(g);
 const cn=SKIN[c.skin]||SKIN.orange,cs=texMat(cn);
 if(cs){const top=texMat(cn,{rep:[1,.2],off:[0,.79]});box(r.w,c.h,r.d,[cs,cs,top,matDark,cs,cs],0,c.h/2,0,g)}   // sides: crate front; top: the lid strip
 else{box(r.w,c.h,r.d,matCover,0,c.h/2,0,g);box(r.w,.08,r.d+.02,M(0xf2b01e),0,c.h,0,g)}
 g.userData={kind:'cover',i,w:r.w,d:r.d,h:c.h,home:[r.cx,r.cz],name:c.title||'Cover '+name,id:name};
 LY.def(name,()=>({cx:g.position.x,cz:g.position.z,hw:r.w/2,hd:r.d/2}));return g});
// 2 g ⇄ 1 g pedestal (physical button at the foot of the platforms)
const BR=LY.rect(LD.BTN), ped=new THREE.Group(); ped.position.set(BR.cx,0,BR.cz); room.add(ped);
box(BR.w,LD.BTN.h,BR.d,texMat('console_pedestal_button',{...SURF})||M(0x3a3f44),0,LD.BTN.h/2,0,ped); const pBtn=box(.6,.18,.6,M(0xffb627,{emissive:0xff8a00,emissiveIntensity:.8}),0,LD.BTN.h+.09,0,ped);
sprite('2 g ⇄ 1 g','#ffb627',0,LD.BTN.h+1,0,.7,ped);ped.userData={kind:'button',i:0,w:BR.w,d:BR.d,h:LD.BTN.h,home:[BR.cx,BR.cz],name:LD.BTN.title,id:'BTN'};
LY.def('BTN',()=>({cx:ped.position.x,cz:ped.position.z,hw:BR.w/2,hd:BR.d/2}));
// platforms P1–P3: slab + post; the top is the anchor height, so 'P1 w0.2' is a landing spot on P1
const PL=LD.platforms, platG=[], PLAT_Y=[];
Object.entries(PL).filter(([n])=>/^P\d$/.test(n)).forEach(([name,p],i)=>{const r=LY.rect(p),y=p.top,g=new THREE.Group();g.position.set(r.cx,0,r.cz);room.add(g);PLAT_Y.push(y);
 box(r.w,PL.slab,r.d,slabMats(r.w,r.d,PL.slab)||matPlat,0,y-PL.slab/2,0,g);box(PL.post,y-PL.slab,PL.post,legMat(y-PL.slab),0,(y-PL.slab)/2,0,g);
 const trim=box(r.w+.02,.06,r.d+.02,M(0xf2b01e),0,y+.01,0,g);
 g.userData={kind:'plat',i,w:r.w,d:r.d,h:y,top:y,slab:PL.slab,home:[r.cx,r.cz],trim,name:'Platform '+name+' (+'+y+' m)',id:name};
 LY.def(name,()=>({cx:g.position.x,cz:g.position.z,hw:r.w/2,hd:r.d/2,y}));platG.push(g)});
// laser barrier in front of P1: two emitter posts and thin horizontal beams spanning the gap (lethal while 2 g holds)
const GT=LD.gate, gate=new THREE.Group();room.add(gate);const LASERS=[];
{const post=texMat('electrode_sci_fi_texture',{rep:[.25,1.5],...SURF})||M(0x2a2f35,{metalness:.6,roughness:.4}),tip=new THREE.MeshBasicMaterial({color:0xff2a1a}),hs=GT.span/2;
 for(const z of[-hs,hs]){box(.14,2.5,.14,post,0,0,z,gate);for(let k=0;k<GT.beams;k++)box(.18,.05,.18,tip,0,-.9+k*.3,z,gate)}
 for(let k=0;k<GT.beams;k++){const y=-.9+k*.3;
  const core=new THREE.Mesh(new THREE.BoxGeometry(.018,.018,GT.span),new THREE.MeshBasicMaterial({color:0xffd0c8,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  const glow=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,GT.span),new THREE.MeshBasicMaterial({color:0xff2a1a,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,depthWrite:false}));
  core.position.y=glow.position.y=y;gate.add(core,glow);LASERS.push({core,glow,ph:k*1.7})}
 const gl=new THREE.PointLight(0xff2a1a,6,4);gate.add(gl);LASERS.light=gl}
const GATE_P=platG[+GT.before.slice(1)-1];
function syncGate(){const p=GATE_P.position;gate.position.set(p.x-GT.w,GT.y,p.z)}
syncGate();
// optional chest S in the service pocket under P2 (rides with P2)
{const S=LD.S,host=platG[+S.on.slice(1)-1],salM=texMat('salvage_crate_blue',{...SURF});if(salM){salM.emissive=new THREE.Color(0x0d2b66);salM.emissiveIntensity=.25}
 box(S.w,S.h,S.d,salM||M(0x2f6fc4,{emissive:0x0d2b66,emissiveIntensity:.6}),S.e,S.h/2,S.s,host)}

// ---------- +6 m service deck, threshold, observation baffle, ½ g control, repair socket ----------
const legs=(D,h,which)=>{const L=D.legInset;for(const [x,z] of [[D.x0+L,D.z1-L],[D.x1-L,D.z1-L],[D.x0+L,D.z0+L],[D.x1-L,D.z0+L]])if(which!=='W'||x<D.cx)box(D.leg,h,D.leg,legMat(h),x,h/2,z)};
box(DECK.w,LD.deck.thick,DECK.d,slabMats(DECK.w,DECK.d,LD.deck.thick)||matDeck,DECK.cx,DECK.top-LD.deck.thick/2,DECK.cz); matDeck.map.repeat.set(1,1.3);
legs({...DECK,legInset:LD.deck.legInset,leg:LD.deck.leg},DECK.top-LD.deck.thick);
{const T=LD.deck.threshold,th=stripe(DECK.cx,DECK.z1-T.inset,DECK.w,T.d,DECK.top+.02);th.rotation.z=0;th.material.map.repeat.set(10,1)}   // service-deck threshold: along the deck's south edge
// baffle: stub (survives) + east half, slot jambs, top, glass, cyan cap; viewing slot between slot.from and slot.to above the deck
const BX0=BAF.x, BY0=DECK.top, SL=BAF.slot, SLH=SL.to-SL.from, TOPH=BAF.h-SL.to, bafFb=M(0x44525b);
// one shield texture across the whole baffle: each piece shows its own part of it (x0, y0 from the baffle's west end / the deck)
const bafM=(x0,w,y0,h)=>texMat('baffle_observation_shield',{rep:[w/BAF.w,h/BAF.h],off:[x0/BAF.w,y0/BAF.h],...SURF})||bafFb;
const bafStub=box(BAF.stub,SL.from,BAF.t,bafM(0,BAF.stub,0,SL.from),BX0+BAF.stub/2,BY0+SL.from/2,BAFZ); // lower-left stub: survives the rupture and holds the ½ g control
const glassM=new THREE.MeshStandardMaterial({color:0x9fe8ff,transparent:true,opacity:.14,roughness:.1,metalness:.2,depthWrite:false});
const bafPieces=[box(BAF.w-BAF.stub,SL.from,BAF.t,bafM(BAF.stub,BAF.w-BAF.stub,0,SL.from),BX0+BAF.stub+(BAF.w-BAF.stub)/2,BY0+SL.from/2,BAFZ),box(SL.side,SLH,BAF.t,bafM(0,SL.side,SL.from,SLH),BX0+SL.side/2,BY0+SL.from+SLH/2,BAFZ),box(SL.side,SLH,BAF.t,bafM(BAF.w-SL.side,SL.side,SL.from,SLH),BX0+BAF.w-SL.side/2,BY0+SL.from+SLH/2,BAFZ),box(BAF.w,TOPH,BAF.t,bafM(0,BAF.w,SL.to,TOPH),BX0+BAF.w/2,BY0+SL.to+TOPH/2,BAFZ),
 box(BAF.w-2*SL.side,SLH,.04,glassM,BX0+BAF.w/2,BY0+SL.from+SLH/2,BAFZ),box(BAF.w,BAF.cap,BAF.t+.02,M(0x38e1e6,{emissive:0x1fb6bb,emissiveIntensity:.4}),BX0+BAF.w/2,BY0+BAF.h+BAF.cap/2,BAFZ)];
bafPieces[4].castShadow=false;
bafPieces.forEach(b=>b.userData.home=b.position.clone());
// ½ g control (recessed) on the stub's north face, below the slot, so it can't be seen through it
const HGP=PT('HG'), hgBtn=box(LD.HG.w,LD.HG.w,.12,M(0x14343a,{emissive:0x38e1e6,emissiveIntensity:.15}),HGP.x,DECK.top+LD.HG.h,HGP.z);
const hgLab=sprite('½ g','#38e1e6',HGP.x,DECK.top+.5,HGP.z-.1,.4);
// repair socket R on the intact east jamb + the pressure-lock lamp above it
const sock=new THREE.Group(); sock.position.set(RS.cx,DECK.top,RS.cz); room.add(sock);
box(RS.w,LD.R.h,RS.d,texMat('repair_socket_teal',{rep:[.355,.977],off:[.322,.013],...SURF})||M(0x0f8f86),   /* the tall panel in the middle of the image */0,LD.R.h/2,0,sock); box(.3,.3,.3,M(0x38e1e6,{emissive:0x38e1e6,emissiveIntensity:.6}),0,LD.R.h-.1,-.1,sock);
const lamp=new THREE.Mesh(new THREE.SphereGeometry(.18,16,12),new THREE.MeshBasicMaterial({color:0xff3b30})); lamp.position.set(LD.lamp.x,DECK.top+LD.lamp.h,-HZ+LD.lamp.inset); room.add(lamp);
const lampL=new THREE.PointLight(0xff3b30,6,6); lampL.position.copy(lamp.position).add(V(0,0,.4)); room.add(lampL);
// bolted strip markers (plate points on the deck)
const strip=LD.strip.pts.map(([x,y])=>V(x,DECK.top,ZL(LD.strip,y)));
for(let i=0;i<strip.length-1;i++){const a=strip[i],b=strip[i+1];for(let k=0;k<4;k++){const p=a.clone().lerp(b,k/4);box(.16,.08,.16,M(0xb9c4ca,{metalness:.7}),p.x,DECK.top+.04,p.z)}}
// conduit: glowing floor line from the socket to the ½ g control (hidden behind the baffle from the pad)
const condPts=[...LD.conduit.pts.map(([x,y])=>V(x,DECK.top+LD.conduit.y,ZL(LD.conduit,y))),PT(LD.conduit.end)];
const condCurve=new THREE.CatmullRomCurve3(condPts);
const condMat=new THREE.MeshBasicMaterial({color:0x38e1e6,transparent:true,opacity:.95});
const condGeo=new THREE.TubeGeometry(condCurve,80,.05,6); const cond=new THREE.Mesh(condGeo,condMat); room.add(cond); cond.geometry.setDrawRange(0,0);
// breach: the 6 × 6 m hull section = 2 × 2 tiles of 3 × 3 m filling the opening
const tiles=[]; const tileMat=()=>texMat('wall_cracked_exposed_panel',{mat:{emissive:0xff2a1a,emissiveIntensity:0}})||M(0x55616a,{emissive:0xff2a1a,emissiveIntensity:0});
{const n=BRK.w/BRK.tile,T=BRK.tile;for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]].filter(([i,j])=>i<n&&j<n)){const t=box(T,T,.25,tileMat(),BRK.x+T/2+i*T,BRK.h0+T/2+j*T,-HZ);t.userData.home=t.position.clone();tiles.push(t)}}
// emergency patch: a 4 × 4 grid of panels that lock in one after another, starting at the jamb next to the repair socket
const patchMat=new THREE.MeshStandardMaterial({color:0xff8f1f,emissive:0xff6a00,emissiveIntensity:.5,transparent:true,opacity:.86,side:THREE.DoubleSide});
const patch=new THREE.Group(); const PTCH=[], NP=BRK.patch, PS=BRK.w/NP, PSTART=[BRK.x+BRK.w,BRK.h0];   // starts at the east jamb's lower corner (next to R)
for(let r=0;r<NP;r++)for(let c=0;c<NP;c++){const m=new THREE.Mesh(new THREE.PlaneGeometry(PS-.08,PS-.08),patchMat.clone());m.position.set(-BRK.w/2+PS/2+c*PS,-BRK.h/2+PS/2+r*PS,0);m.visible=false;patch.add(m);
 m.userData.d=Math.hypot(PSTART[0]-(BRX-BRK.w/2+PS/2+c*PS),PSTART[1]-(BRY-BRK.h/2+PS/2+r*PS));PTCH.push(m)}
PTCH.sort((a,b)=>a.userData.d-b.userData.d);
function patchProgress(k){const T=PTCH.length;PTCH.forEach((m,i)=>{const t0=i/T*.92,l=clamp((k-t0)/.06,0,1);if(l>0&&!m.visible&&!W.silent){m.visible=true;const w=V();m.getWorldPosition(w);spark(w,0xffb347,8,2);SFX.clank&&SFX.clank(w)}
 m.visible=l>0;m.scale.setScalar(.25+.75*ease(l));m.material.emissiveIntensity=.5+1.5*(1-l)})}
patch.position.set(BRX,BRY,-HZ+.05); room.add(patch);
// space outside the hull (seen through the breach; no fog on it)
const stars=new THREE.BufferGeometry(); const sp=[]; for(let i=0;i<1500;i++){const v=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(220);sp.push(v.x,v.y,v.z-40)}
stars.setAttribute('position',new THREE.Float32BufferAttribute(sp,3)); scene.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0xcfe8ff,size:1.4,sizeAttenuation:false,fog:false})));
const planet=new THREE.Mesh(new THREE.SphereGeometry(40,32,24),new THREE.MeshBasicMaterial({color:0x2b4a7a,fog:false})); planet.position.set(40,-30,-150); scene.add(planet);

// ---------- +9 m exit deck + exit collar, +3 m catch deck + return lift, ½ g lane ----------
box(EXD.w,LD.EXD.thick,EXD.d,slabMats(EXD.w,EXD.d,LD.EXD.thick)||matDeck,EXD.cx,EXD.top-LD.EXD.thick/2,EXD.cz); legs({...EXD,legInset:LD.EXD.legInset,leg:LD.EXD.leg},EXD.top-LD.EXD.thick,LD.EXD.legs);
{const c=LD.collars.B;stripe(LX-c.len,EXD.cz,c.stripe.w,c.stripe.d,EXD.top+.02).rotation.z=0}   // exit collar: across the +9 m deck, last 3 m at 1 g
box(CATCH.w,LD.catch.thick,CATCH.d,slabMats(CATCH.w,CATCH.d,LD.catch.thick)||matPlat,CATCH.cx,CATCH.top-LD.catch.thick/2,CATCH.cz); box(CATCH.w,.06,.14,M(0xf2b01e),CATCH.cx,CATCH.top+.03,CATCH.z0+.07);box(CATCH.w,.06,.14,M(0xf2b01e),CATCH.cx,CATCH.top+.03,CATCH.z1-.07); // catch deck edge trims
const lift=box(LIFT.w,.2,LIFT.d,texMat('floor_grate_variant',{rep:[.5,.5],color:0x7fd9d0,...SURF,mat:{emissive:0x0b6f69,emissiveIntensity:.35}})||M(0x0f8f86,{emissive:0x0b6f69,emissiveIntensity:.5}),LIFT.cx,CATCH.top+.1,LIFT.cz);
const lane=box(LANE.w,LD.lane.h,LANE.d,new THREE.MeshBasicMaterial({color:0x38e1e6,transparent:true,opacity:.0,depthWrite:false}),LANE.cx,LD.lane.h0+LD.lane.h/2,LANE.cz); lane.castShadow=lane.receiveShadow=false;
const laneEdge=new THREE.LineSegments(new THREE.EdgesGeometry(lane.geometry),new THREE.LineBasicMaterial({color:0x38e1e6,transparent:true,opacity:.25})); lane.add(laneEdge);
// optional barrel panels XN / XS (shown, not used)
const BARRELS=[];
for(const [name,p] of Object.entries(LD.barrels).filter(([n])=>!n.startsWith('_'))){const s=LY.wallSign(p.wall),x=p.x+p.w/2,z=s*(HZ-.05),ry=s>0?Math.PI:0;
 plane(p.w,p.h,texMat('wall_cracked_exposed_panel')||M(0x8a4a2e,{emissive:0x401a0a}),x,p.h0+p.h/2,z,0,ry);
 const bSide=texMat('barrel_explosive_red',{rep:[.71,.86],off:[0,.09]}),bz=z-s*p.barrel;   // atlas: side left, top cap upper right, bottom cap lower right (as Ceiling Run)
 let b;if(bSide){b=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,1.15,28),[bSide,texMat('barrel_explosive_red',{rep:[.26,.39],off:[.72,.555]}),texMat('barrel_explosive_red',{rep:[.26,.39],off:[.72,.125]})]);b.position.set(x,.575,bz)}
 else{b=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,1,16),M(0xd94a2a));b.position.set(x,.5,bz)}
 b.castShadow=true;room.add(b);BARRELS.push({name,b})}
// loose deck debris (pulled out by the rupture)
const debrisM=texMat('cover_crate_orange_lid',{rep:[.5,.5],off:[.25,.25]})||M(0x7a6a52);
const debris=[]; for(const [x,y] of LD.debris.pts){const d=box(.6,.5,.6,debrisM,x,DECK.top+.25,ZL(LD.debris,y));d.userData.home=d.position.clone();debris.push(d)}
// alarm beacons
const beacons=[]; for(const B of LD.beacons){const {x,h}=B;const m=new THREE.Mesh(new THREE.SphereGeometry(.22,12,8),new THREE.MeshBasicMaterial({color:0x3a0c0a}));m.position.set(x,h,ZO(B));room.add(m);beacons.push(m)}
const alarmL=new THREE.PointLight(0xff2a1a,0,30,1.4); alarmL.position.set(LD.alarmLight.x,LD.alarmLight.h,ZO(LD.alarmLight)); scene.add(alarmL);

// suction particles (deck volume, drawn toward the breach centre)
const SN=260; const sGeo=new THREE.BufferGeometry(); const sPos=new Float32Array(SN*3); const sSeed=[];
const resetS=i=>{const p=V(DECK.x0+.5+Math.random()*5,DECK.top+.2+Math.random()*3,DECK.z1+.3-Math.random()*6);sPos.set([p.x,p.y,p.z],i*3);sSeed[i]=.6+Math.random()};
for(let i=0;i<SN;i++)resetS(i); sGeo.setAttribute('position',new THREE.BufferAttribute(sPos,3));
const sPts=new THREE.Points(sGeo,new THREE.PointsMaterial({color:0xd8e6ee,size:.035,map:puffTex,transparent:true,opacity:.9,depthWrite:false})); sPts.visible=false; scene.add(sPts);
const breachC=V(BRX,BRY,-HZ);
function updSuction(dt){if(!sPts.visible)return;for(let i=0;i<SN;i++){const p=V(sPos[i*3],sPos[i*3+1],sPos[i*3+2]);const d=breachC.clone().sub(p);const L=d.length();if(L<.8||p.z<-HZ-.5){resetS(i);continue}
 p.addScaledVector(d.normalize(),dt*(6+14/L)*sSeed[i]*W.suck);sPos.set([p.x,p.y,p.z],i*3)}sGeo.attributes.position.needsUpdate=true}

// ---------- robots R1–R6 from layout.json (R6 stands on the service deck) ----------
const RPOS=LY.robotPos();
LD.robots.forEach((d,i)=>{if(d.on==='deck')RPOS[i][1]=d.h});

// ---------- room state ----------
Object.assign(W,{breach:'intact',patch:0});
function pressure(s){if(s==='green'&&!W.silent)SFX.seal();const e=$('press');if(!s){e.style.display='none';return}e.style.display='block';const r=s==='red';$('pl').style.background=r?'var(--red)':'var(--green)';$('pt').textContent=r?'Pressure lock: RED — exit sealed':'Pressure restored — lock GREEN';lamp.material.color.set(r?0xff3b30:0x3ddc84);lampL.color.set(r?0xff3b30:0x3ddc84)}
function setLane(on){W.lane=on;lane.material.opacity=on?.10:0;laneEdge.material.opacity=on?.85:.25;hgBtn.material.emissiveIntensity=on?1.2:.15}

// ---------- waypoints: route points in layout.json; the ones naming covers / BTN / platforms follow Edit layout ----------
const JUMP_MAX=PL.jumpMax;
// run-up to P1: on the line from the step-off spot after the button toward the P1 landing, PL.runup metres short of it
LY.def('runup',()=>{const f=WP('btn_from'),p1=WP('p1_land'),d=V(p1.x-f.x,0,p1.z-f.z),L=d.length();d.normalize();const q=f.clone().addScaledVector(d,Math.max(0,L-PL.runup));return {cx:q.x,cz:q.z}});

// a climbing jump onto a higher landing: same clip and timing as the engine's jump(), but she rises first and travels forward later,
// so her feet are above the landing's edge before she reaches it (the engine jump moves forward and up together and clipped the slab edges)
async function hop(c,to,h=.12,anim='jumpn'){const ts=1.15,dur=c.acts[anim].getClip().duration/ts;await face(c,to,.12);c.anim(anim,{fade:.08,ts,once:true});SFX.jump();const a=c.pos.clone();
 await tween(dur,k=>{const kk=clamp((k-.06)/.66,0,1),f=ease(clamp((kk-.3)/.7,0,1));c.pos.lerpVectors(a,to,f);c.pos.y=lerp(a.y,to.y,Math.min(1,ease(kk)*1.6))+h*4*kk*(1-kk)});SFX.step(c.pos);c.anim('normwalk',{fade:.15})}

// ---------- beats ----------
const BEATS=[
{t:'Enter the freight deck',s:'2 g approach',st:{g:1,hideRobots:true,p:pose('start',Math.PI/2),anim:'idle'},
 run:async()=>{follow();say('The entry collar is standard ship-down gravity. Crossing the stripe puts the player on a 2 g freight deck.');
  await walk(girl,[WP('collar')],{speed:1.6});setG(2);flash('GRAVITY 2 g','heavy freight deck','#ff3b30');W.heavy=true;W.shake=.03;say('2 g: movement is slow and heavy. Six robots drop in to contest the approach; level cover leads to the first physical button.');
  const drops=dropWave(ids('R2','R1','R4','R3','R5','R6'));
  await walk(girl,[WP('c1_back')],{anim:'heavy',speed:1.0,ts:.8});W.shake=0;girl.anim('idle');drops.catch(()=>{})}},
{t:'Fight through at 2 g',s:'cover to cover',st:{g:2,combat:true,p:pose('c1_back',Math.PI),anim:'idle'},
 run:async()=>{follow({side:1.1});W.combat=true;say('Robots open fire with eye lasers. The player fights from the level cover toward the button.');
  await shoot(rb('R2'));await wait(.3);say('The robot near the deck button has no cover on its side: the player takes it out next.');await shoot(rb('R4'));await wait(.3);await shoot(rb('R1'));
  // Dec 10 (Orlin OK): she steps past C1's south-east corner and R5 hits her in the open (was R3 through C1); then the roll to C3
  await walk(girl,[WP('c1_se')],{anim:'heavy',speed:1.0,ts:.8});robotShoot(rb('R5'),true);await wait(SHOT_AT);girl.anim('hit',{once:true,fade:.1});say('Exposed while moving at 2 g, the player takes hits. Heavy gravity makes repositioning costly.');await wait(.9);
  say('Rather than crossing the open lane at a crawl, the player dives and rolls to the next cover.');
  {const s1=WP('c1_se'),s3=WP('c3_back'),d=s3.clone().sub(s1),L=d.length();d.normalize();if(L>ROLL_D+.3)await walk(girl,[s3.clone().addScaledVector(d,-ROLL_D)],{anim:'heavy',speed:1.0,ts:.8});await roll(girl,s3,.9)}girl.anim('idle',{fade:.25});
  await shoot(rb('R3'));W.combat=false}},
{t:'Press the deck button: 2 g → 1 g',s:'first control',st:{g:2,dead:ids('R1-R4'),p:pose('c3_back',Math.PI/2),anim:'idle'},
 run:async()=>{follow();say('The physical button at the foot of the platforms changes the freight deck from 2 g to 1 g and opens platform access.');
  await walk(girl,[WP('btn_at')],{anim:'heavy',speed:1.0,ts:.8});await face(girl,PT('BTN'),.3);
  SFX.button();await play(girl,'push2',girl.acts.push2.getClip().duration);setG(1);flash('GRAVITY 1 g','deck restored · platforms open','#3aa8ff');W.heavy=false;tween(.7,k=>{LASERS.forEach((l,i)=>l.core.visible=l.glow.visible=k<(6-i)/7);if(k>=1)LASERS.light.visible=false}).catch(()=>{});pBtn.material.color.set(0x9ad6ff);pBtn.material.emissive.set(0x2a8fd0);
  say('1 g restored on the deck. The pedestal stays reusable: it can toggle 1 g / 2 g without closing access.');await wait(.6);
  W.combat=true;/* round the pedestal's south side (Dec 10, Orlin OK; she ran through it) */await walk(girl,[WP('btn_sw'),WP('btn_se'),WP('btn_from')],{anim:'run',speed:3});await shoot(rb('R5'),{shots:5});W.combat=false}},
{t:'Climb to the +6 m service deck',s:'fixed platforms',st:{g:1,gateOpen:true,dead:ids('R1-R5'),p:pose('btn_from',Math.PI/2),anim:'idle'},
 run:async()=>{follow({back:5.2,up:2.8});say('At 1 g the fixed landings are reachable. The optional chest S hides in a service pocket under the second platform.');
  await walk(girl,[WP('p1_approach')],{anim:'run',speed:3});await hop(girl,WP('p1_land'));await hop(girl,WP('p2_land'));await hop(girl,WP('p3_land'));
  await hop(girl,WP('deck_land'),.3);girl.anim('idle');say('Crossing the service-deck threshold arms the mandatory breach. It triggers once per attempt.')}},
{t:'Alarm: the freight wall is failing',s:'telegraph',st:{g:1,gateOpen:true,dead:ids('R1-R5'),p:pose('deck_land',Math.PI),anim:'idle'},
 run:async()=>{follow({back:4.2,up:2.5,side:1.1,look:3,ly:1.5});W.alarm=true;say('Alarm. Seams flash on the 6 × 6 m hull section above the deck. The observation baffle shields the arrival pad.');
  await face(girl,WP('breach_look'),.2);const lk=lookAround(girl,1.3);
  await tween(LOOK_DUR/1.3,k=>{const f=(Math.sin(k*30*LOOK_DUR/1.3/2.4)+1)/2;tiles.forEach(t=>t.material.emissiveIntensity=f*1.4)});await lk;W.breach='warn'}},
{t:'Hull rupture',s:'shelter',note:'In the brief the observation baffle stays intact and shields the arrival pad. Here it shatters at the rupture, leaving only the stub that holds the ½ g control, so the next step reads as one clear pull toward the repair socket. Proposed change — to confirm with the room owner.',st:{g:1,gateOpen:true,dead:ids('R1-R5'),alarm:true,breach:'warn',p:pose('pad_start',Math.PI),anim:'idle'},
 run:async()=>{follow({back:4.2,up:2.5,side:1.1,look:3,ly:1.5});say('The wall blows out. The observation baffle shatters — only the stub holding a control survives. Debris and exposed robots stream toward the opening.');
  W.breach='open';sPts.visible=true;W.suck=1;W.shake=.08;pressure('red');SFX.boom();flash('HULL RUPTURE','6 × 6 m breach · decompression','#ff3b30');
  tiles.forEach((t,i)=>{const v=V((i%2?1:-1)*2,(i<2?-1:1)*1.5,-14);const a=t.position.clone();tween(2,k=>{t.position.copy(a).addScaledVector(v,k*2.5);t.rotation.x+=.05;t.rotation.y+=.04}).then(()=>t.visible=false)});
  debris.forEach((d,i)=>{const a=d.position.clone();wait(.2+i*.25).then(()=>tween(1.6,k=>{const kk=k*k;d.position.lerpVectors(a,V(BRX+(Math.random()-.5),BRY,-HZ-5),kk);d.rotation.x+=.1;d.rotation.z+=.08})).then(()=>d.visible=false)});
  bafPieces.forEach((d,i)=>{const a=d.position.clone();wait(.35+i*.15).then(()=>tween(1.5,k=>{const kk=k*k;d.position.lerpVectors(a,V(BRX+(i-1)*1.2,BRY+.5,-HZ-7),kk);d.rotation.x+=.07;d.rotation.y+=.05})).then(()=>d.visible=false)});
  const r=rb('R6');r.state='sucked';const ra=r.root.position.clone();wait(.5).then(()=>tween(2.2,k=>{const kk=k*k;r.root.position.lerpVectors(ra,V(BRX+.5,BRY+1,-HZ-21),kk);r.root.rotation.x+=.06;r.root.rotation.z+=.05})).then(()=>r.root.visible=false);
  girl.anim('brace',{fade:.2});await walk(girl,[WP('brace_pad')],{anim:'brace',speed:1.0});girl.setYaw(Math.PI);girl.anim('brace4',{once:true,fade:.2}); /* plays once, holds its last frame until beat 7 */
  await wait(2.4);W.shake=.03;say('The player braces on the arrival pad. No new wave begins during repair. Waiting does not release the pressure lock — only sealing does.');await wait(1.8)}},
{t:'Pulled toward the breach: steer to R',s:'under suction',note:'In the brief the player walks the bolted strip behind the full baffle to R. With the baffle shattered, suction pulls the player straight forward and they steer to the socket — a more direct, readable cause and effect. The ½ g control stays hidden on the stub’s hull-facing side.',st:{g:1,gateOpen:true,dead:ids('R1-R5'),gone:ids('R6'),alarm:true,breach:'open',press:'red',p:pose('brace_pad',Math.PI),anim:'brace4',animEnd:true},
 run:async()=>{follow({back:3.6,up:2.3,side:.9,look:2.5});W.shake=.03;say('With the baffle gone, suction drags the player forward. Bracing along the bolted strip, she steers toward the repair socket on the intact jamb.');
  await walk(girl,[WP('strip_mid'),WP('strip_end')],{anim:'brace',speed:1.5,ts:1.25})}},
{t:'Seal the breach',s:'hold 3 s',st:{g:1,gateOpen:true,dead:ids('R1-R5'),gone:ids('R6'),alarm:true,breach:'open',press:'red',p:pose('strip_end',Math.PI),anim:'brace'},
 run:async()=>{follow({back:3.8,up:2.7,side:1.2,look:2,ly:1.6});await face(girl,WP('seal_look'),.3);girl.anim('repair',{fade:.2});
  say('Hold the tethered repair kit to deploy the emergency patch: proposed 3 s. Releasing early allows a retry.');
  await tween(3,k=>{holdBar(k,'Hold to deploy patch · 3 s (proposed)');patchProgress(k)});patchProgress(1);holdBar(null);
  W.breach='patched';sPts.visible=false;W.suck=0;W.shake=0;W.alarm=false;pressure('green');
  say('Sealed. The pressure lamp turns green, and an illuminated conduit lights up — then disappears behind the service baffle.');
  await tween(2.2,k=>cond.geometry.setDrawRange(0,Math.floor(condGeo.index.count*k)));girl.anim('idle')}},
{t:'Follow the conduit: find the ½ g control',s:'environmental clue',st:{g:1,gateOpen:true,dead:ids('R1-R5'),gone:ids('R6'),breach:'patched',press:'green',conduit:true,p:pose('strip_end',-Math.PI/2),anim:'idle'},
 run:async()=>{follow({back:3.6,up:2.4,side:.7,look:2.5});say('No waypoint: the cyan conduit leads to the surviving baffle stub. The recessed control sits on its hull-facing side, hidden from the main approach.');
  await walk(girl,[WP('cond_1'),WP('cond_2'),WP('hg_front')],{speed:1.5});await face(girl,WP('hg_press'),.3);SFX.button();await play(girl,'push1',1.4);
  setLane(true);setG(1);say('The ½ g control affects only the final jump lane. The player stays at 1 g on the deck; the deck pedestal can never override the lane.');await wait(1.4)}},
{t:'Half-g flight to the +9 m exit deck',s:'one burn',st:{g:1,gateOpen:true,dead:ids('R1-R5'),gone:ids('R6'),breach:'patched',press:'green',conduit:true,lane:true,p:pose('hg_front',0),anim:'idle'},
 run:async()=>{follow();say('From the fixed +6 m launch lip, jet across in a single burn. No intermediate landing, no mid-air refill.');
  await walk(girl,[WP('lip_1'),WP('lip_2'),WP('lip')],{speed:1.6});await face(girl,WP('flight_aim'),.25);
  follow({back:4.8,up:2.2,side:1.1,look:4,ly:1.2});setG(.5);flame.visible=true;girl.anim('fly',{fade:.2});const a=girl.pos.clone(),b=WP('exd_land');
  say('Intended: reachable at 0.5 g, not at 1 g or 2 g. Reach is illustrative until measured in the build.');
  await tween(1.9,k=>{girl.pos.lerpVectors(a,b,k);girl.pos.y=lerp(a.y,b.y,k)+2.2*4*k*(1-k);girl.pitch.rotation.x=-.85*Math.sin(Math.PI*Math.min(1,k*1.1))-.35})
  flame.visible=false;girl.pitch.rotation.x=0;setG(1);SFX.land();landDust(girl.pos);await play(girl,'land',1.6,{ts:1.2})}},
{t:'Exit at standard gravity',s:'collar',st:{g:1,gateOpen:true,dead:ids('R1-R5'),gone:ids('R6'),breach:'patched',press:'green',conduit:true,lane:true,p:pose('exd_land',Math.PI/2),anim:'idle'},
 run:async()=>{follow();say('The last 3 m restore 1 g toward −Z. The exit opens only with the objective done and effective gravity at 1.0 g.');
  await walk(girl,[WP('exit_1')],{speed:1.6});girl.anim('idle');SFX.door();await tween(1,k=>dOut.leaf.position.y=1.5+3.1*ease(k));
  await walk(girl,[WP('exit')],{speed:1.6});girl.anim('idle');say('Room complete → safe room. Death at any point resets breach trigger, both controls and enemies at the preceding safe room.')}}
];
// missed-jump variant, runs before beat 10's normal flight
async function failPrelude(){follow();say('Failure case: a mistimed burn falls short of the +9 m deck.');
 await walk(girl,[WP('lip_1'),WP('lip_2'),WP('lip')],{speed:1.6});await face(girl,WP('flight_aim'),.25);follow({back:4.8,up:2.2,side:1.1,look:4,ly:1.2});
 flame.visible=true;girl.anim(USE_UE?'ueflail':'fly');const a=girl.pos.clone(),b=WP('short_land');await tween(1.3,k=>{girl.pos.lerpVectors(a,b,k);girl.pos.y=lerp(a.y,b.y,k)+1.2*4*k*(1-k);girl.pitch.rotation.x=USE_UE?0:-.6})
 flame.visible=false;girl.pitch.rotation.x=0;SFX.land();landDust(girl.pos);await play(girl,'land',1.5,{ts:1.2});
 say('The catch deck breaks the fall. Patch and ½ g setting persist; no repeat of the repair.');follow();
 await walk(girl,[WP('lift')],{speed:1.6});girl.anim('idle');const y=lift.position.y,rise=LD.lift.rise;await tween(1.6,k=>{lift.position.y=y+rise*k;girl.pos.y=CATCH.top+rise*k});
 await walk(girl,[WP('lip')],{speed:1.6});lift.position.y=y;say('Back on the launch lip for a local retry.');await wait(.6)}

// ---------- ROOM: hooks the engine calls ----------
const ROOM={
 size:{x:[0,LX],z:[-HZ,HZ]},                                  // minimap extent (metres)
 camBounds:{x:[-3,LX-.6],z:[-HZ+.6,HZ-.6],y:[.8,HY-1]},       // third-person camera stays inside the room
 robots:RPOS,                                                 // [x,y,z,(yaw)] home per robot, index = robots[i] (ids R1…R6 in layout.json)
 hideInFree:[walls.s,ceil],                                   // hidden in free camera so you can see in
 fail:{beat:9,prelude:failPrelude},                           // "Show missed jump" button
 gLabel:v=>v>1.5?'heavy freight deck · −Z':v<.9?'inside the final jump lane':W.lane?'ship-down (−Z) · jump lane set to 0.5 g':'ship-down (−Z)',
 // per-beat state applied after the engine's generic part of setWorld (s = BEATS[i].st)
 apply(s){
  W.lane=!!s.lane; W.breach=s.breach||'intact';
  LASERS.forEach(l=>l.core.visible=l.glow.visible=!s.gateOpen);LASERS.light.visible=!s.gateOpen; pBtn.material.color.set(s.gateOpen?0x9ad6ff:0xffb627); pBtn.material.emissive.set(s.gateOpen?0x2a8fd0:0xff8a00);
  const whole=W.breach==='intact'||W.breach==='warn';
  tiles.forEach(t=>{t.visible=whole;t.position.copy(t.userData.home);t.rotation.set(0,0,0);t.material.emissiveIntensity=0});
  debris.forEach(d=>{d.visible=whole;d.position.copy(d.userData.home);d.rotation.set(0,0,0)});
  bafPieces.forEach(d=>{d.visible=whole;d.position.copy(d.userData.home);d.rotation.set(0,0,0)});
  patchProgress(W.breach==='patched'?1:-1);
  W.suck=W.breach==='open'?1:0; sPts.visible=W.breach==='open';
  pressure(s.press||null);
  cond.geometry.setDrawRange(0,s.conduit?condGeo.index.count:0);
  setLane(!!s.lane); dOut.leaf.position.y=s.doorOpen?4.6:1.5;
  lift.position.y=CATCH.top+.1;
 },
 // every frame (dt = sim seconds, 0 while paused). W.blink = alarm blink phase from the engine
 tick(dt){const bl=W.blink;beacons.forEach(b=>b.material.color.set(bl?0xff2a1a:0x3a0c0a));alarmL.intensity=bl?30:0;
  LASERS.forEach(l=>{const f=.75+.25*Math.sin(simT*23+l.ph)*Math.sin(simT*7.3+l.ph*2);l.glow.material.opacity=.32*f+.12;l.core.material.opacity=.7+.3*f});updSuction(dt)},
 drawMap(){rect(0,-HZ,LX,HZ,'#26323a','#5b6b77');rect(0,-HZ,LD.collars.A.len,HZ,'#2d3c45');
  coverG.forEach(g=>{const {x,z}=g.position,u=g.userData;rect(x-u.w/2,z-u.d/2,x+u.w/2,z+u.d/2,'#55626b')});
  platG.forEach(g=>{const {x,z}=g.position,u=g.userData;rect(x-u.w/2,z-u.d/2,x+u.w/2,z+u.d/2,u.bad?'#ff4d42':'#7c8a94')});rect(DECK.x0,DECK.z0,DECK.x1,DECK.z1,'#6a7882','#9fb0ba');rect(EXD.x0,EXD.z0,EXD.x1,EXD.z1,'#6a7882','#9fb0ba');
  if(W.lane)rect(LANE.x0,LANE.z0,LANE.x1,LANE.z1-.3,'rgba(56,225,230,.25)');const bz0=BAFZ-.15,bz1=BAFZ+.15;whole()?rect(BAF.x,bz0,BAF.x+BAF.w,bz1,'#cfe3ea'):rect(BAF.x,bz0,BAF.x+BAF.stub,bz1,'#cfe3ea');
  mg.fillStyle=W.breach==='patched'?'#ff8f1f':W.breach==='open'?'#ff4d42':'#a04a40';mg.fillRect(mx(BRK.x),mz(-HZ)-4,mx(BRK.x+BRK.w)-mx(BRK.x),8);
  mg.fillStyle='#ffb627';mg.fillRect(mx(ped.position.x)-5,mz(ped.position.z)-5,10,10);mg.fillStyle='#38e1e6';mg.fillRect(mx(HGP.x)-4,mz(HGP.z-.05)-4,8,8);
  dot(RS.cx,RS.cz,6,'#0f8f86')},
 mapLabels:[['IN',DOORS.A.x+.11,DOORS.A.z-.9],['OUT',DOORS.B.x-1,DOORS.B.z-.9],['+6',DECK.x0+.5,DECK.z1-.8],['+9',EXD.x0+.6,EXD.z1-.6]],
 edit:{
  drags:()=>[...coverG,...platG,ped],
  bounds:{x:[2,30],z:[-HZ+.4,HZ-.4]},                          // x max is the object's centre limit, x min/z are edges
  blockers:g=>g.userData.kind==='cover'?[[DECK.x0,DECK.x1,DECK.z0,DECK.z1]]:[],   // covers stay off the floor under the service deck
  onMoved:g=>{if(g===GATE_P)syncGate()},
  check:checkReachGS,
  copyHeader:'Gravity Step layout (metres; x = west→east 0–36, y = north→south −9…+9; heights fixed)',
 },
};
function whole(){return W.breach==='intact'||W.breach==='warn'}
// tools/check_room.py + engine camera / lasers: things nothing may pass through, places the camera may be, robot names
const sbox=(name,kind,x0,x1,y0,y1,z0,z1)=>({name,kind,box:[x0,x1,y0,y1,z0,z1]});
ROOM.solids=()=>{const S=[...LY.solidsOf(coverG),...LY.solidsOf([ped],'prop')];
 platG.forEach(g=>{const p=g.position,u=g.userData;S.push(sbox(u.id,'prop',p.x-u.w/2,p.x+u.w/2,u.top-u.slab,u.top,p.z-u.d/2,p.z+u.d/2))});
 S.push(sbox('service deck','prop',DECK.x0,DECK.x1,DECK.top-LD.deck.thick,DECK.top,DECK.z0,DECK.z1),sbox('exit deck','prop',EXD.x0,EXD.x1,EXD.top-LD.EXD.thick,EXD.top,EXD.z0,EXD.z1),
  sbox('catch deck','prop',CATCH.x0,CATCH.x1,CATCH.top-LD.catch.thick,CATCH.top,CATCH.z0,CATCH.z1),sbox('repair socket R','prop',RS.x0,RS.x1,DECK.top,DECK.top+LD.R.h,RS.z0,RS.z1));
 S.push(whole()?sbox('baffle','prop',BAF.x,BAF.x+BAF.w,DECK.top,DECK.top+BAF.h,BAFZ-BAF.t/2,BAFZ+BAF.t/2):sbox('baffle stub','prop',BAF.x,BAF.x+BAF.stub,DECK.top,DECK.top+SL.from,BAFZ-BAF.t/2,BAFZ+BAF.t/2));
 for(const {name,b} of BARRELS)S.push(sbox('barrel '+name,'prop',b.position.x-.38,b.position.x+.38,0,1.15,b.position.z-.38,b.position.z+.38));
 return [...S,...LY.doorSolid('B',dOut)]};
ROOM.spaces=()=>[[0,LX,0,HY,-HZ,HZ],[-3.5,0,0,HY,-HZ,HZ]];   // the room + the strip behind the entry wall where the camera may start
ROOM.robotIds=LY.robotIds();
// layout rules (tools/check_room.py reports each broken one): what must stay true when layout.json changes (width, a new plate revision …)
ROOM.layoutRules=()=>{const out=[],gap=(A,B)=>Math.hypot(Math.max(A.x0-B.x1,0,B.x0-A.x1),Math.max(A.z0-B.z1,0,B.z0-A.z1)),f=v=>v.toFixed(2)+' m';
 if(Math.abs(DECK.z0+HZ)>.05)out.push('service deck does not reach the breach (north) wall: '+f(Math.abs(DECK.z0+HZ))+' gap');
 const ov=Math.min(DECK.x1,BRK.x+BRK.w)-Math.max(DECK.x0,BRK.x);if(ov<BRK.w/2)out.push('service deck is under only '+f(Math.max(0,ov))+' of the '+BRK.w+' m breach');
 if(RS.x0<DECK.x0||RS.x1>DECK.x1||RS.z0<DECK.z0||RS.z1>DECK.z1)out.push('repair socket R is not on the service deck');
 if(RS.z0+HZ>1)out.push('repair socket R is '+f(RS.z0+HZ)+' from the breach wall (should be on the jamb, < 1 m)');
 if(Math.abs(RS.x1-(BRK.x+BRK.w))>1.5)out.push('repair socket R is '+f(Math.abs(RS.x1-(BRK.x+BRK.w)))+' from the breach\'s east jamb');
 if(Math.abs(lamp.position.x-RS.cx)>1.5)out.push('pressure lamp is '+f(Math.abs(lamp.position.x-RS.cx))+' from R (should be above it)');
 if(BAFZ<DECK.z0||BAFZ>DECK.z1||BAF.x<DECK.x0||BAF.x+BAF.w>DECK.x1)out.push('baffle is not on the service deck');
 const pts=[WP('p1_land'),WP('p2_land'),WP('p3_land')],dd=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z),deckGap=p=>Math.hypot(Math.max(DECK.x0-p.x,0,p.x-DECK.x1),Math.max(DECK.z0-p.z,0,p.z-DECK.z1));
 [[dd(pts[0],pts[1]),'P1 → P2'],[dd(pts[1],pts[2]),'P2 → P3'],[deckGap(pts[2]),'P3 → service deck']].forEach(([g,n])=>{if(g>JUMP_MAX)out.push(n+' jump is '+f(g)+' (max '+JUMP_MAX+' m at 1 g)')});
 if(gap(LIFT,DECK)>.5)out.push('return lift is '+f(gap(LIFT,DECK))+' from the service deck (the fail case walks off it onto the deck)');
 if(LIFT.x0<CATCH.x0-.01||LIFT.x1>CATCH.x1+.01||LIFT.z0<CATCH.z0-.01||LIFT.z1>CATCH.z1+.01)out.push('return lift is not on the catch deck');
 return out};
window.__gs={move:(g,x,z)=>{g.position.x=x;g.position.z=z;ROOM.edit.onMoved(g)}};

function checkReachGS(){// a platform turns red only when it is out of jump range of every neighbour one level (±1.5 m) above or below it
 const pts=[WP('p1_land'),WP('p2_land'),WP('p3_land')],gap=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z),bad=[];
 const deckGap=p=>Math.hypot(Math.max(DECK.x0-p.x,0,p.x-DECK.x1),Math.max(DECK.z0-p.z,0,p.z-DECK.z1));       // to the nearest edge of the +6 m service deck
 const near=[[gap(pts[0],pts[1])],[gap(pts[1],pts[0]),gap(pts[1],pts[2])],[gap(pts[2],pts[1]),deckGap(pts[2])]];
 platG.forEach((g,i)=>{const m=Math.min(...near[i]);g.userData.bad=m>JUMP_MAX;if(g.userData.bad)bad.push(`${g.userData.name} is ${m.toFixed(1)} m from its nearest jump`)});
 if(!platG[2].userData.bad&&deckGap(pts[2])>JUMP_MAX)bad.push(`service deck is ${deckGap(pts[2]).toFixed(1)} m from ${platG[2].userData.name}`);
 if(!platG[0].userData.bad&&!platG[1].userData.bad&&gap(pts[0],pts[1])>JUMP_MAX)bad.push(`${platG[0].userData.name} → ${platG[1].userData.name}: ${gap(pts[0],pts[1]).toFixed(1)} m`);
 if(!platG[1].userData.bad&&!platG[2].userData.bad&&gap(pts[1],pts[2])>JUMP_MAX)bad.push(`${platG[1].userData.name} → ${platG[2].userData.name}: ${gap(pts[1],pts[2]).toFixed(1)} m`);
 if(bad.length)bad[bad.length-1]+=` (max ≈ ${JUMP_MAX} m at 1 g)`;
 platG.forEach(g=>{const t=g.userData.trim.material;t.color.set(g.userData.bad?0xff3b30:0xf2b01e);t.emissive?.set(g.userData.bad?0x801010:0x000000)});
 $('editwarn').textContent=bad.length?'Unreachable at 1 g — '+bad.join(' · '):'';}

// ---------- atmosphere (engine 06b, FRAMEWORK 6c): Ceiling Run's haze, mist, distance blur, camera-turn motion blur, chromatic aberration ----------
setupAtmos({fog:[0xa8c2d4,.009],mist:{n:46,x:[0,LX],y:[.4,6.9],z:[-HZ+.8,HZ-.8]},dof:{near:25.5,far:30.5,lead:20.5,maxPx:3.15,mb:.42,mbMax:11.2,ca:4.2}});
// ---------- sound (FRAMEWORK 6d): Orlin's recorded set, Ceiling Run's SFX.use block with its names and gains (its intro voice-over left out) ----------
// Not in the set, still synthesised (engine 04_sfx.js) and rendered for remaking in sounds/gravity-step_new/: boom (hull rupture), clank (patch panels), jump; loops jet, repair, hum, wind/rumble.
const HEAR={hero:true,near:3,far:20,min:.05};
SFX.use({shot:['01_rifle_shot_1',.34],laser:['02_robot_laser',.75],slam:['03_robot_landing_slam',1.3],die:['04_robot_death',.17,{hero:true,near:5,far:30,min:.05}],land:['05_hero_dive_roll_land',.3],
 stepLight:['06_footstep_walk',.11],'stepLight:run':['07_footstep_run',.23],step:['08_footstep_heavy',.25],blast:['09_barrel_explosion',2.0],button:['10_button_console',.32],crack:['11_hull_panel_crack',.2],'grav:up':['13_field_on_ceiling_up',.62],'grav:down':['14_field_on_walls_down',.65],
 door:['12_door_shutter_motor',.16],seal:['15_breach_seal',.9],zap:['16_electric_strip_zap',2.0,HEAR],alarm:['L2_alarm',6]});
