// ===== ENGINE 04 · sound: everything synthesised with Web Audio, no files =====
// ---------- sound (synthesised with Web Audio: no external files) ----------
// Recorded sounds (Framework/sounds/, shipped by build.py when room.js names them): SFX.use({shot:['01_rifle_shot_1',gain],...})
// replaces that engine sound with the file; anything not mapped stays synthesised. Positional calls keep the distance fall-off.
const SFX=(()=>{let ctx=null,SMAP={},SBUF={},SRAW={},master,noiseBuf,loops={},muted=false,blastBus,rvb,tOff=0;
 const now=()=>ctx.currentTime+tOff;   // tOff: offline audio export replays logged events at their own times (tools/capture.py --audio)
 function init(){if(ctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();for(const n in SRAW)decode(n);master=ctx.createGain();master.gain.value=.8;
  const comp=ctx.createDynamicsCompressor();master.connect(comp);comp.connect(ctx.destination);
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const loopNoise=(type,f,q)=>{const n=ctx.createBufferSource();n.buffer=noiseBuf;n.loop=true;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ctx.createGain();g.gain.value=0;n.connect(fl);fl.connect(g);g.connect(master);n.start();return {g,fl}};
  loops.wind=loopNoise('bandpass',700,.6); loops.jet=loopNoise('lowpass',900,.7); loops.rumble=loopNoise('lowpass',180,.5);
  const osc=(type,f)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=f;const g=ctx.createGain();g.gain.value=0;o.connect(g);g.connect(master);o.start();return {o,g}};
  loops.alarm=osc('square',660); loops.hum=osc('sine',55); loops.hum2=osc('sine',110); loops.repair=osc('sawtooth',110);
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1200;loops.alarm.g.disconnect();loops.alarm.g.connect(lp);lp.connect(master);
  const sr=ctx.sampleRate,L=Math.floor(sr*2.2),ir=ctx.createBuffer(2,L,sr);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lpS=0;
   for(let i=0;i<L;i++){const t=i/sr,k=Math.min(.92,.15+t*.55);lpS+=(Math.random()*2-1-lpS)*(1-k);d[i]=lpS*Math.exp(-t*3.1)*(t<.004?t/.004:1)}
   for(const [ms,a] of [[11,.9],[23,.7],[35,.6],[52,.45],[71,.35],[96,.25]]){const i0=Math.floor((ms+c*3)*sr/1000);for(let j=0;j<240&&i0+j<L;j++)d[i0+j]+=a*(Math.random()*2-1)*Math.exp(-j/60)}
   for(const f of [317,529,863,1240,1710,2390]){const ph=Math.random()*6.28;for(let i=0;i<Math.min(L,sr*.9);i++)d[i]+=.03*Math.sin(6.2832*f*i/sr+ph)*Math.exp(-i/sr*4.5)}}
  rvb=ctx.createConvolver();rvb.buffer=ir;const wet=ctx.createGain();wet.gain.value=.6;rvb.connect(wet);wet.connect(master);
  blastBus=ctx.createGain();const sh=ctx.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(2.6*x)/Math.tanh(2.6)}
  sh.curve=cv;sh.oversample='4x';blastBus.connect(sh);sh.connect(master);sh.connect(rvb);
 }
 function decode(n){if(!ctx||!SRAW[n]||SBUF[n])return;ctx.decodeAudioData(SRAW[n].slice(0)).then(b=>{SBUF[n]=b;for(const k in SMAP)if(SMAP[k][0]===n&&loops[k])attachLoop(k)}).catch(e=>console.warn('sound',n,e))}
 // a looping layer (hum, alarm, wind, rumble, jet, repair) mapped to a file: the file loops under the same state-driven volume; gain scales it
 function attachLoop(k){const L=loops[k],m=SMAP[k];if(!L||L.sample||!SBUF[m[0]])return;const src=ctx.createBufferSource();src.buffer=SBUF[m[0]];src.loop=true;
  const kg=ctx.createGain();kg.gain.value=m[1];const g=ctx.createGain();g.gain.value=0;src.connect(kg);kg.connect(g);g.connect(master);src.start();
  L.g.gain.cancelScheduledValues(0);L.g.gain.value=0;L.g=g;L.sample=true}
 // o.hero: volume by distance from the HERO instead of the camera — full up to o.near m, fading (squared) to o.min at o.far m
 const heroVol=(p,o)=>{if(!p||typeof girl==='undefined'||!girl)return vol(p);const k=clamp((girl.pos.distanceTo(p)-(o.near??4))/((o.far??30)-(o.near??4)),0,1),mn=o.min??.05;return mn+(1-mn)*(1-k)*(1-k)};
 function sample(n,g,p,o){const s=ctx.createBufferSource();s.buffer=SBUF[n];const gn=ctx.createGain();gn.gain.value=g*(o&&o.hero?heroVol(p,o):vol(p));s.connect(gn);gn.connect(master);s.start(now())}
 const vol=p=>p?clamp(1.25-camera.position.distanceTo(p)/28,.12,1):1;
 function tone({type='sine',f=440,f2,dur=.2,g=.3,at=0,p,out}){if(!ctx||muted)return;const t=now()+at,o=ctx.createOscillator(),gn=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  gn.gain.setValueAtTime(g*vol(p),t);gn.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(gn);gn.connect(out||master);o.start(t);o.stop(t+dur+.02)}
 function noise({dur=.2,g=.3,type='lowpass',f=1000,f2,q=.7,at=0,p,out}){if(!ctx||muted)return;const t=now()+at,n=ctx.createBufferSource();n.buffer=noiseBuf;const fl=ctx.createBiquadFilter();fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);
  const gn=ctx.createGain();gn.gain.setValueAtTime(g*vol(p),t);gn.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(fl);fl.connect(gn);gn.connect(out||master);n.start(t,Math.random());n.stop(t+dur+.02)}
 const set=(node,v,tc=.08)=>{if(ctx)node.gain.setTargetAtTime(muted?0:v,now(),tc)};
 const api={init,
  get ctx(){return ctx},
  mute(m){muted=m;if(ctx)master.gain.setTargetAtTime(m?0:.8,now(),.05)},
  pause(p){if(!ctx)return;p?ctx.suspend():ctx.resume()},
  shot(p){noise({dur:.09,g:.45,type:'bandpass',f:2400,f2:700,q:.9,p});tone({type:'square',f:180,f2:60,dur:.08,g:.18,p})},
  laser(p){tone({type:'sawtooth',f:2200,f2:260,dur:.28,g:.16,p});tone({type:'sine',f:1400,f2:180,dur:.3,g:.12,p})},
  step(p){tone({f:70,f2:38,dur:.22,g:.42,p});noise({dur:.12,g:.12,f:300,p})},
  slam(p){tone({f:60,f2:28,dur:.5,g:.7,p});noise({dur:.35,g:.45,f:900,f2:120,p});tone({type:'square',f:320,f2:140,dur:.12,g:.1,at:.02,p})},
  die(p){noise({dur:.5,g:.4,type:'bandpass',f:1600,f2:200,q:1.2,p});tone({type:'sawtooth',f:520,f2:70,dur:.7,g:.14,p});tone({f:55,f2:30,dur:.6,g:.45,at:.45,p})},
  button(){tone({type:'square',f:520,dur:.08,g:.12});tone({type:'square',f:780,dur:.12,g:.12,at:.09})},
  grav(up){tone({type:'sawtooth',f:up?90:320,f2:up?320:70,dur:1.1,g:.22});tone({f:up?45:160,f2:up?160:35,dur:1.2,g:.3})},
  boom(){noise({dur:2.2,g:.9,f:1800,f2:60});tone({f:48,f2:22,dur:2,g:.8});noise({dur:.4,g:.5,type:'highpass',f:3000,at:.05})},
  seal(){noise({dur:.6,g:.3,type:'highpass',f:4000,f2:1200});tone({type:'square',f:240,f2:120,dur:.15,g:.18,at:.35});tone({f:660,dur:.18,g:.12,at:.55});tone({f:990,dur:.25,g:.12,at:.72})},
  door(){tone({type:'sawtooth',f:70,f2:110,dur:1.1,g:.12});noise({dur:1.1,g:.12,f:500})},
  stepLight(p,run){tone({f:run?140:120,f2:65,dur:.09,g:run?.22:.17,p});noise({dur:.05,g:run?.12:.08,type:'bandpass',f:2600,q:1.5,p})},
  clank(p){tone({type:'square',f:420,f2:180,dur:.07,g:.12,p});noise({dur:.05,g:.15,type:'highpass',f:3000,p})},
  jump(){noise({dur:.15,g:.12,f:800})},
  // grenade detonation in a steel chamber: arrival delay by distance, supersonic crack, chest thump, roaring body, shrapnel rattling on steel, chamber reverb
  blast(p){if(!ctx||muted)return;const o=blastBus,at=p?Math.min(.06,camera.position.distanceTo(p)/343):0;
   noise({dur:.025,g:1.1,type:'highpass',f:900,at,p,out:o});noise({dur:.06,g:.8,type:'bandpass',f:3500,f2:900,q:.6,at,p,out:o});
   tone({f:78,f2:26,dur:.6,g:1.15,at,p,out:o});tone({f:150,f2:48,dur:.2,g:.7,at,p,out:o});tone({type:'triangle',f:52,f2:30,dur:.9,g:.5,at:at+.01,p,out:o});
   noise({dur:1.15,g:.95,type:'lowpass',f:3600,f2:110,q:.4,at,p,out:o});noise({dur:.5,g:.55,type:'bandpass',f:1100,f2:220,q:.7,at:at+.008,p,out:o});
   for(let i=0;i<20;i++){const dt=.05+Math.pow(Math.random(),1.6)*.85,fade=1-dt/1.0;
    noise({dur:.012+Math.random()*.03,g:.32*fade,type:'bandpass',f:1800+Math.random()*5200,q:3+Math.random()*4,at:at+dt,p,out:o});
    if(i%3===0)tone({type:'triangle',f:1400+Math.random()*3200,f2:900+Math.random()*900,dur:.06+Math.random()*.1,g:.07*fade,at:at+dt,p,out:rvb})}
   noise({dur:2.2,g:.32,type:'lowpass',f:240,f2:45,at:at+.04,p,out:o})},
  whoosh(){noise({dur:.35,g:.16,type:'bandpass',f:500,f2:1800,q:1.1})},                                                       // throw release
  crack(p){noise({dur:.25,g:.35,type:'highpass',f:1800,f2:600,p});tone({type:'square',f:210,f2:90,dur:.18,g:.15,p})},       // hull plate cracking
  zap(p){noise({dur:.32,g:.4,type:'bandpass',f:3400,f2:1500,q:2.5,p});tone({type:'sawtooth',f:118,f2:96,dur:.4,g:.13,p});noise({dur:.05,g:.35,type:'highpass',f:5000,at:.12,p})},   // electric discharge (Room 4)
  land(){tone({f:65,f2:32,dur:.35,g:.55});noise({dur:.2,g:.2,f:500})},
  // continuous layers, updated every frame
  update(){if(!ctx)return;const t=simT;
   set(loops.hum.g,.035);set(loops.hum2.g,.015);
   set(loops.alarm.g,W.alarm?.05:0,.02);if(W.alarm)loops.alarm.o.frequency.setTargetAtTime(Math.floor(t*2.6)%2?880:620,now(),.01);
   set(loops.wind.g,(W.suck||0)*.5);loops.wind.fl.frequency.setTargetAtTime(500+250*Math.sin(t*1.7),now(),.1);
   set(loops.rumble.g,(W.suck||0)*.35+(W.shake||0)*2);
   set(loops.jet.g,flame&&flame.visible?.35:0,.04);
   set(loops.repair.g,W.hold!=null?.07:0,.05);if(W.hold!=null)loops.repair.o.frequency.setTargetAtTime(110+260*W.hold,now(),.05)}
 };
 // recorded-sound override: api.use({engineName:['file',gain,{hero:true,near,far,min}?]}); variants 'stepLight:run', 'grav:up', 'grav:down' pick by the call's argument — fetches SND_AVAIL files (data URLs in the standalone build)
 for(const k of Object.keys(api)){const f=api[k];if(typeof f!=='function'||['init','mute','pause','update'].includes(k))continue;
  api[k]=(...a)=>{const v=k==='stepLight'?(a[1]?':run':''):k==='grav'?(a[0]?':up':':down'):'',m=SMAP[k+v]||SMAP[k];if(m&&ctx&&!muted&&SBUF[m[0]]){sample(m[0],m[1],a.find(v=>v&&v.isVector3),m[2]);return}return f(...a)}}
 // voice-over / one-off clips: SFX.use({vo_intro:['Intro_voice',.7]}) then  await SFX.voice('vo_intro')  → resolves with the clip length (s), 0 if unavailable.
 // Waits up to 3 s for the file to decode. Plays to the end; SFX.stopVoices() is available but nothing calls it.
 const VOICES=new Set();
 api.voice=async k=>{const m=SMAP[k];if(!m||!ctx||muted)return m&&SBUF[m[0]]?SBUF[m[0]].duration:0;const t0=performance.now();
  while(!SBUF[m[0]]&&performance.now()-t0<3000)await new Promise(r=>setTimeout(r,50));const b=SBUF[m[0]];if(!b)return 0;
  const s=ctx.createBufferSource();s.buffer=b;const g=ctx.createGain();g.gain.value=m[1];s.connect(g);g.connect(master);s.start(now());VOICES.add(s);s.onended=()=>VOICES.delete(s);return b.duration};
 api.stopVoices=()=>{for(const s of VOICES){try{s.stop()}catch(e){}}VOICES.clear()};
 api.use=map=>{for(const k in map){const [n,g=1,o]=[].concat(map[k]);const url=typeof SND_AVAIL!=='undefined'&&SND_AVAIL[n];if(!url){console.warn('sound file not shipped:',n);continue}
  SMAP[k]=[n,g,o];if(SRAW[n])continue;const src=(window.__ASSETS&&window.__ASSETS[url])||url;
  fetch(src).then(r=>r.arrayBuffer()).then(b=>{SRAW[n]=b;decode(n)}).catch(e=>console.warn('sound',n,e))}};
 const ser=a=>a.map(v=>v&&v.isVector3?{v3:[v.x,v.y,v.z]}:v);
 for(const k of Object.keys(api)){const f=api[k];if(typeof f!=='function'||['init','mute','pause','update','use','stopVoices'].includes(k))continue;
  api[k]=(...a)=>{if(window.__sfxLog){const c=camera.position;const g=typeof girl!=='undefined'&&girl?girl.pos:c;window.__sfxLog.push(['E',simT,k,ser(a),[c.x,c.y,c.z],[g.x,g.y,g.z]])}return f(...a)}}
 const upd=api.update;api.update=()=>{if(window.__sfxLog)window.__sfxLog.push(['U',simT,W.alarm?1:0,W.suck||0,W.shake||0,flame&&flame.visible?1:0,W.hold==null?null:W.hold]);upd()};
 api.__setT=t=>{tOff=t};
 api.__smap=()=>JSON.parse(JSON.stringify(SMAP));api.__ready=()=>Object.values(SMAP).every(m=>SBUF[m[0]]);   // capture.py: replay recorded sounds offline
 return api;
})();
