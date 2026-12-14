// ===== ENGINE 02 · effects: beams, sparks, dust puffs =====
// ---------- effects ----------
const fx=[];
// Image textures (Framework/textures, grey on black, additive so black = invisible): 'laser_beam' (1024×128, uniform along its length) and
// 'spark_bw_tapered_128x32' (head on the left). Without the files the old cylinder beams and point sparks are used.
const BEAM_T=TEX('laser_beam'), SPARK_T=TEX('spark_bw_tapered_128x32');
for(const t of [BEAM_T,SPARK_T])if(t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping}
const _bx=V(),_by=V(),_bz=V(),_bm=new THREE.Matrix4();
// orient a flat quad so its local +x runs along dir and its face turns toward the camera (axis-locked billboard)
function faceAlong(m,center,dir){_bx.copy(dir).normalize();_bz.copy(camera.position).sub(center);_bz.addScaledVector(_bx,-_bz.dot(_bx));
 if(_bz.lengthSq()<1e-8)_bz.set(0,1,0).addScaledVector(_bx,-_bx.y);_bz.normalize();_by.crossVectors(_bz,_bx);_bm.makeBasis(_bx,_by,_bz);m.quaternion.setFromRotationMatrix(_bm)}
const beamGeo=new THREE.PlaneGeometry(1,1).translate(.5,0,0), sparkGeo=new THREE.PlaneGeometry(1,1);
function beam(a,b,color,w,life){
 if(window.__beamLog)window.__beamLog.push([simT,a.x,a.y,a.z,b.x,b.y,b.z,color]);   // shot lines for tools/check_room.py
 if(BEAM_T){const len=a.distanceTo(b),m=new THREE.Mesh(beamGeo,new THREE.MeshBasicMaterial({map:BEAM_T,color,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  m.scale.set(len,w*5,1);m.position.copy(a);m.userData.dir=V().subVectors(b,a);m.userData.mid=V().addVectors(a,b).multiplyScalar(.5);faceAlong(m,m.userData.mid,m.userData.dir);scene.add(m);fx.push({m,life,t:0,kind:'fade',bill:true});return}
 const len=a.distanceTo(b);const g=new THREE.CylinderGeometry(w,w,len,6,1,true);g.translate(0,len/2,0);g.rotateX(Math.PI/2);
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.copy(a);m.lookAt(b);scene.add(m);fx.push({m,life,t:0,kind:'fade'})}
// sparks: velocity-stretched streaks (head = leading end), gravity 9 m/s², fade over 0.6 s
function spark(p,color,n=14,spd=4){const vel=[];for(let i=0;i<n;i++)vel.push(V(Math.random()-.5,Math.random()*.8,Math.random()-.5).normalize().multiplyScalar(spd*(.4+Math.random())));
 if(SPARK_T){const mat=new THREE.MeshBasicMaterial({map:SPARK_T,color,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const g=new THREE.Group();const ms=vel.map(()=>{const m=new THREE.Mesh(sparkGeo,mat);m.userData.p=p.clone();g.add(m);return m});scene.add(g);fx.push({m:g,ms,mat,vel,life:.6,t:0,kind:'streak'});return}
 const g=new THREE.BufferGeometry();const pos=new Float32Array(n*3);for(let i=0;i<n;i++)pos.set([p.x,p.y,p.z],i*3);
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));const m=new THREE.Points(g,new THREE.PointsMaterial({color,size:.12,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(m);fx.push({m,vel,life:.6,t:0,kind:'spark'})}
const _nv=V(), SPARK_SIZE=1.3;   // streak size multiplier (+30 %, Dec 9)
function updStreak(f,dt){for(let j=0;j<f.ms.length;j++){const m=f.ms[j],v=f.vel[j],p=m.userData.p;v.y-=9*dt;p.addScaledVector(v,dt);
 const sp=v.length(),len=clamp(sp*.045,.07,.38)*SPARK_SIZE;_nv.copy(v).multiplyScalar(-1);m.scale.set(len,len*.25,1);m.position.copy(p).addScaledVector(v,-len*.5/Math.max(sp,1e-3));faceAlong(m,m.position,_nv)}}
const puffTex=canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,2,32,32,30);r.addColorStop(0,'rgba(200,190,170,.7)');r.addColorStop(1,'rgba(200,190,170,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});
function landDust(c){for(let i=0;i<6;i++){const a=i/6*Math.PI*2;puff(V(c.x+Math.cos(a)*.5,c.y,c.z+Math.sin(a)*.5))}}   // same ring of dust as the robots' drop-in landing
function puff(p){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,transparent:true,depthWrite:false}));s.position.copy(p).add(V(0,.15,0));s.scale.setScalar(.4);scene.add(s);fx.push({m:s,life:.9,t:0,kind:'puff'})}
function updFx(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const k=f.t/f.life;
 if(f.kind==='fade'){f.m.material.opacity=.95*(1-k);if(f.bill)faceAlong(f.m,f.m.userData.mid,f.m.userData.dir)}
 if(f.kind==='streak'){updStreak(f,dt);f.mat.opacity=1-k}
 if(f.kind==='puff'){f.m.scale.setScalar(.4+k*1.3);f.m.material.opacity=.8*(1-k)}
 if(f.kind==='spark'){const a=f.m.geometry.attributes.position;for(let j=0;j<f.vel.length;j++){f.vel[j].y-=9*dt;a.setXYZ(j,a.getX(j)+f.vel[j].x*dt,a.getY(j)+f.vel[j].y*dt,a.getZ(j)+f.vel[j].z*dt)}a.needsUpdate=true;f.m.material.opacity=1-k}
 if(k>=1){scene.remove(f.m);if(f.bill||f.kind==='streak')f.m.material?.dispose?.(),f.mat?.dispose();else f.m.geometry?.dispose();fx.splice(i,1)}}}
