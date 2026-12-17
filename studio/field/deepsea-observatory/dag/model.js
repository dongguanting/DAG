'use strict';
const T=THREE, V=(...a)=>new T.Vector3(...a), {PI,sin,cos,pow,abs,max,min}=Math;
let seed=12038;
function rand(){return (seed=16807*seed%2147483647)/2147483647}
const stage=document.querySelector('main'), renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),
world=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.05,80);
stage.append(renderer.domElement);
if(new URLSearchParams(location.search).has('render'))document.querySelector('nav').hidden=true;
document.querySelector('nav').style.display=document.querySelector('nav').hidden?'none':'flex';
function put(p,obj,x=0,y=0,z=0){p.add(obj);obj.position.set(x,y,z);return obj}
function group(p,...xyz){return put(p,new T.Group,...xyz)}
const exterior=group(world), cabin=group(world), equipment=group(world);
function mat(color,metalness=.3,roughness=.45){return new T.MeshStandardMaterial({color,metalness,roughness})}
function mesh(p,g,m,...xyz){return put(p,new T.Mesh(g,m),...xyz)}
function box(p,m,x,y,z,w,h,d,r=0){
 const n=r?8:1,g=new T.BoxGeometry(w,h,d,n,n,n);
 if(r){
 let a=g.attributes.position,b=g.attributes.normal,ext=V(w/2-r,h/2-r,d/2-r);
 for(let i=0;i<a.count;i++){
 let v=V().fromBufferAttribute(a,i),q=v.clone().clamp(ext.clone().negate(),ext),u=v.sub(q).normalize();
 a.setXYZ(i,...q.addScaledVector(u,r).toArray());b.setXYZ(i,...u.toArray())}
 }
 return mesh(p,g,m,x,y,z)
}
function cyl(p,m,x,y,z,r,h,n=40){return mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z)}
function tube(p,m,points,r,closed=false){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),max(12,points.length*2),r,8,closed),m)
}
const hull=mat(0x28404a,.61,.39),steel=mat(0x83959a,.74,.32),black=mat(0x101d24),ivory=mat(0x93866e,.12,.62),linen=mat(0x756e5d,0,.85),rubber=mat(0x292e2d,.03,.8);
const lamp=new T.MeshBasicMaterial({color:0xffe6ad}),screen=new T.MeshBasicMaterial({color:0x8bdedc});
const glass=new T.MeshPhongMaterial({color:0x1d4045,transparent:true,opacity:.095,depthWrite:false,shininess:65,specular:0x93dcea,side:T.DoubleSide});
glass.forceSinglePass=true;
glass.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float sky=smoothstep(.34,.97,R.y);
 outgoingLight+=vec3(.13,.48,.57)*(sky*.53+edge*.45);
 diffuseColor.a+=.44*edge+sky*.36;
 #include <opaque_fragment>`)
};
// Swept egg canopy. Each panel follows the same surface as its seam rails.
function skin(t,u,s=1){
 const a=sin(t),b=cos(t)*(1-.26*a)*s;
 return V(2.1*b*sin(u),2.61*b*cos(u),3.25*a*s)
}
function sample(a,b,n,f){return Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n))}
function patch(p,m,f,n=24,k=24){
 let verts=[],idx=[];
 for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
 verts.push(...f(i/n,j/k).toArray());let a=j*(n+1)+i;
 if(i*j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,m)
}
const H=PI/2,stations=[-H,-1.01,-.6,-.15,.29,.72,1.13,H];
function rail(path,r){
 tube(exterior,hull,path,r);
 tube(exterior,steel,path.map(v=>v.clone().addScaledVector(V(v.x,v.y,v.z*.44).normalize(),r*.94)),r*.105)
}
for(let [i,t] of stations.entries()){
 if(i>0&&i<7)rail(sample(-H,H,64,u=>skin(t,u)),i%2?.048:.077);
 if(!i)continue;
 for(let j=-4;j<4;j++){
 let m=t<=-.6? hull:glass;
 m.side=m===glass?T.BackSide:T.DoubleSide;
 patch(exterior,m,(a,b)=>skin(stations[i-1]*(1-b)+t*b,(j+a)*PI/8,.994),12,14)
 }
}
for(let j=-4;j<=4;j++)rail(sample(-H,H,84,t=>skin(t,j*PI/8)),j%2?.033:.054);
function rim(t,s,y){return V(2*cos(t)*(1-.26*sin(t))*s,y,3.25*sin(t)*s)}
function band(p,m,profile){
 m.side=T.DoubleSide;
 for(let i=1;i<profile.length;i++){
 const [s,y]=profile[i-1],[r,h]=profile[i];
 patch(p,m,(a,b)=>rim(2*PI*a,s+(r-s)*b,y+(h-y)*b),120,1)
 }
}
band(equipment,hull,[[.001,-.59],[.81,-.59],[.96,-.31],[1.03,-.18],[1.03,-.04],[.99,.02],[.9,.02],[.87,-.06]]);
band(equipment,steel,[[1.031,-.1],[1.031,-.078]]);
band(cabin,ivory,[[.001,-.06],[.87,-.06],[.91,.035]]);
for(let s of [.79,.92])tube(cabin,steel,sample(0,PI*2,119,t=>rim(t,s,s>.9?.035:-.049)).slice(1),.021,true);
for(let i=0;i<48;i++)cyl(equipment,steel,...rim(i*PI/24,.974,.028).toArray(),.029,.02,6);
// Pressure bulkhead, rear service lock and paired life-support flasks
const rear=group(equipment,0,0,-1.77);
function arch(p,m,z,w,h,d){
 let shape=new T.Shape();shape.absellipse(0,0,w,h,0,PI,false,0);shape.closePath();
 return mesh(p,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:48}),m,0,0,z)
}
arch(rear,ivory,0,1.81,2.43,.09);
arch(rear,hull,-.15,1.8,2.36,.15);
for(let i of [-1,1]){
 let lock=group(rear,0,1.07,i>0?.1:-1.52);
 for(let [m,r,z,d] of [[black,.84,-.2,.45],[steel,.76,.04,.09],[hull,.69,.1,.09],[rubber,.38,.15,.06],[steel,.32,.2,.07],[black,.27,.25,.05]]){
 cyl(lock,m,0,0,z*i,r,d,64).rotation.x=H}
 for(let j=0;j<16;j++)cyl(lock,black,.73*sin(j*PI/8),.73*cos(j*PI/8),.1*i,.024,.04,6).rotation.x=H;
 if(i<0)cyl(lock,hull,0,0,.39,.85,.8,64).rotation.x=H;
 let tank=group(rear,i*1.05,.74,-.36);
 cyl(tank,steel,0,0,0,.24,1.24);
 for(let y of [-.47,.47])cyl(tank,hull,0,y,0,.265,.12);
 tube(tank,black,[V(0,.6,0),V(0,.84,0),V(-i*.24,.97,0),V(-i*.39,.98,.41)],.045)
}
// Seat pairs and cockpit
for(let i of [-1,1]){
 let seat=group(cabin,i*.65,0,-.48);
 seat.rotation.y=-i*.11;
 cyl(seat,hull,0,0,0,.37,.13);
 cyl(seat,steel,0,.22,0,.13,.44);
 box(seat,black,0,.42,0,.83,.13,.89,.055);
 box(seat,linen,0,.55,.02,.81,.18,.87,.085);
 box(seat,linen,0,1,-.37,.8,.94,.22,.105).rotation.x=-.14;
 box(seat,black,0,1,-.5,.84,.96,.12,.055).rotation.x=-.14;
 box(seat,linen,0,1.61,-.47,.59,.33,.24,.112);
 for(let j of [-1,1]){
 box(seat,hull,j*.45,.6,0,.075,.38,.41,.03);
 box(seat,ivory,j*.45,.81,.08,.115,.091,.66,.04);
 box(seat,ivory,j*.343,1,-.245,.107,.83,.13,.05).rotation.x=-.14
 }
 if(i===1)tube(cabin,lamp,sample(-1.24,1.24,28,u=>skin(-.56,u,.94).setZ(-1.63)),.029);
 tube(cabin,hull,[V(i*1.2,0,1),V(i*1.2,.54,1.22),V(i*.97,.57,1.33)],.071);
}
for(let i of [-1,1]){
 tube(cabin,steel,[V(i*.44,.013,.22),V(i*.44,.013,.73),V(i*.44,.06,1.03)],.032);
 box(cabin,rubber,i*.63,.03,.75,.49,.065,.64,.03);
 for(let k=0;k<7;k++)box(cabin,steel,i*.63,.07,.53+k*.078,.43,.016,.025);
 tube(cabin,lamp,sample(.17,1.07,38,t=>rim(i>0?t:PI-t,.88,.025)),.016)
}
const desk=group(cabin,0,.6,1.33);
desk.rotation.x=-.09;
box(desk,hull,0,0,0,2.44,.19,.64,.084);
for(let j=-1;j<=1;j++){
 box(desk,black,j*.72,.103,0,.66,.056,.51,.024);
 box(desk,screen,j*.72,.135,.04,.52,.007,.27);
 for(let k=-3;k<=3;k++)box(desk,k===0?lamp:steel,j*.72+k*.077,.14,-.174,.054,.033,.062)
}
for(let i of [-1,1]){
 let leg=group(equipment,i*1.45,-.66,-.59);
 cyl(leg,hull,0,0,0,.22,.84);cyl(leg,steel,0,-.32,0,.35,.14)
}
// Fracture a stepped basalt crown
const stone=mat(0xffffff,.14,.89);stone.vertexColors=true;stone.flatShading=true;
stone.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 p=vViewPosition*95.;
 float fleck=fract(sin(dot(floor(p),vec3(84.2,21.7,39.3)))*715.72);
 diffuseColor.rgb*=.38+.82*fleck;
 `)
};
function boulder(x,y,z,w,h,d,n){
 let g=new T.DodecahedronGeometry(1,n),a=g.attributes.position,c=[];
 let f=rand()*18;
 for(let i=0;i<a.count;i++){
 let u=a.getX(i),v=a.getY(i),q=a.getZ(i);
 let k=1+.094*sin(6*u+f)*cos(9*q+v)+.047*sin(17*u+8*v)*sin(q*17+f)+.023*cos(47*u+f+q*37);
 let r=pow(abs(v),.62)*Math.sign(v);
 a.setXYZ(i,u*w*k,h*(r*k+.16*u)+(n<38?min(0,v)*3:0),q*d*k);
 let fade=min(1,max(.06,(Math.hypot((x+u*w)*1.4,z+q*d)-2)*.69));
 let b=(.015+.026*rand())*fade;c.push(.59*b,.86*b,b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));mesh(world,g,stone,x,y,z)
}
boulder(0,-4.31,0,5.48,3.52,5.64,38);
for(let i=0;i<144;i++){
 let t=rand()*PI*2,r=2+rand()*2.85,w=.18+pow(rand(),3)*1.07;
 let x=r*cos(t),z=r*sin(t);
 boulder(x,-.74-.078*(r-2)**2-w*.68,z,w,w*(.64+.52*rand()),w*(.68+rand()),w>.6?11:4)
}
world.fog=new T.FogExp2(0x08313a,.013);
const bg=mesh(world,new T.SphereGeometry(64,36,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;void main(){
 vec3 d=normalize(v);
 float lum=exp(-4.*length(vec2((gl_FragCoord.x/resolution.x-.55)*.74,gl_FragCoord.y/resolution.y*.57-.68)));
 float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*4358.);
 gl_FragColor=vec4(vec3(.014,.065,.09)+vec3(.105,.47,.49)*lum+grain*.013,1.);
 }`.replace('varying','uniform vec2 resolution; varying'),uniforms:{resolution:{value:new T.Vector2()}}
}));
const ambient=put(world,new T.HemisphereLight(0xa5e7fa,0x213039,.41));
put(world,new T.DirectionalLight(0x83ecff,2.1),-4,6,-5);
put(world,new T.DirectionalLight(0x8dd4f0,.37),5,3,4);
put(world,new T.DirectionalLight(0x94e3ed,.96),2,2,-6);
const lights=[[0,1.91,.46,35],[0,1.1,-1.29,8],[0,.46,1.94,2.4]].map(([x,y,z,n])=>put(cabin,new T.PointLight(0xffcf84,n,3.55),x,y,z));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
lights[0].castShadow=true;
lights[0].shadow.mapSize.set(512,512);
lights[0].shadow.camera.near=.08;
lights[0].shadow.bias=-.001;
lights[0].shadow.normalBias=.018;
for(const part of [cabin,equipment])part.traverse(m=>{if(m.isMesh){m.receiveShadow=true;m.castShadow=m.material!==lamp}});
let yaw,pitch,distance,light;
function reset(){yaw=.586;pitch=.298;distance=14.7}
function draw(){
 camera.position.set(distance*sin(yaw)*cos(pitch),.035+distance*sin(pitch),distance*cos(yaw)*cos(pitch));camera.lookAt(0,.035,0);bg.position.copy(camera.position);
 renderer.render(world,camera)
}
const buttons=[...document.querySelectorAll('button')];
function select(i){
 if(i<2)exterior.visible=i===0;
 if(i===2||i===3){light=i===2?'amber':'ice';lamp.color.set(i===2?0xffe6ac:0x91efff);lights.forEach(l=>l.color.set(i===2?0xffbd68:0x6edcff))}
 if(i===4)reset();
 [exterior.visible,!exterior.visible,light==='amber',light==='ice'].forEach((b,i)=>buttons[i].setAttribute('aria-pressed',b));draw()
}
buttons.forEach((b,i)=>b.onclick=()=>select(i));
function resize(){
 renderer.setPixelRatio(min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;
 camera.fov=29*max(1,.99/camera.aspect);camera.updateProjectionMatrix();
 renderer.getDrawingBufferSize(bg.material.uniforms.resolution.value);draw()
}
let drag;
stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch];stage.focus()};
stage.onpointermove=e=>{if(drag){yaw=drag[2]-(e.clientX-drag[0])*6.28/innerWidth;pitch=min(1.42,max(-.18,drag[3]+(e.clientY-drag[1])*3/innerHeight));draw()}};
stage.onlostpointercapture=stage.onpointerup=()=>drag=null;
stage.onwheel=e=>{e.preventDefault();distance=max(7,min(25,distance*Math.exp(e.deltaY*.001)));draw()};
stage.onkeydown=e=>{if(e.key==='ArrowRight')yaw+=.2;if(e.key==='ArrowLeft')yaw-=.2;draw()};
window.observatory={inspect:()=>({yaw,distance,exteriorVisible:exterior.visible,cabinVisible:cabin.visible,cutaway:!exterior.visible,light,lamp:lamp.color.getHexString(),hull:hull.color.getHexString(),hullRoughness:hull.roughness,glass:glass.color.getHexString(),glassOpacity:glass.opacity,rearPosition:rear.position.toArray()})};
onresize=resize;reset();resize();select(2)
