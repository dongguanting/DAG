'use strict'
const T=THREE,V=T.Vector3,$=id=>document.getElementById(id),pi=Math.PI,tau=2*pi,{sin,cos,atan2,hypot}=Math
let seed=100,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const scene=new T.Scene,cam=new T.OrthographicCamera(-1,1,1,-1,.1,130),renderer=new T.WebGLRenderer({canvas:$('view'),alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
let W,H,k
function sky(){
seed=99
const c=$('sky'),g=c.getContext('2d');c.width=W;c.height=H;g.scale(Math.max(W/1280,H/920),H/720)
function grad(y,h,a,b){let l=g.createLinearGradient(0,y,0,h);l.addColorStop(0,a);l.addColorStop(1,b);return l}
g.fillStyle=grad(0,620,'#ffe6c6','#fff4e6');g.fillRect(0,0,1280,720)
for(let i=0;i<6;i++){
g.fillStyle=grad(390+i*33,690,['#f4dfce','#e5cfc8','#d7bec0','#b9adbd','#8988aa','#585f90'][i],'#cfc0cb')
g.beginPath();g.moveTo(0,720)
let a=rand()*12,b=0
for(let x=0;x<=1280;x+=2){b=b*.93+rand()*3-1.5;g.lineTo(x,423+i*36+(14+i*5)*sin(x*.014+a)+9*sin(x*.045+a)+4*sin(x*.095)+b)}
g.lineTo(1280,720);g.fill()
if(i==3||i==5)for(let j=0;j<54;j++){
let x=rand()*1280,y=555+i*7+rand()*65+(i==5?96:0)
for(let n=0;n<36;n++){let X=x+(rand()-.5)*135,Y=y+rand()*35,r=9+rand()*33
let l=g.createRadialGradient(X-7,Y-8,0,X,Y,r);l.addColorStop(0,'#fff3dc');l.addColorStop(.72,'#e7cccaab');l.addColorStop(1,'#e5cbd000');g.fillStyle=l;g.fillRect(X-r,Y-r,2*r,2*r)}
}}
let data=g.getImageData(0,0,W,H)
for(let i=0;i<data.data.length;i+=4){let n=rand()*7-3;for(let j=0;j<3;j++)data.data[i+j]+=n}g.putImageData(data,0,0)
}
function resize(){W=innerWidth;H=innerHeight;k=Math.min(W/(W<H?21.5:23),H/17.6);cam.left=-W/k/2;cam.right=-cam.left;cam.top=H/k*(W<H?.51:.56);cam.bottom=cam.top-H/k;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(W,H);sky()}
resize();onresize=()=>{resize();draw()}
scene.add(new T.HemisphereLight(0xffeeee,0x9284bc,1.42))
const light=new T.DirectionalLight(0xffead6,2.04)
light.position.set(9,14,5);light.castShadow=true;light.shadow.mapSize.set(2048,2048);Object.assign(light.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:42});light.shadow.normalBias=.018;light.shadow.bias=-.00015;scene.add(light)
scene.fog=new T.FogExp2(0xebced2,.005)
const ivory=0xead6b7,white=0xffefd1,trim=0xba9577,blue=0x182350,bronze=0x783b26,gold=0xde943e,brass=0xffca65
let root,rotors,water,hero,legs,scarf,orb,sun,marks
const mats={},cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,24,16)
function mat(c){if(c.isMaterial)return c
return mats[c]??=new T.MeshStandardMaterial({color:c,roughness:[gold,brass,bronze].includes(c)?.28:.84,metalness:[gold,brass,bronze].includes(c)?.42:0})}
function put(p,m,x,y,z){p.add(m);m.position.set(x,y,z);return m}
function group(p,x=0,y=0,z=0){return put(p,new T.Group,x,y,z)}
function mesh(p,g,c,x,y,z){let m=put(p,new T.Mesh(g,mat(c)),x,y,z);m.castShadow=m.receiveShadow=true;return m}
function box(p,x,y,z,w,h,d,c=ivory){let m=mesh(p,cube,c,x,y,z);m.scale.set(w,h,d);return m}
function sphere(p,x,y,z,r,c){let m=mesh(p,ball,c,x,y,z);m.scale.setScalar(r);return m}
function cyl(p,x,y,z,r,h,c,b=r,n=48){return mesh(p,new T.CylinderGeometry(r,b,h,n),c,x,y,z)}
function ring(p,x,y,z,r,t,c,flat=true){let m=mesh(p,new T.TorusGeometry(r,t,8,96),c,x,y,z);if(flat)m.rotation.x=pi/2;return m}
function beam(p,a,b,w,h,c){let d=b.clone().sub(a),m=box(p,...a.clone().lerp(b,.5).toArray(),w,h,d.length(),c);m.quaternion.setFromUnitVectors(new V(0,0,1),d.normalize());return m}
function glow(p,x,y,z,r,color='#ffae32'){
let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),l=g.createRadialGradient(64,64,0,64,64,64)
l.addColorStop(0,color);l.addColorStop(.3,color+'88');l.addColorStop(1,color+'00');g.fillStyle=l;g.fillRect(0,0,128,128)
let m=put(p,new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending})),x,y,z);m.scale.setScalar(r);return m}
const lit=new T.MeshBasicMaterial({color:0xfff7bf})
function arcade(p,x,y,z,len,count,h,angle=0,d=.35){
let q=group(p,x,y,z);q.rotation.y=angle
let w=len/count,r=w*.39
for(let i=0;i<count;i++){
let a=-len/2+w*(i+.5),s=new T.Shape
s.moveTo(-w/2,0);s.lineTo(-w/2,-h);s.lineTo(-r,-h);s.lineTo(-r,-r-.15);s.absarc(0,-r-.15,r,pi,0,true);s.lineTo(r,-h);s.lineTo(w/2,-h);s.lineTo(w/2,0)
mesh(q,new T.ExtrudeGeometry(s,{depth:d,bevelSize:.018,bevelThickness:.018,bevelSegments:1,curveSegments:8}),ivory,a,0,-d/2)
for(let side of [-1,1]){let m=mesh(q,new T.TorusGeometry(r+.035,.043,6,24,pi),white,a,-r-.15,side*d/2)}
for(let b of [-1,1])for(let Y of [-h+.08,-r-.15])box(q,a+b*w*.45,Y,0,w*.18,.12,d+.15,white)
box(q,a,-.17,0,.13,.26,d+.14,white)
}
box(q,0,.04,0,len+.14,.14,d+.14,white);box(q,0,-.075,0,len+.08,.06,d+.09,trim)
}
function tree(p,x,y,z,h){
cyl(p,x,y+.14,z,.055,.38,bronze)
for(let j=0;j<8;j++){let q=mesh(p,new T.DodecahedronGeometry(1,0),[0x24372c,0x344830,0x485232,0x636436][j%4],x+rand()*.11,y+h*(.26+j*.085),z+rand()*.09);q.scale.set(.13+h*.05-j*.02,h*.25,.14+h*.045-j*.02)}
}
// Crags share a world-space sediment pattern across neighboring facets.
const crags=[0x645872,0x827185,0x93808a,0x5f556a].map(color=>{
 const m=new T.MeshStandardMaterial({color,roughness:1})
 m.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 strata;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstrata=(modelMatrix*vec4(position,1.)).xyz;')
 shader.fragmentShader='varying vec3 strata;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 float grain=fract(sin(dot(floor(strata*36.),vec3(17.2,93.1,52.5)))*3876.43);
 float shelf=sin(21.*strata.y+3.*strata.x+sin(strata.z*5.)+grain*.6);
 outgoingLight*=.91+.19*grain-.18*smoothstep(.83,1.,shelf);
 outgoingLight=mix(outgoingLight,vec3(.46,.405,.55),.82*smoothstep(2.,9.,-strata.y));
 #include <opaque_fragment>`)
 }
 return m
})
function vines(p,x,y,z,n){
let q=group(p,x,y,z)
for(let i=0;i<n;i++){
 let t=i/n,r=.18*(1-t*.72)
 let m=mesh(q,new T.IcosahedronGeometry(r),[0x58612b,0x85823f,0x48522e,0x69772e][i%4],.075*sin(i*1.8),-.097*i,.04*cos(i))
 m.scale.x=1.1+rand()*.48;m.rotation.z=i*1.43
}
}
function rail(p,x,y,z,len,angle=0){
let q=group(p,x,y,z);q.rotation.y=angle
box(q,0,.055,0,len,.11,.155,trim);box(q,0,.345,0,len+.06,.086,.19,white)
let n=Math.ceil(len/.22)
for(let i=0;i<=n;i++){
 let thick=i==0||i==n||i%6==0,w=thick?.153:.067
 box(q,len*(i/n-.5),.196,0,w,.34,w)
 if(thick)box(q,len*(i/n-.5),.397,0,.184,.075,.184,white)
}
}
function rock(p,x,y,z,r){
let count=r>3?34:14
for(let i=0;i<count;i++){
let a=i*2.4,u=i?.53+rand()*.23:0,h=r*(1.25+rand()*1.85)
let m=mesh(p,new T.DodecahedronGeometry(1),crags[i%4],x+sin(a)*r*u,y-h*.94,z+cos(a)*r*u)
m.scale.set(r*(i?.22+rand()*.17:.88),h,r*(i?.29:.86));m.rotation.y=a;m.rotation.z=rand()*.21-.105
}
cyl(p,x,y,z,r,.19,0x77773d,r*.92,18)
for(let i=0;i<count;i++){
let a=rand()*tau
mesh(p,new T.DodecahedronGeometry(.1+rand()*.16),i%2?0x536036:0x878039,x+sin(a)*r*.91,y+.1,z+cos(a)*r*.91)
if(i%3==0)vines(p,x+sin(a)*r,y+.06,z+cos(a)*r,4+Math.floor(rand()*9))
}
}
function temple(sign){
let p=group(root,0,2,-5.24);p.rotation.y=sign*.57
rock(p,0,-2.5,0,4.65)
for(let i=0;i<28;i++){
let a=tau*i/28,x=4.05*sin(a),z=4.05*cos(a),q=group(p,x,-.46,z);q.rotation.y=a
arcade(q,0,0,0,.92,1,2,.52*0,.54)
if(i%3===0)tree(q,0,-1.94,.39,1+rand()*1.6)
if(i%2==0){box(q,0,-1,0,.26,2,.94);box(q,0,-1.69,.45,.34,1,.5).rotation.x=-.33}
}
for(let [y,r,h,c] of [[-2.36,4.35,.18,trim],[-.45,4.32,.24,trim],[-.31,4.45,.14,white],[-.18,4.37,.15,ivory],[-.055,4.46,.11,white]])cyl(p,0,y,0,r,h,c,r,112)
for(let r of [2.07,2.2,2.7,2.78,3.92,4.28])ring(p,0,.004,0,r,.022,trim)
for(let i=0;i<48;i++){let q=group(p);q.rotation.y=i*tau/48;box(q,0,.005,3.6,.016,.008,1.68,trim);box(q,.0,.01,2.53,i%4?.04:.1,.012,i%4?.14:.35,gold)}
let R=4.02,Y=1.48
for(let i=0;i<14;i++){
let a=pi*(i+.5)/14,q=group(p,-R*cos(a),Y,-R*sin(a));q.rotation.y=pi/2-a
arcade(q,0,0,0,.91,1,Y,0,.47)
}
shade(p,0,.024,0,6.5);let dome=mesh(p,new T.SphereGeometry(R,72,30,pi,pi,0,pi/2),blue,0,Y,0)
dome.material.side=T.DoubleSide
let wire=new T.LineBasicMaterial({color:0x786052})
for(let i=1;i<=14;i++){let a=i*pi/28;put(p,new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:81},(_,j)=>new V(-3.99*sin(a)*cos(j*pi/80),3.99*cos(a),-3.99*sin(a)*sin(j*pi/80)))),wire),0,Y,0)}
for(let i=0;i<=28;i++){let a=i*pi/28;put(p,new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:41},(_,j)=>new V(-3.99*sin(j*pi/80)*cos(a),3.99*cos(j*pi/80),-3.99*sin(j*pi/80)*sin(a)))),wire),0,Y,0)}
for(let i=0;i<75;i++){let a=rand()*pi,b=rand()*1.55;sphere(p,-3.96*sin(a)*sin(b),Y+3.96*cos(b),-3.96*cos(a)*sin(b),rand()*.023+.009,lit)}
for(let [r,t,c] of [[4.04,.14,ivory],[3.9,.034,gold],[4.16,.035,trim]])mesh(p,new T.TorusGeometry(r,t,10,100,pi),c,0,Y,0)
for(let [y,r,h,c] of [[.04,2,.1,bronze],[.12,1.72,.15,gold],[.25,1.54,.15,bronze],[.5,1.24,.4,bronze],[.71,1.4,.07,brass]])cyl(p,0,y,0,r,h,c)
for(let i=0;i<24;i++){let q=group(p);q.rotation.y=i*tau/24;box(q,0,.47,1.26,.09,.44,.1,gold)}
orb=group(p,0,2.36,0)
for(let i=0;i<5;i++){
let q=group(orb);q.rotation.set(i==0?pi/2:i*.24,i*.72,i*.68)
let r=2.05-i*.105
ring(q,0,0,0,r,.076,bronze,false)
for(let z of [-.065,.065])ring(q,0,0,z,r,.028,brass,false)
for(let j=0;j<48;j++){let a=tau*j/48;box(q,r*cos(a),r*sin(a),0,j%6?.08:.18,.038,.175,gold).rotation.z=a}
if(i>0)sphere(q,r,0,0,.13,brass)
}
cyl(orb,0,0,0,.047,4.62,gold);cyl(orb,0,2.38,0,.01,.48,brass,.12);sphere(orb,0,2.13,0,.16,gold)
sun=sphere(orb,0,0,0,.58,lit);glow(orb,0,0,.48,4.7);glow(orb,0,0,.68,2.5,'#ffe876')
put(orb,new T.PointLight(0xffa443,4.2,6),0,0,0)
}
function tower(n){
let [x,y,z]=n,p=group(root,x,y,z)
rock(p,0,-2.95,0,1.74)
if(n!=pts[7]&&!(n==pts[0]&&level==2))rail(p,0,0,1.053,1.98)
if(n==pts[0]&&level!=2||n==pts[9])rail(p,-sign*1.05,0,0,1.92,pi/2)
if(n==pts[3])rail(p,sign*1.05,0,0,1.92,pi/2)
if(n==pts[1])rail(p,0,0,-1.05,1.92)
for(let a=0;a<4;a++){let q=group(p);q.rotation.y=a*pi/2;arcade(q,0,-.41,.93,1.96,2,2.35);box(q,0,-1.6,.94,.22,2.5,.52)}
box(p,0,-1.48,0,1.45,2.5,1.45,trim)
for(let [Y,w,h,c] of [[-2.74,2.37,.22,ivory],[-.41,2.32,.15,trim],[-.29,2.44,.1,white],[-.18,2.31,.16,ivory],[-.06,2.48,.12,white]])box(p,0,Y,0,w,h,w,c)
for(let i of [-1,1])for(let j of [-1,1]){box(p,i*.98,.12,j*.98,.19,.27,.19);box(p,i*.98,.27,j*.98,.24,.08,.24,white);if(j<0)tree(p,i*1.09,-2.85,j*1.03,2.9+rand())}
}
function path(a,b,span=false){
let [x,y,z]=a,dx=b[0]-x,dz=b[2]-z,dy=b[1]-y,d=hypot(dx,dz),p=group(root,x,y,z);p.rotation.y=atan2(dx,dz)
let count=Math.max(1,Math.ceil(Math.abs(dy)*8)),w=1.37
for(let i=0;i<count;i++){
let Y=dy*(i+.5)/count,Z=d*(i+.5)/count
box(p,0,Y-.21,Z,w,.41,d/count+.015)
box(p,0,Y-.041,Z,w+.06,.088,d/count+.022,white)}
for(let s of [-1,1]){
beam(p,new V(s*.74,.05,0),new V(s*.74,dy+.05,d),.15,.17,ivory)
beam(p,new V(s*.74,-.14,0),new V(s*.74,dy-.14,d),.16,.053,trim)}
if(span)arcade(p,0,-.48,d/2,d,Math.round(d/1.6),2,pi/2,.95)
}
function bridge(n){
let q=group(root,...n)
cyl(q,0,-.48,0,.68,.38,bronze);cyl(q,0,-.7,0,.87,.09,gold)
cyl(q,0,-2.04,0,.47,2.67,ivory,.72,12);rock(q,0,-3.43,0,1.09)
let p=group(q);rotors.push(p)
box(p,0,-.19,0,4.24,.3,1.19,bronze)
for(let i=0;i<20;i++)box(p,(i-9.5)*.211,-.038,0,.201,.076,1.18,i%2?0xb46435:0xbf7242)
for(let s of [-1,1]){
box(p,0,.014,s*.61,4.29,.09,.086,gold)
box(p,0,-.27,s*.61,4.29,.061,.086,gold)
for(let i=-6;i<=6;i++)sphere(p,i*.33,.07,.61*s,.042,brass)}
cyl(p,0,.035,0,.55,.07,bronze);ring(p,0,.075,0,.49,.036,brass)
}
function fall(x,y,z){
let p=group(root,x,y,z);arcade(p,0,-.25,-2,4,4,2.28,pi/2,.61)
rock(p,0,-2.62,-1.26,1.28)
rock(p,0,-2.66,-3.22,1.55)
for(let j=0;j<5;j++){
tree(p,sign*(.58+rand()*.54),-2.48,-.27-j*.77,.8+rand()*1.88)
if(j%2==0)vines(p,sign*.5,-.08,-.45-j*.81,5+j)
}
for(let s of [-1,1]){
box(p,.41*s,-.08,-2,.17,.4,4)
rail(p,.43*s,.105,-2,4,pi/2)
}
for(let j=0;j<11;j++)box(p,rand()*.47-.24,.013,-rand()*3.72,.025,.013,.1+rand()*.32,0xc6f8ed)
box(p,0,-.05,-2,.69,.11,4,0x408a9e)
for(let i=0;i<17;i++){let q=group(p,(i-8)*.041,0,0),c=new T.MeshBasicMaterial({color:i%3?0x83dced:0xf0fcff,transparent:true,opacity:.32+rand()*.43})
let v=new V()
for(let j=1;j<=10;j++){let b=new V(0,-.006*j*j,.065*j);beam(q,v,b,.046,.04,c);v=b}
box(q,0,-6,.65,.046,10.84,.04,c)
water.push(box(q,0,0,.68,.023,.3+rand(),.02,lit))}
}
function courier(){
hero=group(root);legs=[];shade(hero,0,.032,0,1.22)
for(let i of [-1,1]){let q=group(hero,.108*i,.29,0);legs.push(q);box(q,0,-.12,0,.13,.25,.14,blue);box(q,0,-.23,.033,.16,.121,.21,bronze)}
cyl(hero,0,.45,0,.165,.414,blue,.284);cyl(hero,0,.27,0,.28,.05,gold)
sphere(hero,0,.862,0,.302,blue);ring(hero,0,.851,0,.303,.022,gold)
sphere(hero,0,.842,.178,.204,0x110f21).scale.set(.225,.16,.135)
for(let i of [-1,1])sphere(hero,i*.088,.855,.303,.033,lit)
cyl(hero,0,1.17,0,.04,.11,gold,.13);sphere(hero,0,1.26,0,.068,brass)
ring(hero,0,.651,0,.215,.077,0xff9200)
scarf=group(hero,0,.62,-.18)
for(let i=0;i<10;i++)box(scarf,0,0,-.077*i,.178,.055,.105,i==8?brass:0xff8200)
beam(hero,new V(.13,.54,0),new V(.42,.56,.2),.119,.13,blue)
cyl(hero,.42,.4,.2,.092,.21,lit);for(let y of [.28,.52])cyl(hero,.42,y,.2,.117,.052,gold)
glow(hero,.42,.41,.21,1.4)
}
let level,pts,links,hinges,required,at,got,turns,index,angle,action,time=0,history,focus=-1,till=0,ending=false,muted=false,audio,sign,auto=new URLSearchParams(location.search).has('auto')
const angles=[-atan2(4,3),-atan2(3,4),-.32,0,.32,atan2(3,4),atan2(4,3)]
function shade(p,x,y,z,r){
let c=document.createElement('canvas');c.width=c.height=64;let ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32)
g.addColorStop(0,'#381e31be');g.addColorStop(1,'#381e3100');ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
let m=mesh(p,new T.PlaneGeometry(r,r),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}),x,y,z);m.rotation.x=-pi/2;m.castShadow=false
}
function load(l){
if(root){scene.remove(root);root.traverse(o=>{if(o.geometry&&o.geometry!==ball&&o.geometry!==cube)o.geometry.dispose()})}
seed=473;level=l;root=group(scene);rotors=[];water=[];marks=[];action=null;history=[];ending=false;focus=-1;at=0;got=[];sign=l==1?-1:1
index=l==0?5:l==1?2:4;angle=angles[index];$('end').hidden=$('msg').hidden=true
pts=[[-6,0,5],[-2,-1,5],[1,-1,5],[4,-1,5],[4,-1,2.4],[.8,4/Math.sqrt(3)-1,0],[.8,2,-2.02]]
links=[[0,1],[3,4],[5,6]];hinges=[[2,1,3]];required=[3]
if(l>0){pts.push([1,-1,8]);hinges[0].push(7);required=[7]}
if(l==2){pts[0]=[-5,0,2];pts[1][1]=0;pts.push([-5,0,5],[-8,0,5]);hinges.push([8,9,1,0]);links.shift();required=[9,7];for(let j of [2,3,4,7])pts[j][1]=0;pts[4][1]=-1}
pts[4][1]=pts[5][1]+4/Math.sqrt(3);for(let j of [1,2,3,7])if(pts[j])pts[j][1]=1.12;if(l==2)for(let j of [0,8,9])pts[j][1]=1.12;for(let n of pts)n[0]*=sign
turns=l==0?[1]:l==1?[0]:[0,1]
temple(sign)
for(let j of [0,1,3,...(l>0?[7]:[]),...(l==2?[9]:[])])tower(pts[j])
for(let [i,j] of links)path(pts[i],pts[j])
for(let [i] of hinges)bridge(pts[i])
fall(4.25*sign,.25,1.1)
if(l<2){let q=group(root,-6*sign,0,5)
arcade(q,0,-.26,-3.55,5,4,2.47,pi/2,.58)
box(q,0,-.11,-3.55,1.12,.22,5)
for(let x of [-.49,.49])rail(q,x,0,-3.55,5,pi/2)
rail(q,0,0,-6.06,1.04)
for(let j=0;j<4;j++)vines(q,.56*sign,.19,-1.77-j*1.21,6+j*2)
rock(q,0,-2.93,-3.15,1.32)
for(let j=0;j<5;j++)tree(q,(.66+rand()*.45)*sign,-2.79,-2.1-j*.79,.67+rand()*.95)
rock(q,0,-2.89,-5.5,1.41)
for(let i=0;i<6;i++){tree(q,-.39*sign,0,-1.46-i*.81,1+rand()*1.6);shade(q,-.24*sign,.012,-1.46-i*.81,.91)}
}
courier()
$('points').replaceChildren()
pts.forEach((n,i)=>{
let b=document.createElement('button'),j=hinges.findIndex(h=>h[0]==i)
b.title=j>=0?'Turn bridge':i==6?'Observatory':required.includes(i)?'Starlight':'Landing '+(i+1)
if(j>=0){
let seat=document.createElement('button');seat.title='Board bridge';seat.className='dim';seat.textContent='◎';seat.onclick=()=>{auto=false;board(i)};b.seat=seat;$('points').append(seat)
}
b.onclick=()=>{auto=false;choose(i)};$('points').append(b)
let q=group(root,...n)
if(required.includes(i)){let m=mesh(q,new T.OctahedronGeometry(.24),lit,0,.66,0);m.scale.y=1.7;glow(q,0,.66,0,2.25);ring(q,0,.66,0,.35,.019,gold,false)}
if(i==6)ring(q,0,.035,0,.51,.043,gold)
marks.push({q,b,j})
})
$('chapter').textContent='CHAPTER   '+['I','II','III'][l];$('nameplate').textContent=['The Sun Gate','The Western Spur','Twin Meridians'][l]
camera();sync()
}
function camera(){
let p=new V(0,0,level? .32:-.35);cam.position.copy(p).add(new V(sin(angle)*Math.sqrt(3),1,cos(angle)*Math.sqrt(3)).multiplyScalar(19));cam.lookAt(p);cam.updateMatrixWorld()
}
function screen(n){let v=new V(...n).project(cam);return [(v.x+1)*W/2,(1-v.y)*H/2]}
function aligned(){let a=screen(pts[4]),b=screen(pts[5]);return hypot(a[0]-b[0],a[1]-b[1])<k*.08}
function edges(){
let e=links.slice()
if(aligned())e.push([4,5])
hinges.forEach(([p,...ends],j)=>ends.forEach((n,i)=>{if(+(i==2)==turns[j])e.push([p,n])}))
return e
}
function route(dest){
let todo=[[at]],seen=new Set([at]),e=edges()
for(let path of todo){let v=path.at(-1);if(v==dest)return path
for(let pair of e)if(pair.includes(v)){let n=pair.find(x=>x!=v);if(!seen.has(n)){seen.add(n);todo.push([...path,n])}}}
}
function sync(){
rotors.forEach((q,i)=>q.rotation.y=turns[i]*pi/2)
hero.position.set(...pts[at]);hero.rotation.y=angle+.48
$('stars').textContent=required.map(n=>got.includes(n)?'✦':'✧').join('  ')
marks.forEach(({b,j,q},i)=>{
if(required.includes(i))q.visible=!got.includes(i)
let reachable=route(i);b.className=j>=0?'crank':reachable?'':'dim'
b.textContent=j>=0?'✶':i==6?'☼':reachable?'◎':'◇'
})
$('dial').textContent=angles.map((a,i)=>i==index?' ◆ ':' · ').join(' ')
}
function say(s,d=2300){$('msg').hidden=false;$('msg').textContent=s;till=time+d}
function chime(f=440){
if(muted||!audio)return
for(let r of [1,2.01]){let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.value=f*r;o.connect(g).connect(audio.destination);g.gain.setValueAtTime(.065/r,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.5);o.start();o.stop(t+1.6)}
}
function save(){history.push({at,index,turns:[...turns],got:[...got]});focus=-1;$('msg').hidden=true}
function turn(d){
if(action||ending)return
save();index=(index+d+7)%7;action={type:'view',a:angle,b:angles[index],t:0,d:620};chime(330)}
function board(n){
if(action||ending)return
let path=route(n)
if(!path){say('Turn the bridge to reach it.');return}
if(at!=n){save();walk(path.slice(1))}
}
function choose(n){
if(action||ending)return
let j=marks[n].j
if(j>=0){save();let a=turns[j]*pi/2;turns[j]^=1;action={type:'bridge',j,a,b:turns[j]*pi/2,t:0,d:660};chime(294);return}
let p=route(n)
if(!p||at==n){say(!p?'No path yet. Turn a star wheel or change the view.':'Choose a glowing landing.');chime(156);return}
save();walk(p.slice(1))
}
function walk(path){
let n=path.shift(),a=new V(...pts[at]),b=new V(...pts[n]),warp=Math.min(at,n)==4&&Math.max(at,n)==5
action={type:'walk',n,a,b,path,warp,t:0,d:warp?480:a.distanceTo(b)*287}
hero.rotation.y=atan2(b.x-a.x,b.z-a.z)
}
function finish(){
ending=true;till=time+850;chime(784);chime(988);chime(1175)
$('end').hidden=false;$('end').innerHTML=level==2?'The sky remembers your light.<button>Play again</button>':'Starlight delivered<button>Next chapter  ›</button>'
$('end').querySelector('button').onclick=()=>load((level+1)%3)
}
function advance(ms){
time+=ms;if(time>till)$('msg').hidden=true
if(auto&&ending&&level<2&&time>till)load(level+1);if(auto&&!action&&!ending)guide(true)
let s=action
if(!s)return
s.t+=ms;let u=Math.min(1,s.t/s.d),t=u*u*(3-2*u)
if(s.type=='view'){angle=s.a+(s.b-s.a)*t;camera()}
if(s.type=='bridge')rotors[s.j].rotation.y=s.a+(s.b-s.a)*t
if(s.type=='walk'){
hero.position.lerpVectors(s.a,s.b,s.warp?+(u>=.5):u);hero.position.y+=s.warp?.4*sin(pi*u):.077*Math.abs(sin(s.t*.019))
legs.forEach((l,i)=>l.rotation.x=(i?1:-1)*.69*sin(s.t*.019))}
if(u<1)return
action=null
if(s.type=='walk'){
at=s.n;legs.forEach(l=>l.rotation.x=0);chime(440)
if(required.includes(at)&&!got.includes(at)){got.push(at);chime(880);chime(1320);say('Starlight collected')}
sync()
if(s.path.length)walk(s.path)
else if(at==6){if(got.length==required.length)finish();else say('Collect every star before delivery.')}
}else{sync();if(aligned()){say('The two thresholds meet.');chime(660)}}
}
function guide(run=false){
if(action||ending)return
let dest=required.find(n=>!got.includes(n))??6
let next,tip
if(route(dest)){next=dest;tip=dest==6?'Deliver the light to the sun.':'Walk to the golden shard.'}
else if(dest==6&&at==4&&!aligned()){
let d=sign; if(run)turn(d);else say('Turn '+(d==1?'right':'left')+' until both thresholds overlap.');return
}else if(dest==6&&route(4)){next=4;tip='Tap the circle at the top of the broken stair.'}
else{
let j=level==2&&(dest==9||at==0||([8,9].includes(at)&&turns[1]))?1:0
let pivot=hinges[j][0]
if(at!=pivot&&route(pivot)){next=pivot;tip='Stand on the bridge before turning.';if(run){board(pivot);return}else tip='Tap ◎ below the wheel to board the bridge.'}
else {next=pivot;tip=level?'Tap ✶ to turn the bridge.':'Tap ✶ to turn the bridge, then tap the glowing shard.'}
}
if(run)choose(next);else{focus=next;say(tip,5700)}
}
function back(){
if(!history.length)return
let h=history.pop();action=null;ending=false;$('end').hidden=true;at=h.at;got=h.got;turns=h.turns;index=h.index;angle=angles[index];camera();sync()}
function bind(id,f){$(id).onclick=()=>{auto=false;f()}}
bind('undo',back);bind('restart',()=>load(level));bind('hint',()=>guide());bind('left',()=>turn(-1));bind('right',()=>turn(1));bind('sound',()=>{$('sound').textContent=(muted=!muted)?'×':'♫'})
function unlock(){audio??=new AudioContext();audio.resume()}
addEventListener('pointerdown',unlock)
onkeydown=e=>{
unlock();auto=false
let id={ArrowLeft:'left',ArrowRight:'right',h:'hint',u:'undo',r:'restart',m:'sound'}[e.key]
if(id)$(id).click()
if(['ArrowDown','ArrowUp'].includes(e.key)){focus=(focus+(e.key=='ArrowUp'?1:-1)+pts.length)%pts.length;e.preventDefault()}
if(e.key==' '&&focus>=0){e.preventDefault();board(focus)}
if(e.key=='Enter'&&focus>=0){e.preventDefault();choose(focus)}
}
$('view').onclick=e=>{let i=pts.findIndex(n=>{let [x,y]=screen(n);return hypot(x-e.clientX,y-e.clientY)<k});if(i>=0){auto=false;marks[i].j>=0?board(i):choose(i)}}
function draw(){
orb.rotation.y=time*.00016;sun.scale.setScalar(.576+.043*sin(time*.003))
water.forEach((q,i)=>q.position.y=-.78-(i*3.2+time*.006)%10)
scarf.children.forEach((q,i)=>{q.position.y=.057*sin(i*.61-time*.007)-i*.014;q.position.x=.015*i})
marks.forEach(({b,j,q},i)=>{
let [x,y]=screen(pts[i]);b.style.left=x+'px';b.style.top=(y-(j>=0?Math.max(34/k,.97):required.includes(i)&&q.visible?.66:.08)*k)+'px'
b.hidden=!!action||ending||(i==at&&j<0)||(aligned()&&(i==4||i==5)&&i!=(at==5||at==6?4:5))
if(j>=0){let c=b.seat;c.hidden=b.hidden||at==i||!route(i);c.style.left=x+'px';c.style.top=y+'px';c.style.height='30px';c.style.minWidth='30px'}
let boarding=i==focus&&j>=0&&at!=i&&!!route(i)&&$('msg').textContent.includes('board')
if(j>=0)b.seat.classList.toggle('focus',boarding)
b.classList.toggle('focus',i==focus&&!boarding)
if(required.includes(i)){q.rotation.y=time*.002;q.position.y=pts[i][1]+.1*sin(time*.004);b.style.color=q.visible?'transparent':''}
})
renderer.render(scene,cam)
}
function step(ms){while(ms>0){let dt=Math.min(16,ms);advance(dt);ms-=dt}draw();return inspect()}
function inspect(){return {chapter:level+1,at,turns,index,aligned:aligned(),stars:got,required,reachable:pts.map((_,i)=>i).filter(i=>route(i)),action:action?.type??'idle',ending,time}}
window.lab={inspect,step,reset(){time=0;load(0);step(1)}}
load(0);step(1)
if(!new URLSearchParams(location.search).has('manual')){
let prev=performance.now();requestAnimationFrame(function frame(now){step(Math.min(now-prev,100));prev=now;requestAnimationFrame(frame)})}
