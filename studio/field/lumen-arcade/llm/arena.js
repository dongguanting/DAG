const T=THREE,V=T.Vector3,pi=Math.PI,{sin,cos,abs,hypot,min,max}=Math,
R=new T.WebGLRenderer({canvas:world,antialias:true,preserveDrawingBuffer:true}),S=new T.Scene,C=new T.PerspectiveCamera(70,1,.04,100)
S.background=new T.Color(0x85beff); S.fog=new T.FogExp2(0x506cb7,.036)
let seed=9;function rand(){return (seed=seed*16807%2147483647)/2147483647}
function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
const group=(p,x=0,y=0,z=0)=>put(p,new T.Group,x,y,z),materials={},unit=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,9),plane=new T.PlaneGeometry()
function mesh(p,g,c,x,y,z,w=1,h=1,d=1){
 let m=c.isMaterial?c:(materials[c]??=new T.MeshBasicMaterial({color:c}))
 let o=put(p,new T.Mesh(g,m),x,y,z);o.scale.set(w,h,d);return o
}
const box=(p,c,...a)=>mesh(p,unit,c,...a),orb=(p,c,...a)=>mesh(p,ball,c,...a)
function bar(p,c,a,b,r){let u=new V(...a),v=new V(...b),o=box(p,c,...u.clone().lerp(v,.5).toArray(),r,r,u.distanceTo(v));o.lookAt(v);return o}
function texture(w,h,draw){let a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'));let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;return t}
const halo=texture(128,128,g=>{let a=g.createRadialGradient(64,64,0,64,64,64);[1,.45,.16,.045,0].forEach((v,i)=>a.addColorStop(i/4,'rgba(255,255,255,'+v+')'));g.fillStyle=a;g.fillRect(0,0,128,128)})
function glow(p,c,x,y,z,s,alpha=.6){let o=put(p,new T.Sprite(new T.SpriteMaterial({map:halo,color:c,blending:T.AdditiveBlending,depthWrite:false,opacity:alpha})),x,y,z);o.scale.setScalar(s);return o}
const ink=0x10142b,steel=0x293451,gold=0xffbf66,red=0xff4137,blue=0x38faff,orange=0xff7128,arch=group(S),blocks=[]
// Combine rigid, solid architecture into one draw call with baked shading.
function bake(p){
 let a=[],b=[],uv=[],v=new V,n=new V,del=[]
 p.updateWorldMatrix(true,true);let inv=p.matrixWorld.clone().invert()
 p.traverse(o=>{if(!o.isMesh||o.material.map||o.material.transparent)return
 let m=inv.clone().multiply(o.matrixWorld),g=o.geometry.attributes,id=o.geometry.index,c=o.material.color
 for(let i=0;i<(id?id.count:g.position.count);i++){
 let k=id?id.getX(i):i;v.fromBufferAttribute(g.position,k).applyMatrix4(m);a.push(v.x,v.y,v.z)
 n.fromBufferAttribute(g.normal,k).transformDirection(m);let f=.79+.19*n.y+.12*n.z-.08*n.x;b.push(c.r*f,c.g*f,c.b*f)}
 del.push(o)})
 del.forEach(o=>o.removeFromParent());let geo=new T.BufferGeometry
 for(let [key,x] of [['position',a],['color',b]])geo.setAttribute(key,new T.Float32BufferAttribute(x,3))
 mesh(p,geo,new T.MeshBasicMaterial({vertexColors:true}),0,0,0)
}
const names=['夜市','ラーメン','大黒屋','喫茶','金魚','たこ焼','青空','寿司','焼肉','月光','一番','温泉'],signs={}
function sign(p,i,x,y,z,w,h,rot=0){
 i=(i+120)%12;let k=i+(h>w?'v':'h')
 let m=signs[k]??=new T.MeshBasicMaterial({side:T.DoubleSide,map:texture(h>w?128:512,h>w?512:128,g=>{
 let {width:W,height:H}=g.canvas,bg=['#ff303b','#ffebac','#16e6fc','#fa548e','#ff8d25','#293780'][i%6],fg=[1,2,4].includes(i%6)?'#41142b':'#fffddc'
 g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(7,7,W-14,H-14)
 g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;g.font='900 96px sans-serif'
 let t=names[i];if(h>w)[...t].forEach((l,j)=>g.fillText(l,64,22+(j+.5)*470/t.length));else g.fillText(t.split('').join(' '),256,68,460)
 })})
 mesh(p,plane,m,x,y,z,w,h).rotation.y=rot
}
function lantern(p,x,y,z){orb(p,0xff5825,x,y,z,.22,.36,.22);for(let a of [-1,1])box(p,ink,x,y+a*.32,z,.24,.09,.22)
 for(let j=-2;j<3;j++)box(p,0xffab49,x,y+j*.094,z,.395,.018,.32)
 glow(p,0xff5816,x,y,z+.1,1.9)}
for(let s of [-1,1]){
 for(let i=-5;i<=5;i++){
 let z=i*5,p=group(arch,s*10,0,z);p.rotation.y=-s*pi/2
 box(p,ink,0,6,-1,5,12,2)
 for(let j of [0,1,2]){
 let y=1.65+j*3.56
 box(p,j?rand()>.45?0x6e5680:0xfba66d:gold,0,y,.02,4.65,2.56,.1)
 for(let l=-5;l<=5;l++)box(p,ink,l*.44,y,.14,.07,2.7,.18)
 box(p,steel,0,y+1.55,.38,5,.32,1)
 if(j){for(let l=-9;l<=9;l++)box(p,ink,l*.26,y-.77,.9,.045,1.13,.05)
 box(p,ink,0,y-.21,.9,5,.09,.09)
 sign(p,i*3+j+s,0,y+1,.99,3.1,.81)
 }else{box(p,0x4b2132,0,.54,.6,5,1.08,1.2);box(p,gold,0,1.09,.62,5,.07,1.3)
 for(let l=-7;l<=7;l++)box(p,l%2?0xffdb99:red,l*.33,2.94,.92,.335,.13,2).rotation.x=.32
 sign(p,i-s,0,3.52,1,4.2,.91)
 for(let l of [-2,-1,1,2])lantern(p,l,2.22,1.62)}
 }
 let y=5.8+rand()*2
 box(p,ink,-2,y,1.7,.24,4,1.18)
 sign(p,i+s*4,-2+s*.14,y,1.7,1.08,3.9,s*pi/2)
 glow(p,i%2?0xff394b:0x38dbff,-2,y,2.35,5,.42)
 }
 for(let z of [-15,-6,5,14]){
 let x=s*6.25,p=group(arch,x,0,z);blocks.push([x,z,1.32,1.85])
 p.rotation.y=-s*pi/2
 box(p,0x34192c,0,.59,0,3.54,1.18,2.32)
 box(p,0xc96939,0,1.15,0,3.66,.12,2.55)
 for(let l of [-1.65,1.65]){box(p,ink,l,1.5,-.84,.13,3,.13);lantern(p,l*.81,2.12,1)}
 for(let j=-6;j<=6;j++){box(p,j%2?0xffd690:s===1?red:0x176cac,j*.3,2.88,0,.303,.17,2.95).rotation.x=.19
 box(p,j%2?0xffd690:s===1?red:0x176cac,j*.3,2.46,1.42,.3,.36,.08)}
 sign(p,z,0,1.82,-.73,2.42,.71)
 for(let l of [-1,1])sign(p,z+s,1.72*l,1.91,0,2.1,.84,l*pi/2)
 for(let j=-4;j<=4;j++)orb(p,0xfff4cf,j*.31,1.27,.72,.14,.09,.14)
 glow(p,0xff7c21,0,1.84,1.3,4)
 }
 for(let z of [-10,10,20,-20]){
 let p=group(arch,s*8,0,z);blocks.push([s*8,z,.52,.81]);p.rotation.y=-s*pi/2
 box(p,red,0,1.16,0,1.56,2.32,1);box(p,0xfffedf,0,1.59,.52,1.38,1.2,.08);box(p,ink,0,.4,.52,1.13,.32,.05)
 for(let i=-3;i<=3;i++)for(let j=0;j<3;j++)box(p,[red,steel,gold,blue][~~(rand()*4)],i*.18,1.23+j*.36,.58,.12,.25,.09)
 }
}
for(let j=0;j<20;j++){
 let pt=(j,z)=>[10.1*cos(pi*j/20),10.6+5*sin(pi*j/20),z]
 let a=pt(j,0),b=pt(j+1,0)
 box(arch,j%2?0x3860a4:0x4878ad,(a[0]+b[0])/2,(a[1]+b[1])/2,0,hypot(a[0]-b[0],a[1]-b[1])+.05,.1,66).rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0])
 bar(arch,ink,pt(j,-32),pt(j,32),.22)
 for(let z=-30;z<=30;z+=5)bar(arch,ink,pt(j,z),pt(j+1,z),.31)
}
for(let s of [-1,1]){
 for(let i=-8;i<=8;i++){let h=7+rand()*17;box(arch,steel,i*3,h/2,s*35,3,h,4)
 for(let j=0;j<7;j++)box(arch,rand()>.45?gold:blue,i*3,j*2+2,s*32.94,1.69,.4,.05)}
 box(arch,ink,0,7,s*23,20,.55,.5);sign(arch,0,0,7,s*22.6,6,1.4)
 glow(arch,0x55cbff,0,3,s*22,19,.93)
 for(let x of [-8,-4,4,8])box(arch,ink,x,3.5,s*23,.3,7,.4)
}
bake(arch)
// Paper carp with pleated silk fins and hand patterned scales
const fish=group(S,0,5.53,0)
let scales=texture(1024,512,g=>{
 g.fillStyle='#ff3024';g.fillRect(0,0,1024,512)
 for(let x=750;x>=50;x-=48)for(let j=-1;j<12;j++){
 g.beginPath();g.arc(x,j*48+(x%96<48?24:0),38,0,pi*2);g.fillStyle=rand()<.11?'#ffb148':'#ff4323';g.fill();g.strokeStyle='#ff8951';g.lineWidth=4;g.stroke()}
 for(let i=0;i<1024;i+=19){g.fillStyle='#6f080c44';g.fillRect(i,0,3,512)}
})
let carp=new T.SphereGeometry(1,64,32);carp.rotateZ(pi/2)
let pos=carp.attributes.position
for(let i=0;i<pos.count;i++){let x=pos.getX(i),r=1+.42*x;pos.setXYZ(i,x*3,pos.getY(i)*r*1.08,pos.getZ(i)*r*.91);carp.attributes.uv.setXY(i,.5+x*.5,.5+Math.atan2(pos.getY(i),pos.getZ(i))/(2*pi))}
mesh(fish,carp,new T.MeshBasicMaterial({map:scales}),0,0,0)
for(let s of [-1,1]){
 orb(fish,0xffdc83,2.11,.22,s*.83,.35,.36,.17);orb(fish,ink,2.14,.22,s*.95,.24,.25,.11);orb(fish,0xffffdd,2.22,.29,s*1.05,.075,.075,.035)
 for(let k=0;k<18;k++){
 let t=k/17,c=k%3?0xff4425:0xffa74c
 barLocal(fish,c,[-2.45,0,0],[-4.49+.98*t,s*(.2+t*1.36),.43*sin(t*pi)],.116)
 barLocal(fish,c,[.99,-.14,s*.78],[-.45+t,-.5-.83*t,s*1.55],.086)}
 let path=new T.CatmullRomCurve3([[2.86,-.3,.24*s],[3.33,-.48,.66*s],[3.06,-.84,1*s],[2.2,-1,1.31*s],[1.89,-1.24,1.43*s]].map(a=>new V(...a)))
 mesh(fish,new T.TubeGeometry(path,22,.029,5),gold,0,0,0)
}
function barLocal(p,c,a,b,r){let v=new V(...b).sub(new V(...a)),o=box(p,c,...new V(...a).lerp(new V(...b),.5).toArray(),r,r,v.length());o.quaternion.setFromUnitVectors(new V(0,0,1),v.normalize())}
for(let i=-15;i<11;i++)barLocal(fish,i%3?red:gold,[i*.1,.61,0],[i*.1-.56,1.27+.21*cos(i*.13),0],.115)
orb(fish,gold,2.9,-.19,0,.13,.24,.42)
for(let x of [-1.8,1.4])box(fish,ink,x,5,0,.024,9,.024)
bake(fish); glow(fish,0xff2811,0,0,0,9,.69)
const ring=group(S),rim=new T.MeshBasicMaterial({color:gold,side:T.DoubleSide})
for(let r of [3.25,3.57])mesh(ring,new T.RingGeometry(r-.06,r,96),rim,0,.035,0).rotation.x=-pi/2
for(let j=0;j<48;j++){let a=j*pi/24;box(ring,rim,3.42*sin(a),.06,3.42*cos(a),.27,j%4?.055:.28,.11).rotation.y=a}
const drops=new T.BufferGeometry,pts=[]
for(let i=0;i<1400;i++){let x=rand()*19-9.5,y=rand()*12,z=rand()*50-25;pts.push(x,y,z,x+.018,y+.16,z)}
drops.setAttribute('position',new T.Float32BufferAttribute(pts,3))
S.add(new T.LineSegments(drops,new T.LineBasicMaterial({color:0xc5efff,transparent:true,opacity:.34,depthWrite:false})))
const rt=new T.WebGLRenderTarget(640,360),mirror=new T.PerspectiveCamera,flip=new T.Matrix4().makeScale(1,-1,1)
const floor=mesh(S,plane,new T.ShaderMaterial({uniforms:{ref:{value:rt.texture},time:{value:0}},vertexShader:`
varying vec4 clip;varying vec3 wp;
void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=clip=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:`
uniform sampler2D ref;uniform float time;varying vec4 clip;varying vec3 wp;
float hash(vec2 p){return fract(sin(dot(p,vec2(43.23,77.51)))*3987.731);}
void main(){
 vec2 p=wp.xz*vec2(1.,1.7);p.x+=floor(p.y)*.5;
 float a=hash(floor(p*vec2(13.,49.))),b=hash(floor(p)),d=hash(floor(p*vec2(4.,17.)+vec2(0.,time)));
 vec2 uv=.5+.5*clip.xy/clip.w;
 uv+=vec2((a-.5)*.009,(a+d-1.)*.043+(b-.5)*.018);
 vec3 c=texture2D(ref,uv).rgb;
 vec2 q=abs(fract(p)-.5);
 float f=smoothstep(.478,.499,max(q.x,q.y));
 gl_FragColor=vec4((vec3(.009,.016,.034)+c*(.19+.29*b+.1*a))*(1.-.81*f),1.);
 #include <colorspace_fragment>
}`}),0,0,0,30,60);floor.rotation.x=-pi/2
function skater(team){
 let p=group(S),c=team?orange:blue,body=group(p,0,.95,0),legs=[],arms=[]
 orb(body,ink,0,.32,0,.286,.421,.194)
 orb(body,c,0,.46,0,.332,.233,.214)
 orb(body,ink,0,.863,0,.234,.261,.249)
 orb(body,c,0,.967,-.018,.254,.188,.249)
 orb(body,0x182040,0,.87,.088,.243,.128,.212)
 box(body,0xfffbd7,0,.884,.284,.272,.031,.031)
 for(let s of [-1,1]){
 orb(body,c,s*.238,.826,0,.045,.098,.099)
 let a=group(body,s*.311,.541,0),l=group(p,s*.142,.965,0)
 arms.push(a);legs.push(l)
 for(let [o,h,w] of [[a,.315,.094],[l,.431,.131]]){
 orb(o,ink,0,-h/2,0,w,h*.647,w)
 orb(o,c,0,-.04,0,w*1.09,.124,w*1.08)
 let bend=group(o,0,-h,0);bend.rotation.x=o===a?-1:.57
 orb(bend,steel,0,-h*.46,0,w*.87,h*.65,w*.91)
 orb(bend,c,0,-h*.81,0,w,.08,w)
 if(o===l){orb(bend,ink,0,-h,.085,.121,.108,.228);box(bend,c,0,-h-.072,.067,.161,.047,.44)}
 else orb(bend,ink,0,-h-.069,0,.092,.131,.092)
 }}
 glow(p,c,0,.15,0,1.63,.57)
 let shadow=mesh(p,plane,new T.MeshBasicMaterial({map:halo,transparent:true,color:0x01010a,depthWrite:false}),0,.026,0,2,1.25);shadow.rotation.x=-pi/2
 return (u,t)=>{p.visible=u.out<=0;p.position.set(u.x,-.053+.042*sin(t*2),u.z);p.rotation.y=u.dir
 body.rotation.x=.22;body.rotation.z=.16*sin(t)
 for(let j=0;j<2;j++){let s=j?1:-1;legs[j].rotation.set(-.28+s*.46*sin(t),0,s*(.22+.18*cos(t)));arms[j].rotation.set(.48-s*.87*sin(t),0,s*.42)}}
}
function paint(t){
 fish.rotation.set(0,-.32,.115+.038*sin(t));fish.position.y=5.54+.14*sin(t)
 ring.rotation.y=t*.22
 let a=drops.attributes.position;for(let i=1;i<a.array.length;i+=6){let v=(pts[i]+1200-t*9)%12;a.array[i]=v;a.array[i+3]=v+.16}a.needsUpdate=true
 floor.visible=false;mirror.copy(C);C.updateMatrixWorld();mirror.matrixAutoUpdate=false;mirror.matrix.multiplyMatrices(flip,C.matrixWorld)
 R.setRenderTarget(rt);R.render(S,mirror);R.setRenderTarget(null);floor.visible=true;floor.material.uniforms.time.value=t;R.render(S,C)
}
