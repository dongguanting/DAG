'use strict';
const T=THREE, pi=Math.PI, view=document.querySelector('#scene');
const capture=new URLSearchParams(location.search).get('render')==='1';
if(capture) document.body.className='render';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(capture?1:Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
view.append(renderer.domElement);
const world=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
let seed=827;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 paint(c.getContext('2d'),w,h);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function material(color,params={}){return new T.MeshStandardMaterial({color,roughness:.52,...params})}
const cache={};
function mesh(g,geo,m,x,y,z){
 if(typeof m==='string') m=cache[m]??=material(m);
 const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);g.add(obj);
 obj.castShadow=obj.receiveShadow=!m.transparent;return obj;
}
function box(g,m,x,y,z,w,h,d){return mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
function tube(g,m,x,y,z,r,h,r2=r,n=16){return mesh(g,new T.CylinderGeometry(r,r2,h,n),m,x,y,z)}
function oval(g,m,x,y,z,a,b,c){const o=mesh(g,new T.SphereGeometry(1,16,10),m,x,y,z);o.scale.set(a,b,c);return o}
function line(g,m,a,b,r){
 const v=new T.Vector3(...b).sub(new T.Vector3(...a));
 const obj=tube(g,m,...a.map((p,i)=>(p+b[i])/2),r,v.length(),r,8);
 obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return obj;
}
function ring(g,m,x,y,z,r,t){return mesh(g,new T.TorusGeometry(r,t,8,32),m,x,y,z)}
const grain=texture(512,256,(c,w,h)=>{
 c.fillStyle='#ba9282';c.fillRect(0,0,w,h);
 for(let i=0;i<1600;i++){
  c.fillStyle=rand()>.45?'#23080432':'#fed9ab25';
  c.fillRect(rand()*w-200,rand()*h,rand()*450,rand()*2);
 }
});
const wood=material('#743730',{map:grain,roughness:.29}),rim=material('#401c1b',{map:grain,roughness:.28}),
brass=material('#f0b357',{metalness:.46,roughness:.31}),gold=material('#facb74',{metalness:.25}),
ebony='#241418',red='#af3621',teal='#126262',cream='#fee6a8',cedar='#99472a';
const glow=color=>new T.MeshBasicMaterial({color});
const light=glow('#ffd588'),hot=glow('#fff6be'),orange=glow('#ff9343');
const halo=texture(128,128,c=>{
 const f=c.createRadialGradient(64,64,0,64,64,64);
 for(const [v,a] of [[0,1],[.23,.45],[.55,.13],[1,0]])f.addColorStop(v,'rgba(255,255,255,'+a+')');
 c.fillStyle=f;c.fillRect(0,0,128,128);
});
function shine(g,x,y,z,size){
 const s=new T.Sprite(new T.SpriteMaterial({map:halo,color:'#ff811f',transparent:true,opacity:.57,depthWrite:false,blending:T.AdditiveBlending}));
 s.position.set(x,y,z);s.scale.setScalar(size);g.add(s);
}
const shade=new T.MeshBasicMaterial({map:halo,color:0,transparent:true,opacity:.92,depthWrite:false});
function shadow(g,x,y,z,w,d){mesh(g,new T.PlaneGeometry(w,d),shade,x,y,z).rotation.x=-pi/2}
function bulb(g,x,y,z,power,radius){
 const l=new T.PointLight('#ffab4e',power,radius,1.6);l.position.set(x,y,z);g.add(l);return l;
}
// Casework. The lower front edge of each opening is the drawer's local origin.
const cabinet=group(world),drawers=[];
for(const x of [-3.82,3.82])for(const z of [-6.05,-.52]){
 box(cabinet,rim,x,.23,z,.63,.46,.68);
 box(cabinet,brass,x,.11,z,.66,.072,.7);
 shadow(world,x,.015,z,2.5,2.5);
}
for(const [y,w,h] of [[.47,8.8,.24],[.65,8.54,.15],[7.53,8.58,.14],[7.72,8.93,.26]]){
 box(cabinet,wood,0,y,-3.3,w,h,6.6+w-8.4);
 box(cabinet,brass,0,y-.36*h,-3.3,w+.025,.029,6.63+w-8.4);
}
box(cabinet,rim,0,4,-6.56,8.4,6.92,.14);
for(const s of [-1,1]){
 box(cabinet,wood,s*4.08,4,-3.3,.3,6.9,6.6);
 box(cabinet,rim,s*4.24,4,-3.3,.09,6.26,5.87);
 box(cabinet,wood,s*4.29,4,-3.3,.04,5.94,5.54);
 for(const a of [-1,1]){
  box(cabinet,brass,s*4.32,4+a*2.86,-3.3,.03,.027,5.32);
  box(cabinet,brass,s*4.32,4,-3.3+a*2.66,.03,5.75,.027);
  box(cabinet,brass,s*4.08,4+a*3.14,.025,.32,.57,.07);
  box(cabinet,brass,s*4.24,4+a*3.14,-.36,.05,.57,.76);
  for(const b of [-1,1])oval(cabinet,rim,s*4.08,4+a*3.14+b*.18,.07,.049,.049,.025);
 }
 // Inlaid moon and mountain ridges on each side
 const panel=group(cabinet,s*4.33,4,-3.3);panel.rotation.y=s*pi/2;
 for(const r of [1.64,1.57,.69])ring(panel,brass,0,r<1?.56:0,0,r,.018);
 for(const dir of [-1,1])for(let i=0;i<4;i++){
  const x=.43*dir,y=.13-.12*i;
  line(panel,brass,[x-dir*1.17,y-.95,.01],[x,y,.01],.015);
  line(panel,brass,[x,y,.01],[x+dir*.91,y-.68,.01],.015);
 }
}
for(let i=0;i<3;i++){
 const y=.75+i*2.24;
 box(cabinet,rim,0,y-.05,-3.25,7.87,.1,6.52);
 const g=group(world,0,y,0);drawers.push(g);
 box(g,wood,0,.07,-3.15,7.74,.14,6.3);
 box(g,ebony,0,.14,-3.15,7.48,.02,6.2);
 box(g,wood,0,.35,.03,7.81,.7,.18);
 box(g,rim,0,.7,.03,7.86,.064,.21);
 box(g,brass,0,.68,.143,7.81,.024,.02);
 for(const s of [-1,1]){
  box(g,wood,s*3.8,.31,-3.17,.15,.55,6.24);
  box(g,brass,s*3.8,.59,-3.17,.165,.03,6.25);
  box(g,brass,s*3.77,.35,.14,.24,.66,.05);
  box(g,brass,0,.35+s*.24,.125,7.38,.022,.02);
  for(const a of [-1,1])oval(g,rim,s*3.77,.35+a*.19,.17,.043,.043,.02);
  const x=s*1.91;
  oval(g,brass,x,.37,.14,.41,.24,.04);
  oval(g,rim,x,.37,.17,.33,.183,.03);
  for(const k of [-1,1])oval(g,gold,x+k*.21,.4,.234,.088,.08,.13);
  const handle=ring(g,brass,x,.314,.331,.212,.048);
  handle.scale.y=.72;handle.rotation.x=-.32;
 }
}
// Paper lanterns with bent bamboo ribs
function lantern(g,x,y,z,r,type){
 const p=group(g,x,y,z);
 const m=[hot,orange,light][type%3];
 oval(p,m,0,0,0,r,r*1.35,r);
 for(let k=-3;k<=3;k++){
  const a=k*.33;
  ring(p,'#c86225',0,a*r,0,r*Math.sqrt(1-(a/1.35)**2),r*.031).rotation.x=pi/2;
 }
 for(const s of [-1,1])tube(p,ebony,0,s*1.31*r,0,r*.42,r*.19);
 tube(p,red,0,-1.71*r,0,r*.11,r*.62,r*.21);
 shine(p,0,0,r,7*r);
}
const [food,lane,sky]=drawers;
// Vendor counters, striped awnings, bamboo steamers and soup bowls
function stall(x,z,w,color,kind){
 const g=group(food,x,.15,z);
 shadow(g,0,.011,0,w*1.9,2.3);
 box(g,cedar,0,.36,0,w,.71,.74);
 box(g,color,0,.37,.381,w-.09,.52,.045);
 for(const a of [-1,1]){
  box(g,wood,a*(w/2-.08),.92,-.24,.087,1.83,.087);
  box(g,brass,a*(w/2-.08),.35,.41,.04,.61,.03);
 }
 box(g,cream,0,.73,0,w+.13,.084,.85);
 box(g,wood,0,.8,0,w+.16,.07,.9);
 box(g,light,0,1.51,-.24,w-.14,.075,.06);
 for(let i=0;i<9;i++){
  const a=(w+.26)/9,dx=(i-4)*a,m=i%2?cream:color;
  box(g,m,dx,1.716,0,a+.002,.072,1.06).rotation.x=.27;
  box(g,m,dx,1.49,.506,a,.19,.05);
  oval(g,m,dx,1.405,.506,a/2,.067,.026);
 }
 lantern(g,w/2-.13,1.208,.39,.126,kind);
 for(let i=-1;i<=1;i++){
  const xx=i*w*.265;
  tube(g,kind===1?teal:'#d68d46',xx,.93,.1,.215,.19,kind===1?.13:.212);
  tube(g,kind===1?'#f68328':rim,xx,1.028,.1,.188,.012);
  for(let k=0;k<5;k++)oval(g,kind===2?'#ea5b28':cream,xx+.115*Math.sin(k*1.26),1.059,.1+.115*Math.cos(k*1.26),.059,.068,.061);
 }
}
stall(-2.42,-1.98,2.07,red,0);stall(0,-1.98,2.03,teal,1);stall(2.42,-1.98,2.07,red,2);
for(const x of [-3,-1.97,-.54,.54,1.97,3]){
 shadow(food,x,.158,-.73,.99,.99);
 for(const a of [-1,1])for(const b of [-1,1])line(food,cedar,[x+a*.15,.15,-.73+b*.15],[x+a*.1,.68,-.73+b*.1],.038);
 tube(food,brass,x,.663,-.73,.245,.06);
 tube(food,red,x,.742,-.73,.256,.108);
}
for(const x of [-2.54,0,2.54])bulb(food,x,1.36,-1.15,2.3,3.8);
// Back panels keep light inside each vendor row
for(const [g,z] of [[food,-2.51],[lane,-2.55]]){
 box(g,wood,0,1,z,7.36,1.69,.11);
 for(const s of [-1,1]){
  box(g,rim,s*3.64,.88,z+.28,.09,1.4,.66);
  for(let i=0;i<5;i++)box(g,cedar,s*3.695,.94,z+.045+i*.122,.04,1.18,.049);
 }
}
// Stone lane with a central tea house
for(let j=0;j<7;j++)for(let i=-5;i<=5;i++){
 box(lane,['#70635a','#655c59','#847770'][Math.floor(rand()*3)],i*.65,.193,-.29-j*.38,.627,.085,.36);
}
for(const x of [-2.5,0,2.5]){
 const g=group(lane,x,.24,-1.96);
 shadow(g,0,.01,0,3.7,2.7);
 box(g,wood,0,.79,0,2.37,1.58,.96);
 box(g,x===0?teal:red,0,.86,.49,2.3,1.37,.03);
 box(g,light,0,.76,.519,2.09,1.17,.035);
 for(let i=-5;i<=5;i++)box(g,wood,.2*i,.774,.545,i%5?.033:.086,1.25,.045);
 for(let j=0;j<=4;j++)box(g,wood,0,.19+j*.287,.552,2.13,.039,.054);
 box(g,rim,0,1.57,0,2.48,.124,1.45);
 for(let i=-8;i<=8;i++)line(g,'#215052',[i*.146,1.784,-.52],[i*.146,1.63,.76],.082);
 if(x){
  for(let i=-2;i<=2;i++)box(g,i%2?red:'#bf5225',.41*i,1.299,.7,.383,.404,.07);
  lantern(g,Math.sign(x)*.87,1.061,.85,.153,0);
 }
 bulb(g,0,.95,.99,1.58,2.75);
}
function shrub(x,z){
 const g=group(lane,x,.24,z);
 tube(g,teal,0,.19,0,.228,.38,.155);
 tube(g,gold,0,.36,0,.24,.044);
 for(let k=0;k<17;k++){
  const leaf=oval(g,k%2?'#218069':'#4e9262',Math.sin(k*4)*.124,.625+rand()*.18,Math.cos(k*4)*.13,.096,.29,.085);
  leaf.rotation.z=Math.sin(k*4)*-.86;
 }
}
for(const x of [-3.28,-1.53,1.53,3.28])shrub(x,-.719);
const plaque=group(lane,0,1.63,-.867);
plaque.rotation.y=.37;
box(plaque,brass,0,0,0,2.04,.91,.075);
let signText='';
const enamel=texture(208,91,()=>{});
enamel.minFilter=T.LinearFilter;
function paintSign(value){
 const c=enamel.image.getContext('2d');
 c.setTransform(208/1024,0,0,91/448,0,0);c.fillStyle='#008b8d';c.fillRect(0,0,1024,448);
 c.strokeStyle='#8bd8bc';c.lineWidth=7;c.strokeRect(19,19,986,410);
 c.fillStyle='#fff1cc';c.textAlign='center';c.textBaseline='middle';c.font='bold 348px Arial,sans-serif';
 signText=value.toUpperCase().slice(0,3);
 c.fillText(signText,512,244,906);enamel.needsUpdate=true;
}
paintSign('TEA');
mesh(plaque,new T.PlaneGeometry(1.97,.85),new T.MeshBasicMaterial({map:enamel}),0,0,.04);
// Lantern canopy
for(const z of [-.35,-1.76]){
 for(const x of [-3.49,0,3.49]){
  tube(sky,wood,x,1.09,z,.068,1.83);
  tube(sky,brass,x,1.956,z,.1,.117);
  oval(sky,gold,x,2.046,z,.084,.084,.084);
 }
 for(const s of [-1,1]){
  let prev;
  for(let i=0;i<=16;i++){
   const f=i/16,x=s*3.49*f,y=1.93-.211*Math.sin(f*pi),v=[x,y,z];
   if(prev)line(sky,rim,prev,v,.021);
   prev=v;
   if(i%4===2){
    const k=(i-2)/4, r=k%2?.246:.209;
    line(sky,rim,v,[x,y-.16,z],.013);
    lantern(sky,x,y-.132-r*1.36,z,r,k+(s+1)/2+(z<-1?1:0));
   }
  }
 }
}
for(const x of [-2.66,0,2.66])bulb(sky,x,1.265,-1,4.55,4);
// Studio
world.background=new T.Color('#08161b');
world.add(new T.HemisphereLight(0xffebdc,0x947891,1.11));
function keyLight(color,power,x,y,z){
 const sun=new T.DirectionalLight(color,power);sun.position.set(x,y,z);world.add(sun);return sun;
}
const sun=keyLight('#ffdaa2',1.62,4,12,9);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.1,far:40});
sun.shadow.normalBias=.016;sun.shadow.bias=-.00018;
keyLight('#83dfee',2.41,4,6,-8);
box(world,material('#060e1a',{roughness:1,metalness:.71}),0,-.05,0,110,.1,110);
shadow(world,0,.01,-2,21,21);
bulb(world,-6,3,-6,37,13).color.set('#389dbf');
// Interaction
const sliders=[...document.querySelectorAll('[type=range]')];
let yaw,pitch,distance;
function draw(){
 const w=view.clientWidth,h=view.clientHeight;
 const size=Math.max(13.92,16.5*h/w)*distance/26;
 camera.top=size/2;camera.bottom=-size/2;camera.right=size*w/h/2;camera.left=-camera.right;
 camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(new T.Vector3(0,4.09,-.25));
 camera.lookAt(0,4.09,-.25);camera.updateProjectionMatrix();
 renderer.render(world,camera);
}
function resize(){renderer.setSize(view.clientWidth,view.clientHeight,false);draw()}
function resetCamera(){yaw=.577;pitch=.37;distance=26;draw()}
function slide(){drawers.forEach((d,i)=>d.position.z=sliders[i].valueAsNumber*.06);draw()}
sliders.forEach(s=>s.oninput=slide);
document.querySelector('#reset').onclick=resetCamera;
document.querySelector('#openAll').onclick=()=>{sliders.forEach(s=>s.value=s.defaultValue);slide()};
document.querySelector('#closeAll').onclick=()=>{sliders.forEach(s=>s.value=0);slide()};
document.querySelector('#letters').oninput=e=>{paintSign(e.target.value);draw()};
function orbit(dx,dy){yaw+=dx;pitch=T.MathUtils.clamp(pitch+dy,.02,1.36);draw()}
let drag;
view.onpointerdown=e=>{view.focus();view.setPointerCapture(e.pointerId);drag=e};
view.onpointermove=e=>{
 if(!drag)return;
 orbit((e.clientX-drag.clientX)*5.2/view.clientWidth,(e.clientY-drag.clientY)*2/view.clientHeight);drag=e;
};
view.onlostpointercapture=()=>drag=null;
view.onkeydown=e=>{
 const k=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);
 if(k<0)return;e.preventDefault();orbit([-.16,.16,0,0][k],[0,0,.08,-.08][k]);
};
view.onwheel=e=>{e.preventDefault();distance=T.MathUtils.clamp(distance*Math.exp(e.deltaY*.001),13,48);draw()};
window.marketLab={inspect(){
 const pts=[-1,1].flatMap(x=>[-1,1].map(y=>plaque.localToWorld(new T.Vector3(x*1.02,y*.455,.04)).project(camera)));
 const u=pts.map(p=>(p.x+1)/2),v=pts.map(p=>(1-p.y)/2);
 return {yaw,distance,drawers:drawers.map(d=>d.position.z/6),cabinetPosition:cabinet.position.toArray(),signText,signBounds:[Math.min(...u),Math.min(...v),Math.max(...u),Math.max(...v)]};
}};
renderer.setSize(view.clientWidth,view.clientHeight,false);
drawers.forEach((d,i)=>d.position.z=sliders[i].valueAsNumber*.06);
resetCamera();
new ResizeObserver(resize).observe(view);
