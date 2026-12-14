// ===== ENGINE 08 · Edit layout (free camera only): drag room-declared objects on the floor, height locked =====
// ---------- Edit layout (free camera only): drag covers / platforms on the floor, height locked ----------
const ED={on:false,drag:null,off:V(),planeY:0,helpers:[],hover:null};
const DRAGS=()=>ROOM.edit?ROOM.edit.drags():[];
const rc=new THREE.Raycaster(),ndc=new THREE.Vector2();
DRAGS().forEach(g=>{const h=new THREE.BoxHelper(g,0xffb627);h.visible=false;scene.add(h);g.userData.helper=h});
function rayFrom(e){const r=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);rc.setFromCamera(ndc,camera);return rc}
function pickDrag(e){const hits=rayFrom(e).intersectObjects(DRAGS(),true);if(!hits.length)return null;let o=hits[0].object;while(o&&!o.userData.kind)o=o.parent;return o?{g:o,pt:hits[0].point}:null}
function footprint(g){const {x,z}=g.position,u=g.userData;return [x-u.w/2,x+u.w/2,z-u.d/2,z+u.d/2]}
function overlaps(g,x,z){const u=g.userData,a=[x-u.w/2-.1,x+u.w/2+.1,z-u.d/2-.1,z+u.d/2+.1];
 const others=DRAGS().filter(o=>o!==g).map(footprint);
 others.push(...(ROOM.edit.blockers?ROOM.edit.blockers(g):[]));                                   // room-specific no-go footprints [x0,x1,z0,z1]
 return others.some(b=>a[0]<b[1]&&a[1]>b[0]&&a[2]<b[3]&&a[3]>b[2])}
function checkReach(){ROOM.edit.check?ROOM.edit.check():$('editwarn').textContent=''}
function moveTo(g,x,z){const B=ROOM.edit.bounds;x=clamp(x,B.x[0]+g.userData.w/2,B.x[1]);z=clamp(z,B.z[0]+g.userData.d/2,B.z[1]-g.userData.d/2);if(overlaps(g,x,z))return;g.position.x=x;g.position.z=z;g.userData.helper.update();ROOM.edit.onMoved&&ROOM.edit.onMoved(g);checkReach()}
function setEdit(on){ED.on=on;FREE.last=performance.now();FREE.busy=false;$('edit').setAttribute('aria-pressed',on);$('lreset').hidden=$('lcopy').hidden=!on;$('edithint').style.display=on?'block':'none';$('lcopytxt').hidden=true;
 DRAGS().forEach(g=>{g.userData.helper.visible=on;g.userData.helper.update()});
 if(on){if(!orbit.enabled)$('free').click();paused=true;ui();checkReach()} else {paused=false;runFrom(cur)}}
if(ROOM.edit)$('edit').onclick=()=>setEdit(!ED.on);else $('edit').hidden=true;
$('lreset').onclick=()=>{DRAGS().forEach(g=>{g.position.x=g.userData.home[0];g.position.z=g.userData.home[1];g.userData.helper.update();ROOM.edit.onMoved&&ROOM.edit.onMoved(g)});checkReach()};
$('lcopy').onclick=()=>{const f=v=>v.toFixed(2);const lines=[ROOM.edit.copyHeader||'Layout (metres; heights fixed)',...DRAGS().map(g=>`${g.userData.name}: x ${f(g.position.x)}, y ${f(g.position.z)}`)];
 const txt=lines.join('\n'),ta=$('lcopytxt');ta.value=txt;
 navigator.clipboard?.writeText(txt).then(()=>{$('lcopy').textContent='Copied ✓';setTimeout(()=>$('lcopy').textContent='Copy layout',1500)}).catch(()=>{ta.hidden=false;ta.select()})};
$('view').addEventListener('pointerdown',e=>{if(!ED.on||e.button!==0)return;const h=pickDrag(e);if(!h)return;e.stopPropagation();e.preventDefault();
 ED.drag=h.g;ED.planeY=h.pt.y;ED.off.set(h.g.position.x-h.pt.x,0,h.g.position.z-h.pt.z);h.g.userData.helper.material.color.set(0x38e1e6);$('view').style.cursor='grabbing'},{capture:true});
addEventListener('pointermove',e=>{if(!ED.on)return;
 if(ED.drag){const pl=new THREE.Plane(V(0,1,0),-ED.planeY),pt=V();if(rayFrom(e).ray.intersectPlane(pl,pt))moveTo(ED.drag,pt.x+ED.off.x,pt.z+ED.off.z);return}
 const h=e.target===renderer.domElement?pickDrag(e):null;if(ED.hover&&ED.hover!==h?.g)ED.hover.userData.helper.material.color.set(0xffb627);ED.hover=h?.g||null;
 if(ED.hover)ED.hover.userData.helper.material.color.set(0x38e1e6);$('view').style.cursor=ED.hover?'grab':''});
addEventListener('pointerup',()=>{if(ED.drag){ED.drag.userData.helper.material.color.set(0xffb627);ED.drag=null;$('view').style.cursor=''}});
addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();$('play').click()}if(e.code==='ArrowRight')$('next').click();if(e.code==='ArrowLeft')$('prev').click()});
window.__edit={drags:DRAGS,moveTo,setEdit};   // for tools: check_room.py --move NAME=x,z
