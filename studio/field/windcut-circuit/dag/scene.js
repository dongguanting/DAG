'use strict';
const $=id=>document.getElementById(id);
const renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,alpha:false});
const camera=new THREE.PerspectiveCamera(46,1,.25,1500);
const world=new THREE.Scene();
world.fog=new THREE.FogExp2(0x84c6d6,.0041);
world.background=new THREE.Color(0x84c6d6);
const clamp=THREE.MathUtils.clamp, tau=Math.PI*2;
let seed=32814;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const mix=(a,b,k)=>new THREE.Color(a).lerp(new THREE.Color(b),clamp(k,0,1));
const color=c=>new THREE.Color(c);
const basic=opts=>new THREE.MeshBasicMaterial({side:THREE.DoubleSide,...opts});
function addMesh(geo,mat,parent=world){
 const mesh=new THREE.Mesh(geo,mat);parent.add(mesh);return mesh;
}
// Procedural skydome. Cloud silhouettes are layered from large lobes to small scallops.
function drawSky(){
 const canvas=document.createElement('canvas');canvas.width=4096;canvas.height=1536;
 const ctx=canvas.getContext('2d');
 function wash(y1,y2,stops){
  const gradient=ctx.createLinearGradient(0,y1,0,y2);
  stops.forEach(([t,col])=>gradient.addColorStop(t,col));ctx.fillStyle=gradient;
 }
 wash(0,920,[[0,'#174974'],[.59,'#2a75a5'],[.77,'#5fa7c8'],[.87,'#84c6d6'],[1,'#64a7bf']]);
 ctx.fillRect(0,0,4096,1536);
 function cloud(x,y,w,h){
  let lobes=[];
  for(let i=-4;i<=4;i++){
   let rise=h*Math.exp(-.12*i*i)*(.75+random()*.31);
   lobes.push([x+w*i/5,y-rise,w*(.18+.13*random()),h*(.16+.16*random())]);
  }
  for(let j=0;j<3;j++){
   wash(y-h*1.27,y+10,[[0,'#ffe6a0'],[.25,j?'#ffb58d':'#ffca95'],[.5,j?'#dfa79d':'#ffb299'],[.82,'#9c9ea9'],[1,'#8bbfd0']]);
   ctx.globalAlpha=j?.33:.97;ctx.beginPath();ctx.moveTo(x-w*1.35,y);
   for(let dx=-w*1.35;dx<=w*1.35;dx++){
    let height=0;
    for(const [a,b,r,v] of lobes){
     const fraction=Math.abs(x+dx-a)/r;
     const slope=1-Math.sqrt(Math.max(0,1-Math.min(1,fraction)**2));
     const rise=y-b+v*(1-slope-j*.83)-h*Math.max(0,fraction-.95)*1.04;
     height=Math.max(height,rise);
    }
    ctx.lineTo(x+dx,y-height);
   }
   ctx.lineTo(x+w*1.35,y);ctx.fill();
  }
  ctx.globalAlpha=1;
 }
 for(let i=-1;i<26;i++)cloud(i*175,780,140+random()*65,28+50*random());
 cloud(1800,771,192,171);cloud(2230,771,90,133);cloud(2294,771,107,138);
 cloud(550,775,200,150);cloud(995,778,222,200);cloud(3350,775,290,214);
 wash(713,800,[[0,'#84c6d600'],[.8,'#84c6d6'],[1,'#7abed1']]);ctx.fillRect(0,687,4096,116);
 ctx.fillStyle='#fffaf0';
 for(let i=0;i<2650;i++){
  ctx.globalAlpha=.13+random()*.67;
  const s=.4+random()*.95;
  ctx.fillRect(random()*4096,420+random()*318,s,s);
 }
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const geo=new THREE.SphereGeometry(1000,80,40);
 const uv=geo.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),.5+(uv.getY(i)-.5)*1.33);
 geo.scale(-1,1,1);
 const sky=addMesh(geo,basic({map:tex,depthWrite:false,fog:false}));
 sky.rotation.y=-Math.PI/2;
 sky.renderOrder=-10;return sky;
}
const sky=drawSky();
// Bake directional shading into static meshes, sharing draw calls across islands.
class Surface{
 constructor(){this.p=[];this.c=[];this.faces=[]}
 vertex(v,c){this.p.push(v.x,v.y,v.z);this.c.push(c.r,c.g,c.b);return this.p.length/3-1}
 quad(a,b,c,d){this.faces.push(a,b,c,a,c,d)}
 strip(a,b,loop=false){
  for(let j=0;j<a.length-(loop?0:1);j++){let k=(j+1)%a.length;this.quad(a[j],a[k],b[k],b[j])}
 }
 bake(parent=world,props={}){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
  geo.setIndex(this.faces);return addMesh(geo,basic({vertexColors:true,...props}),parent);
 }
}
const rock=new Surface();
function crown(x,y,z,r,sy,tint){
 const c=color(tint),phase=random()*tau;
 let prev;
 for(const [level,radius,shade] of [[-.36,.56,.24],[.2,1,.52],[.79,.74,1],[1,.01,1.4]]){
  const row=[];
  for(let i=0;i<6;i++){
   const a=i*tau/6+phase;
   row.push(rock.vertex(new V(x+r*radius*Math.cos(a),y+r*sy*level,z+r*radius*Math.sin(a)),c.clone().multiplyScalar(shade*(1+.25*Math.cos(a+2))*(.74+.42*random()))));
  }
  if(prev)rock.strip(prev,row,true);prev=row;
 }
}
function island(x,z,y,r,h,detail=1,lean=0){
 const n=detail===2?62:detail?29:16;
 const phase=random()*tau,tone=random(),sides=[];
 for(let i=0;i<n;i++){
  const a=i*tau/n;
  sides.push({a,rad:.89+.065*Math.sin(5*a+phase)+.07*random()+.055*Math.sin(11*a),groove:.31+random()*.92,crest:.15*random()+.085*Math.sin(a*4+phase)});
 }
 const levels=[[-1,.08],[-.91,.5],[-.75,.87],[-.48,1.03],[-.28,1],[-.16,.97],[-.08,.91],[-.034,.84],[-.01,.72],[0,.54],[.04,0]];
 let prev;
 const forest=[0x334e29,0x435d27,0x304b26,0x273e2c,0x53672c];
 for(const [v,size] of levels){
  const ring=[];
  for(const {a,rad,groove,crest} of sides){
   const radius=r*size*(rad+.022*random());
   const point=new V(x+Math.cos(a)*radius+lean*v,y+h*v+crest*r*(1+v),z+Math.sin(a)*radius);
   const light=.5+.5*Math.cos(a+2.56);
   let col=mix(0x103645,0x67838a,light*.8+tone*.2);
   col.lerp(color(0x9dafa8),light**4*clamp(1+v*3,0,1));
   col.lerp(color(0x6de8e0),clamp(-v*1.1,0,.66)*(.5+.5*Math.sin(a*3)));
   if(v>=-.01)col=color(forest[Math.floor(random()*5)]);
   col.multiplyScalar((.84+random()*.32)*groove*(v===-.034?1.32:1));
   ring.push(rock.vertex(point,col));
  }
  if(prev)rock.strip(prev,ring,true);prev=ring;
 }
 const count=detail===2?60:detail?22:4;
 for(let i=0;i<count;i++){
  const t=i*2.4,rad=r*.69*Math.sqrt(random());
  let tx=x+Math.sin(t)*rad,tz=z+Math.cos(t)*rad,ty=y+.07*r;
  let scale=r*(.075+.13*random());
  if(i%6===0){
   const v=-.09-.48*random();tx=x+.82*r*Math.sin(t)+v*lean;tz=z+.82*r*Math.cos(t);ty=y+h*v;scale*=.8;
  }
  crown(tx,ty,tz,scale,1.3,forest[Math.floor(random()*5)]);
 }
}
const pathSamples=Array.from({length:327},(_,i)=>at(i*lengthM/327));
let islands=[];
function place(x,z,y,r,h,l=0){
 islands.push({x,z,r});island(x,z,y,r,h,2,l)
}
place(4,-156,42,10.5,119,6);place(45,-157,28,11.5,101,-6);
place(-36,-46,6,15,67,-8);place(-24,-73,-4,11,56,-7);
place(19,-49,-9,10,52,7);place(26,-81,-5,13,56,5);
place(-44,-123,9,15,85,1);place(58,-99,12,14,92,14);
for(let i=0;i<1300&&islands.length<147;i++){
 const x=random()*740-320,z=random()*740-370;
 const r=6+random()*20;
 if(pathSamples.some(p=>Math.hypot(x-p.x,z-p.z)<r+14))continue;
 if(islands.some(q=>Math.hypot(x-q.x,z-q.z)<(r+q.r)*.92))continue;
 islands.push({x,z,r});
 const low=Math.abs(x)<90&&z<0&&z>-210;
 island(x,z,(low?-13:-18)+random()*(low?9:49),r,60+random()*60,Math.abs(x)>300||Math.abs(z)>295?0:1,random()*15-7.5);
}
rock.bake();
// A floating lacquered ribbon with pale pinstripes and a sunlit inside lane.
const ribbon=new Surface();
function deck(d,x,lift=0){
 const f=frame(d);
 f.p.addScaledVector(f.right,x*.71);
 f.p.y+=lift-10.2-.004*x*x-clamp(bend(d)*8,-.21,.21)*x;return f.p;
}
let prevRow;
const trim=[[-5.45,0x7f1929],[-5.31,0xc83638],[-5.29,0xffecd7],[-5.13,0xffecd7],[-5.11,0xb72839],[-4.86,0xb72839],[-4.84,0xffdbb5],[-4.76,0xffdbb5],[-4.74,0xbc303c],[-1.7,0xc93138],[-1.68,0xffb570],[-1.61,0xffb570],[-1.59,0xbc2835]];
for(let i=0;i<=1000;i++){
 const d=lengthM*i/1000;
 const row=trim.concat(trim.slice().reverse().map(([x,c])=>[-x,c])).map(([x,c])=>ribbon.vertex(deck(d,x),color(c).multiplyScalar(.93+.07*Math.cos(.11*d))));
 if(prevRow)ribbon.strip(prevRow,row);prevRow=row;
}
for(let i=87;i<206;i+=8){
 const gold=color(0xffed92);
 const row=d=>[1.9,3.25,4.6].map((x,j)=>ribbon.vertex(deck(d+(j===1?1.55:0),x,.055),gold));
 ribbon.strip(row(i),row(i+1.45));
}
for(let i=0;i<14;i++){
 const x=(i-7)*.74;
 for(let j=0;j<2;j++){
  const row=d=>[x,x+.74].map(v=>ribbon.vertex(deck(d,v,.075),color((i+j)%2?0x572433:0xffeed6)));
  ribbon.strip(row(.74*j),row(.74*(j+1)));
 }
}
ribbon.bake();
function gateAt(d){
 const g=new THREE.Group(),{p,dir}=frame(d);world.add(g);
 g.position.copy(p);g.rotation.y=Math.atan2(-dir.x,-dir.z);
 const path=new THREE.CurvePath(),line=(a,b)=>path.add(new THREE.LineCurve3(new V(...a),new V(...b)));
 line([-6,-10.2,0],[-6,2.8,0]);
 path.add(new THREE.QuadraticBezierCurve3(new V(-6,2.8,0),new V(-6,4.15,0),new V(-4.65,4.15,0)));
 line([-4.65,4.15,0],[4.65,4.15,0]);
 path.add(new THREE.QuadraticBezierCurve3(new V(4.65,4.15,0),new V(6,4.15,0),new V(6,2.8,0)));
 line([6,2.8,0],[6,-10.2,0]);
 for(const [r,alpha] of [[.18,1],[.34,.44],[.53,.21],[.85,.11],[1.35,.052]]){
  const mat=alpha===1?basic({color:0xf5ffff}):basic({color:0x42ceff,blending:THREE.AdditiveBlending,transparent:true,opacity:alpha,side:THREE.FrontSide,depthWrite:false});
  addMesh(new THREE.TubeGeometry(path,64,r,8,false),mat,g);
 }
 for(const side of [-1,1]){
  let jewel=addMesh(new THREE.OctahedronGeometry(.46),basic({color:0xc0ffff}),g);jewel.position.set(side*4,5.3,0);jewel.scale.y=1.9;
 }
 return g;
}
const arches=gates.map(gateAt);
function glider(palette,size){
 const group=new THREE.Group(),body=new Surface(),[paper,paint,shade]=palette;
 for(const sign of [-1,1]){
  let previous;
  for(let i=0;i<=54;i++){
   const t=i/54,span=4.3*t,depth=2.96*(1-t**1.5)+.042;
   const front=-1.74+3.17*t**1.61;
   const y=.13+.31*Math.sin(t*Math.PI)-.31*t*t;
   const point=u=>new V(sign*span,y+.12*Math.sin(u*Math.PI)*(1-t)-.16*u*(1-t),front+u*depth);
   const band=.25-.16*t;
   const swoop=.71-.32*Math.sin(Math.PI*t);
   let row=[];
   for(const [u,col] of [[0,shade],[.018,paint],[band*.58,paint],[band*.585,paper],[band*.77,paper],[band*.78,paint],[band,paint],[band+.001,paper],[swoop,paper],[swoop+.001,paint],[swoop+.12*(1-t),paint],[swoop+.121*(1-t),paper],[.985,paper],[1,shade]]){
    const light= .83+.16*Math.sin(u*3.14)+sign*.085-.32*Math.exp(-span*4);
    row.push(body.vertex(point(u),color(col).multiplyScalar(light)));
   }
   if(previous)body.strip(previous,row);previous=row;
  }
 }
 let last;
 for(const [z,r,y] of [[-2.42,.012,.11],[-1.6,.15,.25],[-.83,.21,.27],[.53,.17,.17],[1.4,.104,.12],[2.16,.005,.07]]){
  const row=[];
  for(let i=0;i<10;i++){
   const a=i*tau/10;
   const c=mix(shade,paper,.38+.47*Math.cos(a+.67));
   if(i===1||i===2)c.multiplyScalar(.39);
   row.push(body.vertex(new V(r*Math.sin(a),y+1.54*r*Math.cos(a),z),c));
  }
  if(last)body.strip(last,row,true);last=row;
 }
 body.bake(group);group.scale.setScalar(size);world.add(group);return group;
}
const palettes=[[0xffe9bd,0xa91930,0x715848],[0x2d76ca,0xfaffff,0x203a6b],[0xffb32a,0x8c2631,0x9c4422],[0xfce7ce,0x047a80,0x135472]];
const gliders=palettes.map((p,i)=>glider(p,i?.78:1));
function pose(mesh,d,x,alt,bank,yaw){
 const {p,dir,right}=frame(d);
 mesh.position.copy(p.addScaledVector(right,x));mesh.position.y+=alt;
 mesh.rotation.order='YXZ';
 mesh.rotation.set(Math.asin(dir.y),yaw??Math.atan2(-dir.x,-dir.z),bank);
}
function resize(){
 const a=innerWidth/innerHeight;
 camera.aspect=a;camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.max(.42,.57/a)));camera.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(1.7,devicePixelRatio,1600/innerWidth));
 renderer.setSize(innerWidth,innerHeight);
}
addEventListener('resize',resize);resize();
function positionCamera(){
 const d=game.dist, f=frame(d), x=game.lateral;
 const startup=clamp(1-d/65,0,1);
 const forward=at(d+24).sub(f.p).normalize().lerp(new V(0,0,-1),startup);
 const yaw=Math.atan2(-forward.x,-forward.z);
 const bank=clamp(-game.slide*.041-bend(d)*9,-.57,.57)*(1-startup)-.084*startup;
 pose(gliders[0],d,x,0,bank,yaw-.014*game.slide-.066*startup);
 gliders[0].rotation.x+=.09+.084*startup;
 camera.position.copy(f.p).addScaledVector(f.right,x*.91).addScaledVector(forward,-9.35);
 camera.position.x+=.33*startup;
 camera.position.y+=2.03;
 camera.rotation.order='YXZ';
 camera.rotation.set(Math.asin(forward.y)-.089,yaw,.14*bank*(1-startup));
 sky.position.copy(camera.position);
 for(let i=0;i<3;i++){
  const a=game.ai[i];const lane=rivalLane(i,a)+startup*[10,15,13][i];
  pose(gliders[i+1],a,lane,.65+.55*Math.sin(a*.07+i),-bend(a)*12+.16*Math.sin(a*.058+i));
 }
 arches.forEach((arch,i)=>{arch.visible=wrap(gates[i]-d)<360&&wrap(gates[i]-d)>.01});
}
const map=$('map').getContext('2d');
const xy=p=>[170+p.x*.73,210+p.z*.73];
function minimap(){
 map.clearRect(0,0,420,420);map.beginPath();
 pathSamples.forEach(p=>map.lineTo(...xy(p)));map.closePath();
 map.strokeStyle='#fff8dcca';map.lineWidth=8;map.stroke();
 const dot=(d,c,r)=>{
  map.beginPath();map.arc(...xy(at(d)),r,0,tau);map.fillStyle=c;map.fill();map.strokeStyle='#fff7de';map.lineWidth=3;map.stroke()
 };
 gates.forEach((d,i)=>dot(d,i===game.gate?'#8cffff':'#fff7de',i===game.gate?11:7));
 game.ai.forEach((d,i)=>dot(d,'#'+color(palettes[i+1][0]).getHexString(),9));
 const f=frame(game.dist);
 map.save();map.translate(...xy(f.p));map.rotate(Math.atan2(f.dir.x,-f.dir.z));
 map.beginPath();map.moveTo(0,-21);map.lineTo(14,14);map.lineTo(0,8);map.lineTo(-14,14);map.closePath();
 map.fillStyle='#b0223a';map.fill();map.lineWidth=5;map.stroke();map.restore();
}
function clock(t){
 return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+String(Math.floor(t*100)%100).padStart(2,'0');
}
function hud(){
 const g=game;
 $('lap').textContent=g.lap+'/3';$('place').textContent=g.place+'/4';$('time').textContent=clock(g.time);
 $('help').hidden=g.started;
 $('event').textContent=g.shortcut?'SLIPSTREAM  +':Math.abs(g.lateral)>6.2?'RETURN TO THE RIBBON':g.time<g.expires?g.notice:'';
 $('overlay').hidden=!g.paused&&!g.finished;
 if(g.paused||g.finished){
  $('title').textContent=g.finished?['Victory','Second place','Third place','Fourth place'][g.place-1]:'Paused';
  $('details').innerHTML=g.finished?'3 laps &nbsp; / &nbsp; '+clock(g.time):'↑ Accelerate &nbsp; ↓ Brake &nbsp; ← → Steer<br>Follow the gold arrows between the spires.<br>P Resume &nbsp; R Restart';
  $('action').textContent=g.finished?'Race again':'Resume';$('again').hidden=g.finished;
 }
 minimap();
}
function drawRace(){positionCamera();hud();renderer.render(world,camera)}
window.drawRace=drawRace;
const codes={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'};
function press(key){if(!game.paused&&!game.finished){autoFly=false;keys.add(key);game.started=true}}
function release(key){keys.delete(key);$(key).classList.remove('held')}
addEventListener('keydown',e=>{
 const key=codes[e.code];
 if(key||e.code==='KeyP'||e.code==='KeyR')e.preventDefault();
 if(e.repeat)return;
 if(key)press(key);
 if(e.code==='KeyP')pauseGame();
 if(e.code==='KeyR')resetGame();
});
addEventListener('keyup',e=>{if(codes[e.code])release(codes[e.code])});
addEventListener('blur',()=>{keys.clear();if(game.started&&!autoFly&&!game.finished)game.paused=true});
for(const key of Object.values(codes).slice(0,4)){
 const b=$(key);
 const begin=e=>{
  e.preventDefault();
  press(key);b.classList.add('held');
  if(e.type==='pointerdown'&&b.hasPointerCapture?.(e.pointerId)===false){
   try{b.setPointerCapture(e.pointerId)}catch{} 
  }
 };
 b.addEventListener('touchstart',begin,{passive:false});
 b.addEventListener('touchend',()=>release(key));
 b.addEventListener('touchcancel',()=>release(key));
 b.onpointerdown=begin;
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>release(key);
}
$('reset').onclick=$('again').onclick=resetGame;
$('pause').onclick=pauseGame;
$('action').onclick=()=>game.finished?resetGame():pauseGame();
let prev=performance.now(),lastState;
function animate(now){
 const elapsed=clamp((now-prev)*.001,0,.15);prev=now;
 advance(elapsed);
 const key=[game.time,game.paused,game.finished,game.started,innerWidth,innerHeight].join('/');
 if(key!==lastState){drawRace();lastState=key}
 requestAnimationFrame(animate);
}
animate(prev);
