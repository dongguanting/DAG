'use strict'
const skin=mat(0xf5be9d,.66),black=0x0a080b,gold=mat(0xffbe1b,.51),sun=mat(0xffc82a,.48)
const sides=[-1,1]
part('Face')
current.position.set(0,6,17)
const skull=[
[251,.2,.2,101],[254,18,24,90],[262,38,37,86],[280,60,55,73],
[301,81,75,60],[325,102,97,43],[356,115,118,24],[382,125,131,11],
[411,132,140,4],[443,134,142,6],[482,133,143,0],[529,130,137,-5],[577,109,110,-9],[611,75,80,-11],[628,.1,.1,-10]]
// Height, projection and half-width along the nasal ridge.
const nasalProfile=[
  [328,0,10],[337,2,14],[342,11,16],[347,29,17],[352,35.5,16],
  [360,33,17],[378,25,15.6],[397,14,13.7],[415,6,14],[428,4,16],[449,0,21]]
function carve(x,y){
  const a=abs(x),g=(cx,cy,rx,ry)=>gauss((a-cx)/rx)*gauss((y-cy)/ry)
  const [,rise,width]=section(nasalProfile,y)
  return -6.4*g(56,425,47,28)-2.5*g(21,417,14,19)+5.5*g(34,448,37,12)
    +2.8*g(70,388,36,24)+3.7*g(0,319,48,17)+2.65*g(0,308,36,6)
    -.73*g(0,297,31,9)+1.1*g(0,277,38,18)
    +rise*gauss(x/width)+3.7*g(13,350,9,7)
    -1.4*g(12,343,6,5)+1.5*g(0,333,10,9)+2.4*g(0,308,41,10)
}
function front(x,y){
  const [,r,d,c]=section(skull,y),f=sqrt(max(0,1-(x/r)**2))
  const temple=clamp((abs(x)-69)/52)
  const cheek=clamp((abs(x)-34)/75)
  const slope=.58+.12*gauss((y-285)/43)+.16*temple+.16*gauss((y-367)/45)*cheek
  const orbit=3.1*gauss((abs(x)-68)/45)*gauss((y-421)/28)
  const lipEdge=2.65*gauss((abs(x)-55)/33)*gauss((y-316)/33)
  const z=c+d*pow(f,slope)+(carve(x,y)-orbit-lipEdge)*min(1,2*f)
  const ease=t=>clamp(t)**2*(3-2*clamp(t))
  const socket=ease((abs(x)-15)/26)*ease((124-abs(x))/26)*gauss(pow((y-422)/33,2))
  // The eyelids and iris follow the same shallow, gently curved orbital plane.
  const lid=lerp(z,117.5-.33*(abs(x)-66)-.0048*(abs(x)-66)**2-.0035*(y-423)**2,socket*.985)
  const browLine=424+.55*(abs(x)-18)
  const plane=140-.37*(abs(x)-18)
  return lerp(lid,plane,gauss((y-browLine)/11)*clamp((abs(x)-8)/11)*clamp((114-abs(x))/26)*.98)
}
const complexion=mat(0xffffff,.66,0,{vertexColors:true})
grid('Head',complexion,380,310,(u,v)=>{
  const y=lerp(251,628,v),[,r,d,c]=section(skull,y),a=u*tau,x=r*sin(a)
  return [x,y,cos(a)>0?front(x,y):c+d*cos(a)]
},true,(u,v,x,y,z)=>{
  const a=abs(x),g=(cx,cy,w,h)=>gauss((a-cx)/w)*gauss((y-cy)/h)
  const flush=.16*g(78,380,34,24)+.16*g(0,351,15,15)+.07*g(0,319,50,22)
  const c=tone(0xffd9b9,0xe59578,flush*clamp(z/70))
  const shadow=.18*g(34,429,34,21)+.16*g(22,422,17,14)+.17*g(0,316,31,3)
    +.42*g(0,342,15,4.9)+.045*g(0,301,32,6)+.46*g(0,462,155,15)
  return c.lerp(new T.Color(0x803d29),shadow*clamp(z/82))
})
const trace=(name,paint,X,r,z=1.6)=>line(name,paint,samples(42,t=>{const [x,y]=spline(X,t);return [x,y,front(x,y)+z]}),r,12,2)
const hairline=t=>.16+.74*pow(sin(PI*t),.44)
for(let s of sides){
  // Shaped helix, antihelix, conchal bowl and a softly rolled lobe.
  // The back of the ear tilts outwards. The lobe merges with the jaw hinge.
  const ear=(a,t)=>{
    const h=sin(a),w=cos(a)
    const q=t*(w*(31+5*h)+11*h)
    const relief=8*(1-t*t)+9*gauss((t-.83)/.15)-6*gauss((t-.4)/.27)
      +5*gauss((t-.52)/.13)*max(0,h+.1)+6*gauss((h*t+.54)/.35)*(1-t*t)+8*gauss((w*t+.53)/.18)*gauss((h*t+.13)/.29)
    return [s*(127+q*.39+relief*.84-2*t*t),400+46*h*t,-22-q*.97+relief*.41]
  }
  grid('Ear',complexion,104,42,(u,v)=>ear(u*tau,v),true,(u,v)=>
    tone(0xffd9b8,0xa9593f,.36*gauss((v-.38)/.32)+.18*gauss((v-.65)/.15)*max(0,sin(u*tau))))
  grid('Ear back',skin,104,28,(u,v)=>{
    let [x,y,z]=ear(u*tau,v),d=30*sqrt(1-v*v)+3*gauss((v-.8)/.11)*(1-v)
    return [x-s*d*.94,y,z-d*.4]
  },true)
  // Hand-drawn eye contours mapped onto the cheek and orbital surfaces.
  const upper=[[34,408],[46,425],[60,437],[76,441.5],[90,439],[98,433]]
  const lower=[[34,408],[46,403],[60,401],[76,402],[90,410],[98,433]]
  const lid=(t,q)=>lerp(spline(lower,t)[1],spline(upper,t)[1],q)
  // A convex eye beneath rolled lid margins. Both edges merge into the cheek.
  const eyeZ=(a,y)=>front(a,y)+.37+3.95*gauss((a-67)/25)*gauss((y-422)/17.5)
  for(const upperLid of [0,1]){
    grid(upperLid?'Upper lid':'Lower lid',complexion,84,14,(u,v)=>{
      const a=spline(lower,u)[0], edge=lid(u,upperLid), w=pow(sin(PI*u),.65)
      const y=edge+(upperLid?1:-1)*v*(1.4+w*(upperLid?7.2:6.4))
      const roll=(1-v)**2*(1+2*v)*(eyeZ(a,edge)-front(a,edge)+.3)+(upperLid?.81:.28)*w*sin(PI*v)
      return [s*a,y,front(a,y)+roll-.28*v]
    },false,(u,v)=>tone(0xffd9b9,0x914834,(upperLid?.28:.09)*sin(PI*u)*(1-v)**2))
  }
  const enamel=mat(0xffffff,.74,0,{vertexColors:true})
  grid('Sclera',enamel,72,30,(u,v)=>{
    const a=spline(lower,u)[0],y=lid(u,v)
    return [s*a,y,eyeZ(a,y)]
  },false,(u,v)=>tone(0xfafcff,0x875b51,.52*pow(v,4)+.26*pow(abs(2*u-1),4)))
  const iris=mat(0xffffff,.83,0,{vertexColors:true})
  grid('Iris',iris,136,46,(u,v)=>{
    const r=16.8*v,a=68+r*cos(tau*u),y=422.6+r*sin(tau*u)
    return [a*s,y,eyeZ(a,y)+.28+.61*(1-v*v)]
  },true,(u,v,x,y)=>{
    const rays=.045*sin(u*tau*62+sin(v*5))+.042*sin(u*tau*39+v)
    const c=tone(0x005392,0x00baff,(446-y)/32+rays)
    return c.lerp(new T.Color(0x00010a),clamp((v-.825)*10))
  })
  grid('Pupil',new T.MeshBasicMaterial({color:0x010914,side:T.DoubleSide}),64,10,(u,v)=>{
    const a=68+5.65*v*cos(tau*u), y=422.6+5.65*v*sin(tau*u)
    return [s*a,y,eyeZ(a,y)+1.04-.055*v*v]
  },true)
  egg('Glimmer',new T.MeshBasicMaterial({color:0xfff9eb}),s*68-5,429,eyeZ(abs(s*68-5),429)+.94,.88,.94,.52)
  for(let q of [0,1]){
    line('Lid',black,samples(36,t=>{
      const a=spline(lower,t)[0],y=lid(t,q)
      return [a*s,y,eyeZ(a,y)+.86]
    }),t=>q?(.2+1.93*pow(t,.53)):.31+.99*t,10,2)
  }
  trace('Lid crease',0xbc7963,[[36,429],[54,444],[72,448],[86,445]].map(([x,y])=>[s*x,y]),t=>.24*sin(t*PI))
  for(const border of [true,false]){
    grid('Brow',border?0x652b12:0xffc740,52,5,(u,v)=>{
      const [x,y]=spline([[18,427],[23,426],[42,436],[66,450],[87,466]],u)
      const h=.24+2.18*pow(sin(u*PI),.27)+(border?.92:0)
      const Y=y+(v*2-1)*h-(border?.5:0)
      const ridge=140-.37*(x-18)
      return [s*x,Y,max(front(x,Y),ridge)+(border?1.25:2.1)+.48*sin(v*PI)]
    })
  }
  for(const pts of [
    [[70,375],[85,372],[99,369],[111,365]],
    [[66,351],[81,346],[93,340],[102,334]],
    [[57,329],[69,322],[77,315],[82,309]]]){
    trace('Cheek ink',0x281421,pts.map(([x,y])=>[x*s,y]),t=>.55+.33*pow(sin(t*PI),.23),.74)
  }
  trace('Nostril',0x935537,[[7,345],[11,345.4],[14,345]].map(([x,y])=>[x*s,y]),t=>.37*sin(PI*t),.65)
}
trace('Smile',0x703622,[[-47,318.5],[-34,316],[-12,313.7],[5,313.7],[30,315.4],[47,321]],t=>.49+.72*pow(sin(t*PI),.28),1.12)

part('Headband')
current.position.set(0,22,19)
const cloth=mat(0x29497c,.82),steel=mat(0xd8dfe6,.38,.34),bolt=mat(0xe5e5df,.28,.58),groove=0x1a1d26
lathe('Indigo twill',cloth,[[442,135,149,0],[444,145,157,0],[448,147,160,0],[456,146,159,0],[466,145,158,0],[492,146,158,-1],[511,145,157,-2],[531,149,164,-3],[541,148,163,-3],[545,134,141,-4]],152,5,([x,y,z],a,v)=>{
  const h=(1-cos(a))
  const l=(2.45*sin(4*a+v*13)+1.33*cos(7*a-20*v))*h
  return [x+sin(a)*l,y-13*h+1.8*h*sin(3*a+5*v),z+l*cos(a)]
})
const band=(x,y,k=0)=>[(165+k)*sin(x/156),y,(165+k)*cos(x/156)-1]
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
plate('Bezel',groove,108,40,3)
plate('Steel',steel,105,38,6)
for(let s of sides)for(let i of [-1,0,1]){
  let x=s*(89-3*abs(i)),y=491+24*i
  for(const k of [0,1]){
    const m=egg('Rivet',k?bolt:groove,...band(x,y,k?6:5),k?5.2:6,k?5.2:6,k?4.6:2)
    m.rotation.y=x/156
  }
}
// The village crest winds out into a triangular leaf and a short stem.
const crest=[[6,491],[6,495],[4,497],[-2,496],[-5,490],[-2,484],[6,482],[13,487],[14,496],[8,504],[-3,506],[-13,500],[-17,490],[-14,480],[-5,472],[7,470],[18,474],[24,483],[25,495],[20,506],[10,513],[-4,514],[-19,508],[-26,496],[-37,473],[-37,470],[-34,470],[-16,470],[6,470]]
for(const points of [crest,[[18,507],[26,513],[32,521]]]){
  line('Engraving',bolt,points.map(([x,y])=>band(x+3,y-1,7.0)),3.16)
  line('Leaf',0x10151b,points.map(([x,y])=>band(x+3,y,8.3)),2.65)
}
egg('Knot',cloth,0,463,-160,32,31,18)
for(let i=-2;i<=2;i++)loft('Knot fold',cloth,[[i*9-9,438,-158,10,7],[i*10,452,-169,10,8],[i*10+4,473,-173,9,9],[i*9+10,490,-155,5,5]])
part('Golden locks')
current.position.set(0,7,18)
egg('Nape',0xc17b16,0,397,-64,112,78,82)
egg('Crown',0xd48617,0,561,-6,132,65,139)
const blonde=mat(0xffffff,.66,0,{vertexColors:true})
// Transport an oval, gently ridged section along each sweep. The fluting
// narrows towards the tip, giving the locks a common direction.
function lock(A,bright=0){
  A=A.map(([x,y,z,w,h=w])=>[x,y,z,w,h])
  const start=V(...A[0]),axis=V(...A[A.length-1]).sub(start).normalize()
  let side=abs(axis.x)>.86?V(0,1,0):V(1,0,0),B,pt,w,h
  const twist=start.y*.138
  const phase=(a,t)=>a*7+twist+.62*t
  grid('Carved lock',blonde,76,40,(u,t)=>{
    if(u===0){
      const P=spline(A,t)
      pt=V(...P);w=max(.1,P[3]);h=max(.1,P[4]??w)
      const dir=V(...spline(A,t+.001)).sub(V(...spline(A,t-.001))).normalize()
      B=V().crossVectors(dir,side).normalize()
      side=V().crossVectors(B,dir).normalize()
    }
    const a=u*tau,phi=phase(a,t)
    const relief=.011*cos(phi)-.008*cos(2*phi)+.006*cos(3*a-.25*t)+.0029*sin(phi*2.6+3*t)
    const r=(1+relief*(1-t**4))*(t===1?.006:1)
    return pt.clone().addScaledVector(side,w*r*cos(a)).addScaledVector(B,h*r*sin(a)).toArray()
  },true,(u,t)=>{
    const phi=phase(u*tau,t)
    const shade=.13+.94*pow(t,.8)+.087*cos(phi)-.113*cos(2*phi)+.024*sin(3*phi+.5)+.052*cos(u*tau*9+t)
    return tone(0xaf520d,bright?0xffdc4a:0xffc435,shade)
  })
}
// The longer undercut lies against the nape. A second tier parts into
// staggered points behind the ear, angled outward rather than down.
for(let i=-4;i<=4;i++){
  const a=PI+i*.259, q=(r,y,h,sweep)=>[r*sin(a+sweep),y,r*cos(a+sweep)-15,h]
  const fall=277+6*abs(i)+12*sin(i*3.8),w=.041*sin(4*i)
  lock([q(77,457,13,0),q(94,415,33,0),q(110,366,29,w*.3),q(126,fall+44,17,w),q(144,fall+5,4,w),q(145,fall,1,w)])
}
for(let i=-3;i<=3;i++){
  const a=PI+i*.341+.074,q=(r,y,h)=>[r*sin(a),y,r*cos(a)-18,h]
  const end=315+10*abs(i)+16*sin(i*2.3)
  lock([q(81,466,10),q(104,417,34),q(138,384,31),q(170,end+10,7),q(177,end+5,1)])
}
for(let i=-3;i<=3;i++){
  const a=PI+i*.372-.09,q=(r,y,h)=>[r*sin(a),y,r*cos(a)-15,h]
  const end=369+5*abs(i)+11*sin(i*2.7)
  lock([q(89,452,12),q(116,418,26),q(137,406,22),q(148,end+12,6),q(154,end+6,1)],1)
}
// Broad, asymmetric spikes in overlapping tiers.
function spike(start,mid,end,r,h=r){
  const p=(f,g,w)=>[...start.map((v,i)=>lerp(lerp(v,end[i],f),mid[i],g)),r*w,h*w]
  lock([p(0,0,.64),p(.26,.46,1.15),p(.59,.41,.91),p(.855,.16,.47),p(.969,.015,.133),p(1,0,.046)],1)
}
for(let i=-2;i<=2;i++){
 const a=PI+i*.501,w=sin(a),c=cos(a)
 spike([79*w,567,90*c],[134*w,550,158*c],[191*w,519+10*sin(i*3.7),231*c-8],39,35)
}
for(let i=-3;i<=3;i++){
 const a=PI+.214+i*.421,w=sin(a),c=cos(a)
 spike([48*w,582,55*c],[113*w,586,129*c],[194*w,603+12*sin(i*4.7),233*c-8],42,37)
}
for(let i=-2;i<=2;i++){
 const a=PI-.074+i*.556,w=sin(a),c=cos(a)
 spike([22*w,590,56*c],[91*w,631,95*c],[133*w,680+11*sin(i*4.2),192*c-8],43)
}
for(let s of sides){
 const L=A=>lock(A.map(([x,...r])=>[s*x,...r]),1)
 L([[108,471,7,9],[124,449,6,17,19],[128,429,11,11,14],[130,402,21,4,3],[130,399,22,1]])
 spike([s*69,555,34],[s*116,570,61],[s*202,599+s*12,36],37,34)
 spike([s*44,574,3],[s*104,615,15],[s*164,678-s*5,27],44,41)
 spike([s*104,558,17],[s*144,556,-46],[s*156,528,-111],30,29)
 spike([s*78,581,-12],[s*128,595,-64],[s*155,606,-143],39,40)
 // Two temple blades: the lower one sweeps across the outer rivets.
 L([[88,558,31,14],[127,563,48,28,31],[156,549,41,27,29],[177,506,16,14,16],[180,487,-1,4],[180,484,-2,1]])
 L([[49,539,102,14],[85,559,126,26,24],[119,557,117,26,26],[135,528,98,24,30],[140,492,73,15,17],[142,469,59,6],[143,462,54,1.6]])
}
spike([2,570,-19],[4,635,-32],[21,733,-25],52)
spike([37,570,-9],[68,628,12],[104,708,15],43)
spike([-31,570,17],[-60,641,13],[-85,706,1],41)
spike([4,560,77],[-6,594,84],[-33,688,57],47,49)
spike([8,550,100],[25,593,119],[46,671,81],37,41)
spike([-5,553,59],[-50,609,104],[-113,711,102],50,43)
spike([-44,548,90],[-101,602,108],[-171,642,108],34,31)
spike([42,552,60],[102,589,91],[184,639,85],36,32)
spike([-10,527,112],[29,587,134],[77,679,129],42,33)
spike([-2,525,102],[-34,572,138],[-80,638,150],26,23)
for(const s of sides){
  // Shorter overlapping tufts at the cheek and earlobe.
  lock([[s*82,438,-25,9],[s*110,421,-57,22],[s*121,410,-75,15],[s*126,391,-97,2]])
  lock([[s*85,416,-57,13],[s*110,363,-54,25],[s*110,322,-48,16],[s*114,295,-36,2.2]])
}
part('Jacket')
const jet=mat(0x22242a,.77),rib=mat(0x17171c,.49),orange=mat(0xef7c22,.74),rust=mat(0xb94706,.72)
lathe('Neck',skin,[[198,81,78,0],[239,82,85,0],[278,85,87,-1],[330,98,94,-4],[365,95,96,0]])
lathe('Foot',jet,[[-.05,.1,.1],[0,72,61],[.7,75,63],[9,75,66],[9,.1,.1]],128,1)
const torso=[
 [0,73,62,0],[5,86,78,2],[42,131,165,8],[72,185,166,50],
 [108,231,157,66],[131,251,146,69],[149,202,142,60],[170,153,132,51],[190,99,104,37],[192,72,76,17]]
function shell(a,v,l=0){
  const [y,w,d,h]=spline(torso,v)
  const c=cos(a),b=max(0,-c),s=sin(a)
  const back=lerp(0,1,clamp((.57-v)/.32))*b*b
  const lift=46*back*pow(sin(min(1,v/.45)*PI/2),2)
  const frontInset=sin(PI*v)**2*pow(max(0,c),3)
  return [(w+l)*s,y+h*s*s+b*h*.46+lift+l*.47,(d+l)*c-3*frontInset]
}
grid('Shoulders',jet,160,52,(u,v)=>shell(tau*u,v),true)
function seam(a){return .39+.27*sin(a)**2+.083*(1-cos(a))}
for(let s of sides){
  const panel=(u,v,l)=>{
    const a=s*(.042+u*(PI-.042))
    return shell(a,lerp(seam(a),.948,v),l)
  }
  grid('Orange panel',orange,90,32,(u,v)=>panel(u,v,5))
  line('Welt',rust,samples(74,u=>panel(u,0,4.8)),4.5,12,2)
  line('Piping',orange,samples(74,u=>panel(u,0,7)),3.6,12,2)
  line('Placket',orange,samples(36,v=>panel(0,v,6)),3.45)
  grid('Tape',orange,15,20,(u,v)=>shell(s*(.046+u*.17),lerp(.252,.438,v),5))
  line('Seam',rust,samples(18,v=>shell(s*.22,lerp(.252,.438,v),3)),2)
  line('Seam',orange,samples(18,v=>shell(s*.05,lerp(.252,.438,v),5)),3)
}
const zip=mat(0xc7c8c6,.28,.64)
line('Zip track',rib,samples(42,t=>shell(0,lerp(.246,.801,t),3)),6.4)
for(let i=0;i<17;i++){
  const t=lerp(.25,.77,i/16),[x,y,z]=shell(0,t,8)
  const tooth=mesh('Zipper tooth',new T.BoxGeometry(8.5,5.2,4),zip)
  tooth.position.set((i%2?1:-1)*.75,y,z)
  tooth.rotation.x=zipAngle(t)
}
function zipAngle(t){
  const a=shell(0,t-.003),b=shell(0,t+.003)
  return Math.atan2(b[2]-a[2],b[1]-a[1])
}
const slider=shell(0,.65,11),incline=zipAngle(.65)
const pull=mesh('Pull tab',new T.BoxGeometry(14,28,5),steel)
pull.position.set(...slider)
pull.rotation.x=incline
const tab=mesh('Pull inset',new T.BoxGeometry(10,19,2),jet)
tab.position.copy(pull.position)
tab.rotation.x=incline
tab.translateZ(2.3)
const hook=mesh('Slider loop',new T.TorusGeometry(4.9,1.75,12,30),zip)
hook.position.copy(pull.position)
hook.rotation.x=incline
hook.translateY(15)
hook.translateZ(-1)
const roll=[[144,96,98,18],[171,113,117,29],[196,108,111,31],[237,99,106,23],[269,101,113,21],[274,98,111,22],[274,88,99,22],[270,80,90,20]]
const collar=(a,v,b=0)=>{
  const [y,w,d,h]=spline(roll,v)
  const r=b+2.35*cos(48*a)
  return [(w+r)*sin(a),y+h*(.5-.5*cos(a)+sin(a)**2)-v*33*max(0,cos(a))+v*35*max(0,-cos(a)), (d+r)*cos(a)-4]
}
grid('Rib knit',rib,364,36,(u,v)=>collar(tau*u,v),true)
for(let i=0;i<48;i++)line('Rib',jet,samples(14,v=>collar(i*tau/48,v,.2)),t=>1.53*sin(PI*t),7,2)
// Follow the intersection of the knit collar with the jacket panel.
function binding(a) {
  let lo=.52,hi=.958
  for(let i=0;i<14;i++){
    const [x,y,z]=shell(a,(lo+hi)/2,6)
    const radius=Math.hypot(x,z+4)
    const phi=Math.atan2(x,z+4)
    let p=.01,q=.54
    for(let j=0;j<11;j++){
      if(collar(phi,(p+q)/2)[1]<y)p=(p+q)/2
      else q=(p+q)/2
    }
    const [cx,,cz]=collar(phi,q,2-2.35*cos(48*phi))
    if(radius>Math.hypot(cx,cz+4))lo=(lo+hi)/2
    else hi=(lo+hi)/2
  }
  return shell(a,lo,6.2)
}
line('Collar binding',jet,samples(140,u=>binding(u*tau)),4.2,12,2)
function patch(a,b,l){
  return shell(.505+a/191,.361+(b-a*.26)/302,l)
}
for(const [r,m,l] of [[21,0x4f1015,4],[19,0xbd343e,6]]){
  grid('Emblem',m,52,10,(u,v)=>patch(r*v*cos(u*tau),r*v*sin(u*tau),l+1-v*v),true)
}
line('Spiral',0x631318,samples(48,t=>{
  const a=t*PI*3.3,r=2+17*t
  return patch(r*cos(a),r*sin(a),7)
}),1.9,9,2)


present('Naruto Uzumaki','01',-25,1.9)
