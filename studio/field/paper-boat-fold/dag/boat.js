'use strict'
const $=s=>document.querySelector(s),canvas=$('canvas'),W=1280,H=720
if(new URLSearchParams(location.search).has('render')) document.body.className='render'
function buffer(w=W,h=H){
 const b=document.createElement('canvas'); b.width=w;b.height=h;return b.getContext('2d')
}
let c=canvas.getContext('2d'),bg=buffer(),shadow=buffer(),noise=buffer()
const {sin,cos,sqrt,PI,abs,max,min}=Math, tau=2*PI, mix=(a,b,p)=>a+(b-a)*p
function smooth(t,a,b){let x=max(0,min(1,(t-a)/(b-a)));return x*x*(3-2*x)}
function grad(g,cols){cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g}
const linear=(x,y,u,v,...cols)=>grad(c.createLinearGradient(x,y,u,v),cols)
const glow=(x,y,r,...cols)=>grad(c.createRadialGradient(x,y,0,x,y,r),cols)
function fill(color){c.fillStyle=color;c.fill()}
function stroke(color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function box(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function wash(color){c.fillStyle=color;c.fillRect(0,0,W,H)}
let seed=17
function random(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
function grain(ctx,w,h){
 const im=ctx.createImageData(w,h)
 for(let i=0;i<im.data.length;i+=4){
  let n=255*(random()+random())/2
  im.data.set([n,n,n,255],i)
 }
 ctx.putImageData(im,0,0)
}
grain(noise,W,H)
const fiber=buffer(440,240); grain(fiber,440,240)
function texture(alpha){
 c.save();c.globalCompositeOperation='overlay';c.globalAlpha=alpha;c.drawImage(noise.canvas,0,0)
 c.globalAlpha=alpha*.6;c.drawImage(fiber.canvas,0,0,W,H);c.restore()
}
// Brushed rim and rounded basin. The lighting is baked once at startup.
const bx=943,by=355
function tray(inset){box(658+inset,115+inset,570-2*inset,480-2*inset,65-inset*.7)}
function backdrop(){
 const main=c;c=bg
 wash(linear(0,0,460,720,'#596476','#304459','#182c40'))
 wash(glow(397,-68,838,'#ffe0b0','#daa77463','#b9896000'))
 texture(.145)
 for(let i=0;i<1900;i++){
  const x=random()*W,y=random()*H
  c.beginPath();c.moveTo(x,y);c.lineTo(x+random()**6*24,y+(random()-.5)*12);stroke(i%2?'#fffde723':'#1113261c',.55)
 }
 for(let r of [36,10]){
  c.save();c.shadowColor='#061120ca';c.shadowBlur=r;c.shadowOffsetX=r*.48;c.shadowOffsetY=r*.84
  tray(-1);fill('#151f25');c.restore()
 }
 tray(0);fill(linear(652,0,1238,40,'#a1917b','#384044','#6d716b','#414546','#161e24','#756f62','#182630'))
 tray(2);fill(linear(0,115,0,595,'#fff8d7','#787369','#eee2bc','#a3a197','#f8f2db'))
 stroke('#fffce699',1)
 tray(7);fill(linear(0,120,0,590,'#071625','#425c67','#658689','#e5d7b0'))
 tray(10);fill(linear(0,122,0,591,'#071728','#0d2a3b','#43606a','#777e79','#d8c7a1'))
 c.save();tray(11);c.clip()
 wash(glow(1075,492,445,'#fff0bc70','#ffdaa020','#ffffff00'))
 for(let i=40;i>=0;i--){tray(16+i*.86);stroke(linear(0,134,0,580,'#010d1f33','#16202f06','#fff8e614'),1.25)}
 wash(linear(670,0,1217,0,'#121b2c66','#aeeaf208','#ffffee08','#a2d2e606','#10202a75'))
 for(let i=0;i<46;i++){
  const x=699+random()*480,y=153+random()*408
  c.beginPath();c.ellipse(x,y,10+random()*80,random()*7,random()*.4,0,tau);fill('#ffeab005')
 }
 texture(.068)
 for(const [x,y,r] of [[1172,542,63],[746,152,63],[1190,492,20]]){
  wash(glow(x,y,r,'#fff3c56e','#ffee9700'))
 }
 for(const [x,y,rx,ry,a,b] of [[751,154,52,11,3.9,5.1],[1141,516,47,39,.25,1.26],[1141,513,51,38,.36,.7],[737,183,45,35,3.2,3.72]]){
  c.beginPath();c.ellipse(x,y,rx,ry,0,a,b);stroke('#fffce7dd',2.1)
 }
 c.restore();c=main
}
backdrop()
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),sub=(a,b)=>add(a,mul(b,-1)),lerp=(a,b,s)=>add(a,mul(sub(b,a),s))
const cross=([x,y,z],[a,b,d])=>[y*d-z*b,z*a-x*d,x*b-y*a]
const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0)
const Y=.79,Z=sqrt(1-Y*Y),R=229,D=R/Math.SQRT2
let faces=[],cx,cy,alt,turn,roll
function panel(points,tone=0,edge=1){faces.push({points,tone,edge})}
function crease(a,b,p,angle){
 const u=sub(b,a),n=mul(u,1/Math.hypot(...u)),v=sub(p,a)
 return add(a,add(mul(n,dot(n,v)*(1-cos(angle))),add(mul(v,cos(angle)),mul(cross(n,v),sin(angle)))))
}
function square(t){
 let p=smooth(t,.26,.86),m=R*.5*p
 const a=[-R,-m,0],b=[R,-m,0],l=add(a,[0,R,0]),r=add(b,[0,R,0])
 if(p===0){panel([[-R,-R,0],[R,-R,0],r,l]);return}
 if(p<1){
  const v=[0,-R*cos(p*PI),R*sin(p*PI)]
  panel([a,b,r,l]);panel([a,b,add(b,v),add(a,v)],-p*5)
 }else{
  const top=[0,-m,0],mid=[0,R-m,0]
  panel([top,l,r])
  for(const s of [-1,1]){
   let h=s<0?l:r,f=smooth(t,s<0?.88:1.02,s<0?1.36:1.49)
   panel([top,h,crease(top,h,s<0?a:b,-s*PI*f)],s*4*f)
  }
 }
}
// Four rigid triangular faces around a common tip. Their outer corners
// approach each other as the two middle points spread apart.
function pocket(p){
 const spin=PI*.5*p,d=sin(spin),u=[cos(spin),0,sin(spin)],w=[sin(spin),0,-cos(spin)]
 const q=sqrt(1+d*d),z=R*cos(spin)*sin(spin)
 const a=[0,-R*q/2,z],base=add(a,[0,R*q,0]),mid=add(a,[0,R/q,0])
 for(const i of [-1,1])for(const j of [-1,1]){
  const b=add(base,mul(u,i*R*cos(spin))),m=add(mid,mul(w,j*R*d/q))
  const n=mul(cross(sub(b,a),sub(m,a)),-i*j)
  panel([a,b,m],i*5+j*7)
  faces.at(-1).order=dot(n,[0,Z,Y])
 }
 faces.sort((a,b)=>a.order-b.order)
}
function tuck(t){
 const p=smooth(t,2.65,3.03),y=p*D/2
 const a=[0,-D+y,0],l=[-D,y,0],r=[D,y,0],m=[0,y,0]
 const b=crease(l,r,[0,D+y,0],p*PI)
 panel([l,a,m],-2);panel([m,a,r],12);panel([l,b,m],4);panel([m,b,r],-4)
}
// Open the two lapels and draw out the ends. Shared vertices keep
// the gunwales, inner floor and keel attached as the hull takes shape.
function hull(t){
 const p=smooth(t,3.05,3.65),h=sin(PI*p)
 let L=[-D-48*p,D*.5*(1-p),84*p],B=[-L[0],L[1],L[2]]
 let A=[0,-D*.5*(1-p),141*p],O=[0,D*.5*(1-p),0]
 let back=[0,A[1]-97*p,65*p+50*h],front=[0,A[1]+90*p,79*p+109*h]
 let k=[-96*p,O[1]+39*p,0],j=[96*p,k[1],0],M=[0,k[1],0]
 let s=[-87*p,O[1]-36*p,0],v=[87*p,s[1],0]
 panel([L,back,s],-37);panel([back,v,s],-24);panel([back,B,v],-46)
 panel([L,s,k],-57);panel([s,v,j,k],-60);panel([v,B,j],-56)
 panel([s,A,k],-13);panel([A,v,j],-45)
 panel([k,A,M],8);panel([M,A,j],-13)
 panel([L,front,k],6);panel([k,front,M],-3)
 panel([M,front,j],-9);panel([front,B,j],-15)
}
function transform([x,y,z]){
 return [cx+x*cos(turn)-y*sin(turn),cy+x*sin(turn)+y*cos(turn),alt+z+roll*y]
}
function project([x,y,z]){return [x,y*Y-Z*z]}
function path(pts){
 c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath()
}
function paper(){
 const main=c;c=shadow;c.clearRect(0,0,W,H)
 for(let f of faces){
  f.xyz=f.points.map(transform)
  path(f.xyz.map(([x,y,z])=>[x+z*.34+2,y*Y+z*.27+3]))
  fill('#021126')
 }
 c=main;c.save();c.globalAlpha=.51;c.filter='blur('+Math.round(4+alt*.2)+'px)';c.drawImage(shadow.canvas,0,0);c.restore()
 for(let {xyz,tone,edge} of faces){
  let n=cross(sub(xyz[1],xyz[0]),sub(xyz[2],xyz[0]))
  if(Math.hypot(...n)<.01)continue
  n=mul(n,(dot(n,[0,Z,Y])<0?-1:1)/Math.hypot(...n))
  const intensity=dot(n,[-.42,-.48,.77])
  let light=tone+(intensity-.77)*39
  let pts=xyz.map(project)
  const tint=l=>'rgb('+(71+l)+' '+(152+l)+' '+(236+l*.74)+')'
  const g=linear(cx-157,cy*Y-145,cx+158,cy*Y+166,tint(light+15),tint(light-13))
  path(pts);fill(g);stroke(g,1)
  c.save();c.clip();texture(.115);c.restore()
  stroke('rgba(4,39,92,'+(.25*edge)+')',1.2)
  c.save();c.translate(-.35,-.65);path(pts);stroke('rgba(221,247,255,'+(.66*edge)+')',.95);c.restore()
 }
}
function water(t){
 if(t<4.24)return
 c.save();tray(14);c.clip()
 for(let i=0;i<5;i++){
  let p=t-4.24-i*.129
  if(p<0)continue
  let x=min(937,730+i*120),y=i%2?365:354
  c.globalAlpha=min(1,p*9)*(1-p)*.52
  for(let a of [.11,1.52,3.25,4.67]){
   for(let b of [0,4]){
    c.beginPath();c.ellipse(x,y,62+p*272+b,22+158*p+b,0,a,a+1.28);stroke(b?'#112e3f':'#ffefc3',b?3:1.8)
   }
  }
 }
 c.restore()
}
let time=0,playing=false,slow=false,phase,foldProgress
function draw(t){
 time=t;faces=[]
 c.drawImage(bg.canvas,0,0)
 water(t)
 const move=smooth(t,3.82,4.54),float=smooth(t,4.18,4.6),osc=(t-4.32)*11
 cx=mix(333,937,move)+float*(t-4.54)*15;cy=(362+float*3*sin(osc))/Y
 alt=1+30*smooth(t,3.83,4.11)-19*smooth(t,4.11,4.35)+float*3*cos(osc)
 turn=-.095*move+.025*float*sin(osc*.63);roll=.073*float*sin(osc)
 foldProgress=smooth(t,1.60,slow?2.50:2.05)
 if(t<1.6){phase=t<.26?'sheet':t<.86?'half':t<1.49?'corners':'triangle';square(t)}
 else if(t<2.65){phase=foldProgress<1?'opening':'diamond';pocket(foldProgress)}
 else if(t<3.05){phase='tuck';tuck(t)}
 else{phase=t<3.65?'hull':t<3.82?'boat':t<4.54?'entry':'afloat';hull(t)}
 paper()
 $('#time').value=t;$('output').textContent=t.toFixed(2)+' / 5.00 s'
}
let raf,epoch
function stop(){cancelAnimationFrame(raf);playing=false;$('#play').textContent='Play'}
function setTime(t,s=slow){
 stop();slow=!!s;$('#slow').checked=slow;draw(max(0,min(5,+t)))
}
function loop(now){
 draw(min(5,max(0,(now-epoch)/1000)))
 if(time>=5)stop();else raf=requestAnimationFrame(loop)
}
$('#play').onclick=()=>{
 if(playing)return stop()
 playing=true;$('#play').textContent='Pause';epoch=performance.now()-(time>=5?0:time*1000)
 raf=requestAnimationFrame(loop)
}
$('#reset').onclick=()=>setTime(0)
$('#time').oninput=e=>setTime(+e.target.value)
$('#slow').onchange=e=>{slow=e.target.checked;draw(time)}
window.lab={setTime,inspect:()=>({time,playing,phase,foldProgress,slow})}
setTime(0)
