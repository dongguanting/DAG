'use strict';
const $=id=>document.getElementById(id), params=new URLSearchParams(location.search);
if(params.has('render'))document.body.className='clean';
const T=THREE, V=T.Vector3, world=new T.Scene(), eye=new T.PerspectiveCamera(72,1,.04,180);
const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
$('scene').append(gl.domElement);
function resize(){gl.setSize(innerWidth,innerHeight);eye.aspect=innerWidth/innerHeight;eye.updateProjectionMatrix()}
resize();addEventListener('resize',resize);
world.add(eye);
world.background=new T.Color(0x93b4c6);world.fog=new T.FogExp2(0x86aabd,.023);
world.add(new T.HemisphereLight(0xd9edff,0x788099,1.78));
const sun=new T.DirectionalLight(0xffeace,2.1);sun.position.set(-22,34,-18);world.add(sun);
const steel=0x263c50, black=0x102031, silver=0x708ca0, amber=0xffae44, ice=0x75ffff, teams=[0x19ffff,0xff503c];
const cube=new T.BoxGeometry(),mats={};
function mesh(g,m,x,y,z,parent=world){
 const o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);return o;
}
function material(color,lit){
 const key=color+'-'+lit;
 return mats[key]??=lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.63,metalness:.14});
}
function box(x,y,z,w,h,d,c,l=false,p=world){
 const o=mesh(cube,material(c,l),x,y,z,p);o.scale.set(w,h,d);return o;
}
function hoop(x,y,z,r,c,parent=world,thick=.04){
 const o=mesh(new T.TorusGeometry(r,thick,6,48),material(c,true),x,y,z,parent);o.rotation.x=Math.PI/2;return o;
}
function sign(txt,x,y,z,w,h,c='#fff',rot=0,parent=world){
 const el=document.createElement('canvas');el.width=512;el.height=192;
 const ctx=el.getContext('2d');ctx.font='900 156px Arial';ctx.fillStyle=c;ctx.textAlign='center';ctx.fillText(txt,256,150,490);
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;
 const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z,parent);o.rotation.y=rot;return o;
}
const blocks=[],pads=[{x:-12,z:-4,name:'A',color:ice},{x:12,z:-4,name:'B',color:amber}];
function solid(x,z,w,h,d,c,y=0){blocks.push({x,z,w,d,h:h+y,y});return box(x,y+h/2,z,w,h,d,c)}
function floor(x,z){
 const a=Math.abs(x),b=Math.abs(z);
 return Math.max(a<=3.05?Math.min(4,Math.max(0,(18-b)/2)):0,b<=2.05?Math.max(0,Math.min(4,(10-a)*4/7)):0);
}
// Quay, expansion joints, guide paint and waterfront skyline.
box(0,-.16,0,48,.3,50,0x40586c);
for(let i=-24;i<=24;i+=4){
 box(i,0,0,.035,.01,48,steel);box(0,0,i,48,.01,.035,steel);
 for(let s of [-1,1])box(s*10,.01,i,.12,.012,2.6,amber);
}
let seed=463;
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
for(let s of [-1,1]){
 box(0,1,s*24,48,2,.4,steel);box(s*23,1,0,.4,2,48,steel);
 for(let i=-55;i<56;i+=5){
  const h=4+rnd()*17;
  box(i,h/2,s*(39+rnd()*12),5,h,6,steel);
  box(s*42,h/2,i,6,h,5,steel);
  for(let j=0;j<4;j++)box(i,j*.8+h-3,s*35,3,.14,.1,j%2?amber:silver,true);
 }
 for(let k of [-1,1]){
  const x=k*17,z=s*29;
  for(let dx of [-3,3])box(x+dx,8,z,.8,17,.9,0xb25532).rotation.z=dx*.045;
  box(x,16,z,9,1,2,0xa84d29);box(x-4,18,z,26,.55,.75,0xda693e);
  box(x,20,z,.7,8,.7,steel);box(x,24,z,.3,.3,.3,0xff5632,true);
  box(x-5,21,z,13,.17,.18,steel).rotation.z=.46;
  for(let a of [-15,-13])box(x+a,14,z,.065,8,.08,black);
  box(x-14,10,z,3,.45,.7,amber);
 }
}
function cargo(x,z,w,d,h,c){
 solid(x,z,w,h,d,c);
 for(let s of [-1,1]){
  for(let j=-w/2+.25;j<w/2;j+=.5)box(x+j,h/2,z+s*d/2,.115,h-.2,.115,c);
  for(let j=-d/2+.25;j<d/2;j+=.5)box(x+s*w/2,h/2,z+j,.115,h-.2,.115,c);
  for(let a of [.12,h-.12]){
   box(x,a,z+s*d/2,w+.2,.18,.18,steel);box(x+s*w/2,a,z,.18,.18,d,steel);
  }
  sign('GH  /  '+Math.abs(x*10),x,h*.67,z+s*(d/2+.09),w*.7,.68,'#c4e5ef',s<0?Math.PI:0);
  for(let k of [-1,1])box(x+s*w/2,h/2,z+k*d/2,.21,h,.21,silver);
 }
 box(x,.02,z,w+.55,.03,d+.55,steel);
}
for(const [x,z,w,d,h,c] of [
 [-18,9,6,9,5,0x175f98],[-8,7,5,3,2.8,0x247db3],[-19,-8,5,8,6,0x144776],[-7,-11,4,6,3,0x1566ac],[-13,-18,8,3,3,0x267eb1],[-19,19,6,4,3,0x295a7e],[15,8,4,4,2,0x9d532b],[8,-10,4,3,2.5,0xb3652e],[18,-6,4,6,3.5,steel],[14,-17,7,3,2,steel]
])cargo(x,z,w,d,h,c);
// Maintenance shed with open bays, illuminated roof trusses and inset wall panels.
box(15,8,0,17,.5,36,steel);box(22.9,4,0,.4,8,36,0x9e5629);
box(15,.005,0,16,.015,36,0x765441);
for(let z=-18;z<=18;z+=6){
 box(15,7.6,z,17,.7,.45,0xb46430);box(15,7.19,z,12,.09,.22,0xffde99,true);
 box(22.6,4,z,.5,8,.6,steel);
 if(z!==0){solid(7,z,.64,8,.64,steel);box(6.65,4,z,.1,6,.24,amber,true)}
 const light=new T.PointLight(0xff872c,72,14);light.position.set(13,5,z);world.add(light);
}
sign('02   MAINTENANCE',6.4,7.8,-5,9,1.1,'#ffca74',-Math.PI/2);
// Deck with slatted ramps. Floor height and mesh endpoints share the same slope.
box(0,3.74,0,6,.51,20,steel);
for(let z=-10;z<=10;z+=.45)box(0,4,z,5.98,.025,.065,black);
for(let s of [-1,1]){
 box(0,1.92,14*s,6,.16,Math.hypot(8,4),steel).rotation.x=s*Math.atan(.5);
 box(6.5*s,1.92,0,Math.hypot(7,4),.16,4,steel).rotation.z=-s*Math.atan(4/7);
 for(let i=0;i<16;i++){
  box(0,i*.25+.015,s*(18-i*.5),5.95,.035,.065,silver);
  box(s*(10-i*7/16),i*.25+.015,0,.065,.035,3.96,silver);
 }
 for(let k of [-1,1]){
  box(2.85*s,4.03,6*k,.16,.025,8,amber);
  for(let z=3;z<=10;z+=2)box(2.96*s,4.5,z*k,.09,1,.09,black);
  box(2.96*s,5,6.5*k,.1,.1,7,amber);
  box(2.96*s,4.47,6.5*k,.06,.06,7,steel);
  box(2.7*s,2,8*k,.5,4,.6,black);
 }
}
for(let s of [-1,1]){solid(1.9*s,-4*s,1.8,1.15,1.6,black,4);box(1.9*s,5.1,-4*s,1.86,.08,1.65,amber)}
for(let p of pads){
 const {x,z,color:c}=p;
 for(const r of [2.56,2.36,.96])hoop(x,.08,z,r,c);
 mesh(new T.CylinderGeometry(.95,1.15,.26,32),material(black),x,.15,z);
 hoop(x,.31,z,.85,c);
 p.beam=mesh(new T.CylinderGeometry(.66,.82,4,32),new T.MeshBasicMaterial({color:c,opacity:.19,transparent:true,depthWrite:false}),x,2,z);
 p.marker=new T.Group();world.add(p.marker);p.marker.position.set(x,4,z);
 box(0,0,0,1.95,1.95,.05,c,true,p.marker).rotation.z=Math.PI/4;
 sign(p.name,0,0,.04,3.8,1.8,'#0a2333',0,p.marker);
 const l=new T.PointLight(c,24,7);l.position.set(x,1,z);world.add(l);
}
// Navigation grid. Steep changes at exposed edges are impassable.
function free(x,z){
 return Math.abs(x)<22.4&&Math.abs(z)<23.4&&!blocks.some(b=>Math.abs(x-b.x)<b.w/2+.35&&Math.abs(z-b.z)<b.d/2+.35);
}
const grid=new Map(),key=(x,z)=>x+64*z;
for(let x=-22;x<=22;x++)for(let z=-23;z<=23;z++)if(free(x,z))grid.set(key(x,z),{x,z,y:floor(x,z),links:[]});
for(const cell of grid.values())for(const d of [-1,1,64,-64]){
 const n=grid.get(key(cell.x,cell.z)+d);
 if(n&&Math.abs(n.y-cell.y)<.65)cell.links.push(n);
}
function near(p){
 let best=grid.get(key(Math.round(p.x),Math.round(p.z)));
 if(!best){for(let c of grid.values())if(!best||dist(c,p)<dist(best,p))best=c}
 return best;
}
function path(a,b){
 const start=near(a),end=near(b),queue=[end],next=new Map([[end,null]]);
 for(let cell of queue){
  if(cell===start)break;
  for(let n of cell.links)if(!next.has(n)){next.set(n,cell);queue.push(n)}
 }
 const route=[start];
 for(let n=next.get(start);n;n=next.get(n))route.push(n);
 return route;
}
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function move(p,x,z){
 for(let [a,d] of [['x',x],['z',z]]){
  p[a]+=d;
  if(!free(p.x,p.z)||Math.abs(floor(p.x,p.z)-p.y)>.19)p[a]-=d;
  p.y=floor(p.x,p.z);
 }
}
function visible(a,b){
 const n=Math.ceil(a.distanceTo(b)*4);
 for(let i=1;i<n;i++){
  const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
  if(y<floor(x,z)||blocks.some(o=>y<o.h&&y>o.y&&Math.abs(x-o.x)<o.w/2&&Math.abs(z-o.z)<o.d/2))return false;
 }
 return true;
}
function avatar(team){
 const g=new T.Group(),c=teams[team];world.add(g);
 box(0,1.12,0,.62,.61,.38,black,false,g);
 box(0,1.29,0,.65,.29,.43,c,true,g);
 box(0,1.62,0,.48,.44,.46,steel,false,g);
 box(0,1.65,.19,.51,.19,.14,c,true,g);
 const legs=[];
 for(let s of [-1,1]){
  box(s*.4,1.18,0,.21,.35,.38,c,true,g);
  box(s*.39,1.15,.27,.2,.23,.48,black,false,g);
  box(s*.39,1.15,.53,.17,.18,.08,c,true,g);
  legs.push(box(s*.18,.45,0,.25,.85,.28,black,false,g));
 }
 g.legs=legs;return g;
}
const pilots=Array.from({length:8},(_,id)=>({id,team:id>>2,model:avatar(id>>2)})),me=pilots[0];
// Wrist-mounted prism and concentric field loops.
const wrist=new T.Group();eye.add(wrist);wrist.position.set(.32,-.265,-.49);wrist.rotation.y=.19;
box(.02,-.09,.2,.23,.21,.45,steel,false,wrist);
for(let i=0;i<3;i++)box(.02,-.01,.065+i*.054,.24,.06,.025,i?black:ice,true,wrist);
for(let i=0;i<3;i++)hoop(0,.03,-i*.043,.11-i*.012,i===1?ice:black,wrist,.012).rotation.x=0;
const gem=mesh(new T.OctahedronGeometry(.047),material(ice,true),0,.03,-.06,wrist);
const streaks=[],buttons=new Set(),manual=params.has('manual'),auto=params.has('auto');
let round,score,attack,timer,active,phase,winner,last,delay,yaw,pitch,clock,flash,hit,held,started,track;
function spawn(){
 attack=(round-1)%2;phase='live';active=null;timer=65;flash=hit=0;delay=0;
 pilots.forEach((p,i)=>{
  const s=p.team===attack?1:-1;
  const [x,z]=[[-.7,9],[-11,13],[1,6],[12,13],[0,7],[-12,8],[13,11],[-10,2]][i];
  Object.assign(p,{x,y:floor(x,z*s),z:z*s,hp:3,cool:1+(i%4)*.22,progress:0,route:[],goal:null,face:s>0?Math.PI:0,think:0,enemy:null});
 });
 yaw=attack?Math.PI-.32:.42;pitch=-.185;track=me;
}
function reset(){
 round=1;score=[0,0];seed=312;clock=0;started=manual||auto;held=false;buttons.clear();winner=null;last=null;
 for(let t of streaks)world.remove(t.o);streaks.length=0;spawn();draw();
}
function win(team,reason){
 score[team]++;last={team,reason,round};phase='interval';delay=3;
 if(score[team]>=5){winner=team;phase='finished'}
}
const point=(p,h=1.3)=>new V(p.x,p.y+h,p.z);
function fire(p,target){
 const a=point(p,1.53),human=p===me&&!auto;
 let b;
 if(human){
  const dir=new V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  b=a.clone().addScaledVector(dir,48);
  let min=48;
  for(let q of pilots)if(q.team!==p.team&&q.hp){
   for(let h of [.48,1,1.5]){
    const center=point(q,h),t=center.clone().sub(a).dot(dir),v=a.clone().addScaledVector(dir,t);
    if(t>0&&t<min&&center.distanceTo(v)<.48&&visible(a,v)){min=t;target=q;b=v}
   }
  }
  a.y-=.19;a.x+=.24*Math.cos(yaw);a.z-=.24*Math.sin(yaw);
 }else{
  b=point(target);
  if(rnd()>.39){b.x+=1;target=null}
 }
 const o=box(0,0,0,.035,.035,a.distanceTo(b),teams[p.team],true);o.position.lerpVectors(a,b,.5);o.lookAt(b);
 streaks.push({o,end:clock+.115});p.cool=human ? .25 : .85+rnd()*.72;
 if(target){target.hp--;if(target===me)flash=.3;if(human)hit=.2}
}
function action(p,engage,dt){
 const pad=active||pads.find(q=>dist(p,q)<2.6);
 if(!engage||!pad||dist(p,pad)>2.6||(p.team===attack)===!!active){p.progress=0;return}
 p.progress+=dt;
 if(p.progress>=2){
  if(active)win(1-attack,'BEACON DISABLED');
  else {active=pad;timer=24}
  p.progress=0;
 }
}
function ai(p,dt){
 const attacking=p.team===attack;
 const site=active||pads[(p.id%4===2||p.id%4===3)?1:0];
 const goal=active||attacking?site:{x:site.x+(p.id%2?0:3),z:site.z+(attack?4:-4)};
 if(!p.goal||dist(p.goal,goal)>.1){
  p.goal=goal;p.route=path(p,goal);
 }
 let n=p.route[0];
 if(n&&dist(p,n)<.06){p.x=n.x;p.z=n.z;p.y=n.y;p.route.shift();n=p.route[0]}
 if(n&&dist(p,goal)>(active&&attacking?2:1)){
  const d=Math.min(1,dt*3.55/dist(p,n));
  move(p,(n.x-p.x)*d,(n.z-p.z)*d);
 }
 p.think-=dt;
 if(p.think<=0){
  p.enemy=pilots.filter(q=>q.hp&&q.team!==p.team&&dist(q,p)<25&&visible(point(p,1.53),point(q))).sort((a,b)=>dist(a,p)-dist(b,p))[0];
  p.think=.18;
 }
 let q=p.enemy?.hp?p.enemy:null;
 if(q||n)p.face=Math.atan2((q||n).x-p.x,(q||n).z-p.z);
 action(p,true,dt);
 if(!p.progress&&q&&p.cool<=0&&visible(point(p,1.53),point(q)))fire(p,q);
}
function tick(dt){
 if(!started||phase==='finished')return;
 clock+=dt;
 for(let i=streaks.length-1;i>=0;i--)if(streaks[i].end<=clock)world.remove(streaks.splice(i,1)[0].o);
 if(phase==='interval'){if((delay-=dt)<=0){round++;spawn()}return}
 flash=Math.max(0,flash-dt);hit=Math.max(0,hit-dt);timer-=dt;
 for(let p of pilots)if(p.hp){
  p.cool-=dt;
  if(p!==me||auto)ai(p,dt);
  else{
   const x=buttons.has('KeyD')-buttons.has('KeyA'),z=buttons.has('KeyS')-buttons.has('KeyW'),v=dt*5/Math.max(1,Math.hypot(x,z));
   move(p,(x*Math.cos(yaw)+z*Math.sin(yaw))*v,(z*Math.cos(yaw)-x*Math.sin(yaw))*v);
   action(p,buttons.has('KeyE'),dt);
   if(!p.progress&&(held||buttons.has('Space'))&&p.cool<=0)fire(p);
  }
  if(phase!=='live')return;
 }
 if(timer<=0)win(active?attack:1-attack,active?'SIGNAL SENT':'TIME EXPIRED');
 else if(!pilots.some(p=>p.hp&&p.team!==attack))win(attack,'DEFENDERS TAGGED');
 else if(!active&&!pilots.some(p=>p.hp&&p.team===attack))win(1-attack,'ATTACKERS TAGGED');
}
// Rain is visual only. Its phase follows the simulation clock.
const drops=[];
for(let i=0;i<1350;i++){
 const x=rnd()*47-24,y=rnd()*20,z=rnd()*48-24;
 if(x<6)drops.push(x,y,z,x+.055,y+.38,z);
}
const rain=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(drops,3)),new T.LineBasicMaterial({color:0xcdeaff,opacity:.29,transparent:true}));world.add(rain);
function draw(){
 track=me.hp?me:pilots.find(p=>p.team===0&&p.hp)||me;
 for(let p of pilots){
  const g=p.model;g.visible=p!==track&&p.hp>0;g.position.set(p.x,p.y,p.z);g.rotation.y=p.face;
  g.legs.forEach((o,i)=>o.rotation.x=p.route.length?Math.sin(clock*11+i*Math.PI)*.54:0);
 }
 eye.position.copy(point(track,1.53));eye.rotation.set(track!==me||auto?-.13:pitch,track!==me||auto?track.face+Math.PI:yaw,0,'YXZ');
 rain.position.y=-(clock*12%9);gem.rotation.y=clock*3;wrist.visible=!!me.hp;wrist.position.z=-.49+Math.max(0,me.cool-.14)*.16;
 for(let p of pads){
  p.marker.quaternion.copy(eye.quaternion);p.beam.material.opacity=active===p ? .5+.25*Math.sin(clock*8):.16;
 }
 gl.render(world,eye);
 const count=t=>pilots.filter(p=>p.hp&&p.team===t).length;
 $('cyan').innerHTML='CYAN '+count(0)+'　<b>'+score[0]+'</b>';
 $('red').innerHTML='<b>'+score[1]+'</b>　'+count(1)+' CORAL';
 const t=Math.max(0,Math.ceil(timer));
 $('clock').textContent='0'+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
 $('status').textContent='ROUND '+round+'　 /　 '+(active?(attack?'DISABLE ':'PROTECT ')+active.name:(attack?'DEFEND':'ACTIVATE')+'   A  ・  B');
 $('zone').textContent=(track.y>1?'STEEL WALK':track.x>6?'MAINTENANCE':'WEST YARD')+'　 /　 FIRST TO 5';
 $('ret').style.transform='translate(-50%,-50%) '+(hit?'rotate(45deg) scale(1.5)':'');
 $('hud').style.boxShadow=flash?'inset 0 0 90px #ff4b35':'';
 $('hp').textContent=me.hp?'◆ '.repeat(me.hp)+'　'+(attack?'DEF':'ATK'):'TAGGED　 /　 WATCH';
 const nearPad=pads.find(p=>dist(p,me)<=2.6);
 $('prompt').textContent=phase==='live'&&me.hp&&nearPad&&((!attack&&!active)||(attack&&active===nearPad))?'HOLD E　'+(active?'DISABLE ':'ACTIVATE ')+nearPad.name+'　'+Math.floor(me.progress*50)+'%':'';
 $('result').innerHTML=phase==='live'?'':(last.team?'CORAL':'CYAN')+(phase==='finished'?' WINS MATCH':'  /  '+last.reason)+'<small>'+(phase==='finished'?'PRESS R TO PLAY AGAIN':'SWAPPING SIDES　'+Math.ceil(delay))+'</small>';
}
let pending=0;
function advance(ms){
 pending+=ms*60;
 while(pending>=1000){tick(1/60);pending-=1000}
 draw();
}
function inspect(){
 const units=pilots.map(({id,x,y,z,hp,team,progress})=>({id,x,y,z,hp,team,progress}));
 return {player:units[0],pilots:units,bots:units.slice(auto?0:1),teams:[4,4],round,score:[...score],roles:{attack,defend:1-attack},timer,objective:active?.name||'idle',phase,winner,last,clock,started};
}
window.lab={inspect,reset(){pending=0;reset()},step(ms){if(manual&&Number.isFinite(ms)&&ms>=0)advance(ms);return inspect()}};
addEventListener('keydown',e=>{
 if(e.code==='KeyR'){lab.reset();return}
 if(e.code==='Space'&&e.target.tagName==='BUTTON')return;
 buttons.add(e.code);started=true;
});
addEventListener('keyup',e=>buttons.delete(e.code));
addEventListener('blur',()=>{buttons.clear();held=false});
gl.domElement.onmousedown=e=>{
 started=true;if(e.button===0){held=true;if(me.hp&&!auto&&phase==='live'&&me.cool<=0)fire(me)}
 gl.domElement.requestPointerLock?.()?.catch(()=>{});
};
addEventListener('mouseup',()=>held=false);
addEventListener('mousemove',e=>{
 if(document.pointerLockElement||held){
  yaw-=e.movementX*.0025;pitch=Math.max(-1.35,Math.min(1.35,pitch-e.movementY*.0025));
 }
});
reset();
let prev=performance.now();
function frame(now){if(started)advance(Math.min(100,now-prev));prev=now;requestAnimationFrame(frame)}
if(!manual)requestAnimationFrame(frame);
