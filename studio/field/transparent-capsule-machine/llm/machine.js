'use strict'
const T=THREE, PI=Math.PI, tau=2*PI
const params=new URLSearchParams(location.search), manual=params.get('manual')==='1'
if(params.get('render')==='1') document.body.className='render'
const mount=document.querySelector('#scene'), turn=document.querySelector('#turn')
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
mount.append(renderer.domElement)
const world=new T.Scene(), camera=new T.PerspectiveCamera(25,1,.1,100)
const vec=(...a)=>new T.Vector3(...a)
function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
function mesh(parent,geo,material,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,material)
  parent.add(obj)
  obj.position.set(x,y,z)
  return obj
}
function texture(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  return t
}
// Studio light cards reflected in metal, glass and lacquer.
const studio=texture(1024,512,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  ;['#ffffef','#adc6ce','#484853','#dfcbbb','#d1b898'].forEach((v,i)=>grad.addColorStop(i/4,v))
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(const x of [40,350,580,920]){
    c.fillStyle='#fff';c.fillRect(x,95,62,150);c.fillRect(x+69,95,9,150)
    c.fillStyle='#141c25';c.fillRect(x-31,120,25,165)
  }
})
studio.mapping=T.EquirectangularReflectionMapping
world.environment=studio
world.background=texture(8,512,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#e0d5c4');g.addColorStop(.58,'#fff6df');g.addColorStop(1,'#eee0c8')
  c.fillStyle=g;c.fillRect(0,0,w,h)
})
function light(x,y,z,color,power){
  const l=new T.DirectionalLight(color,power)
  l.position.set(x,y,z);world.add(l)
}
light(-5,8,4,0xfff5dd,2)
light(4,5,-3,0xd3f7ff,2.35)
light(5,2,5,0xfff9ea,.55)
function shadow(x,z,w,d,opacity){
  const map=texture(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128)
    g.addColorStop(0,'#352010');g.addColorStop(.53,'#49342395');g.addColorStop(1,'#52332400')
    c.fillStyle=g;c.fillRect(0,0,256,256)
  })
  mesh(world,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,opacity,transparent:true,depthWrite:false}),x,.002,z).rotation.x=-PI/2
}
shadow(.52,-.2,9,6,.39)
shadow(0,0,5.6,5.6,.94)
const finish=(color,metalness=.08,roughness=.23,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra})
const teal=finish(0x009e9c,.29), dark=finish(0x024448,.39), gold=finish(0xf8b24e,.78,.21), black=finish(0x102326,.2,.36)
const amber=finish(0xef7806,.34,.22), cream=finish(0xfff3d5), steel=finish(0xc2dddc,.87,.18)
const glass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec3 n,v;
    void main(){n=mat3(modelMatrix)*normal;v=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 n,v;
    void main(){
      vec3 N=normalize(n),V=normalize(v);
      float rim=pow(1.-abs(dot(N,V)),3.);
      float a=dot(N,normalize(vec3(-.55,0.,.835)));
      float strip=smoothstep(.983,.986,a)*(.27-.19*smoothstep(.988,1.,a))
                 +smoothstep(.968,.969,a)*(1.-smoothstep(.97,.971,a))*.35;
      float b=dot(N,normalize(vec3(.991,0.,.134)));
      strip+=smoothstep(.997,.998,b)*.25;
      gl_FragColor=vec4(mix(vec3(.55,.86,.9),vec3(1.),min(1.,strip*6.)),
        (.022+.58*rim+strip)*(gl_FrontFacing?1.:.43));}`
})
function cylinder(p,r,h,y,m,x=0,z=0){
  return mesh(p,new T.CylinderGeometry(r,r,h,96),m,x,y,z)
}
function ring(p,r,t,y,m){
  const o=mesh(p,new T.TorusGeometry(r,t,12,112),m,0,y)
  o.rotation.x=PI/2
  return o
}
function lathe(p,profile,m){
  return mesh(p,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),128),m)
}
function box(p,w,h,d,m,x,y,z){
  return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)
}
function sphere(p,r,m,x,y,z){
  return mesh(p,new T.SphereGeometry(r,28,20),m,x,y,z)
}
function axial(p,r,h,z,m){
  const obj=cylinder(p,r,h,0,m,0,z)
  obj.rotation.x=PI/2
  return obj
}
function radial(p,a){
  const g=group(p);g.rotation.y=a;return g
}
const body=group(world), exit=.59
const gate=radial(body,exit)
cylinder(body,2.09,.15,.08,black)
cylinder(body,2.22,.19,.22,dark)
ring(body,2.18,.06,.28,gold)
cylinder(body,2.12,.08,.34,black)
// Keep the passage through the plinth open.
function sector(r,h,y,m){
  mesh(body,new T.CylinderGeometry(r,r,h,128,1,false,exit+.278,tau-.556),m,0,y)
}
sector(2.12,1.14,.92,teal)
sector(2.15,.065,.405,gold)
sector(2.15,.12,1.47,dark)
sector(2.17,.05,1.54,gold)
sector(2.02,.04,1.57,teal)
cylinder(body,1.14,1.2,.98,dark)
for(const sign of [-1,1]){
  const side=radial(gate,sign*.278)
  box(side,.055,1.18,1,dark,0,.97,1.62)
  box(gate,.16,1.17,.42,teal,.564*sign,.95,2.14)
  box(gate,.06,1.04,.09,gold,.557*sign,.91,2.35)
}
box(gate,1.27,.2,.47,teal,0,1.47,2.15)
box(gate,1,.055,1.26,black,0,.38,1.75)
const flap=group(gate,0,1.34,2.37)
box(flap,1,.911,.075,gold,0,-.456,0)
for(const y of [-.68,-.74,-.8]) box(flap,.8,.023,.022,amber,0,y,.042)
cylinder(gate,.078,1.29,1.34,steel,0,2.38).rotation.z=PI/2
// Catch tray with raised rim.
function rounded(p,w,d,r,h,y,z,m){
  const shape=new T.Shape(), a=w/2,b=d/2
  shape.moveTo(a-r,b);shape.lineTo(-a+r,b);shape.quadraticCurveTo(-a,b,-a,b-r)
  shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b)
  shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r)
  shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b)
  mesh(p,new T.ExtrudeGeometry(shape,{depth:h,bevelThickness:.025,bevelSize:.025,bevelSegments:3}),m,0,y,z).rotation.x=-PI/2
}
rounded(gate,1.42,1.81,.33,.28,.05,2.91,teal)
rounded(gate,1.39,1.78,.3,.046,.31,2.91,gold)
rounded(gate,1.19,1.58,.25,.035,.35,2.91,dark)
for(const s of [-1,1]) rounded(group(gate,s*.66),.105,1.56,.05,.2,.35,2.9,teal)
rounded(gate,1.26,.15,.07,.18,.36,3.72,teal)
shadow(Math.sin(exit)*3,Math.cos(exit)*3,2.4,2.7,.74)
const dial=group(radial(body,-.245),0,.927,2.045)
axial(dial,.668,.21,.065,dark);axial(dial,.61,.1,.19,gold);axial(dial,.53,.11,.224,teal)
for(let i=0;i<24;i++){
  const tick=group(dial);tick.rotation.z=i*tau/24
  box(tick,.022,i%3?.047:.084,.02,cream,0,.445,.282)
}
const crank=group(dial,0,0,.32)
axial(crank,.247,.15,0,gold)
box(crank,.19,.55,.12,gold,0,.27,.05)
axial(crank,.142,.12,.104,dark)
axial(crank,.083,.13,.12,steel)
const grip=group(crank,0,.55,.06)
axial(grip,.139,.16,0,gold);axial(grip,.078,.22,.16,steel)
axial(grip,.133,.38,.409,amber)
for(const z of [.23,.59]) axial(grip,.139,.04,z,gold)
sphere(grip,.13,amber,0,0,.61)
crank.rotation.z=.91
// Cabinet and stepped enamel crown
cylinder(body,2,5.71,4.43,glass)
for(const y of [1.61,5.34,5.405,7.23]) ring(body,2,.028,y,y===5.405?gold:steel)
for(const a of [-1.69,1.69,PI]){
  const post=radial(body,a)
  cylinder(post,.046,5.7,4.42,steel,0,2)
  for(const y of [1.73,5.36,7.13]) cylinder(post,.079,.17,y,gold,0,2)
}
cylinder(body,2.085,.1,7.3,dark)
ring(body,2.077,.046,7.36,gold)
lathe(body,[[2.08,7.37],[2.11,7.4],[2.11,7.5],[2.08,7.57],[2,7.62],[1.74,7.68],[1.26,7.77],[.6,7.82],[0,7.83]],teal)
ring(body,1.72,.032,7.69,gold)
cylinder(body,.46,.09,7.843,dark)
cylinder(body,.39,.06,7.91,gold)
sphere(body,.223,gold,0,8,0)
cylinder(body,.132,3.8,3.47,steel)
for(const y of [1.62,5.19]){
  cylinder(body,.39,.11,y,gold)
  cylinder(body,.24,.3,y,dark)
}
cylinder(body,1.99,.063,5.35,glass)
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const path=t=>{
  const a=exit-(1-t)*tau*1.65, r=1.41
  return vec(Math.sin(a)*r,4.895-2.965*t,Math.cos(a)*r)
}
function rail(offset,drop,radius,material){
  const points=[]
  for(let k=0;k<=220;k++){
    const p=path(k/220)
    p.x*=1+offset/1.41;p.z*=1+offset/1.41;p.y-=drop
    points.push(p)
  }
  mesh(body,new T.TubeGeometry(new T.CatmullRomCurve3(points),260,radius,12,false),material)
}
for(const side of [-1,1]){
  rail(side*.202,.278,.067,amber)
  rail(side*.327,.122,.033,gold)
}
for(let k=0;k<=36;k++){
  const p=path(k/36)
  const spoke=radial(body,Math.atan2(p.x,p.z))
  box(spoke,.06,.064,.713,amber,0,p.y-.31,1.41)
  for(const z of [1.08,1.74]) cylinder(spoke,.026,.19,p.y-.218,gold,0,z)
  if(k%6===0){
    box(spoke,.094,.088,1.45,gold,0,p.y-.37,.845)
    cylinder(spoke,.184,.149,p.y-.37,gold)
  }
}
const colors=[0xff4641,0xffba0e,0x16cdb7,0x3874f6,0xff648d,0x9671e6].map(c=>finish(c,.075,.177))
const radius=.306
const half=new T.SphereGeometry(radius,32,16,0,tau,0,PI/2)
const seam=new T.TorusGeometry(radius-.003,.011,8,40)
const balls=[]
function capsule(x,y,z,i){
  const ball=group(body,x,y,z)
  mesh(ball,half,colors[i%colors.length])
  mesh(ball,half,cream).rotation.x=PI
  mesh(ball,seam,colors[i%colors.length]).rotation.x=PI/2
  ball.rotation.set(Math.sin(i*77)*1.54,i*71,i*3.71)
  balls.push(ball)
}
const start=path(0), initialAngle=Math.atan2(start.x,start.z)
for(let layer=0;layer<3;layer++){
  for(const [r,n] of [[1.587,15],[.89,8],[.235,1]]){
    for(let j=0;j<n;j++){
      const a=initialAngle+(j+.5*(layer%2))*tau/n
      capsule(r*Math.sin(a),5.689+layer*.595+.025*Math.sin(j*47),r*Math.cos(a),balls.length*5+layer*3+Math.floor(j/3))
    }
  }
}
// Each vend advances the queue by one seat, keeping the well stocked.
const origins=balls.map(b=>b.position.clone())
const rotations=balls.map(b=>b.rotation.clone())
const feed=balls[0]
feed.position.copy(start);feed.position.y=5.68
origins[0].copy(feed.position)
let released,arrived,cycleActive,elapsed,capsuleProgress,yaw,pitch
function resetMachine(){
  released=arrived=elapsed=capsuleProgress=0
  cycleActive=false;turn.disabled=false
  crank.rotation.z=.91;flap.rotation.x=0
  balls.forEach((b,i)=>{b.visible=true;b.position.copy(origins[i]);b.rotation.copy(rotations[i])})
}
function activate(){
  if(cycleActive||released===balls.length)return
  if(arrived)balls[arrived-1].visible=false
  cycleActive=true;turn.disabled=true;elapsed=capsuleProgress=0
  released++
}
function step(ms){
  if(cycleActive){
    elapsed+=Math.max(0,ms)
    capsuleProgress=clamp(elapsed/4400)
    const t=elapsed,b=balls[released-1]
    crank.rotation.z=.91-tau*smooth(t/790)
    const s=clamp((t-700)/2690)
    b.rotation.x=rotations[released-1].x+49*s+6*smooth((t-3500)/900)
    const advance=smooth((t-540)/520)
    for(let i=released;i<balls.length;i++){
      const seat=i-released
      balls[i].position.lerpVectors(origins[seat+1],origins[seat],advance)
    }
    if(t<700){
      b.position.lerpVectors(origins[0],start,smooth(t/700))
    }else if(t<=3390){
      b.position.copy(path(.64*s+.36*s*s))
    }else{
      const drop=clamp((t-3390)/369)
      const d=1.41+.2*drop+1.69*smooth((t-3759)/641)
      b.position.set(Math.sin(exit)*d,1.93-1.217*drop*drop,Math.cos(exit)*d)
      const bounce=clamp((t-3759)/210)
      b.position.y+=.091*Math.sin(PI*bounce)
    }
    flap.rotation.x=-1.42*(smooth((t-3860)/190)-smooth((t-4200)/200))
    if(t>=4400){
      arrived++;cycleActive=false
      crank.rotation.z=.91;turn.disabled=released===balls.length
    }
  }
  draw()
}
function resetCamera(){yaw=.307;pitch=.244;draw()}
function draw(){
  const d=23.3*Math.max(1,.82/camera.aspect)
  camera.position.set(Math.sin(yaw)*Math.cos(pitch)*d,3.44+Math.sin(pitch)*d,Math.cos(yaw)*Math.cos(pitch)*d)
  camera.lookAt(0,3.44,0);renderer.render(world,camera)
}
function resize(){
  const w=mount.clientWidth,h=mount.clientHeight
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw()
}
turn.onclick=activate
document.querySelector('#camera').onclick=resetCamera
document.querySelector('#reset').onclick=()=>{resetMachine();draw()}
let drag
mount.onpointerdown=e=>{
  mount.focus();mount.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,yaw,pitch}
}
mount.onpointermove=e=>{
  if(!drag)return
  yaw=drag.yaw+(drag.x-e.clientX)*tau/mount.clientWidth
  pitch=Math.max(.05,Math.min(.87,drag.pitch+(e.clientY-drag.y)*2/mount.clientHeight))
  draw()
}
mount.onpointercancel=()=>drag=null
mount.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6){
    const r=mount.getBoundingClientRect(),ray=new T.Raycaster()
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
    if(ray.intersectObject(dial,true).length&&Math.cos(yaw+.245)>0)activate()
  }
  drag=null
}
mount.onkeydown=e=>{
  if(e.key==='ArrowRight')yaw+=.23
  else if(e.key==='ArrowLeft')yaw-=.23
  else if(e.key===' ')activate()
  else return
  e.preventDefault();draw()
}
resetMachine();resetCamera();resize()
new ResizeObserver(resize).observe(mount)
window.lab={step,inspect:()=>({yaw,released,hopper:balls.length-released,arrived,cycleActive,capsuleProgress,flapAngle:-flap.rotation.x})}
if(!manual){
  let prev=performance.now()
  function animate(now){
    if(cycleActive) step(now-prev)
    prev=now;requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
}
