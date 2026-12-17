"use strict";
const T=THREE,V=T.Vector3,pi=Math.PI,{sin,cos,abs,max,min,floor,sqrt}=Math,clamp=(x,l,h)=>min(h,max(l,x)),params=new URLSearchParams(location.search),auto=params.has("auto"),manual=params.has("manual");
let seed=89;function rand(){return (seed=seed*16807%2147483647)/2147483647}
const scene=new T.Scene(),renderer=new T.WebGLRenderer({canvas:game,antialias:true,preserveDrawingBuffer:true}),cam=new T.PerspectiveCamera(54,1,.12,410),mirror=cam.clone(),target=new T.WebGLRenderTarget(640,360);
scene.fog=new T.FogExp2(0xffdfba,.0065);
scene.add(new T.HemisphereLight(0xfff8e2,0x9cabbf,1.75));
const sun=new T.DirectionalLight(0xffdfa2,2.18);sun.position.set(-44,55,-27);scene.add(sun);
const path=new T.CatmullRomCurve3([[0,0],[0,-70],[5,-103],[39,-125],[87,-119],[111,-94],[100,-54],[136,-34],[192,-42],[225,1],[198,61],[140,88],[82,78],[44,55],[7,40]].map(([x,z])=>new V(x,0,z)),true);path.arcLengthDivisions=4000;
const L=path.getLength(),N=12,gates=Array.from({length:N},(_,i)=>65+i*(L-65)/(N-1)),wrap=s=>((s%L)+L)%L;
function frame(s){let u=wrap(s)/L,p=path.getPointAt(u),d=path.getTangentAt(u),r=new V(-d.z,0,d.x);return {p,d,r,yaw:Math.atan2(-d.x,-d.z)}}
function width(s){s=wrap(s);return 19+clamp(min(s-310,576-s)*.5,0,23)-clamp(min(s-153,240-s)*.23,0,5)}
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,10,7),cyl=new T.CylinderGeometry(1,1,1,12),mats=new Map();
function group(parent,x=0,y=0,z=0,a=0){let o=new T.Group();parent.add(o);o.position.set(x,y,z);o.rotation.y=a;return o}
function at(s,l=0){let {p,yaw,r}=frame(s);p.addScaledVector(r,l);return group(scene,p.x,0,p.z,yaw)}
function mesh(o,g,c,x,y,z,w=1,h=1,d=1){if(!mats.has(c))mats.set(c,c.isMaterial?c:new T.MeshLambertMaterial({color:c,side:T.DoubleSide}));let m=new T.Mesh(g,mats.get(c));o.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m}
const box=(o,c,...a)=>mesh(o,cube,c,...a),oval=(o,c,...a)=>mesh(o,ball,c,...a),post=(o,c,x,y,z,r,h)=>mesh(o,cyl,c,x,y,z,r,h,r);
function rod(o,c,a,b,r){a=new V(...a);b=new V(...b);let p=a.clone().lerp(b,.5),m=post(o,c,p.x,p.y,p.z,r,a.distanceTo(b));m.quaternion.setFromUnitVectors(new V(0,1,0),b.sub(a).normalize());return m}
const ivory=0xffedca,stone=0xe7c798,red=0xc73d25,dark=0x203642,roof=0xb44b30,green=0x195858;
// Bake each block to one draw call, preserving vertex normals.
function bake(o){
 o.updateWorldMatrix(true,true);let inv=o.matrixWorld.clone().invert(),P=[],C=[],A=[],I=[],v=new V();
 o.traverse(m=>{if(!m.isMesh)return;let g=m.geometry,{position,normal}=g.attributes,mat=inv.clone().multiply(m.matrixWorld),n=new T.Matrix3().getNormalMatrix(mat),k=P.length/3;
 for(let i=0;i<position.count;i++){v.fromBufferAttribute(position,i).applyMatrix4(mat);P.push(v.x,v.y,v.z);v.fromBufferAttribute(normal,i).applyNormalMatrix(n);A.push(v.x,v.y,v.z);C.push(...m.material.color.toArray())}
 if(g.index)for(let i of g.index.array)I.push(i+k);else for(let i=0;i<position.count;i++)I.push(k+i)});
 let g=new T.BufferGeometry();for(let [s,a] of [['position',P],['normal',A],['color',C]])g.setAttribute(s,new T.Float32BufferAttribute(a,3));g.setIndex(I);o.clear();mesh(o,g,baked,0,0,0)
}
const baked=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
function palace(o,w,h){
 let wall=[0xf0b373,0xe58559,0xf4d099,0xe89f88,0xffe0a8,0xd67548][floor(rand()*6)],sh=rand()<.6?green:0x4e4038;
 box(o,wall,0,h/2,-5,w,h,10);box(o,roof,0,h+.53,-5,w+.85,.83,11);box(o,ivory,0,h,-5,w+.65,.35,10.8);
 for(let y=2.7;y<h-1;y+=3.5){
 box(o,stone,0,y-1.25,.1,w,.17,.36);
 let cols=floor(w/3);
 for(let j=0;j<cols;j++){let x=w*((j+.5)/cols-.5);box(o,ivory,x,y,.1,1.61,2.37,.26);box(o,dark,x,y,.26,1.28,2.05,.1);
 for(let a of [-1,1])box(o,sh,x+a*.97,y,.28,.56,2.1,.17).rotation.y=a*rand()*.7;
 box(o,stone,x,y,.35,.066,2,.08);
 if(y>4&&rand()<.32){box(o,ivory,x,y-1,.66,2.65,.19,1.3);box(o,dark,x,y-.2,1.25,2.5,.08,.09);for(let k=-4;k<=4;k++)box(o,dark,x+.3*k,y-.59,1.25,.053,.83,.06);box(o,green,x,y-.3,1.13,1.9,.24,.35);box(o,red,x,y-.11,1.13,1.62,.19,.28)}
 }}
 if(rand()<.53){for(let i=-5;i<=5;i++)box(o,i%2?ivory:red,i*.56,4,1.3,.57,.18,2.7).rotation.x=.24;
 for(let x of [-2,2]){post(o,dark,x,2,3,.05,3);mesh(o,new T.ConeGeometry(1.65,.69,10),x>0?red:ivory,x,3.35,3);post(o,ivory,x,1.6,3,.65,.13)}}
 else {rod(o,dark,[0,7,0],[0,8,3],.05);for(let i=0;i<3;i++)box(o,[green,ivory,red][i],0,6.9+i*.33,2.1,.09,.36,1.95).rotation.x=-.27}
}
for(let side of [-1,1])for(let i=0;i<Math.ceil(L/13);i++){
 let len=L/Math.ceil(L/13),s=(i+.5)*len,o=at(s,side*width(s));o.rotateY(-side*pi/2);
 for(let j=-1;j<=1;j++){let t=s+j*len/3,b=at(t,side*(width(t)+4));box(b,0xa48c71,0,0,0,8,2,len/3+1);box(b,ivory,0,1,0,8.2,.25,len/3+1)}
 if(width(s)<34||rand()<.35)palace(group(o,0,1,-4.4),13+rand()*3,10+floor(rand()*4)*3.5);
 else for(let k=-5;k<=5;k+=5){post(o,roof,k,3,-3,.25,5);oval(o,green,k,6,-3,1.7,5,1.7)}
 for(let j=0;j<9;j++)post(o,j%2?ivory:red,3,.18+j*.42,1,.27,.43);oval(o,0xe4a83d,3,3.85,1,.32,.45,.32);bake(o)
}
const bridge=at(41);
for(let a of [-1,1]){box(bridge,stone,a*19,4,0,8,10,7);
 for(let i=0;i<40;i++){let x=(i+.5)*.375,y=1+7*sqrt(1-(x/15)**2);box(bridge,stone,a*x,(9+y)/2,0,.39,9-y,7);
 for(let z of [-3.6,3.6])box(bridge,i%2?ivory:0xdcb987,a*x,y,z,.37,1,.48).rotation.z=-a*Math.atan(.031*x/sqrt(1-(x/15)**2))}
}
for(let y of [9,10.55])box(bridge,ivory,0,y,0,45,.38,7.8);
for(let z of [-3.6,3.6])for(let j=-35;j<=35;j++)post(bridge,stone,j*.6,9.8,z,j%5?.115:.26,1.4);
for(let z of [-4,4]){oval(bridge,ivory,0,8.72,z,1.5,1.61,.38);oval(bridge,0xb98233,0,8.72,z*1.06,1,1,.35)}
bake(bridge);
let tower=group(scene,5,0,-146);box(tower,roof,0,22,0,9,44,9);
for(let i=0;i<4;i++){let f=group(tower,0,0,0,i*pi/2);for(let x of [-4,4])box(f,stone,x,22,4.5,.5,44,.5);
for(let x of [-2.5,0,2.5]){box(f,dark,x,39,4.6,1.72,6,.36);oval(f,dark,x,42,4.6,.85,1,.22)}
oval(f,ivory,0,30,4.6,2.6,2.6,.3);box(f,dark,0,31,5,.18,2,.18)}
for(let y of [35,44,45])box(tower,ivory,0,y,0,10,.7,10);mesh(tower,new T.ConeGeometry(7,12,4),green,0,51,0).rotation.y=pi/4;post(tower,ivory,0,58,0,.13,4);bake(tower);
const sky=mesh(scene,new T.SphereGeometry(330,32,20),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;void main(){vec3 d=normalize(p);float s=max(dot(d,normalize(vec3(-.55,.38,-1.))),0.);gl_FragColor=vec4(mix(vec3(1.,.88,.67),vec3(.18,.63,.86),smoothstep(-.05,.56,d.y))+vec3(.48,.32,.14)*pow(s,14.)+pow(s,420.),1.);}`}),0,0,0);
let clouds=group(scene);for(let i=0;i<21;i++){let a=i*2.4,y=24+rand()*48;for(let j=0;j<7;j++)oval(clouds,ivory,180*sin(a)+j*6,y+rand()*6,180*cos(a),13,4+rand()*9,10)}bake(clouds);clouds.children[0].material=new T.MeshBasicMaterial({color:0xffefd9,fog:false});
let gulls=Array.from({length:11},()=>{let g=group(scene);for(let a of [-1,1])box(g,ivory,a*.55,0,0,1.2,.095,.34).rotation.z=a*.35;return g});
const water=mesh(scene,new T.PlaneGeometry(740,740),new T.ShaderMaterial({uniforms:{map:{value:target.texture},time:{value:0}},vertexShader:`varying vec3 p;varying vec4 proj;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=proj=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`
varying vec3 p;varying vec4 proj;uniform sampler2D map;uniform float time;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){vec2 q=p.xz;float t=time;vec3 eye=normalize(cameraPosition-p);float n=noise(q*vec2(.85,2.7)+t*.8)-.5;float r=noise(q*vec2(3.,7.)-t)+noise(q*.56+t*.47)-1.;
vec2 uv=proj.xy/proj.w*vec2(.5,-.5)+.5;
vec3 c=texture2D(map,clamp(uv+vec2(.022*r,.07*n+.022*r),.001,.999)).rgb;
float f=pow(1.-eye.y,3.);vec3 sea=mix(vec3(.002,.11,.145),vec3(.008,.43,.39),.48+n*.48+r*.36);
vec3 col=mix(sea,c,.2+.56*f);
vec3 norm=normalize(vec3(r*.31,1.,n*.52));float gl=max(0.,dot(reflect(-eye,norm),normalize(vec3(-.45,.48,-1.))));
col+=vec3(2.,1.7,1.)*pow(gl,165.)+vec3(.34)*smoothstep(.79,.99,n+r*.74);
col*=1.-.55*(1.-smoothstep(3.,5.,abs(q.y+41.)))*(1.-smoothstep(16.,20.,abs(q.x)));
gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`}),90,0,0);water.rotation.x=-pi/2;
for(let [i,s] of gates.entries()){
 let o=at(s);for(let a of [-1,1]){let x=a*10;oval(o,0xff6023,x,.47,0,.76,1,.76);post(o,ivory,x,2.3,0,.085,4);box(o,i===N-1?dark:0xff5522,x+a*.53,3,0,1,2.3,.12);for(let k of [-1,1])box(o,ivory,x+a*.53,3+k*.23,.085,.72,.15,.04).rotation.z=k*a*.7}
 if(i===N-1){for(let a of [-1,1])post(o,dark,a*10,3.25,0,.12,6.5);for(let k=0;k<40;k++)for(let j=0;j<2;j++)box(o,(k+j)%2?dark:ivory,k*.5-9.75,6+j*.5,0,.5,.5,.13)}
 bake(o)
}
function panel(o,c,pts){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));g.setIndex([0,1,2,2,3,0]);g.computeVertexNormals();mesh(o,g,c,0,0,0)}
function boat(c,n){
 let o=group(scene),b=group(o),chrome=0xdae1de;
 function section(i){let u=i/22;return [1.23*(.86+.24*sin(u*pi)-.85*u**5),.79+.35*u*u,2.68-u*6.12]}
 for(let i=0;i<22;i++){let [w,h,z]=section(i),[v,k,t]=section(i+1);
 for(let a of [-1,1]){
 let rows=[[1,0,chrome],[1,.08,c],[.94,.57,ivory],[.89,.72,dark],[.35,1.06]];
 for(let j=0;j<4;j++){let [f,y,col]=rows[j],[g,l]=rows[j+1];panel(b,col,[[a*w*f,h-y,z],[a*v*f,k-y,t],[a*v*g,k-l,t],[a*w*g,h-l,z]])}
 let stripes=[0,.05,.12,.62,.68,.79,.91,.97,1];
 for(let j=0;j<8;j++){let f=stripes[j]*a,g=stripes[j+1]*a;panel(b,[0x8c3217,0xb55426,c,ivory,c,0x933413,ivory,c][j],[[w*f,h,z],[v*f,k,t],[v*g,k,t],[w*g,h,z]])}
 }}
 box(b,c,0,.43,2.67,2.05,.73,.07);box(b,chrome,0,.72,2.72,2.08,.078,.11);box(b,dark,0,.91,-.21,1.84,.16,1.74);box(b,0x83321d,0,1.05,.44,1.58,.46,.34);box(b,ivory,0,1.27,.44,1.64,.1,.38);
 for(let a of [-1,1]){
 post(b,chrome,.65*a,.34,2.77,.156,.3).rotation.x=pi/2;post(b,dark,.65*a,.34,2.8,.12,.31).rotation.x=pi/2;
 for(let z of [1,2.27])post(b,chrome,a*.96,.92,z,.039,.27);rod(b,chrome,[a*.96,1.06,1],[a*.96,1.06,2.27],.04);
 for(let j=0;j<5;j++)box(b,dark,a*.68,.84,1.3+.13*j,.24,.047,.068);
 }
 oval(b,ivory,0,1.27,-.08,.48,.4,.26);oval(b,dark,0,1.66,-.14,.33,.35,.32);oval(b,ivory,0,1.76,-.12,.34,.32,.33);oval(b,c,0,1.8,-.12,.083,.292,.346);
 bake(b);
 let glass=new T.MeshPhongMaterial({transparent:true,opacity:.56,color:0x63c7d3,side:T.DoubleSide});
 for(let i=0;i<12;i++){function point(j,y){let a=pi*j/12;return [cos(a),.97+y,-1.2*sin(a)+y*.48]}let p=point(i,.58),q=point(i+1,.58);panel(o,glass,[point(i,0),point(i+1,0),q,p]);rod(o,chrome,p,q,.031);if(i%4===0)rod(o,chrome,p,point(i,0),.032)}
 let label=document.createElement('canvas');label.width=label.height=128;let ctx=label.getContext('2d');ctx.fillStyle='#fff4df';ctx.beginPath();ctx.arc(64,64,62,0,pi*2);ctx.fill();ctx.fillStyle='#182e39';ctx.font='italic 900 85px Arial';ctx.textAlign='center';ctx.fillText(n,61,94);
 mesh(o,new T.PlaneGeometry(.88,1.36),new T.MeshBasicMaterial({map:new T.CanvasTexture(label),transparent:true}),0,.855,1.77).rotation.x=-pi/2;
 return o
}
const boats=[0xe82a0c,0x1272bc,0xffad09,0x199875].map((c,i)=>boat(c,[7,3,8,2][i]));
const shadow=new T.MeshBasicMaterial({color:0x002936,transparent:true,opacity:.52});
let stains=boats.map(()=>mesh(scene,ball,shadow,0,0,0,1.56,.035,3.43));
let foam=new T.InstancedMesh(new T.SphereGeometry(1,5,3),new T.MeshBasicMaterial({color:0xf3fffe,transparent:true,opacity:.68,depthWrite:false}),4800),dummy=new T.Object3D();foam.frustumCulled=false;scene.add(foam);
const ctx=hud.getContext('2d'),keys=new Set(),fingers=new Map(),touch=navigator.maxTouchPoints>0||params.has('touch');
let fleet,time,paused,muted=false,carry,note,until,engine,vol,ac,W,H,scale;
function reset(){
 time=carry=until=0;paused=false;keys.clear();fingers.clear();
 fleet=[0,-6,6,-2].map((x,i)=>({i,x,s:[0,9,13,23][i],v:19,vx:0,steer:0,charge:0,boost:0,gate:0,finish:null,hit:0,trail:[],bumps:0,misses:0}));
 for(let b of fleet)for(let j=0;j<28;j++){
 let t=(j+1)/30,f=frame(b.s-b.v*t);
 b.trail.push({t:-t,p:f.p.addScaledVector(f.r,b.x),r:f.r,v:b.v})
 }
}
function flash(msg){note=msg;until=time+1.1}
function ordered(){return [...fleet].sort((a,b)=>a.finish||b.finish?(a.finish||Infinity)-(b.finish||Infinity):b.s-a.s)}
function bend(s){let {r}=frame(s-2);return frame(s+2).d.dot(r)/4}
function held(...codes){return codes.some(k=>keys.has(k)||[...fingers.values()].includes(k))}
const dt=1/120;
function tick(){
 time+=dt;
 for(let b of fleet){
 let {s,x,i}=b;if(b.finish)continue;
 let turn=bend(s),bot=i||auto,goal=[0,-4.9,5.2,.9][i]+clamp(bend(s+10)*72,-2.8,2.8);
 if(bot){
 let lead=fleet.find(q=>q!==b&&q.s>=s&&q.s-s<12&&abs(q.x-goal)<3.2);
 if(lead)goal=lead.x+(x<lead.x?-4:4)
 }
 let steer=bot?clamp((goal-x)*.48-b.vx*.105,-1,1):+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
 let gas=bot||held('KeyW','ArrowUp'),brake=!bot&&held('KeyS','ArrowDown');
 if(b.charge>=1&&!b.boost&&(bot?abs(turn)<.026:held('Space'))){b.boost=1.8;b.charge=0;if(!i)flash('TURBO')}
 b.boost=max(0,b.boost-dt);b.hit=max(0,b.hit-dt);
 let top=[28,25.8,26.4,25.2][i]+(b.boost?10:0);
 b.v=clamp(b.v+dt*(brake?-19:gas?clamp((top-b.v)*2,-11,10):-4),0,40);
 b.steer+=(steer-b.steer)*dt*8;
 b.vx+=(b.steer*min(b.v*1.4,14)-b.vx-turn*b.v*b.v*.055)*dt*3.9;
 b.x+=b.vx*dt;
 // Offset curves on the inside of a bend cover less distance.
 b.s+=dt*b.v*(1-.07*abs(b.steer))/clamp(1-turn*b.x,.69,1.4);
 let rail=min(width(b.s)-3,12+max(0,abs(wrap(b.s)-41)-5)*.55);
 if(abs(b.x)>rail){b.x=Math.sign(b.x)*rail;b.vx=-Math.sign(b.x)*5;impact(b,.64)}
 if(b.s>=gates[b.gate%N]+floor(b.gate/N)*L){
 let clean=abs(b.x)<8.5;
 if(clean){b.charge=min(1,b.charge+(abs(b.x)<3?.51:.34));if(!i)flash(b.charge===1?'BOOST READY':abs(b.x)<3?'PERFECT   +51%':'CLEAN   +34%')}
 else {b.misses++;b.v*=.43;b.boost=0;if(!i)flash('MISSED   •   SPEED PENALTY')}
 if(++b.gate===2*N){b.finish=time;b.s=L*2;b.v=0}
 else if(!i&&b.gate===N)flash('FINAL LAP')
 }
 if(!b.trail.length||time-b.trail[0].t>=.029){
 let f=frame(b.s);b.trail.unshift({t:time,p:f.p.addScaledVector(f.r,b.x),r:f.r,v:b.v});if(b.trail.length>29)b.trail.pop()
 }
 }
 for(let a of fleet)for(let b of fleet)if(a.i<b.i&&!a.finish&&!b.finish){
 let dz=b.s-a.s,dx=b.x-a.x;
 if(abs(dz)<5.4&&abs(dx)<2.42){
 let sign=dx<0?-1:1,sep=(2.43-abs(dx))*.5;
 a.x-=sign*sep;b.x+=sign*sep;a.vx=-sign*4;b.vx=sign*4;
 impact(a,dz>0?.77:.93);impact(b,dz<0?.77:.93)
 }}
}
function impact(b,m){if(b.hit)return;b.hit=.55;b.v*=m;b.boost=0;b.bumps++;if(!b.i)flash('CONTACT')}
function step(ms){
 if(!paused&&!fleet[0].finish&&Number.isFinite(ms)&&ms>=0){
 carry+=ms*.12;
 while(carry>=.99999999&&!fleet[0].finish){carry--;tick()}
 }
 draw();return inspect()
}
function inspect(){return {time,paused,muted,lapLength:L,place:ordered().indexOf(fleet[0])+1,boats:fleet.map(({trail,...b})=>({...b,lap:min(2,1+floor(b.gate/N))}))}}
window.lab={step,inspect,reset(){reset();draw()}};
function spray(){
 let count=0;
 for(let b of fleet)for(let h of b.trail){
 let t=time-h.t;if(t>.88||h.v<2)continue;
 for(let a of [-1,1])for(let j=0;j<19;j++){
 let k=j*73+a*7+h.t*713,u=.5+.5*sin(k),w=.5+.5*cos(k*17),v=min(1,h.v/23),fan=j<11;
 let side=fan?1+t*(5+u*10)*v:w*(1.45+t*4);
 let y=fan?max(0,t*(6+4*w)*v-14*t*t):0;
 dummy.position.copy(h.p).addScaledVector(h.r,a*side);
 let d=fan?.15+2.7*u:2.55+.8*u;
 dummy.position.x-=d*h.r.z;dummy.position.z+=d*h.r.x;
 dummy.position.y=.04+y;
 let size=(fan?.038+.145*u:.24+.38*u)*(1-t/.9)*v;
 dummy.scale.set(size*1.25,fan?size:.043,size*1.95);dummy.rotation.y=Math.atan2(-h.r.z,h.r.x);dummy.updateMatrix();foam.setMatrixAt(count++,dummy.matrix)
 }}
 foam.count=count;foam.instanceMatrix.needsUpdate=true
}
function draw(){
 let me=fleet[0],look;
 for(let b of fleet){
 let o=boats[b.i],f=frame(b.s),p=f.p.addScaledVector(f.r,b.x);
 o.position.copy(p);o.position.y=.068+.053*sin(time*7+b.i);
 o.rotation.set(.043+.016*sin(time*6+b.i),f.yaw-.03*b.vx,-.145*b.steer-.011*b.vx,'YXZ');
 stains[b.i].position.copy(p);stains[b.i].rotation.y=o.rotation.y;
 if(!b.i){
 let back=frame(b.s-8.6),front=frame(b.s+8);
 cam.position.copy(back.p.addScaledVector(back.r,b.x*.88));cam.position.y=3.63+.04*sin(time*5);
 look=front.p.addScaledVector(front.r,b.x*.85+b.vx*.14);look.y=2.55;
 cam.lookAt(look);cam.fov=53+b.boost*2;cam.updateProjectionMatrix()
 }}
 spray();clouds.position.copy(cam.position);
 gulls.forEach((o,i)=>{let a=time*.38+i*3.8;o.position.set(21*cos(a)+i%3*64,12+i*.84,23*sin(a)-52+i%2*85);o.rotation.y=-a;o.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.22+.37*sin(time*5+i)))});
 water.material.uniforms.time.value=time;
 mirror.copy(cam);mirror.position.y*=-1;look.y*=-1;mirror.lookAt(look);sky.position.copy(mirror.position);
 water.visible=foam.visible=false;renderer.setRenderTarget(target);renderer.render(scene,mirror);
 water.visible=foam.visible=true;sky.position.copy(cam.position);renderer.setRenderTarget(null);renderer.render(scene,cam);
 overlay();sound()
}
const white='#fff7e3',gold='#ffcb58',ink='#082635cf',mint='#64ffdf',colors=['#ff502f','#45bcff',gold,'#57e9aa'];
function label(str,x,y,size,color=white,align='left',bold=800){
 ctx.fillStyle=color;ctx.font=bold+' '+size+'px Arial';ctx.textAlign=align;ctx.fillText(str,x,y)
}
function card(x,y,w,h,c=ink){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,12);ctx.fill()}
function clock(t){return floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')}
const mapPts=Array.from({length:240},(_,i)=>frame(L*i/240).p);
function overlay(){
 let b=fleet[0],pos=ordered().indexOf(b)+1;
 ctx.clearRect(0,0,W,H);card(29,25,244,72);
 label(pos,48,80,52);label('/ 4',82,77,19,gold);label('LAP   '+min(2,1+floor(b.gate/N))+' / 2',147,55,17);label('GATE   '+(b.finish?12:b.gate%N+1)+' / 12',147,79,14,mint);
 card(W-270,25,241,46);label(clock(time),W-254,55,21);label(muted?'OFF':'SND',W-150,54,13,mint,'center');label(paused?'▶':'Ⅱ',W-105,55,19,white,'center');label('↻',W-57,56,24,white,'center');
 let x=W-215,y=H-(touch?239:141);card(x,y,185,111);
 label(Math.round(b.v*3.6),x+17,y+59,52);label('KM/H',x+154,y+54,14,white,'right');
 label(b.boost?'TURBO':b.charge>=1?'BOOST   •   SPACE':'BOOST',x+17,y+81,12,gold);
 card(x+17,y+91,150,6,'#ffffff47');if(b.charge||b.boost)card(x+17,y+91,150*(b.boost?b.boost/1.8:b.charge),6,gold);
 ctx.save();ctx.translate(45,H-(touch?167:63));ctx.scale(.6,.49);
 ctx.beginPath();mapPts.forEach(p=>ctx.lineTo(p.x,p.z));ctx.closePath();ctx.strokeStyle=ink;ctx.lineWidth=14;ctx.stroke();ctx.strokeStyle=white;ctx.lineWidth=5;ctx.stroke();
 function dot(p,r,c){ctx.beginPath();ctx.arc(p.x,p.z,r,0,2*pi);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke()}
 dot(frame(gates[b.gate%N]).p,8,mint);for(let q of [...fleet].reverse())dot(frame(q.s).p,q.i?8:12,colors[q.i]);ctx.restore();
 if(time<until){card(W/2-140,95,280,37);label(note,W/2,120,16,gold,'center')}
 if(touch)for(let [x,t] of buttons()){card(x-41,H-101,82,76);label(t,x,H-55,18,white,'center')}
 if(paused||b.finish){
 let x=W/2,y=H/2;card(x-210,y-137,420,274,'#062537ef');label('COPPA  AURORA',x,y-92,15,gold,'center');
 label(paused?'PAUSED':['1ST','2ND','3RD','4TH'][pos-1]+'   '+clock(b.finish),x,y-23,43,white,'center');
 label(paused?'WASD / ARROWS    •    SPACE BOOST':'24 GATES    •    '+b.misses+' MISSED    •    '+b.bumps+' CONTACTS',x,y+23,15,white,'center');
 label(paused?'P  RESUME     R  RESTART     M  AUDIO':'TAP OR PRESS R TO RACE AGAIN',x,y+86,16,mint,'center')
 }
}
function buttons(){return [[65,'◀','KeyA'],[159,'▶','KeyD'],[W-254,'BOOST','Space'],[W-160,'▼','KeyS'],[W-66,'▲','KeyW']]}
function unlock(){
 if(!window.AudioContext)return;
 if(ac){ac.resume();return}
 ac=new AudioContext();vol=ac.createGain();vol.gain.value=0;vol.connect(ac.destination);
 engine=ac.createOscillator();engine.type='triangle';engine.connect(vol);engine.start();
 let buf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),data=buf.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*.39;
 let src=ac.createBufferSource();src.buffer=buf;src.loop=true;src.connect(vol);src.start()
}
function sound(){if(!ac)return;let b=fleet[0];vol.gain.setTargetAtTime(muted||paused||b.finish?0:.035+.002*b.v,ac.currentTime,.05);engine.frequency.setTargetAtTime(51+b.v*4+sin(time*31)*2,ac.currentTime,.04)}
function action(k){
 if(k==='KeyR')reset();if(k==='KeyP'&&!fleet[0].finish)paused=!paused;if(k==='KeyM')muted=!muted;
 if(manual)draw()
}
onkeydown=e=>{if(e.repeat)return;unlock();keys.add(e.code);action(e.code)};
onkeyup=e=>keys.delete(e.code);
hud.onpointerdown=e=>{
 unlock();hud.setPointerCapture(e.pointerId);
 let x=e.clientX/scale,y=e.clientY/scale;
 if(y<88&&x>W-180)return action(x>W-82?'KeyR':x>W-129?'KeyP':'KeyM');
 if(fleet[0].finish)return action('KeyR');
 if(paused)return action('KeyP');
 for(let [a,,k] of buttons())if(y>H-115&&abs(x-a)<47)fingers.set(e.pointerId,k)
};
hud.onpointerup=hud.onpointercancel=e=>fingers.delete(e.pointerId);
onblur=()=>{keys.clear();fingers.clear();if(!manual&&!auto&&!fleet[0].finish)paused=true;sound()};
onresize=()=>{
 renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;
 hud.width=innerWidth;hud.height=innerHeight;scale=min(innerWidth/960,innerHeight/660);W=innerWidth/scale;H=innerHeight/scale;ctx.scale(scale,scale);draw()
};
reset();onresize();
let last=performance.now();
function loop(now){step(min(100,now-last));last=now;requestAnimationFrame(loop)}
if(!manual)requestAnimationFrame(loop)
