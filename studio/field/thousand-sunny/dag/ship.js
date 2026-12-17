'use strict'
const T=THREE, V=(...a)=>new T.Vector3(...a), {sin,cos,PI,abs,pow,sqrt}=Math, tau=PI*2
const scene=new T.Scene(), camera=new T.PerspectiveCamera(27,1,.1,700)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
const host=document.querySelector('#scene')
host.append(renderer.domElement)
if(new URLSearchParams(location.search).has('render')) document.querySelector('nav').style.display='none'
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const sun=new T.DirectionalLight(0xffefd5,2.35)
sun.position.set(11,13,-9)
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-11,right:11,top:15,bottom:-8,far:45})
sun.shadow.normalBias=.025;sun.shadow.bias=-.00035
scene.add(sun,new T.HemisphereLight(0xfffaff,0xffead3,2.0))
const cream=0xffefd0,gold=0xffb833,red=0xc52e22,oak=0xa7612d,rope=0x533021,dark=0x27151a,ink=0x150e10,glass=0x205068
let seed=7836
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const materials=new Map()
function mesh(parent,geo,color,x=0,y=0,z=0){
 if(!materials.has(color)) materials.set(color,color.isMaterial?color:new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.79}))
 const m=new T.Mesh(geo,materials.get(color))
 parent.add(m);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true
 return m
}
function group(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
const sphere=new T.SphereGeometry(1,28,20),cube=new T.BoxGeometry()
function ball(g,c,x,y,z,a,b=a,d=a){const m=mesh(g,sphere,c,x,y,z);m.scale.set(a,b,d);return m}
function box(g,c,x,y,z,a,b,d){const m=mesh(g,cube,c,x,y,z);m.scale.set(a,b,d);return m}
function rod(g,c,p,q,r,s=r,n=12){
 const a=V(...p),b=V(...q),mid=a.clone().lerp(b,.5)
 const m=mesh(g,new T.CylinderGeometry(s,r,a.distanceTo(b),n),c,...mid)
 m.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());return m
}
function line(g,c,p,r){
 return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>V(...a))),p.length*3,r,8),c)
}
function ring(g,c,x,y,z,r,t){
 return mesh(g,new T.TorusGeometry(r,t,10,40),c,x,y,z)
}
// Indexed curved panels with shared vertices and continuous shading
function panel(parent,c,n,m,fn){
 const geo=new T.PlaneGeometry(1,1,n,m)
 function shape(){
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)geo.attributes.position.setXYZ(j*(n+1)+i,...fn(i/n,j/m))
  geo.attributes.position.needsUpdate=true
  geo.computeVertexNormals();geo.computeBoundingSphere()
 }
 shape();const o=mesh(parent,geo,c);o.reshape=shape;return o
}
const hull=group(scene,0,0,0)
const range=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const width=x=>2.36*sqrt(Math.max(.001,1-pow(abs(x)/6.5,2.6)))
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
const deckHeight=x=>2.05+1.18*smooth((x-1.15)/1.36)+.97*smooth((-x-2.4)/1.26)+.62*smooth((-x-4.5)/1.8)
function side(x,h,s){
 const k=1-.26*(1-h)**3
 return [x*k,-.45+h*(deckHeight(x)+.45),s*width(x)*k]
}
function port(x,y,z,s,r){
 const g=group(hull,x,y,z)
 g.rotation.y=s*Math.atan((width(x-.02)-width(x+.02))/.04)
 ball(g,rope,0,0,0,r*1.22,r*1.22,.09)
 ball(g,glass,0,0,.09*s,r,r,.03)
 ring(g,gold,0,0,s*.12,r,.045)
 ring(g,oak,0,0,s*.12,r*.73,.018)
}
for(const s of [-1,1]){
 for(let i=0;i<14;i++){
  const c=[0xb02b1f,0xba3322,0xc43c27,0xae3020][Math.floor(rand()*4)]
  panel(hull,i===4?oak:c,140,3,(u,v)=>{
   let p=side(6.5*cos(PI*u),(i+v)/14,s)
   p[2]+=s*.017*sin(PI*v)*sin(PI*u);return p
  })
  line(hull,0x70231a,range(85,t=>side(6.5*cos(t*PI),i/14,s)),.009)
 }
 for(const h of [.33,.69,1]){
  line(hull,h===.33?0xe5a255:cream,range(100,t=>side(6.5*cos(PI*t),h,s)),h===.69?.066:.101)
 }
 for(const x of [-5.6,-3.7,-2.4,-1.28,-.15,.98,2.51,4.85]){
  line(hull,cream,range(14,t=>side(x,(abs(x)<2.4?.69:.33)+(abs(x)<2.4?.31:.67)*t,s)),.067)
 }
 for(const x of [-4.7,-3.2,-1.85,-.72,.41,1.6,3.55]){
  let [a,b,d]=side(x,x>2?.51:.835,s);port(a,b,d,s,.156)
 }
 for(let i=0;i<=38;i++){
  let x=6.5*cos(PI*i/38)
  rod(hull,cream,side(x,1,s),[x,deckHeight(x)+.34,width(x)*s],.034)
 }
 for(const h of [.17,.35])line(hull,h>.3?oak:cream,range(90,t=>{const x=6.5*cos(t*PI);return [x,deckHeight(x)+h,width(x)*s]}),h>.3?.054:.021)
}
panel(hull,0xd48e48,120,6,(u,v)=>{const x=13*u-6.5;return [x,deckHeight(x)-.035,width(x)*(2*v-1)]})
// Foredeck plank seams and paired mooring bitts
for(let i=-8;i<=8;i++){
 const z=.24*i,end=6.5*pow(1-(z/2.36)**2,1/2.6)
 line(hull,0x9e5729,range(24,t=>[2.52+t*(end-2.52),3.195,z]),.008)
}
for(let s of [-1,1]){
 for(let x of [3.3,3.76]){
  rod(hull,rope,[x,3.19,s*1.42],[x,3.59,s*1.42],.087)
  rod(hull,gold,[x,3.53,s*1.42],[x,3.61,s*1.42],.106)
 }
 rod(hull,oak,[3.12,3.45,s*1.42],[3.94,3.45,s*1.42],.056)
}
box(hull,0x81bb37,-.61,2.045,0,3.76,.055,3.99)
for(const s of [-1,1]){
 for(let i=0;i<8;i++)box(hull,0xe4a660,-2.13-i*.177,2.11+i*.123,s*1.46,.19,.145,.73)
 for(const z of [1.04,1.88])rod(hull,oak,[-2,2.46,z*s],[-3.52,3.48,z*s],.038)
}
box(hull,oak,-3.07,2.53,0,1.19,.94,2.08)
box(hull,rope,-2.46,2.49,0,.08,.86,.61)
ball(hull,gold,-2.4,2.49,.2,.052)
for(const s of [-1,1])ring(hull,gold,-2.45,2.59,s*.68,.175,.036).rotation.y=PI/2
// Aft cabin and crest
const aft=group(hull,-5.44,3.34,0)
rod(aft,red,[0,-.42,0],[0,.82,0],1.21,1.12,32)
for(const y of [0,.68,.82])rod(aft,gold,[0,y,0],[0,y+.07,0],1.21,1.21,32)
rod(aft,red,[0,.89,0],[0,1.22,0],1.27,.9,32)
for(let i=0;i<16;i++){
 let a=tau*i/16
 box(aft,glass,1.145*sin(a),.39,1.145*cos(a),.34,.42,.065).rotation.y=a
}
for(const s of [-1,1]){
 const crest=group(hull,-5.14,2.94,s*1.78);crest.rotation.y=-s*.245
 ball(crest,red,0,0,0,.84,.84,.12)
 ring(crest,gold,0,0,.1*s,.84,.075)
 line(crest,gold,range(50,t=>[.68*t*cos(10*t),.68*t*sin(10*t),.15*s]),.062)
 line(crest,gold,[[-.55,.6,0],[-.68,1.48,0],[-.32,2.02,0],[0,1.7,0],[-.19,1.36,0]],.103)
}
const trees=[]
for(const [x,z] of [[-3.95,-1.15],[-3.40,0],[-3.95,1.15]]){
 const tree=group(hull,x,3.02,z);trees.push(tree)
 rod(tree,oak,[0,0,0],[0,.38,0],.3,.37)
 rod(tree,rope,[0,.3,0],[0,1.16,0],.096,.063)
 for(let i=0;i<22;i++){
  const a=i*2.4,h=rand()-.5,r=.42*sqrt(1-4*h*h)
  ball(tree,[0x387922,0x679e22,0x286623][i%3],r*cos(a),1.14+h*.74,r*sin(a),.246,.22,.241)
  ball(tree,0xff8904,1.5*r*cos(a),1.14+h,1.5*r*sin(a),.082)
 }
}
// Scalloped radial mane and facial features on a shallow ellipsoid
const face=group(hull,6.28,3.06,0)
face.rotation.y=.19
for(let i=0;i<38;i++){
 const g=group(face,0,0,0);g.rotation.x=tau*i/38
 const l=1.79+.049*cos(i*PI)
 rod(g,i%2?0xf56b14:0xff881b,[0,.64,0],[0,l,0],.096,.192)
 ball(g,i%2?0xf56b14:0xff881b,0,l,0,.19,.19,.19)
 rod(g,0xff9d20,[.135,.79,0],[.174,l,0],.018,.032)
}
ball(face,0xffbd22,.27,0,0,1.08,1.155,1.155)
for(const s of [-1,1]){
 ball(face,ink,1.172,.32,s*.49,.079,.221,.194)
 ball(face,0xfffbee,1.195,.32,s*.49,.08,.199,.173)
 ball(face,ink,1.244,.32,s*.47,.07,.131,.106)
 ball(face,0xffffff,1.312,.368,s*.49,.028)
}
function smile(w,y,f){
 line(face,ink,range(40,t=>{
  const z=(t*2-1)*w,b=y+f(z/w)
  return [.28+1.08*sqrt(1-(z*z+b*b)/1.155**2),b,z]
 }),.034)
}
smile(.881,-.295,t=>.278*t**4)
smile(.501,-.68,t=>.414*t*t)
for(const s of [-1,1])line(face,ink,[[1.31,.056,0],[1.36,.095,s*.149],[1.38,.023,s*.094],[1.38,-.08,0]],.083)
rod(face,ink,[1.37,-.04,0],[1.325,-.286,0],.034)
line(hull,cream,[[4.33,.02,0],[5.46,.79,0],[6.27,1.62,0]],.125)
// Paint the insignia in sail UV coordinates
function canvasCloth(mark){
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1024
 const c=canvas.getContext('2d')
 c.fillStyle='#fff1cf';c.fillRect(0,0,1536,1024)
 for(let i=0;i<95000;i++){
  c.fillStyle=rand()<.5?'#90532122':'#ffffff77';c.fillRect(rand()*1536,rand()*1024,rand()*5,1.4)
 }
 for(let x=128;x<1536;x+=128){c.fillStyle='#bc875d70';c.fillRect(x,0,2,1024)}
 if(mark){
  c.translate(768,510);c.scale(-1,1)
  const black='#191014',white='#fffae9'
  c.lineWidth=15;c.strokeStyle=black;c.lineJoin='round'
  const paint=color=>{c.fillStyle=color;c.fill();c.stroke()}
  const oval=(x,y,a,b,color)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,tau);paint(color)}
  for(const a of [-.79,.79]){
   c.save();c.rotate(a);c.beginPath()
   c.moveTo(-420,-34);c.lineTo(420,-34)
   c.bezierCurveTo(494,-125,551,-14,501,0);c.bezierCurveTo(551,14,494,125,420,34)
   c.lineTo(-420,34);c.bezierCurveTo(-494,125,-551,14,-501,0);c.bezierCurveTo(-551,-14,-494,-125,-420,-34);paint(white);c.restore()
  }
  oval(0,215,159,167,white)
  for(let y=199;y<320;y+=57){c.beginPath();c.moveTo(-146,y);c.quadraticCurveTo(0,y+52,146,y);c.stroke()}
  for(let x=-96;x<=96;x+=48){c.beginPath();c.moveTo(x,143);c.lineTo(x,329-x*x*.002);c.stroke()}
  oval(0,-32,254,246,white)
  for(let x of [-108,108])oval(x,-6,67,74,black)
  oval(0,111,20,26,black)
  c.beginPath();c.arc(0,-147,254,PI,tau);paint('#ffba31')
  c.fillStyle='#e12819';c.fillRect(-248,-215,496,67);c.strokeRect(-248,-215,496,67)
  oval(0,-143,383,32,'#ffc03a')
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return new T.MeshStandardMaterial({emissive:0x524129,emissiveMap:map,map,side:T.DoubleSide})
}
const marked=canvasCloth(true),plain=canvasCloth(false)
let furl=0,main
function yard(x,y,w,h,mark=false){
 const g=group(hull,x,y,0);g.rotation.y=.315
 rod(g,oak,[.24,0,-w*.55],[.24,0,w*.55],.079)
 for(let i=-5;i<=5;i++)ring(g,cream,.24,0,w*i/10,.085,.012)
 const cloth=panel(g,mark?marked:plain,80,48,(u,t)=>{
  const f=mark?furl:0,v=2*u-1
  const belly=sin(PI*t)*(.23-.055*v*v)*h
  return [.245+belly*(1-.86*f)+.018*cos(v*12*PI)+.052*f*sin(t*8*PI),
   -t*(h-.59*(1-v*v))*(1-.926*f),w*.5*v*(1+.058*t)]
 })
 if(mark)main=cloth
}
let riggingCount=0
function stay(a,b,r=.014){rod(hull,rope,a,b,r);riggingCount++}
let mainMast
function mast(x,b,y,crow){
 const spar=rod(hull,oak,[x,b,0],[x,y,0],.199,.043)
 if(x>0)mainMast=spar
 for(const h of [b+.24,crow-.37,crow+.36])rod(hull,rope,[x,h,0],[x,h+.12,0],.19,.19)
 rod(hull,oak,[x,crow-.25,0],[x,crow,0],.24,.71,24)
 for(let i=0;i<12;i++){
  let a=tau*i/12
  rod(hull,oak,[x+.65*cos(a),crow, .65*sin(a)],[x+.65*cos(a),crow+.53,.65*sin(a)],.034)
 }
 for(let h of [0,.28,.54])ring(hull,oak,x,crow+h,0,.66,.041).rotation.x=PI/2
 for(const s of [-1,1]){
  const a=[x,crow,0],p=[x-.97,b+.21,s*1.92],q=[x-.12,b+.21,s*1.92]
  for(let i=0;i<=4;i++)stay(a,[p[0]+i*.2125,p[1],p[2]],.012)
  for(let i=1;i<20;i++){
   const lerp=b=>a.map((v,j)=>v+(b[j]-v)*i/20)
   rod(hull,rope,lerp(p),lerp(q),.009)
  }
 }
}
mast(1.12,2,12.06,8.88)
mast(-4.56,3.02,10.03,8.07)
yard(1.12,8.53,6.07,4.18,true)
yard(1.12,11.34,2.96,1.87)
yard(-4.56,7.91,4.84,3.02)
for(const s of [-1,1]){
 stay([1.12,9.53,0],[1.35+s*.89,8.53,s*2.96])
 stay([-4.56,9.01,0],[-4.35+s*.7,7.91,s*2.32])
 stay([-4.56,8.19,0],[-6.21,3.81,s*.69])
}
stay([1.12,9.44,0],[-4.56,8.12,0])
// Open sea. World-space ripple field fades with viewing distance.
const world=new T.Mesh(new T.SphereGeometry(320,48,32),new T.ShaderMaterial({
 side:T.BackSide,
 vertexShader:'varying vec3 p;void main(){p=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
 varying vec3 p;
 float hash(vec2 a){return fract(sin(dot(mod(a,320.),vec2(113.9,37.1)))*43758.55);}
 float noise(vec2 a){
  vec2 i=floor(a),u=fract(a);u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 float waves(vec2 a){
  float r=0.,w=.53;
  for(int i=0;i<5;i++){
   r+=noise(a)*w;
   a=mat2(1.73,1.,-1.,1.73)*a;
   w*=.55;
  }
  return r;
 }
 void main(){
  vec3 d=normalize(p);
  vec3 mist=vec3(.72,.875,.91);
  vec3 color=mix(mist,vec3(.19,.55,.83),pow(smoothstep(.0,.30,d.y),.42));
  if(d.y<-.001){
   float depth=-cameraPosition.y/d.y;
   vec2 a=cameraPosition.xz+d.xz*depth;
   float k=waves(a*vec2(1.1,1.26));
   float l=waves(a*vec2(1.1,1.26)+vec2(.013,.036));
   float n=(l-k)*6.+k*.64;
   float dist=length(a/vec2(6.1,2.23));
   color=mix(vec3(.013,.255,.35),vec3(.18,.55,.62),smoothstep(-.24,.85,n));
   color=mix(color,vec3(.82,.98,1.),smoothstep(.74,1.42,n)*.83);
   color*=.51+.49*smoothstep(.82,1.59,dist+.17*k);
   color+=vec3(.53,.74,.69)*(1.-smoothstep(.02,.1,abs(dist+.16*k-1.)))*smoothstep(.16,.69,k);
   color=mix(color,mist,smoothstep(26.,240.,depth)*.73+.27*smoothstep(300.,5000.,depth));
  }
  gl_FragColor=vec4(color,1.);
 }`
}))
scene.add(world)
const seaPlane=mesh(scene,new T.PlaneGeometry(600,600),world.material)
seaPlane.rotation.x=-PI/2
seaPlane.material=new T.ShaderMaterial({side:T.DoubleSide,fragmentShader:world.material.fragmentShader,vertexShader:world.material.vertexShader.replace("p=position","p=(modelMatrix*vec4(position,1.)).xyz")})
seaPlane.castShadow=false
const initial=[2.43,1.491,30.9,5.46]
let [yaw,pitch,distance,target]=initial
function draw(){
 const radius=distance*sin(pitch)
 camera.position.set(radius*sin(yaw),target+distance*cos(pitch),radius*cos(yaw))
 camera.lookAt(0,target,0)
 renderer.render(scene,camera)
}
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.setSize(host.clientWidth,host.clientHeight)
 camera.aspect=host.clientWidth/host.clientHeight
 camera.fov=27*Math.max(1,1.18/camera.aspect)
 camera.updateProjectionMatrix();draw()
}
window.onresize=resize
let prev
host.onpointerdown=e=>{host.focus();host.setPointerCapture(e.pointerId);prev=e}
host.onlostpointercapture=()=>prev=null
host.onpointermove=e=>{
 if(!prev)return
 yaw-=(e.clientX-prev.clientX)*tau/host.clientWidth
 pitch=T.MathUtils.clamp(pitch-(e.clientY-prev.clientY)*3/host.clientHeight,.13,1.54)
 prev=e;draw()
}
host.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();yaw+=e.key==='ArrowRight'?.18:-.18;draw()}}
const button=id=>document.getElementById(id)
if(button('deck')){
 button('reset').onclick=()=>{[yaw,pitch,distance,target]=initial;draw()}
 button('deck').onclick=()=>{[yaw,pitch,distance,target]=[3.05,.65,24,4.15];draw()}
 button('sail').oninput=e=>{furl=e.target.value/100;main.reshape();draw()}
}
window.shipLab={inspect(){
 main.geometry.computeBoundingBox()
 return {yaw,pitch,distance,mainSailSpan:main.geometry.boundingBox.getSize(V()).y,mastHeight:mainMast.geometry.parameters.height,riggingCount,orchardCount:trees.length}
}}
resize()
