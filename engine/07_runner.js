// ===== ENGINE 07 · beat runner, timeline chips, transport buttons, click-to-pause =====
// ---------- runner + UI ----------
let cur=0,paused=false,speed=1,done=false;
async function runFrom(i,prelude){RUN++;const id=RUN;done=false;cur=i;setWorld(BEATS[i].st);ui();
 try{if(prelude)await prelude();
  for(let j=i;j<BEATS.length;j++){if(id!==RUN)return;cur=j;ui();if(j>i&&BEATS[j].st)Object.assign(W,{});await BEATS[j].run();if(!(BEATS[j+1]&&BEATS[j+1].flow))await wait(.5)}   // flow:true = the next beat continues straight on (no 0.5 s pause)
  done=true;ui()}catch(e){if(e!==CANCEL)console.error(e)}}
window.__run={cur:()=>cur,done:()=>done,n:()=>BEATS.length,runFrom,beats:()=>BEATS.map(b=>({s:b.s,t:b.t}))};window.__room=ROOM;   // for tools (check_room.py)
function ui(){const b=BEATS[cur];$('paused').style.display=paused&&!done?'block':'none';$('note').style.display=b.note?'block':'none';$('nt').textContent=b.note||'';$('on').textContent=`Beat ${cur+1} of ${BEATS.length} · ${b.s}`;$('oh').textContent=b.t;
 [...$('chips').children].forEach((c,i)=>{c.classList.toggle('on',i===cur);c.classList.toggle('done',i<cur);c.setAttribute('aria-selected',i===cur)});
 $('chips').children[cur]?.scrollIntoView({block:'nearest',inline:'nearest'});$('play').textContent=done?'Replay':paused?'Play':'Pause'}
$('chips').innerHTML=BEATS.map((b,i)=>`<button class="chip" role="tab" data-i="${i}">${i+1}. ${b.s}<small>${b.t}</small></button>`).join('');
$('chips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(c){paused=false;runFrom(+c.dataset.i)}});
$('play').onclick=()=>{if(ED.on){setEdit(false);return}if(done){paused=false;runFrom(0);return}paused=!paused;ui()};
$('next').onclick=()=>{paused=false;runFrom(Math.min(cur+1,BEATS.length-1))};
$('prev').onclick=()=>{paused=false;runFrom(Math.max(cur-1,0))};
const SPD=[1,1.5,.5];$('spd').onclick=()=>{speed=SPD[(SPD.indexOf(speed)+1)%3];$('spd').textContent=`Speed ${speed}×`};
if(ROOM.fail){$('fail').onclick=()=>{paused=false;runFrom(ROOM.fail.beat,ROOM.fail.prelude)}}else $('fail').hidden=true;
$('free').onclick=()=>{const on=!orbit.enabled;if(!on&&ED.on){ED.on=false;$('edit').setAttribute('aria-pressed',false);$('lreset').hidden=$('lcopy').hidden=true;$('edithint').style.display='none';DRAGS().forEach(g=>g.userData.helper.visible=false)}orbit.enabled=on;$('view').classList.toggle('free',on);(ROOM.hideInFree||[]).forEach(o=>o.visible=!on);
 if(on){FREE.follow=true;FREE.busy=false;FREE.off.set(-10,12,16);orbit.target.copy(girl.pos).add(V(0,1,0));camera.position.copy(orbit.target).add(FREE.off)}else camSnap=true;freeLabel()};
{let down=null;renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
 renderer.domElement.addEventListener('pointerup',e=>{if(!down||orbit.enabled||done)return;const m=Math.hypot(e.clientX-down[0],e.clientY-down[1]);down=null;if(m<6){paused=!paused;ui()}})}
