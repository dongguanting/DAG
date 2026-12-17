'use strict';
const T=THREE,pi=Math.PI,tau=2*pi,{sin,cos,sqrt,abs,max,min,exp,pow}=Math,V=(x,y,z)=>new T.Vector3(x,360-y,z),C=c=>new T.Color(c),clamp=t=>min(1,max(0,t)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>(t=clamp(t),t*t*(3-2*t)),bell=t=>exp(-t*t);
let seed=7911;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const $=id=>document.getElementById(id),clean=new URLSearchParams(location.search).has('render');
if(clean)document.body.className='clean';
const scene=new T.Scene(),root=new T.Group(),cam=new T.OrthographicCamera(-500,500,355,-355,1,3900),r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.18;
$('studio').append(r.domElement);scene.add(root);
const groups={};let group;
function use(name){group=groups[name]=new T.Group();group.name=name;root.add(group)}
const mat=(color,metalness=.06,roughness=.47,vertexColors=false)=>new T.MeshStandardMaterial({color,metalness,roughness,vertexColors,side:T.DoubleSide});
const gold=mat(0xffc65a,.74,.27),bronze=mat(0x9e4f11,.65,.39),light=mat(0xffdf8d,.62,.23),blue=mat(0x008b94,.35,.21),jade=mat(0x00b4ac,.3,.29),teal=mat(0x00404c,.35),ruby=mat(0xab0620,.25,.43),red=mat(0x780516,.22),wine=mat(0x310311),black=mat(0x0c080d,.04,.57),ebony=mat(0x070d13,.51,.24),ivory=mat(0xffe4ba,.1,.29),skin=mat(0xffc297),paint=mat(0xffffff,.02,.51,true),silk=mat(0xffffff,.21,.49,true),hair=mat(0xffffff,.34,.4,true),gilt=mat(0xffffff,.69,.3,true),clay=mat(0xd6c2a6,0,.65);
function add(geo,m){let o=new T.Mesh(geo,m);o.castShadow=o.receiveShadow=true;group.add(o);return o}
function grid(n,l,m,f,wrap=false){
 let p=[],idx=[],col=[];
 for(let j=0;j<=l;j++)for(let i=0;i<=n;i++){
 const a=f(i/n,j/l,i,j),v=a.isVector3?a:a[0];p.push(v.x,v.y,v.z);if(v!==a)col.push(a[1].r,a[1].g,a[1].b);
 if(i&&j){let k=p.length/3-1;idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1)}
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(col.length)g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
 if(wrap){let a=g.attributes.normal;for(let i=0;i<=l;i++){let b=i*(n+1),s=new T.Vector3().fromBufferAttribute(a,b).add(new T.Vector3().fromBufferAttribute(a,b+n)).normalize();a.setXYZ(b,...s);a.setXYZ(b+n,...s)}}
 return add(g,m)
}
let spheres={};
function ball(p,a,b,c,m,rot=0,N=20){
 let o=add(spheres[N]??=new T.SphereGeometry(1,N,Math.floor(N*.7)),m);o.position.copy(p);o.scale.set(a,b,c);o.rotation.y=rot;return o
}
function tube(path,w,m,n=22,k=8){
 let curve=typeof path==='function'?null:new T.CatmullRomCurve3(path),f=curve?t=>curve.getPoint(t):path,previous,x,y,p;
 return grid(k,n,m,(u,v,i,j)=>{
 if(!i){p=f(v);let d=f(min(1,v+.001)).sub(f(max(0,v-.001))).normalize();if(!previous)previous=abs(d.z)<.92?new T.Vector3(0,0,1):new T.Vector3(0,1,0);
 x=d.clone().cross(previous).normalize();y=previous=x.clone().cross(d).normalize()}
 let rad=typeof w==='function'?w(v):w;
 return p.clone().addScaledVector(x,rad*cos(tau*u)).addScaledVector(y,rad*sin(tau*u))
 },true)
}
function sample(arr,y){
 let j=1;while(j<arr.length-1&&arr[j][0]<y)j++;
 let a=arr[j-1],b=arr[j],c=arr[max(0,j-2)],d=arr[min(arr.length-1,j+1)],h=b[0]-a[0],t=clamp((y-a[0])/h);
 return mix(a[1],b[1],sm(t))+h*t*(1-t)*((1-t)*(b[1]-c[1])/(b[0]-c[0])-t*(d[1]-a[1])/(d[0]-a[0]))
}
// Sculpted facial planes and pigments
use('mask');
const profile=[[233,63],[270,129],[301,125],[324,126],[345,123],[368,127],[387,145],[408,169],[424,176],[435,172],[449,166],[464,149],[482,118],[498,44]],
edge=[[243,3],[271,75],[303,94],[338,99],[365,94],[385,82],[397,67],[417,63],[447,59],[470,44],[485,24],[494,.2]];
function depth(x,y){
 let a=abs(x);return sample(profile,y)-.0048*x*x-12*pow(a/100,6)
 -12*bell((a-42)/28)*bell((y-351)/14)+6*bell((a-50)/35)*bell((y-323+.22*a)/10)
 +8*bell((a-65)/27)*bell((y-370)/20)+12*bell(x/14)*bell((y-366)/23)
 -22*sm((y-370)/36)*sm((a-24)/48)-8*bell((a-47)/9)*bell((y-430)/10)
 +3*bell((a-13)/17)*bell((y-413)/13)-2.2*bell(x/2.4)*bell((y-414)/10)
}
function face(x,y,z=0){return V(x,y,depth(x,y)+z)}
const peach=[[0,322],[10,342],[30,330],[57,310],[75,304],[84,310],[90,329],[93,345]],bottom=[[0,361],[14,372],[38,379],[62,375],[78,368],[88,357],[93,345]];
function pigment(x,y){
 let a=abs(x),b=sample(peach,a),d=sample(bottom,a),s=sm((min(y-b,d-y,92-a)+2)/6);
 let c=C(0xffe3c6).lerp(C(0xcf6954),.28*bell((y-395)/20)+.4*bell((y-445)/9)+.74*bell((y-388)/17)*bell(x/21));
 c.lerp(C(0xe52628).lerp(C(0x81051a),.7*bell((y-355+.15*a)/13)),s);
 return c.multiplyScalar((.98+.07*rnd())*(1-.52*sm((a/sample(edge,y)-.77)/.23))*(1-.6*bell((y-437+12*pow(a/51,3))/5)*bell(a/51))*(1-.36*bell((y-400)/8)*bell(x/23)))
}
grid(260,278,paint,(u,v)=>{let y=mix(243,494,v),x=(2*u-1)*sample(edge,y);return[face(x,y),pigment(x,y)]});
grid(110,70,skin,(u,v)=>{let y=mix(243,494,v),a=(u-.5)*pi,x=sample(edge,y)*sin(a);return V(x,y,depth(x,y)-88*cos(a))});
for(let s of [-1,1]){
 const brow=[[0,342],[.18,336],[.53,310],[.77,299],[1,306]];
 grid(72,17,paint,(u,v)=>{let x=s*(15+70*u),y=sample(brow,u)+(v-.5)*pow(sin(pi*u),.58)*(18-10*u);return [face(x,y,.9+2*sin(pi*v)*sin(pi*u)),C(0x10090d).multiplyScalar(.6+rnd())]});
 for(let j=0;j<5;j++)tube(t=>face(s*(13+j+17*t),341-9*t+j*.55-4*t*t,1.6),t=>.65*sin(pi*t),black,10,5);
 // inset almonds, amber iris and tapered kohl
 function eye(u,v,h=0){
 let x=16+52*u,y=358-11*u-2*sin(pi*u)+(v-.5)*15*pow(max(0,sin(pi*u)),.8);
 return face(s*x,y,1+7*sin(pi*u)*sin(pi*v)+h)
 }
 grid(112,58,paint,(u,v)=>{
 let p=eye(u,v),a=s*(u-.501)*52,b=360-p.y-351.4,d=Math.hypot(a,b);
 let c=C(0xffdbb4).multiplyScalar(.38+.62*sin(pi*v));
 if(d<9.1)c=C(0x240b05).lerp(C(0xdd7711),sm((9-d)/2)*(.56+.4*rnd())*(.6+b/17));
 if(d<4.65)c=C(0x090511);if(Math.hypot(a+2,b+2.6)<1.45||Math.hypot(a-3,b-2)<.7)c=C(0xffffff).multiplyScalar(2);
 return[p,c]
 });
 tube(t=>eye(t,1,.4),t=>.35+1.3*sin(pi*t),black);
 tube(t=>eye(t,1,-.1).add(V(0,363,0)),t=>1.35*sin(pi*t),mat(0xf16c46));
 grid(78,9,black,(u,v)=>{
 let t=u*1.26,x=16+t*52,y=t<=1?358-11*t-2*sin(pi*t)-7.5*pow(sin(pi*t),.8):347-22*(t-1);
 return face(s*x,y-(v-.22)*sin(pi*u)*6.1,1.6+.9*sin(pi*v))});
 tube(t=>face(s*(19+48*t),355-11*t-12*sin(pi*t),.9),t=>1.25*sin(pi*t),red);
 tube(t=>face(s*(53+25*t),354-15*t-6*t*t,1.4),t=>1.6*sin(pi*t),black);
 // deep auricle
 function ear(a,v,h=0){let x=131+v*22*cos(a)+v*6*sin(a),y=355-32*v*sin(a);
 return V(s*(x+h*.55+13*bell((v-.8)/.18)),y,50-(x-131)*1.14+17*bell((v-.8)/.18)+h)}
 grid(64,28,paint,(u,v)=>[ear(tau*u,v),C(0x752f1a).lerp(C(0xffbc82),sm((v-.3)/.51))],true);
 tube(t=>ear(-1.4+t*4.2,.48,7),t=>4*sin(pi*t),skin)
}
// primate nose
grid(90,48,paint,(u,v)=>{
 let x=(u-.5)*47,y=371+37*v+4*bell(x/9),h=sin(pi*v)*cos(x/47*pi)*(17+8*bell(x/9))+6*bell((abs(x)-14)/5)*bell((y-393)/6);
 return[face(x,y,h),pigment(x,y).lerp(C(0xff8a71),sm(h/10)*.93)]});
for(let s of [-1,1]){
 let ns=t=>face(s*(7+10*t),401-7*t-2*sin(pi*t),18-10*t);
 tube(ns,t=>2.75*pow(sin(pi*t),.49),mat(0x49120d));
 tube(t=>ns(t).add(V(0,357,0)),t=>2*sin(pi*t),mat(0xfe9975));
}
function smile(x){return 437-12*pow(abs(x)/50,3)+1.7*bell((abs(x)-27)/12)}
for(let s of [-1,1])grid(114,18,paint,(u,v)=>{
 let x=98*u-49,y=smile(x)+s*v*(s<0?7+3*bell((abs(x)-8)/5):9)*pow(sin(pi*u),1.7);
 return[face(x,y,1+sin(pi*u)*(4*(1-v)+4*sin(pi*v))),C(0x590413).lerp(C(s<0?0xe11836:0xff6471),sm(v*2)).lerp(pigment(x,y),sm((v-.7)/.3))]});
tube(t=>{let x=t*99-49.5;return face(x,smile(x),1.4+4*sin(pi*t))},t=>1.15*pow(sin(pi*t),.3),mat(0x42040d),60);
// Fluted locks. Each patch follows the flow between the hairline and the outer mane.
use('fur');
ball(V(0,356,-9),123,149,122,bronze,0,64);
function mane(fn,count,tone=1){
 grid(count*14,50,hair,(u,v)=>{
 let p=fn(u,v),du=fn(min(1,u+.002),v).sub(fn(max(0,u-.002),v)),dv=fn(u,min(1,v+.002)).sub(fn(u,max(0,v-.002))),normal=du.cross(dv).normalize();
 if(normal.dot(p.clone().sub(V(0,360,0)))<0)normal.negate();
 let t=u*count+.24*sin(u*42+v*6)*sin(v*pi),k=abs(sin(pi*t)),fine=abs(sin(pi*(t*3.67+sin(v*4+u*33)*.15))),h=pow(k,.55)*5+fine*1.4;
 p.addScaledVector(normal,h*pow(sin(pi*v),.46));
 let c=C(0x592509).lerp(C(0xf4a326),(.1+.88*pow(k,.5)*(.44+.56*fine))*(.88+.12*rnd())).multiplyScalar(tone*(.88+.12*cos(t*2)));
 return[p,c]
 })
}
let hairline=[[0,316],[9,305],[32,287],[55,280],[76,285],[92,302]];
for(let s of [-1,1]){
 mane((u,v)=>{
 let x=u*92,y=sample(hairline,x),a=u*1.29+.02*sin(u*pi),k=sm(v),p=face(x,y,2);
 p.lerp(V(128*sin(a),220+34*(1-cos(a)),131*cos(a)),v);p.z+=7*sin(pi*v);p.x=s*(p.x+8*sin(pi*u)*sin(pi*v));return p
 },16,1.22);
 mane((u,v)=>{
 let y=mix(301,491,u),x=sample(edge,y)-3,p=face(x,y,1),a=(1.54-.5*sm((u-.58)/.42))*v;
 let target=V((123-26*sm((u-.44)/.56))*sin(a)+x*(1-sin(a)),y-60+124*sm((u-.23)/.68),18+72*u*u);
 p.x=mix(x,target.x,1)+6*sin(pi*v);p.z=mix(p.z,target.z,1-cos(v*pi*.5))+9*sin(pi*v);
 p.y=mix(p.y,target.y,v)+sin(pi*v)*(-28*sm((u-.45)/.18)+8*sin(u*5));
 p.x-=26*bell((360-p.y-354)/24)*sm((v-.48)/.41);p.x*=s;return p
 },31,.99);
}
mane((u,v)=>{
 let a=(u-.5)*4.36+pi+.22*sin(v*5)*sin((u-.5)*5)+.06*sin(v*11+u*11),q=sm((v-.45)/.55),y=258+v*261;
 return V((123-43*q)*sin(a),y-18*cos(a)*sin(pi*v)+14*q*cos(a),-8+(125-36*q)*cos(a))
},54,.75);
mane((u,v)=>{
 let a=(u-.5)*2.72,k=abs(a)/1.36;
 return V((92-13*v)*sin(a),476-56*k+v*(88+6*k)-20*k, (147-66*v)*cos(a)+12*sin(v*pi))
},33,.76);
mane((u,v)=>{
 let a=(u-.5)*1.92;
 return V(75*sin(a)*(1+.28*v),476-18*a*a+49*v+4*sin(v*pi), (144-27*v)*cos(a)+13*sin(pi*v))
},21,1.05);
// Gilt diadem
use('crown');
const crown=(a,h=0,b=0)=>V((132+b)*sin(a),275-45*cos(a)-h,(132+b)*cos(a)-3);
ball(V(0,251,0),132,81,130,red,0,60);
for(let h of [-6,0,8,20,25])tube(t=>crown(t*tau,h),h<0?6:4,h<0?black:gold,144,10);
grid(164,8,bronze,(u,v)=>crown(tau*u,v*30),true);
for(let i=0;i<72;i++){
 let a=tau*i/72;
 ball(crown(a,7,4),5.3,5.6,4,light,a,12);ball(crown(a,7,7),3.2,3.2,2.2,blue,a,10);
 if(i%2===0){ball(crown(a,21,5),9,9,6,gold,a,14);ball(crown(a,21,9),6.4,6.2,5.1,jade,a,12)}
 ball(crown(a,-.2,4),2,2,2,light,0,8)
}
for(let i=0;i<18;i++){
 let a=tau*i/18,H=i===0?91:i%2?43:60;
 for(let s of [-1,1]){
 tube(t=>crown(a+s*(.16*(1-t)+.052*sin(t*pi*2)),22+H*t,4+17*t*t),t=>3.4+1.5*sin(t*pi*2),gold,25);
 tube(t=>crown(a+s*(.126+.065*cos(t*tau)*(1-t*.68)),36+H*.27*t+9*sin(t*tau)*(1-t*.6),10+8*t),2.3,light,22,7);
 ball(crown(a+s*.134,37+H*.28,17),3.9,4.4,3.8,i===0?ivory:blue,a,12);
 }
 ball(crown(a,21+H*.55,9),11,H*.46,7,gold,a);ball(crown(a,22+H*.56,15),7.4,H*.33,6,i%2?teal:blue,a);
 ball(crown(a,23+H,22),4.6,5.5,5,i===0?ivory:light,0,12)
}
for(let i=0;i<10;i++){
 let a=(i+.5)*tau/10,H=i===0||i===9?104:87;
 let p=crown(a,H,1);tube([crown(a,19,-8),p],4,bronze);
 grid(99,66,silk,(u,v)=>{
 let b=pi*v,q=tau*u,rad=34+1.07*rnd()+sin(q*14)*.42;
 return[p.clone().add(V(sin(q)*sin(b)*rad,360+cos(b)*rad,cos(q)*sin(b)*rad)),C(0xdb0017).multiplyScalar(.56+.7*rnd())]
 },true);
}
tube([crown(0,55,-69),crown(0,124,-69)],7,gold);
grid(84,51,silk,(u,v)=>{
 let b=pi*v,q=tau*u,rad=33+1.3*rnd()+sin(q*14)*.42;
 return[crown(0,122,-69).add(V(sin(q)*sin(b)*rad,360+cos(b)*rad,cos(q)*sin(b)*rad)),C(0xbe0018).multiplyScalar(.56+.7*rnd())]
},true);
use('plumes');
for(let s of [-1,1]){
 let path=new T.CatmullRomCurve3([V(s*95,215,-47),V(s*122,154,-156),V(s*156,79,-268),V(s*176,61,-340),V(s*193,127,-402),V(s*202,340,-432)]);
 function plume(t,w){
 let p=path.getPoint(t),tangent=path.getTangent(t),n=tangent.clone().cross(V(0,360,-s)).normalize(),r=(28-13*t)*pow(sin(pi*t),.43);
 return p.addScaledVector(n,r*w).addScaledVector(V(0,360,1),3*(1-w*w))
 }
 for(let side of [-1,1])grid(15,410,silk,(u,v)=>{
 let t=clamp(v+.016*u*sin(v*pi)),k=(v*26+u*.07),shade=k%1;
 let c=shade<.26?C(0x160e0b):C(side>0?0xe7bf7f:0xb4763a);
 return[plume(t,side*u*(1-.08*bell((shade-.1)/.08))),c.multiplyScalar(.69+.42*rnd())]
 });
 tube(t=>plume(t,0),t=>2.5*(1-t),black,80);
 for(let j=0;j<60;j++){
 let v=j/210,h=j%2?1:-1;
 grid(5,10,silk,(u,t)=>[plume(v+.079*t,h*t*(1.6+(u-.5)*.62)).add(V(0,360,4+4*sin(t*pi))),C(j%3?0x00766e:0x003f3a).multiplyScalar(.55+u)])
 }
}
use('armor');
ball(V(0,501,0),101,100,94,wine,0,42);
function mantle(a,t,b=0){
 let k=abs(sin(a)),w=107+111*sm(t/.54)-67*sm((t-.45)/.55),z=95+57*sin(1.98*t);
 return V((w+b)*sin(a),457+181*t-66*k*k*t*t,(z+b)*cos(a))
}
grid(144,64,red,(u,v)=>mantle(tau*u,v),true);
tube(t=>mantle(tau*t,1,1),4,bronze,180);
grid(144,9,mat(0x1b1116,.32,.52),(u,v)=>mantle(tau*u,1).lerp(V(0,615,0),v),true);
for(let a of [0,pi]){
 for(let s of [-1,1]){
 const side=(q,t,b)=>mantle(a+s*(.14+q+.7*(1-t)),t,b);
 for(let row=0;row<5;row++){
 let end=.98-row*.117;
 for(let j=0;j<7;j++){
 let angle=j*.17+(row%2)*.081+.08;
 if(angle+.7*(1-end)>1.46)continue;
 function scale(x,y,b){let t=end-.155+y*(.09+.065*sqrt(max(0,1-x*x)));
 return side(angle+.102*x,t,b+7*sin(pi*y*.65)*(1-x*x))}
 grid(14,8,(j+row)%3?ruby:gold,(u,v)=>scale(u*2-1,v,3));
 tube(t=>scale(t*2-1,1,5),2.4,gold,14,6);
 tube(t=>scale((t*2-1)*.83,.88,5),1,light,14,5)
 }
 }
 for(let k of [-.08,.01,.39,.46])tube(t=>side(k,.25+.75*t,9),k<0?10:k>.44?7:3,k<0?ruby:k>.44?blue:gold,40);
 }
}
for(let a of [0,pi]){
 let p=mantle(a,.66,6);
 ball(p,17,17,8,gold,a,24);ball(mantle(a,.66,12),11,11,6,blue,a);
 for(let i=0;i<12;i++){let q=tau*i/12;ball(p.clone().add(V(19*cos(q),360+19*sin(q),cos(a)*2)),3,3,3,light,0,10)}
}
for(let j=0;j<4;j++)tube(t=>mantle(tau*t,.08+.054*j+.26*pow(abs(cos(tau*t)),6),5),j===3?4:9,j===3?gold:j%2?ruby:red,130,12);
use('base');
let molding=[[0,613],[93,613],[99,620],[102,647],[128,648],[130,653],[126,660],[139,665],[146,678],[159,680],[167,689],[168,698],[161,705],[0,705]];
grid(144,molding.length-1,ebony,(u,v,i,j)=>V(molding[j][0]*sin(tau*u),molding[j][1],molding[j][0]*cos(tau*u)),true);
for(let [rad,y] of [[129,652],[133,665],[144,675],[163,700]])tube(t=>V(rad*sin(t*tau),y,rad*cos(t*tau)),3.4,ebony,112);
scene.add(new T.HemisphereLight(0xfff1db,0xefa576,.92));
function lamp(x,y,z,color,power,shadow=false){
 let o=new T.DirectionalLight(color,power);o.position.set(x,y,z);scene.add(o);o.castShadow=shadow;
 if(shadow){o.shadow.mapSize.set(2048,2048);Object.assign(o.shadow.camera,{left:-520,right:520,top:520,bottom:-520,near:1,far:2500});o.shadow.normalBias=.63;o.shadow.bias=-.00023;o.shadow.radius=3}
}
lamp(-510,590,680,0xffead3,3.05,true);lamp(420,260,-560,0xc6f8ff,3.8);lamp(470,190,380,0xe4ebff,.91);lamp(-180,0,-450,0xffba72,2);
let sh=document.createElement('canvas');sh.width=sh.height=256;let ctx=sh.getContext('2d'),grad=ctx.createRadialGradient(128,128,0,128,128,128);
grad.addColorStop(0,'#000');grad.addColorStop(.51,'#000d');grad.addColorStop(1,'#0000');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
let shadow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(sh),depthWrite:false}));scene.add(shadow);shadow.scale.set(590,57,1);shadow.position.set(0,-344,0);
let yaw,pitch,zoom,part,plain,center=new T.Vector3(),size;
function frame(){
 let box=new T.Box3().makeEmpty(),q=new T.Quaternion().setFromEuler(new T.Euler(pitch*pi/180,yaw*pi/180,0)),p=new T.Vector3();
 root.updateMatrixWorld(true);
 root.traverseVisible(o=>{if(!o.geometry)return;let a=o.geometry.attributes.position;for(let i=0;i<a.count;i+=3)box.expandByPoint(p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyQuaternion(q))});
 box.getCenter(center);if(part==='all')center.x*=mix(1,.17,sm((innerWidth/innerHeight-1.3)/.48));
 center.applyQuaternion(q.invert());let d=box.getSize(p);size=max(d.y,d.x*innerHeight/innerWidth*(part==='all'?1.02:1))*1.062;
}
function draw(refit=false){
 if(refit)frame();
 let h=size/zoom/2,w=h*innerWidth/innerHeight;
 Object.assign(cam,{top:h,bottom:-h,right:w,left:-w});cam.updateProjectionMatrix();
 cam.rotation.set(pitch*pi/180,yaw*pi/180,0);cam.quaternion.invert();cam.position.set(0,0,1640).applyQuaternion(cam.quaternion).add(center);
 shadow.visible=part==='all'&&abs(pitch)<14;scene.overrideMaterial=plain?clay:null;r.render(scene,cam);
}
function select(){
 part=$('part').value;
 for(let [name,g]of Object.entries(groups))g.visible=part==='all'||part===name||(part==='portrait'&&['mask','fur'].includes(name));
 zoom=1;draw(true)
}
function reset(){yaw=-30;pitch=2;plain=false;$('clay').setAttribute('aria-pressed','false');$('part').value='all';select()}
function resize(){r.setPixelRatio(min(2,max(1.5,devicePixelRatio)));r.setSize(innerWidth,innerHeight);if(part)draw(true)}
onresize=resize;resize();$('part').onchange=select;$('reset').onclick=reset;
$('clay').onclick=()=>{plain=!plain;$('clay').setAttribute('aria-pressed',String(plain));draw()};
document.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{yaw=+b.dataset.angle===90?-90:+b.dataset.angle;pitch=2;zoom=1;draw(true)});
let el=r.domElement,pts=new Map();
function magnify(k){zoom=max(.38,min(5,zoom*k));draw()}
el.onwheel=e=>{e.preventDefault();magnify(exp(-e.deltaY*.0015))};
el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)};
el.onpointerup=el.onpointercancel=e=>pts.delete(e.pointerId);
el.onpointermove=e=>{
 let old=pts.get(e.pointerId);if(!old)return;pts.set(e.pointerId,e);
 if(pts.size===2){let b=[...pts.values()].find(p=>p!==e),dist=p=>Math.hypot(b.x-p.x,b.y-p.y);magnify(dist(e)/max(1,dist(old)));return}
 yaw+=(e.x-old.x)*.43;pitch=min(82,max(-82,pitch+(e.y-old.y)*.35));draw(zoom<=1)
};
$('export').onclick=()=>{
 root.updateMatrixWorld(true);let chunks=[],base=1,p=new T.Vector3();
 root.traverseVisible(o=>{
 if(!o.geometry)return;
 let a=o.geometry.attributes.position,idx=o.geometry.index.array,str='g '+o.parent.name+'\n';
 for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);str+='v '+p.x.toFixed(4)+' '+p.y.toFixed(4)+' '+p.z.toFixed(4)+'\n'}
 for(let i=0;i<idx.length;i+=3)str+='f '+(base+idx[i])+' '+(base+idx[i+1])+' '+(base+idx[i+2])+'\n';
 chunks.push(str);base+=a.count
 });
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:'text/plain'}));a.download='MonkeyKing-'+part+'.obj';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
reset();window.lab={reset,inspect:()=>({yaw,pitch,zoom,part,clay:plain,triangles:r.info.render.triangles})};
