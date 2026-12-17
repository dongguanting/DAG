'use strict';
const T=THREE,pi=Math.PI,tau=2*pi,{sin,cos,sqrt,abs,max,min,exp,pow}=Math,V=(x,y,z)=>new T.Vector3(x,360-y,z),C=c=>new T.Color(c),clamp=t=>min(1,max(0,t)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>(t=clamp(t),t*t*(3-2*t)),bell=t=>exp(-t*t);
let seed=7911;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const $=id=>document.getElementById(id),clean=new URLSearchParams(location.search).has('render');
if(clean)document.body.className='clean';
const scene=new T.Scene(),root=new T.Group(),cam=new T.OrthographicCamera(-500,500,355,-355,1,3900),r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02;
$('studio').append(r.domElement);scene.add(root);
const groups={};let group;
function use(name){group=groups[name]=new T.Group();group.name=name;root.add(group)}
const mat=(color,metalness=.06,roughness=.47,vertexColors=false)=>new T.MeshStandardMaterial({color,metalness,roughness,vertexColors,side:T.DoubleSide});
const gold=mat(0xffcf72,.76,.36),bronze=mat(0x9e4f11,.65,.39),light=mat(0xffe3a5,.69,.31),blue=mat(0x007b80,.41,.25),jade=mat(0x137381,.45,.27),teal=mat(0x00404c,.35),ruby=mat(0x91202b,.22,.55),red=mat(0x780516,.22),wine=mat(0x310311),black=mat(0x0c080d,.04,.57),ebony=mat(0x101519,.48,.29),ivory=mat(0xffe4ba,.1,.29),skin=mat(0xeaae8b),paint=mat(0xffffff,.016,.62,true),silk=mat(0xffffff,.1,.67,true),hair=mat(0xffffff,.34,.443,true),gilt=mat(0xffffff,.69,.3,true),clay=mat(0xd6c2a6,0,.65);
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


const profile=[[233,62],[270,133],[302,152],[324,145],[349,139],[368,140],[384,149],[398,159],[408,164],[418,169],[430,173],[442,173],[451,171],[463,166],[479,152],[496,64]],
edge=[[243,3],[271,80],[301,91],[336,95],[363,94],[380,87],[396,76],[404,65],[419,61],[440,60],[456,52],[468,42],[479,24],[484,.25]];
function smile(x){let a=abs(x);return 444-11.9*pow(a/48,4.7)+1.18*bell((a-24)/13)-1.25*bell(a/19)}
// Continuous bridge, rounded tip and short columella above the muzzle.
const ridge=[[322,0],[341,4],[355,6.2],[364,6.4],[374,9],[385,13.6],
 [395,14.5],[402,16.9],[407,16.8],[412,9.6],[417,1.8],[424,0]];
function depth(x,y){
 let a=abs(x),wing=bell((a-14.5)/7.5)*bell((y-405)/8.7);
 let z=sample(profile,y)-.0049*x*x-16*pow(a/100,6)-1*bell((y-352)/41)*pow(a/75,2)
 +2.3*bell((a-40)/29)*bell((y-359)/21)+7.6*bell((a-53)/32)*bell((y-343+.4*a)/15)
 +5.2*bell((a-66)/25)*bell((y-378)/22)
 +sample(ridge,y)*bell(x/(17.5-6.5*sm((y-388)/23)))
 +12*wing-1.9*bell((a-22)/4.5)*bell((y-405)/10)-2.9*bell((a-12)/4)*bell((y-408)/3.8)
 +1.25*bell((a-4)/3)*bell((y-425)/9)
 -18*sm((y-384)/37)*sm((a-18)/49)-6.5*bell((a-46)/11)*bell((y-433)/11)
 +4.1*bell((a-19)/23)*bell((y-426)/19)-.94*bell(x/2.8)*bell((y-423)/10)
 -2.05*bell((y-smile(x))/4.42)*sm((56-a)/23)-1.87*bell((y-458)/5.6)*bell(x/24)
 +1.4*bell((y-437)/7)*bell((a-44)/10);
 return z;
}
function face(x,y,z=0){return V(x,y,depth(x,y)+z)}
const peach=[[0,332],[10,348],[27,338],[56,313],[70,309],[80,316],[84,332],[85,349]],bottom=[[0,363],[14,377],[37,383],[58,381],[74,373],[82,362],[85,349]];
function pigment(x,y){
 let a=abs(x),b=sample(peach,a),d=sample(bottom,a),rim=min(y-b,d-y,85-a),s=sm((rim+3.3+1.65*rnd())/9),e=a/sample(edge,y);
 let c=C(0xffdabd).lerp(C(0xc87460),.21*bell((y-393)/19)+.22*bell((y-445)/12)+.46*bell((y-404)/14)*bell(x/24));
 c.lerp(C(0xe37862),.91*sm((1.21-Math.hypot(x/23,(y-405)/14))/.62)+.24*bell(x/4)*bell((y-424)/8));
 let r=C(0xe8221c).lerp(C(0x7b0d12),.7*bell((y-361+.16*a)/10)*bell((a-39)/33)+.27*bell((y-344)/12));
 c.lerp(r,s*(.72+.28*sm((rim+1)/8)));
 let edgeShadow=sm((e-.81)/.19)*.59+bell((y-405)/7)*bell((a-53)/6)*.12;
 return c.multiplyScalar((.84+.31*rnd())*(1-edgeShadow)*(1-.71*bell((y-smile(x))/5)*bell(a/58))*(1-.26*bell((y-412)/5)*bell(x/24))*(1-.71*sm((y-451)/27))*(1-.57*bell((a-45)/9)*bell((y-434)/8)))
}
grid(368,326,paint,(u,v)=>{let y=mix(243,484,v),x=(2*u-1)*sample(edge,y);return[face(x,y,.051*rnd()),pigment(x,y)]});
const undercoat=mat(0x8a531f,.12,.61);
grid(96,64,undercoat,(u,v)=>{let y=mix(243,484,v),a=(u-.5)*pi,x=sample(edge,y)*sin(a);return V(x,y,depth(x,y)-89*cos(a))});
for(let s of [-1,1]){
 const brow=[[0,348],[.17,341],[.47,321],[.75,309],[.89,311],[1,321]];
 function browPt(u,v){
 let x=s*(13+71*u),w=pow(sin(pi*u),.55)*(10.9+4.22*bell((u-.71)/.24)),y=sample(brow,u)+(v-.5)*w;
 return face(x,y,.64+1.38*sin(pi*v)*sin(pi*u))
 }
 grid(104,21,paint,(u,v)=>[browPt(u,v),C(0x25252b).multiplyScalar(.57+rnd()*.83)]);
 for(let j=0;j<14;j++)tube(t=>browPt(.009+.29*t,j/14).add(V(-s*(1-t)*(2+rnd()),360+.5*(1-t),.16)),t=>.34*sin(pi*t),black,10,5);
 // Continuous curved upper and lower eyelids, with the iris occluded by the raised upper lid.
 function eyeY(u,v){
 let f=sin(pi*clamp(u));
 return 366.8-14.65*u-pow(f,.91)*(9.46+2.28*cos(u*pi))+v*14.1*pow(f,.86)
 }
 function eye(u,v,h=0){return face(s*(15+48*u),eyeY(u,v),1.03+2.2*pow(sin(pi*u),.87)*(.62+.38*sin(pi*v))+h)}
 grid(142,51,paint,(u,v)=>{
 let p=eye(u,v),a=s*(u-.455)*48,b=360-p.y-356.8,d=Math.hypot(a,b);
 let c=C(0xffdec2).multiplyScalar(.25+.56*sin(pi*v)*(.55+.45*sin(pi*u)));
 if(d<10.2){
 let f=.54+.18*sin(57*Math.atan2(a,b)+d*.35)+.31*rnd();
 c=C(0x160908).lerp(C(0xf3a43d),sm((10.1-d)/2.8)*f*(.64+b/18))
 }
 if(d<5)c=C(0x0d0507);
 c.multiplyScalar(.52+.47*sm(v/.39));
 if(Math.hypot(a+2.6,b+1.35)<1.23||Math.hypot(a-3.7,b-2.5)<.53)c=C(0xfff6d7).multiplyScalar(2.5);
 return[p,c]
 });
 for(let k of [0,1]){
 grid(91,16,paint,(u,v)=>{
 let y=eyeY(u,k)+(k?1:-1)*v*(k?6.38:9.3)*pow(sin(pi*u),.75),x=s*(15+48*u);
 let c=pigment(x,y).lerp(C(k?0xef785e:0x5d0c17),.48*bell((v-.24)/.22)*sin(pi*u));
 let h=(1-sm(v))*(1.03+1.36*pow(sin(pi*u),.87))+sin(pi*u)*sin(pi*v)*(k?.73:1.07);
 return[face(x,y,.12+h),c]});
 }
 tube(t=>eye(t,1,.2),t=>.09+.96*sin(pi*t),mat(0x51151b),40,6);
 tube(t=>eye(t,0,.3),t=>.11+1.04*sin(pi*t),black,40,6);
 grid(112,9,black,(u,v)=>{
 let t=u*1.4,x=15+t*48,y=t<=1?eyeY(t,0):352.15-10*(t-1)-26*(t-1)**2;
 return face(s*x,y-(v-.19)*pow(sin(pi*u),.83)*(5.5+3.1*u),1.44+1.2*sin(pi*v)+1.27*max(0,sin(pi*t)))});
 tube(t=>face(s*(15+48*t),eyeY(t,0)-8*sin(t*pi),.88),t=>.77*sin(pi*t),mat(0x5c0912),38,6);
 tube(t=>face(s*(15+48*t),eyeY(t,1)+1.65*sin(pi*t),2.17),t=>.72*sin(pi*t),mat(0xf08a68),42,6);
 // Supple alar rim and a recessed nostril.
 grid(48,16,paint,(u,v)=>{
 let x=s*(6.6+12.2*u),y=412-8.1*u-1.8*sin(pi*u)+(v-.5)*6.8*pow(sin(pi*u),.63);
 return[face(x,y,.26),C(0x43121a).lerp(C(0x9b4331),v*v)]});
 tube(t=>face(s*(6.6+12.1*t),412-8.1*t-4.9*sin(pi*t),.42),t=>.74*sin(pi*t),mat(0xf7aa8d),30,7);

 // Folded fleshy ears with concha, antihelix and inner lobe.
 function ear(a,v,h=0){let x=113+v*(16+2.5*sin(a))*cos(a)+v*6*sin(a),y=358-26*v*sin(a),rim=bell((v-.82)/.21);
 return V(s*(x+h*.63+9*rim),y,-4-(x-113)*1.12+11*rim+h)}
 ball(V(100*s,358,-5),7,20,15,mat(0xb87151),s*.62);
 grid(68,26,paint,(u,v)=>[ear(tau*u,v),C(0x26110a).lerp(C(0xbb7a54),sm((v-.37)/.52))],true);
 tube(t=>ear(-1.26+t*4.27,.52,8),t=>3.8*sin(pi*t),skin,32,10);
 tube(t=>ear(.23+t*2.77,.45+.11*sin(pi*t),12),t=>2.65*sin(pi*t),mat(0xbc7d56),32,10);
 grid(64,18,paint,(u,v)=>[ear(tau*u,1-v,-10*pow(v,.44)),C(0xac7051).multiplyScalar(.56+.36*v)],true)
}

for(let s of [-1,1]){
 grid(153,28,paint,(u,v)=>{
 let x=99*(u-.5),a=abs(x),t=pow(sin(pi*u),.69);
 let y=smile(x)+s*v*(s<0?8.8+3.7*bell((a-8)/7):12.1)*t;
 let c=C(0x7c0a13).lerp(C(s<0?0xe42237:0xff716f),sm(v*2.1)).lerp(pigment(x,y),sm((v-.59)/.41));
 c.lerp(pigment(x,y),.88*sm((a-22)/20));return[face(x,y,.11+t*(2.2*(1-sm(v))+(s<0?1.65:2.17)*sin(pi*v))),c.multiplyScalar((.93+.12*rnd())*(.29+.71*sm((45-a)/20)))]});
 tube(t=>face(s*(34+16*t),smile(34+16*t)+1.4*t,.26),t=>1.17*sin(pi*t),mat(0x532423),24,7)
}
tube(t=>{let x=t*99-49.5;return face(x,smile(x),.3+2.5*pow(sin(pi*t),.69))},t=>1.14*pow(sin(pi*t),.42),mat(0x631116),72);

// Variable-width curved relief, with staggered swept locks and secondary cuts.
use('fur');
const under=mat(0x653110,.17,.67);
ball(V(0,350,-8),103,140,103,under,0,58);

// Interpolate the swept surface so each tapering filament hugs the carved lock underneath.
function mane(fn,count,tone=1,amp=1){
 const phase=rnd()*6,faceLock=count<25,fore=count===12;
 const n=count*17,m=60,points=[],norms=[];
 grid(n,m,hair,(u,v)=>{
 let p=fn(u,v),du=fn(min(1,u+.003),v).sub(fn(max(0,u-.003),v)),dv=fn(u,min(1,v+.003)).sub(fn(u,max(0,v-.003))),normal=du.cross(dv).normalize();
 if(normal.dot(p.clone().sub(V(0,367,0)))<0)normal.negate();
 let x=u*count,sc=sin(pi*v),s=x+.26*sin(x*.77+v*5+phase)+.158*sin(x*1.38-v*8)+.19*sin(x*.58+v*12)*sc;
 let k=abs(sin(pi*s)),f=abs(sin(pi*(s*3.64+.15*sin(x*2.1+v*14)+.28*sin(x*3.2-v*8)))),a=.59+.32*sin(s*1.6+phase+v*4)+.09*sin(x*3.1);
 let h=pow(k,.59)*(2.4+2.2*a)+pow(f,.53)*1.33+1.46*sin(v*12+x*1.4);
 p.addScaledVector(normal,h*amp*pow(sc,.43));
 // Keep the filaments behind the ear bowl, even on oblique views.
 const bowl=Math.hypot((p.y-2)/35,(p.z-5)/36);
 p.x*=1-.12*sm((.77-bowl)/.38);
 let c=C(0x391b07).lerp(C(0xe29225),min(1,(.1+.87*pow(k,.5)*(.27+.73*f))*(.54+.49*a))).multiplyScalar(tone(u,v)*(.81+.3*rnd()));
 points.push(p);norms.push(normal);
 return[p,c]
 });
 const colorBase=C(0x6b3109),lit=C(0xffc35b);
 function interp(a,u,v){
 let s=clamp(u)*n,t=clamp(v)*m,i=min(n-1,s|0),j=min(m-1,t|0),b=i+j*(n+1);
 return a[b].clone().lerp(a[b+1],s-i).lerp(a[b+n+1].clone().lerp(a[b+n+2],s-i),t-j)
 }
 let positions=[],indices=[],colors=[];
 for(let i=0;i<count*(faceLock?20:9);i++){
 const start=rnd(),fine=i%3!==0,t0=rnd()**1.45*.78,len=min(1-t0,(.19+rnd()*.49)*(fore?1.2:1)),l=12+Math.round(len*36);
 const thickness=(fine?.18+.38*rnd():.55+.79*rnd())*(faceLock?1:1.32);
 const shade=rnd(),q=3.2+6*rnd(),ph=rnd()*tau,shift=rnd()-.5,clearance=rnd()*.6;

 for(let j=0;j<=l;j++){
 const t=j/l,v=t0+t*len;
 let u=clamp(start+(.113*sin(q*v+ph)+.08*sin(12*v+start*67)+shift*t*.45)/count);
 const p=interp(points,u,v),normal=interp(norms,u,v).normalize();
 let w=interp(points,u+.002,v).sub(interp(points,u-.002,v)).normalize();
 const taper=pow(sin(pi*t),.53),width=taper*thickness;
 const col=colorBase.clone().lerp(lit,(.12+.92*shade)*(.71+.29*sin(t*pi))).multiplyScalar(tone(u,v)*(.87+.23*rnd()));
 for(let k=-1;k<=1;k++){
 let a=p.clone().addScaledVector(w,k*width).addScaledVector(normal,(-.37+taper*(.92+clearance))+(k?-.19:width*.86));
 let toneK=k<0?.5:k>0?.49:1.53;
 positions.push(a.x,a.y,a.z);colors.push(col.r*toneK,col.g*toneK,col.b*toneK);
 let b=positions.length/3-1;
 if(j&&k>-1)indices.push(b-4,b-3,b,b-4,b,b-1)
 }
 }
 }
 let g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();add(g,hair)
}

let hairline=[[0,326],[14,311],[32,299],[53,291],[70,292],[81,296],[88,310]];
for(let s of [-1,1]){
 mane((u,v)=>{
 let x=u*88,y=sample(hairline,x),a=u*1.42+.14*sin(u*pi),p=face(x,y,1);
 p.lerp(V(117*sin(a),212+74*(1-cos(a)),119*cos(a)),v);p.z+=(14*sin(pi*v)-14*sm((v-.51)/.27))*(1-.75*u*u);p.x=s*(p.x+9*sin(pi*u)*sin(pi*v));return p
 },12,(u,v)=>1.36-.55*u+.49*sin(pi*v)-.68*sm((v-.56)/.35),.89);
 // Each contour maps a cross section from chin through the jaw onto the temple.
 const path=pts=>new T.CatmullRomCurve3(pts.map(pt=>V(...pt)));
 let yPath=[[0,481],[.16,471],[.31,445],[.45,405],[.57,396],[.71,380],[.84,351],[1,290]];
 let ridge=path([[0,495,173],[36,500,148],[67,477,126],[82,441,112],[92,415,102],[100,389,88],[103,358,74],[106,315,77],[98,275,80]]);
 let out=path([[0,504,141],[41,505,121],[75,481,94],[96,451,82],[106,430,76],[110,397,67],[106,352,54],[114,303,44],[114,271,32]]);
 let end=path([[0,524,68],[34,532,60],[64,511,49],[86,485,40],[99,448,31],[109,407,25],[100,365,24],[111,315,4],[114,269,-9]]);
 mane((u,v)=>{
 let y=sample(yPath,u),x=u<.16?u/.16*(sample(edge,471)-3):sample(edge,y)-5-4.5*bell((y-425)/24),p=face(x,y,1),offset=.115*sin(u*pi)*sin(v*pi)-.103*sin(v*6.4)*bell((u-.455)/.24);
 let b=ridge.getPoint(clamp(u+offset)),c=out.getPoint(u),d=end.getPoint(u);
 let q=p.multiplyScalar((1-v)**3).addScaledVector(b,3*v*(1-v)**2).addScaledVector(c,3*v*v*(1-v)).addScaledVector(d,v**3);
 q.y+=sm(v)*(13-20*sin(pi*u))-9*sin(pi*v)*bell((u-.55)/.21);q.x-=13*bell((360-q.y-361)/29)*sm((v-.51)/.44);q.x*=s;q.z+=sin(pi*v)*7;
 // Sweep the cheek into the sideburn so the muzzle remains visible in profile.
 const sideburn=bell((360-q.y-375)/62);
 q.z-=sideburn*6*sin(pi*v);
 q.y+=6.5*bell((360-q.y-495)/42);
 return q
 },21,(u,v)=>(1.22-.23*u)*(1-.84*sm((v-.17)/.69)),1.21);
 // A separate, overlapping sweep from the root of each ear into the jaw.
 mane((u,v)=>{
 let a=.81+1.52*v+.11*sin(pi*2*v+3*u),y=368+119*u+43*v-9*sin(pi*v+4*u)+5*sin(u*16+11*v);
 let w=94+21*sin(pi*v)-41*sm((y-429)/80)-28*bell((y-356)/29)-10*sm((v-.56)/.35);
 const seam=sin(pi*u)*sin(pi*v)
 return V(s*(w+3*seam)*sin(a),y,(w-2)*cos(a)-8+9*seam)
 },19,(u,v)=>.7-.25*u-.2*v,1.02);
 // Feathered temple curls over the seam between the forehead and sideburn.
 mane((u,v)=>{
 let a=.73+.68*v+.13*u;
 return V((111+2*u)*s*sin(a),267+57*u-17*sin(v*2.88)+9*v,133*cos(a)+6)
 },9,(u,v)=>.68+.26*sin(pi*v),.78)
}
mane((u,v)=>{
 let a=(u-.5)*5.35+pi+.063*sin(v*13+u*12)+.047*sin(v*24+u*27)+.032*sin(v*14+u*67)+.028*sin(v*18+u*46),q=sm((v-.68)/.32),y=285+v*229;
 const p=V((105-33*q+3*sin(pi*v))*sin(a),y-22*cos(a)*sin(pi*v)+13*q*cos(a),-12+(108+11*sin(pi*v)-46*q)*cos(a));
 p.x*=1-.106*bell((360-p.y-358)/31)*bell((p.z-8)/25);
 return p
},36,(u,v)=>.31+.64*sin(pi*v),1.43);


// Golden silk under the tilted filigree and a crown of pierced lotus petals.
mane((u,v)=>{
 let a=tau*u+.11*sin(u*6+v*7),b=1.84*v;
 return V(113*sin(a)*sin(b),292-102*cos(b),117*cos(a)*sin(b)-4)
},38,(u,v)=>1.05-.5*v,.87);
use('crown');
const crown=(a,h=0,b=0)=>V((120+b)*sin(a),274-44*cos(a)+24*sin(a)**2-h,(145+b)*cos(a)-4);
grid(148,8,black,(u,v)=>crown(tau*u,-5.5-4*sin(v*pi),-v*26),true);
for(let h of [-6,0,10,24,28])tube(t=>crown(t*tau,h),h<0?6:3,h<0?black:gold,144,10);
grid(164,8,bronze,(u,v)=>crown(tau*u,v*30),true);
for(let i=0;i<88;i++){
 let a=tau*i/88;
 ball(crown(a,6,4),4.7,4.9,4,light,a,10);ball(crown(a,6,7),2.95,3.05,2.5,blue,a,10);
 if(i%2===0){ball(crown(a,19,5),8.4,8.8,6,gold,a,12);ball(crown(a,19,9),5.9,5.7,5.1,jade,a,12)}
 ball(crown(a,-.2,4),2,2,2,light,0,8)
}
for(let i=0;i<16;i++){
 let a=tau*i/16,H=i===0?84:i%2?42:57;
 const gem=(x,y,z)=>crown(a+x*.0074,24+y,z+11*y/H);
 for(let s of [-1,1]){
 tube(t=>gem(s*(24*(1-t)+7*sin(t*pi*2)),H*t,4),t=>3.7+1.4*sin(t*pi*2),gold,22,8);
 tube(t=>gem(s*(19+11*cos(t*7.3)*(1-t*.83)),7+H*.32*t+12*sin(t*7.3)*(1-t*.68),14+4*t),t=>2.75-.8*t,light,24);
 tube(t=>gem(s*(13+9*cos(t*8)*(1-t*.65)),H*.48+H*.23*t+11*sin(t*8)*(1-t*.6),10+7*t),t=>3.3-1.5*t,gold,21);
 tube(t=>gem(s*(12*sin(pi*t)),H*(.13+.88*t),14),1.7,light,20,7);
 ball(gem(s*18,H*.28+8,20),3.4,4,3.6,i===0?ivory:blue,a,10);
 for(let j=0;j<6;j++){
 let t=j/6;ball(gem(s*(24*(1-t)+7*sin(t*pi*2)),H*t,8),2,2,2,light,a,8)
 }
 if(!i)ball(gem(s*34,H*.67,12),8.5,9,8,ivory,a);
 }
 ball(gem(0,H*.52,8),11,H*.49,8,gold,a);
 ball(gem(0,H*.56,15),8.5,H*.342,7,i%2?bronze:blue,a);
 ball(gem(0,H,10),4.6,5.5,5,light,0,12)
}
for(let a of [0,.42,-.42,.88,-.88,1.44,-1.44,1.94,-1.94]){
 let H=a===0?113:abs(a)<.6?101:abs(a)<1?89:78,b=a===0?-68:abs(a)<1?-3:7;
 let p=crown(a,H,b);tube([crown(a,19,-8),p],5,bronze);
 grid(92,66,silk,(u,v)=>{
 let c=pi*v,q=tau*u,rad=32+1.03*rnd()+sin(q*12)*.42;
 return[p.clone().add(V(sin(q)*sin(c)*rad,360+cos(c)*rad,cos(q)*sin(c)*rad)),C(0xc10a1a).multiplyScalar(.47+.82*rnd())]
 },true);
}
use('plumes');
for(let s of [-1,1]){
 const path=new T.CatmullRomCurve3([V(s*94,229,-66),V(s*122,153,-141),V(s*140,103,-232),V(s*154,87,-302),V(s*168,120,-361),V(s*186,330,-401)]);
 function plume(t,w){
 let p=path.getPoint(t),d=path.getTangent(t),k=.41+.46*sm((t-.47)/.42),cross=d.clone().cross(new T.Vector3(s,0,0)).normalize(),n=cross.clone().multiplyScalar(cos(k)).addScaledVector(d.clone().cross(cross),sin(k)*s),r=(38-21*t)*pow(sin(pi*t),.39);
 return p.addScaledVector(n,r*w).addScaledVector(n.clone().cross(d),5*(1-w*w))
 }
 for(let side of [-1,1])grid(19,495,silk,(u,v)=>{
 let t=clamp(v+.021*u*sin(v*pi)),k=(v*24+u*.034),shade=k%1;
 let c=C(side>0?0xe5c79b:0xb88550).lerp(C(0x241c17),sm((.34-shade)/.14));
 return[plume(t,side*u*(1-.076*bell((shade-.1)/.08))),c.multiplyScalar(.55+.53*rnd())]
 });
 tube(t=>plume(t,0),t=>2.1*(1-t),black,80);
 for(let j=0;j<46;j++){
 let v=j/179,h=j%2?1:-1,L=.038+.083*rnd(),wid=1.01+.94*rnd();
 grid(6,12,silk,(u,t)=>[plume(v+L*t,h*(t*wid+(u-.5)*.53*sin(t*pi))).add(V(0,360,6+5*sin(t*pi))),C(j%3?0x00967f:0x005849).multiplyScalar(.35+u*.92+sin(t*pi)*.21)])
 }
}

for(const g of [groups.mask,groups.fur,groups.crown]){
 g.rotation.z=.048;g.position.x=-2
}
use('armor');
const damask=mat(0xffffff,.22,.62,true),lacquer=mat(0x23343b,.24,.51);
ball(V(0,509,0),95,110,88,wine,0,42);
// A sloping embroidered gorget wrapped over the gilded shoulder mantle.
function mantle(a,t,b=0){
 let k=abs(sin(a)),w=100+141*t-33*t*t,z=104+35*t-11*t*t,y=485+81*pow(max(0,cos(a)),5)+t*(85-6*cos(a)-36*k*k);
 return V((w+b*.54)*sin(a),y-b*.68,(z+b*.64)*cos(a))
}
function lining(a,v){
 let top=mantle(a,1),a1=sin(a),a2=cos(a);
 let base=V(87*a1,638-16*a1*a1,85*a2);
 return top.lerp(base,v).add(V(9*a1*sin(pi*v),360+10*sin(pi*v),7*a2*sin(pi*v)))
}
grid(186,28,lacquer,(u,v)=>lining(u*tau,v),true);
grid(150,12,lacquer,(u,v)=>lining(u*tau,1).lerp(V(0,642,0),v),true);
grid(190,34,red,(u,v)=>mantle(u*tau,v),true);
tube(t=>mantle(t*tau,1),3,bronze,168,8);
for(let i=0;i<5;i++){
 let n=29+2*i,step=tau/n;
 for(let j=0;j<n;j++){
 let a=(j+(i%2)*.5)*step;
 if(abs(sin(a))<.075&&cos(a)>0)continue;
 let goldScale=rnd()>.51;
 const f=(x,y,b=0)=>{
 let t=.19*i+.008+y*(.115+.125*sqrt(max(0,1-x*x)));
 let aa=a+x*step*.502;
 return mantle(aa,t,b+2+i*.16+3.5*sin(y*pi*.73)*(1-x*x))
 };
 grid(17,11,gilt,(u,v)=>{
 let x=u*2-1;
 return[f(x,v,.7*rnd()),C(goldScale?0xfac250:0xd54222).lerp(C(0xffda82),.48*sm((v-.26)/.64)).multiplyScalar((.66+.41*rnd())*(.23+.77*sm(v/.58))*(1-.43*x*x))]
 });
 tube(t=>f(2*t-1,1,1.1),1.51,light,15,7);
 tube(t=>f((2*t-1)*.86,.83,.85),.89,gold,13,6)
 }
}
function collar(a,t,b=0){
 let q=pow(max(0,cos(a)),6),p=mantle(a,.03);
 p.y+=mix(49+8*q,-6,t)+4*sin(t*pi)+b*.27;
 let w=10*sin(pi*t)+b+1.85*sin(5*pi*t+.7*sin(a*7));
 p.x+=(w-11*(1-t))*sin(a);p.z+=(w-4*(1-t)+21*q*(1-t))*cos(a);return p
}
function velvet(u,v){return C(0xc41222).multiplyScalar((.69+.48*rnd())*(.47+.56*pow(abs(sin(v*pi)),.42))*(.86+.14*sin(v*14+u*12)))}
grid(236,45,damask,(u,v)=>[collar(u*tau,v),velvet(u,v)],true);
for(let i of [0,1])tube(t=>collar(t*tau,i),i?2.3:4.5,i?gold:red,150);
for(let s of [-1,1]){
 for(let [a,w,m] of [[.088,.19,damask],[.61,.215,damask],[.825,.128,blue],[2.32,.096,blue],[2.47,.136,damask]]){
 let strip=(v,t)=>mantle(s*(a+w*(v-.5)+(.32-.34*t)*sin(a*1.83)),t,9+2*sin(v*pi)+sin(t*14+v*5));
 grid(16,46,m,(u,v)=>m===damask?[strip(u,v),velvet(v,u)]:strip(u,v));
 for(let i of [0,1])tube(t=>strip(i,t),1.8,a===.088?ruby:gold,34,6)
 }
}
// Crossed silk edging and a line of gilt couched stitches on each seam.
for(const side of [-1,1]){
 const ribbon=(u,t,b=0)=>mantle(side*(.106+.93*t+.29*sin(t*pi)+.11*(u-.5)),
   .92-.76*t+.075*(u-.5),16+b+2.7*sin(pi*u));
 grid(16,64,damask,(u,t)=>[ribbon(u,t),velvet(t,u)]);
 for(const k of [0,1])tube(t=>ribbon(k,t,1),1.55,gold,54,8);
 for(let i=0;i<23;i++){
   const t=(i+.5)/23;
   tube(u=>ribbon(.27+.46*u,t+.014*u,1),.8,light,4,5)
 }
 const braid=(u,t)=>mantle(side*(.19+.94*t+.11*(u-.5)),.06+.16*t+.11*sin(t*pi)+.096*u,14+2*sin(u*pi));
 grid(14,54,damask,(u,t)=>[braid(u,t),velvet(t,u)]);
 for(const k of [0,1])tube(t=>braid(k,t),1.55,ruby,54,8)
}
groups.armor.rotation.y=.146;
groups.armor.rotation.z=-.026;
use('base');
let molding=[[0,605],[84,606],[89,617],[99,642],[110,647],[128,648],[130,653],[126,660],[139,665],[146,678],[159,680],[167,689],[168,698],[161,705],[0,705]];
grid(144,molding.length-1,ebony,(u,v,i,j)=>V(molding[j][0]*sin(tau*u),molding[j][1],molding[j][0]*cos(tau*u)),true);
for(let [rad,y] of [[129,652],[133,665],[144,675],[163,700]])tube(t=>V(rad*sin(t*tau),y,rad*cos(t*tau)),3.4,ebony,112);
scene.add(new T.HemisphereLight(0xffeee3,0xe3c8b9,.76));
function lamp(x,y,z,color,power,shadow=false){
 let o=new T.DirectionalLight(color,power);o.position.set(x,y,z);scene.add(o);o.castShadow=shadow;
 if(shadow){o.shadow.mapSize.set(2048,2048);Object.assign(o.shadow.camera,{left:-520,right:520,top:520,bottom:-520,near:1,far:2500});o.shadow.normalBias=.63;o.shadow.bias=-.00023;o.shadow.radius=4}
}
lamp(-570,495,690,0xffeee0,3.26,true);lamp(420,240,-560,0xc6edff,3.36);lamp(470,190,380,0xfce5d8,.61);lamp(-180,0,-450,0xffd2a7,2.15);

// A virtual softbox reflection in the gilding and black lacquer.
const finish=new Set();
root.traverse(o=>{if(o.material)finish.add(o.material)});
for(let m of finish)m.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 ray=reflect(vec3(0.,0.,-1.),normal);
 float reflection = 0.58*smoothstep(.45,.59,ray.y)*(1.0-smoothstep(.62,.82,ray.y));
 reflection+=1.26*pow(max(0.0,dot(ray,normalize(vec3(-.93,.36,.22)))),17.);
 reflection+=.64*pow(max(0.0,dot(ray,normalize(vec3(.75,.21,-.31)))),12.);
 reflection+=.28*pow(max(0.0,dot(ray,normalize(vec3(.4,-.48,.8)))),13.);
 outgoingLight+=reflection*mix(vec3(.027),diffuseColor.rgb*.67+.067,metalnessFactor);
 float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 outgoingLight*=.968+.064*grain;
 #include <opaque_fragment>
 `)
};
let sh=document.createElement('canvas');sh.width=sh.height=256;let ctx=sh.getContext('2d'),grad=ctx.createRadialGradient(128,128,0,128,128,128);
grad.addColorStop(0,'#000');grad.addColorStop(.51,'#000d');grad.addColorStop(1,'#0000');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
let shadow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(sh),depthWrite:false}));scene.add(shadow);shadow.scale.set(590,57,1);shadow.position.set(0,-344,0);
let yaw,pitch,zoom,part,plain,center=new T.Vector3(),size;
function frame(){
 let box=new T.Box3().makeEmpty(),q=new T.Quaternion().setFromEuler(new T.Euler(pitch*pi/180,yaw*pi/180,0)),p=new T.Vector3();
 root.updateMatrixWorld(true);
 root.traverseVisible(o=>{if(!o.geometry)return;let a=o.geometry.attributes.position;for(let i=0;i<a.count;i+=3)box.expandByPoint(p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyQuaternion(q))});
 box.getCenter(center);if(part==='all')center.x*=mix(1,.18-.69*bell((yaw+30)/15),sm((innerWidth/innerHeight-1.3)/.48));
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
function reset(){yaw=-26.5;pitch=1.2;plain=false;$('clay').setAttribute('aria-pressed','false');$('part').value='all';select()}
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
