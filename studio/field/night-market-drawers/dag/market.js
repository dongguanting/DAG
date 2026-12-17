'use strict'
const T=THREE, world=new T.Scene(), camera=new T.OrthographicCamera()
const host=document.querySelector('#scene'), renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
host.append(renderer.domElement)
if(location.search.includes('render=1'))document.querySelector('aside').style.display='none'
let seed=234
const rand=()=> (seed=seed*16807%2147483647)/2147483647
function texture(w,h,draw){
 const c=document.createElement('canvas'); c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function radial(color){
 return texture(256,256,c=>{
 const g=c.createRadialGradient(128,128,0,128,128,128)
 ;[1,.68,.28,.08,0].forEach((a,i)=>g.addColorStop(i/4,'rgba('+color+','+a+')'))
 c.fillStyle=g;c.fillRect(0,0,256,256)
 })
}
world.background=texture(1024,768,(c,w,h)=>{
 const g=c.createRadialGradient(585,180,0,550,196,712)
 g.addColorStop(0,'#494744');g.addColorStop(1,'#0d0d10');c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<90000;i++){c.fillStyle=rand()<.5?'#ffffff09':'#00000018';c.fillRect(rand()*w,rand()*h,1,1)}
})
const grain=texture(1024,512,(c,w,h)=>{
 c.fillStyle='#cebbab';c.fillRect(0,0,w,h)
 for(let i=0;i<6600;i++){
 const x=rand()*w,y=rand()*h
 c.strokeStyle=rand()<.52?'#31160024':'#fffbe822'
 c.lineWidth=rand()*1.2;c.beginPath();c.moveTo(x-250,y)
 c.bezierCurveTo(x,y+6,x,y-3,x+430*rand(),y);c.stroke()
 }
 for(let i=0;i<4400;i++){c.fillStyle='#ffeada66';c.fillRect(rand()*w,rand()*h,rand()*5,.65)}
})
const phong=(color,specular=0x221b13,shininess=25,map=null)=>new T.MeshPhongMaterial({color,specular,shininess,map})
const ebony=phong(0x1c1818,0x534842,52,grain),edge=phong(0x594940,0x82786d,36,grain),
 oak=phong(0xcc8651,0x271607,14,grain),cedar=phong(0x74371c,0x271607,18,grain),
 gold=phong(0xe1a44e,0xffefba,19), bronze=phong(0xa67838,0xffdf9a,28),
 ink=phong(0x161115),teal=phong(0x076462),rice=phong(0xffe6ae),
 red=phong(0x9c2f1b),sun=phong(0xfa9728), jade=phong(0x559249)
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,22,14),tube=new T.CylinderGeometry(1,1,1,24)
function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
function group(p,x=0,y=0,z=0){return put(p,new T.Group(),x,y,z)}
function shape(p,g,m,x,y,z,w=1,h=1,d=1){const o=put(p,new T.Mesh(g,m),x,y,z);o.scale.set(w,h,d);return o}
const box=(p,m,...a)=>shape(p,cube,m,...a)
const ball=(p,m,x,y,z,r,h=r,d=r)=>shape(p,sphere,m,x,y,z,r,h,d)
const rod=(p,m,x,y,z,r,h)=>shape(p,tube,m,x,y,z,r,h,r)
function line(p,m,r,...points){
 const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
 return shape(p,new T.TubeGeometry(path,32,r,10,false),m,0,0,0)
}
const shadowMat=new T.MeshBasicMaterial({map:radial('0,0,0'),transparent:true,depthWrite:false})
function shadow(p,x,y,z,w,d){
 shape(p,new T.PlaneGeometry(),shadowMat,x,y,z,w,d,1).rotation.x=-Math.PI/2
}
const halo=new T.SpriteMaterial({map:radial('255,142,43'),transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false})
function glow(p,x,y,z,s){put(p,new T.Sprite(halo),x,y,z).scale.set(s,s,1)}
function lamp(p,x,y,z,power,dist){put(p,new T.PointLight(0xffac48,power,dist,1.45),x,y,z)}
world.add(new T.HemisphereLight(0xfff6ef,0xb29988,.69))
function key(x,y,z,color,i){put(world,new T.DirectionalLight(color,i),x,y,z)}
key(-5,7,3,0xffdec3,1.8);key(4,5,-5,0xd5ebff,2);key(2,1,5,0xffedca,.22)
const cabinet=group(world)
const tier=2.15,base=.87,roof=base+3*tier,travel=7.9,initial=[98,65,32]
shadow(world,0,.01,-3,23,21);shadow(world,0,.02,-3,18,18);shadow(world,0,.03,4,18,13)
for(const i of [-1,1]){
 for(const z of [-.64,-7.68]){
 box(cabinet,ebony,i*4.87,.32,z,1,.64,1)
 box(cabinet,bronze,i*4.87,.06,z,1.02,.055,1.02)
 }
 box(cabinet,ebony,i*5.28,4.04,-4.17,.32,6.45,8.34)
 for(const z of [-.37,-7.98])box(cabinet,edge,i*5.45,4.06,z,.05,6.04,.09)
 for(const y of [1.08,7.04])box(cabinet,edge,i*5.45,y,-4.17,.05,.09,7.65)
}
box(cabinet,ebony,0,4,-8.38,10.8,6.57,.2)
for(const [y,w,h,d,m] of [[.55,11.36,.32,8.9,ebony],[.74,11.18,.09,8.72,edge],[.82,10.98,.1,8.56,ebony],[roof,10.99,.12,8.6,edge],[roof+.09,11.18,.06,8.78,bronze],[roof+.21,11.42,.2,9,ebony]]){
 box(cabinet,m,0,y,-4.22,w,h,d)
}
const falloff=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(8,256,c=>{
 const g=c.createLinearGradient(0,0,0,256)
 g.addColorStop(0,'#0c0300ff');g.addColorStop(.56,'#180800af');g.addColorStop(1,'#19090000')
 c.fillStyle=g;c.fillRect(0,0,8,256)
})})
const drawers=initial.map((v,i)=>{
 const p=group(world,0,base+i*tier,travel*v/100)
 shape(p,new T.PlaneGeometry(9.9,7.8),falloff,0,.217,-4).rotation.x=-Math.PI/2
 box(p,cedar,0,.07,-4,10.14,.14,7.99)
 for(let j=0;j<18;j++)box(p,oak,0,.14,-.23-j*.435,9.85,.04,.427)
 for(const s of [-1,1]){
 for(let j=0;j<3;j++)box(p,cedar,s*5.075,.23+j*.42,-.13,.025,.202,.24)
 box(p,oak,s*4.98,.65,-4,.18,1.28,8)
 box(p,cedar,s*4.98,1.29,-4,.185,.045,8)
 }
 box(p,cedar,0,.64,-7.96,10,1.28,.15)
 box(p,ebony,0,.68,.09,10.79,1.36,.25)
 box(p,ebony,0,.68,.23,10.36,1.05,.08)
 for(const s of [-1,1]){
 for(const [dx,dy,r,m] of [[5.32,.61,.053,edge],[5.17,.485,.03,edge],[5.25,.55,.012,bronze]]){
 if(m===edge)rod(p,m,0,.68+s*dy,.31,r*.77,2*dx).rotation.z=Math.PI/2
 box(p,m,0,.68+s*dy,.275,2*dx,r*1.55,r*2)
 box(p,m,s*dx,.68,.275,r*1.55,2*dy,r*2)
 }
 for(const [z,r,m] of [[.31,.21,bronze],[.36,.17,gold],[.43,.102,bronze]]){
 rod(p,m,s*.53,.76,z,r,.09).rotation.x=Math.PI/2
 }
 ball(p,gold,s*.53,.76,.53,.127)
 }
 line(p,gold,.052,[-.53,.76,.55],[-.47,.51,.62],[-.31,.43,.63],[.31,.43,.63],[.47,.51,.62],[.53,.76,.55])
 return p
})
// Paper globes with latitudinal ribs and lacquer caps
const paper=texture(32,256,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h)
 ;['#ed6920','#ffbf55','#fff4ac','#ffca51','#ed6516'].forEach((v,i)=>g.addColorStop(i/4,v))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 c.fillStyle='#932b0552'
 for(let i=0;i<h;i+=10)c.fillRect(0,i,w,2)
})
const lit=new T.MeshBasicMaterial({map:paper}),bulb=new T.MeshBasicMaterial({color:0xffeeaa})
function globe(p,x,y,z,r){
 ball(p,lit,x,y,z,r,r*1.07)
 for(const s of [-1,1])rod(p,bronze,x,y+s*r,z,r*.38,.055)
 glow(p,x,y,z+r,4.6*r)
}
const [food,lane,sky]=drawers
for(let j=0;j<4;j++){
 const z=-.55-j*1.46
 for(const side of [-1,1])rod(sky,cedar,side*4.73,1,z,.042,1.86)
 for(let k=-1;k<1;k++){
 const x=4.76*k
 line(sky,ink,.017,[x,2,z],[x+2.38,1.75,z],[x+4.76,2,z])
 for(let i=0;i<5;i++){
 const u=(i+.28+rand()*.4)/5,r=.211+rand()*.093
 const h=1.99-u*(1-u)-r-rand()*.095
 rod(sky,ink,x+4.76*u,h+r,z,.014,.29)
 globe(sky,x+4.76*u,h,z,r)
 }
 lamp(sky,x+2.38,1.47,z,3.3,4)
 }
}
function stall(parent,x,z,color,turn=0){
 const p=group(parent,x,.16,z);p.rotation.y=turn
 shadow(p,0,.012,0,3,2.4)
 box(p,cedar,0,.36,0,1.63,.72,1)
 for(let i=-4;i<=4;i++)box(p,i%2?oak:cedar,i*.175,.37,.52,.155,.65,.05)
 box(p,oak,0,.73,0,1.78,.09,1.13)
 for(const s of [-1,1]){
 for(const a of [-1,1])box(p,cedar,s*.79,.85,a*.46,.075,1.66,.075)
 box(p,oak,0,1.52,s*.46,1.74,.08,.08)
 for(let j=0;j<7;j++)box(p,cedar,(j-3)*.276,1.778,s*.32,.022,.03,.75).rotation.x=s*.47
 for(let i=0;i<7;i++){
 const m=[red,rice,sun,jade][Math.floor(rand()*4)]
 ball(p,m,s*.36+(i%3-1)*.176,.85+rand()*.055,.08+Math.floor(i/3)*.17,.088,.073)
 }
 box(p,bronze,s*.36,.798,.23,.65,.049,.59)
 box(p,color,0,1.72,s*.32,1.93,.088,.75).rotation.x=s*.47
 }
 for(let i=-4;i<=4;i++)box(p,i%2?rice:color,i*.206,1.46,.634,.2,.235,.043)
 for(const a of [-1,1]){globe(p,a*.74,1.245,.65,.103);box(p,bronze,a*.79,.94,.46,.096,.046,.092)}
 box(p,bulb,0,1.35,.42,1.24,.038,.054)
 glow(p,0,1.25,.52,1.44)
 lamp(p,0,1.18,.46,4.4,2.18)
}
for(let i=-2;i<=2;i++)stall(food,i*1.91,-3.47,[teal,red,cedar,teal,red][i+2])
for(const s of [-1,1]){
 stall(lane,s*3.89,-2.08,teal,-s*.55)
 stall(lane,s*2.64,-4.46,red)
 globe(lane,s*3.25,1.42,-1.15,.164)
 lamp(lane,s*2.75,1.25,-1.25,2,2.6)
}
for(let j=0;j<14;j++)for(let i=-2;i<=2;i++)box(lane,i%2?cedar:oak,i*.81,.18,-.34-j*.53,.79,.04,.51)
function visitor(p,x,z,m){
 const o=group(p,x,.18,z);o.rotation.y=rand()*6;o.scale.y=1.21
 shadow(o,0,.01,0,.68,.54)
 for(const s of [-1,1]){
 rod(o,ink,s*.068,.19,0,.043,.36)
 ball(o,m,s*.14,.49,0,.048,.17)
 }
 ball(o,m,0,.48,0,.135,.235,.115)
 ball(o,oak,0,.81,0,.124,.146)
 ball(o,ink,0,.868,-.016,.132,.107,.134)
 if(rand()>.53)rod(o,rice,0,.982,0,.175,.047)
}
for(let i=-4;i<=4;i++){
 const x=i*1.03
 shadow(food,x,.17,-2.37,.99,.95)
 for(const s of [-1,1])for(const a of [-1,1])rod(food,cedar,x+s*.13,.51,-2.37+a*.13,.034,.68)
 rod(food,i%3?oak:teal,x,.87,-2.37,.254,.107)
 if(i%3)visitor(food,x+.43,-2.04, [ink,red,teal,rice][(i+4)%4])
 if(i%2)visitor(lane,x*.74,-1.88,i>0?rice:teal)
}
const plaque=group(lane,0,1.565,-1.57)
for(const s of [-1,1]){
 box(plaque,cedar,s*1.39,-.53,0,.09,1.74,.1)
 box(plaque,gold,s*1.32,0,.072,.038,1,.052)
}
box(plaque,bronze,0,0,0,2.67,1.025,.127)
const enamel=texture(768,288,()=>{})
enamel.minFilter=T.LinearMipMapNearestFilter
const face=shape(plaque,new T.PlaneGeometry(2.59,.956),new T.MeshBasicMaterial({map:enamel}),0,0,.102)
function paint(value){
 const c=enamel.image.getContext('2d'),g=c.createLinearGradient(0,0,0,288)
 g.addColorStop(0,'#31b4ac');g.addColorStop(.34,'#089896');g.addColorStop(1,'#056361')
 c.fillStyle=g;c.fillRect(0,0,768,288);c.strokeStyle='#ffe4a9';c.lineWidth=6;c.strokeRect(4,4,760,280)
 c.fillStyle='#fff0bc';c.font='bold 264px Arial';c.textAlign='center'
 ;[...value].forEach((ch,i)=>c.fillText(ch,384+(i-(value.length-1)/2)*220,239,213))
 enamel.needsUpdate=true;face.userData.text=value
}
paint(document.querySelector('#letters').value)
// Batch repeated geometry in the local frame of each sliding assembly.
for(const p of [cabinet,...drawers]){
 p.updateWorldMatrix(true,true)
 const inv=p.matrixWorld.clone().invert(), buckets=new Map()
 p.traverse(o=>{
 if(!o.isMesh||o.material.transparent||![cube,tube,sphere].includes(o.geometry))return
 const k=o.material.uuid+o.geometry.uuid
 if(!buckets.has(k))buckets.set(k,[])
 buckets.get(k).push(o)
 })
 for(const items of buckets.values()){
 const batch=new T.InstancedMesh(items[0].geometry,items[0].material,items.length)
 items.forEach((o,i)=>{batch.setMatrixAt(i,inv.clone().multiply(o.matrixWorld));o.removeFromParent()})
 p.add(batch)
 }
}
const target=new T.Vector3(0,4.19,-.35)
let yaw=.52,pitch=.286,distance=35
function draw(){
 const w=host.clientWidth,h=host.clientHeight,a=w/h
 const span=Math.max(13.14,20/a)*distance/35
 Object.assign(camera,{left:-span*a/2,right:span*a/2,top:span/2,bottom:-span/2})
 camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(target)
 camera.lookAt(target);camera.updateProjectionMatrix();renderer.render(world,camera)
}
function resize(){renderer.setSize(host.clientWidth,host.clientHeight,false);draw()}
window.onresize=resize
const ranges=[...document.querySelectorAll('input[type=range]')]
function offsets(values){ranges.forEach((el,i)=>{el.value=values[i];drawers[i].position.z=travel*values[i]/100});draw()}
ranges.forEach((el,i)=>{el.value=initial[i];el.oninput=()=>{drawers[i].position.z=el.value*travel/100;draw()}})
document.querySelector('#resetAll').onclick=()=>offsets(initial)
document.querySelector('#closeAll').onclick=()=>offsets([0,0,0])
document.querySelector('#home').onclick=()=>{yaw=.52;pitch=.286;distance=35;draw()}
document.querySelector('#letters').oninput=e=>{paint(e.target.value);draw()}
let drag=null
host.onpointerdown=e=>{host.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]}
host.onlostpointercapture=()=>drag=null
const clamp=(x,a,b)=>Math.min(b,Math.max(x,a))
host.onpointermove=e=>{
 if(!drag)return
 yaw=drag[2]+(drag[0]-e.clientX)*6.28/host.clientWidth
 pitch=clamp(drag[3]+(e.clientY-drag[1])*2/host.clientHeight,.03,1.4);draw()
}
host.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 yaw+=(e.key==='ArrowRight')*.15-(e.key==='ArrowLeft')*.15
 pitch=clamp(pitch+(e.key==='ArrowUp')*.08-(e.key==='ArrowDown')*.08,.03,1.4);draw()
}
host.onwheel=e=>{e.preventDefault();distance=clamp(distance+e.deltaY*.032,12,70);draw()}
resize()
window.marketLab={inspect(){
 const corners=[-1,1].flatMap(x=>[-1,1].map(y=>face.localToWorld(new T.Vector3(1.295*x,.478*y,0)).project(camera)))
 const xs=corners.map(v=>.5+.5*v.x),ys=corners.map(v=>.5-.5*v.y)
 return {yaw,distance,drawers:drawers.map(p=>p.position.z/travel),cabinetPosition:cabinet.position.toArray(),signText:face.userData.text,signBounds:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]}
}}
