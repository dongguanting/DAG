'use strict';
const T=THREE, V=(...a)=>new T.Vector3(...a), {PI,sin,cos,pow,abs,max,min}=Math;
let seed=12038;
function rand(){return (seed=16807*seed%2147483647)/2147483647}
const clock={value:0};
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
 s.uniforms.time=clock;s.fragmentShader='uniform float time;\n'+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float sky=smoothstep(.13,.96,R.y);
 float wave=sin(13.*R.x+6.*R.z+time*.5+sin(R.z*16.+time*.3));
 sky*=.88+.12*wave;
 outgoingLight+=vec3(.21,.62,.71)*pow(max(0.,dot(R,normalize(vec3(.2,1.,-.32)))),14.)*(.78+.22*wave);

 outgoingLight+=vec3(.13,.48,.57)*(sky*.53+edge*.45);
 diffuseColor.a+=.44*edge+sky*.39;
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
const panels=[];
const desk=group(cabin,0,.6,1.33);
desk.rotation.x=-.32;
box(desk,hull,0,0,0,2.44,.19,.64,.084);
for(let j=-1;j<=1;j++){
 box(desk,black,j*.72,.103,0,.66,.056,.51,.024);
 display(j);
 for(let side of [-1,1]){
 cyl(desk,steel,j*.72+.298*side,.15,.04,.023,.045,18);
 cyl(desk,lamp,j*.72+.298*side,.176,.04,.014,.009,18)
 }
 for(let k=-3;k<=3;k++)box(desk,k===0?lamp:steel,j*.72+k*.077,.14,-.174,.054,.033,.062)
}
for(let i of [-1,1]){
 let leg=group(equipment,i*1.45,-.66,-.59);
 cyl(leg,hull,0,0,0,.22,.84);cyl(leg,steel,0,-.32,0,.35,.14)
}
// Fracture a stepped basalt crown
const stone=mat(0xffffff,.14,.89);stone.vertexColors=true;stone.flatShading=true;
stone.onBeforeCompile=s=>{
 s.uniforms.time=clock;
 s.vertexShader='varying vec3 pt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npt=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader='uniform float time; varying vec3 pt;\n'+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 p=pt*95.;
 float fleck=fract(sin(dot(floor(p),vec3(84.2,21.7,39.3)))*715.72);
 vec2 q=pt.xz*3.+pt.y*.95;
 float a=sin(q.x+.6*sin(q.y+time*.4))+cos(q.y*.81+sin(q.x*.7+time*.25))+sin(dot(q,vec2(.8,.6))+time*.45);
 float focus=.14/(.14+abs(a));
 diffuseColor.rgb*=(.32+1.2*fleck)*(.68+focus*1.8)*vec3(.71,1.,1.16);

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
world.fog=new T.FogExp2(0x072331,.015);
const bg=mesh(world,new T.SphereGeometry(64,36,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;void main(){
 vec3 d=normalize(v);
 vec2 uv=gl_FragCoord.xy/resolution;
 vec2 q=(uv-.5)*vec2(resolution.x/resolution.y,1.);
 float lum=exp(-2.35*length(vec2((q.x-.17)*.64,q.y-.69)));
 float beam=0.;
 for(int i=0;i<6;i++){
 float t=float(i);
 float u=(q.x-.24+.075*d.x)/(1.52-q.y+.06*t);
 float w=u*(23.+16.*t)+t*14.+time*.09+sin(12.*u+time*.11+t);
 beam+=pow(.5+.5*cos(w),6.)*.11;
 }
 float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*4358.);
 vec3 col=vec3(.006,.038,.073)+vec3(.08,.66,.74)*lum*(.75+beam)+grain*.017;
 gl_FragColor=vec4(col,1.);
 }`.replace('varying','uniform float time; uniform vec2 resolution; varying'),uniforms:{time:clock,resolution:{value:new T.Vector2()}}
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
function display(j){
 const c=document.createElement('canvas');c.width=512;c.height=264;
 const map=new T.CanvasTexture(c);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 const panel=mesh(desk,new T.PlaneGeometry(.52,.27),new T.MeshBasicMaterial({map}),j*.72,.14,.04);
 panel.rotation.order='YXZ';panel.rotation.set(-H,PI,0);
 panels.push({j,map,panel,ctx:c.getContext('2d')})
}
let scan=0;
function instruments(t){
 for(let {j,map,ctx:c} of panels){
 c.fillStyle='#05202a';c.fillRect(0,0,512,264);
 c.strokeStyle='#164651';c.lineWidth=1;
 for(let x=0;x<512;x+=24)c.strokeRect(x,0,24,264);
 for(let y=0;y<264;y+=24)c.strokeRect(0,y,512,24);
 const label=(s,x,y,size,color='#adffec')=>{c.fillStyle=color;c.font='bold '+size+'px monospace';c.fillText(s,x,y)};
 label(['03   HYDROPHONE','02   SONAR','01   WATER'][j+1],18,34,23);
 c.strokeStyle='#67efe9';c.lineWidth=3;
 if(!j){
 for(let r of [36,70,104]){c.beginPath();c.arc(246,142,r,0,2*PI);c.stroke()}
 c.beginPath();c.moveTo(246,142);c.lineTo(246+104*cos(t),142+104*sin(t));c.stroke();
 for(let i=1;i<10;i++){c.fillStyle='#ffcd7a';c.fillRect(246+(23+sin(t*.3+i)*32)/(1<<scan),142+(-56+i*6)/(1<<scan),6,6)}
 label([50,100,200][scan]+' m',366,232,28);
 }else if(j>0){
 label('186.0 m',20,117,69);label((8.2+.1*sin(t*.3)).toFixed(2)+' °C',24,184,40);label('SALINITY    34.8 PSU',22,237,26)
 }else{
 for(let x=16;x<500;x+=7){let h=8+Math.abs(sin(x*.04+t)*sin(x*.34-t*.8))*68;c.fillStyle='#70e8e3';c.fillRect(x,136-h,4,2*h)}
 label('CHANNEL  04     48 kHz',16,244,25)
 }
 map.needsUpdate=true
 }
}
// Plankton and soft suspended sediment
const dustGeometry=new T.BufferGeometry(),particles=[];
for(let i=0;i<3300;i++)particles.push(rand()*32-16,rand()*17-8,rand()*32-16);
dustGeometry.setAttribute('position',new T.Float32BufferAttribute(particles,3));
put(world,new T.Points(dustGeometry,new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:clock},
 vertexShader:`uniform float time; varying float alpha;
 void main(){vec3 p=position;
 p.x+=.34*sin(time*.27+p.z);p.y+=.48*sin(time*.16+p.x);p.z+=.24*cos(time*.21+p.y);
 vec4 v=modelViewMatrix*vec4(p,1.);
 float s=fract(position.x*16.43);
 gl_Position=projectionMatrix*v;gl_PointSize=clamp((9.+35.*s*s)/max(.1,-v.z),1.,19.);
 alpha=smoothstep(1.,5.,-v.z)*(1.-smoothstep(9.,24.,-v.z))*(.13+.46*pow(s,5.))*(.78+.22*sin(time+p.y*5.));}`,
 fragmentShader:`varying float alpha;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.56,.96,1.,alpha*(1.-smoothstep(.04,.49,r)));}`
})));
const shoal=[];
const fishMat=new T.MeshPhongMaterial({color:0x124359,emissive:0x061f2d,side:T.DoubleSide});
for(let i=0;i<39;i++){
 const f=group(world),s=.12+rand()*.15;
 f.scale.setScalar(s);f.userData={x:rand()*6,y:rand()*1.4,z:rand()*3};
 mesh(f,new T.SphereGeometry(1,12,8),fishMat).scale.set(1,.28,.2);
 patch(f,fishMat,(u,v)=>V(.76+u*.66-.24*u*sin(v*PI),(v-.5)*(.14+u*.81),.08*u),5,5);
 shoal.push(f)
}
const ray=group(world),wings=[];
const velvet=new T.MeshPhongMaterial({color:0x09324a,emissive:0x04192b,side:T.DoubleSide});
mesh(ray,new T.SphereGeometry(1,32,16),velvet).scale.set(.32,.153,.72);
tube(ray,velvet,[V(0,0,-.42),V(.04,-.05,-1.04),V(.29,.05,-2.26)],.018);
for(let k of [-1,1]){
 tube(ray,velvet,[V(k*.19,0,.37),V(k*.175,.04,.67),V(k*.23,.086,.84)],.054);
 const wing=patch(ray,velvet,(u,v)=>V(k*u*1.52,.1*sin(v*PI)*(1-u),.6-.83*u-(1-v)*1.32*(1-u)**1.6),32,18);
 wings.push([wing.geometry,wing.geometry.attributes.position.array.slice()])
}
function ocean(t){
 ray.position.set(-5.44+.67*sin(t*.18),.79+.27*sin(t*.41),-.55+1.47*cos(t*.18));
 ray.rotation.set(.16,-.43+.55*sin(.18*t),-.24);
 for(let [g,base] of wings){
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){let a=abs(p.getX(i));p.setY(i,base[i*3+1]+.35*a*a*sin(t*1.14-a*.98+p.getZ(i)*.45))}
 p.needsUpdate=true;g.computeVertexNormals()
 }
 shoal.forEach((f,i)=>{
 let {x,y,z}=f.userData;
 if(i<10){f.position.set(-4.6+x+2.2*sin(t*.22),1.25+y+.18*sin(i+t),6.8+z); f.rotation.y=PI+.37*sin(t*.22)+.12*sin(i+4*t);return}
 f.position.set(1.1+x+1.35*cos(t*.22),y+.23*sin(t*.64+i)+.82,-6.3+z+1.75*sin(t*.22));
 f.rotation.y=1.57-t*.22+.17*sin(i+4*t);f.rotation.z=.11*sin(i+t)
 })
}
let yaw,pitch,distance,light,view=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,zoom=1;
const buttons=[...document.querySelectorAll('button')],hint=document.querySelector('aside');
if(document.querySelector('nav').hidden)document.querySelectorAll('header,aside').forEach(n=>n.hidden=true);
function reset(){yaw=view===2?0:.586;pitch=view===2?-.225:.298;distance=14.7;zoom=1}
function draw(){
 const a=camera.aspect;
 if(view===2){
 camera.position.set(0,1.53,-.58);camera.lookAt(sin(yaw)*cos(pitch),1.53+sin(pitch),-.58+cos(yaw)*cos(pitch));
 camera.fov=min(114,(a<1?89:65)*zoom)
 }else{
 camera.fov=360/PI*Math.atan(Math.tan(29*PI/360)*max(1,.99/a));
 camera.position.set(distance*sin(yaw)*cos(pitch),.035+distance*sin(pitch),distance*cos(yaw)*cos(pitch));camera.lookAt(0,.035,0)
 }
 camera.updateProjectionMatrix();bg.position.copy(camera.position);
 renderer.render(world,camera)
}
function select(i){
 if(i<3){let change=(view===2)!==(i===2);view=i;exterior.visible=i!==1;if(change)reset();
 hint.textContent=i===2?'DRAG TO LOOK · TAP SONAR TO CHANGE RANGE':'DRAG TO ORBIT · SCROLL TO ZOOM'}
 if(i===3||i===4){light=i===3?'amber':'ice';lamp.color.set(i===3?0xffe6ac:0x91efff);lights.forEach(l=>l.color.set(i===3?0xffbd68:0x6edcff))}
 if(i===5)reset();
 if(i===6)paused=!paused;
 buttons[6].textContent=paused?'Resume motion':'Pause motion';
 [view===0,view===1,view===2,light==='amber',light==='ice'].forEach((b,i)=>buttons[i].setAttribute('aria-pressed',b));draw()
}
buttons.forEach((b,i)=>b.onclick=()=>select(i));
function resize(){
 renderer.setPixelRatio(min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;
 renderer.getDrawingBufferSize(bg.material.uniforms.resolution.value);draw()
}
let drag;
stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch];stage.focus()};
stage.onpointermove=e=>{if(drag){yaw=drag[2]+(e.clientX-drag[0])*(view===2?3:-6.28)/innerWidth;pitch=min(1.42,max(view===2?-1.35:-.18,drag[3]+(e.clientY-drag[1])*3/innerHeight));draw()}};
stage.onlostpointercapture=()=>drag=null;
stage.onpointerup=e=>{
 if(view===2&&drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){
 const pick=new T.Raycaster();pick.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},camera);
 if(pick.intersectObject(panels[1].panel).length){scan=(scan+1)%3;instruments(clock.value);draw()}
 }
 drag=null
};
stage.onwheel=e=>{e.preventDefault();if(view===2)zoom=min(1.35,max(.48,zoom*Math.exp(e.deltaY*.001)));else distance=max(7,min(25,distance*Math.exp(e.deltaY*.001)));draw()};
stage.onkeydown=e=>{if(e.key==='ArrowRight')yaw+=view===2?-.2:.2;if(e.key==='ArrowLeft')yaw+=view===2?.2:-.2;draw()};
window.observatory={inspect:()=>({view,paused,sonarRange:[50,100,200][scan],yaw,distance,exteriorVisible:exterior.visible,cabinVisible:cabin.visible,cutaway:!exterior.visible,light,lamp:lamp.color.getHexString(),hull:hull.color.getHexString(),hullRoughness:hull.roughness,glass:glass.color.getHexString(),glassOpacity:glass.opacity,rearPosition:rear.position.toArray()})};
onresize=resize;reset();instruments(0);ocean(0);resize();select(3);
let last=0,refresh=0;
function animate(now){
 requestAnimationFrame(animate);
 if(now-last<32)return;
 const dt=min(.12,(now-last)/1000);last=now;
 if(paused||document.hidden)return;
 clock.value+=dt;ocean(clock.value);
 if(view===2&&now-refresh>85){refresh=now;instruments(clock.value)}
 draw()
}
requestAnimationFrame(animate)
