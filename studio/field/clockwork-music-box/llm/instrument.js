'use strict';
(() => {
const T = THREE, PI = Math.PI, TAU = 2*PI;
const $ = id => document.getElementById(id);
const renderer = new T.WebGLRenderer({canvas:$('view'),alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), camera = new T.OrthographicCamera(-8,8,6,-6,.1,100);
const vec = (x,y,z) => new T.Vector3(x,y,z);
const clamp = (n,a,b) => Math.min(b,Math.max(a,n));

// A studio environment with two long softboxes and a black reflection card.
const pixels = new Float32Array(512*256*4);
for(let j=0;j<256;j++) for(let i=0;i<512;i++){
  const u=i/512,v=j/256;
  const panel=(x,y,w,h) => Math.exp(-(((u-x)/w)**8+((v-y)/h)**8));
  const b=.14+.38*v+3.2*panel(.22,.67,.075,.19)+1.95*panel(.76,.56,.034,.21)
    +2.1*panel(.54,.81,.29,.053)+.7*panel(.5,.28,.48,.063)-.23*panel(.5,.45,.47,.043);
  pixels.set([b*1.02,b,b*.968,1],4*(j*512+i));
}
const env = new T.DataTexture(pixels,512,256,T.RGBAFormat,T.FloatType);
env.mapping=T.EquirectangularReflectionMapping;
env.needsUpdate=true;
scene.environment=env;
const key = new T.DirectionalLight(0xfff5e8,2.12);
key.position.set(-5,11,4);
key.castShadow=true;
Object.assign(key.shadow.camera,{left:-9,right:9,bottom:-9,top:9,near:.1,far:36});
key.shadow.mapSize.set(2048,2048);
key.shadow.normalBias=.012;
key.shadow.bias=-.00012;
const rim = new T.DirectionalLight(0xdfeaff,1.38);
rim.position.set(5,4,-6);
scene.add(key,rim,new T.HemisphereLight(0xfffaff,0xe0d2b9,.46));

function finish(color,metalness=.8,roughness=.29,extra={}){
  return new T.MeshStandardMaterial({color,metalness,roughness,...extra});
}
const ivory=finish(0xeadfca,.11,.29),blue=finish(0x102e48,.43,.33),
  ink=finish(0x071827,.41,.36),brass=finish(0xd49a48,.88,.285),
  gold=finish(0xf1c679,.88,.215),bronze=finish(0x99622c,.88,.34),
  steel=finish(0xb4c2cf,.82,.23),darkSteel=finish(0x455363,.78,.26),
  red=finish(0xd92c0a,.28,.275),rubber=finish(0x16212c,.03,.62),
  smoke=finish(0x486575,.26,.125,{opacity:.137,transparent:true,depthWrite:false,envMapIntensity:.8}),
  glassEdge=finish(0x406678,.42,.15,{opacity:.48,transparent:true,depthWrite:false,side:T.DoubleSide});

function place(parent,obj,x=0,y=0,z=0){
  obj.position.set(x,y,z);
  parent.add(obj);
  return obj;
}
function group(parent,...args){return place(parent,new T.Group(),...args)}
function mesh(parent,geo,mat,...args){
  const o=place(parent,new T.Mesh(geo,mat),...args);
  o.castShadow=o.receiveShadow=!mat.transparent;
  return o;
}
function block(p,m,w,h,d,...pos){return mesh(p,new T.BoxGeometry(w,h,d),m,...pos)}
function axis(obj,dir){
  if(dir==='x')obj.rotation.z=-PI/2;
  if(dir==='z')obj.rotation.x=PI/2;
  return obj;
}
function cyl(p,m,r,h,x,y,z,dir='y',segments=64){
  return axis(mesh(p,new T.CylinderGeometry(r,r,h,segments),m,x,y,z),dir);
}
function torus(p,m,r,t,x,y,z,dir='y'){
  const obj=mesh(p,new T.TorusGeometry(r,t,10,80),m,x,y,z);
  if(dir==='y')obj.rotation.x=PI/2;
  if(dir==='x')obj.rotation.y=PI/2;
  return obj;
}
function rounded(w,d,r,pad=0){
  const points=[];
  for(let k=0;k<4;k++){
    const x=(w/2-r)*(k===0||k===3?1:-1), z=(d/2-r)*(k<2?1:-1);
    for(let i=0;i<=12;i++){
      const a=(k+i/12)*PI/2;
      points.push([x+(r-pad)*Math.cos(a),z+(r-pad)*Math.sin(a)]);
    }
  }
  return points;
}
// Sweep a rounded plan around a bevel profile. Rings run from bottom to top.
function shell(parent,mat,w,d,r,rings,cap=true){
  const positions=[],faces=[],N=52;
  function add(level,pad){
    for(const [x,z] of rounded(w,d,r,pad))positions.push(x,level,z);
  }
  rings.forEach(([y,pad],k)=>{
    add(y,pad);
    if(k)for(let i=0;i<N;i++){
      const a=N*(k-1)+i,b=N*(k-1)+(i+1)%N;
      faces.push(a,a+N,b,b,a+N,b+N);
    }
  });
  if(cap)for(const end of [0,1]){
    const n=positions.length/3;
    add(...rings[end?rings.length-1:0]);
    for(let i=1;i<N-1;i++)faces.push(n,n+i+end,n+i+1-end);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  return mesh(parent,geo,mat);
}
function slab(p,m,w,h,d,r,b,x,y,z){
  const rings=[];
  for(let s of [-1,1])for(let i=0;i<=5;i++){
    const a=(s<0?5-i:i)*PI/10;
    rings.push([s*(h/2-b+b*Math.sin(a)),b*(1-Math.cos(a))]);
  }
  return place(p,shell(p,m,w,d,r,rings),x,y,z);
}
function screw(p,x,y,z,r=.087){
  cyl(p,steel,r,.04,x,y,z,'y',24);
  block(p,ink,r*1.53,.006,r*.23,x,y+.021,z).rotation.y=.55;
}

const parts = {};
function component(label,x,y,z){
  const root=group(scene);
  root.name=label;
  parts[label]={root,offset:vec(x,y,z)};
  const button=document.createElement('button');
  button.dataset.part=label;
  button.textContent=label;
  button.onclick=()=>select(label);
  $('parts').appendChild(button);
  return root;
}
const lid=component('Lid',-1.59,3.45,-.83),body=component('Casing',0,-1.58,0),
  drive=component('Spring drive',-4.54,.91,-1.66),train=component('Gear train',-5.16,.57,-.48),
  cylinder=component('Cylinder',3.58,1.06,2.71),comb=component('Comb',2.84,.52,5.62);

// Enamel shell, floating edge reveal, rubber isolation pads and acoustic slots.
for(const x of [-3.26,3.26])for(const z of [-1.87,1.87]){
  cyl(body,rubber,.32,.19,x,.095,z);
  cyl(body,bronze,.34,.045,x,.18,z);
}
slab(body,blue,8.24,.28,5.07,.95,.09,0,.276,0);
slab(body,gold,8.34,.071,5.15,1,.031,0,.393,0);
slab(body,ivory,8.65,.81,5.47,1.12,.22,0,.813,0);
slab(body,ink,8.12,.12,4.97,.92,.052,0,1.205,0);
slab(body,blue,7.98,.085,4.82,.86,.037,0,1.257,0);
for(let i=-5;i<=5;i++){
  const port=slab(body,ink,.065,.027,.336-.006*i*i,.031,.011,i*.158,.815,2.737);
  port.rotation.x=PI/2;
}
for(const x of [-3.59,3.59])for(const z of [-1.94,1.94])screw(body,x,1.302,z);

// Smoked cap. The center is optically clear, the returned lip catches reflections.
shell(lid,brass,8.21,5.055,.966,[[1.19,.028],[1.209,0],[1.256,0],[1.27,.025]],false);
shell(lid,glassEdge,8.16,5.01,.94,[[1.25,0],[1.346,.006],[1.36,.026]],false);
shell(lid,smoke,8.16,5.01,.94,[[1.289,.004],[2.67,.055],[2.815,.076],[2.933,.121],
  [3.02,.189],[3.087,.286],[3.12,.395],[3.135,.51],[3.135,.59]],true);
shell(lid,glassEdge,8.16,5.01,.94,[[3.122,.412],[3.126,.43]],false);

// Crown and the exposed mainspring.
const spring=group(drive,-2.47,1.31,-.79);
cyl(spring,bronze,1.308,.155,0,.078,0);
cyl(spring,brass,1.29,.405,0,.34,0);
cyl(spring,ink,1.208,.035,0,.545,0);
torus(spring,gold,1.247,.052,0,.568,0);
torus(spring,gold,1.283,.028,0,.218,0);
for(let i=0;i<68;i++){
  const a=TAU*i/68;
  block(spring,gold,.06,.206,.063,1.281*Math.sin(a),.352,1.281*Math.cos(a)).rotation.y=a;
}
const coil=[],indices=[];
for(let i=0;i<=540;i++){
  const a=i*TAU/72,r=.185+i/540;
  for(let y of [.565,.735])coil.push(r*Math.cos(a),y,r*Math.sin(a));
  const n=i*2;
  if(i)indices.push(n-2,n-1,n,n,n-1,n+1);
}
const strip=new T.BufferGeometry();
strip.setAttribute('position',new T.Float32BufferAttribute(coil,3));
strip.setIndex(indices);strip.computeVertexNormals();
const tape=steel.clone();tape.side=T.DoubleSide;
mesh(spring,strip,tape);
const winding=[];
for(let i=3;i<coil.length;i+=6)winding.push(vec(coil[i],coil[i+1],coil[i+2]));
mesh(spring,new T.TubeGeometry(new T.CatmullRomCurve3(winding),480,.018,6),steel);
cyl(spring,brass,.278,.25,0,.683,0);
cyl(spring,gold,.211,.05,0,.818,0);
screw(spring,0,.852,0,.133);
const crown=group(drive,-4.68,.823,-.79);
cyl(crown,bronze,.215,.76,.27,0,0,'x');
cyl(crown,gold,.316,.123,.288,0,0,'x');
cyl(crown,red,.521,.424,-.018,0,0,'x');
for(let i=0;i<40;i++){
  const a=i*TAU/40;
  cyl(crown,red,.032,.365,-.018,.514*Math.sin(a),.514*Math.cos(a),'x',10);
}
for(const x of [-.211,.174])torus(crown,red,.469,.052,x,0,0,'x');
cyl(crown,red,.466,.081,-.224,0,0,'x');
cyl(crown,brass,.205,.02,-.27,0,0,'x');
cyl(crown,gold,.151,.026,-.284,0,0,'x');

// Recessed wheels with cutouts and alternating tooth profiles.
function gear(parent,teeth,radius,depth,x,y,z){
  const shape=new T.Shape();
  for(let i=0;i<teeth;i++){
    for(let [u,delta] of [[-.5,-.046],[-.31,-.046],[-.16,.048],[.16,.048],[.31,-.046]]){
      const a=TAU*(i+u)/teeth,r=radius+delta;
      const px=r*Math.cos(a),py=r*Math.sin(a);
      if(!i && u===-.5)shape.moveTo(px,py);
      else shape.lineTo(px,py);
    }
  }
  shape.closePath();
  for(let i=0;i<6;i++){
    const hole=new T.Path(),a=TAU*i/6;
    hole.absarc(radius*.56*Math.cos(a),radius*.56*Math.sin(a),.194*radius,0,TAU,true);
    shape.holes.push(hole);
  }
  const wheel=group(parent,x,y,z);
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.009,bevelSize:.008,bevelSegments:2,curveSegments:7});
  mesh(wheel,geo,brass,0,-depth/2,0).rotation.x=-PI/2;
  torus(wheel,gold,radius*.8,.011,0,depth/2+.01,0);
  cyl(wheel,gold,radius*.33,.185,0,0,0);
  screw(wheel,0,.104,0,Math.min(radius*.21,.103));
  return wheel;
}
const wheels=[[-2.61,1.225,36],[-1.418,1.363,24],[-.981,.693,16]].map(([x,z,n])=>{
  cyl(train,darkSteel,n*.016,.095,x,1.348,z);
  cyl(train,bronze,.116,.31,x,1.463,z);
  return gear(train,n,n*.02,.125,x,1.603,z);
});
const shaftY=2.164,shaftZ=-.552,drumRadius=.705;
const drum=group(cylinder,1.52,shaftY,shaftZ);
cyl(drum,brass,drumRadius,3.83,0,0,0,'x',100);
cyl(drum,steel,.128,4.98,0,0,0,'x');
for(let sign of [-1,1]){
  cyl(drum,bronze,.716,.107,1.94*sign,0,0,'x');
  cyl(drum,gold,.744,.058,1.973*sign,0,0,'x');
  cyl(drum,brass,.59,.122,2.002*sign,0,0,'x');
  for(let x of [1.766,1.809,1.885])torus(drum,gold,.705,.013,x*sign,0,0,'x');
  const bearing=group(cylinder,1.52+2.215*sign,1.298,shaftZ);
  slab(bearing,brass,.412,.147,1.628,.142,.047,0,.073,0);
  slab(bearing,blue,.261,.809,.765,.112,.052,0,.49,0);
  cyl(bearing,blue,.377,.261,0,.862,0,'x');
  cyl(bearing,gold,.272,.29,0,.866,0,'x');
  cyl(bearing,bronze,.175,.36,0,.866,0,'x');
  for(const z of [-.64,.64])screw(bearing,0,.158,z,.082);
}
const transfer=gear(drum,32,.633,.099,-2.411,0,0);
transfer.rotation.z=PI/2;

// One 48-step waltz. Each row is one physical track on the cylinder.
const pitches=[48,50,52,53,55,57,59,60,62,64,65,67,69,71,72,74,76,79];
const score=[
 [0,9],11,14,4,12,11, [5,9],7,9,2,11,12,
 [3,14],16,15,7,12,9, [4,8],6,7,1,11,13,
 [2,16],14,11,4,14,16, [5,17],16,14,9,12,11,
 [1,10],9,8,4,11,13, [0,14],11,9,7,null,null
].map(row=>row===null?[]:[].concat(row));
const spacing=.19,stepTime=.192,period=stepTime*score.length;
const track=i=>spacing*(i-(pitches.length-1)/2);
const contact=.409;
const pinGeometry=new T.CylinderGeometry(.023,.031,.114,12);
score.forEach((row,k)=>row.forEach(i=>{
  const a=contact-TAU*k/score.length;
  const pin=mesh(drum,pinGeometry,gold,track(i),.754*-Math.sin(a),.754*Math.cos(a));
  pin.rotation.x=PI/2+a;
}));
const bank=group(comb,1.52,1.85,1.714);
slab(bank,blue,3.93,.481,.637,.124,.051,0,-.31,.05);
slab(bank,darkSteel,3.84,.115,.558,.09,.035,0,-.025,0);
slab(bank,steel,3.83,.076,.443,.083,.032,0,.054,.023);
slab(bank,gold,3.761,.068,.329,.081,.027,0,.109,.036);
for(const x of [-1.64,-.82,0,.82,1.64])screw(bank,x,.154,.028,.097);
const tines=pitches.map((_,i)=>{
  const finger=group(bank,track(i),0,-.236);
  const length=1.309;
  slab(finger,steel,.148,.052,length,.037,.011,0,0,-length/2);
  block(finger,darkSteel,.121,.064,.095,0,-.02,-length+.055);
  block(finger,steel,.134,.065,.189,0,-.04,-.33-i*.016);
  return finger;
});

// Contact shadows and a broad feathered floor shadow.
const shadowCanvas=document.createElement('canvas');
shadowCanvas.width=shadowCanvas.height=256;
const paint=shadowCanvas.getContext('2d');
const shade=paint.createRadialGradient(128,128,0,128,128,128);
shade.addColorStop(0,'rgba(38,27,16,.47)');
shade.addColorStop(.5,'rgba(49,36,16,.29)');
shade.addColorStop(1,'rgba(45,30,12,0)');
paint.fillStyle=shade;paint.fillRect(0,0,256,256);
const contactMap=new T.CanvasTexture(shadowCanvas);
const floor=group(scene);
function pool(x,z,w,d){
  const panel=mesh(floor,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:contactMap,transparent:true,depthWrite:false}),x,.006,z);
  panel.rotation.x=-PI/2;
}
pool(.14,-.11,13,8.8);
for(let x of [-3.26,3.26])for(let z of [-1.87,1.87])pool(x,z,2.11,1.6);
const ground=mesh(floor,new T.PlaneGeometry(46,46),new T.ShadowMaterial({opacity:.105,depthWrite:false}));
ground.rotation.x=-PI/2;
ground.receiveShadow=true;

let selected='',explode=0,phase=0,playing=false,notes=0;
let yaw=-.481,elevation=.73,zoom=1;
let audio,origin=0,step=0,voices=[];
const hits=pitches.map(()=>-100);
function select(label){
  selected=label===selected?'':label;
  for(const [name,{root}] of Object.entries(parts)){
    root.traverse(o=>{
      if(!o.isMesh)return;
      if(!o.userData.base)o.userData.base=o.material;
      o.material=o.userData.base;
      if(name===selected){
        if(!o.userData.active){
          const lit=o.material.clone();
          lit.emissive.setHex(0xff5b10);lit.emissiveIntensity=.38;
          if(lit.transparent)lit.opacity=.38;
          o.userData.active=lit;
        }
        o.material=o.userData.active;
      }
    });
  }
  document.querySelectorAll('[data-part]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.part===selected));
  dirty=true;
}
function pluck(i){
  const t=audio.currentTime,frequency=440*2**((pitches[i]-69)/12);
  for(const [harmonic,volume,duration] of [[1,.065,1.4],[2.012,.025,.49],[4.17,.012,.138]]){
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.frequency.value=frequency*harmonic;
    gain.gain.setValueAtTime(.00001,t);
    gain.gain.exponentialRampToValueAtTime(volume,t+.003);
    gain.gain.exponentialRampToValueAtTime(.00001,t+duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);osc.stop(t+duration+.005);
    voices.push(osc);
    osc.onended=()=>voices=voices.filter(v=>v!==osc);
  }
  notes++;
}
function pose(){
  const rotation=TAU*phase/period;
  drum.rotation.x=rotation;
  spring.rotation.y=-rotation;
  crown.rotation.x=rotation;
  wheels[0].rotation.y=rotation*68/36;
  wheels[1].rotation.y=-rotation*68/24+.12;
  wheels[2].rotation.y=rotation*68/16;
  tines.forEach((t,i)=>{
    const age=phase-hits[i];
    t.rotation.x=.123*Math.cos(130*age)*Math.exp(-11*age);
  });
  dirty=true;
}
function advance(){
  phase=audio.currentTime-origin;
  while(step*stepTime<=phase){
    for(const i of score[step%score.length]){
      hits[i]=step*stepTime;
      if(phase-hits[i]<.3)pluck(i);
    }
    step++;
  }
  pose();
}
function pause(){
  if(playing)advance();
  playing=false;
  for(const osc of voices)osc.stop();
  $('play').querySelector('span').textContent=phase?'Resume':'Play';
  $('play').setAttribute('aria-label',phase?'Resume':'Play');
  $('icon').setAttribute('d','M6 3v18l15-9Z');
}
$('play').onclick=()=>{
  if(playing)return pause();
  if(explode)return;
  audio ||= new (window.AudioContext||window.webkitAudioContext)();
  audio.resume();
  origin=audio.currentTime-phase;
  playing=true;
  $('play').querySelector('span').textContent='Pause';
  $('play').setAttribute('aria-label','Pause');
  $('icon').setAttribute('d','M5 4h5v16H5ZM14 4h5v16h-5Z');
  advance();
};

let dirty=true;
const samples=[];
for(const {root,offset} of Object.values(parts)){
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!o.isMesh)return;
    const attr=o.geometry.attributes.position;
    const stride=Math.max(1,Math.floor(attr.count/130));
    for(let i=0;i<attr.count;i+=stride)
      samples.push({p:vec().fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld),offset});
  });
}
function frame(){
  const dir=vec(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation));
  camera.position.copy(dir).multiplyScalar(30);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  const bounds=new T.Box3(),v=vec();
  for(const {p,offset} of samples)bounds.expandByPoint(v.copy(p).addScaledVector(offset,explode/100).applyMatrix4(camera.matrixWorldInverse));
  const center=bounds.getCenter(vec()),size=bounds.getSize(vec());
  const h=innerHeight,w=innerWidth;
  const top=h<520?44:72,bottom=h<520?86:w<=680?161:124;
  const scale=zoom*Math.min(.924*w/size.x,(h-top-bottom)/size.y);
  const cy=center.y-(bottom-top)/2/scale;
  camera.left=center.x-w/2/scale;camera.right=center.x+w/2/scale;
  camera.top=cy+h/2/scale;camera.bottom=cy-h/2/scale;
  camera.updateProjectionMatrix();
  dirty=true;
}
function separate(n){
  if(n && playing)pause();
  explode=+n;
  $('explode').value=explode;
  $('play').disabled=!!explode;
  $('assembled').classList.toggle('active',!explode);
  $('exploded').classList.toggle('active',explode===100);
  for(const {root,offset} of Object.values(parts))root.position.copy(offset).multiplyScalar(explode/100);
  floor.position.y=-1.58*explode/100;
  frame();
}
$('explode').oninput=e=>separate(+e.target.value);
$('assembled').onclick=()=>separate(0);
$('exploded').onclick=()=>separate(100);
$('reset').onclick=()=>{
  pause();phase=step=notes=0;hits.fill(-100);pause();
  yaw=-.481;elevation=.73;zoom=1;select('');pose();separate(0);
};
const canvas=$('view'),pointers=new Map(),ray=new T.Raycaster();
let moved=false,start;
const pinch=()=>{const [p,q]=pointers.values();return Math.max(1,p.distanceTo(q))};
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  start=new T.Vector2(e.clientX,e.clientY);
  pointers.set(e.pointerId,start);
  moved=pointers.size>1;
};
canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);
  if(!prev)return;
  const p=new T.Vector2(e.clientX,e.clientY);
  if(p.distanceTo(start)>4)moved=true;
  if(pointers.size===1){
    yaw-=(p.x-prev.x)*.008;
    elevation=clamp(elevation+(p.y-prev.y)*.008,.065,1.535);
    pointers.set(e.pointerId,p);
  }else{
    const before=pinch();
    pointers.set(e.pointerId,p);
    zoom=clamp(zoom*pinch()/before,.6,2.75);
  }
  frame();
};
canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.onpointerup=e=>{
  pointers.delete(e.pointerId);
  if(moved)return;
  ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera);
  const matches=ray.intersectObjects(Object.values(parts).map(p=>p.root),true);
  let obj=(matches.find(hit=>!hit.object.material.transparent)||matches[0])?.object;
  while(obj&&obj.parent!==scene)obj=obj.parent;
  select(obj?.name||'');
};
canvas.onwheel=e=>{
  e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.6,2.75);frame();
};
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth,innerHeight,false);
  frame();
}
window.addEventListener('resize',resize);

$('export').onclick=()=>{
  scene.updateMatrixWorld(true);
  const chunks=['# Clockwork Music Box\n'];
  let base=1;
  const vertex=vec();
  for(const [name,{root}] of Object.entries(parts)){
    const label=name.replace(/ /g,'_');
    chunks.push('o '+label+'\ng '+label+'\n');
    root.traverse(o=>{
      if(!o.isMesh)return;
      const attr=o.geometry.attributes.position,index=o.geometry.index;
      let out='';
      for(let i=0;i<attr.count;i++){
        vertex.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
        out+='v '+vertex.toArray().map(n=>n.toFixed(6)).join(' ')+'\n';
      }
      const idx=i=>base+(index?index.getX(i):i);
      for(let i=0;i<(index?index.count:attr.count);i+=3)
        out+='f '+idx(i)+' '+idx(i+1)+' '+idx(i+2)+'\n';
      chunks.push(out);base+=attr.count;
    });
  }
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(chunks,{type:'text/plain'}));
  link.download='clockwork-'+explode+'.obj';
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
window.box={
  state:()=>({explode,playing,phase,selected,notes,gear:wheels[0].rotation.y,drum:drum.rotation.x,yaw}),
  clean:on=>{document.querySelector('main').hidden=on;dirty=true;}
};
function render(){
  if(playing)advance();
  if(dirty){renderer.render(scene,camera);dirty=false;}
  requestAnimationFrame(render);
}
resize();$('reset').click();render();
})();
