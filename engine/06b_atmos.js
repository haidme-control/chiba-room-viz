// ===== ENGINE 06b · atmosphere and effects: fog, drifting mist, depth-of-field + camera-turn motion blur, landing dust/sparks, explosions, robot hit reaction =====
// First used in Ceiling Run (Room 4); every new room should call setupAtmos() (see the template). Rooms without the call render as before (no fog, no blur).
// Rendering: the loop calls ROOM.render if the room defines one, otherwise renderDOF() (a plain render when DOF.on is false). fxScene is always drawn last, unblurred.
const mistTex=canvasTex(128,128,(g,w,h)=>{const r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(225,238,250,.9)');r.addColorStop(.55,'rgba(215,232,248,.35)');r.addColorStop(1,'rgba(210,228,245,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});
// ---------- fog + slow mist banks ----------
const MIST=[];let MISTB=null;
// setupAtmos({fog:[color,density]|false, mist:{n,x:[x0,x1],y:[y0,y1],z:[z0,z1],color}|false, dof:true|false|{near,far,lead,maxPx,mb,mbMax}})
// Ceiling Run's values are the defaults: light blue-white haze 0xa8c2d4 @ .009, mist at Ceiling Run's density (46 sprites per 48 × 12 m) over ROOM.size, blur from max(25.5 m, hero + 20.5 m).
function setupAtmos({fog=[0xa8c2d4,.009],mist={},dof=true}={}){
 if(fog)scene.fog=new THREE.FogExp2(fog[0],fog[1]);
 if(mist){let sz;try{sz=ROOM.size}catch(e){}sz=sz||{x:[0,24],z:[-7,7]};   /* call after const ROOM, or pass mist.x / mist.z */const o={n:Math.round(46*(sz.x[1]-sz.x[0])*(sz.z[1]-sz.z[0])/576),x:sz.x,y:[.4,6.9],z:[sz.z[0]+.8,sz.z[1]-.8],color:0xdbe9f5,...mist};MISTB=o;
  for(let i=0;i<o.n;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,color:o.color,transparent:true,opacity:.025+Math.random()*.035,depthWrite:false,fog:true}));
   const sc=4+Math.random()*5;m.scale.set(sc*1.6,sc,1);m.position.set(o.x[0]+Math.random()*(o.x[1]-o.x[0]),o.y[0]+Math.random()*(o.y[1]-o.y[0]),o.z[0]+Math.random()*(o.z[1]-o.z[0]));m.renderOrder=2;scene.add(m);
   MIST.push({m,vx:.05+Math.random()*.1,vz:(Math.random()-.5)*.04,ph:Math.random()*6.3})}}
 if(dof){DOF.on=true;if(typeof dof==='object')Object.assign(DOF,dof)}}
function updMist(dt){if(!MISTB)return;const b=MISTB;for(const k of MIST){const p=k.m.position;p.x+=k.vx*dt;p.z+=k.vz*dt;p.y+=Math.sin(simT*.2+k.ph)*.02*dt;if(p.x>b.x[1]+3)p.x=b.x[0]-3;if(p.z<b.z[0]-.2||p.z>b.z[1]+.2)k.vz=-k.vz;k.m.material.rotation+=dt*.01}}
// ---------- depth of field: everything past ~10–15 m from the camera goes softly out of focus ----------
// The scene renders into a half-float target with a depth texture; a full-screen pass blurs by depth, then tone-maps and outputs sRGB.
const DOF={on:false,near:25.5,far:30.5,lead:20.5,maxPx:3.15,mb:.42,mbMax:11.2};   // off until setupAtmos(); near/far = blur ramp (m from camera), lead = blur starts at least this far past the hero, maxPx = blur radius at 1080p, mb = camera-turn motion blur (fraction of the per-frame image shift), mbMax = its cap in px at 1080p, ca = chromatic aberration at the screen corners in px at 1080p (0 = off)
const dofRT=new THREE.WebGLRenderTarget(2,2,{type:THREE.HalfFloatType,samples:4});dofRT.depthTexture=new THREE.DepthTexture(2,2);
const dofMat=new THREE.ShaderMaterial({uniforms:{tCol:{value:null},tDep:{value:null},cn:{value:.1},cf:{value:600},near:{value:10},far:{value:15},maxPx:{value:4},ca:{value:0},px:{value:new THREE.Vector2()},mv:{value:new THREE.Vector2()}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`#include <packing>
uniform sampler2D tCol,tDep;uniform float cn,cf,near,far,maxPx,ca;uniform vec2 px,mv;varying vec2 vUv;
float vz(vec2 uv){return -perspectiveDepthToViewZ(texture2D(tDep,uv).x,cn,cf);}
void main(){float z=vz(vUv);float r=smoothstep(near,far,z)*maxPx;vec4 acc=texture2D(tCol,vUv);float w=1.;
 if(r>.35){for(int i=0;i<20;i++){float a=float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/20.)*r*px;
  float k=smoothstep(near,far,vz(vUv+o));acc+=texture2D(tCol,vUv+o)*k;w+=k;}}
 gl_FragColor=acc/w;
 float ml=length(mv/px);   // camera-turn motion blur: smear along the image shift of this frame
 if(ml>1.5){vec4 m=vec4(0.);for(int i=0;i<9;i++){m+=texture2D(tCol,vUv+mv*(float(i)/8.-.5));}gl_FragColor=mix(gl_FragColor,m/9.,smoothstep(1.5,6.,ml));}
 if(ca>0.){vec2 off=(vUv-.5)*1.414*ca*px;vec4 b0=texture2D(tCol,vUv);   // screen-space chromatic aberration: red pushed out, blue pulled in, growing toward the edges
  gl_FragColor.r+=texture2D(tCol,vUv+off).r-b0.r;gl_FragColor.b+=texture2D(tCol,vUv-off).b-b0.b;}
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,depthTest:false,depthWrite:false});
const dofScene=new THREE.Scene(),dofCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);dofScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),dofMat));
const dofSz=new THREE.Vector2(),camQ0=new THREE.Quaternion(),camQd=new THREE.Quaternion(),camE=new THREE.Euler();let camQinit=false;
const fxScene=new THREE.Scene();   // fireball sprites: drawn after the DOF pass so explosions stay crisp at any distance
function renderDOF(){if(!DOF.on){renderer.render(scene,camera);renderer.autoClear=false;renderer.render(fxScene,camera);renderer.autoClear=true;return}renderer.getDrawingBufferSize(dofSz);if(dofRT.width!==dofSz.x||dofRT.height!==dofSz.y)dofRT.setSize(dofSz.x,dofSz.y);
 renderer.setRenderTarget(dofRT);renderer.render(scene,camera);renderer.setRenderTarget(null);
 const u=dofMat.uniforms,dg=girl?camera.position.distanceTo(girl.pos):6;u.tCol.value=dofRT.texture;u.tDep.value=dofRT.depthTexture;u.cn.value=camera.near;u.cf.value=camera.far;
 u.px.value.set(1/dofSz.x,1/dofSz.y);u.near.value=Math.max(DOF.near,dg+DOF.lead);u.far.value=u.near.value+(DOF.far-DOF.near);
 // angular change of the camera since the last frame → screen shift in UV
 if(!camQinit){camQ0.copy(camera.quaternion);camQinit=true}camQd.copy(camQ0).invert().multiply(camera.quaternion);camE.setFromQuaternion(camQd,'YXZ');camQ0.copy(camera.quaternion);if(Math.abs(camE.y)+Math.abs(camE.x)>.2)camE.set(0,0,0);   // a cut (beat jump, camera snap) is not a turn
 {const f=.5/Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);let px=-camE.y*f/camera.aspect*DOF.mb*dofSz.x,py=camE.x*f*DOF.mb*dofSz.y;const l=Math.hypot(px,py),lim=DOF.mbMax*dofSz.y/1080;if(l>lim){px*=lim/l;py*=lim/l}u.mv.value.set(px/dofSz.x,py/dofSz.y);DOF.mvPx=Math.hypot(px,py)}u.maxPx.value=DOF.maxPx*dofSz.y/1080;u.ca.value=(DOF.ca||0)*dofSz.y/1080;renderer.render(dofScene,dofCam);renderer.autoClear=false;renderer.render(fxScene,camera);renderer.autoClear=true}
// ---------- landing impact: a visible dust cloud + sparks (floor, ceiling and wall landings) ----------
const SMK=[];
function landFX(p,n=V(0,1,0)){const t1=V(1,0,0);if(Math.abs(n.x)>.9)t1.set(0,1,0);const t2=V().crossVectors(n,t1).normalize();t1.crossVectors(t2,n).normalize();
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2+Math.random()*.4,dir=V().addScaledVector(t1,Math.cos(a)).addScaledVector(t2,Math.sin(a));
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,color:0xb9c2c8,transparent:true,opacity:0,depthWrite:false}));s.position.copy(p).addScaledVector(n,.25).addScaledVector(dir,.3);s.scale.setScalar(.5);scene.add(s);
  SMK.push({s,vel:dir.multiplyScalar(1.6+Math.random()*1.4).addScaledVector(n,.35+Math.random()*.4),t:0,life:1.5+Math.random()*.7,sz:1.6+Math.random()*1.3,op:.55,drag:2.2})}
 const c=p.clone().addScaledVector(n,.15);spark(c,0xffc04d,22,4.5);spark(c,0xff8a3a,12,3)}
function updSmoke(dt){for(let i=SMK.length-1;i>=0;i--){const k=SMK[i];k.t+=dt;const f=k.t/k.life;if(f>=1){k.s.parent&&k.s.parent.remove(k.s);k.s.material.dispose();SMK.splice(i,1);continue}
 k.s.position.addScaledVector(k.vel,dt);if(k.rise)k.vel.y+=k.rise*dt;k.vel.multiplyScalar(Math.max(0,1-dt*k.drag));k.s.scale.setScalar((k.s0??.5)+k.sz*Math.sqrt(f));
 k.s.material.opacity=k.op*Math.min(1,f*(k.fin??6))*(1-f);if(k.c1){k.s.material.color.lerpColors(k.c0,k.c1,Math.min(1,f*1.6))}}}
// barrel explosion: a bright orange fireball (additive) turning into rising dark smoke, plus a heavy shower of sparks
function explodeFX(p){const c=p.clone().add(V(0,.4,0));
 {const f=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,color:0xfff6d8,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));f.position.copy(c);fxScene.add(f);
  SMK.push({s:f,vel:V(),t:0,life:.22,sz:3.5,s0:1.5,op:1.6,drag:0,fin:30})}   // white-hot core flash
 for(let i=0;i<26;i++){const d=V(Math.random()-.5,Math.random()*.9+.1,Math.random()-.5).normalize();
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,color:0xffb04a,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
  s.position.copy(c).addScaledVector(d,.15+Math.random()*.4);fxScene.add(s);SMK.push({s,vel:d.multiplyScalar(5+Math.random()*5),t:0,life:.5+Math.random()*.45,sz:1.2+Math.random()*1.4,s0:.5,op:1.3,drag:4.5,fin:14,c0:new THREE.Color(0xffe8a0),c1:new THREE.Color(0xff4a0a)})}
 for(let i=0;i<20;i++){const d=V(Math.random()-.5,Math.random()*.7+.2,Math.random()-.5).normalize();
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,color:0xff8a3a,transparent:true,opacity:0,depthWrite:false}));
  s.position.copy(c).addScaledVector(d,.3);scene.add(s);SMK.push({s,vel:d.multiplyScalar(2+Math.random()*2.5),t:0,life:2.2+Math.random()*1.2,sz:3+Math.random()*2,s0:.7,op:.7,drag:1.6,rise:.6,fin:4,c0:new THREE.Color(0xff8a3a),c1:new THREE.Color(0x3a3634)})}
 spark(c,0xffd27a,40,8);spark(c,0xff7a2a,30,5.5);spark(c,0xffffff,14,9)}

// ---------- robot hit reaction: one Robot_Hit_Reaction ('rhit') per burst, however many rounds land; a hit cancels the robot's own shot ----------
function hitReact(r){if(r.state!=='alive'||!r.acts.rhit)return;r.shotAt=r.backAt=0;r.fireT=Math.max(r.fireT||0,2.5);r.anim('rhit',{once:true,fade:.06});
 wait(r.acts.rhit.getClip().duration*.9).then(()=>{if(r.state==='alive'&&r.cur===r.acts.rhit)r.anim('ridle',{fade:.3})}).catch(()=>{})}
function updAtmos(dt){updMist(dt);updSmoke(dt)}
