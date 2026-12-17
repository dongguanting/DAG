'use strict'
const T=THREE, pi=Math.PI, tau=2*pi, V=(...args)=>new T.Vector3(...args)
const host=document.querySelector('#scene'), [turn,home,reset]=document.querySelectorAll('button')
const opts=new URLSearchParams(location.search), clean=opts.get('render')==='1'
if(clean) document.querySelector('nav').style.display='none'
const renderer=new T.WebGLRenderer({antialias:true, alpha:true,preserveDrawingBuffer:true})
host.append(renderer.domElement)
const world=new T.Scene(), camera=new T.PerspectiveCamera(19,1,.1,80)
function group(parent=world,x=0,y=0,z=0){
  const g=new T.Group()
  parent.add(g); g.position.set(x,y,z);return g
}
// Paint a photographic light tent into a linear HDR environment.
const pixels=new Float32Array(512*256*4)
for(let i=0;i<512*256;i++){
  const u=i%512/512,v=Math.floor(i/512)/256
  let value=v>.51?.34:.095
  if(v<.34)value=.49
  if(v>.74)value=.62
  for(const [x,y,w,h,p] of [[.58,.61,.052,.12,6],[.82,.59,.018,.18,5],[.19,.64,.055,.08,3],[.41,.68,.012,.14,4],[.71,.76,.08,.04,5]]){
    if(Math.abs(u-x)<w&&Math.abs(v-y)<h)value=p*.67
  }
  pixels.set([value,value,value,1],4*i)
}
const env=new T.DataTexture(pixels,512,256,T.RGBAFormat,T.FloatType)
env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true
world.environment=env
const sun=new T.DirectionalLight(0xfff5df,1.32)
sun.position.set(-4,9,5);world.add(sun)
const mat=(color,metalness=0,roughness=.25,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra})
const brass=mat(0xe4ab51,.91,.19),gold=mat(0xffcf7a,.88,.16),nickel=mat(0xd5e1e1,.96,.16)
const teal=mat(0x009c9e,.32,.19), dark=mat(0x064849,.55,.28),black=mat(0x10212a,.35)
const amber=mat(0xec7600,.16,.26),honey=mat(0xffa013,.36,.14)
const clear=(color,opacity)=>mat(color,.28,.1,{transparent:true,opacity,depthWrite:false})
const glass=clear(0x89abb6,.07),edge=clear(0xc4e4e6,.43)
function mesh(geo,m,x,y,z,parent=world){
  const o=new T.Mesh(geo,m); o.position.set(x,y,z);parent.add(o);return o
}
// Rounded solids with flat centers and smoothly varying edge normals.
function box(w,h,d,r,m,x,y,z,p){
  const g=new T.BoxGeometry(w,h,d,10,10,10),{position:a,normal:n}=g.attributes
  for(let i=0;i<a.count;i++){
    const q=V().fromBufferAttribute(a,i),center=V(),normal=V()
    for(const [k,l] of [['x',w],['y',h],['z',d]]){
      let s=q[k]*2/l
      center[k]=Math.sign(s)*(l/2-r)*Math.min(1,Math.abs(s)*5)
      normal[k]=Math.sign(s)*Math.max(0,Math.abs(s)-.21)
    }
    normal.normalize();center.addScaledVector(normal,r)
    a.setXYZ(i,...center.toArray());n.setXYZ(i,...normal.toArray())
  }
  return mesh(g,m,x,y,z,p)
}
function disk(r,h,m,x,y,z,p,front=false){
  const o=mesh(new T.CylinderGeometry(r,r,h,64),m,x,y,z,p)
  if(front)o.rotation.x=pi/2
  return o
}
function pipe(points,r,m,p){
  return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(14,points.length),r,10),m,0,0,0,p)
}
function shadow(w,d,x,y,z,opacity,p){
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#122421');g.addColorStop(.5,'#12242199');g.addColorStop(1,'#12242100')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  const o=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity,depthWrite:false}),x,y,z,p)
  o.rotation.x=-pi/2
}
shadow(8.6,9,.45,0,.34,.28)
shadow(6.6,7.9,0,.005,.52,.5)
for(const x of [-1.84,1.84])for(const z of [-1.84,2.99]){
  disk(.24,.18,black,x,.1,z);shadow(1.2,1.1,x,.01,z,.6)
}
box(4.45,.55,5.68,.19,teal,0,.42,.57)
box(4.25,.046,5.48,.022,brass,0,.251,.57)
box(4.13,.08,4.13,.04,dark,0,.703,0)
box(4.03,.055,4.03,.025,teal,0,.75,0)
shadow(4,4,0,.78,0,.54)
// Acrylic panels, edge strips, clamped lid.
for(const s of [-1,1]){
  box(.043,6.26,3.93,.016,glass,1.97*s,3.9,0)
  box(3.93,6.26,.043,.016,glass,0,3.9,1.97*s)
  for(const z of [-1.96,1.96]){
    box(.085,6.21,.085,.024,edge,1.96*s,3.9,z)
    for(const y of [.83,5.22,6.97]){
      disk(.074,.12,brass,1.96*s,y,z)
    }
    disk(.057,.034,nickel,1.86*s,7.164,z*.947)
  }
}
for(const y of [.82,5.18,7.08]){
  box(4.04,.12,4.04,.046,edge,0,y,0)
  for(const s of [-1,1]){
    box(.034,.032,3.99,.013,edge,s*2,y,0)
    box(3.99,.032,.034,.013,edge,0,y,s*2)
  }
}
// A descending trough swept with twin raised lips. The runout is tangent
// to the last arc and feeds the central opening.
const end=-.85,start=end-3.65*tau
function helix(t,r=1.37){
  const a=start+(end-start)*t
  return V(r*Math.sin(a),4.76-3.45*t,r*Math.cos(a))
}
const runout=new T.CubicBezierCurve3(helix(1),V(-.52,1.22,1.45),V(0,1.18,1.42),V(0,1.16,2.19))
const rail=Array.from({length:441},(_,i)=>i<=400?helix(i/400):runout.getPoint((i-400)/40))
const route=new T.CatmullRomCurve3(rail)
route.arcLengthDivisions=900
const positions=[],faces=[],lips=[[],[],[],[]]
const profile=[[-.357,.157],[-.26,.05],[0,0],[.26,.05],[.357,.157],[.366,.035],[.26,-.06],[-.26,-.06],[-.366,.035]]
rail.forEach((pt,i)=>{
  const side=route.getTangent(i/440).cross(V(0,1,0)).normalize()
  profile.forEach(([x,y],j)=>{
    const v=pt.clone().addScaledVector(side,x);v.y+=y
    positions.push(...v.toArray())
    const k=i*9+j,l=i*9+(j+1)%9
    if(i) faces.push(k,l,k-9,l,l-9,k-9)
    const rim=[0,4,5,8].indexOf(j)
    if(rim>=0)lips[rim].push(v)
  })
})
for(const base of [0,(rail.length-1)*9]){
  for(let i=1;i<profile.length-1;i++)faces.push(base+2,base+(i+2)%9,base+(i+3)%9)
}
const trough=new T.BufferGeometry()
trough.setAttribute('position',new T.Float32BufferAttribute(positions,3))
trough.setIndex(faces);trough.computeVertexNormals()
amber.side=T.DoubleSide
mesh(trough,amber,0,0,0)
lips.forEach((points,i)=>pipe(points,i<2?.036:.016,i<2?honey:brass))
for(const a of [2.2,3.93,5.77]){
  const x=1.78*Math.sin(a),z=1.78*Math.cos(a)
  disk(.026,4.32,nickel,x,3,z)
  for(let angle=a-tau;angle>start;angle-=tau){
    const y=helix((angle-start)/(end-start)).y
    disk(.071,.091,brass,x,y+.031,z)
  }
}
const gate=helix(0)
disk(.45,.088,brass,gate.x,5.13,gate.z)
disk(.395,.02,dark,gate.x,5.25,gate.z)
// Hand crank with a rotating grip.
function screw(x,y,z,p){
  disk(.064,.045,nickel,x,y,z,p,true)
  box(.081,.012,.008,.003,black,x,y,z+.024,p).rotation.z=.66
}
const drive=group(world,-.63,4.85,2.04)
box(1.72,.98,.16,.079,brass,0,0,0,drive)
box(1.61,.87,.13,.064,dark,0,0,.067,drive)
for(const x of [-.67,.67])for(const y of [-.32,.32])screw(x,y,.146,drive)
for(const [r,z,m] of [[.423,.15,gold],[.373,.21,brass],[.308,.267,black],[.25,.32,nickel]])
  disk(r,.108,m,0,0,z,drive,true)
const crank=group(drive,0,0,.424)
box(.237,2.3,.162,.078,brass,0,-1.08,0,crank)
box(.099,1.78,.023,.011,gold,0,-1.07,.081,crank)
disk(.213,.19,gold,0,0,0,crank,true)
disk(.15,.065,brass,0,0,.116,crank,true)
disk(.081,.048,nickel,0,0,.16,crank,true)
disk(.145,.39,brass,0,-2.149,.075,crank,true)
disk(.19,.936,teal,0,-2.149,.713,crank,true)
for(let i=0;i<=16;i++)disk(i%16?.196:.204,i%16?.022:.071,i%16?teal:gold,0,-2.149,.284+i*.054,crank,true)
disk(.126,.045,brass,0,-2.149,1.205,crank,true)
// Exit and receiving tray.
function frameOpening(width,height,depth,r,m,z){
  const w=(width-.89)/2
  for(const s of [-1,1])box(w,height,depth,r,m,s*(.445+w/2),1.43,z)
  box(width,1.43+height/2-1.968,depth,.012,m,0,(1.43+height/2+1.968)/2,z)
  box(width,1.155-1.43+height/2,depth,r,m,0,(1.43-height/2+1.155)/2,z)
}
frameOpening(1.36,1.36,.163,.05,teal,2)
frameOpening(1.095,1.18,.065,.032,brass,2.09)
frameOpening(.995,1.09,.045,.022,dark,2.13)
const flap=group(world,0,1.995,2.175)
box(.974,.706,.083,.04,brass,0,-.353,0,flap)
box(.87,.59,.032,.015,gold,0,-.353,.042,flap)
disk(.079,1.17,brass,0,0,0,flap,true).rotation.set(0,0,pi/2)
for(const s of [-1,1]){
  disk(.083,.12,nickel,.486*s,0,0,flap).rotation.z=pi/2
  screw(s*.596,1.455,2.09)
  box(.115,.285,1.29,.055,brass,.81*s,.86,2.71)
}
box(1.65,.1,1.26,.049,dark,0,.746,2.7)
box(1.72,.23,.121,.057,brass,0,.86,3.301)
// Capsules have a transparent dome, a lacquered shell and a little bead inside.
const paints=[0xe94538,0x00adaf,0xfdae20,0x009799,0x70b94b,0xf56056,0x008a98].map(c=>mat(c,.13,.17))
const dome=clear(0xc7eded,.255),cream=mat(0xfff1ca,.14,.18)
const half=new T.SphereGeometry(.345,36,18,0,tau,0,pi/2)
const seam=new T.TorusGeometry(.339,.017,9,42)
const balls=[]
function capsule(x,y,z){
  const i=balls.length,p=group(world,x,y,z),m=paints[i%paints.length]
  mesh(half,dome,0,0,0,p)
  mesh(half,m,0,0,0,p).rotation.x=pi
  mesh(seam,cream,0,0,0,p).rotation.x=pi/2
  disk(.328,.023,m,0,-.015,0,p)
  mesh(new T.SphereGeometry(.223,24,18),m,0,.039,0,p)
  p.rotation.set(Math.sin(i*12.5+2)*.85+i*.38,i*.7,Math.cos(i*13)*1.3)
  balls.push({p,pos:p.position.clone(),rot:p.rotation.clone()})
}
capsule(gate.x,5.597,gate.z)
const slots=[]
for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const x=.736*i,z=.736*j
  if(Math.hypot(x-gate.x,z-gate.z)>.699)slots.push([x,5.598,z])
}
for(let i=-2;i<2;i++)for(let j=-2;j<2;j++)slots.push([.736*(i+.5),6.13,.736*(j+.5)])
for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)slots.push([i*.736,6.662,j*.736])
slots.sort((a,b)=>Math.hypot(a[0]-gate.x,a[2]-gate.z)-Math.hypot(b[0]-gate.x,b[2]-gate.z))
slots.forEach(s=>capsule(...s))
const clamp=x=>Math.max(0,Math.min(1,x))
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
let released,arrived,active,elapsed,progress,yaw,pitch
function resetMachine(){
  released=arrived=elapsed=progress=0;active=false
  crank.rotation.z=-.24;flap.rotation.x=0;turn.disabled=false
  balls.forEach(({p,pos,rot})=>{p.visible=true;p.position.copy(pos);p.rotation.copy(rot)})
  draw()
}
function startCycle(){
  if(active||released===balls.length)return
  if(arrived)balls[arrived-1].p.visible=false
  active=turn.disabled=true;elapsed=progress=0;released++;draw()
}
function step(ms){
  if(!active)return
  elapsed+=ms
  const t=elapsed,{p,pos,rot}=balls[released-1]
  progress=clamp(t/4600)
  crank.rotation.z=-.24-tau*smooth(t/1040)
  const exit=smooth((t-3880)/720)
  const roll=clamp((t-575)/3400)
  if(t<575){
    p.position.copy(pos).lerp(V(gate.x,5.597,gate.z),smooth(t/340))
    p.position.y-=.492*clamp((t-340)/235)**2
  }else{
    p.position.copy(route.getPointAt(roll))
    p.position.y+=.345
    p.position.z+=exit*.697
    p.position.y-=.364*smooth((t-4030)/350)
    p.position.y+=.059*Math.sin(pi*clamp((t-4380)/200))
  }
  p.rotation.x=rot.x+roll*route.getLength()/.345+exit*1.94
  flap.rotation.x=-1.585*(smooth((t-3590)/285)-smooth((t-4540)/250))
  if(t>=4800){
    active=false;arrived++;turn.disabled=released===balls.length
  }
  draw()
}
function draw(){
  const target=V(0,3.16,.42),dist=Math.max(26.55,22/camera.aspect)*(clean?1:1.09)
  if(!clean)target.y-=.21
  camera.position.copy(target).addScaledVector(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),dist)
  camera.lookAt(target);renderer.render(world,camera)
}
function resetCamera(){yaw=.581;pitch=.193;draw()}
function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.setSize(innerWidth,innerHeight);draw()
}
let drag
host.onpointerdown=e=>{
  drag={x:e.clientX,y:e.clientY,yaw,pitch}
  host.setPointerCapture(e.pointerId)
}
host.onpointermove=e=>{
  if(!drag)return
  yaw=drag.yaw-(e.clientX-drag.x)*tau/innerWidth
  pitch=Math.max(-.1,Math.min(1.33,drag.pitch+(e.clientY-drag.y)*3/innerHeight))
  draw()
}
host.onpointercancel=()=>drag=null
host.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){
    const ray=new T.Raycaster()
    ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera)
    if(ray.intersectObject(drive,true).length)startCycle()
  }
  drag=null
}
host.onkeydown=e=>{
  if(e.key==='ArrowRight')yaw+=.21
  if(e.key==='ArrowLeft')yaw-=.21
  if(e.key==='Enter'||e.key===' ')startCycle()
  draw()
}
turn.onclick=startCycle;home.onclick=resetCamera;reset.onclick=resetMachine
window.onresize=resize
yaw=.581;pitch=.193;resetMachine();resize()
window.lab={step,inspect:()=>({yaw,released,hopper:balls.length-released,arrived,cycleActive:active,capsuleProgress:progress,flapAngle:-flap.rotation.x})}
if(opts.get('manual')!=='1'){
  let last=performance.now()
  function frame(now){step(Math.max(0,now-last));last=now;requestAnimationFrame(frame)}
  requestAnimationFrame(frame)
}
