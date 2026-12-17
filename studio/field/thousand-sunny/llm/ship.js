'use strict';
const T=THREE,V=(...p)=>new T.Vector3(...p),{sin,cos,PI:P}=Math, tau=2*P;
const root=document.querySelector('#scene'),scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.2,220);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
root.append(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const sun=new T.DirectionalLight(0xffecd1,2.16);
sun.position.set(9,16,6);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-12,right:12,top:14,bottom:-10,near:1,far:40});
sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.028; sun.shadow.bias=-.00015;
scene.add(sun,new T.HemisphereLight(0xfffaff,0xffd1c1,1.62));
const rim=new T.DirectionalLight(0xceeaff,1.35);
rim.position.set(-4,6,-8);scene.add(rim);
const red=0xd71d21,dark=0x411f23,wood=0xa24c26,oak=0xdd863f,gold=0xffb515,
ivory=0xfff1cf,black=0x161225,blue=0x145975,green=0x72b72e;
const mats=new Map();
function mat(c){
 if(c.isMaterial)return c;
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.73}));
 return mats.get(c);
}
function put(g,c,x=0,y=0,z=0,parent=scene){
 const m=new T.Mesh(g,mat(c));parent.add(m);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m;
}
const sphere=new T.SphereGeometry(1,32,22),cube=new T.BoxGeometry();
function ball(c,x,y,z,a,b=a,d=a,parent){const m=put(sphere,c,x,y,z,parent);m.scale.set(a,b,d);return m}
function box(c,x,y,z,a,b,d){const m=put(cube,c,x,y,z);m.scale.set(a,b,d);return m}
function rod(c,a,b,r,s=r,n=16){
 const v=V(...a),w=V(...b),d=w.clone().sub(v);
 const m=put(new T.CylinderGeometry(s,r,d.length(),n),c,...v.lerp(w,.5).toArray());
 m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;
}
function cord(c,pts,r,closed=false){
 return put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a)),closed),Math.max(24,pts.length*2),r,8,closed),c);
}
const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
function surface(c,n,m,point){
 const g=new T.PlaneGeometry(1,1,n,m),pos=g.attributes.position;
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)pos.setXYZ(j*(n+1)+i,...point(i/n,j/m));
 g.computeVertexNormals(); const mesh=put(g,c);mesh.material.side=T.DoubleSide;return mesh;
}
// Planking follows the waterlines of the same loft as the gunwales.
function beam(x){return 2.54*Math.pow(Math.max(.0004,1-Math.pow(Math.abs((x+1)/7),3)),.52)}
function rise(x){return .57*Math.pow(Math.max(0,x/6),4)+.34*Math.pow(Math.max(0,-x/6),5)}
function hull(x,y,s,k=0){
 const w=Math.sqrt(Math.max(.05,1-((y-2.17)/3.12)**2));
 return [x,y+rise(x),s*(beam(x)*w+k)];
}
for(const s of [-1,1]){
 function layer(c,a,b,k=0){
  surface(c,64,3,(u,v)=>hull(12*u-6,a+(b-a)*v,s,k));
  surface(c,12,2,(u,v)=>{const y=a+(b-a)*v;return [-6,hull(-6,y,s)[1],hull(-6,y,s,k)[2]*u]});
 }
 layer(dark,-.85,3);
 for(let i=0;i<13;i++)layer(i<6?[wood,0x934123,0xb05127][i%3]:i<10?red:wood,-.65+i*.28,-.38+i*.28,.018);
 for(const [y,c,r] of [[.48,gold,.065],[.9,ivory,.108],[2.14,dark,.145],[2.24,gold,.065],[2.8,ivory,.135],[2.94,oak,.07]]){
 cord(c,seq(56,u=>hull(12*u-6,y,s,.065)),r);
 rod(c,[-6,y+.34,0],hull(-6,y,s,.065),r);
 }
 for(let i=0;i<24;i++){
 const x=-5.85+i*.485;
 rod(ivory,hull(x,2.93,s,.05),hull(x,3.33,s,.05),.043);
 }
 cord(wood,seq(48,u=>hull(11.64*u-5.85,3.33,s,.05)),.068);
 for(const x of [-5.46,-4.47,-3.44,-2.4,2.48,3.51,4.5]){
 const [,y,z]=hull(x,1.58,s,.06);
 for(const [d,r,c] of [[0,.36,dark],[.055,.311,gold],[.095,.236,black],[.1,.184,blue]])
 rod(c,[x,y,z-s*.24],[x,y,z+s*d],r,r,32);
 ball(ivory,x+.055,y+.08,z+s*.11,.046,.05,.019);
 }
 // Soldier dock with a concentric hatch and raised number.
 for(const [d,r,c] of [[2.59,1.46,dark],[2.66,1.384,gold],[2.73,1.27,red],[2.77,1.03,ivory],[2.8,.88,red]])
 rod(c,[0,1.59,s*2.16],[0,1.59,s*d],r,r,64);
 for(let j=0;j<16;j++)ball(ivory,1.16*cos(j*P/8),1.59+1.16*sin(j*P/8),2.733*s,.049);
 box(ivory,0,1.59,s*2.824,.25,1.15,.055);box(ivory,0,1.08,s*2.827,.64,.17,.056);
 box(ivory,-.18*s,2.0,s*2.824,.49,.19,.055).rotation.z=.46*s;
}
surface(oak,64,2,(u,v)=>hull(u*12-6,2.77,v*2-1));
box(green,.18,2.807,0,5.56,.09,4.42);
for(const x of [-2.43,2.84]){
 const sign=Math.sign(x);
 for(let i=0;i<7;i++)box(i%2?wood:oak,x+sign*.18*i,2.89+i*.14,0,.23,.17,1.19);
 for(const s of [-1,1])rod(ivory,[x,3.14,.62*s],[x+sign*1.16,4.07,.62*s],.052);
}
// Raised forecastle and aft saloon
surface(oak,28,2,(u,v)=>[4+u*2,3.844,beam(4+u*2)*(v*2-1)]);
for(const s of [-1,1]){
 surface(red,28,2,(u,v)=>[4+u*2,2.8+v,beam(4+u*2)*s]);
 cord(gold,seq(28,u=>[4+u*2,3.82,beam(4+u*2)*s]),.085);
}
box(wood,4,3.34,0,.16,1,3.64);
box(wood,-4.81,3.47,0,2.84,1.12,3.86);
box(red,-4.81,4.03,0,3.06,.27,4.36);
box(gold,-4.81,4.16,0,3.12,.105,4.45);
for(let i=-2;i<=2;i++){
 for(const s of [-1,1]){
 box(gold,-4.84+i*.55,3.55,1.94*s,.47,.66,.08);
 box(blue,-4.84+i*.55,3.55,2*s,.37,.54,.06);
 }
 box(i?blue:dark,-3.37,3.44,i*.73,.09,.8,.56);
}
for(const s of [-1,1]){
 for(let i=0;i<9;i++)rod(ivory,[-6.29+i*.37,4.2,s*2.14],[-6.29+i*.37,4.69,s*2.14],.046);
 rod(red,[-6.29,4.7,s*2.14],[-3.31,4.7,s*2.14],.072);
 rod(red,[-6,.87,s*1.38],[-6.52,3.95,s*1.72],.3,.42);
 ball(gold,-6.52,4.08,s*1.72,.42);
}
for(const [x,r,c] of [[-6.34,1.31,red],[-6.58,1.14,gold],[-6.61,.91,dark],[-6.64,.71,black]])
 rod(c,[-5.9,1.85,0],[x,1.85,0],r,r,48);
const orchard=[];
for(const [x,z,h] of [[-3.93,1.33,1.33],[-5.51,1.23,1.62],[-4.03,-1.28,1.49],[-5.62,-1.17,1.31]]){
 const y=4.2+h;
 orchard.push(rod(wood,[x,4.2,z],[x,y,z],.115,.072));
 rod(oak,[x,4.21,z],[x,4.63,z],.31,.42);
 rod(gold,[x,4.56,z],[x,4.63,z],.44);
 ball(0x248539,x,y,z,.69);
 for(let i=0;i<9;i++){
 const a=i*2.4;
 ball(i%2?0x46a922:0x218537,x+.495*cos(a),y+.19*sin(3*a),z+.495*sin(a),.422);
 ball(0xff7a00,x+.86*cos(a),y+.23*sin(3*a),z+.86*sin(a),.125);
 }
}
// Lion and crossbones
for(const s of [-1,1])for(const t of [-1,1]){
 rod(ivory,[5.83,3.41,0],[5.83,3.41+t*1.48,s*2.14],.17);
 for(const d of [-1,1])ball(ivory,5.83,3.41+t*(1.48+.14*d),s*(2.14-.1*d),.237);
}
const lionStart=scene.children.length;
const L=3.56;
for(let i=0;i<12;i++){
 const a=tau*i/12;
 surface(0xf3540c,28,24,(u,v)=>{
 const radius=.54*(1-v**1.6),r=1.14+v*1.07+.082*cos(tau*u)*sin(P*v),e=sin(tau*u)*radius;
 return [6.23+.45*radius*cos(tau*u)-.12*v,L+r*cos(a)-e*sin(a),r*sin(a)+e*cos(a)];
 });
}
ball(gold,6.205,L,0,.99,1.545,1.545);
for(const s of [-1,1]){
 ball(gold,6.57,L+1.07,s*.946,.285,.369,.369);
 ball(0xff7a17,6.78,L+1.07,s*.946,.12,.251,.251);
 ball(black,7.092,L+.334,s*.59,.102,.173,.158);
 ball(ivory,7.173,L+.392,s*.56,.036);
 ball(0xffdd65,7.122,L-.245,s*.293,.21,.317,.351);
 cord(black,[[7.34,L-.22,0],[7.324,L-.394,.205*s],[7.31,L-.399,.38*s],[7.27,L-.31,.517*s]],.034);
}
ball(black,7.326,L-.108,0,.108,.142,.198);
const lion=new T.Group();
lion.position.set(6.205,L,0);
const features=scene.children.slice(lionStart);
scene.add(lion);
for(const feature of features)lion.attach(feature);
lion.rotation.y=-.24;
// Draw insignia in sail-local coordinates.
function insignia(type){
 const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=1000;
 const c=canvas.getContext('2d'),ink='#1b1720',cream='#fff8dc';
 c.fillStyle=type==='flag'?ink:cream;c.fillRect(0,0,1400,1000);
 if(type==='stripe'){
 c.fillStyle='#d41c20';
 for(let i=0;i<9;i+=2)c.fillRect(i*1400/9,0,1400/9+1,1000);
 }else{
 c.translate(700,496);c.lineWidth=16;c.strokeStyle=ink;
 function oval(x,y,w,h,color,outline=true){
 c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();if(outline)c.stroke();
 }
 for(const a of [-.71,.71]){
 c.save();c.rotate(a);
 for(const [color,r] of [[ink,53],[cream,39]]){
 c.fillStyle=color;c.fillRect(-473,-r+9,946,2*r-18);
 for(const s of [-1,1])for(const d of [-1,1])oval(472*s,33*d,r,r,color,false);
 }
 c.restore();
 }
 oval(0,190,173,172,cream);
 oval(0,174,157,123,cream);
 c.beginPath();c.moveTo(-146,222);c.quadraticCurveTo(0,291,146,222);c.stroke();
 for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(i*53,186);c.lineTo(i*53,286-i*i*6);c.stroke()}
 oval(0,-48,236,245,cream);
 for(const s of [-1,1])oval(102*s,16,64,65,ink,false);
 oval(0,99,21,23,ink,false);
 c.save();c.beginPath();c.rect(-300,-420,600,290);c.clip();
 oval(0,-149,235,233,'#ffca28');c.restore();
 c.fillStyle='#e52621';c.fillRect(-228,-216,456,62);c.strokeRect(-228,-216,456,62);
 oval(0,-131,338,32,'#ffca28');
 }
 if(type!=='flag'){
 c.fillStyle='#a764301c';for(let i=1;i<12;i++)c.fillRect(i*1400/12,0,2,1000);
 }
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 return new T.MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:0xb8b8b8,side:T.DoubleSide});
}
const rig=[],height=11.96;
let fabric,span;
const logo=insignia('main');
function sail(x,y,width,length,angle,c,f=0){
 return surface(c,96,48,(u,v)=>{
 const z=(u-.5)*width*(1+.1*v-.053*sin(P*v));
 return [x+.25-angle*z+(1-f)*sin(P*v)*(.86-.27*cos(tau*u))+.095*f*sin(v*P*6),
 y-v*length-.28*(1-f)*v*cos(tau*u)+.045*f*sin(u*P*12),z];
 });
}
function deploy(f){
 if(fabric){scene.remove(fabric);fabric.geometry.dispose()}
 span=5.04-4.66*f;
 fabric=sail(.45,10.79,6.97,span,.43,logo,f);
}
deploy(0);
for(const [x,h,w,a] of [[.45,height,3.79,.43],[-4.96,10.26,2.78,.16]]){
 rod(wood,[x,2.8,0],[x,h,0],.205,.099);
 const y=h-1.17;
 rod(wood,[x+.15+a*w,y,-w],[x+.15-a*w,y,w],.116);
 for(const s of [-1,1]){
 ball(gold,x+.15-a*w*s,y,s*w,.146);
 rig.push(rod(dark,[x,h-.25,0],[x+.15-a*w*s,y,w*s],.027));
 for(let j=-1;j<=1;j++)rig.push(rod(dark,[x,h-.55,0],[x+j*.67-(x>0?1.06:0),x>0?2.93:4.2,s*2.12],.026));
 for(let i=0;i<17;i++){
 const v=.1+i*.047,Y=(x>0?2.93:4.2)+(h-.55-(x>0?2.93:4.2))*v;
 rod(wood,[x-(.67+(x>0?1.06:0))*(1-v),Y,s*2.12*(1-v)],[x+(.67-(x>0?1.06:0))*(1-v),Y,s*2.12*(1-v)],.019);
 }
 }
 rod(red,[x,h-.86,0],[x,h-.46,0],.33,.53);
 rod(gold,[x,h-.51,0],[x,h-.44,0],.54);
 ball(gold,x,h,0,.149);
 if(x<0)sail(x,y,5.18,2.83,a,insignia('stripe'));
}
rig.push(rod(dark,[.45,11.65,0],[-4.96,9.98,0],.033));

surface(insignia('flag'),42,10,(u,v)=>[.45-2.14*u,11.97-1.41*v+.13*sin(7*u),+.99*u+.16*sin(8*u)]);
// Sea with layered ripples, sun glints and foam around the hull
const sea=new T.ShaderMaterial({
 vertexShader:`varying vec3 p;
 void main(){p=vec3(position.x,0.,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p;
 float hash(vec2 q){return fract(sin(dot(q,vec2(12.92,77.19)))*43758.5);}
 float noise(vec2 q){
 vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 q=vec2(p.x-p.z,p.x+p.z);
 float r=noise(q*vec2(.87,5.))+.49*noise(q*vec2(2.,12.))+.22*noise(q*vec2(6.,25.));
 float d=length((p.xz+vec2(.36,0.))*vec2(.17,.52));
 float dist=length(cameraPosition-p);
 vec3 col=mix(vec3(.034,.45,.72),vec3(.09,.85,.92),.24*r+.49*noise(q*.25));
 col=mix(col,vec3(.035,.42,.71),smoothstep(24.,53.,dist));
 col*=.52+.48*smoothstep(.78,1.54,d);
 float foam=1.-smoothstep(.02,.23,abs(d-.94-.15*r));
 col=mix(col,vec3(.89,1.,1.),max(foam*smoothstep(.39,1.03,r),smoothstep(1.24,1.47,r)));
 gl_FragColor=vec4(mix(col,vec3(.71,.909,1.),smoothstep(45.,110.,dist)),1.);}`,
 side:T.DoubleSide});
scene.add(new T.Mesh(new T.PlaneGeometry(238,238),sea));
const sky=new T.ShaderMaterial({side:T.BackSide,
 vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p;void main(){gl_FragColor=vec4(mix(vec3(.71,.909,1.),vec3(.11,.613,.956),smoothstep(.015,.19,normalize(p-cameraPosition).y)),1.);}`});
scene.add(new T.Mesh(new T.SphereGeometry(182,48,32),sky));
let yaw,pitch,distance,deck=false;
function draw(){
 const t=deck?3.42:5.23;
 cam.position.set(distance*sin(yaw)*sin(pitch),t+distance*cos(pitch),distance*cos(yaw)*sin(pitch));cam.lookAt(0,t,0);
 renderer.render(scene,cam);
}
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);
 distance=(deck?27.5:29.3)*Math.max(1,1.3/cam.aspect);draw();
}
function reset(){deck=false;yaw=.735;pitch=1.35;resize()}
document.querySelector('#deck').onclick=()=>{deck=true;yaw=.46;pitch=.86;resize()};
document.querySelector('#reset').onclick=reset;
document.querySelector('#furl').oninput=e=>{deploy(e.target.value/100);draw()};
if(new URLSearchParams(location.search).has('render'))document.documentElement.classList.add('render');
let last;
root.onpointerdown=e=>{root.focus();root.setPointerCapture(e.pointerId);last=e};
root.onlostpointercapture=()=>last=null;
root.onpointermove=e=>{
 if(!last)return;
 yaw-=(e.clientX-last.clientX)*tau/innerWidth;pitch=T.MathUtils.clamp(pitch-(e.clientY-last.clientY)*3/innerHeight,.08,1.52);last=e;draw()
};
root.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){yaw+=e.key==='ArrowRight'?.18:-.18;draw()}};
root.onwheel=e=>{distance=T.MathUtils.clamp(distance*Math.exp(e.deltaY*.001),12,85);draw()};
window.shipLab={inspect:()=>({yaw,pitch,distance,mainSailSpan:span,mastHeight:height,riggingCount:rig.length,orchardCount:orchard.length})};
window.onresize=resize;reset();
