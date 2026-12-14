// ===== ENGINE 09 · minimap (top view, north up). Room draws its static shapes in ROOM.drawMap() =====
const mc=$('mc'),mg=mc.getContext('2d');const mx=x=>10+(x-ROOM.size.x[0])/(ROOM.size.x[1]-ROOM.size.x[0])*580,mz=z=>10+(z-ROOM.size.z[0])/(ROOM.size.z[1]-ROOM.size.z[0])*280;
function rect(x0,z0,x1,z1,f,s){mg.fillStyle=f;mg.fillRect(mx(x0),mz(z0),mx(x1)-mx(x0),mz(z1)-mz(z0));if(s){mg.strokeStyle=s;mg.strokeRect(mx(x0),mz(z0),mx(x1)-mx(x0),mz(z1)-mz(z0))}}
function dot(x,z,r,c){mg.fillStyle=c;mg.beginPath();mg.arc(mx(x),mz(z),r,0,7);mg.fill()}
function drawMap(){mg.clearRect(0,0,600,300);ROOM.drawMap&&ROOM.drawMap();
 for(const r of robots){if(!r.root.visible)continue;dot(r.root.position.x,r.root.position.z,6,r.state==='alive'?'#ff4d42':'#6b3a36')}
 const p=girl.pos;dot(p.x,p.z,7,'#38e1e6');mg.strokeStyle='#38e1e6';mg.lineWidth=3;mg.beginPath();mg.moveTo(mx(p.x),mz(p.z));mg.lineTo(mx(p.x+Math.sin(girl.yaw)*1.6),mz(p.z+Math.cos(girl.yaw)*1.6));mg.stroke();mg.lineWidth=1;
 mg.fillStyle='#9fb0ba';mg.font='600 16px "Barlow Condensed"';(ROOM.mapLabels||[]).forEach(([t,x,z])=>mg.fillText(t,mx(x),mz(z)))}
