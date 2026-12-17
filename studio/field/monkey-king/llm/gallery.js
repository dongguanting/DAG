const dom=id=>document.getElementById(id),stage=dom('stage'),renderer=new T.WebGLRenderer({canvas:stage,alpha:true,antialias:true,preserveDrawingBuffer:true})
const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.05,80)
scene.add(sculpture)
let env=tex(512,(c,n)=>{
 c.fillStyle='#544439';c.fillRect(0,0,n,n)
 for(let [x,y,w,h,col] of [[.14,.42,.29,.19,'#fffdea'],[.43,.29,.081,.33,'white'],[.73,.484,.14,.27,'#d6ecff'],[0,.19,1,.1,'#c4bbab']]){
 c.fillStyle=col;c.fillRect(n*x,n*y,n*w,n*h)
 }
})
env.mapping=T.EquirectangularReflectionMapping;scene.environment=env
scene.add(new T.HemisphereLight(0xffe6c5,0xab5b38,.61))
function lamp(x,y,z,color,power){
 const o=new T.DirectionalLight(color,power);o.position.set(x,y,z);scene.add(o)
}
lamp(-4,7,5,0xffebd5,2.035);lamp(5,2,4,0xd3ecff,1);lamp(3,5,-5,0xffdd9a,3.4);lamp(-6,2,-3,0x71efff,2.1)
let shadow=new T.Mesh(new T.PlaneGeometry(7,4.7),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(256,(c,n)=>{
 let g=c.createRadialGradient(128,128,0,128,128,128)
 g.addColorStop(0,'#000f');g.addColorStop(.425,'#000b');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,n,n)
})}))
shadow.rotation.x=-PI/2;scene.add(shadow)
let yaw,pitch,zoom,partName,clay,target,span
const clayMat=paint(0xd9b899,0,.63,{side:T.DoubleSide})
let selector=dom('part')
Object.keys(groups).forEach(k=>selector.add(new Option(k,k)))
if(new URLSearchParams(location.search).get('render')==='1')document.body.classList.add('clean')
function draw(){
 let w=innerWidth,h=innerHeight,aspect=w/h
 let scale=span/zoom
 if(partName==='All')scale=max(8.39,(abs(sin(yaw))*2.1+9.42)/aspect)/zoom
 else scale=max(span,span/aspect)/zoom
 camera.left=-scale*aspect/2;camera.right=-camera.left;camera.top=scale/2;camera.bottom=-scale/2
 camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(24).add(target)
 camera.lookAt(target);camera.updateProjectionMatrix()
 renderer.render(scene,camera)
}
function select(value){
 partName=value;selector.value=value;zoom=1
 shadow.visible=value==='All'
 for(let name in groups)groups[name].visible=value==='All'||value===name
 if(value==='All'){target=V(0,3.95,0);span=8.17}
 else{
 let box=new T.Box3().setFromObject(groups[value])
 target=box.getCenter(V());span=1.16*max(...box.getSize(V()).toArray())
 }
 draw()
}
function material(flag){
 clay=flag;dom('clay').setAttribute('aria-pressed',String(flag))
 sculpture.traverse(o=>{if(o.isMesh){o.original??=o.material;o.material=flag?clayMat:o.original}})
}
function reset(){yaw=.157;pitch=.055;material(false);select('All')}
function resize(){
 renderer.setPixelRatio(min(2,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false);draw()
}
window.lab={inspect:()=>({yaw,pitch,zoom,part:partName,clay,parts:Object.keys(groups),triangles:renderer.info.render.triangles}),reset}
selector.onchange=()=>select(selector.value)
dom('clay').onclick=()=>{material(!clay);draw()}
dom('reset').onclick=reset
document.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{yaw=b.dataset.angle*PI/180;pitch=.035;draw()})
let points=new Map()
stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY])}
stage.onpointerup=stage.onpointercancel=e=>points.delete(e.pointerId)
let clampZoom=z=>max(.65,min(z,5))
stage.onpointermove=e=>{
 let p=points.get(e.pointerId);if(!p)return
 let x=e.clientX,y=e.clientY
 if(points.size===1){yaw-=(x-p[0])*.009;pitch=max(-1.48,min(1.48,pitch+(y-p[1])*.009))}
 else{
 let [a,b]=[...points.values()].find(v=>p!==v)
 zoom=clampZoom(zoom*Math.hypot(a-x,b-y)/max(.1,Math.hypot(a-p[0],b-p[1])))
 }
 points.set(e.pointerId,[x,y]);draw()
}
stage.onwheel=e=>{e.preventDefault();zoom=clampZoom(zoom*exp(-e.deltaY*.001));draw()}
dom('export').onclick=()=>{
 const chunks=['# Sun Wukong\n'];let i=1
 sculpture.updateMatrixWorld()
 for(let name in groups){
 if(!groups[name].visible)continue
 chunks.push('g '+name.replaceAll(' ','_')+'\n')
 let str=''
 groups[name].traverse(o=>{
 if(!o.isMesh)return
 let p=o.geometry.attributes.position,idx=o.geometry.index.array
 for(let j=0;j<p.count;j++){
 let v=V().fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld)
 str+='v '+v.toArray().map(v=>v.toFixed(6)).join(' ')+'\n'
 }
 for(let j=0;j<idx.length;j+=3)str+='f '+(i+idx[j])+' '+(i+idx[j+1])+' '+(i+idx[j+2])+'\n'
 i+=p.count
 if(str.length>250000){chunks.push(str);str=''}
 })
 chunks.push(str)
 }
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:'text/plain'}));a.download='Wukong-'+partName+'.obj';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
reset();resize();window.onresize=resize
