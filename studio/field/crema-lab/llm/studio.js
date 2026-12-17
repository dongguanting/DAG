const T=THREE, PI=Math.PI, TAU=2*PI, by=id=>document.getElementById(id)
const view=by('viewport'), scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.1,100)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
if(new URLSearchParams(location.search).get('render')==='1')document.body.classList.add('hero')
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.05
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
view.prepend(renderer.domElement)
function resize(){
 const w=view.clientWidth,h=view.clientHeight
 camera.aspect=w/h; camera.updateProjectionMatrix()
 renderer.setSize(w,h)
 fit()
}
function map(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
// A wraparound photographic sweep with alternating black flags and white softboxes.
const env=map(2048,1024,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h)
 ;['#f1efe8','#b8c3cd','#14161c','#4a4946','#ede3d4'].forEach((s,i)=>g.addColorStop(i/4,s))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(const [x,y,a,b,s] of [[10,185,320,460,'#fff'],[330,50,87,630,'#151417'],[415,120,20,610,'#fff'],[523,380,290,410,'#f7f6ed'],[860,160,173,700,'#080913'],[1040,270,70,550,'#e0ebf6'],[1225,160,450,345,'#fff'],[1700,300,130,520,'#090b0f'],[1885,280,60,490,'#ffebcc']]){
  c.fillStyle=s;c.fillRect(x,y,a,b)
 }
})
env.mapping=T.EquirectangularReflectionMapping
scene.environment=env
scene.add(new T.HemisphereLight(0xfff7ec,0xc6cfdd,.64))
const key=new T.DirectionalLight(0xfff1da,2.65)
key.position.set(-6,10,12);key.castShadow=true
Object.assign(key.shadow.camera,{left:-8,right:8,bottom:-8,top:8,near:1,far:35})
key.shadow.mapSize.set(2048,2048)
key.shadow.bias=-.00022;key.shadow.normalBias=.014
scene.add(key)
const rim=new T.DirectionalLight(0xe6eeff,2.15)
rim.position.set(7,5,-5);scene.add(rim)
const mat=(color,metalness=.9,roughness=.25,options={})=>new T.MeshStandardMaterial({color,metalness,roughness,...options})
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function mesh(p,geo,m,x=0,y=0,z=0){
 const a=new T.Mesh(geo,m);a.position.set(x,y,z)
 a.castShadow=a.receiveShadow=!m.transparent;p.add(a);return a
}
function box(p,m,x,y,z,w,h,d){
 return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)
}
function extrude(p,m,s,x,y,z,depth,edge=.015){
 const geom=new T.ExtrudeGeometry(s,{steps:1,depth,bevelEnabled:!!edge,bevelSegments:2,bevelSize:edge,bevelThickness:edge,curveSegments:16})
 return mesh(p,geom,m,x,y,z)
}
function rounded(w,h,r){
 const s=new T.Shape(),a=w/2,b=h/2
 s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r)
 s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b)
 s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r)
 s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s
}
function shadow(p,x,y,z,w,h,alpha){
 const t=map(256,256,c=>{
  const g=c.createRadialGradient(128,128,0,128,128,128)
  g.addColorStop(0,'#150f09');g.addColorStop(.55,'#160d0866');g.addColorStop(1,'#160d0800')
  c.fillStyle=g;c.fillRect(0,0,256,256)
 })
 const a=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,opacity:alpha,depthWrite:false}),x,y,z)
 a.userData.exclude=true;return a
}
const root=group(scene), model=group(root)
root.rotation.order='YXZ'
const orbit={x:0,y:0,z:0,zoom:1,base:24}
new ResizeObserver(resize).observe(view)
resize()
function fit(){
 const mobileMargin=window.innerWidth<=730?1.095:1
 camera.position.z=orbit.base*mobileMargin/Math.min(1,camera.aspect)/orbit.zoom
 root.rotation.set(orbit.x,orbit.y,orbit.z)
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
function zoom(factor){orbit.zoom=clamp(orbit.zoom*factor,.5,2.75);fit()}
const active=new Map(),canvas=renderer.domElement
let moved=false,initial=null
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 active.set(e.pointerId,[e.clientX,e.clientY]);moved=active.size>1;initial=[e.clientX,e.clientY]
}
const distance=()=>{const [a,b]=active.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
canvas.onpointermove=e=>{
 if(!active.has(e.pointerId))return
 const [x,y]=active.get(e.pointerId),a=e.clientX,b=e.clientY
 if(Math.hypot(a-initial[0],b-initial[1])>4)moved=true
 if(active.size===1){
  orbit.y+=(a-x)*.008;orbit.x=clamp(orbit.x+(b-y)*.008,-1.54,1.54)
  active.set(e.pointerId,[a,b]);fit()
 }else{
  const old=distance();active.set(e.pointerId,[a,b]);zoom(distance()/Math.max(old,1))
 }
}
canvas.onpointerup=e=>{
 active.delete(e.pointerId)
 if(moved)return
 const r=canvas.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
 for(const hit of ray.intersectObject(model,true)){
  let a=hit.object,cb,visible=true
  while(a){visible=visible&&a.visible;cb=cb||a.userData.click;a=a.parent}
  if(visible&&cb){cb();break}
 }
}
canvas.onpointercancel=e=>active.delete(e.pointerId)
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001))}
// Stream triangles in chunks so that densely bevelled meshes can still be downloaded.
function saveOBJ(name){
 const chunks=['# '+name+'\n'],point=new T.Vector3()
 let block='',offset=1,part=0
 model.updateWorldMatrix(true,true)
 model.traverseVisible(a=>{
  if(!a.isMesh||a.userData.exclude)return
  const geo=a.geometry,pos=geo.attributes.position,index=geo.index
  block+='o '+(a.name||'piece')+'_'+(++part)+'\n'
  for(let i=0;i<pos.count;i++){
   point.fromBufferAttribute(pos,i).applyMatrix4(a.matrixWorld)
   block+='v '+point.x.toFixed(5)+' '+point.y.toFixed(5)+' '+point.z.toFixed(5)+'\n'
   if(block.length>200000){chunks.push(block);block=''}
  }
  const at=i=>offset+(index?index.getX(i):i)
  for(let i=0;i<(index?index.count:pos.count);i+=3){
   block+='f '+at(i)+' '+at(i+1)+' '+at(i+2)+'\n'
   if(block.length>200000){chunks.push(block);block=''}
  }
  offset+=pos.count
 })
 chunks.push(block)
 const url=URL.createObjectURL(new Blob(chunks,{type:'text/plain'})),link=document.createElement('a')
 link.href=url;link.download=name+'.obj';link.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
by('plus').onclick=()=>zoom(1.18)
by('minus').onclick=()=>zoom(1/1.18)
by('export').onclick=()=>saveOBJ(document.title.split(' | ')[0].replaceAll(' ','-'))
