const T=THREE, {sin,cos,PI,pow,exp,sqrt,abs,max,min}=Math, tau=2*PI
const V=(x,y,z)=>new T.Vector3(x,y,z)
const sculpture=new T.Group(), groups={}, library=new Map()
let current
function part(name){
  current=groups[name]=new T.Group(); current.name=name; sculpture.add(current)
}
function paint(color,metalness=.06,roughness=.42,extra={}){
  return new T.MeshStandardMaterial({color,metalness,roughness,...extra})
}
const gold=paint(0xffb739,.78,.26),light=paint(0xffdf80,.72,.23),dark=paint(0x8b3d0d,.61,.4),bronze=paint(0xb36314,.71,.35),jade=paint(0x009496,.33,.24),aqua=paint(0x25dad4,.29,.2),blue=paint(0x004356,.38,.3),silk=paint(0xb30b18,.25,.38),red=paint(0xed1a13,.25,.3),wine=paint(0x580917,.15),ink=paint(0x100910,.09,.36),white=paint(0xfff4ce,.05,.28),pink=paint(0xf16564,.08,.3),rose=paint(0x922024),fur=paint(0xdb7114,.32),honey=paint(0xf7a12f,.4),straw=paint(0xffcf69,.38),rust=paint(0x96400e,.31),black=paint(0x090f15,.36,.21)
function mesh(g,m){
 const o=new T.Mesh(g,m);current.add(o);return o
}
function ball(m,x,y,z,a,b=a,c=a,rot=0,quality=18){
 if(!library.has(quality))library.set(quality,new T.SphereGeometry(1,quality,Math.ceil(quality*.72)))
 let o=mesh(library.get(quality),m);o.position.set(x,y,z);o.rotation.z=rot;o.scale.set(a,b,c);return o
}
function grid(n,h,fn,m,flip=false){
 let pos=[],uv=[],ind=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
   let a=i/n,b=j/h,[x,y,z,u=a,v=b]=fn(a,b);pos.push(x,y,z);uv.push(u,v)
   if(j*h>=0&&j&&i){let k=j*(n+1)+i,l=k-n-1; if(flip)ind.push(l-1,k-1,l,k-1,k,l);else ind.push(l-1,l,k-1,k-1,l,k)}
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals()
 return mesh(g,m)
}
function path(p){return new T.CatmullRomCurve3(p.map(a=>V(...a)))}
function tube(m,p,r,n=18,k=8,flat=1,dir=[0,0,1]){
 const c=path(p),ref=V(...dir);let a,b,d,f
 return grid(k,n,(u,t)=>{
  if(u===0){
   f=c.getPoint(t);d=c.getTangent(t)
   if(abs(ref.dot(d))>.9999)ref.set(1,0,0)
   a=V().crossVectors(ref,d).normalize();b=V().crossVectors(d,a).normalize();ref.copy(b)
  }
  let radius=typeof r==='function'?r(t):r
  return f.clone().addScaledVector(a,cos(u*tau)*radius).addScaledVector(b,sin(u*tau)*radius*flat).toArray()
 },m)
}
const spike=t=>pow(max(.00001,sin(t*PI)),.55)
function ring(m,x,y,z,a,b,r,plane='xy',n=48){
 let p=Array.from({length:n+1},(_,i)=>{let u=tau*i/n;return plane==='xy'?[x+a*sin(u),y+b*cos(u),z]:[x+a*sin(u),y,z+b*cos(u)]})
 tube(m,p,r,n)
}
function tex(size,draw){
 let canvas=document.createElement('canvas');canvas.width=canvas.height=size;draw(canvas.getContext('2d'),size)
 let t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function lathe(m,profile,ratio=1){
 let g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),112)
 let o=mesh(g,m);o.scale.z=ratio;return o
}
part('Plinth')
lathe(black,[[0,.01],[1.73,.01],[1.82,.055],[1.85,.135],[1.81,.2],[1.7,.236],[1.59,.32],[1.59,.46],[1.71,.48],[1.78,.55],[1.75,.62],[1.48,.68],[0,.68]],.75)
for(let [r,y,w] of [[1.84,.09,.025],[1.74,.226,.018],[1.597,.325,.017],[1.6,.45,.016],[1.758,.58,.034]])ring(gold,0,y,0,r,r*.75,w,'xz',88)
for(let i=0;i<48;i++){
 let a=i*tau/48;ball(bronze,1.59*sin(a),.39,1.195*cos(a),.029,.038,.027,0,8)
}
part('Mantle')
ball(wine,0,1.35,0,2.04,1.03,1.09)
ball(blue,0,1.73,0,1.66,1.1,1.16)
ball(silk,0,2.36,0,1.1,.68,.91)
for(let s of [-1,1])for(let i=0;i<5;i++){
 let p=[[s*1.56,2.05-.13*i,-.39],[s*1.45,2.2-.127*i,.38],[s*.93,1.86-.13*i,1.04],[s*.47,1.57-.13*i,1.17],[-s*.04,1.39-.13*i,1.18]]
 tube([jade,gold,blue,jade,gold][i],p,[.14,.05,.098,.09,.038][i],36,12)
}
for(let s of [-1,1]){
 for(let i=0;i<3;i++){
 let p=[[s*1.41,2.12-.15*i,.4],[s*1.29,2.26-.16*i,-.63],[s*.68,2.13-.22*i,-1.01],[0,1.94-.25*i,-1.17]]
 tube([jade,gold,silk][i],p,i===1?.05:.15,24)
 }
 for(let i=0;i<13;i++){
   let t=i/12;ball(i%3?light:aqua,s*(.18+t*1.05),1.02+t*.56,1.22-t*t*.29,.05)
 }
}
for(let i=0;i<4;i++){
 let y=2.19+i*.126
 ring(i===0||i===3?gold:red,0,y,0,1.12,1.03,i===0?.068:.084,'xz')
}
function flower(x,y,z,r,n=8){
 ball(dark,x,y,z,r,r,.22*r)
 ring(gold,x,y,z,r,r,.067*r)
 for(let i=0;i<n;i++){
 let a=i*tau/n
 for(let [m,b,w,d] of [[light,.37,.2,.14],[jade,.31,.136,.19],[aqua,.19,.074,.23]])
 ball(m,x+.615*r*sin(a),y+.615*r*cos(a),z+r*d,r*w,r*b,.102*r,-a,12)
 }
 ball(gold,x,y,z+.23*r,.4*r,.4*r,.21*r)
 ball(red,x,y,z+.36*r,.29*r,.29*r,.24*r)
}
flower(0,1.32,1.27,.47);let rear=current.children.length;flower(0,1.48,1.17,.48);for(let obj of current.children.slice(rear)){obj.position.applyAxisAngle(V(0,1,0),PI);obj.rotateOnWorldAxis(V(0,1,0),PI)}
part('Scale armor')
for(let s of [-1,1]){
 ball(wine,s*1.92,1.6,0,1.13,.94,1.12)
 // Rows of scalloped plates hug the entire shoulder
 for(let row=0;row<5;row++){
 let a0=1.72-row*.295
 for(let i=0;i<18;i++){
 let q=tau*(i+(row%2)/2)/18
 let x=s*(1.85+.12*cos(a0)+1.17*sin(a0)*sin(q)),y=1.595+.99*cos(a0),z=1.175*sin(a0)*cos(q)
 let panel=new T.Group(); current.add(panel)
 panel.position.set(x,y,z);panel.rotation.order='YXZ';panel.rotation.y=s*q;panel.rotation.x=a0-PI/2
 function plate(m,y,z,w,h,d){
 let o=ball(m,0,y,z,w,h,d,0,12); panel.add(o)
 }
 let w=.255*sin(a0)
 plate(dark,0,0,w+.026,.298,.092)
 plate(gold,0,.046,w,.278,.082)
 plate((row+i)%2?red:silk,.028,.078,w*.825,.216,.069)
 plate(light,-.1,.15,.037,.038,.025)
 plate(row===4?aqua:bronze,.024,.148,w*.38,.067,.018)
 }
 }
 for(let k=0;k<3;k++)ring([gold,jade,gold][k],s*1.91,1.21-.075*k,0,1.081-.05*k,1.08-.05*k,.046,'xz')
 ball(blue,s*1.9,2.42,0,.92,.28,.92)
 for(let i=0;i<16;i++){
 let q=i*tau/16,x=s*1.9+sin(q)*.46,z=cos(q)*.46
 let o=ball(gold,x,2.545,z,.16,.13,.43);o.rotation.y=q
 o=ball(jade,x,2.59,z,.117,.11,.39);o.rotation.y=q
 }
 ring(gold,s*1.9,2.51,0,.86,.86,.048,'xz')
 ball(red,s*1.9,2.65,0,.33,.19,.33)
}
part('Face')
const mask=tex(2048,(c,N)=>{
 c.scale(N/4,-N/4);c.translate(2,-6.1)
 const bg=c.createLinearGradient(0,2.1,0,6.1)
 for(let [p,color] of [[0,'#b35223'],[.14,'#f9bd75'],[.39,'#ffe7af'],[.76,'#ffc570'],[1,'#a14619']])bg.addColorStop(p,color)
 c.fillStyle=bg;c.fillRect(-2,2.1,4,4)
 function stroke(d,fill,w,line){
 const p=new Path2D(d)
 if(w){c.lineJoin='round';c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
 if(fill){c.fillStyle=fill;c.fill(p)}
 }
 const heart='M0 4.98 C.54 5.5 1.28 5.13 1.345 4.43 C1.41 3.72 .93 3.53 .69 3.3 Q.31 2.97 0 2.8 Q-.31 2.97 -.69 3.3 C-.93 3.53 -1.41 3.72 -1.345 4.43 C-1.28 5.13 -.54 5.5 0 4.98Z'
 stroke(heart,null,.246,'#4a1812');stroke(heart,null,.204,'#fff6d7')
 let red=c.createRadialGradient(0,4.56,.03,0,4.25,1.47)
 red.addColorStop(0,'#fa3920');red.addColorStop(.72,'#d81315');red.addColorStop(1,'#920f16')
 stroke(heart,red,.026,'#8d1009')
 for(let s of [-1,1]){
 c.save();c.scale(s,1)
 stroke('M.112 4.075 Q.332 4.566 .8 4.49 Q1.07 4.51 1.247 4.682 Q1.185 3.95 .66 3.781 Q.355 3.625 .112 4.075Z','#fff7dc')
 stroke('M.203 3.963 Q.61 3.527 1.07 4.004 Q.745 3.607 .473 3.63Z','#ffb388')
 stroke('M.365 3.38 Q.994 3.696 1.134 4.018 Q.744 3.439 .365 3.38Z','#ffdaaa')
 stroke('M.128 4.53 Q.215 4.784 .6 4.812 C1.013 4.867 1.105 5.024 1.07 5.07 Q1.044 4.928 .731 4.936 Q.245 4.973 .128 4.53','#fff4c9')
 c.restore()
 }
 let sn=c.createRadialGradient(0,3.24,.18,0,3.23,.95)
 for(let [p,col] of [[0,'#ffc78c'],[.73,'#ffe1ae'],[.94,'#ed9973'],[1,'#c84232']])sn.addColorStop(p,col)
 stroke('M0 3.747 C.43 3.726 .995 3.52 .817 3.072 Q.636 2.553 0 2.533 Q-.636 2.553 -.817 3.072 C-.995 3.52 -.43 3.726 0 3.747Z',sn)
})
let skin=paint(0xffffff,.03,.49,{map:mask})
const thick=y=>sqrt(max(0,1-pow(abs((y-4.14)/1.72),2.25)))
const width=y=>1.535*thick(y)*(1-.13*exp(-((y-2.94)**2)/.28))
function skull(x,y,c){
 const d=(a,b,w,h)=>exp(-(((abs(x)-a)/w)**2+((y-b)/h)**2))
 return .09+1.29*thick(y)*c+max(0,c)*(.59*d(0,3.2,.905,.59)+.455*d(0,2.77,.72,.4)+.18*d(.9,3.72,.42,.35)-.152*d(.59,4.115,.48,.237)+.161*d(.54,4.521,.49,.192)+.21*d(0,3.87,.207,.434))
}
function Z(x,y){return skull(x,y,sqrt(max(0,1-(x/width(y))**2)))}
grid(196,148,(u,t)=>{
 let a=tau*(u-.5),y=2.42+t*3.44,x=sin(a)*width(y)
 return [x,y,skull(x,y,cos(a)),(x+2)/4,(y-2.1)/4]
},skin)
function line(s,m,p,r,k=12,flat=1){
 tube(m,p.map(([x,y,z])=>[s*x,y,Z(x,y)+z]),r,30,k,flat)
}
for(let s of [-1,1]){
 // Eye opening and convex sclera
 const eye=(t,v)=>{
 let x=.162+.955*t,y=4.004+.247*t+(v>0?.192:.174)*v*pow(max(0,sin(PI*t)),.71)
 return [s*x,y,Z(x,y)+.025+.147*(1-v*v)*sin(PI*t)]
 }
 grid(44,20,(t,v)=>eye(s<0?1-t:t,v*2-1),white)
 for(let v of [-1,1]){
 let p=Array.from({length:15},(_,i)=>eye(i/14,v))
 tube(ink,p,t=>(v===1?.058:.032)*(.36+spike(t)),36,10)
 }
 let x=.528,y=4.106,z=Z(x,y)+.151
 for(let [m,r,d,e] of [[ink,.182,.049,.005],[bronze,.158,.048,.025],[gold,.137,.048,.029],[ink,.11,.039,.049]]){
 let o=ball(m,s*x,y,z+e,r,r,d,0,30);o.rotation.y=s*.32
 }
 ball(white,s*x-.036,y+.057,z+.09,.038);ball(light,s*x+.056,y-.061,z+.087,.015)
 line(s,ink,[[.143,4.415,.017],[.298,4.56,.064],[.745,4.657,.062],[1.073,4.751,.06],[1.23,4.998,.026]],t=>.131*spike(t)*(1.4-t),16,.81)
 line(s,ink,[[.595,4.651,.01],[.94,4.616,.047],[1.134,4.697,.044],[1.279,4.852,.012]],t=>.055*spike(t))
 line(s,ink,[[.24,4.218,.021],[.483,4.396,.032],[.916,4.424,.02],[1.23,4.592,.018]],t=>.022*spike(t))
 line(s,ink,[[.74,4.337,.02],[1.103,4.296,.04],[1.256,4.484,.01]],t=>.063*spike(t))
 line(s,ink,[[.69,3.895,.01],[.966,4.025,.02],[1.21,4.252,.01]],t=>.016*spike(t))
 line(s,rose,[[.067,3.745,.012],[.106,3.849,.02],[.228,3.963,.01]],t=>.036*spike(t))
 // smile
 line(s,rose,[[.54,3.33,.02],[.703,3.274,.029],[.742,3.105,.013]],t=>spike(t)*.028)
}
ball(pink,0,3.637,1.876,.267,.16,.195,0,32)
for(let s of [-1,1]){
 ball(pink,s*.226,3.609,1.845,.153,.111,.14,-s*.22)
 ball(rose,s*.168,3.579,2,.113,.052,.035,s*.34)
 ball(ink,s*.168,3.581,2.012,.093,.034,.028,s*.34)
}
let mouth=[[-.69,3.238,.02],[-.45,3.101,.033],[-.12,3.074,.045],[.08,3.048,.048],[.43,3.116,.038],[.673,3.271,.015]]
for(let [m,offset,d,r] of [[pink,-.059,0,.083],[pink,.069,.01,.055],[wine,0,.052,.051],[white,.017,.079,.022]]){
 line(1,m,mouth.map(([x,y,z])=>[x,y+offset*max(0,1-(x/.67)**2),z+d]),t=>r*spike(t),14,.71)
}
part('Mane and ears')
ball(rust,0,4.16,-.25,1.64,1.65,1.4,0,48)
for(let s of [-1,1]){
 ball(fur,s*1.65,4.02,0,.559,.667,.28,-s*.35,36)
 ball(rose,s*1.68,4.042,.129,.403,.498,.201,-s*.35,32)
 let ear=[[1.56,3.471,.184],[1.977,3.723,.221],[2.128,4.305,.218],[1.898,4.568,.205],[1.59,4.463,.221],[1.574,4.2,.288],[1.818,4.055,.334],[1.911,4.279,.3]]
 tube(honey,ear.map(([x,y,z])=>[x*s,y,z]),t=>.092*(.5+spike(t)*.6),45,12)
 ball(fur,s*1.605,3.843,.287,.197,.178,.1)
}
function lock(p,r,i){
 tube([honey,fur,honey,fur,straw][i%5],p,t=>r*spike(t)*(1.45-t),16,10,.65)
 tube(i%2?straw:honey,p.map(([x,y,z],k)=>[x,y,z+(.61*r)*sin(PI*k/(p.length-1))]),t=>.021*spike(t),11,5)
}
for(let s of [-1,1]){
 for(let i=0;i<16;i++){
 let t=i/15,y=5.27-2.347*t,x=1.47-.74*pow(t,3)-.146*exp(-((t-.023)**2)/.028),h=.21-.074*t
 let z=Z(x-.04,y)
 lock([[x*s,y,z-.13],[(x+.115)*s,y-.132,z+.015],[(x+.29)*s,y-.215,z-.062],[(x+.44-.23*t)*s,y-.117-.305*t,z-.219]],h,i)
 }
}
for(let i=0;i<38;i++){
 let a=i*tau/38
 if(cos(a)>.56)continue
 for(let j=0;j<5;j++){
 let y=5.35-.479*j,r=1.65-.103*((y-4.38)**2)
 let pts=[[r-.25,y],[r,y-.37],[r+.025-.046*j,y-.7],[r+.14-.11*j,y-.84]].map(([d,h],k)=>[sin(a+.055*k)*d,h,cos(a+.055*k)*d-.118])
 tube([honey,fur,rust,fur][(i+j)%4],pts,t=>.235*spike(t)*(1.36-.83*t),14,9)
 }
}
part('Coronet')
lathe(blue,[[0,5.193],[1.52,5.193],[1.61,5.35],[1.56,5.84],[1.3,6.18],[.8,6.47],[0,6.58]],.91)
for(let [r,y,w,m] of [[1.55,5.23,.082,gold],[1.6,5.35,.035,light],[1.59,5.67,.051,gold],[1.57,5.76,.063,red],[1.56,5.84,.051,gold],[1.298,6.18,.052,gold],[.8,6.48,.053,gold]])ring(m,0,y,0,r,r*.91,w,'xz',96)
function radial(a,p){return p.map(([x,y,z])=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)])}
function radialBall(m,a,y,r,w,h,d,zrot=0){
 let o=ball(m,r*sin(a),y,r*cos(a),w,h,d,zrot,14)
 o.rotation.order='YXZ';o.rotation.y=a;return o
}
for(let i=0;i<32;i++){
 let a=i*tau/32,r=1.634-.142*cos(a)**2
 radialBall(gold,a,5.513,r,.121,.14,.076)
 radialBall(i%4?aqua:red,a,5.513,r+.035,.083,.104,.079)
 radialBall(light,a+.098,5.5,r+.021,.038,.039,.044)
 radialBall(light,a,5.168,r-.047,.057,.069,.056)
}
for(let i=0;i<12;i++){
 let a=i*PI/6,r=1.57-.131*cos(a)**2
 for(let s of [-1,1]){
 let p=[[0,5.746,r],[.254*s,5.95,r-.031],[.28*s,6.298,r-.25],[.077*s,6.604,r-.31],[0,6.71,r-.279]]
 tube(gold,radial(a,p),.051)
 tube(light,radial(a,p.map(([x,y,z])=>[x*.735,y-.023,z+.03])),.02)
 radialBall(jade,a+s*.104,6.167,r-.072,.11,.268,.06,s*-.312).rotateX(-.45)
 let curl=[[.174*s,5.838,r],[.48*s,6.046,r-.035],[.535*s,6.266,r-.106],[.38*s,6.277,r-.099],[.403*s,6.125,r-.034]]
 tube(gold,radial(a,curl),t=>.044*(1.32-t))
 }
 radialBall(gold,a,6.203,r-.057,.142,.331,.1).rotateX(-.331)
 radialBall(aqua,a,6.221,r-.015,.087,.267,.104).rotateX(-.331)
 radialBall(light,a,6.692,r-.255,.081,.088,.09)
}
flower(0,5.802,1.645,.479,10)
for(let s of [-1,1]){
 let p=[[0,5.18,1.555],[s*.39,5.379,1.58],[s*.782,5.638,1.407],[s*1.2,5.728,1.071],[s*1.474,5.593,.8]]
 tube(gold,p,.085,36)
 tube(light,p.map(([x,y,z])=>[x,y,z+.071]),.025,35)
 flower(s*1.481,5.423,.872,.364)
 for(let k=0;k<3;k++){
 for(let j=0;j<6;j++)ball(j===5?red:j%2?white:gold,s*(1.471+k*.186),5.184-.097*j+.07*k,.746-.146*k,.058)
 }
}
ball(gold,0,5.159,1.603,.142,.169,.064)
ball(red,0,5.15,1.661,.091,.117,.067)
part('Silk pompoms')
const velvet=paint(0xda0616,.018,.68),scarlet=paint(0xff2018,.04,.65)
function pom(x,y,z,r){
 ball(velvet,x,y,z,r,r,r,0,28)
 for(let i=0;i<340;i++){
 let a=i*2.39996,d=i/170-1,v=V(cos(a)*sqrt(1-d*d),d,sin(a)*sqrt(1-d*d))
 let q=V(x,y,z).addScaledVector(v,r*.916)
 let o=ball(i%3?velvet:scarlet,q.x,q.y,q.z,r*.077,r*(.131+.013*sin(i*23)),r*.073,0,6)
 o.quaternion.setFromUnitVectors(V(0,1,0),v)
 }
}
pom(0,6.986,.445,.513)
for(let s of [-1,1]){
 pom(s*1.662,6.267,.584,.415)
 pom(s*.884,6.525,-.468,.317)
}
part('Pheasant plumes')
for(let s of [-1,1]){
 let c=path([[s*1.22,5.853,-.122],[s*1.456,6.891,-.31],[s*2.184,7.597,-.665],[s*3.139,7.662,-1.27],[s*3.954,6.901,-1.987],[s*4.22,5.696,-2.513],[s*4.05,4.029,-2.895]])
 function plume(t,v){
 let f=c.getPoint(t),a=c.getTangent(t),b=V(-a.y,a.x,.27).normalize()
 return f.addScaledVector(b,v*(.035+.158*spike(t))*(1-t**11)).toArray()
 }
 for(let j=0;j<54;j++){
 let m=[black,light,bronze,black,jade,ink][j%6]
 for(let v of [-1,1]){
 m.side=T.DoubleSide
 grid(5,3,(u,b)=>plume(min(1,(j+b+.006)/54+u*.018*(1-j/54)),v*u),m)
 }
 }
 for(let j=0;j<175;j++){
 let t=j/175
 for(let v of [-1,1]){
 let p=[plume(t,0),plume(min(1,t+.012),.76*v),plume(min(1,t+.022),1.11*v)]
 tube(j%9===1?gold:ink,p,b=>.006*(1-b),4,4)
 }
 }
 tube(gold,Array.from({length:42},(_,i)=>plume(i/41,0)),t=>.028*(1-t)+.005,88)
}
current=groups['Mantle']
for(let i=-5;i<=5;i++){
 const a=i*.173
 ball(gold,1.185*sin(a),2.342,1.117*cos(a),.083,.181,.079)
 ball(i%2?jade:aqua,1.193*sin(a),2.342,1.173*cos(a),.058,.133,.049)
}
for(let s of [-1,1]){
 for(let j=0;j<2;j++){
 let p=[[.005*s,1.81+j*.096,1.179],[.353*s,1.931+j*.078,1.154],[.64*s,2.015+j*.061,1.058],[.873*s,2.118+j*.04,.989]]
 tube(j?gold:jade,p,.031,21)
 }
 for(let i=0;i<5;i++){
 let t=i/5
 ball(i%2?light:aqua,s*(.112+.628*t),1.814+.254*t,1.194-.104*t,.047)
 }
}
