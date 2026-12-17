'use strict';
const held=new Set(), tick=1/120;
let S,autoMode=false,accumulator=0;
function reset(){
 S={d:0,x:0,vx:0,v:0,t:0,ai:[13,22,33,43],laps:0,gate:0,paused:false,finished:false,
    running:false,shortcut:false,boost:0,status:'',until:0};
 autoMode=false;held.clear();accumulator=0;
 $('panel').hidden=true;
 draw();
}
function aiLane(d,i){
 const q=wrap(d);
 const base=[-6.8,5,-3.5,3.7][i]+2.35*Math.sin(q*.052+i);
 const mix=clamp((42-Math.abs(q-86))/23,0,1);
 return base*(1-mix)+mix*(i%2?9:-6.8);
}
function place(){return 1+S.ai.filter(d=>d>S.d).length}
function state(){
 return {lap:Math.min(3,S.laps+1),gate:S.gate,place:place(),time:S.t,speed:S.v*3.6,
 lateral:S.x,finished:S.finished,paused:S.paused,ai:S.ai.slice(),shortcut:S.shortcut,
 progress:S.d,courseLength:lengthM};
}
function notice(str,duration=1.1){S.status=str;S.until=S.t+duration}
function physics(){
 if(S.finished||S.paused||!S.running)return;
 const q=S.d-lengthM*S.laps;
 S.t+=tick;
 const target=q<134?-6.5:.6*Math.sin(q*.03);
 const steer=autoMode?clamp((target-S.x)*.45-S.vx*.045,-1,1):Number(held.has('right'))-Number(held.has('left'));
 const off=Math.abs(S.x)>12;
 const desired=held.has('brake')?11:autoMode||held.has('gas')?42:29;
 S.v+=((off?14:desired+S.boost*9)-S.v)*tick*(off?3:1.3);
 S.vx+=(steer*17-S.vx)*tick*6;
 S.x=clamp(S.x+tick*S.vx,-19,19);
 if(off&&!steer)S.x-=Math.sign(S.x)*tick*9;
 S.shortcut=q>48&&q<112&&S.x<-3&&S.x>-10.6;
 S.boost=S.shortcut?1:Math.max(0,S.boost-tick*.38);
 if(q>76&&q<96&&S.x>-2.6&&S.x<7.4){
  S.x=S.x<2?-2.65:7.45; S.vx=0; S.v*=.65; notice('ROCK  ·  SLOW DOWN',.8);
 }
 S.d+=tick*S.v;
 const gateAt=lengthM*S.laps+gates[S.gate];
 if(S.d>=gateAt){
  if(Math.abs(S.x)>12){
   S.d=gateAt-14; S.x=Math.sign(S.x)*9;S.vx=0;S.v=16;
   notice('MISSED GATE  ·  RETRY');
  }else{
   S.gate++;
   if(S.gate===gates.length){
    S.laps++;
    if(S.laps===3)S.finished=true;
    else{S.gate=0;notice(S.laps===2?'FINAL LAP':'LAP  2 / 3',1.7)}
   }
  }
 }
 for(let i=0;i<4;i++) S.ai[i]+=tick*(34.5+i*1.47+1.6*Math.sin(S.t*.54+i));
 if(S.finished)panel();
}
function advance(dt){
 if(!Number.isFinite(dt)||dt<0||!S.running||S.paused||S.finished)return;
 accumulator+=dt;
 while(accumulator>=tick-1e-10&&!S.finished){physics();accumulator-=tick}
}
function format(t){
 const c=Math.floor(t*100),pad=v=>String(v).padStart(2,'0');
 return Math.floor(c/6000)+':'+pad(Math.floor(c/100)%60)+'.'+pad(c%100);
}
function panel(){
 $('panel').hidden=!(S.paused||S.finished);
 $('heading').textContent=S.finished?['','1st place','2nd place','3rd place','4th place','5th place'][place()]:'Paused';
 $('detail').textContent=S.finished?'3 laps  ·  '+format(S.t):'Lap '+(S.laps+1)+' of 3  ·  '+format(S.t);
 $('resume').textContent=S.finished?'Race again':'Resume';
}
function pause(){
 if(S.finished)return;
 S.paused=!S.paused;held.clear();panel();draw();
}
const map=$('map').getContext('2d');
const xy=p=>[104+p.x*.84,232+p.z*.84];
const path=new Path2D();
samples.forEach(p=>path.lineTo(...xy(p)));path.closePath();
function paintMap(){
 map.clearRect(0,0,440,440);
 for(const [w,c] of [[19,'#18404caa'],[8,'#fffce4']]){
  map.lineWidth=w;map.strokeStyle=c;map.stroke(path);
 }
 function dot(d,r,col){
  map.beginPath();map.arc(...xy(frame(d).p),r,0,TAU);
  map.lineWidth=4;map.strokeStyle='#163644';map.fillStyle=col;map.fill();map.stroke();
 }
 dot(gates[S.gate%gates.length],11,'#ffcd42');
 S.ai.forEach(d=>dot(d,9,'white'));
 const f=frame(S.d);
 map.save();map.translate(...xy(f.p));map.rotate(-f.yaw);
 map.beginPath();map.moveTo(0,-26);map.lineTo(18,19);map.lineTo(0,12);map.lineTo(-18,19);map.closePath();
 map.lineJoin='round';map.strokeStyle='white';map.lineWidth=7;map.stroke();map.fillStyle='#ff4425';map.fill();map.restore();
}
function draw(){
 $('clock').textContent=format(S.t);
 $('place').textContent=place();
 $('lap').textContent=Math.min(3,S.laps+1);
 $('gate').textContent='GATES  '+String(S.gate).padStart(2,0)+' / '+gates.length;
 $('speed').textContent=Math.round(S.v*3.6);
 $('power').firstElementChild.style.width=(S.v/51*100)+'%';
 $('prompt').hidden=S.running||S.paused;
 $('message').textContent=S.finished||S.paused?'':Math.abs(S.x)>12?'OFF COURSE':S.shortcut?'TAILWIND  +':S.t<S.until?S.status:'';
 paintMap();renderRace(S);
}
function hold(key,down){
 if(down&&!S.paused&&!S.finished){
  held.add(key);S.running=true;
 }else held.delete(key);
 $(key).classList.toggle('held',held.has(key));
}
const keys={ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right',KeyW:'gas',KeyS:'brake',KeyA:'left',KeyD:'right'};
for(const type of ['keydown','keyup']) addEventListener(type,e=>{
 const key=keys[e.code];
 if(key){e.preventDefault();hold(key,type==='keydown')}
 else if(type==='keydown'&&!e.repeat){
  if(e.code==='KeyP'||e.code==='Escape')pause();
  if(e.code==='KeyR')reset();
 }
});
for(const id of ['gas','brake','left','right']){
 const b=$(id);
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);hold(id,true)};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>hold(id,false);
}
$('pause').onclick=pause;$('reset').onclick=reset;$('resume').onclick=()=>S.finished?reset():pause();
addEventListener('blur',()=>{for(const id of held)hold(id,false)});
window.race={state,auto(value){autoMode=!!value;if(value)S.running=true},step(seconds){advance(seconds);draw();return state()},reset};
reset();
let last=performance.now();
function loop(now){
 const delta=clamp((now-last)/1000,0,.1);last=now;
 if(S.running&&!S.paused&&!S.finished){advance(delta);draw()}
 requestAnimationFrame(loop);
}
addEventListener('resize',draw);requestAnimationFrame(loop);
