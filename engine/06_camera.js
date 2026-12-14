// ===== ENGINE 06 · cameras: third-person follow (always) + free camera with 5 s re-attach =====
// ---------- camera ----------
let cam={mode:'follow',back:4.6,up:2.3,side:.9,look:3.5}, camSnap=true, camAlt=0; const camPos=V(), camLook=V();   // camAlt: 0 as asked, 1 other shoulder (the asked spot was inside geometry)
// closer, lower over-the-shoulder framing (matches the in-game reference capture)
const CAM_K={back:.64,up:.74,side:.45,ly:.88,look:1.15};
function follow(o={}){cam={mode:'follow',back:4.6,up:2.3,side:.9,look:3.5,...o}}
// ---------- named shots (FRAMEWORK 10 point 3): shot('cover'), shot('low', rb('R13')), shot('look_up', ()=>WP('x'), {ly:2}) ----------
// back / up / side / look / ly as in follow(); side > 0 = over her right shoulder. Rooms add their own: Object.assign(SHOTS, {...}).
// With a target (a Vector3, an Object3D such as a robot, or a function returning a Vector3) the shot is computed from hero + target:
// the camera stands behind her on the line from the target through her, and the look point tilts toward the target's height.
// Without a target it uses her facing, exactly like follow(). Both are moved out of covers / walls automatically (other shoulder, then closer).
const SHOTS={
 run:{back:4.6,up:2.3,side:.9,look:3.5},                     // default third person, over the right shoulder
 cover:{back:4.2,up:2.0,side:1.0,look:4,ly:1.2},             // crouched at a cover edge, over the right shoulder
 cover_left:{back:4.2,up:2.3,side:-1.5,look:4,ly:1.3},       // the same over the left shoulder
 low:{back:4.6,up:1.9,side:0,look:3,ly:2.2},                 // low behind her, looking up at a high target (wall flanker)
 look_up:{back:4.4,up:1.6,side:1.0,look:2.6,ly:3.0},         // over the shoulder, looking up into a ceiling lane
 tight:{back:3.6,up:1.6,side:.6,look:3,ly:1.3},              // close and low, for narrow places (channels, corridors)
 overhead:{back:1.6,up:5.2,side:0,look:.3,ly:0},             // almost straight down on her (falls, drops)
};
function shot(name,target,o={}){if(target&&!(target.isVector3||target.isObject3D||(target.root&&target.root.isObject3D)||typeof target==='function')){o=target;target=null}
 const S=SHOTS[name];if(!S)throw new Error('unknown shot '+name);cam={mode:'follow',back:4.6,up:2.3,side:.9,look:3.5,...S,...o,shot:name,target:target||null};camAlt=0}
const shotTarget=t=>!t?null:t.isVector3?t:(t.root&&t.root.isObject3D)?shotTarget(t.root):t.isObject3D?t.getWorldPosition(V()).add(V(0,t.userData&&t.userData.aimY!=null?t.userData.aimY:1.2,0)):typeof t==='function'?shotTarget(t()):null;
function fixed(p,l){cam={mode:'fixed',p,l}}
// free camera: follows the hero from a distance; any orbit/pan/zoom detaches it; 5 s without input re-attaches, keeping the user's angle and distance
const FREE={follow:true,busy:false,last:0,off:V(-10,12,16),idle:5000};
orbit.addEventListener('start',()=>{FREE.follow=false;FREE.busy=true;freeLabel()});
orbit.addEventListener('end',()=>{FREE.busy=false;FREE.last=performance.now()});
function freeLabel(){$('free').textContent=orbit.enabled?'3rd person':'Free camera'}
// segment a→b vs box [x0,x1,y0,y1,z0,z1] (inflated by r): parameter t (0..1) where the segment enters it, or -1
function segBoxT(a,b,B,r=0){let t0=0,t1=1;const d=[b.x-a.x,b.y-a.y,b.z-a.z],o=[a.x,a.y,a.z],lo=[B[0]-r,B[2]-r,B[4]-r],hi=[B[1]+r,B[3]+r,B[5]+r];
 for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-9){if(o[k]<lo[k]||o[k]>hi[k])return -1;continue}let u=(lo[k]-o[k])/d[k],v=(hi[k]-o[k])/d[k];if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return -1}return t0}
const inB=(p,B,r=0)=>p.x>B[0]-r&&p.x<B[1]+r&&p.y>B[2]-r&&p.y<B[3]+r&&p.z>B[4]-r&&p.z<B[5]+r;
// third-person camera vs room geometry (rooms with ROOM.solids / ROOM.spaces): never inside a cover / prop / door,
// never inside a wall, floor or ceiling; pulled in along the line to her head instead (no cut, no other angle)
function camBlocked(c){if(ROOM.solids)for(const s of ROOM.solids())if(s.kind!=='target'&&inB(c,s.box,.15))return true;
 if(ROOM.spaces){const S=ROOM.spaces();if(!S.some(B=>inB(c,B,-.12)))return !S.some(B=>inB(c,B))||[[.12,0,0],[-.12,0,0],[0,.12,0],[0,-.12,0],[0,0,.12],[0,0,-.12]].some(o=>!S.some(B=>inB(V(c.x+o[0],c.y+o[1],c.z+o[2]),B)))}return false}
// a cover / prop / closed door between the camera spot and her chest: entry parameter along chest→spot (0..1), or -1
function camHidden(c){if(!ROOM.solids)return -1;const h=girl.pos.clone().add(V(0,1.2,0));let k=-1;
 for(const s of ROOM.solids()){if(s.kind==='target'||inB(h,s.box,.05))continue;const t=segBoxT(h,c,s.box,.05);if(t>.02&&t<1&&(k<0||t<k))k=t}return k}
function camSolve(c){const h=girl.pos.clone().add(V(0,1.5,0));
 if(ROOM.spaces){const S=ROOM.spaces(),O=[[0,0,0],[.12,0,0],[-.12,0,0],[0,.12,0],[0,-.12,0],[0,0,.12],[0,0,-.12]];   // 0.12 m clear on every side; neighbouring spaces count as one (no seam at a doorway)
  const ok=q=>O.every(o=>S.some(B=>inB(V(q.x+o[0],q.y+o[1],q.z+o[2]),B)));
  if(!ok(c)&&ok(h)){let k=1;for(let i=0;i<40&&k>0;i++){k-=.025;const q=h.clone().lerp(c,k);if(ok(q)){c.copy(q);break}}}}
 if(ROOM.solids)for(const s of ROOM.solids()){if(s.kind==='target'||!inB(c,s.box,.15)||inB(h,s.box,.15))continue;const t=segBoxT(h,c,s.box,.15);if(t>=0)c.copy(h.clone().lerp(c,Math.max(0,t-.02)))}}
function updCam(dt){if(orbit.enabled){
  if(ED.on)FREE.follow=false;   // edit layout: camera stays where the user put it, no auto re-attach
  else if(!FREE.follow&&!FREE.busy&&performance.now()-FREE.last>FREE.idle){FREE.follow=true;FREE.off.copy(camera.position).sub(orbit.target);freeLabel()}
  if(FREE.follow){const k=1-Math.exp(-dt*3);orbit.target.lerp(girl.pos.clone().add(V(0,1,0)),k);camera.position.copy(orbit.target).add(FREE.off)}
  orbit.update();return}let p,l;
 if(cam.mode==='follow'){const b=girl.pos.clone(),T=shotTarget(cam.target);let f=V(Math.sin(girl.yaw),0,Math.cos(girl.yaw));
  if(T){const d=V(T.x-b.x,0,T.z-b.z);if(d.lengthSq()>.04)f=d.normalize()}
  const r=V(-f.z,0,f.x),place=side=>{const q=b.clone().addScaledVector(f,-cam.back*CAM_K.back).addScaledVector(r,-side*CAM_K.side).add(V(0,cam.up*CAM_K.up,0));
   const B=ROOM.camBounds;q.x=clamp(q.x,B.x[0],B.x[1]);q.z=clamp(q.z,B.z[0],B.z[1]);q.y=clamp(q.y,B.y[0],B.y[1]);return q};
  p=place(cam.side);
  if(ROOM.solids||ROOM.spaces){   // asked spot inside a cover / wall, or a cover between it and her → the other shoulder if that one is clear, else closer
   const bad=q=>camBlocked(q)||camHidden(q)>=0;
   if(bad(p)){const q=cam.side?place(-cam.side):null;if(q&&!bad(q)){p=q;camAlt=1}else{const t=camHidden(p);if(t>=0){const c=girl.pos.clone().add(V(0,1.2,0));p=c.clone().lerp(p,Math.max(.3,t-.06))}}}else camAlt=0}
  l=b.clone().add(V(0,(cam.ly??1.5)*CAM_K.ly,0)).addScaledVector(f,cam.look*CAM_K.look);
  if(T&&cam.tilt!==false){const dist=Math.hypot(T.x-b.x,T.z-b.z),k=typeof cam.tilt==='number'?cam.tilt:.35;l.y+=(T.y-l.y)*k*Math.min(1,cam.look*CAM_K.look/Math.max(dist,.5))}}   // tilt: share of the way toward the target's height (0.35 keeps her in frame)
 else {p=cam.p;l=cam.l}
 if(camSnap){camPos.copy(p);camLook.copy(l);camSnap=false}else{const k=1-Math.exp(-dt*3.2);camPos.lerp(p,k);camLook.lerp(l,k)}
 camera.position.copy(camPos);{const sh=(W.shake||0)+(W.pulse>0?W.pulse*.6:0);W.pulse=Math.max(0,(W.pulse||0)-dt);if(sh)camera.position.add(V((Math.random()-.5)*sh,(Math.random()-.5)*sh,0))}if(cam.mode==='follow'&&(ROOM.solids||ROOM.spaces))camSolve(camera.position);camera.lookAt(camLook)}
