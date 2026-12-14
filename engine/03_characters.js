// ===== ENGINE 03 · asset loading, Char class (Mixamo rigs), world state + HUD setters =====
// ---------- characters ----------
const loader=new GLTFLoader(); const prog={};
async function load(url){if(window.__ASSETS&&window.__ASSETS[url]){prog[url]=[1,1];showProg();const bin=Uint8Array.from(atob(window.__ASSETS[url].trim()),c=>c.charCodeAt(0));return new Promise((res,rej)=>loader.parse(bin.buffer,'',res,rej))}   // standalone build: assets embedded, works from file://
 const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);const total=+r.headers.get('Content-Length')||0;
 const rd=r.body.getReader();const parts=[];let got=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;prog[url]=[got,Math.max(total,got)];showProg()}
 const txt=new TextDecoder().decode(await new Blob(parts).arrayBuffer());const bin=Uint8Array.from(atob(txt.trim()),c=>c.charCodeAt(0));
 return new Promise((res,rej)=>loader.parse(bin.buffer,'',res,rej))}
function showProg(){let l=0,t=0;for(const k in prog){l+=prog[k][0];t+=prog[k][1]}$('pbf').style.width=(t?l/t*100:0)+'%';$('pct').textContent=`Loading room and characters… ${(l/1048576).toFixed(1)} of ${(t/1048576).toFixed(1)} MB`}
// Mixamo hips track is in the rig's local space: X = side, Y = forward, Z = up. Lock X/Y (root motion), keep Z (bob) unless listed.
function stripRoot(clips,noUp=[]){for(const c of clips){for(const tr of c.tracks){if(/Hips\.position$/.test(tr.name)){const v=tr.values;const x0=v[0],y0=v[1],z0=v[2];for(let i=0;i<v.length;i+=3){v[i]=x0;v[i+1]=y0;if(noUp.includes(c.name))v[i+2]=z0}}}}}
class Char{
 constructor(src,clips,{robot=false}={}){
  this.root=new THREE.Group(); this.pitch=new THREE.Group(); this.pitch.position.y=1; this.root.add(this.pitch);
  this.model=robot?SkeletonUtils.clone(src):src; this.model.position.y=-1; this.pitch.add(this.model);
  this.model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false}});
  this.mixer=new THREE.AnimationMixer(this.model); this.acts={}; for(const c of clips)this.acts[c.name]=this.mixer.clipAction(c);
  this.cur=null; this.yaw=0; this.robot=robot; scene.add(this.root);
 }
 bone(n){return this.model.getObjectByName('mixamorig'+n)}
 anim(name,{fade=.25,ts=1,once=false}={}){if(!this.robot&&USE_UE&&UE_ALIAS[name]&&this.acts[UE_ALIAS[name]])name=UE_ALIAS[name];const a=this.acts[name];if(!a)return;a.timeScale=ts;
  if(this.cur===a&&!once)return; a.reset();a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat);a.clampWhenFinished=true;a.enabled=true;a.setEffectiveWeight(1);
  if(this.cur&&this.cur!==a)a.crossFadeFrom(this.cur,fade,false); a.play(); this.cur=a; this.onAnim&&this.onAnim(name)}
 get pos(){return this.root.position}
 setYaw(y){this.yaw=y;this.root.rotation.y=y}
 world(n){const b=this.bone(n);const p=V();b.getWorldPosition(p);return p}
}
let girl,robots=[],weaponPivot,muzzle,flame;

// ---------- world state (rooms add their own fields with Object.assign(W,{...})) ----------
const W={g:1,suck:0,combat:false,alarm:false,heavy:false,lane:false};
function setG(v){if(!W.silent&&W.g!==v&&v>=.9)SFX.grav(v<W.g);W.g=v;const e=$('gv');e.textContent=v.toFixed(1)+' g';e.style.color=v>1.5?'var(--amber)':v<.9?'var(--cyan)':'var(--ink)';$('gs').textContent=ROOM.gLabel?ROOM.gLabel(v):'ship-down (−Z)'}
function flash(big,small,col){const e=$('flash');$('fb').textContent=big;$('fs').textContent=small;e.style.color=col;e.style.textShadow=`0 0 28px ${col}, 0 4px 0 rgba(0,0,0,.6)`;W.flashT=simT}
function holdBar(k,label){if(label)$('bart').textContent=label;W.hold=k;const e=$('bar');if(k==null){e.style.display='none';return}e.style.display='block';$('bf').style.width=(k*100)+'%'}
function say(t){$('cap').textContent=t}
function robotDead(r,inst){r.state='dead';r.shotAt=r.backAt=0;r.root.rotation.x=0;r.root.position.y=r.base.y;r.pitch.rotation.set(0,0,0);r.pitch.position.y=1;
 r.anim('rdie',{once:true,fade:inst?0:.12});
 if(inst){const a=r.acts.rdie;a.time=a.getClip().duration;r.mixer.update(0);return}
 spark(r.root.position.clone().add(V(0,1.4,0)),0xffc04d,24,5);spark(r.root.position.clone().add(V(0,1.0,0)),0xff7a2a,14,3);SFX.die(r.root.position)}
function robotReset(r){r.state='alive';r.root.visible=true;r.root.position.set(...r.home);r.base=r.root.position.clone();r.root.rotation.set(0,r.home[3]??-Math.PI/2,0);r.yaw=r.root.rotation.y;r.anim('ridle',{fade:0});r.acts.ridle.time=Math.random()*r.acts.ridle.getClip().duration;r.fireT=1+Math.random()*2;r.phase=Math.random()*6.3;r.shotAt=r.backAt=0;r.pitch.rotation.set(0,0,0);r.pitch.position.y=1}
// setWorld: jump straight to a beat's start state (s = BEATS[i].st). Generic parts here; room-specific parts in ROOM.apply(s).
function setWorld(s){W.silent=true;W.hold=null;W.flashT=-99;
 for(const t of tweens.splice(0))t.rej?.(CANCEL);
 W.lane=!!s.lane; setG(s.g); W.heavy=s.g>1.5; W.combat=!!s.combat; W.alarm=!!s.alarm;
 robots.forEach((r,i)=>{robotReset(r);if(s.hideRobots){r.state='waiting';r.root.visible=false}if((s.dead||[]).includes(i))robotDead(r,true);if((s.gone||[]).includes(i)){r.state='gone';r.root.visible=false}});
 holdBar(null); if(flame)flame.visible=false; girl.pitch.rotation.x=0;
 ROOM.apply&&ROOM.apply(s);
 const [x,y,z,yaw]=typeof s.p==='function'?s.p():s.p; girl.pos.set(x,y,z); girl.setYaw(yaw); girl.anim(s.anim||'idle',{fade:0,once:!!s.animEnd});if(s.animEnd){const a=girl.acts[s.anim];a.time=a.getClip().duration;girl.mixer.update(0)}
 camSnap=true;W.silent=false;
}
