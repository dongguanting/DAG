'use strict'
const skin=mat(0xffc49d,.66),black=0x181017,gold=mat(0xffbe1b,.51),sun=mat(0xffc82a,.48)
const sides=[-1,1]
part('Face')
const skull=[
[251,.2,.2,101],[253,19,24,98],[261,37,40,90],[277,59,62,73],
[301,83,85,52],[326,102,106,32],[354,117,123,20],[380,126,135,10],
[408,131,142,6],[440,135,146,3],[480,136,146,0],[529,130,137,-5],[577,109,110,-9],[611,75,80,-11],[628,.1,.1,-10]]
function carve(x,y){
  const a=abs(x),g=(cx,cy,rx,ry)=>gauss((a-cx)/rx)*gauss((y-cy)/ry)
  return -9*g(56,411,35,21)-3*g(23,407,9,14)+5*g(41,433,25,10)
    +5*g(79,373,40,24)+8*g(0,308,46,18)+3.1*g(0,300,28,5)
    -2.4*g(0,291,24,6)+6*g(0,273,31,14)
    +18*g(0,371,13,38)+19*g(0,345,14,9)+7*g(15,343,8,5)
    -4*g(10,338,5,2.9)-2*g(0,334,15,3.5)-1.6*g(0,320,6,9)
}
function front(x,y){
  const [,r,d,c]=section(skull,y),f=sqrt(max(0,1-(x/r)**2))
  return c+d*pow(f,.79)+carve(x,y)*min(1,2*f)
}
const complexion=mat(0xffffff,.66,0,{vertexColors:true})
grid('Head',complexion,240,186,(u,v)=>{
  const y=lerp(251,628,v),[,r,d,c]=section(skull,y),a=u*tau,x=r*sin(a)
  return [x,y,cos(a)>0?front(x,y):c+d*cos(a)]
},true,(u,v,x,y,z)=>{
  const a=abs(x),g=(cx,cy,w,h)=>gauss((a-cx)/w)*gauss((y-cy)/h)
  return tone(0xffcfaa,0xab583e,(.49*g(45,421,45,24)+.21*g(90,373,33,16)+.4*g(0,310,35,7)+.55*g(0,337,20,7)+.3*g(0,292,27,7)+.38*g(0,448,160,13))*clamp(z/75))
})
const trace=(name,paint,X,r,z=1.6)=>line(name,paint,samples(42,t=>{const [x,y]=spline(X,t);return [x,y,front(x,y)+z]}),r,12,2)
const hairline=t=>.16+.74*pow(sin(PI*t),.44)
for(let s of sides){
  egg('Auricle',skin,126*s,390,-2,25,47,21,-s*.25)
  egg('Concha',0xc58465,136*s,394,10,15,29,9,-s*.25)
  line('Helix',skin,[[123,411,13],[140,431,8],[153,419,1],[151,391,6],[139,365,12],[126,354,7],[113,362,3]].map(([x,y,z])=>[x*s,y,z]),t=>6+2*sin(t*PI))
  line('Antihelix',skin,[[144,408,13],[135,410,18],[129,400,17],[135,391,19],[138,378,17]].map(([x,y,z])=>[s*x,y,z]),t=>1+3.5*sin(PI*t))
  egg('Tragus',skin,s*124,383,17,8,11,6)
  // Hand-drawn eye contours mapped onto the cheek and orbital surfaces.
  const upper=[[29,397],[38,413],[51,424],[67,428],[82,427],[94,420]]
  const lower=[[29,397],[38,395],[51,393],[67,392],[82,397],[94,420]]
  const lid=(t,q)=>lerp(spline(lower,t)[1],spline(upper,t)[1],q)
  const eyeZ=(a,y)=>front(a,y)+1.35+7.2*gauss((a-61)/28)*gauss((y-411)/23)
  grid('Sclera',0xfffafa,48,20,(u,v)=>{
    const a=spline(lower,u)[0],y=lid(u,v)
    return [s*a,y,eyeZ(a,y)]
  })
  const iris=mat(0xffffff,.31,0,{vertexColors:true})
  grid('Iris',iris,76,42,(u,v)=>{
    const r=16.4*v,a=60+r*cos(tau*u),y=411+r*sin(tau*u)
    return [a*s,y,eyeZ(a,y)+.65+1.15*(1-v*v)]
  },true,(u,v,x,y)=>tone(0x03498f,0x20cbff,(426-y)/30+.05*sin(u*tau*41)).lerp(new T.Color(0x09152e),clamp((v-.78)*8)))
  egg('Pupil',0x070b14,s*60,411,eyeZ(60,411)+2.5,5.1,5.3,1.7)
  egg('Glimmer',0xffffff,s*60-6,418,eyeZ(abs(s*60-6),418)+2.9,1.75,1.86,.9)
  for(let q of [0,1]){
    line('Lid',black,samples(26,t=>{
      const a=spline(lower,t)[0],y=lid(t,q)
      return [a*s,y,eyeZ(a,y)+.4]
    }),t=>q?(.32+1.75*pow(t,.58)):.2+.87*t,10,2)
  }
  trace('Lid crease',0xa55739,[[35,416],[51,430],[67,434],[81,433]].map(([x,y])=>[s*x,y]),hairline)
  for(const border of [true,false]){
    grid('Brow',border?0x703611:0xffb313,52,5,(u,v)=>{
      const [x,y]=spline([[15,415],[19,414],[41,426],[69,442],[93,451]],u)
      const h=.24+2.46*pow(sin(u*PI),.42)+(border?.77:0)
      const Y=y+(v*2-1)*h-(border?.5:0)
      return [s*x,Y,front(x,Y)+(border?1.7:2.5)+.48*sin(v*PI)]
    })
  }
  for(const pts of [
    [[68,367],[84,365],[103,362],[117,359]],
    [[65,347],[80,342],[96,336],[106,330]],
    [[62,326],[74,319],[85,312],[91,306]]]){
    trace('Cheek ink',black,pts.map(([x,y])=>[x*s,y]),t=>.21+.86*pow(sin(t*PI),.42),1.15)
  }
  trace('Nostril',0x86492e,[[6,338],[11,339],[15,338.5]].map(([x,y])=>[x*s,y]),t=>.48*sin(PI*t),.8)
}
trace('Smile',0x5e2a1b,[[-43,314],[-33,311],[-15,308],[6,307],[26,309],[42,316]],t=>.33+.79*pow(sin(t*PI),.37),1.18)
trace('Lip',0xffd7b6,[[-21,302],[0,300],[21,302]],t=>sin(t*PI)*.65,1.4)
part('Headband')
const cloth=mat(0x1a3053,.86),steel=mat(0xd8dfe6,.38,.34),bolt=mat(0xe5e5df,.28,.58),groove=0x1a1d26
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
  let x=s*(93-2*abs(i)),y=491+24*i
  for(const k of [0,1]){
    const m=egg('Rivet',k?bolt:groove,...band(x,y,k?6:5),k?4.9:6,k?4.9:6,k?3.6:2)
    m.rotation.y=x/156
  }
}
// The village crest winds out into a triangular leaf and a short stem.
const crest=[[4,490],[7,493],[4,497],[-2,496],[-5,490],[-2,484],[6,482],[13,487],[14,496],[8,504],[-3,506],[-13,500],[-17,490],[-14,480],[-5,472],[7,470],[18,474],[24,483],[25,495],[20,506],[10,513],[-4,514],[-19,508],[-26,496],[-38,470],[6,470]]
for(const points of [crest,[[18,507],[26,513],[32,521]]]){
  line('Engraving',bolt,points.map(([x,y])=>band(x+3,y-1,6)),3.05)
  line('Leaf',0x10151b,points.map(([x,y])=>band(x+3,y,7)),2.63)
}
egg('Knot',cloth,0,476,-162,35,37,21)
for(let s of sides)loft('Ties',cloth,[[0,480,-161,18,8],[s*29,436,-176,21,8],[s*39,385,-164,19,7],[s*50,323,-149,14,5],[s*46,296,-141,1,1]])
part('Golden locks')
egg('Crown',0xe99b16,0,531,-10,139,119,136)
egg('Nape',0xd78e13,0,394,-69,116,93,78)
function lock(A,side=[1,0,0],bright=0){
  const paint=mat(0xffffff,.53,0,{vertexColors:true})
  loft('Lock',paint,A,side,46,7,(a,t)=>{
    const phi=7*a+.46*sin(t*PI)
    return 1+sin(PI*t)*(.043*sin(phi)+.019*cos(2*phi))
  },(u,t)=>tone(bright?0xca7310:0xbc6810,bright?0xffdd39:0xffc225,.19+1.05*pow(t,.58)+.082*sin(u*tau*7+.46*sin(t*PI))))
}
// Longitudinal spines turn outward in irregular tiers.
for(let i=0;i<12;i++){
  const a=i*tau/12+.04,w=sin(a),b=cos(a)
  if(b>-.12)continue
  const q=(r,y,h,d)=>[r*w,y,r*b-14,h,d]
  lock([q(61,462,28,34),q(114,413,42,29),q(132,355,29,24),q(156,324+26*cos(3*a),1,1)].map(p=>{p[1]+=b*24;return p}),[b,0,-w])
}
for(let i=0;i<13;i++){
  const a=i*tau/13,w=sin(a),b=cos(a)
  if(b>.33)continue
  const q=(r,y,h,d)=>[r*w,y,r*b-18,h,d]
  lock([q(50,528,25,30),q(110,529,43,46),q(157,532,33,34),q(205+14*sin(3*a),497+31*cos(5*a),1,1)],[b,0,-w])
}
for(let i=0;i<11;i++){
  const a=i*tau/11+.21,w=sin(a),b=cos(a)
  if(b>.8)continue
  const q=(r,y,h,d)=>[r*w,y,r*b-12,h,d]
  lock([q(52,534,21,34),q(99,559,53,52),q(148,588,37,39),q(199+13*cos(3*a),604+28*sin(3*a),1,1)],[b,0,-w],1)
}
for(let i=0;i<8;i++){
  const a=i*tau/8-.1,w=sin(a),b=cos(a)
  const q=(r,y,h,d)=>[r*w,y,r*b-22,h,d]
  lock([q(27,551,31,24),q(59,594,53,54),q(94,638,40,39),q(154+20*sin(a*3),679+19*sin(5*a),1,1)],[b,0,-w],1)
}
lock([[0,552,-8,39,41],[5,615,-10,55,55],[-4,683,-23,26,30],[-23,728,-31,1,1]],[1,0,0],1)
for(let s of sides){
  lock([[s*105,489,41,20,18],[s*119,445,48,17,13],[s*120,391,59,1,.7]],[s*.46,0,-.9])
  lock([[s*86,531,71,21,19],[s*124,546,89,33,29],[s*155,508,77,20,21],[s*190,476,60,1,.8]],[.55*s,0,-.85],1)
  lock([[s*59,529,95,18,21],[s*91,552,128,29,21],[s*121,525,123,23,21],[s*147,458+6*s,116,1,.7]],[.81*s,0,-.56],1)
  lock([[s*54,523,81,23,35],[s*83,555,108,41,39],[s*134,568+12*s,99,25,24],[s*187,586+17*s,64,1,1]],[0,1,0],1)
}
lock([[-13,536,98,39,37],[-39,563,126,35,29],[-74,590,120,28,24],[-128,621,96,1,1]],[.3,.6,.5],1)
lock([[31,523,103,21,23],[40,568,119,38,36],[56,612,109,25,24],[88,662,92,1,1]],[1,0,0],1)
lock([[12,526,135,19,15],[6,554,144,21,17],[-15,587,151,12,10],[-39,613,149,1,1]],[1,0,0],1)
lock([[-31,536,65,34,32],[-45,585,94,47,38],[-72,628,89,33,29],[-109,699,52,.4,.4]],[.85,0,.52],1)
lock([[33,531,68,34,31],[30,589,89,46,38],[-2,635,91,36,29],[-55,705,58,.4,.4]],[1,0,.05],1)
part('Jacket')
const jet=mat(0x17191e,.68),rib=mat(0x121318,.74),orange=mat(0xff7816,.61),rust=mat(0xb94706,.72)
lathe('Neck',skin,[[198,81,78,0],[239,82,85,0],[278,85,87,-1],[330,98,94,-4],[365,95,96,0]])
lathe('Plinth',jet,[[0,.1,.1],[.1,73,67],[1,104,91],[5,113,95],[11,121,99],[53,143,108],[93,154,116],[104,153,115],[106,.1,.1]],128,1)
const torso=[
 [43,135,104,2],[56,160,138,33],[73,209,156,65],[91,239,161,75],
 [104,245,160,74],[132,226,151,63],[162,187,139,48],[183,148,124,39],[201,102,103,27],[204,74,78,9]]
function shell(a,v,l=0){
  const [y,w,d,h]=spline(torso,v)
  return [(w+l)*sin(a),y+h*sin(a)**2+max(0,-cos(a))*h*.34+l*.47,(d+l)*cos(a)]
}
grid('Shoulders',jet,160,52,(u,v)=>shell(tau*u,v),true)
function seam(a){return .328+.335*sin(a)**2+.055*(1-cos(a))}
for(let s of sides){
  const panel=(u,v,l)=>{
    const a=s*(.042+u*(PI-.042))
    return shell(a,lerp(seam(a),.953,v),l)
  }
  grid('Orange panel',orange,90,32,(u,v)=>panel(u,v,5))
  line('Welt',rust,samples(74,u=>panel(u,0,4.8)),4.5,12,2)
  line('Piping',orange,samples(74,u=>panel(u,0,7)),3.6,12,2)
  line('Placket',orange,samples(36,v=>panel(0,v,6)),3.45)
  grid('Tape',orange,15,20,(u,v)=>shell(s*(.046+u*.17),lerp(.172,.34,v),5))
  line('Seam',rust,samples(18,v=>shell(s*.22,lerp(.172,.33,v),3)),2)
  line('Seam',orange,samples(18,v=>shell(s*.05,lerp(.172,.33,v),5)),3)
}
const zip=mat(0xc7c8c6,.28,.64)
line('Zip track',rib,samples(42,t=>shell(0,lerp(.17,.84,t),3)),6.4)
for(let i=0;i<22;i++){
  const t=lerp(.173,.79,i/21),[x,y,z]=shell(0,t,9)
  egg('Teeth',zip,(i%2?1:-1)*1.6,y,z,4.7,3.3,3.3,0,16)
}
loft('Slider',steel,[[0,198,121,7,6],[0,188,136,8,6],[0,172,148,7,4],[0,171,148,1,1]])
const roll=[[178,90,94,22],[190,106,111,23],[211,105,108,26],[242,99,99,17],[283,101,100,2],[291,98,99,1],[291,88,89,1],[284,80,82,1]]
const collar=(a,v,b=0)=>{
  const [y,w,d,h]=spline(roll,v)
  const r=b+1.3*cos(52*a)
  return [(w+r)*sin(a),y+h*(.5-.5*cos(a)+sin(a)**2), (d+r)*cos(a)-4]
}
grid('Rib knit',rib,364,36,(u,v)=>collar(tau*u,v),true)
for(let i=0;i<52;i++)line('Rib',jet,samples(14,v=>collar(i*tau/52,v,.2)),t=>1.3*sin(PI*t),7,2)
function patch(a,b,l){
  return shell(.435+a/208,.244+b/174,l)
}
for(const [r,m,l] of [[24,0x4f1015,4],[21,0xc9252c,6]]){
  grid('Emblem',m,52,10,(u,v)=>patch(r*v*cos(u*tau),r*v*sin(u*tau),l+1-v*v),true)
}
line('Spiral',0x631318,samples(48,t=>{
  const a=t*PI*3.3,r=2+17*t
  return patch(r*cos(a),r*sin(a),7)
}),1.9,9,2)
present('Naruto Uzumaki','01',-26,4.2)
