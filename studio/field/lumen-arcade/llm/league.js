const query=new URLSearchParams(location.search),manual=query.get('manual')==='1',auto=query.get('auto')==='1'
const ctx=hud.getContext('2d'),teams=[blue,orange],colors=['#59ffff','#ff9345'],zones=['KOI COURT','NORTH GATE','SOUTH GATE'],centers=[0,-10,10]
const avatars=[null,...Array.from({length:5},(_,i)=>skater(i>=2?1:0))]
const clamp=(x,a,b)=>max(a,min(b,x)),wrap=a=>Math.atan2(sin(a),cos(a))
let players,tick,score,zone,counts,yaw,pitch,paused,win,fx,notice,until,keys={},stick=[0,0],muted=false,audioCtx,acc=0
function sound(f){
 if(!audioCtx||muted||manual)return
 let a=audioCtx,o=a.createOscillator(),g=a.createGain()
 o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*1.55,a.currentTime+.13)
 g.gain.value=.055;g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.25)
 o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.26)
}
function announce(s,f){notice=s;until=tick+77;sound(f)}
function reset(){
 tick=acc=zone=yaw=0;pitch=.095;score=[0,0];counts=[0,0];paused=false;win=-1;until=0;keys={};stick=[0,0];fx=[]
 players=[[0,10],[-2.9,6.8],[3.6,5.7],[-2.3,-3.3],[1.8,-4],[.4,-6]].map(([x,z],i)=>({x,z,i,team:+(i>=3),out:0,immune:0,cd:i?98+i*11:0,dash:0,boost:0,dir:i>=3?0:pi,phase:i,tags:0}))
 render()
}
function move(p,x,z){
 for(let k of ['x','z']){
 let a=clamp(p[k]+(k==='x'?x:z),k==='x'?-8.45:-21,k==='x'?8.45:21)
 let X=k==='x'?a:p.x,Z=k==='z'?a:p.z
 if(!blocks.some(([u,v,w,h])=>abs(u-X)<w+.31&&abs(v-Z)<h+.31))p[k]=a
 }
}
function blocked(p,x,z){
 return blocks.some(([u,v,w,h])=>{
 let lo=0,hi=1
 for(let [a,b,r] of [[p.x-u,x-p.x,w],[p.z-v,z-p.z,h]]){
 if(abs(b)<1e-8){if(abs(a)>r)return false;continue}
 let l=(-r-a)/b,h1=(r-a)/b
 lo=max(lo,min(l,h1));hi=min(hi,max(l,h1))
 }
 return lo<=hi
 })
}
function target(p,heading){
 let pick,best=Infinity
 for(let q of players){
 if(p.team===q.team||q.out||q.immune)continue
 let x=q.x-p.x,z=q.z-p.z,d=hypot(x,z),a=abs(wrap(Math.atan2(x,-z)-heading))
 if(d>13||a>.115+Math.atan2(.46,d)||(!p.i&&abs(pitch-Math.atan2(-.35,d))>.15+Math.atan2(.91,d))||blocked(p,q.x,q.z))continue
 if(a*d+d*.04<best){pick=q;best=a*d+d*.04}
 }
 return pick
}
function pulse(p,heading){
 if(p.out||p.cd||paused||win>=0)return
 let q=target(p,heading)
 p.cd=119
 let x=p.x+13*sin(heading),z=p.z-13*cos(heading)
 if(q){
 x=q.x;z=q.z;q.out=172;q.boost=0;p.tags++
 if(!q.i)announce('MARKED  /  RECOVERING',154)
 if(!p.i)announce('LIGHT TAG   +1',970)
 }else while(blocked(p,x,z)){x+=(p.x-x)*.06;z+=(p.z-z)*.06}
 fx.push({x,z,a:p.x,b:p.z,i:p.i,c:p.team,t:tick})
 if(!p.i&&!q)sound(458)
}
function dash(p){if(!p.dash&&!p.out&&!paused&&win<0){p.dash=225;p.boost=15;if(!p.i)sound(260)}}
function update(){
 if(paused||win>=0)return
 tick++
 let z0=centers[zone]
 for(let p of players){
 if(p.cd)p.cd--;if(p.dash)p.dash--;if(p.immune)p.immune--
 if(p.out){if(!--p.out)p.immune=85;else continue}
 let x,z,bot=p.i||auto
 if(bot){
 let a=tick*.011+p.i*2.094+(p.team?pi/3:0),r=1.82+.57*sin(tick*.04+p.i)
 x=r*cos(a)-p.x;z=z0+r*sin(a)-p.z
 let dist=hypot(x,z),closest=Infinity,dir=Math.atan2(x,-z)
 for(let q of players){
 let d=hypot(q.x-p.x,q.z-p.z)
 if(q.team!==p.team&&!q.out&&!q.immune&&d<closest&&!blocked(p,q.x,q.z)){closest=d;dir=Math.atan2(q.x-p.x,p.z-q.z)}
 }
 if(!p.i){
 yaw+=clamp(wrap(dir-yaw),-.044,.044);pitch+=.055*((tick<88?.11:-.055)-pitch);dir=yaw
 }
 if(dist>8&&tick>180)dash(p)
 if(closest<8&&(!p.i?tick>95:true)&&target(p,dir))pulse(p,dir)
 }else{
 let f=(+!!keys.KeyW)-(+!!keys.KeyS)-stick[1],s=(+!!keys.KeyD)-(+!!keys.KeyA)+stick[0]
 if(p.boost&&!f&&!s)f=1
 x=f*sin(yaw)+s*cos(yaw);z=-f*cos(yaw)+s*sin(yaw)
 if(keys.KeyF)pulse(p,yaw)
 }
 let d=hypot(x,z),speed=(p.boost?13:bot?4.05:5.65)/60
 if(p.boost)p.boost--
 if(d>.01){move(p,x*speed/max(1,d),z*speed/max(1,d));p.dir+=wrap(Math.atan2(x,z)-p.dir)*.18;p.phase+=speed*1.85}
 }
 counts=[0,0]
 for(let p of players)if(!p.out&&hypot(p.x,p.z-z0)<=3.25)counts[p.team]++
 if(!counts[0]!==!counts[1])score[+!!counts[1]]++
 if(tick===1200||tick===2400){zone++;counts=[0,0];announce('ZONE MOVED',635)}
 if(tick>=3600&&score[0]!==score[1]){win=+(score[1]>score[0]);sound(win?180:880)}
 else if(tick===3600)announce('SUDDEN DEATH',450)
 fx=fx.filter(f=>tick-f.t<14)
}
// Articulated gauntlet in a separate camera pass
const front=new T.Scene,eye=new T.PerspectiveCamera(59,1,.01,5),hand=group(front),fingers=[]
const shell=0x566782,light=0xc8e9ec
barLocal(hand,steel,[.04,-.13,.06],[.12,-.46,.35],.163)
orb(hand,ink,0,0,0,.109,.062,.148)
orb(hand,shell,0,.024,-.005,.098,.047,.103)
for(let s of [-1,1])barLocal(hand,light,[s*.074,.052,-.061],[s*.047,.068,.055],.014)
for(let j=0;j<5;j++){
 let p=group(hand,j===4?-.086:(j-1.5)*.05,.009,j===4?.01:-.097+abs(j-1)*.008)
 fingers.push(p);p.rotation.y=j===4?1.11:(1.7-j)*.165
 for(let i=0;i<3;i++){
 let l=(j===3?.052:.064)*(1-i*.15),w=j===4?.03:.023
 orb(p,ink,0,0,0,w,w,w)
 box(p,i===2?light:shell,0,0,-l*.5,w*1.79,w*1.74,l*.79)
 box(p,i===1?blue:steel,0,w*.87,-l*.5,w*1.28,.006,l*.35)
 p=group(p,0,0,-l);p.rotation.x=-.24
 }}
let cuff=group(hand,.024,-.084,.104);cuff.rotation.x=-.7
for(let i=-2;i<=2;i++)orb(cuff,i%2?blue:ink,0,i*.024,0,.133,.025,.113)
let dial=group(cuff,0,0,-.105);dial.rotation.y=.42
for(let [r,c] of [[.083,light],[.073,ink],[.061,blue],[.051,steel],[.031,ink],[.022,blue]])orb(dial,c,0,0,-.12+r,r,r,.012)
glow(hand,blue,-.04,.069,.07,.33,.46)
function render(){
 let t=tick/60,p=players[0]
 C.position.set(p.x,1.61+.018*sin(p.phase),p.z);C.rotation.set(pitch,-yaw,0,'YXZ')
 ring.position.z=centers[zone];rim.color.set(counts[0]===counts[1]||counts[0]*counts[1]?gold:teams[+!!counts[1]])
 avatars.forEach((fn,i)=>fn?.(players[i],players[i].phase))
 paint(t)
 hand.position.set(min(.36,.21*C.aspect),-.32+.014*sin(p.phase)+.043*max(0,(p.cd-104)/15),-.77)
 hand.rotation.set(.46+.09*cos(p.phase),.43,-.35)
 fingers.forEach((o,j)=>o.rotation.x=.23+.14*sin(t*2+j)+.43*(p.cd>105))
 R.autoClear=false;R.clearDepth();R.render(front,eye);R.autoClear=true
 draw(p)
}
let W,H,scale,touch=navigator.maxTouchPoints>0
const white='#f3ffff',dark='#071025db',yellow='#ffdb81'
function label(s,x,y,size=15,c=white){
 ctx.fillStyle=c;ctx.font='bold '+size+'px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,y)
}
function rect(x,y,w,h,c=dark){ctx.fillStyle=c;ctx.fillRect(x-w/2,y-h/2,w,h)}
function circle(x,y,r,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.stroke()}
function draw(p){
 ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,W,H)
 let m=W/2,n=H/2,project=(x,z,y)=>new V(x,y,z).project(C)
 for(let f of fx){
 let b=project(f.x,f.z,1.28),a=project(f.a,f.b,1.25)
 if(b.z>1)continue
 ctx.globalAlpha=1-(tick-f.t)/14;ctx.strokeStyle=colors[f.c];ctx.lineWidth=5
 ctx.beginPath();ctx.moveTo(f.i?(1+a.x)*m:m+152,f.i?(1-a.y)*n:H-191);ctx.lineTo((1+b.x)*m,(1-b.y)*n);ctx.stroke()
 circle((1+b.x)*m,(1-b.y)*n,8+(tick-f.t)*4,colors[f.c],4);ctx.globalAlpha=1
 }
 for(let q of players.slice(1)){
 if(q.out||blocked(p,q.x,q.z))continue
 let v=project(q.x,q.z,2.29)
 if(v.z<1&&v.z>0){let x=m*(1+v.x),y=n*(1-v.y);label(q.immune?'◇':'▼',x,y,17,colors[q.team])}
 }
 if(p.out)rect(m,n,W,H,'#30133299')
 const sec=Math.ceil(60-tick/60),status=counts[0]&&counts[1]?'CONTESTED':counts[0]?'CYAN HOLD':counts[1]?'AMBER HOLD':'OPEN'
 rect(m,43,370,53);label(sec>0?(sec===60?'1:00':'0:'+String(sec).padStart(2,'0')):'OT',m,43,29)
 for(let j=0;j<2;j++){
 let x=m+(j?1:-1)*119
 rect(x,18,132,4,colors[j]);label((score[j]/60).toFixed(1),x,42,28,colors[j])
 for(let k=0;k<3;k++)rect(x+25*(k-1),61,20,4,players[j*3+k].out?'#434653':colors[j])
 }
 rect(m,87,350,31);label(counts[0],m-154,87,17,colors[0]);label(counts[1],m+154,87,17,colors[1])
 label(zones[zone]+'   /   '+status+'   '+(tick<3600?20-Math.floor(tick/60)%20+'s':'OT'),m,87,14,yellow)
 let dx=-p.x,dz=centers[zone]-p.z,a=wrap(Math.atan2(dx,-dz)-yaw)
 if(hypot(dx,dz)>3.25){
 let x=m+clamp(a*290,-m+70,m-70)
 rect(x,134,90,26);label((a<-.2?'◀  ':'')+Math.ceil(hypot(dx,dz))+' m'+(a>.2?'  ▶':''),x,134,15,yellow)}
 let c=target(p,yaw)?colors[1]:white
 circle(m,n,10,'#080d2299',4);circle(m,n,10,c);rect(m,n,4,4,c)
 if(tick<until||p.out){rect(m,n+64,246,34);label(p.out?'MARKED    '+(p.out/60).toFixed(1)+'s':notice,m,n+64,17,yellow)}
 rect(m,H-52,314,66)
 ;[p.cd/119,p.dash/225].forEach((v,i)=>{
 let x=m+(i?75:-75);label((i?'DASH':'PULSE')+'    '+(v?((i?p.dash:p.cd)/60).toFixed(1)+'s':'READY'),x,H-61,14,colors[0]);rect(x,H-39,131,6,'#384860');rect(x-v*65.5,H-39,131*(1-v),6,colors[0])
 })
 if(W>830){rect(123,44,200,46);label('鯉    KOI  CIRCUIT',123,44,20,white)}
 rect(W-85,41,154,44);label(muted?'UNMUTE':'MUTE',W-119,41,14);label(paused?'PLAY':'PAUSE',W-45,41,14)
 if(touch){
 circle(104,H-114,65,white);circle(104+stick[0]*44,H-114+stick[1]*44,22,colors[0],6)
 for(let j=0;j<2;j++){let x=W-90-109*j,y=H-129+55*j;circle(x,y,47,colors[0]);label(j?'DASH':'PULSE',x,y)}
 }else if(W>1010){rect(188,H-45,336,47);label('WASD   /   Drag to look   /   F pulse   /   Shift dash',188,H-45,14)}
 if(paused||win>=0){
 rect(m,n,W,H,'#050b1dc9');label(paused?'TIME OUT':win?'AMBER WINS':'CYAN WINS',m,n-72,49,win<0?white:colors[win])
 label('CYAN   '+(score[0]/60).toFixed(2)+'      /      '+(score[1]/60).toFixed(2)+'   AMBER     •     '+p.tags+' TAGS',m,n-15,19)
 rect(m,n+53,256,50,colors[0]);label(paused?'RESUME   [P]':'PLAY AGAIN   [R]',m,n+53,18,dark)
 }
}
function resize(){
 scale=min(innerWidth/800,innerHeight/720);W=innerWidth/scale;H=innerHeight/scale
 hud.width=innerWidth;hud.height=innerHeight;R.setSize(innerWidth,innerHeight,false)
 for(let cam of [C,eye]){cam.aspect=W/H;cam.updateProjectionMatrix()}
}
function enable(){if(!manual&&window.AudioContext){audioCtx??=new AudioContext;audioCtx.resume()}}
function pause(){if(win<0)paused=!paused;keys={};stick=[0,0];render()}
addEventListener('keydown',e=>{
 enable();keys[e.code]=true;if(e.repeat)return
 if(e.code==='KeyR')reset()
 if(['KeyP','Escape'].includes(e.code))pause()
 if(e.code==='KeyM')muted=!muted
 if(e.code.startsWith('Shift'))dash(players[0])
 if(e.code==='KeyF')pulse(players[0],yaw)
})
addEventListener('keyup',e=>delete keys[e.code])
let pointers={}
hud.onpointerdown=e=>{
 enable();hud.setPointerCapture(e.pointerId)
 let x=e.clientX/scale,y=e.clientY/scale
 if(e.pointerType==='touch')touch=true
 if(y<74&&x>W-163){if(x>W-83)pause();else muted=!muted;return}
 if(paused||win>=0){if(abs(y-H/2-53)<35&&abs(x-W/2)<131)paused?pause():reset();return}
 if(touch&&hypot(x-W+90,y-H+129)<60)return pulse(players[0],yaw)
 if(touch&&hypot(x-W+199,y-H+74)<60)return dash(players[0])
 pointers[e.pointerId]={x,y,joy:touch&&x<210&&y>H-225,drag:false}
}
hud.onpointermove=e=>{
 let o=pointers[e.pointerId];if(!o||paused)return
 let x=e.clientX/scale,y=e.clientY/scale
 if(o.joy){stick=[clamp((x-104)/55,-1,1),clamp((y-H+114)/55,-1,1)];return}
 yaw+=(x-o.x)*.005;pitch=clamp(pitch-(y-o.y)*.004,-1,1)
 if(hypot(x-o.x,y-o.y)>1)o.drag=true
 o.x=x;o.y=y
}
hud.onpointercancel=hud.onpointerup=e=>{
 let o=pointers[e.pointerId];delete pointers[e.pointerId]
 if(o?.joy)stick=[0,0]
 else if(o&&!o.drag&&e.type==='pointerup')pulse(players[0],yaw)
}
addEventListener('blur',()=>{if(!manual&&!paused&&win<0)pause()})
addEventListener('resize',()=>{resize();render()})
function inspect(){return {tick,time:tick/60,score:score.map(v=>v/60),zone,zoneZ:centers[zone],counts:[...counts],paused,muted,auto,manual,winner:win,over:win>=0,yaw,pitch,players:players.map(p=>({...p}))}}
function step(ms){
 acc+=ms*.06
 while(acc>=.99999999){update();acc--}
 render();return inspect()
}
window.lab={inspect,step,reset}
resize();reset()
let last=performance.now()
function frame(t){step(min(100,t-last));last=t;requestAnimationFrame(frame)}
if(!manual)requestAnimationFrame(frame)
