'use strict'
const T=THREE,$=id=>document.getElementById(id),pi=Math.PI,{sin,cos,abs,hypot,min,max}=Math,V=(...a)=>new T.Vector3(...a)
let seed=224,rnd=()=>((seed=seed*16807%2147483647)/2147483647),pick=a=>a[Math.floor(rnd()*a.length)]
const R=new T.WebGLRenderer({antialias:true}),S=new T.Scene,C=new T.PerspectiveCamera(66,1,.035,105),H=new T.Scene,G=new T.PerspectiveCamera(52,1,.01,5)
document.body.prepend(R.domElement);R.autoClear=false
function resize(){C.aspect=G.aspect=innerWidth/innerHeight;C.updateProjectionMatrix();G.updateProjectionMatrix();R.setSize(innerWidth,innerHeight,false);if(window.lab)draw()}
onresize=resize;resize()
S.background=new T.Color(0x718fdc);S.fog=new T.FogExp2(0x778adc,.035)
for(let s of [S,H]){s.add(new T.HemisphereLight(0xc6ddff,0x986986,1.55));let l=new T.DirectionalLight(0xffd4ac,2.1);l.position.set(5,7,-4);s.add(l);l=new T.DirectionalLight(0x47dfff,1.25);l.position.set(-4,3,1);s.add(l)}
function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>add(p,new T.Group,...a),cache={},mat=c=>c.isMaterial?c:cache[c]??=new T.MeshStandardMaterial({color:c,metalness:.26,roughness:.45}),lit=c=>new T.MeshBasicMaterial({color:c}),cube=new T.BoxGeometry,ball=new T.SphereGeometry(1,20,14),quad=new T.PlaneGeometry
function mesh(p,g,c,x,y,z,w=1,h=1,d=1){let o=add(p,new T.Mesh(g,mat(c)),x,y,z);o.scale.set(w,h,d);return o}
const box=(p,c,...a)=>mesh(p,cube,c,...a),orb=(p,c,...a)=>mesh(p,ball,c,...a),plane=(p,c,...a)=>mesh(p,quad,c,...a)
function link(p,c,a,b,r,t=r,n=10){let v=b.clone().sub(a),o=mesh(p,new T.CylinderGeometry(t,r,v.length(),n),c,...a.clone().lerp(b,.5).toArray());o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o}
function paint(w,h,fn){let a=document.createElement('canvas');a.width=w;a.height=h;let c=a.getContext('2d'),rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)},txt=(s,x,y,f,k)=>{c.fillStyle=k;c.textAlign='center';c.font='900 '+f+'px sans-serif';c.fillText(s,x,y)};fn(c,rect,txt);let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function art(...a){return new T.MeshBasicMaterial({map:paint(...a),side:T.DoubleSide})}
const halo=paint(128,128,(c,r)=>{let g=c.createRadialGradient(64,64,0,64,64,64);[1,.46,.17,.05,0].forEach((a,i)=>g.addColorStop(i/4,'rgba(255,255,255,'+a+')'));r(0,0,128,128,g)})
function glow(p,x,y,z,w,color=0xff7b32,opacity=.62,h=w){let o=add(p,new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:true})),x,y,z);o.scale.set(w,h,1);return o}
const city=group(S),steel=lit(0x243049),trim=lit(0x51323a),gold=lit(0xffedb7),ink=lit(0x17192a),names=['錦 麺 堂','焼き鳥','茶 房','金魚亭','生ビール','寿 司','珈 琲','たこ焼','うどん','居酒屋'],reds=['#ae3425','#94352c','#19535b','#b17a23','#303450']
function noise(c,w,h){let a=c.getImageData(0,0,w,h);for(let i=0;i<a.data.length;i+=4){let v=26*rnd()-13;for(let j=0;j<3;j++)a.data[i+j]+=v}c.putImageData(a,0,0)}
function shop(k){return art(768,1024,(c,r,t)=>{
let color=pick(reds)
r(0,0,768,1024,'#382836')
for(let x=0;x<768;x+=18){r(x,0,16,1024,pick(['#44303a','#352839','#4c3438','#322534']));for(let i=0;i<30;i++)r(x+rnd()*16,rnd()*1024,1,rnd()*100,'#140c2033')}
for(let y of [45,345,688]){
let g=c.createLinearGradient(0,y,0,y+212);g.addColorStop(0,'#553639');g.addColorStop(.45,y>600?'#ffdd99':pick(['#785055','#ab6447','#322944']));g.addColorStop(1,'#412639')
r(28,y,712,217,g)
for(let j=0;j<95;j++)r(28+rnd()*680,y+15+rnd()*195,rnd()*34,rnd()*40,'#23172938')
for(let x=36;x<738;x+=42)r(x,y,4,221,'#2f2030')
for(let j=0;j<5;j++)r(28,y+j*53,712,4,'#291924')
for(let x=30;x<738;x+=174)r(x,y,12,221,'#241c29')
r(0,y+210,768,13,'#1d1826')
}
r(55,562,658,112,'#201620');r(62,567,644,99,color);r(69,573,630,87,'#35202a')
t(names[k%10],384,645,80,'#ffe1a3');for(let x of [120,648])t('◉',x,638,64,'#fa6742')
for(let x=225;x<530;x+=60){r(x,684,57,83,color);t('錦魚町商店街'[(x-225)/60],x+29,737,34,'#ffdfa5')}
for(let x of [45,585])for(let j=0;j<5;j++){r(x+28*j,718,25,112,'#ffdc99');Array.from(pick(['特製拉麺','餃子定食','手打蕎麦'])).forEach((s,i)=>t(s,x+28*j+12,740+i*20,18,'#411a1c'));t('五',x+28*j+12,820,17,'#bf3823')}
for(let x=0;x<768;x+=13)r(x,912,3,112,'#191727')
for(let j=0;j<5;j++){r(40+j*144,220,132,105,pick(reds));t(pick(names).slice(0,2),106+j*144,288,47,'#ebba83')}
noise(c,768,1024)
})}
const shops=names.map((_,i)=>shop(i)),vending=art(256,480,(c,r,t)=>{r(0,0,256,480,'#515479');r(8,7,240,466,'#acbedb');r(14,18,228,235,'#ecffff');for(let y=34;y<244;y+=54){for(let x=20;x<233;x+=22){r(x,y,17,35,pick([...reds,'#446cde','#f09f13']));r(x+4,y-6,9,6,'#8297bc');r(x,y+8,17,12,'#fff9');r(x+5,y+41,9,5,'#49eaff')}r(14,y+36,228,4,'#686eab')}r(149,264,88,103,'#252541');r(155,271,47,18,'#6cffee');r(177,309,50,5,'#ffaa31');r(33,387,190,52,'#272641');t('冷茶',77,322,44,'#2c5797');noise(c,256,480)})
const lantern=art(128,128,(c,r,t)=>{for(let j=0;j<128;j++)r(0,j,128,1,j%7===0?'#b64020':'hsl('+(12+24*sin(j*pi/128))+' 98% '+(50+30*sin(j*pi/128))+'%)');for(let x of [32,96])t('祭',x,85,54,'#963321')})
function lamp(p,x,y,z,s){orb(p,lantern,x,y,z,s,s*1.35,s);box(p,trim,x,y,z,s,.0+2.7*s,s);glow(p,x,y,z+s,s*10)}
const obstacles=[]
for(let side of [-1,1])for(let i=-6;i<=6;i++){
let z=i*6,p=group(city,side*8,0,z);p.rotation.y=-side*pi/2
plane(p,pick(shops),0,4,0,6,8)
for(let x of [-2.9,2.9])box(p,trim,x,4,.09,.21,8,.28)
for(let y of [3.65,6.1,7.99]){box(p,ink,0,y,.39,6,.16,1);box(p,steel,0,y+.1,.5,6,.09,1);box(p,trim,0,y+.65,.78,6,.08,.09);for(let x=-3;x<3;x+=.31)box(p,trim,x,y+.38,.78,.049,.54,.055)}
let col=lit(pick([0xbb3228,0x17656b,0x943038,0xae6424]))
for(let j=0;j<16;j++){let c=j%2?col:lit(0xd6ab89),x=(j-7.5)*.369;box(p,c,x,3.11,.74,.37,.06,1.61).rotation.x=.37;box(p,c,x,2.69,1.49,.37,.29,.05)}
box(p,gold,0,2.63,.24,5.3,.06,.08);glow(p,0,2.62,.44,6,0xffaa51,.65,1.65)
for(let x of [-2,-.7,.7,2])lamp(p,x,5.69,.98,.172)
let sign=group(p,-2.33,4.46,1.14);sign.rotation.y=pi/2
plane(sign,art(96,256,(c,r,t)=>{r(0,0,96,256,pick(['#ffcb76','#e6522b','#ffe39f']));Array.from(pick(['ラーメン','珈琲店','甘味処','居酒屋'])).forEach((s,j)=>t(s,48,61+j*57,51,'#552433'));noise(c,96,256)}),0,0,0,.63,1.62);glow(sign,0,0,0,2)
if(i%2===0){for(let x of [-2.19,-1.08]){box(p,steel,x,1,.52,1.1,2,.89);plane(p,vending,x,1,.98,1.09,2);glow(p,x,1.52,1,2.9,0x719bff,.65)}}
else for(let x of [-2,2])lamp(p,x,2,1,.25)
if(i%2===0){
let a=group(p,1,0,3.58);obstacles.push([side*4.42,z+side, .82,1.54]);box(a,ink,0,.58,0,3,1.16,1.58)
for(let j=-1.43;j<1.5;j+=.13)box(a,trim,j,.61,0,.1,1,1.61)
box(a,trim,0,1.17,0,3.17,.09,1.72)
for(let x of [-1.42,1.42])for(let v of [-.68,.68])box(a,trim,x,1.84,v,.09,1.36,.09)
for(let v of [-1,1])box(a,col,0,2.54,v*.49,3.23,.12,1.18).rotation.x=v*.39
box(a,gold,0,2.27,0,2.8,.05,.08)
for(let x of [-1,0,1])lamp(a,x,1.95,.66,.16)
let kind=((i/2+8+(side>0?1:0))%3),fabric=[lit(0x91392e),lit(0x185564),lit(0x8b4730)][kind]
for(let v of [-1,1]){
let sign=group(a,v*1.53,0,0);sign.rotation.y=v*pi/2
let label=['鶏 串','甘 味','お 茶'][kind]
plane(sign,art(256,96,(c,r,t)=>{r(0,0,256,96,'#513040');r(4,5,248,86,'#ffdc8f');t(label,128,72,60,'#632424')}),0,2.19,.01,1.41,.46)
for(let j=0;j<10;j++)box(sign,trim,-.72+j*.16,.58,.02,.135,1.06,.06)
box(sign,fabric,0,.68,.086,1.14,.66,.04)
plane(sign,art(160,88,(c,r,t)=>{r(0,0,160,88,['#91392e','#185564','#8b4730'][kind]);t(['炭 火','団 子','抹 茶'][kind],80,65,43,'#ffe4b6')}),0,.68,.11,1.06,.59)
glow(sign,0,2.02,.07,2.3,0xff8630,.42)
}
for(let j=0;j<6;j++){box(a,fabric,-1.27+.505*j,2.13,.86,.484,.49,.035);box(a,gold,-1.27+.505*j,1.95,.88,.48,.017,.013)}
for(let x of [-1.1,0,1.1]){
box(a,trim,x,1.25,0,.93,.092,1.4)
if(kind===0){
box(a,0x28354c,x,1.34,0,.78,.14,1.13)
for(let k=-2;k<=2;k++){
box(a,gold,x+k*.15,1.44,.08,.018,.018,1.19)
for(let y of [-.33,-.11,.11,.33])orb(a,0xc95723,x+k*.15,1.45,y,.07,.071,.091)}
}else if(kind===1){
for(let d of [-.37,.31]){
link(a,0x65809b,V(x,1.29,d),V(x,1.42,d),.31,.31,24)
for(let k=0;k<7;k++)orb(a,[0xe89585,0xa0b775,0xffda9c][k%3],x+.205*cos(k*pi/3),1.45,d+.205*sin(k*pi/3),.095,.095,.095)}
}else{
for(let k of [-1,0,1])for(let d of [-.42,0,.42]){
let X=x+k*.27
link(a,0x1d6953,V(X,1.29,d),V(X,1.68,d),.116,.116);link(a,gold,V(X,1.56,d),V(X,1.6,d),.12,.12)}}
}
}}
for(let s of [-1,1]){
let roof=box(city,lit(0x4c71b2),s*4,9,0,8.32,.07,83);roof.rotation.z=-s*.246
for(let x=0;x<=8;x+=1.34)box(city,steel,s*x,9.9-x*.25,0,.09,.08,82)
for(let i=-20;i<=20;i++){box(city,steel,s*4,8.85,i*2,8.31,i%3?.08:.25,i%3?.065:.18).rotation.z=-s*.246
if(i%3===0){link(city,steel,V(s*7,6,i*2),V(s*3,9.15,i*2),.082);box(city,ink,s*4.4,7.5,i*2,.023,2.5,.023);lamp(city,s*4.4,6.09,i*2,.29)}}
}
function batch(p){p.updateMatrixWorld();let sets={};p.traverse(o=>{if(o.isMesh){let k=o.geometry.id+'_'+o.material.id;(sets[k]??=[]).push(o)}});for(let list of Object.values(sets)){if(list.length<2)continue;let m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);list.forEach((o,i)=>{m.setMatrixAt(i,o.matrixWorld);o.removeFromParent()});p.add(m)}}
batch(city)
const fish=group(S),silk=art(1024,512,(c,r,t)=>{
for(let y=0;y<512;y++){let f=sin(y*pi/512);r(0,y,1024,1,'hsl('+(4+36*y/512)+' 99% '+(39+12*f+18*y/512)+'%)')}
for(let [x,y,a,b,color] of [[242,164,83,58,'#9c1117'],[422,210,115,79,'#ffdf96'],[635,138,92,52,'#ab1217'],[634,334,80,44,'#ffda87'],[860,228,39,27,'#cb1d0d'],[274,315,71,60,'#eb3410']]){
c.beginPath()
for(let i=0;i<=60;i++){let u=pi*i/30,m=1+.16*sin(4*u)+.1*sin(7*u);c.lineTo(x+a*cos(u)*m,y+b*sin(u)*m)}
c.fillStyle=color;c.fill()}
for(let j=0;j<14;j++)for(let i=14;i>=0;i--){let x=i*55,y=j*50+(i%2)*25;c.beginPath();c.arc(x+43,y,42,pi-1,pi+1);c.strokeStyle='#a33426';c.lineWidth=7;c.stroke();c.strokeStyle='#fff7b3';c.lineWidth=2;c.stroke();c.fillStyle=pick(['#f7080022','#fff4a42e','#f9340220']);c.fill()}
for(let i=0;i<1024;i+=12)r(i,0,1,512,'#79162377');noise(c,1024,512)})
let geo=new T.SphereGeometry(1,96,48),pos=geo.attributes.position,uv=geo.attributes.uv
for(let i=0;i<pos.count;i++){let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);uv.setXY(i,(x+1)/2,.5+Math.asin(y)/pi);pos.setXYZ(i,2.14*x,y*(1+.38*x),z*(.78+.23*x))}
mesh(fish,geo,silk,0,0,0)
const fin=art(128,128,(c,r)=>{r(0,0,128,128,'#ff542c');for(let i=0;i<128;i+=8)r(i,0,2,128,'#ffd184');noise(c,128,128)})
function fan(p,a,b,d){for(let i=0;i<=16;i++){let q=b.clone().lerp(d,i/16);q.x+=.25*sin(pi*i/16);link(p,fin,a,q,.089,.041,6);if(i%3===0)link(p,lit(0x9d2017),a,q,.105,.015,7)}}
let tail=group(fish,-1.78,0,0)
for(let s of [-1,1]){fan(tail,V(),V(-1.46,1.25*s,0),V(-1,.0,0));fan(fish,V(.63,-.52,s*.45),V(-.1,-1.68,s*1.09),V(-.81,-1.17,s*.81))
orb(fish,lit(0xab3620),1.37,.16,s*.688,.279,.275,.105);orb(fish,gold,1.38,.16,s*.726,.231,.23,.109);orb(fish,ink,1.4,.16,s*.78,.155,.16,.09);orb(fish,gold,1.45,.23,s*.858,.043,.043,.024)
let curve=new T.CatmullRomCurve3([V(2.03,-.18,s*.17),V(2.23,-.36,s*.43),V(2.03,-.63,s*.77),V(1.46,-.71,s*1.05),V(1.21,-.58,s*1.17)])
mesh(fish,new T.TubeGeometry(curve,26,.019,7,false),gold,0,0,0)
box(fish,ink,s,3.21,0,.014,5,.014)}
fan(fish,V(-.44,.72,0),V(-1.11,1.61,0),V(.39,.99,0))
mesh(fish,new T.TorusGeometry(.237,.049,8,30),gold,2.105,-.09,0).rotation.y=pi/2
glow(fish,.46,-.22,.45,9,0xff3517,.54);glow(fish,.83,-.73,.69,4,0xff962c,.66);fish.rotation.y=-.46
const rt=new T.WebGLRenderTarget(768,432),mirror=C.clone(),proj=new T.Matrix4()
let floor=plane(S,new T.ShaderMaterial({uniforms:{tex:{value:rt.texture},m:{value:proj},time:{value:0}},vertexShader:`
varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`varying vec3 p;uniform mat4 m;uniform sampler2D tex;uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(13.21,57.13)))*43758.545);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
vec4 q=m*vec4(p,1.);vec2 uv=q.xy/q.w*.5+.5;
vec2 a=p.xz;vec2 tile=a*vec2(1.,1.52);tile.x+=.5*mod(floor(tile.y),2.);
vec2 f=abs(fract(tile)-.5);float edge=smoothstep(.488,.499,max(f.x,f.y));
float wet=n(a*1.7)+.4*n(a*6.);float grain=n(a*74.);
float wobble=(n(a*21.+time*.3)-.5)*.017+(grain-.5)*.031+(n(a*5.)-.5)*.029;
uv+=vec2(.45,1.)*wobble*(1.45-wet)+.016*(hash(floor(tile))-.5);
vec3 ref=texture2D(tex,uv).rgb*.6+.2*(texture2D(tex,uv+vec2(.001,.006)).rgb+texture2D(tex,uv-vec2(.001,.006)).rgb);
vec3 col=vec3(.022,.023,.046)*(.3+grain+hash(floor(tile))*.52)+ref*(.155+.45*smoothstep(.42,1.1,wet));
gl_FragColor=vec4(col*(1.-edge*.78),1.);
#include <colorspace_fragment>
}`}),0,0,0,17,84);floor.rotation.x=-pi/2
const colors=[0x18fff4,0xff7325],team=colors.map(lit),zone=group(S)
for(let r of [2.52,2.65,.83])mesh(zone,new T.RingGeometry(r-.065,r,96),gold,0,.024,0).rotation.x=-pi/2
for(let i=0;i<60;i++){let a=i*pi/30;box(zone,team[i>=30?1:0],2.34*cos(a),.026,2.34*sin(a),.028,.015,i%5?.09:.22).rotation.y=pi/2-a;glow(zone,2.6*cos(a),.055,2.6*sin(a),1.04,colors[+(i>=30)],.37,.44)}
let drops=new T.BufferGeometry,arr=new Float32Array(1300*6)
for(let j=0;j<arr.length;j+=6){let x=rnd()*16-8,y=rnd()*9,z=rnd()*54-27;arr.set([x,y,z,x+.012,y+.124,z],j)}
const rainStart=arr.slice();drops.setAttribute('position',new T.BufferAttribute(arr,3));S.add(new T.LineSegments(drops,new T.LineBasicMaterial({color:0xbad5ff,opacity:.27,transparent:true,depthWrite:false})))
const suit=0x12192e,carbon=0x28354c,metal=0x65809b
function athlete(t){
let root=group(S),body=group(root),arms=[],legs=[],c=t?0xff5c0a:0x00b6c2,l=team[t]
orb(body,suit,0,.19,0,.235,.35,.166);orb(body,c,0,.39,0,.29,.245,.186)
orb(body,carbon,0,.37,.135,.181,.22,.084);box(body,l,0,.4,.215,.057,.19,.012)
orb(body,suit,0,.71,-.05,.174,.195,.19);orb(body,c,0,.791,-.042,.188,.143,.205);orb(body,ink,0,.715,-.154,.18,.075,.127);orb(body,l,0,.715,-.207,.163,.022,.082)
for(let s of [-1,1]){
orb(body,l,s*.172,.724,-.044,.031,.075,.075)
let a=group(body,s*.301,.435,0),f=group(a,0,-.344,0),u=group(root,s*.135,0,0),v=group(u,0,-.455,0),boot=group(v,0,-.431,0)
arms.push([a,f]);legs.push([u,v,boot]);orb(a,c,0,-.062,0,.105,.147,.115)
for(let [o,len,r,k] of [[a,.34,.085,suit],[f,.31,.074,c],[u,.45,.129,c],[v,.43,.098,carbon]]){
link(o,k,V(),V(0,-len,0),r,r*.65);orb(o,suit,0,-len,0,r*.84,r*.91,r*.87);link(o,l,V(0,-len*.69,0),V(0,-len*.75,0),r*.85)}
orb(v,c,0,-.13,.02,.109,.158,.1);orb(boot,carbon,0,-.034,-.07,.102,.083,.204)
box(boot,l,0,-.104,-.068,.097,.024,.382)
for(let z of [-.207,-.108,-.01,.09])link(boot,suit,V(-.039,-.154,z),V(.039,-.154,z),.05)
}
let badge=mesh(root,new T.OctahedronGeometry(.095),l,0,1.34,0);glow(root,0,1.34,0,.61,colors[t])
let shadow=plane(S,new T.MeshBasicMaterial({map:halo,color:0x010313,transparent:true,depthWrite:false}),0,.032,0,1.45,1.24);shadow.rotation.x=-pi/2
return {root,body,arms,legs,badge,shadow}}
const hand=group(H),skin=0xa9674c,teal=0x087e87
link(hand,skin,V(-.42,-.245,.29),V(0,0,0),.101,.074,30)
const axis=V(.75,.34,-.6).normalize()
for(let [a,b,r,k] of [[-.09,.04,.091,suit],[-.078,-.068,.093,team[0]],[-.06,.023,.094,teal],[.015,.03,.095,carbon],[.043,.063,.083,suit]])link(hand,k,axis.clone().multiplyScalar(a),axis.clone().multiplyScalar(b),r,r,32)
for(let j=0;j<14;j++){
let a=j*pi/7,off=V(.62,0,.78).multiplyScalar(.094*cos(a)).addScaledVector(V(-.27,.94,.21),.094*sin(a))
link(hand,carbon,off.clone().addScaledVector(axis,-.057),off.clone().addScaledVector(axis,.008),.005)
}
let watch=group(hand,-.035,.076,.043);watch.rotation.set(.85,-.36,.39)
for(let [y,w,k] of [[0,.128,metal],[.009,.119,suit],[.017,.105,team[0]],[.021,.09,ink]])box(watch,k,0,y,0,w,.012,w*.73)
for(let i=-2;i<=2;i++)box(watch,team[0],i*.014,.029,0,.007,.002,.036-abs(i)*.007)
glow(watch,0,.033,0,.23,colors[0])
let palm=group(hand,.114,.048,-.111);palm.rotation.set(.28,-.6,-.13)
orb(palm,suit,0,0,0,.132,.068,.17);orb(palm,carbon,0,.032,0,.12,.048,.133)
orb(palm,teal,0,.062,.033,.078,.021,.082)
for(let j=-2;j<=2;j++)link(palm,j===0?team[0]:carbon,V(j*.023,.081,.058),V(j*.023,.081,.01),.005)
const fingers=[]
for(let j=0;j<4;j++){
let x=(j-1.5)*.059,f=group(palm,x,0,-.107+abs(x)*.31);f.rotation.y=-x*3
orb(f,metal,0,.046,0,.029,.032,.052);orb(f,carbon,0,.052,.07,.027,.023,.063)
let p=f
for(let k=0;k<3;k++){let len=(.078-k*.012)*(j===0?.77:1),r=.032-k*.003;link(p,k===2?skin:suit,V(),V(0,0,-len),r,r*.91);orb(p,k===2?skin:carbon,0,0,-len,r*.92,r*.92,r*.95);if(k!==2)orb(p,carbon,0,r*.67,-len*.46,r*.86,.014,len*.45);p=group(p,0,0,-len);p.rotation.x=-.43}
fingers.push(f)}
link(palm,suit,V(.084,0,.034),V(.184,-.067,-.032),.062,.04)
link(palm,skin,V(.184,-.067,-.032),V(.205,-.093,-.112),.039,.034);orb(palm,skin,.205,-.093,-.112,.034,.034,.034)
let flash=glow(palm,0,0,-.318,.7,colors[0])
const params=new URLSearchParams(location.search),manual=params.has('manual'),auto=params.has('auto'),keys={},players=Array.from({length:6},(_,i)=>({i,t:+(i>=3),model:i?athlete(+(i>=3)):null})),me=players[0],zones=[0,-12,12],fx=[]
let time,score,counts,phase,paused,done,yaw,pitch,notice,until,shake,muted=false,audio,stick=[0,0],request=false,fast=false
function audioOn(){if(!audio)audio=new AudioContext;if(audio.state==='suspended')audio.resume()}
function tone(f,d=.12){if(!audio||muted)return;let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*1.58,t+d);g.gain.value=.065;g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(audio.destination);o.start();o.stop(t+d)}
function say(s){notice=s;until=time+1.12}
function overlay(){ $('veil').style.display=paused||done?'grid':'none';$('result').textContent=done?(score[0]>score[1]?'CYAN WINS':'AMBER WINS'):'PAUSED';$('stats').textContent=score.map(v=>Math.floor(v/60)).join('　/　')+'　 •　 '+me.tags+' TAGS';$('resume').style.display=done?'none':''}
function clearFX(){for(let f of fx){S.remove(f);f.geometry.dispose()}fx.length=0}
function reset(){acc=0;seed=224;time=phase=yaw=pitch=until=shake=0;paused=done=request=fast=false;score=[0,0];counts=[0,0];clearFX()
players.forEach((p,i)=>{let [x,z]=[[0,9],[-2.91,3.96],[-2.7,-4.9],[3,3.98],[2.1,-4.8],[.9,-7.3]][i];Object.assign(p,{x,z,vx:0,vz:0,ang:Math.atan2(-x,-z),energy:100,cd:i?.95:0,dash:0,tag:0,tags:0,stride:i*.77})});overlay();draw()}
function clear(a,b){
for(let [x,z,w,h] of obstacles){let lo=0,hi=1;for(let [k,m,d] of [['x',x,w],['z',z,h]]){let delta=b[k]-a[k]||1e-8,l=(m-d-a[k])/delta,u=(m+d-a[k])/delta;lo=max(lo,min(l,u));hi=min(hi,max(l,u))}if(lo<=hi)return false}return true}
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),clamp=(a,v)=>min(v,max(-v,a)),inside=p=>hypot(p.x,p.z-zones[phase])<=2.6
function pulse(p,q){
p.energy-=32;p.cd=p.i?1.75+.23*(p.i%3):.42
if(!p.i)tone(q?810:410)
if(q){q.tag=2.2;p.tags++;if(!q.i){tone(164);shake=.2;say('MARKED')}else if(!p.i)say('TAG  +1')}
let a=V(p.x,1.33,p.z),b=q?V(q.x,1.22,q.z):V(p.x+sin(yaw)*12,1.66+12*sin(.125+pitch),p.z-cos(yaw)*12)
if(!q)while(!clear(p,b))b.lerp(a,.1)
if(!p.i)a.add(V(-cos(yaw)*.21,-.04,-sin(yaw)*.21))
let ray=link(S,team[p.t],a,b,.027,.012);ray.end=time+.15;fx.push(ray)
}
function tick(dt){
if(done||paused)return
time=Math.round((time+dt)*60)/60;shake=max(0,shake-dt)
let ph=min(2,Math.floor(time/20))
if(ph!==phase){phase=ph;tone(620);say('ZONE MOVED')}
counts=[0,0]
for(let p of players){
let bot=p.i||auto,dx=0,dz=0
for(let k of ['tag','cd','dash'])p[k]=max(0,p[k]-dt)
p.energy=min(100,p.energy+dt*16)
let targets=players.filter(q=>q.t!==p.t&&!q.tag&&dist(p,q)<12&&clear(p,q)).sort((a,b)=>dist(a,p)-dist(b,p))
let q=targets[0]
if(bot){
let a=time*(1.18+.14*(p.i%3))+p.i*2.39,r=.93+(p.i%3)*.67
dx=cos(a)*r-p.x;dz=zones[phase]+sin(a)*r-p.z
if(!p.i){
let side=phase===2?-1:1
dx=1.18*sin(time*1.32)-p.x
dz=zones[phase]+side*(2.34+.45*cos(time*1.61))-p.z
let ang=Math.atan2((q?q.x*.43:0)-p.x,p.z-zones[phase])
yaw+=clamp(Math.atan2(sin(ang-yaw),cos(ang-yaw))*3.1,1.28)*dt
pitch+=(-.165*min(1,time/2)-pitch)*dt*4
}
if(p.i)for(let other of players){
let d=dist(p,other),limit=other.i?1.52:2.04
if(d>0&&d<limit){let force=(limit-d)*3.8/d;dx+=(p.x-other.x)*force;dz+=(p.z-other.z)*force}
}
}else{let u=+!!keys.KeyD-!!keys.KeyA+stick[0],v=+!!keys.KeyW-!!keys.KeyS-stick[1];dx=u*cos(yaw)+v*sin(yaw);dz=u*sin(yaw)-v*cos(yaw)}
if(!p.i)q=targets.find(q=>{let d=dist(p,q);return ((q.x-p.x)*sin(yaw)-(q.z-p.z)*cos(yaw))>d*.962&&abs(.43+d*Math.tan(.125+pitch))<1.68})
if(!p.tag&&!p.cd&&p.energy>=32&&(bot?q&&(p.i?rnd()<dt*1.15:rnd()<dt*2):request||keys.KeyF))pulse(p,q)
let d=hypot(dx,dz)
if(!p.dash&&!p.tag&&(bot?d>11:fast)){p.dash=3.2;if(!d){dx=sin(yaw);dz=-cos(yaw);d=1}if(!p.i)tone(255)}
let speed=(p.dash>2.96?11:p.i?4.4:auto?3.75:5.25)*(p.tag?.59:1)/max(1,d)
p.vx+=(dx*speed-p.vx)*dt*9;p.vz+=(dz*speed-p.vz)*dt*9
for(let k of ['x','z']){p[k]=clamp(p[k]+p['v'+k]*dt,k==='x'?7:24)
for(let [x,z,w,h] of obstacles)if(abs(p.x-x)<w+.32&&abs(p.z-z)<h+.32){let m=k==='x'?x:z;p[k]=m+Math.sign(p[k]-m)*((k==='x'?w:h)+.32)}}
let angle=Math.atan2(p.vx,p.vz);p.ang+=clamp(Math.atan2(sin(angle-p.ang),cos(angle-p.ang)),dt*7);p.stride+=dt*(3+hypot(p.vx,p.vz)*1.42)
if(p.i)for(let other of players.slice(0,p.i)){
let d=dist(p,other),limit=other.i?1.12:1.65
if(d>0&&d<limit){
let x=p.x+(p.x-other.x)*(limit-d)/d,z=p.z+(p.z-other.z)*(limit-d)/d
if(!obstacles.some(([a,b,w,h])=>abs(x-a)<w+.32&&abs(z-b)<h+.32)){p.x=clamp(x,7);p.z=clamp(z,24)}
}
}
if(!p.tag&&inside(p))counts[p.t]++
}
fast=request=false
if(counts[0]&&!counts[1]||counts[1]&&!counts[0]){let k=+!!counts[1];score[k]++;if(score[k]%60===0)tone(k?235:560)}
if(time>=60&&Math.floor(score[0]/60)!==Math.floor(score[1]/60)){done=true;tone(950,.5);overlay()}
}
function draw(){
for(let p of players.slice(1)){
let {root,body,arms,legs,shadow,badge}=p.model,t=p.stride
root.position.set(p.x,.884+.044*cos(2*t),p.z);shadow.position.set(p.x,.031,p.z);root.rotation.y=p.ang+pi;body.rotation.set(-.64,.39*sin(t),.2*cos(t));badge.visible=!p.tag;root.scale.y=p.tag?.84:1
for(let j=0;j<2;j++){let s=j?1:-1,f=s*sin(t),[a,b]=arms[j],[u,v,w]=legs[j]
a.rotation.set(-f*1.24+.12,0,s*.91);b.rotation.x=1.03
u.rotation.set(.56+.79*f,0,s*(.4-.32*f));v.rotation.x=-1.05-.26*f;w.rotation.x=-u.rotation.x-v.rotation.x;w.rotation.z=-u.rotation.z}
}
fish.position.set(.69,4.06+.14*sin(time*1.7),-.65);tail.rotation.y=.47*sin(time*3);zone.position.z=zones[phase]
for(let f of fx.slice())if(time>f.end){S.remove(f);fx.splice(fx.indexOf(f),1);f.geometry.dispose()}
for(let j=1;j<arr.length;j+=6){arr[j]=(rainStart[j]+90-time*5%9)%9;arr[j+3]=arr[j]+.12}
drops.attributes.position.needsUpdate=true
C.position.set(me.x,1.65+.025*sin(me.stride)+shake*.25*sin(time*50),me.z);C.rotation.set(.125+pitch,-yaw,0,'YXZ')
let surge=sin(pi*min(1,max(0,(3.2-me.dash)/.42)))
C.fov=66+surge*9;C.updateProjectionMatrix()
$('hud').style.boxShadow=surge?'inset 0 0 '+(95*surge)+'px #26fffd77':shake?'inset 0 0 90px #ff5b3388':'none'
let kick=max(0,me.cd-.14);hand.position.set(-.555+kick*.46+.018*sin(me.stride),-.405-surge*.08+.009*sin(time*4)+kick*.18,-.895-kick*.28);hand.rotation.z=kick*.64-surge*.23+.025*sin(time*3);fingers.forEach((f,i)=>f.rotation.x=-.04+.13*cos(time*3+i*.37)+kick*1.4-surge*.76);flash.material.opacity=kick*3
mirror.copy(C);mirror.position.y*=-1;mirror.rotation.set(-C.rotation.x,-yaw,0,'YXZ');mirror.updateMatrixWorld();proj.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
floor.material.uniforms.time.value=time
floor.visible=false;R.setRenderTarget(rt);R.clear();R.render(S,mirror);floor.visible=true;R.setRenderTarget(null);R.clear();R.render(S,C);R.clearDepth();R.render(H,G)
$('blue').textContent=Math.floor(score[0]/60);$('red').textContent=Math.floor(score[1]/60)
$('clock').textContent=time>=60?'OT':time<1?'1:00':'0:'+String(Math.ceil(60-time)).padStart(2,'0')
$('sector').innerHTML='<span style="color:#46fdf7">◆ '+counts[0]+'</span>　'+(time>=60?'SUDDEN DEATH':'ZONE '+'ABC'[phase]+'　'+Math.ceil(20-time%20)+'s')+'　<span style="color:#ff9951">'+counts[1]+' ◆</span>'
$('msg').textContent=me.tag?'MARKED　'+me.tag.toFixed(1):time<until?notice:''
$('bar').style.transform='scaleX('+me.energy/100+')';$('energy').textContent=Math.floor(me.energy);$('boost').textContent='» DASH　'+(me.dash?me.dash.toFixed(1)+'s':'READY')
let next=inside(me)&&phase<2&&time%20>=16,target=phase+Number(next),a=Math.atan2(-me.x,me.z-zones[target])-yaw
let label=(next?'NEXT ':'ZONE ')+'ABC'[target]+' • '+Math.round(hypot(me.x,me.z-zones[target]))+' m'
$('dir').textContent=next||!inside(me)&&cos(a)<.69?(sin(a)>0?label+'　▶':'◀　'+label):''
}
let acc=0
function step(ms){acc+=ms;while(acc>=1000/60-1e-8){tick(1/60);acc-=1000/60}draw()}
function inspect(){return {time,phase,zone:zones[phase],score:score.map(x=>Math.floor(x/60)),counts,paused,done,muted,yaw,players:players.map(({model,...p})=>p)}}
function pause(){if(!done){paused=!paused;overlay()}}
$('pause').onclick=$('resume').onclick=pause;$('restart').onclick=reset
$('mute').onclick=()=>{$('mute').textContent=(muted=!muted)?'OFF':'M'}
onkeydown=e=>{audioOn();keys[e.code]=true;if(e.repeat)return;if(e.key==='Shift')fast=true;if(e.code==='KeyP'||e.key==='Escape')pause();if(e.code==='KeyM')$('mute').click();if(e.code==='KeyR')reset();if(e.code==='KeyF')request=true}
onkeyup=e=>keys[e.code]=false
let drag=null
onpointerdown=audioOn
R.domElement.onpointerdown=e=>{drag=[e.clientX,e.clientY,0];R.domElement.setPointerCapture(e.pointerId)}
R.domElement.onpointermove=e=>{if(!drag||paused)return;let x=e.clientX-drag[0],y=e.clientY-drag[1];yaw+=x*.006;pitch=clamp(pitch-y*.004,.72);drag=[e.clientX,e.clientY,drag[2]+abs(x)+abs(y)]}
R.domElement.onpointerup=()=>{if(drag&&drag[2]<6)request=true;drag=null}
$('pad').onpointerdown=e=>{$('pad').setPointerCapture(e.pointerId);$('pad').onpointermove=e=>stick=[(e.offsetX-53)/44,(e.offsetY-53)/44]}
$('pad').onlostpointercapture=()=>{stick=[0,0];$('pad').onpointermove=null}
$('dash').onpointerdown=()=>fast=true;$('tag').onpointerdown=()=>request=true
window.lab={step,inspect,reset};reset()
let prev=performance.now()
function frame(t){step(min(100,t-prev));prev=t;requestAnimationFrame(frame)}
if(!manual)requestAnimationFrame(frame)
