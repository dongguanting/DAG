'use strict'
const skin=mat(0xf5be9d,.66),black=0x181017,gold=mat(0xffbe1b,.51),sun=mat(0xffc82a,.48)
const sides=[-1,1]
part('Face')
const skull=[
[251,.2,.2,101],[253,20,25,99],[261,40,42,89],[277,65,65,70],
[301,89,91,46],[326,106,110,29],[354,119,124,19],[380,126,135,10],
[408,131,142,6],[440,135,146,3],[480,136,146,0],[529,130,137,-5],[577,109,110,-9],[611,75,80,-11],[628,.1,.1,-10]]
function carve(x,y){
  const a=abs(x),g=(cx,cy,rx,ry)=>gauss((a-cx)/rx)*gauss((y-cy)/ry)
  return -9*g(56,411,35,21)-3*g(23,407,9,14)+5*g(41,433,25,10)
    +5*g(79,373,40,24)+6*g(0,308,46,19)+2.6*g(0,300,30,6)
    -1.6*g(0,291,24,6)+4*g(0,273,32,18)
    +21*g(0,369,14,38)+12*g(0,345,14,11)+7*g(14,343,9,6)
    -2*g(10,338,5,3.5)-2*g(0,334,15,4)-1.6*g(0,320,6,9)
}
function front(x,y){
  const [,r,d,c]=section(skull,y),f=sqrt(max(0,1-(x/r)**2))
  return c+d*pow(f,.79)+carve(x,y)*min(1,2*f)
}
const complexion=mat(0xffffff,.66,0,{vertexColors:true})
grid('Head',complexion,302,222,(u,v)=>{
  const y=lerp(251,628,v),[,r,d,c]=section(skull,y),a=u*tau,x=r*sin(a)
  return [x,y,cos(a)>0?front(x,y):c+d*cos(a)]
},true,(u,v,x,y,z)=>{
  const a=abs(x),g=(cx,cy,w,h)=>gauss((a-cx)/w)*gauss((y-cy)/h)
  return tone(0xffd8b9,0xab583e,(.38*g(45,421,45,24)+.25*g(90,373,33,20)+.4*g(0,310,35,7)+.61*g(0,337,21,7)+.3*g(0,292,27,7)+.38*g(0,448,160,13))*clamp(z/75))
})
const trace=(name,paint,X,r,z=1.6)=>line(name,paint,samples(42,t=>{const [x,y]=spline(X,t);return [x,y,front(x,y)+z]}),r,12,2)
const hairline=t=>.16+.74*pow(sin(PI*t),.44)
for(let s of sides){
  // Shaped helix, antihelix, conchal bowl and a softly rolled lobe.
  const ear=(a,t)=>{
    const h=sin(a),w=cos(a),q=(w*(1+.2*h)*24+8*h)*t
    const z=9+17*Math.sqrt(max(0,1-t*t))-13*gauss((t-.35)/.31)+5*gauss((t-.82)/.105)+5*gauss((t-.58)/.1)*h
    return [s*(127+q*.77+z*.66),388+45*h*t,10-q*.66+z*.77]
  }
  grid('Ear',complexion,84,32,(u,v)=>ear(u*tau,v),true,(u,v)=>tone(0xffcaa7,0xab5a43,.47*gauss((v-.33)/.31)))
  grid('Ear back',skin,84,18,(u,v)=>{
    let [x,y,z]=ear(u*tau,v),d=22*sqrt(1-v*v)+6*gauss((v-.8)/.11)*(1-v)
    return [x-s*d*.66,y,z-d*.77]
  },true)
  egg('Tragus',skin,s*128,381,36,7,12,7)
  // Hand-drawn eye contours mapped onto the cheek and orbital surfaces.
  const upper=[[29,396],[40,412],[54,424],[70,428],[85,427],[96,420]]
  const lower=[[29,396],[40,393],[54,391],[70,391],[85,396],[96,420]]
  const lid=(t,q)=>lerp(spline(lower,t)[1],spline(upper,t)[1],q)
  const eyeZ=(a,y)=>front(a,y)+1.35+7.2*gauss((a-61)/28)*gauss((y-411)/23)
  grid('Sclera',0xfffafa,48,20,(u,v)=>{
    const a=spline(lower,u)[0],y=lid(u,v)
    return [s*a,y,eyeZ(a,y)]
  })
  const iris=mat(0xffffff,.31,0,{vertexColors:true})
  grid('Iris',iris,76,42,(u,v)=>{
    const r=16.9*v,a=60+r*cos(tau*u),y=411+r*sin(tau*u)
    return [a*s,y,eyeZ(a,y)+.65+1.15*(1-v*v)]
  },true,(u,v,x,y)=>tone(0x005490,0x21cbff,(426-y)/30+.05*sin(u*tau*41)).lerp(new T.Color(0x09152e),clamp((v-.78)*8)))
  egg('Pupil',0x070b14,s*60,411,eyeZ(60,411)+2.5,5.1,5.3,1.7)
  egg('Glimmer',0xffffff,s*60-6,418,eyeZ(abs(s*60-6),418)+2.9,1.75,1.86,.9)
  for(let q of [0,1]){
    line('Lid',black,samples(26,t=>{
      const a=spline(lower,t)[0],y=lid(t,q)
      return [a*s,y,eyeZ(a,y)+.4]
    }),t=>q?(.32+2.15*pow(t,.58)):.2+.87*t,10,2)
  }
  trace('Lid crease',0xa55739,[[35,416],[51,430],[67,434],[81,433]].map(([x,y])=>[s*x,y]),hairline)
  for(const border of [true,false]){
    grid('Brow',border?0x703611:0xffc632,52,5,(u,v)=>{
      const [x,y]=spline([[15,416],[19,413],[41,425],[69,441],[93,453]],u)
      const h=.24+2.71*pow(sin(u*PI),.42)+(border?.77:0)
      const Y=y+(v*2-1)*h-(border?.5:0)
      return [s*x,Y,front(x,Y)+(border?1.7:2.5)+.48*sin(v*PI)]
    })
  }
  for(const pts of [
    [[66,366],[84,363],[101,359],[112,355]],
    [[63,345],[79,339],[93,332],[102,325]],
    [[60,323],[71,316],[80,307],[86,300]]]){
    trace('Cheek ink',black,pts.map(([x,y])=>[x*s,y]),t=>.13+.83*pow(sin(t*PI),.42),.60)
  }
  trace('Nostril',0x86492e,[[6,338],[11,339],[15,338.5]].map(([x,y])=>[x*s,y]),t=>.48*sin(PI*t),.8)
}
trace('Smile',0x5e2a1b,[[-44,314],[-33,311],[-15,308],[6,307],[26,310],[43,317]],t=>.33+.79*pow(sin(t*PI),.37),0.68)
trace('Lip',0xffd7b6,[[-21,302],[0,300],[21,302]],t=>sin(t*PI)*.45,.35)
part('Headband')
const cloth=mat(0x20395b,.86),steel=mat(0xd8dfe6,.38,.34),bolt=mat(0xe5e5df,.28,.58),groove=0x1a1d26
lathe('Indigo twill',cloth,[[442,135,149,0],[444,145,157,0],[448,147,160,0],[456,146,159,0],[466,145,158,0],[492,146,158,-1],[511,145,157,-2],[531,147,159,-3],[541,143,155,-3],[545,132,141,-4]],152,5,([x,y,z],a,v)=>{
  const h=(1-cos(a))
  const l=(1.7*sin(4*a+v*13)+.8*cos(7*a-20*v))*h
  return [x+sin(a)*l,y-5*h+2*h*sin(3*a+5*v),z+l*cos(a)]
})
const band=(x,y,k=0)=>[(162+k)*sin(x/156),y,(162+k)*cos(x/156)-1]
function plate(name,paint,w,h,k){
  // Rounded rectangle swept along the circumference.
  grid(name,paint,152,14,(u,v)=>{
    let a=tau*u,co=cos(a),si=sin(a),rad=16
    const b=spline([[4,-4],[3,-.8],[1,0],[.5,.3]],v)
    const x=Math.sign(co)*(w-rad)*pow(abs(co),.22)+co*(rad-b[0])
    const y=Math.sign(si)*(h-rad)*pow(abs(si),.45)+si*(rad-b[0])
    const f=clamp(v/.35)
    return band(x*f,491+y*f,k+b[1]-6*clamp((v-.75)*4))
  },true)
}
plate('Bezel',groove,106,39,3)
plate('Steel',steel,103,37,6)
for(let s of sides)for(let i of [-1,0,1]){
  let x=s*(87-3*abs(i)),y=491+24*i
  for(const k of [0,1]){
    const m=egg('Rivet',k?bolt:groove,...band(x,y,k?6:5),k?5.2:6,k?5.2:6,k?4.6:2)
    m.rotation.y=x/156
  }
}
// The village crest winds out into a triangular leaf and a short stem.
const crest=[[4,490],[7,493],[4,497],[-2,496],[-5,490],[-2,484],[6,482],[13,487],[14,496],[8,504],[-3,506],[-13,500],[-17,490],[-14,480],[-5,472],[7,470],[18,474],[24,483],[25,495],[20,506],[10,513],[-4,514],[-19,508],[-26,496],[-37,473],[-37,470],[-34,470],[-16,470],[6,470]]
for(const points of [crest,[[18,507],[26,513],[32,521]]]){
  line('Engraving',bolt,points.map(([x,y])=>band(x+3,y-1,6)),3.05)
  line('Leaf',0x10151b,points.map(([x,y])=>band(x+3,y,7)),2.63)
}
egg('Knot',cloth,0,476,-162,35,37,21)
for(let s of sides)loft('Ties',cloth,[[0,480,-161,18,8],[s*29,436,-183,21,8],[s*41,385,-190,19,7],[s*53,323,-179,14,5],[s*46,293,-172,1,1]])
part('Golden locks')
egg('Crown',0xdf9619,0,543,-12,140,106,143)
egg('Nape',0xcd8613,0,400,-68,119,97,82)
const blonde=mat(0xffffff,.59,0,{vertexColors:true})
function lock(A,bright=0){
  // Parallel transport keeps the flutes on the same side through curved tips.
  const root=V(...A[0]),end=V(...A[A.length-1]),axis=end.clone().sub(root).normalize()
  let side=V(1,0,0)
  if(abs(axis.x)>.82)side=V(0,1,0)
  let B,pt,w,h
  const phase=(a,t)=>a*5.0+t*.84+root.y
  grid('Carved lock',blonde,46,34,(u,t)=>{
    if(u===0){
      const P=spline(A,t)
      pt=V(...P);w=max(.2,P[3]);h=max(.2,P[4]??w)
      const dir=V(...spline(A,t+.001)).sub(V(...spline(A,t-.001))).normalize()
      B=V().crossVectors(dir,side).normalize()
      side=V().crossVectors(B,dir).normalize()
    }
    const a=u*tau,phi=phase(a,t)
    const r=1+.041*cos(phi)+.022*cos(3*a+t*.65)-.017*cos(phi*2)
    return pt.clone().addScaledVector(side,w*r*cos(a)).addScaledVector(B,h*r*sin(a)).toArray()
  },true,(u,t)=>tone(0xa6590c,bright?0xffdd52:0xfcc136,.09+.95*pow(t,.79)+.092*cos(phase(u*tau,t))))
}
for(let i=-4;i<=4;i++){
  const a=PI+i*.346+.045*sin(5*i),w=sin(a),b=cos(a)
  const q=(r,y,h)=>[r*w,y,r*b-20,h]
  lock([q(83,472,9),q(106,421,32),q(119,364,23),q(147,299+25*cos(3*i+.6),3),q(149,296+25*cos(3*i+.6),.3)])
}
for(let i=-4;i<=4;i++){
  const a=PI+i*.36,w=sin(a),b=cos(a)
  const q=(r,y,h)=>[r*w,y,r*b-15,h]
  lock([q(75,446,4),q(109,423,24),q(126,390,19),q(156+11*sin(5*i),348+24*cos(2*i+.7),1)])
}
for(let i=-5;i<=5;i++){
  const a=PI+i*.316,w=sin(a),b=cos(a)
  const q=(r,y,h)=>[r*w,y,r*b-16,h]
  lock([q(62,550,7),q(117,538,40),q(161,526,28),q(191+12*cos(i*2),492+23*sin(i*4),1).map((x,k)=>k===2?x-27:x)])
}
for(let i=-5;i<=5;i++){
  const a=PI+i*.355+.11,w=sin(a),b=cos(a)
  const q=(r,y,h)=>[r*w,y,r*b-14,h]
  lock([q(59,541,9),q(108,567,51),q(157,584,31),q(178+20*sin(a*3),606+29*cos(5*a),1).map((x,k)=>k===2?x-33:x)],1)
}
for(let i=0;i<8;i++){
  const a=i*tau/8+.28,w=sin(a),b=cos(a)
  if(b>.56)continue
  const q=(r,y,h)=>[r*w,y,r*b-15,h]
  lock([q(29,552,15),q(71,595,51),q(109,639,32),q(152+20*cos(5*a),673+21*sin(3*a),1)],1)
}
lock([[4,551,-25,19],[6,607,-31,58],[3,669,-33,34],[-19,722,-39,3],[-20,725,-39,.2]],1)
for(let s of sides){
  const L=(A)=>lock(A.map(([x,...r])=>[s*x,...r]),1)
  L([[104,480,45,5],[113,449,58,15],[123,419,67,10],[124,390,76,1.3]])
  L([[72,533,71,15],[118,552,92,30],[151,521,88,20],[181,479,76,1.5]])
  L([[52,532,109,8],[86,553,132,26],[117,527,133,23],[133,483,128,12],[142,453+s*4,126,1.5]])
  L([[38,545,52,15],[88,559,98,39],[132,575+6*s,95,24],[183,594+13*s,72,1]])
}
lock([[-6,548,91,18],[-36,558,124,35],[-75,585,119,25],[-124,615,105,1]],1)
lock([[24,537,110,14],[39,566,125,37],[56,608,122,26],[93,657,103,1]],1)
lock([[8,540,122,14],[5,550,145,22],[-13,580,148,15],[-38,607,146,1]],1)
lock([[-23,544,42,15],[-46,588,82,50],[-81,630,79,33],[-126,674,58,1]],1)
lock([[41,543,52,20],[27,594,85,48],[-7,641,87,31],[-64,694,65,1]],1)
lock([[31,542,17,19],[59,601,45,49],[76,653,46,31],[93,702,36,1]],1)
part('Jacket')
const jet=mat(0x212327,.68),rib=mat(0x23242a,.74),orange=mat(0xe7751c,.61),rust=mat(0xb94706,.72)
lathe('Neck',skin,[[198,81,78,0],[239,82,85,0],[278,85,87,-1],[330,98,94,-4],[365,95,96,0]])
lathe('Plinth',jet,[[0,.1,.1],[.1,73,67],[1,104,91],[5,113,95],[11,121,99],[53,143,108],[93,154,116],[104,153,115],[106,.1,.1]],128,1)
const torso=[
 [28,133,103,2],[36,158,148,32],[62,193,163,62],[89,225,169,87],
 [114,245,166,77],[131,230,157,69],[144,190,145,67],[164,147,131,57],[183,103,106,31],[186,74,78,9]]
function shell(a,v,l=0){
  const [y,w,d,h]=spline(torso,v)
  return [(w+l)*sin(a),y+h*sin(a)**2+max(0,-cos(a))*h*.34+l*.47,(d+l)*cos(a)]
}
grid('Shoulders',jet,160,52,(u,v)=>shell(tau*u,v),true)
function seam(a){return .31+.34*sin(a)**2+.055*(1-cos(a))}
for(let s of sides){
  const panel=(u,v,l)=>{
    const a=s*(.042+u*(PI-.042))
    return shell(a,lerp(seam(a),.953,v),l)
  }
  grid('Orange panel',orange,90,32,(u,v)=>panel(u,v,5))
  line('Welt',rust,samples(74,u=>panel(u,0,4.8)),4.5,12,2)
  line('Piping',orange,samples(74,u=>panel(u,0,7)),3.6,12,2)
  line('Placket',orange,samples(36,v=>panel(0,v,6)),3.45)
  grid('Tape',orange,15,20,(u,v)=>shell(s*(.046+u*.17),lerp(.138,.31,v),5))
  line('Seam',rust,samples(18,v=>shell(s*.22,lerp(.138,.31,v),3)),2)
  line('Seam',orange,samples(18,v=>shell(s*.05,lerp(.138,.31,v),5)),3)
}
const zip=mat(0xc7c8c6,.28,.64)
line('Zip track',rib,samples(42,t=>shell(0,lerp(.138,.84,t),3)),6.4)
for(let i=0;i<23;i++){
  const t=lerp(.15,.80,i/22),[x,y,z]=shell(0,t,8)
  const tooth=mesh('Zipper tooth',new T.BoxGeometry(8.5,4.75,4),zip)
  tooth.position.set((i%2?1:-1)*.75,y,z)
  tooth.rotation.x=-.32
}
const pull=mesh('Pull tab',new T.BoxGeometry(14,28,5),steel)
pull.position.set(0,166,141)
pull.rotation.x=-.55
const tab=mesh('Pull inset',new T.BoxGeometry(10.8,22,2),jet)
tab.position.set(0,168,143)
tab.rotation.x=-.55
const roll=[[155,94,99,19],[176,113,120,27],[196,108,111,31],[237,99,99,23],[269,101,100,21],[274,98,99,22],[274,88,89,22],[270,80,82,20]]
const collar=(a,v,b=0)=>{
  const [y,w,d,h]=spline(roll,v)
  const r=b+1.65*cos(48*a)
  return [(w+r)*sin(a),y+h*(.5-.5*cos(a)+sin(a)**2)-v*24*max(0,cos(a)), (d+r)*cos(a)-4]
}
grid('Rib knit',rib,364,36,(u,v)=>collar(tau*u,v),true)
for(let i=0;i<48;i++)line('Rib',jet,samples(14,v=>collar(i*tau/48,v,.2)),t=>1.3*sin(PI*t),7,2)
function patch(a,b,l){
  return shell(.398+a/196,.22+(b-a*.25)/272,l)
}
for(const [r,m,l] of [[21,0x4f1015,4],[19,0xe8272c,6]]){
  grid('Emblem',m,52,10,(u,v)=>patch(r*v*cos(u*tau),r*v*sin(u*tau),l+1-v*v),true)
}
line('Spiral',0x631318,samples(48,t=>{
  const a=t*PI*3.3,r=2+17*t
  return patch(r*cos(a),r*sin(a),7)
}),1.9,9,2)
line('Neck binding',rust,samples(190,t=>collar(t*tau,.154,3)),4.8,12,2)
line('Knit edging',orange,samples(190,t=>collar(t*tau,.15,4)),4.2,12,2)
present('Naruto Uzumaki','01',-28,1.6)
