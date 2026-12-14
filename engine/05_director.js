// ===== ENGINE 05 · director: sim-time tweens, movement (walk/roll/jump), combat, robots =====
// ---------- director (sim-time tweens, cancellable) ----------
const CANCEL={cancel:1}; addEventListener('unhandledrejection',e=>{if(e.reason===CANCEL)e.preventDefault()}); let simT=0, RUN=0; const tweens=[];
function tween(dur,fn){const id=RUN;return new Promise((res,rej)=>tweens.push({t0:simT,dur:Math.max(dur,1e-4),fn,res,rej,id}))}
const wait=s=>tween(s,()=>{});
function updTweens(){for(let i=tweens.length-1;i>=0;i--){const t=tweens[i];if(t.id!==RUN){tweens.splice(i,1);t.rej(CANCEL);continue}const k=clamp((simT-t.t0)/t.dur,0,1);t.fn&&t.fn(k);if(k>=1){tweens.splice(i,1);t.res()}}}
const yawTo=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
function shortA(a,b){let d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d}
async function face(c,target,dur=.3){const y0=c.yaw,dy=shortA(y0,yawTo(c.pos,target));await tween(dur,k=>c.setYaw(y0+dy*ease(k)))}
const WALK_MUL=1.2, WALKS=new Set(['normwalk','heavy','brace','rwalk']);
// metres per footstep, from each clip's own stride
// ---- animation source switch: true = Unreal GASP clips (walk, platform jumps, landings, fall); false = previous Mixamo set ----
const USE_UE=false;
const UE_ALIAS={normwalk:'uewalk',land:'uelandst'};
const UE_WALK_V=2.0;   // m/s of M_Neutral_Walk_Loop_F (8 m in 121 frames)
const STRIDE={heavy:.75,normwalk:USE_UE?1.0:.85,run:1.1,brace:.55};
// Running_Dive_Roll: the clip's own hips travel (4.96 m), sampled per frame and normalised, drives the root so the feet don't slide
const ROLL_D=4.958, ROLL_PROF=[-0.000,0.024,0.042,0.059,0.077,0.099,0.128,0.158,0.188,0.219,0.251,0.284,0.317,0.350,0.383,0.417,0.450,0.485,0.519,0.553,0.587,0.621,0.656,0.692,0.727,0.759,0.783,0.799,0.812,0.818,0.821,0.824,0.829,0.836,0.846,0.858,0.872,0.884,0.894,0.902,0.908,0.913,0.918,0.923,0.928,0.934,0.940,0.946,0.951,0.956,0.961,0.965,0.969,0.973,0.977,0.981,0.985,0.989,0.992,0.995,0.997,0.999,1.000];
async function roll(c,to,ts=1){const a=c.pos.clone();await face(c,to,.15);const dur=c.acts.roll.getClip().duration/ts;c.anim('roll',{fade:.12,ts,once:true});SFX.jump();
 const n=ROLL_PROF.length-1;let thud=false;await tween(dur,k=>{const f=k*n,i=Math.min(n-1,Math.floor(f)),u=ROLL_PROF[i]+(ROLL_PROF[i+1]-ROLL_PROF[i])*(f-i);c.pos.lerpVectors(a,to,u);
  if(!thud&&k>.47){thud=true;SFX.land();puff(c.pos)}});c.pos.copy(to)}
// Looking Around: startled by the alarm, steps back ~0.8 m then partly forward; root follows the clip's own hips travel (metres, every 3rd frame)
const LOOK_PROF=[-0.000,0.000,-0.000,-0.003,-0.021,-0.050,-0.096,-0.148,-0.192,-0.219,-0.241,-0.267,-0.302,-0.344,-0.396,-0.452,-0.501,-0.537,-0.557,-0.569,-0.587,-0.616,-0.652,-0.685,-0.712,-0.734,-0.749,-0.760,-0.768,-0.774,-0.780,-0.784,-0.788,-0.791,-0.795,-0.798,-0.800,-0.792,-0.768,-0.724,-0.661,-0.590,-0.516,-0.451,-0.400,-0.364,-0.338,-0.322,-0.314,-0.313,-0.320,-0.335,-0.355,-0.376,-0.396,-0.412,-0.425,-0.435,-0.443,-0.449,-0.451,-0.453,-0.453,-0.454,-0.454], LOOK_DUR=6.467;
async function lookAround(c,ts=1){const a=c.pos.clone(),f=V(Math.sin(c.yaw),0,Math.cos(c.yaw));c.anim('look',{fade:.3,ts,once:true});const n=LOOK_PROF.length-1;
 await tween(LOOK_DUR/ts,k=>{const x=k*n,i=Math.min(n-1,Math.floor(x)),u=LOOK_PROF[i]+(LOOK_PROF[i+1]-LOOK_PROF[i])*(x-i);c.pos.copy(a).addScaledVector(f,u)})}
// at 2 g the heavy walk breaks into a dive roll after every 2 s of walking (the roll shortens to fit if less than 4.96 m is left, down to ~2.2 m)
const HEAVY_ROLL_EVERY=2.0;
async function walkSeg(c,a,b,anim,speed){const d=V(b.x-a.x,0,b.z-a.z).length();if(d<1e-3)return;const y0=c.yaw,dy=shortA(y0,yawTo(a,b));
 let stepT=0;await tween(d/speed,k=>{c.pos.lerpVectors(a,b,k);c.setYaw(y0+dy*Math.min(1,k*5));if(c===girl&&STRIDE[anim]){const s=Math.floor(k*d/STRIDE[anim]);if(s!==stepT){stepT=s;if(anim==='heavy'){puff(c.pos);SFX.step(c.pos)}else SFX.stepLight(c.pos,anim==='run')}}})}
async function walk(c,pts,{anim='normwalk',speed=1.6,ts=1}={}){if(WALKS.has(anim)){speed*=WALK_MUL;ts*=WALK_MUL}if(USE_UE&&anim==='normwalk'&&c===girl)ts=speed/UE_WALK_V;c.anim(anim,{ts});
 const auto=c===girl&&anim==='heavy'&&W.heavy;let tw=0;
 for(const p of pts){const b=p.clone();
  while(true){const a=c.pos.clone(),dir=V(b.x-a.x,0,b.z-a.z),L=dir.length();if(L<1e-3)break;dir.normalize();
   if(!auto){await walkSeg(c,a,b,anim,speed);break}
   const wd=Math.min(L,Math.max(0,HEAVY_ROLL_EVERY-tw)*speed),m=a.clone().addScaledVector(dir,wd);m.y=b.y;await walkSeg(c,a,m,anim,speed);tw+=wd/speed;
   const rem=L-wd;if(rem<1e-3)break;
   if(rem>=ROLL_D*.45){const to=c.pos.clone().addScaledVector(dir,Math.min(ROLL_D,rem));to.y=b.y;await roll(c,to,.9);c.anim(anim,{ts,fade:.2});tw=0}
   else{await walkSeg(c,c.pos.clone(),b,anim,speed);tw+=rem/speed;break}}}}
// running jump: Jump_Normal keeps its own hip rise (forward travel stripped); the code adds the ledge height change and a smaller arc
// Unreal platform jump: Jump_F_Start_Run (takeoff ≈ frame 9) → Jump_F_Land_Run_Heavy (touchdown ≈ frame 9 of the trimmed clip) → walk
async function jumpUE(c,to,h=.55){const ts=1.25,tk=9/30/ts,airEnd=(c.acts.uejump.getClip().duration)/ts,td=9/30/ts;await face(c,to,.12);
 c.anim('uejump',{fade:.08,ts,once:true});SFX.jump();const a=c.pos.clone();await wait(tk);const air=airEnd-tk+td;let swapped=false;
 await tween(air,k=>{c.pos.lerpVectors(a,to,k);c.pos.y=lerp(a.y,to.y,Math.min(1,ease(k)*1.2))+h*4*k*(1-k);if(!swapped&&k>=(airEnd-tk)/air){swapped=true;c.anim('ueland',{fade:.06,ts,once:true})}});
 c.pos.copy(to);SFX.step(c.pos);await wait(.25);c.anim('normwalk',{fade:.2})}
async function jump(c,to,h=.12,anim='jumpn'){if(USE_UE&&c===girl)return jumpUE(c,to,Math.max(.45,h*3));const ts=1.15,dur=c.acts[anim].getClip().duration/ts;await face(c,to,.12);c.anim(anim,{fade:.08,ts,once:true});SFX.jump();const a=c.pos.clone();
 await tween(dur,k=>{const kk=clamp((k-.06)/.66,0,1);c.pos.lerpVectors(a,to,kk);c.pos.y=lerp(a.y,to.y,Math.min(1,ease(kk)*1.25))+h*4*kk*(1-kk)});SFX.step(c.pos);c.anim('normwalk',{fade:.15})}
async function play(c,name,dur,o={}){c.anim(name,{once:true,fade:.2,...o});await wait(dur)}
function chest(c){return c.world('Spine2')}
async function shoot(r,{shots=6}={}){while(r.state==='waiting'||r.state==='dropping'&&r.root.position.y>r.base.y+.01)await wait(.1);await face(girl,r.root.position,.25);girl.anim('fire',{fade:.15});
 for(let i=0;i<shots;i++){const m=V();muzzle.getWorldPosition(m);const tgt=r.root.position.clone().add(V((Math.random()-.5)*.4,1.3+Math.random()*.6,(Math.random()-.5)*.4));beam(m,tgt,0xffd27a,.03,.08);SFX.shot(girl.pos);spark(tgt,0xffc04d,6,2.5);if(i===0)hitReact(r);await wait(.13)}
 robotDead(r)}
function laser(r,hit){const e=V();r.eye.getWorldPosition(e);SFX.laser(e);let t=chest(girl).add(hit?V(0,0,0):V((Math.random()-.5)*2.4,(Math.random()-.2)*1.4,(Math.random()-.5)*2.4));
 if(ROOM.solids){let k=1,by=null;for(const s of ROOM.solids())if(s.kind!=='target'){const u=segBoxT(e,t,s.box);if(u>.02&&u<k){k=u;by=s.name}}   // a laser that meets cover stops on it
  if(by){t=e.clone().lerp(t,k);if(hit&&window.__beamLog)window.__beamLog.push([simT,0,0,0,0,0,0,'hit through '+by])}}
 beam(e,t,0xff2a1a,.05,.22);beam(e,t,0xffb0a0,.015,.22);spark(t,0xff5a3a,8,2)}
// robot shooting: play Robot_shoot3, fire the eye laser on the shot frame, return to idle
let SHOOT_OFF=0, IDLE_OFF=0, SHOOT_DUR=1.2; const SHOT_AT=.38;
function robotShoot(r,hit=false){if(r.state!=='alive')return;r.anim('rshoot',{once:true,fade:.15});r.shotAt=simT+SHOT_AT;r.hit=hit;r.backAt=simT+SHOOT_DUR*.92}
// robots drop in from above one after another, landing with the hero's Hard_Landing clip
async function dropRobot(r){const y0=r.base.y,H=11;r.root.visible=true;r.state='dropping';r.root.rotation.y=r.yaw=yawTo(r.root.position,girl.pos);
 r.anim('ridle',{fade:0});r.root.position.y=y0+H;await tween(.8,k=>{r.root.position.y=y0+H*(1-k*k)});r.root.position.y=y0;
 r.anim('rland',{once:true,fade:.04});W.pulse=.22;const c=r.root.position;SFX.slam(c);landFX(c.clone());   // dust ring + sparks (engine 06b)

 await wait(r.acts.rland.getClip().duration*.85);if(r.state==='dropping'){r.anim('ridle',{fade:.35});r.state='alive'}}
async function dropWave(order){const all=[];for(const i of order){all.push(dropRobot(robots[i]));await wait(.55+Math.random()*.35)}await Promise.all(all)}
function updRobots(dt){for(const r of robots){if(!r.root.visible)continue;r.mixer.update(dt);if(r.state!=='alive')continue;
 const shooting=r.cur===r.acts.rshoot;
 if(r.shotAt&&simT>=r.shotAt){r.shotAt=0;laser(r,r.hit)}
 if(r.backAt&&simT>=r.backAt){r.backAt=0;r.anim('ridle',{fade:.3})}
 if(W.combat&&r.root.position.distanceTo(girl.pos)<26){const off=shooting?SHOOT_OFF:IDLE_OFF;const dy=shortA(r.yaw,yawTo(r.root.position,girl.pos)-off);r.yaw+=dy*Math.min(1,dt*4);r.root.rotation.y=r.yaw;
  r.fireT-=dt;if(r.fireT<=0&&!shooting){r.fireT=2.0+Math.random()*1.8;robotShoot(r)}}}}
