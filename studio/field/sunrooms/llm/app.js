'use strict';
const T=THREE, $=id=>document.getElementById(id), pi=Math.PI;
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:true});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.setClearColor(0,0);
const cube=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,26), sphere=new T.SphereGeometry(1,20,14);
const white=0xfff8e8, brass=0xb58248, dark=0x3e3830, walnut=0x915832, linen=0xe5d5bb;
const materials=new Map();
let seed=519;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function material(c){
 if(c.isMaterial)return c;
 if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.85}));
 return materials.get(c)
}
function mesh(p,g,c,x,y,z,w,h,d){
 const m=new T.Mesh(g,material(c));
 m.position.set(x,y,z);m.scale.set(w,h,d);
 m.castShadow=m.receiveShadow=true;p.add(m);return m
}
function group(p,x,y,z,angle=0){
 const m=new T.Group();m.position.set(x,y,z);m.rotation.y=angle;p.add(m);return m
}
function box(p,c,x,y,z,w,h,d){return mesh(p,cube,c,x,y,z,w,h,d)}
function oval(p,c,x,y,z,w,h,d){return mesh(p,sphere,c,x,y,z,w,h,d)}
function tube(p,c,x,y,z,r,h){return mesh(p,cylinder,c,x,y,z,r,h,r)}
function pad(p,c,x,y,z,w,h,d,r=.065){
 const g=new T.BoxGeometry(w,h,d,6,6,6), a=g.attributes.position, v=new T.Vector3(), b=new T.Vector3(w/2-r,h/2-r,d/2-r);
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i);
  const q=v.clone().clamp(b.clone().negate(),b);
  v.sub(q).normalize().multiplyScalar(r).add(q);a.setXYZ(i,v.x,v.y,v.z)
 }
 g.computeVertexNormals();return mesh(p,g,c,x,y,z,1,1,1)
}
function texture(size,draw){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 draw(canvas.getContext('2d'),size);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
const oak=texture(1536,(ctx,s)=>{
 for(let j=0;j<36;j++){
  const y=j*s/36;let x=-rand()*450;
  while(x<s){
   const w=250+rand()*350;
   ctx.fillStyle='hsl('+(30+rand()*5)+' 54% '+(58+rand()*14)+'%)';ctx.fillRect(x,y,w,s/36+1);
   ctx.strokeStyle='#63381355';ctx.strokeRect(x,y,w,s/36);
   for(let i=0;i<110;i++){
    ctx.fillStyle=i%2?'#8c472013':'#fff5c91a';
    const a=rand()*w;ctx.fillRect(x+a,y+rand()*s/36,rand()*(w-a),1)
   }
   x+=w
  }
 }
});
const rug=texture(768,(c,s)=>{
 c.fillStyle='#ede2cd';c.fillRect(0,0,s,s);
 for(let j=0;j<9;j++)for(let i=0;i<10;i++){
  c.save();c.translate(50+i*74,48+j*84);c.scale(.79,1);c.rotate(pi/4);
  c.strokeStyle=j%2?'#9a553a':'#566266';c.lineWidth=3;
  c.strokeRect(-20,-20,40,40);c.fillStyle=c.strokeStyle;c.fillRect(-6,-6,12,12);c.restore()
 }
 for(let i=0;i<s;i+=3){c.fillStyle='#f9efd64a';c.fillRect(i,0,1,s);c.fillRect(0,i,s,1)}
});
const shadeMap=texture(128,(c,s)=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#2d170ac0');g.addColorStop(.55,'#2d170a66');g.addColorStop(1,'#2d170a00');
 c.fillStyle=g;c.fillRect(0,0,s,s)
});
function shade(p,x,z,w,d,y=.012,opacity=.64){
 const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false,opacity}));
 m.rotation.x=-pi/2;m.position.set(x,y,z);p.add(m)
}
function plant(p,x,y,z,s){
 const g=group(p,x,y,z);g.scale.setScalar(s);
 shade(g,0,0,1,1);tube(g,0xbd6943,0,.23,0,.27,.46);tube(g,0xd78357,0,.43,0,.305,.08);tube(g,dark,0,.47,0,.25,.02);
 for(let i=0;i<18;i++){
  const h=.22+rand()*.87,l=.19+rand()*.27,b=group(g,0,.46,0,i*2.4);
  const stem=tube(b,0x40542b,l/2,h/2,0,.011,Math.hypot(l,h));stem.rotation.z=-Math.atan(l/h);
  oval(b,[0x476535,0x7c903a,0x354f28,0x61834d][i%4],l,h,0,.26,.046,.115).rotation.z=rand()*1.7-.6
 }
}
function legs(p,w,d,h,c=walnut){
 for(const i of [-1,1])for(const j of [-1,1])box(p,c,i*w/2,h/2,j*d/2,.065,h,.065)
}
const colors=[0xa94025,0x324657,0xdbad57,0x9da694,0xe6d5b3,0x6d554e];
function shelf(p,x,z,angle){
 const g=group(p,x,0,z,angle);
 box(g,walnut,0,1.15,-.18,3,2.3,.08);
 for(let i of [-1,1])box(g,walnut,i*1.48,1.15,0,.07,2.3,.42);
 for(let j=0;j<=5;j++){
  const y=.07+j*.44;
  box(g,0xb37a4b,0,y,0,3,.06,.45);
  if(j<5)for(let u=-1.38;u<1.37;u+=.115){
   const h=.19+rand()*.19;
   if(u>0&&u<.43)continue;
   box(g,colors[Math.floor(rand()*6)],u,y+.03+h/2,.035,.104,h,.27);
   if(rand()>.4)box(g,linen,u,y+h-.04,.174,.08,.018,.01)
  }
 }
 plant(g,-.9,2.3,0,.39);
 oval(g,white,.87,2.49,0,.18,.2,.18);tube(g,white,.87,2.67,0,.08,.17)
}
function art(p,x,z,angle){
 const g=group(p,x,1.78,z,angle);
 box(g,walnut,0,0,0,1.23,1.52,.06);box(g,white,0,0,.033,1.15,1.44,.02);
 box(g,0xd7bd90,0,0,.05,.95,1.21,.01);
 oval(g,0xc65226,.09,.23,.07,.27,.27,.01);
 oval(g,0x324955,-.13,-.28,.08,.32,.25,.01)
}
function dining(p,x,z,angle){
 const g=group(p,x,0,z,angle);
 shade(g,0,0,4.1,3.4);
 box(g,0xc28a50,0,.785,0,2.1,.095,1.19);legs(g,1.83,.93,.77);
 for(const i of [-1,1])for(const j of [-1,1]){
  const q=group(g,i*.56,0,j*(.81+rand()*.19),j>0?0:pi);
  shade(q,0,0,1,1);legs(q,.42,.42,.43);
  pad(q,0x9b5a32,0,.46,0,.54,.09,.55,.04);
  for(const a of [-.22,.22])box(q,walnut,a,.7,.235,.05,.6,.05);
  box(q,walnut,0,.92,.235,.54,.18,.046);
  tube(g,white,i*.56,.844,j*.35,.185,.023);
  tube(g,0xe6ddc3,i*.56,.858,j*.35,.14,.01);
  tube(g,0xf9efd8,i*.56+.23,.89,j*.25,.059,.114);
  tube(g,walnut,i*.56+.23,.949,j*.25,.049,.002)
 }
 plant(g,0,.84,0,.41)
}
function lounge(p,x,z,angle){
 const g=group(p,x,0,z,angle);
 box(g,new T.MeshStandardMaterial({map:rug}),0,.017,0,3.6,.024,3.92).castShadow=false;
 shade(g,1.21,0,2,5,.034);
 const blue=0x577589;
 pad(g,0x394e62,1.19,.25,0,1.08,.34,3.44);
 for(let i=-1;i<=1;i++){
  pad(g,blue,1.08,.475,i*.99,.82,.24,.98);
  pad(g,0x607f91,1.515,.785,i*.99,.32,.86,.98,.11).rotation.z=.13
 }
 for(let i of [-1,1]){
  pad(g,blue,1.17,.53,i*1.624,1.09,.75,.23);
  pad(g,i>0?0xc96838:linen,1.13,.83,i*1.17,.29,.64,.64,.126).rotation.set(i*.21,.12,.3)
 }
 shade(g,-.57,0,2.27,2.8,.036);
 tube(g,0x98603a,-.52,.46,0,.77,.088).scale.x=.56;
 tube(g,walnut,-.52,.24,0,.24,.42);
 box(g,0x833c25,-.55,.534,.19,.38,.06,.34).rotation.y=.24;
 box(g,linen,-.53,.593,.21,.36,.06,.32);
 oval(g,0xe4b481,-.54,.56,-.3,.185,.085,.185)
}
function windowBay(parent,width,glass){
 const g=parent;
 for(let y of [.245,2.9])box(g,white,0,y,0,width,y>1?.22:.49,.21);
 for(let i=-2;i<=2;i++)box(g,white,width*i/4,1.61,0,i%2?.052:.096,2.36,.14);
 for(let y of [1.45,2.36])box(g,white,0,y,0,width,.047,.13);
 box(g,white,0,.48,.045,width,.07,.38);
 const pane=box(g,glass,0,1.6,-.095,width,2.37,.01);pane.castShadow=false
}
function makeUnit(id){
 const scene=new T.Scene(), model=group(scene,0,0,0), inside=group(model,0,0,0);
 const glass=new T.MeshBasicMaterial({color:0xfff8db,transparent:true,opacity:.76});
 const sky=new T.HemisphereLight(0xfff7ed,0xe1c19e,1.9);scene.add(sky);
 const sun=new T.DirectionalLight(0xffdfa1,3);scene.add(sun);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-6.6,right:6.6,bottom:-6,top:6,near:1,far:35});
 sun.shadow.bias=-.00019;sun.shadow.normalBias=.009;
 shade(scene,0,.3,16.5,9,-.35,.47);
 for(let x of [-3.4,0,3.4])shade(scene,x,0,6.5,8,-.34,.36);
 box(model,white,0,-.16,0,10.25,.31,5.75);
 box(model,new T.MeshStandardMaterial({map:oak}),0,-.012,0,10,.024,5.5);
 for(let s of [-1,1]){
  box(model,white,s*5.04,1.5,-2.76,.22,3,.23);
  box(model,white,s*5.04,1.5,2.76,.22,3,.23);
 }
 box(inside,white,5.04,1.5,0,.22,3,5.5);
 box(inside,white,0,1.5,2.76,10,3,.22);
 box(model,white,5.04,.12,0,.22,.24,5.5);box(model,white,0,.12,2.76,10,.24,.22);
 const divider=id?-.65:.13;
 for(const z of [-2.08,2.39])box(model,white,divider,1.5,z,.16,3,z<0?1.38:.8);
 box(model,white,divider,2.8,.25,.16,.4,3.6);
 if(!id){
  box(model,white,-5.04,1.5,0,.22,3,5.5);
  for(let x of [-2.46,2.46])windowBay(group(model,x,0,-2.76),4.12,glass);
  for(let x of [-4.73,0,4.73])box(model,white,x,1.5,-2.76,x===0?.84:.48,3,.23);
  shelf(model,-4.67,.68,pi/2);art(model,-4.89,-1.6,pi/2);
  dining(model,-2.15,.04,0);lounge(model,2.65,.23,0);
  plant(model,-4.16,-.002,-1.89,1.2);plant(model,4.22,0,-2.08,1.13)
 }else{
  windowBay(group(model,-5.04,0,0,pi/2),5.36,glass);
  box(model,white,0,1.5,-2.76,10,3,.22);
  shelf(model,2.9,-2.41,0);art(model,-2.82,-2.61,0);art(model,.44,-2.61,0);
  lounge(model,-2.79,0,0);dining(model,1.92,.21,pi/2);
  plant(model,4.18,0,1.96,1.28);plant(model,-4.21,0,2.09,.75)
 }
 const bulb=new T.MeshBasicMaterial({color:0xfff6df});
 function lamp(x,z,h){
  tube(model,brass,x,h/2,z,.024,h);tube(model,dark,x,.039,z,.24,.078);
  oval(model,bulb,x,h,z,.265,.26,.265);
  const light=new T.PointLight(0xffaf5b,0,6);light.position.set(x,h-.22,z);scene.add(light);return light
 }
 const lights=[lamp(-.54+(id?1:0),-1.85,1.69),lamp(id?-4:4.43,id?-2.05:2.19,1.48)];
 return {id,scene,sky,sun,glass,bulb,lights,inside,divider,ortho:new T.OrthographicCamera(),eye:new T.PerspectiveCamera(67,1,.035,44)}
}
const units=[makeUnit(0),makeUnit(1)];
const main=document.querySelector('main');
let unit,compare,room,minutes,playing,yaw,pitch,regions,drag,last=0;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function solar(id){
 const progress=clamp((minutes-360)/720,0,1), high=Math.sin(progress*pi);
 const angle=progress*pi-.35, altitude=high*.88;
 const x=-Math.sin(angle),z=-Math.cos(angle);
 const strength=clamp(high*3.5,0,1), ambient=high*.21;
 const direct=clamp((id?-x:-z)*strength,0,1)*Math.cos(altitude);
 const levels=id?[ambient+.8*direct,ambient*.62+.29*direct]:[ambient+.69*direct,ambient+.85*direct];
 return {x,z,altitude,high,strength,levels:levels.map(f=>Math.round(100*f))}
}
function draw(u,r){
 const {scene,sky,sun,glass,bulb,lights,ortho,eye}=u;
 const {x,z,altitude,high,strength}=solar(u.id);
 sun.position.set(x,Math.tan(altitude),z).normalize().multiplyScalar(17);
 sun.intensity=strength*3.35;
 sky.intensity=.41+strength*1.48+high*.28;
 sky.color.set(0x7d90c5).lerp(new T.Color(0xfffaf6),strength);
 glass.color.set(0x202b4c).lerp(new T.Color(0xfff9e9),strength);
 bulb.color.set(strength<.55?0xffc66e:0xfff5e3);
 lights.forEach(l=>l.intensity=(1-strength)*8.6);
 u.inside.visible=room!==null;
 const aspect=r.w/r.h;
 let camera;
 if(room!==null){
  camera=eye;eye.aspect=aspect;
  eye.position.set(room===0?2.32:-2.29,1.49,2.24);
  eye.rotation.set(pitch,yaw,0,'YXZ')
 }else{
  camera=ortho;
  const framingWidth=main.clientWidth<=680?13.1:12.15;
  const size=Math.max(7.25,framingWidth/aspect)/2;
  Object.assign(ortho,{top:size,bottom:-size,left:-size*aspect,right:size*aspect,near:.1,far:80});
  ortho.position.set(8.1,11.35,16.4);ortho.lookAt(0,1.28,0)
 }
 camera.updateProjectionMatrix();
 renderer.setViewport(r.x,main.clientHeight-r.y-r.h,r.w,r.h);
 renderer.render(scene,camera)
}
function dateText(){
 const hours=Math.floor(minutes/60), mm=Math.floor(minutes%60);
 return (hours%12||12)+':'+String(mm).padStart(2,'0')+'<small>'+(hours<12?'AM':'PM')+'</small>'
}
function render(){
 const w=main.clientWidth,h=main.clientHeight,compact=w<=680;
 renderer.autoClear=false;renderer.clear();
 const top=compact?110:h*.11, bottom=compact?h-105:h*.86;
 const reserved=compare?(compact?42:w<850?105:65):compact?Math.min(90,(bottom-top)*.2):0;
 const views=compare?[0,1]:[unit];
 regions=views.map((id,i)=>{
  const stacked=compact&&compare;
  const width=compare&&!compact?w/2:w,height=(bottom-top)/(stacked?2:1);
  const r={id,x:stacked?0:i*width,y:top+(stacked?height*i:0)+reserved,w:width,h:Math.max(1,height-reserved)};
  draw(units[id],r);
  const values=solar(id).levels;
  values.forEach((v,index)=>{
   $('level'+id+index).value=v;
   $('amount'+id+index).textContent=v+'%'
  });
  return r
 });
 $('clock').innerHTML=dateText();$('time').value=minutes;
 $('marker').style.left=(minutes-300)/10.2+'%';
}
function layout(){
 main.classList.toggle('inside',room!==null);main.classList.toggle('split',compare);
 ['unitA','unitB','compare'].forEach((id,i)=>$(id).setAttribute('aria-pressed',compare?i===2:i===unit));
 $('mode').querySelector('span').textContent=room!==null?'Back to plan':'Interior';
 $('hint').textContent=room!==null?'Drag to look around': 'Select a room to enter';
 $('reports').innerHTML=(compare?[0,1]:[unit]).map(id=>
 '<section class="report"><div><small>Relative daylight</small><h2>'+ (id?'B · South-west':'A · East')+'</h2></div>'+
 ['Living','Dining'].map((name,j)=>'<div><label>'+name+'<b id="amount'+id+j+'"></b></label><meter max="100" id="level'+id+j+'"></meter></div>').join('')+'</section>').join('');
 render()
}
function setPlay(p){
 playing=p;$('play').textContent=p?'Ⅱ':'▶';
 $('play').setAttribute('aria-label',p?'Pause day':'Play day');
 if(p){last=performance.now();requestAnimationFrame(tick)}
}
function tick(now){
 if(!playing)return;
 minutes+=Math.min(now-last,125)*.035;last=now;
 if(minutes>=1320){minutes=1320;setPlay(false)}
 render();if(playing)requestAnimationFrame(tick)
}
function choose(id){unit=id;room=null;compare=false;layout()}
function enter(id,j){
 unit=id;room=j;compare=false;yaw=id&&j===0?.69:0;pitch=-.32;layout()
}
$('unitA').onclick=()=>choose(0);$('unitB').onclick=()=>choose(1);
$('compare').onclick=()=>{compare=!compare;room=null;layout()};
$('mode').onclick=()=>room!==null?choose(unit):enter(unit,0);
$('play').onclick=()=>{if(minutes>=1320)minutes=300;setPlay(!playing)};
$('time').oninput=e=>{setPlay(false);minutes=Number(e.target.value);render()};
$('view').onpointerdown=e=>{
 $('view').setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY}
};
$('view').onpointermove=e=>{
 if(!drag||room===null)return;
 yaw+=(e.clientX-drag.x)*.007;pitch=clamp(pitch+(e.clientY-drag.y)*.007,-1.33,1.33);
 drag={x:e.clientX,y:e.clientY};render()
};
$('view').onpointercancel=()=>drag=null;
$('view').onpointerup=e=>{
 if(!drag)return;drag=null;
 if(room!==null)return;
 const r=regions.find(v=>e.clientX>=v.x&&e.clientX<v.x+v.w&&e.clientY>=v.y&&e.clientY<v.y+v.h);
 if(!r)return;
 const u=units[r.id],ray=new T.Raycaster();
 ray.setFromCamera({x:(e.clientX-r.x)*2/r.w-1,y:1-(e.clientY-r.y)*2/r.h},u.ortho);
 const hit=ray.intersectObjects(u.scene.children,true).find(v=>v.object.visible&&v.object.parent!==u.inside&&v.point.y>=0);
 if(hit)enter(u.id,Number((hit.point.x<u.divider)!==Boolean(u.id)))
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')choose(unit)});
for(let i=0;i<28;i++)$('sun').innerHTML+='<path transform="rotate('+i*360/28+' 21 21)" d="M21 1V10"/>';
for(let i=0;i<=102;i++){
 const event={6:'Sunrise',42:'Midday',78:'Sunset',102:'10pm'}[i];
 const pos='style="left:'+i*100/102+'%"';
 $('ticks').innerHTML+='<i class="'+(event?'event':i%6?'':'hour')+'" '+pos+'></i>'+(event?'<span '+pos+'>'+event+'</span>':'')
}
function resize(){
 renderer.setPixelRatio(Math.min(1.8,devicePixelRatio));renderer.setSize(main.clientWidth,main.clientHeight,false);
 render()
}
function reset(){
 setPlay(false);minutes=510;pitch=yaw=0;drag=null;choose(0)
}
window.lab={reset,inspect:()=>({unit:unit?'B':'A',compare,room:room===null?null:room?'Dining':'Living',minutes:Math.round(minutes),playing,yaw,pitch,daylight:units.map(u=>solar(u.id).levels)})};
reset();resize();window.addEventListener('resize',resize)
