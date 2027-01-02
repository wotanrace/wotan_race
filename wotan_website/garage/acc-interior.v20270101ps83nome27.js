/* ps83c (ps83b + realismo no mount ACC, ps83-acc-realismo). ps83b (ps83-cockpit2 graft on ps83-acc base): variant defaults fixed - pods/fills alternatives never stack, GPS/wiper/mirror-LR/lightson/glow hidden. ps83: accessories REPLACE literal parts, never stack (ps82 base).
   Default = pure literal cockpit. Central literal-visibility recompute from full
   config + per-category generation token (fast stock/reselect cannot resurrect
   an accessory whose GLB resolved late). Gauges hide literal GAUGE_POD1.
   ps82: literal FRS Mods Cockpit accessories (nfsu2.xyz MODPACKS/COCKPIT/ACC).
   Panel INTERIOR by category; parts swap live on the literal cockpit.
   Origin per item: MODPACKS/COCKPIT/ACC/<ID>.BIN -> GLB R2 acc/<ID>.v20270101ps82.glb
   Slot matrices from each car <CAR>.DAT (SEATS/STEERING/AUDIO/AUDIO_2DIN/POD1/GAUGE1/NOS_BUTTON/HANG). */
(function(){
'use strict';
var BASE='https://wotan-vinyl-assets.samuraioliveira22.workers.dev/acc/';
var CATS=[
 {id:'seats',label:'SEATS',slot:'SEATS',hide:['_SEAT_FL','_SEAT_FR'],options:[
  ['stock','Stock'],['SEAT_SPARCO_M2','Sparco Milano 2'],['SEAT_MOMO_RSGT','MOMO RSGT'],
  ['SEAT_MOMO_SRGT','MOMO Super Racer GT'],['SEAT_RTEC_RT1K','RTEC RT1000'],['SEAT_SBON_KR','Sbon KR']]},
 {id:'steering',label:'STEERING',slot:'STEERING',hide:['_STEERING_WHEE'] /* nome27: IMPREZA25 truncado */,options:[
  ['stock','Stock'],['MOMO_PILOTA2','MOMO Pilota 2'],['MOMO_MILLEN','MOMO Millenium'],
  ['SPARCO_215','Sparco 215'],['SPARCO_325','Sparco 325'],['SPARCO_FLSH5','Sparco Flash 5']]},
 {id:'audio',label:'AUDIO',slot:null,hide:['_FILL_AUDIO'],options:[
  ['stock','Stock'],['STEREO_1DIN','1-DIN Stereo'],['STEREO_2DIN','2-DIN Stereo']]},
 {id:'pods',label:'PODS',slot:'POD1',hide:['_GAUGE_POD'],options:[
  ['none','None'],['POD_DASH1','Dash Pod 1 Gauge'],['POD_DASH2','Dash Pod 2 Gauges'],['POD_DASH3','Dash Pod 3 Gauges']]},
 {id:'gauges',label:'GAUGES',slot:'GAUGE1',hide:['_GAUGE_POD1'],options:[
  ['none','None'],['DIGI_SPEED_KMH','Digital Speedometer km/h'],['DIGI_SPEED_MPH','Digital Speedometer mph'],
  ['MCLA_TACH','Pillar Tachometer'],['NOS_GAUGE','NOS Gauge']]},
 {id:'nos',label:'NOS',slot:'NOS_BUTTON',hide:[],options:[
  ['none','None'],['NOS_BUTTON','NOS Button']]},
 {id:'ornament',label:'ORNAMENT',slot:'HANG',hide:[],options:[
  ['none','None'],['LITTLE_TREE','Little Trees']]}
];
var DEFAULTS={seats:'stock',steering:'stock',audio:'stock',pods:'none',gauges:'none',nos:'none',ornament:'none'};
var SLOTS={},slotsPromise={};
var accBase=((document.currentScript&&document.currentScript.src)||location.href).replace(/[^/]*$/,'');
function ensureSlots(car){if(SLOTS[car])return Promise.resolve();
 if(!slotsPromise[car])slotsPromise[car]=fetch(accBase+'acc-slots/'+car+'.json').then(function(r){if(!r.ok)throw new Error('acc-slots '+r.status);return r.json();}).then(function(j){SLOTS[car]=j;});
 return slotsPromise[car];}
var cache={}, current=null, catGen={}; /* {inner,key,THREE} */
function loadAll(){try{return JSON.parse(localStorage.getItem('wotanAccV1')||'{}')||{};}catch(e){return{};}}
function cfgFor(key){var s=loadAll()[key]||{},c={};for(var i=0;i<CATS.length;i++){var cat=CATS[i];
  c[cat.id]=cat.options.some(function(o){return o[0]===s[cat.id];})?s[cat.id]:DEFAULTS[cat.id];}return c;}
function slotFor(cat,id,car){
  var name=cat.slot;
  if(cat.id==='audio')name=(id==='STEREO_2DIN')?'AUDIO_2DIN':'AUDIO';
  var m=SLOTS[car]&&SLOTS[car][name];
  return m||null;
}
async function loadAcc(id){
  if(cache[id])return cache[id];
  var mods=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/libs/meshopt_decoder.module.js')]);
  var res=await fetch(BASE+id+'.v20270101ps83comp1.glb');
  if(!res.ok)throw new Error('acc fetch '+res.status+' '+id);
  var loader=new mods[0].GLTFLoader();
  loader.setMeshoptDecoder(mods[1].MeshoptDecoder);
  var gltf=await loader.parseAsync(await res.arrayBuffer(),'');
  cache[id]=gltf.scene;return gltf.scene;
}
function isAccNode(o){for(var p=o;p;p=p.parent){if(p.name&&p.name.indexOf('wotanAcc_')===0)return true;}return false;}
/* Literal visibility is a pure function of the WHOLE config: recomputed on
   every change so one category restoring stock can never un-hide a part
   another selected category replaced (and vice-versa). */
function recomputeLiteral(){
  if(!current)return;
  var cfg=cfgFor(current.key);
  current.inner.traverse(function(o){
    if(!o.name||isAccNode(o))return;
    var n=o.name,vis=null;
    if(n.indexOf('_SEAT_FL')>=0||n.indexOf('_SEAT_FR')>=0)vis=(cfg.seats==='stock');
    else if(n.indexOf('_STEERING_WHEE')>=0) /* nome27 */vis=(cfg.steering==='stock');
    else if(n.indexOf('_FILL_AUDIO')>=0){
      /* ps83b: fills are alternatives, never both. Stock = 2DIN blank
         covers the whole hole; 1DIN stereo + small fill; 2DIN stereo
         replaces both. (FILL h~0.04 + 1DIN ~0.05 = hole ~0.095) */
      if(cfg.audio==='stock')vis=(n.indexOf('_2DIN')>=0);
      else if(cfg.audio==='STEREO_1DIN')vis=(n.indexOf('_2DIN')<0);
      else vis=false;
    }
    else if(n.indexOf('_GAUGE_POD')>=0){
      /* ps83b: POD1/2/3 are 1/2/3-gauge alternatives; the selected
         POD_DASH accessory provides the pod, literal pods stay hidden */
      vis=false;
    }
    else if(/_GPS|_WIPER_|_MIRROR_LEFT|_MIRROR_RIGHT|_LIGHTSON|_GN_INTERIOR|_GF_INTERIOR/.test(n)){
      vis=false; /* accessory/exterior-duplicate/glow variants, ps83b */
    }
    if(vis!==null)o.visible=vis;
  });
}
function applyCat(cat,id){
  if(!current)return;
  var inner=current.inner,THREE=current.THREE;
  var gen=(catGen[cat.id]=(catGen[cat.id]||0)+1);
  var old=inner.getObjectByName('wotanAcc_'+cat.id);
  if(old)inner.remove(old);
  recomputeLiteral();
  var stock=(id==='stock'||id==='none');
  if(stock)return;
  if(!SLOTS[current.key]){ /* perf: slots so com acessorio selecionado */
    var key=current.key;
    ensureSlots(key).then(function(){
      if(current&&current.key===key&&current.inner===inner&&catGen[cat.id]===gen)applyCat(cat,id);
    }).catch(function(e){if(catGen[cat.id]===gen)window.__wotanAccError=String(e&&e.message||e);});
    return;
  }
  var mat=slotFor(cat,id,current.key);
  if(!mat){window.__wotanAccError='no slot '+cat.id+' for '+current.key;return;}
  loadAcc(id).then(function(scene){
    /* stale if: car/inner changed, a newer apply for this category ran
       (stock/reselect), or config no longer selects this item */
    if(!current||current.inner!==inner||catGen[cat.id]!==gen)return;
    if(cfgFor(current.key)[cat.id]!==id)return;
    var prev=inner.getObjectByName('wotanAcc_'+cat.id);
    if(prev)inner.remove(prev);
    var g=new THREE.Group();g.name='wotanAcc_'+cat.id;
    var part=scene.clone(true);
    part.traverse(function(o){if(o.isMesh)o.frustumCulled=false;});
    /* ps83c ACC+REALISMO: mesmo tratamento do literal no grupo ACC
       (banco/volante/audio/pod/gauge/NOS), senao o acessorio volta ao
       preto chapado + neon do underglow. envMap emprestado do literal
       (ensureEnv vive no escopo inline do loader, nao aqui); sem
       realismo carregado, fallback = hack 0x555555 anterior. Cache do
       loadAcc compartilha material entre mounts: apply e idempotente
       (userData.wotanRealismo83), nao reaplica nem empilha. */
    if(window.__wotanCockpitRealismoApply){
      var envMap=null;
      inner.traverse(function(o){if(envMap||!o.isMesh||isAccNode(o))return;
        var ms=Array.isArray(o.material)?o.material:[o.material];
        for(var i=0;i<ms.length;i++)if(ms[i]&&ms[i].envMap){envMap=ms[i].envMap;break;}});
      window.__wotanAccRealismo=window.__wotanCockpitRealismoApply(part,THREE,{envMap:envMap});
    }else{
      part.traverse(function(o){if(o.isMesh){
        var ms=Array.isArray(o.material)?o.material:[o.material];
        ms.forEach(function(m){if(m){m.side=THREE.DoubleSide;
          if(m.map&&!m.emissiveMap){m.emissiveMap=m.map;m.emissive=new THREE.Color(0x555555);}}});}});
    }
    if(id==='LITTLE_TREE'){
      /* GLB geometry lies in XZ plane (y~0): hang it vertical under HANG slot.
         local +x (tree length) -> -y, local z (width) -> -x, thickness -> z */
      part.matrixAutoUpdate=false;
      part.matrix.fromArray([0,-1,0,0, 0,0,1,0, -1,0,0,0, 0,0,0,1]);
    }
    g.add(part);g.matrixAutoUpdate=false;g.matrix.fromArray(mat);
    inner.add(g);
    recomputeLiteral();
    window.__wotanAccApplied=(window.__wotanAccApplied||[]).concat([current.key+':'+cat.id+'='+id]);
  }).catch(function(e){if(catGen[cat.id]===gen)window.__wotanAccError=String(e&&e.message||e);});
}
function applyAll(){if(!current)return;var cfg=cfgFor(current.key);
  CATS.forEach(function(cat){applyCat(cat,cfg[cat.id]);});}
window.__wotanAccApply=function(inner,key,THREE){
  current={inner:inner,key:key,THREE:THREE};
  window.__wotanAccCar=key;
  applyAll();
};
function install(){
  var api=window.__wotanInterior;
  if(!api||api.__accWrapped)return !!api;
  api.__accWrapped=true;
  api.cats=CATS;
  api.config=function(){return cfgFor(current?current.key:'');};
  api.set=function(catId,id){
    var key=current?current.key:'';
    var all=loadAll();all[key]=all[key]||{};all[key][catId]=id;
    try{localStorage.setItem('wotanAccV1',JSON.stringify(all));}catch(e){}
    var cat=CATS.find(function(c){return c.id===catId;});
    if(cat)applyCat(cat,id);
  };
  window.__wotanAcc={cats:CATS,config:api.config,set:api.set,
    car:function(){return current?current.key:null;}};
  return true;
}
var tries=0;
var iv=setInterval(function(){if(install()||++tries>120)clearInterval(iv);},250);
})();
