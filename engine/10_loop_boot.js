// ===== ENGINE 10 · main loop, capture hooks, boot (loads girl/robot/weapon, attaches rifle + jet flame) =====
// ---------- main loop ----------
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock=new THREE.Clock();let mapT=0;
// capture: window.__manual=true stops the clock; the recorder calls window.__tick(1/30) per frame
function frame(){if(window.__manual){clock.getDelta();requestAnimationFrame(frame);return}tick(Math.min(clock.getDelta(),.05));requestAnimationFrame(frame)}
function tick(raw){const dt=paused?0:raw*speed;simT+=dt;
 if(girl){updTweens();girl.mixer.update(dt);updRobots(dt);updFx(dt);
  if(flame.visible){flame.scale.y=1+Math.random()*.4}
  const bl=W.alarm&&(Math.floor(simT*3)%2===0);W.blink=bl;$('vign').style.boxShadow=`inset 0 0 160px 40px rgba(255,40,30,${bl?.28:0})`;
  updAtmos(dt);ROOM.tick&&ROOM.tick(dt);
  {const f=simT-(W.flashT??-99),e=$('flash');let o=0;if(f>=0&&f<2.6){o=f>2.2?(2.6-f)/.4:(RM?1:(Math.floor(f/.3)%2===0?1:.12))}e.style.opacity=o}
  updCam(raw);SFX.update();if(SFX.ctx&&(SFX.ctx.state==='running')===paused)SFX.pause(paused);if((mapT+=raw)>.05){mapT=0;drawMap()}}
 if(window.__norender)return;   // tools/check_room.py steps the sim without drawing, then renders only the stills it needs
 if(ROOM.render)ROOM.render();else renderDOF()}   // a room may render its own way; renderDOF = DOF + motion blur when setupAtmos() turned it on, else a plain render, then fxScene on top
window.__tick=tick;
// ---------- boot ----------
(async()=>{
 const [g,r,w]=await Promise.all([load('assets/girl.b64.txt'),load('assets/robot.b64.txt'),load('assets/weapon.b64.txt')]);
 await Promise.all(TEX_WAIT);   // image textures (if the room uses any) are in before the first frame
 stripRoot(g.animations,['jump','fly','float']);stripRoot(r.animations);
 girl=new Char(g.scene,g.animations);
 robots=ROOM.robots.map(p=>{const c=new Char(r.scene,r.animations,{robot:true});c.home=p;c.eye=c.model.getObjectByName('LaserEye');return c});
 // measure how far each robot clip turns the eye away from the body's forward, so aiming can compensate
 if(robots.length){const r0=robots[0];SHOOT_DUR=r0.acts.rshoot.getClip().duration;const off=(name,tt)=>{r0.mixer.stopAllAction();const a=r0.acts[name];a.reset().play();a.time=tt;r0.mixer.update(0);r0.root.updateMatrixWorld(true);
  const sp=r0.world('Spine2'),e=V();r0.eye.getWorldPosition(e);const d=e.sub(sp);return Math.atan2(d.x,d.z)-r0.root.rotation.y};
  SHOOT_OFF=off('rshoot',SHOT_AT);IDLE_OFF=off('ridle',0);r0.mixer.stopAllAction();r0.cur=null}
 // weapon into right hand, posed from rifle idle
 girl.anim('idle',{fade:0});girl.mixer.update(.5);girl.root.updateMatrixWorld(true);
 const hand=girl.bone('RightHand');weaponPivot=new THREE.Group();scene.add(weaponPivot);
 const wm=w.scene;wm.traverse(o=>{if(o.isMesh)o.castShadow=true});wm.position.set(.12,.06,0);weaponPivot.add(wm);
 muzzle=new THREE.Object3D();muzzle.position.set(.55,.04,0);wm.add(muzzle);
 const hp=V();hand.getWorldPosition(hp);weaponPivot.position.copy(hp);weaponPivot.quaternion.setFromAxisAngle(V(0,1,0),-Math.PI/2);
 weaponPivot.updateMatrixWorld(true);hand.attach(weaponPivot);
 // holstered copy on the back for non-rifle animations
 const sp=girl.bone('Spine2');const hol=new THREE.Group();scene.add(hol);const hw=wm.clone();hw.position.set(0,0,0);hol.add(hw);
 const spp=V();sp.getWorldPosition(spp);hol.position.copy(spp).add(V(.05,-.05,-.24));hol.quaternion.setFromEuler(new THREE.Euler(0,0,Math.PI/2+.45));hol.updateMatrixWorld(true);sp.attach(hol);
 const RIFLE=new Set(['idle','run','fire','strafe','walk','hit','jump','crouchidle','crouchfire','die']); // repair.fbx is hands-only: rifle goes on the back
 girl.onAnim=n=>{weaponPivot.visible=RIFLE.has(n);hol.visible=!weaponPivot.visible};girl.onAnim('idle');
 window.__dbg={girl,camera,orbit,THREE,FREE,t:()=>simT,robots,offs:()=>[SHOOT_OFF,IDLE_OFF,SHOOT_DUR],beam,spark,V,sfx:SFX};
 // jet flame on the back
 flame=new THREE.Mesh(new THREE.ConeGeometry(.16,.9,12,1,true),new THREE.MeshBasicMaterial({color:0x7fe9ff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));
 flame.geometry.translate(0,-.45,0);const sp2=girl.bone('Spine1');const fl=new THREE.Group();sp2.add(fl);fl.scale.setScalar(1/ (sp2.getWorldScale(V()).x||1));fl.position.set(0,0,-18);fl.add(flame);flame.rotation.x=0.2;flame.visible=false;
 resize();$('pct').textContent='Ready. Space pauses, ← → change beat.';$('start').style.display='inline-block';
 ROOM.ready&&ROOM.ready();setWorld(BEATS[0].st);requestAnimationFrame(frame);
 $('start').onclick=()=>{SFX.init();SFX.ctx?.resume();$('load').style.display='none';runFrom(0)};
 $('snd').onclick=()=>{SFX.init();const on=$('snd').getAttribute('aria-pressed')!=='true';$('snd').setAttribute('aria-pressed',on);$('snd').textContent=on?'Sound on':'Sound off';SFX.mute(!on)};
 document.addEventListener('pointerdown',()=>{SFX.init();if(!paused)SFX.ctx?.resume()},{once:true});
})().catch(e=>{$('pct').textContent='Could not load the scene: '+e.message;console.error(e)});
