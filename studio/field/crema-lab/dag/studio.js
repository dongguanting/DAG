'use strict'
const T=THREE, PI=Math.PI, TAU=2*PI, sin=Math.sin, cos=Math.cos, V=T.Vector3
const $=s=>document.querySelector(s), el=(tag,p,atts={})=>Object.assign(p.appendChild(document.createElement(tag)),atts)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(18,1,.2,200)
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
const canvas=renderer.domElement
document.body.prepend(canvas)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.07
const renderOnly=new URLSearchParams(location.search).get('render')==='1'
if(renderOnly)document.body.classList.add('hero')
function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>add(p,new T.Group(),...a), model=group(scene)
const parts=[],packets=[]
function part(name,description,...delta){
 const p=group(model); p.name=name; p.userData={description,delta:new V(...delta)}; parts.push(p);return p
}
const mat=(color,metalness=.95,roughness=.2,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra})
function mesh(p,g,m,...a){let o=add(p,new T.Mesh(g,m),...a);o.castShadow=o.receiveShadow=!m.transparent;return o}
const box=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)
function lathe(p,m,x,y,z,path,n=96){
 let g=new T.LatheGeometry(path.map(([r,h])=>new T.Vector2(r,h)),n);g.rotateX(PI/2)
 return mesh(p,g,m,x,y,z)
}
function ring(p,m,x,y,z,r,R,d,b=.008,n=96){
 b=Math.min(b,d*.44,(R-r)*.44);let k=d/2
 return lathe(p,m,x,y,z,[[r+b,-k],[R-b,-k],[R,-k+b],[R,k-b],[R-b,k],[r+b,k],[r,k-b],[r,-k+b],[r+b,-k]],n)
}
function disc(p,m,x,y,z,R,d,b=.008,n=64){
 b=Math.min(b,d*.46,R*.44);let k=d/2
 return lathe(p,m,x,y,z,[[0,-k],[R-b,-k],[R,-k+b],[R,k-b],[R-b,k],[0,k]],n)
}
function bead(p,m,x,y,z,r,h=r,d=r,n=24){let o=mesh(p,new T.SphereGeometry(1,n,Math.ceil(n*.6)),m,x,y,z);o.scale.set(r,h,d);return o}
function wire(p,m,points,r,n=48,t=12){
 let path=new T.CatmullRomCurve3(points.map(a=>new V(...a)))
 return mesh(p,new T.TubeGeometry(path,n,r,t),m)
}
function polygon(a,path=new T.Shape()){
 a.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();return path
}
function extrude(p,m,s,x,y,z,d,b=.01,c=5,segments=2){
 b=Math.min(b,d*.44)
 return mesh(p,new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:segments,curveSegments:c}),m,x,y,z-d/2+b)
}
function paint(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex
}
const circle=(p,m,x,y,z,r,n=96)=>mesh(p,new T.CircleGeometry(r,n),m,x,y,z)
const shade=paint(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#000');g.addColorStop(.6,'#0009');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)})
function shadow(p,x,y,z,w,h=w,a=.8){
 let o=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:a}),x,y,z)
 o.renderOrder=-2;return o
}
// Combine the stationary surfaces of each assembly while keeping articulated elements independent.
function batch(p){
 p.updateWorldMatrix(true,true)
 let inv=p.matrixWorld.clone().invert(), sets=new Map()
 p.traverse(o=>{
 if(!o.isMesh||o.material.transparent||o.userData.dynamic)return
 for(let q=o.parent;q!==p;q=q.parent)if(q.userData.dynamic)return
 if(!sets.has(o.material))sets.set(o.material,[])
 sets.get(o.material).push(o)
 })
 for(let [m,objects] of sets){
 if(objects.length<2)continue
 let g=new T.BufferGeometry(),offset=0,idx=[],data={position:[],normal:[],uv:[]}
 for(let o of objects){
 let geo=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 for(let k in data) data[k].push(geo.attributes[k].array)
 if(geo.index){for(let i of geo.index.array)idx.push(i+offset)}
 else for(let i=0;i<geo.attributes.position.count;i++)idx.push(i+offset)
 offset+=geo.attributes.position.count;o.removeFromParent()
 }
 for(let k in data){let a=new Float32Array(offset*(k==='uv'?2:3)),i=0;for(let b of data[k]){a.set(b,i);i+=b.length}
 g.setAttribute(k,new T.BufferAttribute(a,k==='uv'?2:3))}
 g.setIndex(idx);mesh(p,g,m)
 }
}
function moving(p,...a){let o=group(p,...a);o.userData.dynamic=true;return o}
function studio(warm=false){
 // A procedural HDR cyclorama with hard flags and luminous strip boxes
 let W=768,H=384,data=new Float32Array(W*H*4)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 let a=i/W,b=j/H,k=4*(i+j*W)
 let v=.022+.16*b+.10*Math.cos(9*a)**2
 if(warm)v*=.75
 if(b<.36)v=.015+.65*(.36-b)
 for(let [l,r,d,u,s] of [[.025,.194,.28,.89,4],[.205,.223,.37,.86,3],[.29,.414,.5,.91,6],[.42,.43,.44,.79,2],[.53,.665,.245,.88,3.8],[.67,.688,.21,.8,6],[.73,.81,.5,.78,.95],[.87,.955,.38,.95,7],[.08,.88,.913,.974,4],[.305,.73,.12,.26,1.6]]){
 if(a>l&&a<r&&b>d&&b<u)v+=s*(.18+.82*(b-d)/(u-d))*(.32+.68*(a-l)/(r-l))
 }
 if(warm && ((a>.54&&a<.583)||(a>.121&&a<.157)||(a>.31&&a<.354)))v*=.085
 data.set([v*(warm?1:.85),v*(warm?.98:.93),v*(warm?.93:1.09),1],k)
 }
 let env=new T.DataTexture(data,W,H,T.RGBAFormat,T.FloatType)
 env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;scene.environment=env
 let main=add(scene,new T.DirectionalLight(0xfff7ed,2.25),-5,8,10)
 main.castShadow=true;main.shadow.mapSize.set(2048,2048);Object.assign(main.shadow.camera,{top:5,bottom:-5,left:-5,right:5,near:1,far:26});main.shadow.normalBias=.005;main.shadow.bias=-.00016;main.shadow.radius=3
 add(scene,new T.DirectionalLight(0xc7dcff,.85),5,4,-3)
}
function obj(){
 let lines=['# '+document.title+'  /  visual study\n'],base=1,v=new V()
 model.updateMatrixWorld(true)
 model.traverseVisible(o=>{
 if(!o.isMesh||o.renderOrder<0||o.userData.effect)return
 let g=o.geometry,a=g.attributes.position,index=g.index
 lines.push('o '+(o.name||'surface')+'_'+o.id+'\n')
 for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);lines.push('v '+v.x.toFixed(6)+' '+v.y.toFixed(6)+' '+v.z.toFixed(6)+'\n')}
 for(let i=0;i<(index?index.count:a.count);i+=3)lines.push('f '+(base+(index?index.getX(i):i))+' '+(base+(index?index.getX(i+1):i+1))+' '+(base+(index?index.getX(i+2):i+2))+'\n')
 base+=a.count
 })
 let a=document.createElement('a');a.download=document.title.replace(/ /g,'-')+'.obj';a.href=URL.createObjectURL(new Blob([lines.join('')],{type:'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
}
function run(options){
 let {yaw,pitch,distance}=options,zoom=1,explode=0,spread=0,isolated=false,active=null
 let hit=new T.Raycaster(),pointers=new Map(),drag=0,last=performance.now(),target=new V()
 const label=$('#selected'),select=$('#parts'),slider=$('#explode')
 for(let p of parts){batch(p);el('option',select,{textContent:p.name,value:p.name})}
 function choose(p){
 active=p;select.value=p?.name||'';if(!p)isolated=false
 label.textContent=p?p.userData.description:options.tip
 $('#isolate').disabled=!p;$('#isolate').textContent=isolated?'Show all':'Isolate'
 for(let q of parts)q.visible=!isolated||q===p
 }
 function setSpread(x){explode=x;slider.value=x*100}
 function home(){
 yaw=options.yaw;pitch=options.pitch;zoom=1;spread=0;setSpread(0);choose(null);options.reset()
 }
 slider.oninput=()=>setSpread(slider.value/100)
 $('#toggle').onclick=()=>setSpread(explode>.5?0:1)
 select.onchange=()=>choose(parts.find(p=>p.name===select.value))
 $('#isolate').onclick=()=>{isolated=!isolated;choose(active)}
 $('#reset').onclick=home;$('#export').onclick=obj
 function dolly(f){zoom=T.MathUtils.clamp(zoom*f,.48,4.5)}
 $('#in').onclick=()=>dolly(1.2);$('#out').onclick=()=>dolly(1/1.2)
 canvas.onwheel=e=>{e.preventDefault();dolly(Math.exp(-e.deltaY*.0012))}
 const point=e=>new T.Vector2(e.clientX,e.clientY)
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e));drag=pointers.size>1?10:0}
 canvas.onpointermove=e=>{
 let a=pointers.get(e.pointerId);if(!a)return
 let b=point(e);drag+=a.distanceTo(b)
 if(pointers.size===2){let c=[...pointers.values()].find(v=>v!==a);dolly(b.distanceTo(c)/Math.max(1,a.distanceTo(c)))}
 else{yaw-=(b.x-a.x)*.008;pitch=T.MathUtils.clamp(pitch+(b.y-a.y)*.008,-1.54,1.54)}
 pointers.set(e.pointerId,b)
 }
 canvas.onpointercancel=e=>pointers.delete(e.pointerId)
 canvas.onpointerup=e=>{
 pointers.delete(e.pointerId);if(drag>5)return
 hit.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera)
 let o=hit.intersectObjects(parts.filter(p=>p.visible),true).find(i=>!i.object.material.transparent)?.object
 if(!o){choose(null);return}
 let q=o;while(q&&q.parent!==model)q=q.parent
 if(!options.click?.(o,q))choose(q)
 }
 function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(2,Math.max(1.25,devicePixelRatio)));renderer.setSize(innerWidth,innerHeight)
 }
 window.addEventListener('resize',resize);resize()
 let api={reset:home,inspect:()=>({...options.inspect(),yaw,pitch,zoom,explode:spread,selected:active?.name||null,isolated}),explode:setSpread,choose:n=>choose(parts.find(p=>p.name===n)),exportOBJ:obj,view:(y,p)=>{yaw=y;pitch=p},...options.api}
 window.lab=api;home()
 function frame(now){
 let dt=Math.max(0,(now-last)/1000);last=now
 spread+=(explode-spread)*(1-Math.exp(-dt*8));if(Math.abs(explode-spread)<.0005)spread=explode
 for(let p of parts)p.position.copy(p.userData.delta).multiplyScalar(spread)
 let ratio=camera.aspect,compact=!renderOnly&&(innerWidth<900||ratio<1.35)
 let dist=distance*(1+spread*options.extension)/zoom*Math.max(1,(options.width||1.2)/ratio,compact?1.52:1)
 target.set(0,0,0)
 if(isolated)target.copy(active.position).add(active.userData.center||new V())
 camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(dist).add(target)
 camera.lookAt(target);camera.rotateZ(options.roll||0)
 camera.setViewOffset(innerWidth,innerHeight,renderOnly||compact?0:-Math.min(innerWidth*.089,Math.max(0,innerHeight*.49-innerWidth*.22)),compact?innerHeight*.06:0,innerWidth,innerHeight)
 options.tick(dt,spread,isolated)
 renderer.render(scene,camera);requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
