'use strict';
const T=THREE,V=(...a)=>new T.Vector3(...a),pi=Math.PI,tau=pi*2,{sin,cos,abs,min,max,floor,sqrt}=Math,clamp=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+t*(b-a)
let seed=1472;function rnd(a=0,b=1){seed=seed*16807%2147483647;return mix(a,b,seed/2147483647)}
const renderer=new T.WebGLRenderer({canvas:sea,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(55,16/9,.15,650),mirror=cam.clone();
renderer.setSize(1280,720,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
scene.fog=new T.FogExp2(0xffdcc2,.0057)
const sun=new T.DirectionalLight(0xffdfaf,2.53);sun.position.set(82,74,-24);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-188,right:188,top:188,bottom:-188,near:1,far:650});sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.00004;sun.shadow.normalBias=.048;
sun.target.position.set(85,0,-64);sun.position.multiplyScalar(3).add(sun.target.position)
scene.add(sun,sun.target,new T.HemisphereLight(0xd8edff,0x7797be,1.06))
const mat=(color,m={})=>new T.MeshPhongMaterial({color,specular:0x080808,...m}),materials=new Map(),material=m=>typeof m==='object'?m:(materials.has(m)||materials.set(m,mat(m)),materials.get(m));
function add(parent,o,x=0,y=0,z=0){o.position.set(x,y,z);parent.add(o);return o}
const group=(p,...a)=>add(p,new T.Group(),...a),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,18,12)
function mesh(p,g,m,...a){let o=add(p,new T.Mesh(g,material(m)),...a);o.castShadow=o.receiveShadow=true;return o}
function box(p,m,x,y,z,w,h,d,g=cube){let o=mesh(p,g,m,x,y,z);o.scale.set(w,h,d);return o}
function oval(...a){return box(...a,ball)}
function rod(p,m,a,b,r,r2=r,n=8){let v=b.clone().sub(a),o=mesh(p,new T.CylinderGeometry(r2,r,v.length(),n),m,...a.clone().lerp(b,.5).toArray());o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o}
function tube(p,m,points,r){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length*3,r,7),m)}
function skin(p,m,n,k,fn){let geo=new T.BufferGeometry(),pos=[],uv=[],idx=[];for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){let t=j*(n+1)+i;pos.push(...fn(i/n,j/k));uv.push(i/n,j/k);if(i*j)idx.push(t-n-2,t-n-1,t,t-n-2,t,t-1)}
geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();material(m).side=T.DoubleSide;return mesh(p,geo,m)}
function tex(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const path=new T.CatmullRomCurve3([[0,0,0],[2,0,-63],[33,0,-125],[104,0,-148],[154,0,-126],[166,0,-70],[115,0,-21],[149,0,36],[93,0,85],[22,0,60]].map(a=>V(...a)),true,'catmullrom',.57)
path.arcLengthDivisions=2400;const L=path.getLength(),mod=s=>(s%L+L)%L,point=s=>path.getPointAt(mod(s)/L),heading=s=>{let v=point(s+.35).sub(point(s-.35));return Math.atan2(v.x,-v.z)},right=a=>V(cos(a),0,sin(a)),at=(s,x=0,y=0)=>point(s).addScaledVector(right(heading(s)),x).setY(y),width=s=>21+14*Math.exp(-(((mod(s)-L*.79)/59)**2))-5*Math.exp(-(((mod(s)-L*.55)/42)**2))
let city=group(scene)
function place(s,x){let o=group(city,...at(s,x).toArray());o.rotation.y=-heading(s);return o}
const stone=tex(512,512,(c,w,h)=>{for(let j=0;j<12;j++)for(let i=-1;i<6;i++){let x=(i+j%2*.5)*w/6,y=j*h/12;c.fillStyle='#554841';c.fillRect(x,y,87,44);c.fillStyle='#fff1db';c.fillRect(x+1,y+1,84,41);c.fillStyle='hsl(31,22%,'+rnd(53,82)+'%)';c.fillRect(x+2,y+3,83,39)}
for(let i=0;i<45000;i++){c.fillStyle=rnd()>.45?'#331b111c':'#fff3dc21';c.fillRect(rnd(0,w),rnd(0,h),rnd(1,6),rnd(1,5))}})
let masonry=mat(0xffffff,{map:stone}),ivory=0xf3dfbd,iron=0x25323a
function bridge(s){
let p=place(s,0),R=10.7;
function top(x){return 13.1-max(0,abs(x)-2)*.444}
for(let side of [-1,1]){
skin(p,masonry,64,1,(u,v)=>{let x=side*u*22;return [x,mix(sqrt(max(0,R*R-x*x))-.22,top(x),v),2.35]}).geometry.attributes.uv.array.forEach(()=>{})
for(let o of p.children.slice(-1)){let g=o.geometry;for(let i=0;i<g.attributes.uv.count;i++)g.attributes.uv.setXY(i,g.attributes.position.getX(i)/5,g.attributes.position.getY(i)/4)}
let wall=p.children.at(-1).clone();wall.position.z=-4.7;p.add(wall)
for(let x=0;x<22;x+=1){for(let z of [-2.38,2.38]){
box(p,ivory,side*(x+.5),top(x+.5)+.55,z,.32,1.3,.42)
for(let dy of [0,1.15,-.37])box(p,dy===-.37?0xbaa487:ivory,side*(x+.5),top(x+.5)+dy,z,x<2?1.02:1.12,dy===0?.31:.19,.65).rotation.z=x<2?0:-side*.418}
box(p,0x8a7565,side*(x+.5),top(x+.5)-.15,0,1.11,.3,4.7).rotation.z=x<2?0:-side*.418}
}
for(let i=0;i<49;i++){let a=(i+.5)*pi/49
for(let z of [0,-2.4,2.4]){let r=z?11:10.66;box(p,z?i===24?ivory:[0xd0bda6,0xe8d5bf,0xc1ae9d][i%3]:0x44363a,r*cos(a),r*sin(a)-.22,z,r*pi/49-.007,z?i===24?1.47:.83:.36,z?.32:4.78).rotation.z=a-pi/2}}
for(let z of [-2.53,2.53])for(let r of [10.53,11.5])tube(p,ivory,Array.from({length:31},(_,i)=>V(r*cos(pi*i/30),r*sin(pi*i/30)-.22,z)),.1)
}
bridge(37)
function tower(s,x){let p=place(s,x);p.scale.y=s===116?.501:1;box(p,masonry,0,14,0,5,28,5);box(p,0xc46b48,0,15,0,4.94,25,5.1)
for(let j=0;j<4;j++){let o=group(p);o.rotation.y=j*pi/2;for(let i=-1;i<=1;i++){box(o,0xb35738,i*1.52,14,2.58,1.27,26,.18);box(o,iron,i*1.5,30,2.49,1.14,3.6,.3);oval(o,iron,i*1.5,31.76,2.49,.57,.64,.16)}}
box(p,ivory,0,30,0,5,5,5);for(let y of [26.9,27.6,32.7,33.1])box(p,ivory,0,y,0,5.85,.34,5.85)
rod(p,0xa14529,V(0,33,0),V(0,43,0),4,.1,4).rotation.y=.785;rod(p,iron,V(0,42,0),V(0,45,0),.075);oval(p,0xffb73d,0,44,0,.35,.35,.35)}
tower(116,-28);tower(377,-27)
const plaster=tex(512,512,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<35000;i++){c.fillStyle='#541f0712';c.fillRect(rnd(0,w),rnd(0,h),rnd(1,7),rnd(1,13))}})
const walls=[0xffbb59,0xfb8060,0xffebbe,0xe89053,0xfff6e5,0xba492e].map(color=>mat(color,{map:plaster}))
function house(p,w){let rows=floor(rnd(1.55,5.15)),h=rows*3.33+rnd(4.1,5.55),shutter=[0x2b4b41,0x5a4133,0x365657][floor(rnd(0,3))]
box(p,walls[floor(rnd(0,6))],0,h/2,-5,w,h,10)
for(let y of [1.23,4.23,h-.4,h])box(p,ivory,0,y,-4.82,w+.25,y===1.23?.72:.22,10.16)
for(let i of [-1,1])box(p,0xa54d2c,0,h+.85,-5+i*2.67,w+.65,.36,5.7).rotation.x=i*.28
box(p,0xaa6347,w*.27,h+1,-2,.72,3,.7);box(p,ivory,w*.27,h+2.6,-2,.94,.25,.91)
box(p,0x845841,0,h-.26,.24,w+.6,.17,.54)
for(let i=0;i<w-.6;i+=.68)box(p,ivory,i-w*.5+.48,h-.48,.26,.27,.52,.62)
for(let d of [-1,1])for(let y=1;y<h-.8;y+=.85)box(p,ivory,d*(w/2-.23),y,.08,.54,.79,.22)
let cols=max(2,Math.round(w/rnd(3.1,4.54))),open=rnd()>.28,arches=rnd()>.52
for(let i=0;i<cols;i++){let x=w*((i+.5)/cols-.5)
box(p,iron,x,2.35,.06,1.9,2.9,.12)
for(let j=0;j<rows;j++){let y=5.94+j*3.33;
box(p,ivory,x,y,.08,1.54,2.4,.17);box(p,0x242732,x,y,.19,1.23,2.19,.09)
if(arches){
box(p,ivory,x,y+1.29,.23,1.81,.14,.35)
for(let d of [-1,1])box(p,ivory,x+d*.4,y+1.54,.23,.94,.14,.32).rotation.z=-d*.43
}
box(p,0xb29b7f,x,y+.43,.27,1.21,.052,.04)
if(open)for(let d of [-1,1])box(p,shutter,x+d*.988,y,.16,.58,2.25,.24)
box(p,ivory,x,y-1.18,.28,1.79,.17,.52);box(p,0xbea481,x,y,.255,.06,2.19,.04)
if((j===0||j===2)&&i%2===1){box(p,ivory,x,y-1.19,.62,2.34,.21,1.2);box(p,iron,x,y-.4,1.2,2.25,.08,.07);for(let n=-5;n<=5;n++)box(p,iron,x+n*.21,y-.8,1.2,.045,.81,.05)
box(p,0x42653b,x,y-.64,1.24,1.3,.36,.28);box(p,0xe4434d,x,y-.45,1.24,1.3,.19,.31)}
}}
let accent=[0xda281b,0x176661,0xffb746,0xfff1dc][floor(rnd(0,4))];if(rnd()>.54)
for(let i=0;i<11;i++)box(p,i%2?ivory:accent,(i-5)*w/11,3.66,1.21,w/11,.14,2.55).rotation.x=.27
if(rnd()<.71){let x=rnd(-2,2);box(p,iron,x,2.67,3.8,.09,3.4,.09);for(let i=0;i<8;i++)skin(p,i%2?ivory:accent,1,1,(u,v)=>[x+v*2.21*cos((i+u)*pi/4),4.36-v*.94,3.8+v*2.21*sin((i+u)*pi/4)])}
for(let i=0;i<6;i++){let x=rnd(-w/2,w/2),z=rnd(1.4,5.08);let shirt=[0xebc375,0x273644,0x842f27,0xf8e5bf,0x287b96,0xd45731][i]
box(p,shirt,x,2.05,z,.39,.65,.24);box(p,0xe9b18c,x,2.53,z,.29,.31,.3);box(p,i%3?0x503328:ivory,x,2.68,z,.32,.13,.32)
for(let d of [-1,1]){box(p,0x243440,x+d*.107,1.4,z,.145,.77,.185).rotation.x=d*sin(i)*.24;box(p,shirt,x+d*.239,2.02,z,.125,.56,.135).rotation.z=d*(i===3?1.2:.12)}}
if(rnd()>.46){
let flag=group(p,0,7,1);flag.rotation.y=rnd(-.5,.5)
box(flag,iron,0,0,1,.11,7.6,.11).rotation.x=.65
for(let i=0;i<3;i++)box(flag,[0xd53521,ivory,0x126747][i],.47+i*.92,2.05,3.23+.19*sin(i*4),.96,2.04,.1).rotation.y=i===0?.17:-.29}
if(rnd()>.51){for(let d of [-1,1]){let a=group(p,d*2.53,1,4.74);box(a,iron,0,1.9,0,.13,4.2,.13);box(a,0xffda87,0,4.22,0,.44,.66,.44);box(a,iron,0,4.61,0,.62,.14,.62);box(a,iron,0,4.81,0,.12,.34,.12)}}
if(rnd()>.61){let tree=group(p,1,1,3.8);box(tree,0x6f4328,0,2.36,0,.28,5,.3)
for(let n=0;n<13;n++)oval(tree,[0x234a38,0x4e7139,0x84933d][n%3],rnd(-1.24,1.24),rnd(4,6.9),rnd(-1,1),1.11,1.44,1.2)}

}
for(let d of [-1,1]){
for(let i=0;i<114;i++){let s=L*i/114,a=at(s,d*width(s)),end=s+L/114,b=at(end,d*width(end)),v=b.clone().sub(a),p=group(city,...a.lerp(b,.5).toArray());p.rotation.y=Math.atan2(-v.z,v.x)+(d===1?pi:0)
box(p,masonry,0,0,-3.5,v.length()+1,1.86,7);box(p,ivory,0,.94,-3.5,v.length()+1,.2,7.3)
if(i%3===0){for(let j=0;j<10;j++)box(p,j%2?ivory:i%2?0x1268b9:0xad3127,0,j*.41,1,.39,.42,.39)
box(p,0xffcb62,0,4.04,1,.42,.26,.42)}
else if(i%4===0){for(let d of [-1,1]){box(p,0x45301f,d*1.27,1,1.31,.37,3.38,.39);box(p,ivory,d*1.27,2.15,1.31,.39,.21,.41)}
box(p,0x925931,0,1,.99,4,.32,2.1)}
}
for(let i=0;i<53;i++){let s=L*i/53;if(s>L*.69&&s<L*.86&&d>0)continue;let p=place(s,d*(width(s)+5.4));p.rotation.y-=d*pi/2;house(p,at(s-6.6,width(s)*d).distanceTo(at(s+6.6,width(s)*d))+.5)}
}
const gates=[37,93,148,200,264,320,373,416,479,546,604].filter(s=>s<L-24)
const offsets=[0,0,0,-4,3.8,1,-3,-1,4.5,-4,2]
function line(s){
let j=gates.findIndex(g=>g>=s);if(j<0)return offsets.at(-1)*(L-s)/(L-gates.at(-1))
if(!j)return 0
return mix(offsets[j-1],offsets[j],.5-.5*cos(pi*(s-gates[j-1])/(gates[j]-gates[j-1])))}
for(let s of gates.slice(1))for(let d of [-1,1]){let p=place(s,d*10.5+offsets[gates.indexOf(s)]);rod(p,0xff7833,V(0,-.2,0),V(0,1,0),1,.62);rod(p,ivory,V(0,.9,0),V(0,1.3,0),.64,.5);rod(p,iron,V(0,1,0),V(0,5,0),.05);box(p,0xff4a20,0,3.6,0,.92,2.9,.07);for(let y of [3.5,4.1])box(p,ivory,0,y,.05,.92,.21,.1).rotation.z=d*.38}
let reef=405
for(let j=-2;j<=2;j++){let p=place(reef+j*3,7);box(p,masonry,0,.2,0,3,1.45,3.7);box(p,ivory,0,1,0,3.2,.18,3.7);box(p,iron,0,1.83,0,.3,2,.3)}
// Batch repeated architectural components by material.
city.updateMatrixWorld();let batches=new Map(),items=[]
city.traverse(o=>{if(o.geometry===cube||o.geometry===ball){let m=o.material;if(!batches.has(m))batches.set(m,[]);batches.get(m).push(o);items.push(o)}})
for(let [m,list] of batches){let o=new T.InstancedMesh(list[0].geometry,m,list.length);list.forEach((v,i)=>o.setMatrixAt(i,v.matrixWorld));o.castShadow=o.receiveShadow=true;scene.add(o)}
items.forEach(o=>o.removeFromParent())
const sky=mesh(scene,new T.SphereGeometry(460,40,28),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;
void main(){vec3 d=normalize(v);gl_FragColor=vec4(mix(vec3(1.,.86,.68),vec3(.24,.49,.73),smoothstep(-.03,.48,d.y))+vec3(.46,.27,.12)*pow(max(0.,dot(d,normalize(vec3(1.,.4,-.45)))),6.),1.);}`}))
sky.castShadow=false
let cloudTex=tex(1024,512,c=>{for(let i=0;i<2100;i++){let x=rnd(110,910),y=rnd(210,390)-125*sin((x-110)*pi/800),r=rnd(9,67),g=c.createRadialGradient(x+r*.35,y-r*.48,0,x,y,r);g.addColorStop(0,y<205?'#fffff9':'#f4cfb6');g.addColorStop(.59,y<180?'#fff6e9ba':'#f2d4c1ab');g.addColorStop(1,'#edcaae00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}})
let clouds=[]
for(let i=0;i<17;i++){let a=i*tau/17,o=add(scene,new T.Sprite(new T.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false})),260*sin(a),rnd(2,38),-260*cos(a));o.scale.set(176,91,1);clouds.push([o,o.position.clone()])}
const reflection=new T.WebGLRenderTarget(768,432),waterMat=new T.ShaderMaterial({uniforms:{bridgePos:{value:point(37)},bridgeDir:{value:right(heading(37))},refl:{value:reflection.texture},t:{value:0}},vertexShader:`varying vec3 w;varying vec4 clip;void main(){w=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(w,1.);gl_Position=clip;}`,fragmentShader:`
uniform vec3 bridgePos,bridgeDir;uniform sampler2D refl;uniform float t;varying vec3 w;varying vec4 clip;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y)-.5;}
void main(){vec3 v=normalize(cameraPosition-w);vec2 p=w.xz;float z=clip.w;
vec2 a=vec2(n(p*vec2(1.,3.)+t*.81),n(p*vec2(1.6,4.)-t*.94))+.51*vec2(n(p*9.-t),n(p*11.+t*1.4))+.24*vec2(n(p*23.+t*2.),n(p*28.-t*2.));
vec2 uv=clip.xy/clip.w*.5+.5;uv.y=1.-uv.y;
vec3 r=texture2D(refl,clamp(uv+a*vec2(.064,.183)*min(1.,14./z),.001,.999)).rgb;
vec3 N=normalize(vec3(a.x*.49,1.,a.y*.58));float f=pow(1.-clamp(dot(N,v),0.,1.),4.);
vec3 col=mix(vec3(.002,.104,.128)*(1.+a.y*.97),r,.089+.83*f);
float g=max(0.,dot(reflect(-v,N),normalize(vec3(.69,.48,-.65))));
col+=vec3(1.,.84,.51)*(pow(g,160.)*4.+pow(g,15.)*.09)+smoothstep(.83,1.07,a.y)*.6;
vec3 q=w-bridgePos;
float d=abs(dot(q,vec3(bridgeDir.z,0.,-bridgeDir.x))-1.65+a.y*.23);
float shade=(1.-smoothstep(2.3,4.8,d))*(1.-smoothstep(15.,23.,abs(dot(q,bridgeDir))));
col*=mix(vec3(1.),vec3(.17,.31,.43),shade);
gl_FragColor=vec4(mix(col,vec3(.83,.72,.6),smoothstep(60.,155.,z)),1.);
#include <colorspace_fragment>
}`})
let water=mesh(scene,new T.PlaneGeometry(850,850),waterMat);water.rotation.x=-pi/2;water.castShadow=false
const gulls=[]
for(let i=0;i<21;i++){let o=group(scene);for(let d of [-1,1])tube(o,iron,[V(),V(d*.54,.29,0),V(d*1.07,.14,.31)],.033);gulls.push(o)}
const chrome=mat(0xcbd4d8,{shininess:48,specular:0xffffff}),leather=mat(0xf5c994),glass=mat(0x79c2cb,{transparent:true,opacity:.32,shininess:95,specular:0xffffff,depthWrite:false})
function boat(id){
let p=group(scene),color=['#b52b19','#12528d','#f2a628','#267264'][id],paint=mat(0xffffff,{map:tex(512,256,(c,w,h)=>{c.fillStyle=color;c.fillRect(0,0,w,h);for(let i=0;i<3100;i++){c.fillStyle=i%2?'#29040414':'#ffab7e10';c.fillRect(rnd(0,w),rnd(0,h),rnd(3,104),rnd(.4,2))}let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#290713ed');g.addColorStop(1,'#7c111000');c.fillStyle=g;c.fillRect(0,0,w,h)}),shininess:38,specular:0x986453}),wood=mat(0xffffff,{map:tex(1024,2048,(c,w,h)=>{
c.fillStyle=color;c.fillRect(0,0,w,h);for(let i=0;i<25000;i++){c.fillStyle=rnd()>.51?'#39060817':'#ffad6d17';c.fillRect(rnd(0,w),rnd(0,h),rnd(1,4),rnd(3,154))}
for(let i=0;i<=18;i++){c.fillStyle='#ffd990';c.fillRect(i*w/18,0,i===1||i===17?10:4,h)}
c.fillStyle='#620f0c';c.strokeStyle='#ffdfa1';c.lineWidth=9;c.beginPath();c.ellipse(512,1780,151,129,0,0,tau);c.fill();c.stroke();c.fillStyle='#fff1c7';c.textAlign='center';c.font='italic 900 170px Arial';c.fillText([27,14,61,8][id],512,1838)
}),shininess:49,specular:0x825342})
let W=z=>1.635-.019*(z-.86)**2-.073*max(0,-z-.47)**2,H=(x,z)=>1.02+.022*z*z-.169*x*x,F=(x,z)=>[x*W(z),H(x,z),z]
skin(p,paint,50,26,(u,v)=>{let z=3.23-6.99*u,x=cos(v*pi);return [x*W(z)*(1-.27*sin(v*pi)**2),H(x,z)-1.68*sin(v*pi),z]})
skin(p,paint,36,6,(u,v)=>{v=1-v;let x=u*2-1;return [x*W(3.23)*(1-v*.18),H(x,3.23)-v*1.48,3.23-v*.22]})
let deck=skin(p,wood,36,48,(u,v)=>F(u*2-1,3.23-v*6.99)),g=deck.geometry,ix=[]
for(let i=0;i<g.index.count;i+=6){let q=g.index.getX(i),x=q%37,z=floor(q/37);if(x<4||x>=32||z<10||z>=30)ix.push(...g.index.array.slice(i,i+6))}g.setIndex(ix)
for(let d of [-1,1]){
tube(p,chrome,Array.from({length:19},(_,i)=>V(...F(d,3.23-i*.387))),.033)
tube(p,paint,Array.from({length:11},(_,i)=>V(...F(.78*d,1.77-i*.29))),.072)
for(let z of [1.94,2.48])oval(p,chrome,d*1.25,1.04+z*.017,z,.074,.051,.088)
rod(p,chrome,V(d*1.25,1.15,1.94),V(d*1.25,1.15,2.48),.031)
box(p,leather,d*.594,1.005,.49,1.04,.53,.22).rotation.x=.19
oval(p,leather,d*.594,1.255,.53,.526,.091,.124)
}
for(let j of [0,.82])tube(p,chrome,Array.from({length:21},(_,i)=>{let x=i/10-1;return V(x*1.53*(1-.12*j),H(x,3.23)-j,3.244-j*.156)}),.029)
for(let x of [-1,0,1])oval(p,chrome,x,.721,3.19,.057,.057,.04)
box(p,0x341816,0,.48,.26,2.55,.3,3.3);box(p,0x7f331b,0,.944,-.93,2.17,.4,.46)
let shield=(u,v)=>{let x=u*2-1;return [x*(1.34-v*.093),.94+v*.77*(1-x**4*.45),-1.35+1.55*x**4+v*.31]}
skin(p,glass,36,3,shield)
for(let v of [0,1])tube(p,chrome,Array.from({length:31},(_,i)=>V(...shield(i/30,v))),.033)
for(let u of [0,.5,1])rod(p,chrome,V(...shield(u,0)),V(...shield(u,1)),.03)
oval(p,0x163455,-.54,1.22,.17,.454,.523,.3);oval(p,iron,-.54,1.654,.163,.236,.26,.257);oval(p,mat(0x27334b,{specular:0xffffff,shininess:22}),-.54,1.747,.163,.253,.228,.276)
for(let d of [-1,1])rod(p,0x224873,V(-.54+d*.34,1.42,.13),V(-.54+d*.25,1.19,-.59),.13,.088)
return p}
const keys={},params=new URLSearchParams(location.search),manual=params.has('manual'),auto=params.has('auto'),c=hud.getContext('2d')
let time,paused,mute=false,msg,until,boats=[],player,ac,engine,noise
const foamTex=tex(128,128,c=>{for(let i=0;i<4200;i++){let a=rnd(0,tau),r=rnd(0,63);c.fillStyle='rgba(255,255,255,'+rnd(.16,.89)+')';c.fillRect(64+r*sin(a),64+r*cos(a),rnd(1,4),rnd(1,4))}})
function mist(){let geo=new T.BufferGeometry(),arr=new Float32Array(3*1350);geo.setAttribute('position',new T.BufferAttribute(arr,3));let o=new T.Points(geo,new T.PointsMaterial({size:.34,map:foamTex,transparent:true,depthWrite:false,opacity:.82}));o.frustumCulled=false;o.renderOrder=3;scene.add(o);return o}
function wake(){let o=skin(scene,new T.MeshBasicMaterial({map:foamTex,transparent:true,opacity:.82,depthWrite:false}),1,46,()=>[0,0,0]);o.frustumCulled=o.castShadow=false;o.material.map=foamTex.clone();o.material.map.repeat.set(1,10);return o}
for(let i=0;i<4;i++)boats.push({id:i,p:boat(i),spray:mist(),wakes:[wake(),wake(),wake()]})
function world(b,dt){let a=heading(b.s),origin=at(b.s,b.x),v=b.v/26;b.p.position.copy(origin);b.p.position.y=-.1+.05*sin(time*8+b.id);b.p.rotation.set(.042*v,-a-b.yaw,-.094-b.slip*.022+.035*sin(time*3+b.id),'YXZ')
if(time-b.last>.04){b.trail.unshift([origin,a+b.yaw]);b.trail.length=min(48,b.trail.length);b.last=time}
}
function spray(b){let v=min(1.25,b.v/24),attr=b.spray.geometry.attributes.position,angle=heading(b.s)+b.yaw,origin=b.p.position
for(let i=0;i<attr.count;i++){let d=i%2?1:-1,f=(i*.732+time*1.65)%1,r=(i*.45735)%1,x=d*(1.31+f*(.7+r*2.1)*v+.19*sin(i*6.7)),z=.2+r*3.4+f*4.5*v,y=.075+v*(4*f*(1-f)*(.18+.78*((i*.618)%1)**4)+.1*sin(i*91));attr.setXYZ(i,origin.x+x*cos(angle)-z*sin(angle),y,origin.z+z*cos(angle)+x*sin(angle))}
attr.needsUpdate=true;b.spray.material.size=v*.235
b.wakes.forEach((o,j)=>{let g=o.geometry.attributes.position;for(let i=0;i<47;i++){let [p,a]=b.trail[i],k=i/46;for(let h=0;h<2;h++){let x=(j-1)*(1.63+5*k)+(h-.5)*(j===1?2.67:1.46+2*k),z=2.48;g.setXYZ(i*2+h,p.x+cos(a)*x-sin(a)*z,.045+.044*sin(i*38+time*12),p.z+sin(a)*x+cos(a)*z)}}g.needsUpdate=true;o.material.opacity=v*(j===1?.24:.79)})
}
function reset(){time=until=0;paused=false;player=boats[0];boats.forEach((b,i)=>{Object.assign(b,{s:[0,11,18,-10][i],x:[2,-3,6,-5][i],yaw:.09,slip:0,v:17,gate:0,charge:0,boost:0,last:-1,end:0,hit:0,trail:[]});for(let n=0;n<48;n++)b.trail.push([at(b.s-n,b.x),heading(b.s-n)]);world(b,0)});draw()}
function say(s){msg=s;ping(s==='IMPACT'?84:620);until=time+1.14}
function tick(dt){if(paused||player.end)return;time+=dt
for(let b of boats){if(b.end)continue
let i=b.id,bot=i||auto,s=mod(b.s),target=i?[-1,-4,4,-7][i]+1.6*sin(s*.05+i):2.3*sin(s*.06)+line(s+7),turn=bot?clamp((target-b.x)*.21-b.slip*.083,-1,1):+(keys.ArrowRight||keys.KeyD||0)-(keys.ArrowLeft||keys.KeyA||0)
let throttle=bot||keys.ArrowUp||keys.KeyW,brake=keys.ArrowDown||keys.KeyS
if(b.charge&&(bot||keys.Space)&&b.boost<=0){b.charge--;b.boost=1.85;if(!i)ping(152)}
b.boost=max(0,b.boost-dt);b.hit=max(0,b.hit-dt)
b.v+=((b.boost>0?39:throttle?[28,25.5,25,26][i]:brake?0:12)-b.v)*dt*1.42
b.slip+=(turn*min(13,b.v*.58)-b.slip)*dt*3.48;b.x+=dt*b.slip;b.yaw+=dt*4*(.032*b.slip-b.yaw)
let bend=heading(s+1)-heading(s-1)
b.s+=dt*b.v*cos(b.yaw)*clamp(1/(1-b.x*sin(bend)*.5),.68,1.55)
let limit=abs(s-37)<5?8.76:width(s)-2.36
function crash(){if(b.hit<=0){b.v*=.54;b.hit=.78;if(!i)say('IMPACT')}}
if(abs(b.x)>limit){b.x=Math.sign(b.x)*limit;b.slip=-Math.sign(b.x)*5;crash()}
if(abs(s-reef)<10&&abs(b.x-7)<3.14){b.x=b.x<7?3.82:10.18;b.slip=0;crash()}
for(let other of boats)if(other!==b&&!other.end&&abs(b.s-other.s)<5.85&&abs(b.x-other.x)<3.08){let d=b.x>=other.x?1:-1;b.slip=d*6;other.slip=-d*6;b.x+=d*.1;crash()}
let next=gates[b.gate%gates.length]+floor(b.gate/gates.length)*L
if(b.s>=next&&b.gate<2*gates.length){let error=abs(b.x-offsets[b.gate%gates.length]);b.gate++;if(error<3.28){if(!i)say(b.charge<3?'CLEAN GATE    +1':'CLEAN GATE    MAX');b.charge=min(3,b.charge+1)}else if(error>10){b.v*=.61;if(!i)say('WIDE   − SPEED')}else if(!i)say('GATE  '+b.gate)}
if(b.s>=2*L)b.end=time;world(b,dt)}
}
function draw(){sound();
for(let boat of boats){let shade=clamp((5.3-abs(mod(boat.s)-37))/3,0,1)
boat.p.traverse(o=>{if(o.material&&o.material.map){o.material.color.setScalar(1-.68*shade)}})}let b=player,a=heading(b.s),p=b.p.position.clone(),dir=V(sin(a),0,-cos(a))
cam.position.copy(p).addScaledVector(dir,-7.69).addScaledVector(right(a),-1.49-b.slip*.084);cam.position.y=2.54+.04*sin(time*7)
cam.lookAt(cam.position.clone().addScaledVector(dir,15).addScaledVector(right(a),1.35+b.slip*.21).setY(1.11))
cam.fov=55+max(0,b.v-28)*.64;cam.updateProjectionMatrix()
gulls.forEach((o,i)=>{o.position.copy(at(26+i*31+time*2,12*sin(i*73+time*.72),12+sin(i*53+time)*3));o.rotation.z=.3*sin(i+time);o.scale.y=.83+sin(time*5+i)*.64})
boats.forEach(spray);sky.position.copy(cam.position);for(let [o,v] of clouds)o.position.copy(v).add(cam.position)
mirror.copy(cam);mirror.position.y*=-1;mirror.rotation.x*=-1;mirror.rotation.z*=-1
water.visible=false;waterMat.uniforms.t.value=time;renderer.setRenderTarget(reflection);renderer.render(scene,mirror);renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(null);water.visible=true;renderer.render(scene,cam)
ui()}
function rank(){return boats.filter(b=>b!==player&&(b.end?(!player.end||b.end<player.end):b.s>player.s)).length+1}
function ui(){c.clearRect(0,0,1280,720);c.shadowBlur=6;c.shadowColor='#0009';c.shadowOffsetY=2
function label(x,y,s,size,color='#fff',align='left'){c.fillStyle=color;c.font='italic 900 '+size+'px Arial';c.textAlign=align;c.fillText(s,x,y)}
function panel(x,y,w,h){c.save();c.shadowBlur=0;c.fillStyle='#072032c4';c.beginPath();c.roundRect(x,y,w,h,12);c.fill();c.restore()}
panel(20,20,199,93);panel(1087,20,173,85);panel(1035,574,225,128)
let gold='#ffe191';label(38,49,'POS',15,gold);label(34,98,rank(),53);label(69,96,'/ 4',24);label(124,49,'LAP',15,gold);label(119,96,min(2,1+floor(player.s/L))+' / 2',32)
label(1240,58,time.toFixed(2)+' s',24,'white','right')
let passed=player.gate-(player.s>=L?11:0)
if(!auto&&passed<11){
let delta=offsets[passed]-player.x
c.fillStyle='#071829a8';c.fillRect(1108,94,134,4)
c.fillStyle='#58ffe3';c.fillRect(1154,94,42,4)
c.fillStyle=gold;c.beginPath();c.arc(1175-clamp(delta,-10,10)*6.45,96,5,0,tau);c.fill()}
label(1240,86,'GATES    '+passed+' / 11',15,gold,'right')
label(1161,650,Math.round(player.v*3.6),63,'white','right');label(1168,649,'KM/H',19,gold)
let active=player.boost>0
if(active){c.fillStyle='#55f8e3';c.fillRect(1053,590,189*player.boost/1.85,5)}
label(1052,680,active?'TURBO':touch?'BOOST':'SPACE',14,active?'#58ffe3':gold)
for(let j=0;j<3;j++){c.fillStyle=j<player.charge?gold:'#ffffff54';c.fillRect(1125+j*41,670,36,10)}
let xy=b=>[56+point(b.s).x*.61,616+point(b.s).z*.61]
c.lineJoin='round';c.lineCap='round'
c.beginPath();for(let i=0;i<=200;i++)c.lineTo(...xy({s:i*L/200}));c.strokeStyle='#092338cc';c.lineWidth=14;c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.stroke()
for(let [i,s] of gates.entries()){let [x,y]=xy({s});c.fillStyle=i===passed?gold:'#8aa3b3';let r=i===passed?5:2;c.fillRect(x-r,y-r,r*2,r*2)}
for(let b of [...boats].reverse()){c.beginPath();c.arc(...xy(b),b.id?4:7,0,tau);c.lineWidth=2;c.strokeStyle='#06223a';c.stroke();c.fillStyle=b.id?'#fff':'#ff5125';c.fill()}
function banner(str){panel(490,31,300,43);label(640,59,str,18,gold,'center')}
if(until>time)banner(msg)
else if(!auto&&!touch&&time<6)banner(time<2?'↑  GAS     ←  STEER  →':'AIM FOR THE GREEN ZONE')
else if(player.charge&&!active&&!auto)banner(touch?'TAP BOOST':'SPACE    •    BOOST')
if(touch){for(let [x,y,str] of [[102,475,'◀'],[262,475,'▶'],[1010,475,'▼'],[1170,475,'▲'],[1090,326,'BOOST'],[923,44,'P'],[997,44,'M'],[1068,44,'R']]){c.fillStyle='#09233269';c.beginPath();c.arc(x,y,y===44?30:61,0,tau);c.fill();label(x,y+9,str,24,'white','center')}}
if(mute)label(1241,130,'MUTED',14,'white','right')
if(paused||player.end){c.fillStyle='#12222bcc';c.fillRect(0,226,1280,260);label(640,333,paused?'PAUSED':'FINISH   '+rank()+' / 4',59,'white','center');label(640,397,paused?'P   RESUME      R   RESTART':time.toFixed(2)+' s     •     R   RACE AGAIN',24,gold,'center')}
}
function step(ms){while(ms>1e-6){let d=min(ms,1000/60);tick(d/1000);ms-=d}draw()}
window.lab={step,reset,inspect:()=>({time,rank:rank(),paused,mute,L,boats:boats.map(({s,x,v,end,charge,boost,gate})=>({s,x,v,end,charge,boost,gate}))})}
onkeydown=e=>{keys[e.code]=true;if(e.repeat)return;if(e.code==='KeyR')reset();if(e.code==='KeyP')paused=!paused;if(e.code==='KeyM')mute=!mute}
onkeyup=e=>keys[e.code]=false
onblur=()=>{for(let k in keys)keys[k]=false}
let touch=navigator.maxTouchPoints>0,touches={},vol,wind
function unlock(){if(ac){ac.resume();return}ac=new AudioContext();vol=ac.createGain();vol.gain.value=0;vol.connect(ac.destination);engine=ac.createOscillator();engine.type='triangle';engine.connect(vol);engine.start()
let buf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),ch=buf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1
noise=ac.createBufferSource();noise.buffer=buf;noise.loop=true;wind=ac.createGain();wind.gain.value=.13;noise.connect(wind);wind.connect(vol);noise.start()}
function sound(){if(!ac)return;let t=ac.currentTime;vol.gain.setTargetAtTime(mute||paused||player.end?0:.094,t,.045);engine.frequency.setTargetAtTime(49+3.27*player.v+2*sin(time*31),t,.04);wind.gain.setTargetAtTime(.036+player.v*.007,t,.04)}
function ping(hz){if(!ac)return;let t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(hz*1.6,t+.17);o.connect(g);g.connect(vol);g.gain.exponentialRampToValueAtTime(.002,t+.26);o.start();o.stop(t+.27)}
addEventListener('keydown',unlock)
function handle(e){let x=e.clientX/innerWidth*1280,y=e.clientY/innerHeight*720;if(y<100&&(x<887||x>1100))return;let k=y<100?(x<960?'KeyP':x<1034?'KeyM':'KeyR'):x<180?'ArrowLeft':x<640?'ArrowRight':y<405?'Space':x<1090?'ArrowDown':'ArrowUp';if(k===touches[e.pointerId])return;keys[touches[e.pointerId]]=false;touches[e.pointerId]=k;onkeydown({code:k})}
onpointerdown=e=>{unlock();if(e.pointerType==="mouse"&&!touch)return;touch=true;handle(e)}
onpointermove=e=>{if(touches[e.pointerId])handle(e)}
onpointerup=onpointercancel=e=>{keys[touches[e.pointerId]]=false;delete touches[e.pointerId]}
reset()
let last=performance.now()
function frame(now){step(min(100,now-last));last=now;requestAnimationFrame(frame)}
if(!manual)requestAnimationFrame(frame)
