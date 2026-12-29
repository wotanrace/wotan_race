// DOPE — Assalto ao Caminhão de Gasolina (Wotan Race)
// Página única, abre e joga. Física arcade própria, Three.js 0.160 vendorizado em js/ (CDN jsdelivr, versão fixa).
// EXCOMMUNICADO: guard do site entra no index.html (placeholder comentado);
// este arquivo não tranca nada por conta própria.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const $ = id => document.getElementById(id);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const lerp = (a,b,t)=>a+(b-a)*t;
const KMH = 3.6;
const params = new URLSearchParams(location.search);
const DEMO = params.has('demo');

// ---------- config / mission (com defaults se o fetch falhar) ----------
const DEFAULT_MISSION = { track:{a:270,b:155,roadWidth:24},
  player:{theta:0,lane:-4.5,startSpeedKmh:100},
  truck:{theta:0.135,lane:3.5,cruiseSpeedKmh:82,fleeSpeedKmh:118},
  timeLimitSec:180, baseReward:10000, drainSeconds:8, drainRadiusM:16 };
let MISSION = DEFAULT_MISSION, CONFIG = { workerUrl:'', version:'dope1' };
async function loadJson(url, fallback){
  try{ const r = await fetch(url,{cache:'no-cache'}); if(r.ok) return {...fallback, ...(await r.json())}; }catch(e){}
  return fallback;
}

// ---------- placar (worker opcional: 1 GET token + 1 POST, sem polling) ----------
let runToken = null, runId = null;
async function fetchToken(){
  if(!CONFIG.workerUrl) return;
  try{
    const r = await fetch(CONFIG.workerUrl.replace(/\/$/,'')+'/token');
    if(r.ok){ const j = await r.json(); runToken = j.token||null; runId = j.run_id||j.runId||null; }
  }catch(e){ /* largada nunca bloqueia por placar */ }
}
async function postScore(tempoMs, pontuacao){
  if(!CONFIG.workerUrl) return 'local';
  try{
    const r = await fetch(CONFIG.workerUrl.replace(/\/$/,'')+'/score',{
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ run_id: runId, token: runToken, tempo_ms: tempoMs, pontuacao }) });
    return r.ok ? 'online' : 'local';
  }catch(e){ return 'local'; }
}

// ---------- áudio sintetizado (WebAudio, zero arquivos) ----------
const AudioSys = {
  ctx:null, engineOsc:null, engineGain:null,
  init(){
    if(this.ctx) { if(this.ctx.state==='suspended') this.ctx.resume(); return; }
    try{
      this.ctx = new (window.AudioContext||window.webkitAudioContext)();
      this.engineOsc = this.ctx.createOscillator(); this.engineOsc.type='sawtooth';
      const lp = this.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=420;
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value=0.0;
      this.engineOsc.connect(lp).connect(this.engineGain).connect(this.ctx.destination);
      this.engineOsc.start();
    }catch(e){}
  },
  engine(speedKmh, nitro){
    if(!this.ctx) return;
    this.engineOsc.frequency.value = 55 + speedKmh*1.15 + (nitro?45:0);
    this.engineGain.gain.value = 0.028;
  },
  blip(freq, dur, type='square', vol=0.12, slideTo=null){
    if(!this.ctx) return;
    const t=this.ctx.currentTime, o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(freq,t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t+dur);
  },
  noise(dur, vol=0.2, freq=1800){
    if(!this.ctx) return;
    const t=this.ctx.currentTime, len=this.ctx.sampleRate*dur;
    const buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
    const src=this.ctx.createBufferSource(); src.buffer=buf;
    const f=this.ctx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq;
    const g=this.ctx.createGain(); g.gain.value=vol;
    src.connect(f).connect(g).connect(this.ctx.destination); src.start(t);
  },
  shot(){ this.noise(0.14,0.30,1400); this.blip(160,0.10,'square',0.14,60); },
  impact(){ this.noise(0.10,0.20,2600); this.blip(900,0.07,'triangle',0.10,300); },
  crash(){ this.noise(0.28,0.34,300); this.blip(70,0.25,'sine',0.25,40); },
  reload(){ this.blip(500,0.06,'square',0.08); setTimeout(()=>this.blip(800,0.06,'square',0.08),180); },
  success(){ [523,659,784,1046].forEach((f,i)=>setTimeout(()=>this.blip(f,0.32,'triangle',0.16),i*130)); },
  fail(){ [392,311,233].forEach((f,i)=>setTimeout(()=>this.blip(f,0.4,'triangle',0.16),i*190)); }
};

// ---------- renderer / cena ----------
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio||1, 1.25));
renderer.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b14);
scene.fog = new THREE.Fog(0x070b14, 90, 430);
const camera = new THREE.PerspectiveCamera(68, innerWidth/innerHeight, 0.1, 900);
addEventListener('resize', ()=>{
  camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x1c2b20, 1.9));
const moon = new THREE.DirectionalLight(0xaac4ff, 1.7); moon.position.set(-120,180,-80); scene.add(moon);

// ---------- pista: anel elíptico (Outer Ring limitado) ----------
let A=270, B=155, ROAD_W=24, HALF=12;
function trackPoint(theta, lane=0, out=new THREE.Vector3()){
  const cx=A*Math.cos(theta), cz=B*Math.sin(theta);
  // normal horizontal aproximada (radial)
  let nx=cx/(A*A), nz=cz/(B*B); const nl=Math.hypot(nx,nz)||1; nx/=nl; nz/=nl;
  return out.set(cx+nx*lane, 0, cz+nz*lane);
}
function trackTangent(theta, out=new THREE.Vector3()){
  return out.set(-A*Math.sin(theta),0,B*Math.cos(theta)).normalize();
}
function nearestTheta(p){ return Math.atan2(p.z/B, p.x/A); }
function lateralOf(p){
  const th=nearestTheta(p), c=trackPoint(th,0,_tmpV1);
  let nx=c.x/(A*A), nz=c.z/(B*B); const nl=Math.hypot(nx,nz)||1;
  return { theta:th, lat:((p.x-c.x)*nx+(p.z-c.z)*nz)/nl, nx:nx/nl, nz:nz/nl, center:c };
}
const _tmpV1=new THREE.Vector3(), _tmpV2=new THREE.Vector3(), _tmpV3=new THREE.Vector3();

function canvasTexture(w,h,draw){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.anisotropy=4; t.colorSpace=THREE.SRGBColorSpace;
  return t;
}
const asphaltTex = canvasTexture(512,512,(g,w,h)=>{
  g.fillStyle='#31363e'; g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){ g.fillStyle=`rgba(${140+Math.random()*80|0},${150+Math.random()*80|0},${160+Math.random()*80|0},${Math.random()*0.09})`;
    g.fillRect(Math.random()*w,Math.random()*h,2,2); }
  g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(w*0.30,0,w*0.06,h); g.fillRect(w*0.64,0,w*0.06,h); // trilhos de pneu
  g.fillStyle='#e8f2e9'; g.fillRect(w*0.035,0,7,h); g.fillRect(w*0.955,0,7,h);                 // bordas
  g.fillStyle='#39ff6a'; g.fillRect(w*0.065,0,3,h); g.fillRect(w*0.925,0,3,h);                 // filete neon
  g.fillStyle='#f5f7f2';
  for(const u of [1/3,2/3]) g.fillRect(w*u-4, h*0.08, 8, h*0.42);                              // faixas tracejadas
});
asphaltTex.wrapS=asphaltTex.wrapT=THREE.RepeatWrapping;

function buildTrack(){
  const SEG=256, pos=[], uv=[], idx=[];
  let arc=0, prev=trackPoint(0,0,new THREE.Vector3());
  for(let i=0;i<=SEG;i++){
    const th=i/SEG*Math.PI*2, c=trackPoint(th,0,new THREE.Vector3());
    if(i>0) arc+=c.distanceTo(prev); prev=c;
    const inner=trackPoint(th,-HALF,new THREE.Vector3()), outer=trackPoint(th,HALF,new THREE.Vector3());
    pos.push(inner.x,0,inner.z, outer.x,0,outer.z);
    uv.push(0,arc/14, 1,arc/14);
    if(i<SEG){ const a=i*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  const nrm=new Float32Array(pos.length); for(let i=0;i<pos.length;i+=3) nrm[i+1]=1;
  geo.setAttribute('normal',new THREE.BufferAttribute(nrm,3));
  scene.add(new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:asphaltTex,side:THREE.DoubleSide})));

  // chão escuro ao redor + miolo
  const ground=new THREE.Mesh(new THREE.CircleGeometry(560,48),
    new THREE.MeshBasicMaterial({color:0x0a0f0c}));
  ground.rotation.x=-Math.PI/2; ground.position.y=-0.08; scene.add(ground);

  // barreiras contínuas (instanced) + filete verde
  const NB=200, dummy=new THREE.Object3D();
  const barrier=new THREE.InstancedMesh(new THREE.BoxGeometry(0.7,1.15,9.5),
    new THREE.MeshBasicMaterial({color:0x3d454f}), NB*2);
  const stripe=new THREE.InstancedMesh(new THREE.BoxGeometry(0.74,0.09,9.5),
    new THREE.MeshBasicMaterial({color:0x17b84a}), NB*2);
  let bi=0;
  for(let i=0;i<NB;i++){
    const th=i/NB*Math.PI*2, tan=trackTangent(th,new THREE.Vector3());
    const yaw=Math.atan2(tan.x,tan.z);
    for(const side of [-1,1]){
      const p=trackPoint(th,side*(HALF+0.7),new THREE.Vector3());
      dummy.position.set(p.x,0.57,p.z); dummy.rotation.set(0,yaw,0); dummy.updateMatrix();
      barrier.setMatrixAt(bi,dummy.matrix);
      dummy.position.y=1.12; dummy.updateMatrix(); stripe.setMatrixAt(bi,dummy.matrix);
      bi++;
    }
  }
  scene.add(barrier,stripe);

  // postes de luz (instanced) + poça de luz fake no asfalto
  const NP=56;
  const pole=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09,0.13,8.5,6),
    new THREE.MeshBasicMaterial({color:0x232830}), NP);
  const head=new THREE.InstancedMesh(new THREE.BoxGeometry(0.5,0.18,1.6),
    new THREE.MeshBasicMaterial({color:0xffd9a0}), NP);
  const pool=new THREE.InstancedMesh(new THREE.CircleGeometry(6,20),
    new THREE.MeshBasicMaterial({color:0xffc98a,transparent:true,opacity:0.035,blending:THREE.AdditiveBlending,depthWrite:false}), NP);
  for(let i=0;i<NP;i++){
    const th=i/NP*Math.PI*2, side=i%2?1:-1;
    const p=trackPoint(th,side*(HALF+2.2),new THREE.Vector3());
    const tan=trackTangent(th,new THREE.Vector3()), yaw=Math.atan2(tan.x,tan.z);
    dummy.rotation.set(0,yaw,0); dummy.scale.set(1,1,1);
    dummy.position.set(p.x,4.25,p.z); dummy.updateMatrix(); pole.setMatrixAt(i,dummy.matrix);
    const hp=trackPoint(th,side*(HALF-1.5),new THREE.Vector3());
    dummy.position.set(hp.x,8.5,hp.z); dummy.updateMatrix(); head.setMatrixAt(i,dummy.matrix);
    dummy.rotation.set(-Math.PI/2,0,0); dummy.position.set(hp.x,0.03,hp.z); dummy.updateMatrix();
    pool.setMatrixAt(i,dummy.matrix);
  }
  scene.add(pole,head,pool);

  // skyline: prédios escuros com janelas acesas (instanced, textura procedural)
  const winTex=canvasTexture(128,256,(g,w,h)=>{
    g.fillStyle='#0b0e16'; g.fillRect(0,0,w,h);
    for(let y=6;y<h-8;y+=11) for(let x=6;x<w-8;x+=11){
      if(Math.random()<0.42){ g.fillStyle=Math.random()<0.8?'rgba(255,214,150,.95)':'rgba(160,220,255,.95)';
        g.fillRect(x,y,6,7); }
      else { g.fillStyle='rgba(40,52,72,.8)'; g.fillRect(x,y,6,7); }
    }
  });
  const NB2=170;
  const buildings=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
    new THREE.MeshBasicMaterial({map:winTex,color:0x9fb0c4}), NB2);
  let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
  for(let i=0;i<NB2;i++){
    const th=rnd()*Math.PI*2, outside=i<120;
    const lane=outside? HALF+48+rnd()*160 : -(HALF+58+rnd()*55);
    const p=trackPoint(th,lane,new THREE.Vector3());
    const hgt=16+rnd()*46, wid=14+rnd()*20;
    dummy.position.set(p.x,hgt/2-0.1,p.z); dummy.rotation.set(0,rnd()*Math.PI,0);
    dummy.scale.set(wid,hgt,wid); dummy.updateMatrix(); buildings.setMatrixAt(i,dummy.matrix);
  }
  dummy.scale.set(1,1,1); scene.add(buildings);

  // billboards DOPE / WOTAN
  const signs=[['DOPE','#39ff6a'],['WOTAN RACE','#ffffff'],['BAYVIEW','#39ff6a'],['OUTER RING','#ffb300']];
  signs.forEach(([txt,col],si)=>{
    const tex=canvasTexture(512,160,(g,w,h)=>{
      g.fillStyle='#070a08'; g.fillRect(0,0,w,h);
      g.strokeStyle=col; g.lineWidth=8; g.strokeRect(8,8,w-16,h-16);
      g.fillStyle=col; g.font='italic 900 74px Arial'; g.textAlign='center'; g.textBaseline='middle';
      g.fillText(txt,w/2,h/2+4);
    });
    for(let k=0;k<2;k++){
      const th=(si*2+k)/8*Math.PI*2+0.4;
      const p=trackPoint(th,HALF+13,new THREE.Vector3());
      const m=new THREE.Mesh(new THREE.PlaneGeometry(20,6.2),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
      m.position.set(p.x,7.5,p.z);
      const c=trackPoint(th,0,new THREE.Vector3()); m.lookAt(c.x,7.5,c.z);
      scene.add(m);
      const post=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,5,6),
        new THREE.MeshLambertMaterial({color:0x2c3138}));
      post.position.set(p.x,2.5,p.z); scene.add(post);
    }
  });

  // estrelas + lua
  const starGeo=new THREE.BufferGeometry(), sp=[];
  for(let i=0;i<700;i++){ const a=Math.random()*Math.PI*2, e=Math.random()*0.9+0.15, r=760;
    sp.push(Math.cos(a)*Math.cos(e)*r, Math.sin(e)*r, Math.sin(a)*Math.cos(e)*r); }
  starGeo.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xcfe0ff,size:1.6,sizeAttenuation:false,fog:false})));
  const moonSpr=new THREE.Mesh(new THREE.CircleGeometry(26,32),
    new THREE.MeshBasicMaterial({color:0xe8efff,fog:false}));
  moonSpr.position.set(-420,330,-560); moonSpr.lookAt(0,0,0); scene.add(moonSpr);
}

// ---------- veículos procedurais (fallback decente, nunca plataforma vazia) ----------
const MAT = {
  blackPaint: new THREE.MeshStandardMaterial({color:0x0a0b0d,roughness:0.32,metalness:0.65}),
  glass: new THREE.MeshStandardMaterial({color:0x05070a,roughness:0.08,metalness:0.9}),
  neon: new THREE.MeshBasicMaterial({color:0x39ff6a}),
  tire: new THREE.MeshStandardMaterial({color:0x111214,roughness:0.95}),
  rim: new THREE.MeshStandardMaterial({color:0x9aa3ad,roughness:0.3,metalness:0.9}),
  chrome: new THREE.MeshStandardMaterial({color:0xb8c2cc,roughness:0.22,metalness:0.9}),
  tankMetal: new THREE.MeshStandardMaterial({color:0x8d99a6,roughness:0.35,metalness:0.85}),
  cabPaint: new THREE.MeshStandardMaterial({color:0x27313d,roughness:0.4,metalness:0.5}),
  headlight: new THREE.MeshBasicMaterial({color:0xfff3cf}),
  taillight: new THREE.MeshBasicMaterial({color:0xff2222}),
  amber: new THREE.MeshBasicMaterial({color:0xffb300}),
};
function box(w,h,d,mat,x=0,y=0,z=0){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); return m;
}
function makeWheel(r=0.34,w=0.26){
  const g=new THREE.Group();
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,20),MAT.tire);
  tire.rotation.z=Math.PI/2; g.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(r*0.58,r*0.58,w+0.02,10),MAT.rim);
  rim.rotation.z=Math.PI/2; g.add(rim);
  const spoke=box(w+0.04,r*0.16,r*1.05,MAT.rim); g.add(spoke);
  return g;
}
function blobShadow(w,d,opacity=0.5){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),
    new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity,depthWrite:false}));
  m.rotation.x=-Math.PI/2; m.position.y=0.02; m.name='blob'; return m;
}
// Civic preto tunado, neon verde. Frente = +Z, comprimento ~4.6m.
function buildCivicProcedural(){
  const car=new THREE.Group(), wheels=[];
  car.add(blobShadow(2.5,5.2,0.55));
  const body=box(1.86,0.52,4.55,MAT.blackPaint,0,0.52,0); car.add(body);
  car.add(box(1.78,0.34,1.15,MAT.blackPaint,0,0.42,2.05));            // para-choque/hood baixo
  const hood=box(1.7,0.16,1.5,MAT.blackPaint,0,0.82,1.45); hood.rotation.x=0.06; car.add(hood);
  const cabin=box(1.62,0.55,2.05,MAT.glass,0,1.02,-0.25); car.add(cabin);
  car.add(box(1.66,0.09,2.1,MAT.blackPaint,0,1.33,-0.25));           // teto
  car.add(box(1.9,0.3,0.5,MAT.blackPaint,0,0.34,-2.2));              // para-choque traseiro
  // aerofólio
  car.add(box(0.08,0.42,0.3,MAT.blackPaint,-0.72,1.05,-2.15));
  car.add(box(0.08,0.42,0.3,MAT.blackPaint, 0.72,1.05,-2.15));
  const wing=box(1.95,0.07,0.55,MAT.blackPaint,0,1.3,-2.2); wing.rotation.x=-0.14; car.add(wing);
  car.add(box(1.95,0.05,0.06,MAT.neon,0,1.33,-2.46));
  // saias + filetes neon
  car.add(box(0.06,0.2,3.4,MAT.neon,-0.95,0.3,0)); car.add(box(0.06,0.2,3.4,MAT.neon,0.95,0.3,0));
  car.add(box(1.8,0.06,0.06,MAT.neon,0,0.3,2.56));
  // faróis / lanternas
  car.add(box(0.52,0.16,0.08,MAT.headlight,-0.6,0.66,2.32));
  car.add(box(0.52,0.16,0.08,MAT.headlight, 0.6,0.66,2.32));
  car.add(box(1.7,0.14,0.08,MAT.taillight,0,0.72,-2.46));
  // escape cromado
  const exh=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.3,10),MAT.chrome);
  exh.rotation.x=Math.PI/2; exh.position.set(0.62,0.28,-2.5); car.add(exh);
  for(const [x,z] of [[-0.88,1.55],[0.88,1.55],[-0.88,-1.55],[0.88,-1.55]]){
    const w=makeWheel(0.35,0.28); w.position.set(x,0.35,z); car.add(w); wheels.push(w);
  }
  // underglow verde: plano aditivo + point light
  const glowTex=canvasTexture(128,128,(g,w,h)=>{
    const gr=g.createRadialGradient(64,64,4,64,64,62);
    gr.addColorStop(0,'rgba(57,255,106,.85)'); gr.addColorStop(1,'rgba(57,255,106,0)');
    g.fillStyle=gr; g.fillRect(0,0,w,h);
  });
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(3.6,6.2),
    new THREE.MeshBasicMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  glow.rotation.x=-Math.PI/2; glow.position.y=0.04; glow.name='underglow'; car.add(glow);
  const under=new THREE.PointLight(0x39ff6a,14,7,1.8); under.position.y=0.35; car.add(under);
  // faróis reais (spotlights)
  for(const x of [-0.6,0.6]){
    const s=new THREE.SpotLight(0xffe9bb,420,95,0.5,0.55,1.4);
    s.position.set(x,0.75,2.3);
    s.target.position.set(x*2.2,0,34); car.add(s,s.target);
  }
  return { group:car, wheels };
}
// Caminhão-tanque. Frente = +Z, comprimento ~11m. Hitboxes nomeadas.
function buildTankerProcedural(){
  const truck=new THREE.Group(), wheels=[], hitboxes=[];
  truck.add(blobShadow(3.6,12.4,0.55));
  truck.add(box(2.3,0.5,10.8,MAT.tire,0,0.75,0));                     // chassi
  // cabine
  truck.add(box(2.45,1.5,2.1,MAT.cabPaint,0,1.55,4.35));
  truck.add(box(2.3,0.85,0.12,MAT.glass,0,2.05,5.42));                // para-brisa
  truck.add(box(2.5,0.55,0.5,MAT.chrome,0,0.72,5.45));                // para-choque
  truck.add(box(0.5,0.3,0.1,MAT.headlight,-0.85,1.05,5.62));
  truck.add(box(0.5,0.3,0.1,MAT.headlight, 0.85,1.05,5.62));
  truck.add(box(2.2,0.35,1.9,MAT.cabPaint,0,2.5,4.3));                // teto/defletor
  for(let i=-2;i<=2;i++) truck.add(box(0.16,0.12,0.08,MAT.amber,i*0.45,2.72,5.15));
  // tanque cilíndrico com faixas
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(1.32,1.32,7.4,26),MAT.tankMetal);
  tank.rotation.x=Math.PI/2; tank.position.set(0,2.0,-1.15); truck.add(tank);
  for(const z of [-4.4,-2.6,-0.8,1.0]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.34,0.055,8,30),MAT.chrome);
    ring.position.set(0,2.0,z); truck.add(ring);
  }
  const cap=new THREE.Mesh(new THREE.SphereGeometry(1.32,20,12),MAT.tankMetal);
  cap.scale.z=0.35; cap.position.set(0,2.0,-4.85); truck.add(cap);
  const cap2=cap.clone(); cap2.position.z=2.55; truck.add(cap2);
  truck.add(box(0.7,0.22,6.8,MAT.chrome,0,3.38,-1.15));               // passarela topo
  truck.add(box(1.9,0.16,0.1,MAT.taillight,0,1.05,-5.35));
  // rodas: dianteiras + tandem traseiro
  const wheelPos=[[-1.12,4.15],[1.12,4.15],[-1.12,-3.1],[1.12,-3.1],[-1.12,-4.35],[1.12,-4.35]];
  wheelPos.forEach(([x,z],i)=>{
    const w=makeWheel(0.52,0.4); w.position.set(x,0.52,z); w.name='wheel_'+i;
    truck.add(w); wheels.push(w);
    const hb=box(0.85,1.15,1.15,new THREE.MeshBasicMaterial({visible:false}),x,0.55,z);
    hb.name='hit_tire_'+i; hb.userData.part='tire'; truck.add(hb); hitboxes.push(hb);
  });
  const hEngine=box(2.5,2.3,2.4,new THREE.MeshBasicMaterial({visible:false}),0,1.6,4.4);
  hEngine.name='hit_engine'; hEngine.userData.part='engine'; truck.add(hEngine); hitboxes.push(hEngine);
  const hTank=box(2.75,2.75,7.8,new THREE.MeshBasicMaterial({visible:false}),0,2.0,-1.15);
  hTank.name='hit_tank'; hTank.userData.part='tank'; truck.add(hTank); hitboxes.push(hTank);
  return { group:truck, wheels, hitboxes };
}
// Tenta GLB; se faltar/falhar, fica o procedural. Normaliza escala/orientação.
// No site os GLBs viajam como .glb.b64 (texto, cache versionado); localmente o .glb direto também serve.
function tryLoadGLB(url, targetLength, holder, onReady){
  const loader=new GLTFLoader();
  const onLoad=gltf=>{
    const model=gltf.scene;
    const bbox=new THREE.Box3().setFromObject(model);
    const size=bbox.getSize(new THREE.Vector3());
    const inner=new THREE.Group();
    inner.rotation.y = size.x>size.z ? Math.PI/2 : Math.PI;                    // comprimento -> eixo Z
    const scale=targetLength/Math.max(size.x,size.z);
    inner.scale.setScalar(scale);
    const center=bbox.getCenter(new THREE.Vector3());
    model.position.set(-center.x,-bbox.min.y,-center.z);
    inner.add(model); holder.add(inner);
    onReady && onReady(model);
    console.info('[DOPE] GLB carregado:',url);
  };
  const onFail=()=>{ console.info('[DOPE] GLB ausente, usando fallback procedural:',url); };
  fetch(url+'.b64?v=20261228dope1').then(r=>{ if(!r.ok) throw 0; return r.text(); }).then(t=>{
    const bin=atob(t.trim()); const buf=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) buf[i]=bin.charCodeAt(i);
    loader.parse(buf.buffer,'',onLoad,onFail);
  }).catch(()=>loader.load(url+'?v=20261228dope1',onLoad,undefined,onFail));
}
function collectHitboxes(root){
  const list=[];
  root.traverse(o=>{
    if(o.isMesh && /^hit_/.test(o.name)){
      o.material=new THREE.MeshBasicMaterial({visible:false});
      o.userData.part = o.name.startsWith('hit_tire')?'tire':o.name==='hit_engine'?'engine':'tank';
      list.push(o);
    }
  });
  return list;
}

// ---------- partículas (pool único) ----------
const PMAX=900;
const pGeo=new THREE.BufferGeometry();
const pPos=new Float32Array(PMAX*3), pCol=new Float32Array(PMAX*3);
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const points=new THREE.Points(pGeo,new THREE.PointsMaterial({size:0.22,vertexColors:true,transparent:true,opacity:0.95,depthWrite:false}));
points.frustumCulled=false; scene.add(points);
const particles=[];
function spawnParticles(origin,n,color,speed=7,life=0.55,up=3,grav=-9){
  const c=new THREE.Color(color);
  for(let i=0;i<n;i++){
    if(particles.length>=PMAX) particles.shift();
    particles.push({ p:origin.clone(),
      v:new THREE.Vector3((Math.random()-0.5)*speed,Math.random()*up,(Math.random()-0.5)*speed),
      life:life*(0.5+Math.random()), max:life, c, grav });
  }
}
function updateParticles(dt){
  for(let i=particles.length-1;i>=0;i--){
    const pt=particles[i]; pt.life-=dt;
    if(pt.life<=0){ particles.splice(i,1); continue; }
    pt.v.y+=pt.grav*dt; pt.p.addScaledVector(pt.v,dt);
    if(pt.p.y<0.05){ pt.p.y=0.05; pt.v.y*=-0.4; }
  }
  for(let i=0;i<PMAX;i++){
    const pt=particles[i];
    if(pt){ pPos.set([pt.p.x,pt.p.y,pt.p.z],i*3);
      const f=pt.life/pt.max; pCol.set([pt.c.r*f,pt.c.g*f,pt.c.b*f],i*3); }
    else pPos.set([0,-50,0],i*3);
  }
  pGeo.attributes.position.needsUpdate=true; pGeo.attributes.color.needsUpdate=true;
}
// tracers
const tracers=[];
function spawnTracer(from,to){
  const geo=new THREE.BufferGeometry().setFromPoints([from,to]);
  const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xffe27a,transparent:true,opacity:0.95}));
  scene.add(line); tracers.push({line,life:0.09});
}
function updateTracers(dt){
  for(let i=tracers.length-1;i>=0;i--){ const t=tracers[i]; t.life-=dt;
    t.line.material.opacity=Math.max(0,t.life/0.09)*0.95;
    if(t.life<=0){ scene.remove(t.line); t.line.geometry.dispose(); tracers.splice(i,1); } }
}

// ---------- estado do jogo ----------
const G = {
  phase:'chase', time:0, timeLeft:180, score:0, hitPoints:0, shots:0, hits:0,
  player:{ pos:new THREE.Vector3(), vel:new THREE.Vector3(), yaw:0, hp:100, nitro:100, steerVis:0 },
  truck:{ theta:0, lane:0, laneTarget:0, speed:0, yaw:0, pos:new THREE.Vector3(),
          tires:100, engine:100, tank:100, alerted:false, laneTimer:5 },
  ammo:12, reloading:0, fireCd:0, drain:0, shake:0, over:false, startedAt:0,
  fps:0, frameMs:16.7, lockPart:null, crashCd:0,
};
let playerGroup, truckGroup, playerWheels=[], truckWheels=[], hitboxes=[];
const keys={};
let mouseDown=false;

function forwardOf(yaw,out=new THREE.Vector3()){ return out.set(Math.sin(yaw),0,Math.cos(yaw)); }

function reset(){
  const P=G.player, T=G.truck;
  trackPoint(MISSION.player.theta, MISSION.player.lane, P.pos);
  const tan=trackTangent(MISSION.player.theta,new THREE.Vector3());
  P.yaw=Math.atan2(tan.x,tan.z);
  P.vel.copy(tan).multiplyScalar(MISSION.player.startSpeedKmh/KMH);   // largada rolando: 100 km/h
  P.hp=100; P.nitro=100;
  T.theta=MISSION.truck.theta; T.lane=MISSION.truck.lane; T.laneTarget=T.lane;
  T.speed=MISSION.truck.cruiseSpeedKmh/KMH;
  T.tires=100; T.engine=100; T.tank=100; T.alerted=false; T.laneTimer=5;
  updateTruckTransform(0);
  G.phase='chase'; G.time=0; G.timeLeft=MISSION.timeLimitSec; G.hitPoints=0;
  G.shots=0; G.hits=0; G.ammo=12; G.reloading=0; G.fireCd=0; G.drain=0;
  G.over=false; G.startedAt=performance.now(); G.crashCd=0;
  particles.length=0;
  $('result').classList.add('hidden');
  $('hud').classList.remove('hidden');
  showBanner('ASSALTO!');
  setObjective('INTERCEPTAR O CAMINHÃO');
  snapCamera();
  fetchToken();
}
function setObjective(t){ $('obj-text').textContent=t; }
let bannerTimer=null;
function showBanner(t){
  const b=$('banner'); b.textContent=t; b.classList.remove('hidden');
  b.style.animation='none'; void b.offsetWidth; b.style.animation='';
  clearTimeout(bannerTimer); bannerTimer=setTimeout(()=>b.classList.add('hidden'),1700);
}
let toastTimer=null;
function toast(t){
  const el=$('toast'); el.textContent=t; el.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.add('hidden'),2600);
}

// ---------- input ----------
addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  keys[e.code]=true; AudioSys.init();
  if(e.code==='KeyR') startReload();
  if(e.code==='Enter' && G.over) reset();
});
addEventListener('keyup',e=>{ keys[e.code]=false; });
canvas.addEventListener('pointerdown',e=>{ mouseDown=true; AudioSys.init(); });
addEventListener('pointerup',()=>{ mouseDown=false; });
$('restart-btn').addEventListener('click',()=>{ AudioSys.init(); reset(); });
document.querySelectorAll('#touch button').forEach(btn=>{
  const k=btn.dataset.k;
  const on=e=>{ e.preventDefault(); keys['touch_'+k]=true; AudioSys.init(); };
  const off=e=>{ e.preventDefault(); keys['touch_'+k]=false; };
  btn.addEventListener('pointerdown',on); btn.addEventListener('pointerup',off);
  btn.addEventListener('pointerleave',off); btn.addEventListener('pointercancel',off);
});
function input(){
  if(DEMO) return demoInput();
  return {
    gas: !!(keys.KeyW||keys.ArrowUp||keys.touch_gas),
    brake: !!(keys.KeyS||keys.ArrowDown||keys.touch_brake),
    left: !!(keys.KeyA||keys.ArrowLeft||keys.touch_left),
    right: !!(keys.KeyD||keys.ArrowRight||keys.touch_right),
    hand: !!keys.Space,
    nitro: !!(keys.ShiftLeft||keys.ShiftRight),
    fire: mouseDown||!!keys.KeyF||!!keys.KeyJ||!!keys.touch_fire,
  };
}
function demoInput(){
  // piloto automático só p/ prova/demo (?demo=1): persegue, atira, para p/ drenar
  const P=G.player,T=G.truck;
  const dist=P.pos.distanceTo(T.pos);
  const tf=forwardOf(T.yaw,new THREE.Vector3());
  const target=T.pos.clone().addScaledVector(tf,-13);
  const toT=target.sub(P.pos);
  let diff=Math.atan2(toT.x,toT.z)-P.yaw;
  while(diff>Math.PI)diff-=Math.PI*2; while(diff<-Math.PI)diff+=Math.PI*2;
  const draining=G.phase==='drain';
  return { gas:!(draining&&dist<17), brake:(draining&&dist<17),
    left:diff>0.04, right:diff<-0.04, hand:false,
    nitro:dist>45&&!draining, fire:dist<58&&G.phase!=='drain' };
}

// ---------- caminhão IA ----------
function updateTruckTransform(dt){
  const T=G.truck;
  trackPoint(T.theta,T.lane,T.pos);
  const tan=trackTangent(T.theta,_tmpV2);
  T.yaw=Math.atan2(tan.x,tan.z);
  if(truckGroup){ truckGroup.position.copy(T.pos); truckGroup.rotation.y=T.yaw; }
}
function updateTruck(dt){
  const T=G.truck;
  const disabled = T.engine<=0 || T.tires<=0;
  let target=(T.alerted?MISSION.truck.fleeSpeedKmh:MISSION.truck.cruiseSpeedKmh)/KMH;
  target*=Math.pow(Math.max(T.tires,0)/100,0.65);          // pneu furado = teto menor
  if(T.engine<=0) target=0;                                 // motor morto = para
  if(T.engine<45) target*=0.55;
  const rate = target>T.speed? 3.2 : (disabled?6.5:4.5);
  T.speed += clamp(target-T.speed,-rate*dt,rate*dt);
  if(T.speed<0.02&&target===0) T.speed=0;
  // troca de faixa fugindo
  T.laneTimer-=dt;
  if(T.alerted && !disabled && T.laneTimer<=0){
    T.laneTimer=3.5+Math.random()*3.5;
    const lanes=[-7.5,-3.8,0,3.8,7.5].filter(l=>Math.abs(l-T.lane)>2);
    T.laneTarget=lanes[Math.random()*lanes.length|0];
  }
  T.lane += clamp(T.laneTarget-T.lane,-2.4*dt,2.4*dt);
  const dTheta=T.speed*dt/Math.hypot(A*Math.sin(T.theta),B*Math.cos(T.theta));
  T.theta+=dTheta;
  updateTruckTransform(dt);
  for(const w of truckWheels) w.rotation.x+=T.speed*dt/0.52;
  // fumaça do motor / vazamento do tanque
  if(T.engine<60 && Math.random()<dt*14){
    const p=T.pos.clone().addScaledVector(forwardOf(T.yaw,_tmpV3),4.6); p.y=1.6;
    spawnParticles(p,2,T.engine<25?0x222222:0x777777,1.6,1.1,3.2,1.5);
  }
  if(T.tank<100 && G.phase!=='drain' && Math.random()<dt*10){
    const p=T.pos.clone(); p.y=0.7;
    spawnParticles(p,2,0xffb300,2.5,0.7,0.5,-6);
  }
  if(disabled && T.speed<0.6 && G.phase!=='drain' && !G.over){
    G.phase='drain'; setObjective('PARE AO LADO E DRENE O TANQUE');
    showBanner('CAMINHÃO PARADO!'); toast('Pare ao lado do tanque, dentro do raio, e segure a posição.');
  }
}

// ---------- player ----------
function updatePlayer(dt,inp){
  const P=G.player;
  const fwd=forwardOf(P.yaw,_tmpV1);
  let vF=P.vel.dot(fwd);
  const latVel=_tmpV2.copy(P.vel).addScaledVector(fwd,-vF);
  // direção
  const steer=(inp.left?1:0)-(inp.right?1:0);
  P.steerVis=lerp(P.steerVis,steer,dt*8);
  const speedFactor=clamp(Math.abs(vF)/14,0,1)*(1-clamp(Math.abs(vF)/85,0,0.45));
  P.yaw += steer*(inp.hand?2.15:1.55)*speedFactor*dt*(vF<0?-1:1);
  // motor / freio / nitro
  const usingNitro=inp.nitro&&P.nitro>0&&inp.gas;
  if(inp.gas) vF += (usingNitro?21:13.5)*dt;
  if(inp.brake) vF -= (vF>1?24:9)*dt;
  vF -= vF*0.075*dt;                                        // arrasto
  if(inp.hand) vF -= vF*0.55*dt;
  vF=clamp(vF,-13,usingNitro?58:47);
  if(usingNitro){ P.nitro=Math.max(0,P.nitro-32*dt);
    const back=P.pos.clone().addScaledVector(fwd,-2.6); back.y=0.35;
    spawnParticles(back,2,0x39ff6a,1.2,0.3,0.4,0);
  } else P.nitro=Math.min(100,P.nitro+7*dt);
  // grip lateral (drift com freio de mão)
  const grip=inp.hand?1.6:8.5;
  latVel.multiplyScalar(Math.exp(-grip*dt));
  const newFwd=forwardOf(P.yaw,new THREE.Vector3());
  P.vel.copy(newFwd).multiplyScalar(vF).add(latVel);
  P.pos.addScaledVector(P.vel,dt);
  P.pos.y=0;
  // colisão barreiras: desliza, perde velocidade, faísca
  const loc=lateralOf(P.pos), limit=HALF-1.15;
  if(Math.abs(loc.lat)>limit){
    const push=Math.abs(loc.lat)-limit, s=Math.sign(loc.lat);
    P.pos.x-=loc.nx*push*s; P.pos.z-=loc.nz*push*s;
    const vn=P.vel.x*loc.nx+P.vel.z*loc.nz;
    if(vn*s>0){ P.vel.x-=loc.nx*vn*1.25; P.vel.z-=loc.nz*vn*1.25; }
    const impact=Math.abs(vn);
    if(impact>3){
      P.vel.multiplyScalar(0.82); G.shake=Math.min(0.5,impact*0.03);
      spawnParticles(P.pos.clone().setY(0.6),14,0xffcf6a,8,0.45,3.5);
      if(G.crashCd<=0){ AudioSys.crash(); P.hp-=clamp(impact*1.1,2,14); G.crashCd=0.7; }
    }
  }
  // colisão com o caminhão
  const T=G.truck, d=P.pos.distanceTo(T.pos);
  if(d<6.4){
    const away=_tmpV3.copy(P.pos).sub(T.pos); away.y=0;
    if(away.lengthSq()<0.01) away.set(1,0,0); away.normalize();
    P.pos.copy(T.pos).addScaledVector(away,6.4);
    const rel=P.vel.length()-T.speed;
    P.vel.copy(away).multiplyScalar(Math.max(4,T.speed*0.55));
    spawnParticles(P.pos.clone().setY(0.8),18,0xffcf6a,9,0.5,4);
    G.shake=0.45;
    if(G.crashCd<=0){ AudioSys.crash(); P.hp-=clamp(Math.abs(rel)*0.9,3,16); G.crashCd=0.8;
      toast('Batida no caminhão! Civic danificado.'); }
  }
  G.crashCd-=dt;
  playerGroup.position.copy(P.pos);
  playerGroup.rotation.y=P.yaw;
  playerGroup.rotation.z=lerp(playerGroup.rotation.z,-P.steerVis*clamp(Math.abs(vF)/40,0,1)*0.05,dt*6);
  for(const w of playerWheels) w.rotation.x+=vF*dt/0.35;
  if(playerWheels[0]){ playerWheels[0].rotation.y=P.steerVis*0.4; playerWheels[1].rotation.y=P.steerVis*0.4; }
  AudioSys.engine(Math.abs(vF)*KMH,usingNitro);
  return vF;
}

// ---------- tiros (mira assistida no centro da tela) ----------
const raycaster=new THREE.Raycaster();
function assistTarget(){
  // parte do caminhão mais perto do centro da tela, dentro do raio de assistência
  let best=null,bestPx=DEMO?300:200;
  const v=new THREE.Vector3();
  for(const hb of hitboxes){
    hb.getWorldPosition(v);
    const dist=camera.position.distanceTo(v);
    if(dist>110) continue;
    const proj=v.clone().project(camera);
    if(proj.z>1||proj.z<-1) continue;
    const px=Math.hypot(proj.x*innerWidth/2,proj.y*innerHeight/2);
    const bias=(DEMO&&hb.userData.part==='tank')?130:0;   // demo evita o tanque
    if(px+bias<bestPx){ bestPx=px+bias; best=hb; }
  }
  return best;
}
function startReload(){
  if(G.reloading>0||G.ammo===12||G.over) return;
  G.reloading=1.1; AudioSys.reload();
}
function fire(){
  if(G.over||G.fireCd>0||G.reloading>0) return;
  if(G.ammo<=0){ startReload(); return; }
  G.ammo--; G.shots++; G.fireCd=0.17;
  AudioSys.shot(); G.shake=Math.min(G.shake+0.06,0.16);
  const P=G.player, fwd=forwardOf(P.yaw,new THREE.Vector3());
  const right=new THREE.Vector3(fwd.z,0,-fwd.x);
  const muzzle=P.pos.clone().addScaledVector(fwd,2.5).addScaledVector(right,-0.55); muzzle.y=1.05;
  spawnParticles(muzzle,5,0xffd76a,2.5,0.12,0.6,0);        // muzzle flash
  const hb=assistTarget();
  let hitPoint=null, part=null;
  if(hb){
    hitPoint=new THREE.Vector3(); hb.getWorldPosition(hitPoint);
    hitPoint.x+=(Math.random()-0.5)*0.7; hitPoint.y+=(Math.random()-0.5)*0.5;
    hitPoint.z+=(Math.random()-0.5)*0.7; part=hb.userData.part;
  }else{
    raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
    const hits=raycaster.intersectObjects(hitboxes,false);
    if(hits.length){ hitPoint=hits[0].point; part=hits[0].object.userData.part; }
    else hitPoint=camera.position.clone().addScaledVector(raycaster.ray.direction,120);
  }
  spawnTracer(muzzle,hitPoint);
  if(part) applyHit(part,hitPoint);
  if(G.ammo===0) startReload();
}
function applyHit(part,point){
  const T=G.truck; G.hits++;
  const hm=$('hitmarker'); hm.classList.remove('pop'); void hm.offsetWidth; hm.classList.add('pop');
  AudioSys.impact();
  if(!T.alerted){ T.alerted=true;
    if(G.phase==='chase'){ G.phase='disable'; setObjective('DESABILITAR — PNEUS OU MOTOR'); }
    toast('O caminhão acelerou! Ele está fugindo.'); }
  if(part==='tire'){
    T.tires=Math.max(0,T.tires-34); G.hitPoints+=150;
    spawnParticles(point,16,0x333333,6,0.6,3);
    toast(T.tires<=0?'PNEUS DESTRUÍDOS!':'Pneu furado! Velocidade máxima caiu.');
  }else if(part==='engine'){
    T.engine=Math.max(0,T.engine-26); G.hitPoints+=200;
    spawnParticles(point,18,0xff9a3c,7,0.55,3.5);
    toast(T.engine<=0?'MOTOR MORTO!':'Motor atingido!');
  }else{ // tanque: loot vaza — risco
    T.tank=Math.max(0,T.tank-9); G.hitPoints+=40;
    spawnParticles(point,22,0xffb300,8,0.7,3);
    toast('⚠ TANQUE FURADO! O loot está vazando.');
  }
}

// ---------- câmera chase ----------
const camPos=new THREE.Vector3(0,5,-12);
function snapCamera(){
  const P=G.player, fwd=forwardOf(P.yaw,new THREE.Vector3());
  camPos.copy(P.pos).addScaledVector(fwd,-10); camPos.y=4.1;
  camera.position.copy(camPos);
  camera.lookAt(P.pos.x+fwd.x*14,1.4,P.pos.z+fwd.z*14);
}
function updateCamera(dt,speedMs){
  const P=G.player, fwd=forwardOf(P.yaw,new THREE.Vector3());
  const desired=P.pos.clone().addScaledVector(fwd,-10-Math.abs(speedMs)*0.035);
  desired.y=4.1;
  camPos.lerp(desired,1-Math.exp(-5.2*dt));
  camera.position.copy(camPos);
  if(G.shake>0.001){
    camera.position.x+=(Math.random()-0.5)*G.shake;
    camera.position.y+=(Math.random()-0.5)*G.shake*0.7;
    G.shake*=Math.exp(-7*dt);
  }
  camera.lookAt(P.pos.x+fwd.x*15,1.35,P.pos.z+fwd.z*15);
  const targetFov=68+clamp(Math.abs(speedMs)-24,0,34)*0.55;   // FOV kick
  if(Math.abs(camera.fov-targetFov)>0.05){ camera.fov=lerp(camera.fov,targetFov,dt*4); camera.updateProjectionMatrix(); }
}

// ---------- HUD / minimapa ----------
const mm=$('minimap').getContext('2d');
function drawMinimap(){
  const w=170,h=118; mm.clearRect(0,0,w,h);
  mm.strokeStyle='rgba(57,255,106,.55)'; mm.lineWidth=7;
  mm.beginPath(); mm.ellipse(w/2,h/2,w/2-14,h/2-14,0,0,Math.PI*2); mm.stroke();
  const dot=(p,color,r)=>{ mm.fillStyle=color; mm.beginPath();
    mm.arc(w/2+p.x/A*(w/2-14),h/2+p.z/B*(h/2-14),r,0,Math.PI*2); mm.fill(); };
  dot(G.truck.pos,'#ffb300',5); dot(G.player.pos,'#39ff6a',5);
}
let hudTimer=0;
function updateHUD(dt,speedMs){
  $('speed').textContent=Math.round(Math.abs(speedMs)*KMH);
  const ch=$('crosshair');
  const hb=(G.phase==='chase'||G.phase==='disable')?assistTarget():null;
  G.lockPart=hb?hb.userData.part:null;
  ch.className=G.lockPart==='tank'?'risk':G.lockPart?'lock':'';
  hudTimer-=dt; if(hudTimer>0) return; hudTimer=0.1;
  const T=G.truck;
  $('bar-tires').style.width=T.tires+'%';
  $('bar-engine').style.width=T.engine+'%';
  $('bar-tank').style.width=T.tank+'%';
  $('loot-pct').textContent=Math.round(T.tank)+'%';
  $('bar-civic').style.width=Math.max(0,G.player.hp)+'%';
  $('bar-nitro').style.width=G.player.nitro+'%';
  const ammo=$('ammo');
  ammo.textContent=G.reloading>0?'RECARREGANDO…':G.ammo+' / ∞';
  ammo.className=G.reloading>0?'reloading':'';
  const t=Math.max(0,Math.ceil(G.timeLeft));
  $('timer').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  $('timer').className=G.timeLeft<30?'low':'';
  G.score=Math.round(MISSION.baseReward*T.tank/100+G.hitPoints);
  $('score').textContent=G.score.toLocaleString('pt-BR')+' PTS';
  const dw=$('drain-wrap');
  if(G.phase==='drain'&&!G.over){ dw.classList.remove('hidden');
    $('bar-drain').style.width=G.drain+'%';
    $('drain-label').textContent=drainActive?'DRENANDO GASOLINA…':'PARE AO LADO DO TANQUE!';
  } else dw.classList.add('hidden');
  drawMinimap();
}

// ---------- fim de jogo ----------
let drainActive=false;
async function endGame(win,reason){
  if(G.over) return; G.over=true;
  const tempoMs=Math.round(G.time*1000);
  const timeBonus=win?Math.round(G.timeLeft)*50:0;
  const pontuacao=Math.max(0,Math.round(MISSION.baseReward*G.truck.tank/100)+G.hitPoints+timeBonus);
  G.score=pontuacao;
  $('result-title').textContent=win?'VITÓRIA':'DERROTA';
  $('result-title').className=win?'':'lose';
  $('result-sub').textContent=reason;
  const acc=G.shots?Math.round(G.hits/G.shots*100):0;
  $('result-stats').innerHTML=
    `<div>TEMPO<b>${(G.time).toFixed(1)}s</b></div>`+
    `<div>PONTUAÇÃO<b>${pontuacao.toLocaleString('pt-BR')}</b></div>`+
    `<div>LOOT RESTANTE<b>${Math.round(G.truck.tank)}%</b></div>`+
    `<div>PRECISÃO<b>${acc}% (${G.hits}/${G.shots})</b></div>`;
  $('result-board').textContent='enviando placar…';
  $('result').classList.remove('hidden');
  if(win){ AudioSys.success(); showBanner('TANQUE DRENADO!'); } else AudioSys.fail();
  const where=await postScore(tempoMs,pontuacao);
  $('result-board').textContent=where==='online'
    ? '✓ placar enviado pro servidor Wotan'
    : 'placar local (worker não configurado/offline)';
}

// ---------- loop principal ----------
let lastT=performance.now(), fpsCount=0, fpsTime=0;
function loop(now){
  requestAnimationFrame(loop);
  let dt=(now-lastT)/1000; lastT=now;
  fpsCount++; fpsTime+=dt;
  dt=Math.min(dt,0.05);
  if(fpsTime>=0.5){ G.fps=Math.round(fpsCount/fpsTime); G.frameMs=+(fpsTime/fpsCount*1000).toFixed(2);
    fpsCount=0; fpsTime=0; }
  const inp=input();
  let speedMs=0;
  if(!G.over){
    G.time+=dt; G.timeLeft-=dt;
    speedMs=updatePlayer(dt,inp);
    updateTruck(dt);
    G.fireCd-=dt;
    if(G.reloading>0){ G.reloading-=dt; if(G.reloading<=0) G.ammo=12; }
    if(inp.fire) fire();
    // vazamento do tanque furado
    const T=G.truck;
    if(T.tank<100&&T.tank>0) T.tank=Math.max(0,T.tank-(100-T.tank)*0.011*dt);
    // drenagem: parado ao lado, dentro do raio; afastar pausa
    drainActive=false;
    if(G.phase==='drain'){
      const d=G.player.pos.distanceTo(T.pos);
      if(d<=MISSION.drainRadiusM && Math.abs(speedMs)<3.2){
        drainActive=true;
        G.drain+=dt/MISSION.drainSeconds*100;
        const p=T.pos.clone(); p.y=1.2;
        if(Math.random()<dt*20) spawnParticles(p,2,0x39ff6a,2,0.8,2.5,2);
        if(G.drain>=100){ G.drain=100; endGame(true,'Tanque drenado. Bayview nem viu.'); }
      }
    }
    if(!G.over){
      if(T.tank<=0) endGame(false,'O tanque esvaziou pelo vazamento. Loot perdido.');
      else if(G.timeLeft<=0) endGame(false,'O tempo acabou e o caminhão escapou.');
      else if(G.player.hp<=0) endGame(false,'O Civic foi destruído.');
    }
  }else{
    speedMs=G.player.vel.length();
    G.player.vel.multiplyScalar(Math.exp(-1.2*dt));
    G.player.pos.addScaledVector(G.player.vel,dt);
    playerGroup.position.copy(G.player.pos);
    updateTruck(dt);
  }
  updateParticles(dt); updateTracers(dt);
  updateCamera(dt,speedMs);
  updateHUD(dt,speedMs);
  renderer.render(scene,camera);
}

// ---------- boot ----------
async function boot(){
  [MISSION,CONFIG]=await Promise.all([loadJson('mission.json?v=20261228dope1',DEFAULT_MISSION),loadJson('config.json?v=20261228dope1',CONFIG)]);
  A=MISSION.track.a; B=MISSION.track.b; ROAD_W=MISSION.track.roadWidth; HALF=ROAD_W/2;
  $('load-msg').textContent='montando o Outer Ring…';
  // outer_ring.glb é opcional/substituível: a recriação procedural é a base;
  // se o GLB existir ele entra por cima como cenário (sem quebrar colisão do anel).
  buildTrack();
  if(CONFIG.outerRingGlb) tryLoadGLB('assets/outer_ring.glb', A*2, scene, null);

  playerGroup=new THREE.Group(); scene.add(playerGroup);
  const civic=buildCivicProcedural(); playerGroup.add(civic.group); playerWheels=civic.wheels;
  tryLoadGLB('assets/civic_tuned.glb',4.6,playerGroup,model=>{
    civic.group.traverse(o=>{ if(o.isMesh&&o.name!=='underglow'&&o.name!=='blob') o.visible=false; });
    const ws=[]; model.traverse(o=>{ if(/^wheel_/.test(o.name)) ws.push(o); });
    if(ws.length) playerWheels=ws;
  });

  truckGroup=new THREE.Group(); scene.add(truckGroup);
  const tanker=buildTankerProcedural(); truckGroup.add(tanker.group);
  truckWheels=tanker.wheels; hitboxes=tanker.hitboxes;
  tryLoadGLB('assets/tanker.glb',11,truckGroup,model=>{
    tanker.group.traverse(o=>{ if(o.isMesh&&!/^hit_/.test(o.name)&&o.name!=='blob') o.visible=false; });
    const glbHits=collectHitboxes(model);
    if(glbHits.length) hitboxes=glbHits;      // senão mantém hitboxes procedurais
    const ws=[]; model.traverse(o=>{ if(/^wheel_/.test(o.name)) ws.push(o); });
    if(ws.length) truckWheels=ws;
  });

  reset();
  $('loading').classList.add('hidden');
  requestAnimationFrame(loop);
  // exposto p/ prova automatizada (screenshot/FPS) — não afeta o jogo
  window.__DOPE__={ G, fire, reset, scene, renderer, camera, get speedKmh(){ return Math.round(G.player.vel.length()*KMH); } };
}
boot();
