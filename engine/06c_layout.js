// ===== ENGINE 06c · layout as data (rooms/<room>/layout.json → LAYOUT) + relative positions =====
// build.py puts `const LAYOUT=<layout.json>` (or null) ahead of the engine; a room without layout.json never calls any of this.
// Plate frame (as Gundy's plates draw it): x = metres east from the west wall (door A side), y = metres north from the SOUTH wall, h = height.
// World frame: x the same, z = width/2 − y (north = −z), y up. LY converts, keeps named objects as live anchors, and resolves position specs:
//   'C2.W s1.3'  = the standing spot 0.5 m west of cover C2, then 1.3 m south     'B w4.5 s2.9'  = 4.5 m west, 2.9 m south of door B's centre
//   parts: c (centre, default) · W E N S (0.5 m out from that side, middle of the side) · NW NE SW SE (the same at a corner) · room-defined (F.pit …)
//   offsets: e/w (x), n/s (z, north = −z), u/d (y), metres, any order, may repeat.
// North-wall frame (Dec 10): an object may give yN (metres from the NORTH wall to its north edge, or to the point) instead of y,
//   so it stays on / at the same distance from the north wall when the room's width changes (rect, robots, LY.zN for points).
const LY={
 L:null,X:0,HZ:0,HY:0,CLR:.5,A:{},
 init(L){this.L=L;this.X=L.room.length;this.HZ=L.room.width/2;this.HY=L.room.height;return this},
 z(y){return this.HZ-y},                                        // plate y → world z
 zN(yN){return -this.HZ+yN},                                    // metres from the north wall → world z
 yOf(o){return o.yN!=null&&o.y==null?2*this.HZ-o.yN-(o.d||0):o.y},   // plate y of an object given from the north wall
 // rectangle → {x0,x1,z0,z1,cx,cz,w,d,h} in world metres. Forms: {x,y,w,d} corner + size · {x0,x1,y0,y1} corners · {at,w,d} centred on a spec
 rect(o){let r;if(o.yN!=null&&o.y==null)o={...o,y:this.yOf(o)};
  if(o.at){const c=this.pt(o.at);r={cx:c.x,cz:c.z,w:o.w,d:o.d}}
  else if(o.x0!=null&&o.y0!=null){r={cx:(o.x0+o.x1)/2,cz:this.HZ-(o.y0+o.y1)/2,w:o.x1-o.x0,d:o.y1-o.y0}}
  else if(o.x0!=null){r={cx:(o.x0+o.x1)/2,cz:0,w:o.x1-o.x0,d:0}}
  else r={cx:o.x+o.w/2,cz:this.HZ-(o.y+o.d/2),w:o.w,d:o.d,x0:o.x,x1:o.x+o.w,z0:this.HZ-(o.y+o.d),z1:this.HZ-o.y};
  if(r.x0==null){r.x0=o.x0??r.cx-r.w/2;r.x1=o.x1??r.cx+r.w/2;r.z0=o.y1!=null?this.HZ-o.y1:r.cz-r.d/2;r.z1=o.y0!=null?this.HZ-o.y0:r.cz+r.d/2}
  r.h=o.h;return r},
 // a point on a wall: N/S walls by x (from the west wall) and height; inset = distance off the wall into the room
 wall(side,x,h=0,inset=0){const s=side==='N'?-1:1;return V(x,h,s*(this.HZ-inset))},
 wallSign(side){return side==='N'?-1:1},
 // named anchors: get() → {cx,cz,hw,hd,y?,parts?:{name:()=>V}} read live (draggables follow their current position)
 def(name,get){this.A[name]=get;return get},
 rectAnchor(get){return()=>{const r=get();return {cx:r.cx,cz:r.cz,hw:r.w/2,hd:r.d/2,y:r.y||0}}},
 part(a,p){const c=this.CLR,X=a.cx,Z=a.cz,y=a.y||0,hw=a.hw||0,hd=a.hd||0;
  switch(p){case 'c':return V(X,y,Z);case 'W':return V(X-hw-c,y,Z);case 'E':return V(X+hw+c,y,Z);case 'N':return V(X,y,Z-hd-c);case 'S':return V(X,y,Z+hd+c);
   case 'NW':return V(X-hw-c,y,Z-hd-c);case 'NE':return V(X+hw+c,y,Z-hd-c);case 'SW':return V(X-hw-c,y,Z+hd+c);case 'SE':return V(X+hw+c,y,Z+hd+c)}
  if(a.parts&&a.parts[p])return a.parts[p]();throw new Error('layout: unknown part .'+p)},
 pt(spec){const m=/^\s*([A-Za-z0-9_]+)(?:\.([A-Za-z]+))?((?:\s+[ewnsud]-?[\d.]+)*)\s*$/.exec(spec);if(!m)throw new Error('layout: bad position "'+spec+'"');
  const g=this.A[m[1]];if(!g)throw new Error('layout: unknown name "'+m[1]+'" in "'+spec+'"');const p=this.part(g(),m[2]||'c');
  for(const t of (m[3]||'').trim().split(/\s+/).filter(Boolean)){const v=+t.slice(1);switch(t[0]){case 'e':p.x+=v;break;case 'w':p.x-=v;break;case 'n':p.z-=v;break;case 's':p.z+=v;break;case 'u':p.y+=v;break;case 'd':p.y-=v}}
  return p},
 // route: named hero waypoints from layout.json "route" → live V
 route(name){const s=this.L.route&&this.L.route[name];if(s==null)throw new Error('layout: no route point "'+name+'"');return this.pt(s)},
 between(a,b,t=.5){return V().lerpVectors(this.pt(a),this.pt(b),t)},
 pose(name,yaw){return()=>[...this.route(name).toArray(),yaw]},               // st.p for a beat: LY.pose('c2_peek',yaw)
 // robots from layout.json "robots": [{id, wave, on: floor|ceiling|N|S, x, y (floor/ceiling) or h (walls), at?}] → RPOS rows [x,y,z,yaw]
 robotPos(inset=.03){const out=(this.L.robots||[]).map(d=>{const yaw=d.yaw??-Math.PI/2;if(d.zone)return [0,0,0,yaw];   // zone robots: placed below
  if(d.at){const p=this.pt(d.at);return [p.x,d.on==='ceiling'?this.HY:0,p.z,yaw]}
  if(d.on==='N'||d.on==='S')return [d.x,d.h,this.wallSign(d.on)*(this.HZ-inset),yaw];return [d.x,d.on==='ceiling'?this.HY:0,d.yN!=null?this.zN(d.yN):this.z(d.y),yaw]});
  this._inset=inset;this.placeRobots(out);return out},
 robotSurface(i){const d=this.L.robots[i];return d.on||(d.zone&&(this.L.zones[d.zone]||{}).on)||'floor'},
 // ---------- robots by zone (FRAMEWORK 10 point 6) ----------
 // layout.json "zones": {name: {x,y,w,d} | {x0,x1,y0,y1} | {between:[A,B], pad} | {at, w, d};  on: floor|ceiling|N|S (default floor);
 //   walls: {on:'N', x0, x1, h:[lo,hi]};  aim: a route name or position spec (or a list) = where the hero fights them from}
 // robot {"id":"R2","wave":1,"zone":"lane"}: the spot is chosen when the room loads and again after Edit layout (placeRobots):
 // not on / next to cover or a keep-out (LY.keepOut), at least 1.6 m from other robots and minDist (default 5 m) from the aim points, a clear line to the aim point(s) (LY.blockers),
 // spread out inside the zone, then nearest the zone centre. Deterministic (no Math.random): the same layout gives the same spots.
 keepOut:()=>[],     // room: () => [[x0,x1,z0,z1], …] floor areas a robot may not land in (covers are added automatically)
 blockers:()=>[],    // room: () => [[x0,x1,y0,y1,z0,z1], …] boxes a firing line may not cross (covers are added automatically)
 zoneRect(Z){const H=this.HZ,c=.6;let r;
  if(Z.between){const [a,b]=Z.between.map(n=>{const g=this.A[n];if(!g)throw new Error('layout: zone names unknown '+n);return g()}),pad=Z.pad??1;
   const L=a.cx<=b.cx?a:b,R=a.cx<=b.cx?b:a;r={x0:L.cx+(L.hw||0)+.5,x1:R.cx-(R.hw||0)-.5,z0:Math.min(a.cz-(a.hd||0),b.cz-(b.hd||0))-pad,z1:Math.max(a.cz+(a.hd||0),b.cz+(b.hd||0))+pad}}
  else{const q=this.rect(Z);r={x0:q.x0,x1:q.x1,z0:q.z0,z1:q.z1}}
  if(Z.on==='N'||Z.on==='S'){r.x0=Z.x0??r.x0;r.x1=Z.x1??r.x1}
  r.x0=Math.max(r.x0,c);r.x1=Math.min(r.x1,this.X-c);r.z0=Math.max(r.z0,-H+c);r.z1=Math.min(r.z1,H-c);return r},
 coverBoxes(){return Object.values(this.L.covers||{}).map(c=>{const n=Object.keys(this.L.covers).find(k=>this.L.covers[k]===c),g=this.A[n],a=g?g():null,r=this.rect(c);
  const x=a?a.cx:r.cx,z=a?a.cz:r.cz;return [x-r.w/2,x+r.w/2,0,c.h||1.2,z-r.d/2,z+r.d/2]})},
 aims(Z){return [].concat(Z.aim||[]).map(a=>this.L.route&&this.L.route[a]!=null?this.route(a):this.pt(a))},
 placeRobots(pos){const R=this.L.robots||[],Zs=this.L.zones||{},inset=this._inset??.03;if(!R.some(d=>d.zone))return;
  const covers=this.coverBoxes(),keep=[...covers.map(b=>[b[0],b[1],b[4],b[5]]),...this.keepOut()],block=[...covers,...this.blockers()];
  const taken=R.map((d,i)=>d.zone?null:V(pos[i][0],pos[i][1],pos[i][2])).filter(Boolean),inZone={};this.placed={};
  R.forEach((d,i)=>{if(!d.zone)return;const Z=Zs[d.zone];if(!Z)throw new Error('layout: unknown zone '+d.zone+' for '+d.id);
   const on=Z.on||'floor',r=this.zoneRect(Z),aims=this.aims(Z),cands=[],st=Z.step||.5,mid=V((r.x0+r.x1)/2,0,(r.z0+r.z1)/2);
   if(on==='N'||on==='S'){const [lo,hi]=Z.h||[2,this.HY-1.5],z=this.wallSign(on)*(this.HZ-inset);for(let x=r.x0;x<=r.x1+1e-6;x+=st)for(let h=lo;h<=hi+1e-6;h+=st)cands.push(V(x,h,z))}
   else{const y=on==='ceiling'?this.HY:0;for(let x=r.x0;x<=r.x1+1e-6;x+=st)for(let z=r.z0;z<=r.z1+1e-6;z+=st)cands.push(V(x,y,z))}
   const eye=p=>on==='ceiling'?V(p.x,this.HY-1.6,p.z):on==='floor'?V(p.x,1.6,p.z):V(p.x,p.y+.3,p.z+(on==='N'?.6:-.6));
   let best=null,bs=-1e9,bc=0;
   for(const p of cands){
    if(on==='floor'&&keep.some(k=>p.x>k[0]-.75&&p.x<k[1]+.75&&p.z>k[2]-.75&&p.z<k[3]+.75))continue;   // robot radius 0.45 + 0.3 clear
    const dmin=taken.reduce((m,q)=>Math.min(m,Math.hypot(p.x-q.x,(p.y-q.y)*.5,p.z-q.z)),99);if(dmin<1.6)continue;
    if(aims.some(a=>Math.hypot(p.x-a.x,p.z-a.z)<(Z.minDist??5)))continue;   // not on top of where she fights from
    const e=eye(p),clear=aims.filter(a=>{const t=a.clone().add(V(0,1.2,0));return !block.some(b=>{const u=segBoxT(e,t,b,.3);return u>=0&&u<.97}) /* 0.3 m spare round covers: her muzzle is not exactly at the aim point */}).length;
    const mine=(inZone[d.zone]||[]).reduce((m,q)=>Math.min(m,p.distanceTo(q)),99);
    const sc=clear*100+Math.min(mine,6)*2-V(p.x,0,p.z).distanceTo(mid)*.3;if(sc>bs+1e-9){bs=sc;best=p;bc=clear}}
   if(!best){console.warn('layout: no free spot in zone',d.zone,'for',d.id);best=V(mid.x,on==='ceiling'?this.HY:0,mid.z)}
   pos[i][0]=best.x;pos[i][1]=best.y;pos[i][2]=best.z;taken.push(best);(inZone[d.zone]=inZone[d.zone]||[]).push(best);
   this.placed[d.id]={zone:d.zone,x:+best.x.toFixed(2),y:+best.y.toFixed(2),z:+best.z.toFixed(2),clearLines:aims.length?bc+' of '+aims.length:'no aim'}})},
 robotIds(){return (this.L.robots||[]).map(d=>d.id)},
 // robots by name: LY.ids('R1-R5','R7') → indices (st.dead / wait / gone, dropWave); LY.rb('R3') → the robot
 ids(...a){const ix=Object.fromEntries(this.robotIds().map((id,i)=>[id,i]));return a.flatMap(s=>{const m=/^([A-Za-z]*)(\d+)-\1?(\d+)$/.exec(s);
  if(m){const o=[];for(let i=+m[2];i<=+m[3];i++){if(!((m[1]+i) in ix))throw new Error('layout: unknown robot '+m[1]+i);o.push(ix[m[1]+i])}return o}
  if(!(s in ix))throw new Error('layout: unknown robot '+s);return [ix[s]]})},
 rb(id){return robots[this.ids(id)[0]]},
 // solids for tools/check_room.py and the camera: draggable groups with userData {w,d,h,id|name}
 solidsOf(groups,kind='cover'){return groups.filter(g=>g.visible!==false).map(g=>{const u=g.userData,p=g.position;return {name:u.id||u.name,kind,box:[p.x-u.w/2,p.x+u.w/2,p.y,p.y+u.h,p.z-u.d/2,p.z+u.d/2]}})},
 doorSolid(name,d){if(d.leaf.position.y>=3||!d.leaf.visible)return [];const b=new THREE.Box3().setFromObject(d.leaf);return [{name:'door '+name,kind:'door',box:[b.min.x,b.max.x,b.min.y,b.max.y,b.min.z,b.max.z]}]},
};
if(LAYOUT)LY.init(LAYOUT);
window.__LY=LY;   // tools (check_room.py lists the spots chosen for zone robots)
