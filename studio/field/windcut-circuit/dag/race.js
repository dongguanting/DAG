'use strict';
const V = THREE.Vector3;
const track = new THREE.CatmullRomCurve3([
 [0,0,0],[-8,.7,-42],[1.4,1,-96],[23,-1,-157],[68,-10,-213],[157,-18,-244],
 [230,-12,-201],[241,0,-119],[195,14,-28],[236,21,52],[286,15,133],
 [251,4,204],[167,-6,225],[80,-14,185],[-10,-18,234],[-107,-9,224],
 [-161,5,155],[-138,16,96],[-53,10,91],[10,3,52]
].map(p=>new V(...p)), true);
track.arcLengthDivisions=4000;
const lengthM=track.getLength(), end=3*lengthM, wrap=x=>(x%lengthM+lengthM)%lengthM;
const at=d=>track.getPointAt(wrap(d)/lengthM);
function frame(d){
 const p=at(d),dir=at(d+1).sub(at(d-1)).normalize(),right=new V(-dir.z,0,dir.x).normalize();
 return {p,dir,right};
}
function bend(d){
 return frame(d+12).dir.dot(frame(d-12).right)/24;
}
const gates=[96,270,448,625,800,975,1150,1310].filter(d=>d<lengthM-90).concat(lengthM);
const keys=new Set();
let game,autoFly=false,acc=0;
function resetGame(){
 keys.clear();autoFly=false;acc=0;
 game={lap:1,gate:0,place:4,time:0,speed:0,lateral:0,finished:false,paused:false,
 ai:[32,44,54],shortcut:false,dist:0,slide:0,started:false,notice:'',expires:0,recovery:0};
}
resetGame();
function message(txt,len=1){game.notice=txt; game.expires=game.time+len}
function pauseGame(){if(!game.finished){game.paused=!game.paused; keys.clear()}}
const rivalLane=(i,d)=>[2.3,4.1,.55][i]+.95*Math.sin(i*2+d*.032);
function tick(dt){
 const g=game;
 if(g.paused||g.finished||!g.started)return;
 g.time+=dt;
 const d=wrap(g.dist), curve=bend(d), fastLine=d>92&&d<209, lost=Math.abs(g.lateral)>6.2;
 const target=autoFly&&d>32&&d<200?3:0;
 const steering=autoFly?THREE.MathUtils.clamp((target-g.lateral)*.66- .082*g.slide +curve*11,-1,1):
   +keys.has('right')-keys.has('left');
 g.shortcut=fastLine&&g.lateral>1&&g.lateral<5.6;
 const max=g.recovery>0?0:lost?16:keys.has('down')?21:(keys.has('up')||autoFly?57:42)+(g.shortcut?24:0);
 g.speed+=(max-g.speed)*(1-Math.exp(-dt*(g.speed<max?1.95:3.3)));
 let drift=-curve*g.speed*1.6;
 const goal=g.recovery>0?-g.lateral*4:steering*11+drift-(lost?Math.sign(g.lateral)*4:0);
 g.slide+=(goal-g.slide)*(1-Math.exp(-dt*7.5));
 g.lateral=THREE.MathUtils.clamp(g.lateral+g.slide*dt,-11,11);
 if(g.recovery>0)g.recovery-=dt;
 else g.dist+=dt*g.speed*(1+curve*g.lateral*.85);
 g.ai=g.ai.map((pos,i)=>Math.min(end,pos+dt*([46,49,53][i]+Math.sin(pos*.026+i)*2)));
 g.place=1+g.ai.filter(pos=>pos>g.dist||pos===end).length;
 const next=(g.lap-1)*lengthM+gates[g.gate];
 if(g.dist>=next){
   if(Math.abs(g.lateral)>5.9){
     g.dist=next-2;g.recovery=1.1;g.speed=0;message('MISSED GATE  ·  RECOVERING',1.1);
   }else if(++g.gate===gates.length){
     if(g.lap===3){g.finished=true;g.dist=end;g.speed=0}
     else {g.lap++;g.gate=0;message('LAP  '+g.lap+' / 3',1.8)}
   }else if(!g.shortcut)message('GATE  '+g.gate+' / '+gates.length,.8);
 }
}
function advance(seconds){
 if(!Number.isFinite(seconds)||seconds<=0)return;
 acc+=seconds;
 const n=Math.floor(acc*120+1e-8);acc-=n/120;
 for(let i=0;i<n&&!game.finished;i++)tick(1/120);
}
window.race={
 state(){const {lap,gate,place,time,speed,lateral,finished,paused,ai,shortcut}=game;
 return {lap,gate,place,time,speed,lateral,finished,paused,ai:ai.slice(),shortcut}},
 auto(enabled){autoFly=!!enabled;if(autoFly)game.started=true},
 step(t){advance(t);if(window.drawRace)window.drawRace();return this.state()}
};
