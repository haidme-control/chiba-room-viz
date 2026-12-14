// ===== ENGINE 01 · core: imports, helpers, renderer, textures, geometry helpers =====
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
const $=id=>document.getElementById(id);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const lerp=THREE.MathUtils.lerp, clamp=THREE.MathUtils.clamp;
const ease=k=>k<.5?2*k*k:1-((-2*k+2)**2)/2;

// ---------- renderer / scene ----------
const CAPTURE=/[?&]capture\b/.test(location.search);   // ?capture → keeps the drawing buffer for frame-stepped video export
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:CAPTURE});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
renderer.domElement.className='gl'; $('view').appendChild(renderer.domElement);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x05070a);
const camera=new THREE.PerspectiveCamera(55,1,0.1,600);
camera.position.set(-3,4,4);
const orbit=new OrbitControls(camera,renderer.domElement); orbit.enabled=false; orbit.target.set(18,3,0);
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize); resize();

// ---------- textures / materials ----------
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t}
const gridTex=(bg,ln,rep)=>canvasTex(256,256,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=ln;g.lineWidth=3;g.strokeRect(0,0,w,h);g.lineWidth=1;g.globalAlpha=.5;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke()},rep);
const hazard=(rep)=>canvasTex(128,32,(g,w,h)=>{g.fillStyle='#14171a';g.fillRect(0,0,w,h);g.fillStyle='#f2b01e';for(let i=-2;i<6;i++){g.beginPath();g.moveTo(i*32,h);g.lineTo(i*32+16,0);g.lineTo(i*32+32,0);g.lineTo(i*32+16,h);g.fill()}},rep);
const labelTex=(txt,col,bg)=>canvasTex(256,128,(g,w,h)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}g.fillStyle=col;let fs=78;g.font=`700 ${fs}px "Barlow Condensed",sans-serif`;while(g.measureText(txt).width>w-12&&fs>20){fs-=4;g.font=`700 ${fs}px "Barlow Condensed",sans-serif`}g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h/2+4)});
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,metalness:.15,...o});
const matFloor=M(0xffffff,{map:gridTex('#3a454e','#5b6b77',[6,3])});
const matWall=M(0xffffff,{map:gridTex('#262e35','#36424c',[12,5]),side:THREE.DoubleSide});
const matPlat=M(0x76838d), matDeck=M(0xffffff,{map:gridTex('#56636d','#76848f',[1,1])}), matCover=M(0x58636b), matDark=M(0x1b2227);
// ---------- image textures from Framework/textures (build.py ships the ones a room names; TEX_AVAIL = {name: url}) ----------
// TEX(name,{rep,off,srgb}) → THREE.Texture or null (room falls back to its procedural look). Crops: off/rep in UV, v measured from the BOTTOM.
// texMat(name,{rep,off,color,ns,rk,mat}) → MeshStandardMaterial with the colour map plus <name>_normal (strength ns, default .7) / <name>_roughness (contrast rk) when present.
const TEXL=new THREE.TextureLoader(), TEX_BASE={}, TEX_WAIT=[];
function TEX(name,{rep=[1,1],off=[0,0],srgb=true}={}){const url=TEX_AVAIL[name];if(!url)return null;
 let b=TEX_BASE[name];if(!b){b=TEX_BASE[name]={img:null,clones:[]};const src=(window.__ASSETS&&window.__ASSETS[url])||url;
  TEX_WAIT.push(new Promise(res=>new THREE.ImageLoader().load(src,img=>{b.img=img;for(const c of b.clones){c.image=img;c.needsUpdate=true}res()},undefined,()=>{console.warn('texture failed',name);res()})))}
 const t=new THREE.Texture();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.repeat.set(...rep);t.offset.set(...off);
 if(b.img){t.image=b.img;t.needsUpdate=true}else b.clones.push(t);return t}
function texMat(name,o={}){const map=TEX(name,o);if(!map)return null;const opt={map,roughness:1,metalness:.25};
 const n=TEX(name+'_normal',{...o,srgb:false});if(n){opt.normalMap=n;const k=o.ns??.7;opt.normalScale=new THREE.Vector2(k,k)}
 const r=TEX(name+'_roughness',{...o,srgb:false});if(r)opt.roughnessMap=r;
 const m=new THREE.MeshStandardMaterial({color:o.color??0xffffff,...opt,...(o.mat||{})});
 // rk: roughness-map contrast around mid grey (1 = as painted, 1.5 = 50 % stronger variation)
 if(r&&o.rk&&o.rk!==1){const k=o.rk.toFixed(3);m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('roughnessFactor *= texelRoughness.g;',`roughnessFactor *= clamp(.5+(texelRoughness.g-.5)*${k},.04,1.);`)};m.customProgramCacheKey=()=>'rk'+k}
 return m}
// ---------- geometry helpers (room files build with these) ----------
const room=new THREE.Group(); scene.add(room);
function box(w,h,d,mat,x,y,z,par=room){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;par.add(m);return m}
function plane(w,h,mat,x,y,z,rx=0,ry=0,par=room){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.set(rx,ry,0);m.receiveShadow=true;par.add(m);return m}
function door(x,y,z,ry,label){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;room.add(g);
 const fr=M(0x0f8f86,{emissive:0x0b6f69,emissiveIntensity:.6});box(.3,3.4,.3,fr,-1.65,1.7,0,g);box(.3,3.4,.3,fr,1.65,1.7,0,g);box(3.6,.3,.3,fr,0,3.4,0,g);
 const leaf=box(3,3,.15,M(0x3b4952),0,1.5,.05,g); const t=plane(1.6,.8,new THREE.MeshBasicMaterial({map:labelTex(label,'#38e1e6'),transparent:true}),0,4.1,.2,0,0,g);return {g,leaf}}
const stripe=(x,z,w,d,y=0.012)=>{const m=plane(w,d,new THREE.MeshStandardMaterial({map:hazard([Math.max(1,d/1),1]),roughness:.7}),x,y,z,-Math.PI/2,0);m.rotation.z=Math.PI/2;return m};
const decal=(txt,col,x,y,z,s=1.6,ry=0)=>{const m=plane(2*s,s,new THREE.MeshBasicMaterial({map:labelTex(txt,col),transparent:true,depthWrite:false}),x,y,z,-Math.PI/2,0);m.rotation.z=ry;return m};
const sprite=(txt,col,x,y,z,s=1,par=room)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:labelTex(txt,col),transparent:true,depthWrite:false}));m.scale.set(2*s,s,1);m.position.set(x,y,z);par.add(m);return m};
const P=(x,y,z)=>V(x,y,z);
