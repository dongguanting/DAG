const steel=mat(0xe4e8ea,1,.15),satin=mat(0xbfc3c7,.85,.38),dark=mat(0x393536,.8,.32)
const gold=mat(0xf1b557,.86,.26),bright=mat(0xffdc8c,.95,.21),copper=mat(0xb47741,.84,.34)
const blue=mat(0x124179,.82,.2),ink=mat(0x152028,.3,.42),ruby=mat(0xb0053b,.45,.16)
const red=mat(0xd21a0a,.34,.26),ivory=mat(0xf3e5ca,.14,.42),lume=mat(0xffefd0,.12,.36)
const parts={}
for(const o of by('isolate').options)if(o.value)parts[o.value]=group(model)
const [housing,plates,train,balance,dial,hands,glass]=Object.values(parts)
function lathe(p,m,x,y,z,profile,n=120){
 const points=profile.map(([r,h])=>new T.Vector2(r,h))
 const a=mesh(p,new T.LatheGeometry(points,n),m,x,y,z)
 a.rotation.x=PI/2;return a
}
function ring(p,m,x,y,z,ri,r,h=.08,b=.014,n=96){
 b=Math.min(b,(r-ri)/3,h*.4)
 return lathe(p,m,x,y,z,[[ri,0],[r-b,0],[r,b],[r,h-b],[r-b,h],[ri+b,h],[ri,h-b],[ri,0]],n)
}
const disk=(p,m,x,y,z,r,h=.08)=>ring(p,m,x,y,z,0,r,h,.016,r<.2?24:64)
function around(p,count,r,z,fn,start=0){
 for(let i=0;i<count;i++){
  const a=i*TAU/count+start,block=group(p,Math.sin(a)*r,Math.cos(a)*r,z)
  block.rotation.z=-a;fn(block,i)
 }
}
function screw(p,x,y,z,s=1){
 const base=group(p,x,y,z);base.scale.setScalar(s)
 disk(base,dark,0,0,0,.154,.025);disk(base,steel,0,0,.025,.123,.042)
 box(base,ink,0,0,.067,.21,.026,.009).rotation.z=x*3+y
}
function jewel(p,x,y,z,s=1){
 const base=group(p,x,y,z);base.scale.setScalar(s)
 disk(base,dark,0,0,0,.218,.027);ring(base,bright,0,0,.025,.135,.197,.06,.017,40)
 disk(base,ruby,0,0,.042,.134,.072);disk(base,steel,0,0,.114,.041,.02)
}
function inscription(p,text,x,y,z,width,height,color='#43392d'){
 const t=map(1024,160,c=>{
  c.fillStyle=color;c.font='bold 118px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(text,512,80,990)
 })
 return mesh(p,new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),x,y,z)
}
// Turned case with undercuts at the bezel, midcase and exhibition back.
lathe(housing,steel,0,0,0,[[4.46,-.89],[4.68,-.89],[4.84,-.76],[4.84,-.65],[4.77,-.59],[4.96,-.47],[5,-.39],[5,.39],[4.97,.44],[4.86,.51],[4.86,.64],[4.99,.69],[4.99,.74],[4.88,.84],[4.62,.92],[4.5,.92],[4.46,.88],[4.46,-.89]],192)
ring(housing,satin,0,0,-.33,4.97,5.005,.62,.009,180)
ring(housing,dark,0,0,.52,4.77,4.88,.056)
ring(housing,steel,0,0,.58,4.8,4.94,.062)
ring(housing,dark,0,0,-.65,4.72,4.82,.04)
ring(housing,satin,0,0,-.96,3.59,4.64,.11,.036,160)
ring(housing,steel,0,0,-1,3.49,3.72,.15)
ring(housing,steel,0,0,-1,4.53,4.68,.12)
const rear=group(housing,0,0,-.96);rear.rotation.y=PI
around(rear,10,4.21,.002,p=>screw(p,0,0,0),.32)
inscription(rear,'V E L I N',0,4.12,.01,1.75,.28)
inscription(rear,'Nº   0 0 4',0,-4.12,.01,1.55,.25).rotation.z=PI
const crown=group(housing,4.9,0,0);crown.rotation.y=PI/2
disk(crown,dark,0,0,0,.41,.36);disk(crown,steel,0,0,.25,.61,.65)
around(crown,44,.6,.565,p=>box(p,steel,0,0,0,.047,.067,.56))
disk(crown,satin,0,0,.885,.53,.064)
inscription(crown,'V',0,0,.955,1.38,.6)
const buttons=[]
for(const sign of [1,-1]){
 const socket=group(housing,4.35,sign*2.16,0);socket.rotation.y=PI/2
 disk(socket,steel,0,0,-.3,.425,.66);disk(socket,dark,0,0,.3,.386,.14)
 disk(socket,steel,0,0,.36,.317,.48)
 const cap=group(socket,0,0,.59)
 disk(cap,steel,0,0,0,.43,.42);disk(cap,satin,0,0,.4,.364,.045)
 ring(cap,sign>0?red:blue,0,0,.071,.4,.438,.046)
 socket.userData.click=()=>sign>0?toggle():zero()
 buttons.push(cap)
}
ring(glass,steel,0,0,.84,4.43,4.6,.13,.027,160)
ring(glass,ink,0,0,.81,4.402,4.45,.1)
const crystal=mat(0xcbe3ff,1,.095,{opacity:.048,transparent:true,depthWrite:false})
disk(glass,crystal,0,0,.96,4.46,.048)
// Printed chapter scale and individually applied polished five-minute markers.
function scale(p,r,inner,z,count,labels,minor,sub=false){
 const t=map(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/r,1024/r)
  c.fillStyle='#f4e9d2';c.beginPath();c.arc(0,0,r,0,TAU)
  if(inner)c.arc(0,0,inner,0,TAU,true)
  c.fill('evenodd')
  c.strokeStyle='#b5a58c'
  for(let n=0;n<(sub?55:5);n++){
   c.lineWidth=.004;c.beginPath();c.arc(0,0,r-(sub?n*.014:.013*n),0,TAU);c.stroke()
  }
  c.fillStyle='#262426'
  for(let i=0;i<count;i++){
   const big=i%(count/labels)===0,medium=i%minor===0
   const width=big?.035:medium?.022:.011
   c.fillRect(-width/2,-r+.061,width,big?.168:medium?.108:.057)
   if(big){
    c.save();c.translate(0,-r+(sub?.342:.39))
    if(sub)c.rotate(-TAU*i/count)
    c.textAlign='center';c.textBaseline='middle'
    c.font='bold '+(sub?.195:.219)+'px Georgia'
    c.fillText(String(i?i/minor:count/minor).padStart(2,'0'),0,0)
    c.restore()
   }
   c.rotate(TAU/count)
  }
 })
 const geom=new T.RingGeometry(inner,r,192)
 mesh(p,geom,mat(0xffffff,.11,.47,{map:t}),0,0,z)
}
ring(dial,ivory,0,0,.04,3.41,4.47,.41)
scale(dial,4.46,3.416,.46,300,12,5)
ring(dial,steel,0,0,.31,3.32,3.42,.185)
ring(dial,gold,0,0,.475,3.4,3.458,.027)
around(dial,12,3.707,.49,(p,i)=>{
 for(const x of i===0?[-.102,.102]:[0]){
  extrude(p,steel,rounded(.146,.436,.025),x,0,0,.062,.018)
  box(p,blue,x,0,.08,.095,.388,.012)
 }
})
around(dial,60,3.531,.47,(p,i)=>{if(i%5)box(p,ink,0,0,0,.027,.117,.024)})
const counters=[]
for(const side of [-1,1]){
 const c=group(dial,side*2.075,-.18,.13)
 disk(c,dark,0,0,-.12,1.207,.19);disk(c,satin,0,0,.05,1.138,.115)
 ring(c,steel,0,0,.14,1.027,1.147,.141,.033)
 ring(c,bright,0,0,.18,1.007,1.044,.055)
 scale(c,1.011,0,.18,side===1?30:60,6,1,true)
 inscription(c,side===1?'MIN':'SEC',0,-.346,.19,.718,.118)
 const needle=group(c,0,0,.22);counters.push(needle)
 box(needle,blue,0,.286,0,.046,1.203,.042)
 disk(c,steel,0,0,.235,.098,.06);disk(c,blue,0,0,.295,.053,.02)
}
ring(plates,copper,0,0,-.74,3.15,4.55,.56)
ring(plates,bright,0,0,-.78,3.34,3.59,.11)
ring(plates,dark,0,0,-.25,3.07,3.42,.17)
function bridge(x,y,z,w,h,angle,reverse=false){
 const b=group(plates,x,y,z);b.rotation.z=angle;if(reverse)b.rotation.y=PI
 extrude(b,satin,rounded(w,h,h*.46),0,0,0,.093,.04)
 extrude(b,steel,rounded(w-.13,h-.13,(h-.13)*.46),0,0,.09,.018,.018)
 for(let j=-1;j<=1;j++)box(b,satin,0,j*h*.111,.129,w-h*.67,.016,.006)
 for(const side of [-1,1])screw(b,side*(w-h)*.5,0,.13,.82)
 return b
}
bridge(-2.42,1.09,-.19,2.94,.53,1.21)
bridge(2.32,1.32,-.195,2.79,.52,-1.14)
bridge(-2.03,-1.64,-.15,2.4,.48,-.76)
bridge(2.01,-1.64,-.15,2.397,.48,.76)
const badge=bridge(0,2.755,.03,2.49,.673,0)
extrude(badge,ivory,rounded(1.54,.377,.08),0,0,.13,.027,.013)
inscription(badge,'V E L I N',0,0,.176,1.44,.232)
bridge(-2.17,1.12,-.62,3.08,.84,1.19,true)
bridge(2.2,-.92,-.63,3.09,.8,1.29,true)
const rearBar=bridge(0,0,-.63,6.34,.76,.5,true)
inscription(rearBar,'C A L I B R E     V . 0 4',0,.207,.145,2.12,.174)
jewel(rearBar,0,0,.14)
around(plates,12,3.28,-.78,p=>{p.rotation.y=PI;screw(p,0,0,0,.82)})
// Each wheel is a single cut plate. The pitch radius is proportional to tooth count.
const rotors=[]
function wheel(x,y,z,n,rate,m=gold,spokes=6,module=.056){
 const g=group(train,x,y,z),r=n*module*.5,outline=new T.Shape()
 for(let i=0;i<n;i++){
  for(const [j,h] of [[0,-.85],[.18,-.85],[.39,.85],[.67,.85],[.87,-.85]]){
   const a=(i+j)*TAU/n,radius=r+module*h
   const px=Math.cos(a)*radius,py=Math.sin(a)*radius
   if(i===0&&j===0)outline.moveTo(px,py);else outline.lineTo(px,py)
  }
 }
 for(let i=0;i<spokes;i++){
  const a=i*TAU/spokes,b=a+TAU/spokes,hole=new T.Path()
  hole.absarc(0,0,r*.788,a+.07,b-.07,false)
  hole.absarc(0,0,r*.29,b-.175,a+.175,true)
  hole.closePath();outline.holes.push(hole)
 }
 extrude(g,m,outline,0,0,0,.085,.006)
 ring(g,bright,0,0,.084,.806*r,.852*r,.025,.006,64)
 disk(g,copper,0,0,-.056,.235*r,.203)
 disk(g,steel,0,0,-.11,.123*r,.304)
 jewel(train,x,y,z+.139,Math.min(.88,r*.87))
 rotors.push([g,rate])
 return g
}
wheel(-1.197,1.332,-.397,42,.37)
wheel(.759,1.207,-.397,28,-.555,bright,5)
wheel(2.08,1.023,-.397,20,.777)
wheel(0,0,-.577,50,-.31,copper)
wheel(-1.98,-.529,-.533,25,.62)
wheel(-1.59,-1.65,-.4,28,-.56)
wheel(1.716,-1.426,-.436,32,.46)
wheel(.53,-1.014,-.438,13,-1.132,bright,4)
wheel(0,0,-.198,27,.52)
const escape=wheel(-.866,-.874,-.16,17,0,bright,5)
const column=wheel(1.34,1.82,-.147,17,0,steel,5)
around(column,8,.337,.133,p=>box(p,blue,0,0,0,.14,.145,.097))
bridge(0,0,.047,2.79,.45,1.172)
jewel(plates,.467,1.108,.188,.98)
jewel(plates,-.456,-1.069,.188,.91)
const oscillator=group(balance,0,-2.144,-.21)
ring(oscillator,gold,0,0,0,.925,1.058,.157,.026)
ring(oscillator,bright,0,0,.149,.954,1.035,.04)
around(oscillator,16,.979,.191,p=>disk(p,steel,0,0,0,.054,.07))
around(oscillator,3,.5,.06,p=>box(p,gold,0,0,0,.091,.99,.093))
disk(oscillator,blue,0,0,.035,.22,.166)
const spring=new T.Curve()
spring.getPoint=(u,v=new T.Vector3())=>v.set(.83*u*Math.cos(57*u),.83*u*Math.sin(57*u),.224)
const coil=mesh(balance,new T.TubeGeometry(spring,480,.014,6,false),blue,0,-2.144,-.21)
const fork=group(balance,-.31,-1.247,.11)
box(fork,steel,0,-.165,0,.094,.46,.061);box(fork,steel,0,.059,0,.529,.078,.06)
for(const s of [-1,1])box(fork,ruby,s*.227,.12,0,.09,.134,.061)
const cock=group(balance,.72,-2.39,.16);cock.rotation.z=-.32
extrude(cock,satin,rounded(2.067,.416,.201),0,0,0,.093,.034)
screw(cock,.777,0,.13);jewel(balance,0,-2.144,.288)
function hand(len,w,z){
 const a=group(hands,0,0,z),s=new T.Shape()
 s.moveTo(-.07,-.48);s.lineTo(-w,.47);s.lineTo(0,len);s.lineTo(w,.47);s.lineTo(.07,-.48);s.closePath()
 extrude(a,blue,s,0,0,0,.048,.018)
 const stripe=new T.Shape()
 stripe.moveTo(-w*.43,.63);stripe.lineTo(0,len*.87);stripe.lineTo(w*.43,.63);stripe.closePath()
 extrude(a,lume,stripe,0,0,.069,.006,0)
 return a
}
const hours=hand(2.588,.186,.553),minutes=hand(3.694,.133,.666)
const timing=group(hands,0,0,.788)
box(timing,red,0,1.367,0,.042,5.103,.044)
box(timing,red,0,3.905,0,.082,.536,.053)
ring(timing,red,0,-1.208,-.019,.119,.184,.055)
disk(hands,steel,0,0,.811,.235,.071);disk(hands,blue,0,0,.881,.155,.056)
disk(hands,bright,0,0,.935,.062,.022)
const shade=shadow(scene,-.04,-.75,-2.55,13.6,13.1,.79)
let elapsed,running,mechanical,slow,reverse,clock,split,selected,kick=0
function update(){
 by('status').textContent=running?'● Running':elapsed?'Stopped':'Ready'
 by('toggle').textContent=running?'Pause':elapsed?'Resume':'Start'
 by('slow').setAttribute('aria-pressed',slow)
 by('face').setAttribute('aria-pressed',!reverse)
 by('back').setAttribute('aria-pressed',reverse)
 by('amount').textContent=Math.round(split*100)+'%'
 by('isolate').value=selected
 for(const [i,[k,v]] of Object.entries(parts).entries()){
  v.visible=!selected||selected===k
  v.position.z=selected?0:[-3.65,-2.05,-.85,.51,1.677,2.73,3.86][i]*split
 }
 shade.visible=!selected&&!split
}
function toggle(){running=!running;buttons[0].position.z=.437;kick+=PI/8;update()}
function zero(){running=false;elapsed=0;buttons[1].position.z=.437;kick+=PI/8;update()}
function setView(back){
 reverse=back
 Object.assign(orbit,{x:.437,y:(back?PI:0)-.357-.48*split,z:.109,base:22.92+6*split,zoom:1})
 fit();update()
}
function reset(){
 elapsed=split=mechanical=kick=0;running=slow=false;clock=10*3600+9*60+38;selected=''
 by('explode').value=0;setView(false);animateHands()
}
by('face').onclick=()=>setView(false)
by('back').onclick=()=>setView(true)
by('toggle').onclick=toggle;by('zero').onclick=zero
by('slow').onclick=()=>{slow=!slow;update()}
by('explode').oninput=e=>{
 const next=e.target.value/100
 orbit.y-=(next-split)*.48;split=next;orbit.base=22.92+split*6;selected=''
 update();fit()
}
by('isolate').onchange=e=>{
 selected=e.target.value
 if(selected){by('explode').value=split=0}
 setView(false)
 if(['Escapement','Gear train','Hands'].includes(selected))zoom(1.25)
}
by('reset').onclick=reset
function animateHands(){
 const pad=n=>String(Math.floor(n)).padStart(2,'0')
 by('time').innerHTML=pad(elapsed/60)+':'+pad(elapsed%60)+'<small>.'+pad((elapsed*100)%100)+'</small>'
 hours.rotation.z=-clock*TAU/43200;minutes.rotation.z=-clock*TAU/3600
 counters[0].rotation.z=-clock*TAU/60;counters[1].rotation.z=-elapsed*TAU/1800
 timing.rotation.z=-elapsed*TAU/60
 for(const [g,speed] of rotors)g.rotation.z=mechanical*speed
 const phase=mechanical*TAU*2.5,beat=Math.sin(phase)
 escape.rotation.z=-Math.floor(mechanical*5)*PI/17
 column.rotation.z=kick
 fork.rotation.z=.26*Math.tanh(beat*4)
 oscillator.rotation.z=beat*1.65
 coil.scale.setScalar(1+beat*.072)
}
let previous=performance.now()
function frame(){
 const now=performance.now(),dt=(now-previous)/1000;previous=now
 mechanical+=dt*(slow?.2:1);clock+=dt
 if(running)elapsed+=dt
 buttons.forEach(b=>b.position.z=Math.min(.59,b.position.z+dt*.66))
 animateHands();renderer.render(scene,camera);requestAnimationFrame(frame)
}
window.lab={inspect:()=>({elapsed,running,clock,reverse,slow,explode:split,assembly:selected||'All',orbit:{...orbit},balance:oscillator.rotation.z,gear:rotors[0][0].rotation.z}),reset}
reset();frame()
