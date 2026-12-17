'use strict'
studio(true)
renderer.toneMappingExposure=.915
const chrome=mat(0xf4f3ee,.99,.096),steel=mat(0xc4c4c4,.94,.223),satin=mat(0x949591,.94,.35)
const brass=mat(0xf7c369,.95,.225),bronze=mat(0xbe7929,.962,.205),copper=mat(0xda7849,.938,.213)
const black=mat(0x191b1a,.55,.32),rubber=mat(0x11100f,.1,.47),green=mat(0x064a2b,.42,.197)
const enamel=new T.MeshPhysicalMaterial({color:0x084a27,roughness:.228,metalness:.38,clearcoat:.94,clearcoatRoughness:.145})
const porcelain=new T.MeshPhysicalMaterial({color:0xf4f4ef,roughness:.244,clearcoat:.5})
let seed=234
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const grain=paint(512,1024,(c,w,h)=>{
 c.fillStyle='#804327';c.fillRect(0,0,w,h)
 for(let i=0;i<6600;i++){
 let x=rand()*w,y=rand()*h,r=rand()**3,a=rand()*h*.46
 c.beginPath();c.lineWidth=rand()*3+.43;c.strokeStyle=rand()<.42?'rgba(250,172,112,'+r*.7+')':'rgba(29,11,3,'+r*.84+')'
 for(let j=0;j<24;j++){
 let t=y+j*a/24,d=5*sin(t*.017+x*.017)+1.5*sin(t*.034)+9*sin(t*.008+x*.03)
 c.lineTo(x+d,t)
 }c.stroke()
 }
})
const walnut=mat(0xfff2e7,.09,.32,{map:grain,bumpMap:grain,bumpScale:.004})
const chassis=part('Frame','Folded steel carries the green enamel shell and warming rack.',-1.82,.1,-.42)
const tray=part('Drip tray','Slots in the removable steel grid drain into the enamel catch basin.',.03,-.71,.82)
const boiler=part('Boiler','A brass cylinder holds the hot water supply. Steam leaves via the upper tapping.',1.04,.32,-1.62)
const pipes=part('Pipework','Water enters below. The lower outlet feeds the group, the upper one feeds the steam valve.',2.16,0,.22)
const panel=part('Side cover','The removable green panel encloses the boiler and copper lines.',3.25,.12,-1.01)
const groupHead=part('Group head','The group accepts the filter lugs. Twist the handle to seat the basket against the gasket.',-.41,.32,1.17)
const meter=part('Pressure gauge','The needle tracks group pressure through pre-infusion and extraction.',-.32,1.19,1.27)
const valves=part('Wands & valves','The insulated right-hand wand delivers steam. The curved outlet on the left dispenses water.',.37,.46,1.83)
const port=part('Portafilter','Unlock the bayonet before removing the double-spout basket.',-.38,-.12,2.15)
const cup=part('Porcelain cup','The cup holds 60 ml. Watch the surface rise as crema spreads across the shot.',.85,-.47,1.68)
for(let [p,x,y,z] of [[cup,0,-.83,2.11],[port,0,.315,2.18],[meter,0,1.61,2.09],[boiler,.55,.59,-1],[tray,0,-1.55,2.03],[groupHead,0,.95,1.92],[valves,0,.89,1.78],[pipes,1.57,-.3,-.75],[panel,1.86,.1,-.88]])p.userData.center=new V(x,y,z)
const upright=(p,...a)=>{let o=group(p,...a);o.rotation.x=-PI/2;return o}
const side=(p,...a)=>{let o=group(p,...a);o.rotation.y=PI/2;return o}
function rounded(p,m,x,y,z,w,h,d,b=.037,segments=5){
 // Offset a box along a smoothly varying edge normal.
 b=Math.min(b,w*.49,h*.49,d*.49)
 let n=2*segments+1,g=new T.BoxGeometry(w,h,d,n,n,n)
 let a=g.attributes.position,norm=g.attributes.normal
 let u=new V(),v=new V(),s=new V(w/2,h/2,d/2)
 for(let i=0;i<a.count;i++){
 u.fromBufferAttribute(a,i)
 for(let j of ['x','y','z']){
 let f=u[j]/s[j],t=Math.max(0,(Math.abs(f)*n-1)/(n-1))
 v[j]=Math.sign(f)*sin(t*PI/2);u[j]=Math.sign(f)*(s[j]-b)
 }
 v.normalize();u.addScaledVector(v,b)
 a.setXYZ(i,u.x,u.y,u.z);norm.setXYZ(i,v.x,v.y,v.z)
 }
 return mesh(p,g,m,x,y,z)
}
function rect(x,y,w,h,b,path=new T.Shape()){
 let l=x-w/2,r=x+w/2,t=y+h/2,d=y-h/2
 path.moveTo(l+b,d);path.lineTo(r-b,d);path.absarc(r-b,d+b,b,-PI/2,0)
 path.lineTo(r,t-b);path.absarc(r-b,t-b,b,0,PI/2);path.lineTo(l+b,t);path.absarc(l+b,t-b,b,PI/2,PI)
 path.lineTo(l,d+b);path.absarc(l+b,d+b,b,PI,PI*1.5);path.closePath()
 return path
}
function bolt(p,x,y,z,r=.07){
 disc(p,black,x,y,z,r,.036,.008,24);disc(p,chrome,x,y,z+.019,r*.92,.051,.009,32)
 disc(p,satin,x,y,z+.046,r*.55,.005,.001,6)
 disc(p,black,x,y,z+.049,r*.391,.004,.001,6)
}
function ferrule(p,z,r=.134,m=brass){
 disc(p,bronze,0,0,z,r*.88,.271,.022,36)
 for(let d of [-1,1])disc(p,m,0,0,z+d*.116,r,.036,.007,36)
 disc(p,m,0,0,z,r*1.09,.163,.014,6)
 ring(p,m,0,0,z+.147,r*.57,r*.72,.071,.012,48)
}
// Chassis, feet and removable grate
rounded(chassis,steel,0,-2.019,-.985,3.72,.105,4.007,.051)
rounded(chassis,black,0,-1.948,-.941,3.536,.05,3.8,.02)
for(let x of [-1.49,1.49])for(let z of [-2.55,2.435]){
 let foot=upright(chassis,x,-2.355,z)
 disc(foot,rubber,0,0,.05,.29,.094,.031)
 disc(foot,steel,0,0,.101,.277,.05,.018)
 disc(foot,chrome,0,0,.231,.102,.264,.016)
 disc(foot,chrome,0,0,.135,.147,.025,.011)
 shadow(scene,x,-2.346,z,.94,.88,.89).rotation.x=-PI/2
}
shadow(scene,0,-2.357,0,6.84,9.317,.92).rotation.x=-PI/2
shadow(scene,.29,-2.356,-.205,6.1,8,.91).rotation.x=-PI/2
const floor=mesh(scene,new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.065,transparent:true}),0,-2.358,0)
floor.rotation.x=-PI/2;floor.receiveShadow=true
const basin=upright(tray,0,-2.065,2.062)
extrude(basin,enamel,rect(0,0,3.675,2.314,.286),0,0,.358,.727,.042,12,4)
extrude(basin,chrome,rect(0,0,3.736,2.394,.312),0,0,.758,.122,.019,12)
extrude(basin,black,rect(0,0,3.575,2.273,.236),0,0,.817,.027,.008,9)
let grate=rect(0,0,3.524,2.208,.213)
for(let i=-9;i<=9;i++){
 for(let j=-2;j<=2;j++){
 let b=Math.abs(i)===9&&Math.abs(j)===2?.07:0
 grate.holes.push(rect(j*.671-Math.sign(j)*b,i*.109,.58-2*b,.044,.021,new T.Path()))
 }
}
extrude(basin,steel,grate,0,0,.849,.055,.006,4,1)
for(let x of [-1.805,1.805])rounded(tray,steel,x,-1.634,.969,.116,.91,.116,.029)
shadow(tray,0,-1.18,2.119,1.84,1.67,.81).rotation.x=-PI/2
// Rounded shell and mirror-finished bulkhead
let front=group(chassis,0,.332,.938)
extrude(front,mat(0xb9bcba,.99,.145),rect(0,0,3.611,3.347,.338),0,0,0,.17,.036,12,4)
let wall=group(chassis,0,-.878,.854)
rounded(wall,satin,0,0,0,3.636,2.223,.158,.06)
let lid=group(chassis,0,.613,-2.835)
extrude(lid,enamel,rect(0,0,3.693,2.86,.359),0,0,0,.25,.055,16,4)
extrude(lid,mat(0x57534e,.94,.27),rect(0,0,3.494,2.654,.276),0,0,.127,.066,.019,12)
rounded(chassis,black,0,-1.285,-2.73,3.635,1.441,.122,.055)
for(let a of [-1,1]){
 let s=side(a>0?panel:chassis,a*1.799,.611,-.928)
 extrude(s,enamel,rect(0,0,3.827,2.881,.332),0,0,0,.134,.043,14,4)
 if(a>0){
 for(let x of [-1.491,1.491])for(let y of [-1.042,1.042])bolt(s,x,y,.073)
 }else rounded(chassis,green,-1.79,-1.181,-.921,.138,1.65,3.73,.06)
}
rounded(chassis,enamel,0,1.95,-.972,3.539,.235,3.886,.112)
rounded(chassis,chrome,0,2.052,-.944,3.365,.067,3.622,.031)
rounded(chassis,steel,0,2.079,-.944,3.299,.054,3.569,.022)
for(let i=-11;i<=11;i++)rounded(chassis,chrome,i*.134,2.107,-.955,.048,.029,3.23,.013,2)
for(let side of [-1,1]){
 let x=side*1.644
 wire(chassis,chrome,[[x,2.084,.813],[x,2.362,.813],[x,2.457,.804],[x,2.516,.757],[x,2.531,.662],[x,2.531,-2.502],[x,2.524,-2.642],[x*.95,2.521,-2.722],[x*.864,2.521,-2.728],[0,2.521,-2.728]],72/2000,80)
 for(let z of [-2.548,.813]){
 let post=upright(chassis,x,2.071,z)
 disc(post,chrome,0,0,.054,.087,.07,.016,32)
 if(z<0)disc(post,chrome,0,0,.25,.036,.409,.008,24)
 }
}
// Brass boiler with spun caps, rolled seams and tie bands
const tank=group(boiler,.599,.661,-.979)
lathe(tank,brass,0,0,0,[[0,-1.72],[.509,-1.714],[.742,-1.697],[.848,-1.649],[.925,-1.55],[.966,-1.457],[.975,-1.314],[.975,1.377],[.957,1.489],[.897,1.568],[.717,1.627],[0,1.65]],128)
for(let end of [-1,1]){
 for(let z of [1.273,1.34]){
 ring(tank,bronze,0,0,end*z,.966,.991,.052,.012)
 ring(tank,brass,0,0,end*z,.986,1.004,.023,.007)
 }
 for(let x of [-.55,.55]){
 rounded(tank,bronze,x,-.891,end*1.177,.215,.457,.188,.022)
 rounded(tank,brass,x,-1.128,end*1.177,.362,.056,.328,.026)
 }
 rounded(tank,satin,0,-1.17,end*1.177,2.075,.091,.536,.039)
 let plug=side(tank,.998,0,end*1.309)
 ferrule(plug,.036,.121);disc(plug,brass,0,0,.174,.091,.106,.024)
}
for(let z of [-2.13,.265]){
 let q=upright(boiler,.624,-1.93,z)
 disc(q,satin,0,0,.725,.076,1.437,.008)
 disc(q,steel,0,0,.087,.139,.173,.015)
}
// Feed pump and pressure lines
let pump=group(pipes,1.178,-1.258,-.236)
disc(pump,copper,0,0,.071,.209,1.799,.035)
for(let z of [-.74,-.504,.651,.839]){
 ring(pump,black,0,0,z,.197,.226,.102,.017)
 disc(pump,brass,0,0,z+.021,.235,.078,.012,12)
}
ferrule(pump,-.928,.207)
let valve=upright(pipes,1.178,-1.866,-1.196)
disc(valve,brass,0,0,.32,.072,.632,.014)
ferrule(valve,.421,.125)
const paths=[
 [[1.166,-1.253,-1.11],[1.163,-1.253,-1.463],[1.285,-1.253,-1.707],[1.753,-1.253,-1.992],[1.814,-1.24,-2.194],[1.835,-1.032,-2.288],[1.835,.424,-2.288],[1.807,.60,-2.288],[1.69,.66,-2.288]],
 [[1.659,.66,.33],[1.806,.66,.33],[1.851,.639,.419],[1.849,.642,.759],[1.749,.642,.819],[.276,.697,.817],[.034,.796,.965],[0,.795,1.654]],
 [[1.139,1.378,-2.111],[1.254,1.743,-2.111],[1.416,1.822,-2.111],[1.723,1.818,-2.113],[1.803,1.78,-1.906],[1.791,1.755,.16],[1.725,1.732,.599],[1.384,1.471,.766],[1.355,1.381,1.566]],
 [[.621,-.121,-2.13],[.621,-.658,-2.13],[.827,-.773,-2.13],[1.277,-.773,-2.13],[1.458,-.773,-2.28],[1.46,-.772,-2.664]],
 [[1.176,-1.258,.654],[1.162,-1.334,.735],[.761,-1.438,.735],[.736,-1.438,.385],[.736,-1.438,-.612],[.736,-1.832,-.813]]
]
for(let [i,points] of paths.entries())wire(pipes,i===2?bronze:copper,points,i===2?.051:.061,80,16)
ferrule(upright(pipes,.621,-.387,-2.13),0,.116)
ferrule(upright(pipes,1.139,1.464,-2.11),.067,.111)
ferrule(group(pipes,1.46,-.772,-2.554),0,.106)
let connections=[]
function route(p,points,r=.063){
 let f=moving(p)
 let m=new T.MeshBasicMaterial({color:0xffa34b,transparent:true,opacity:.42,depthWrite:false})
 let tube=wire(f,m,points,r+.005,80)
 tube.userData.effect=true
 let dots=[]
 for(let j=0;j<11;j++){
 let b=bead(f,new T.MeshBasicMaterial({color:0xffda87}),0,0,0,r*1.21,r*1.21,r*1.21,12)
 b.userData.effect=true;dots.push(b)
 }
 connections.push({f,dots,m,curve:tube.geometry.parameters.path})
}
ferrule(upright(pipes,.736,-1.848,-.813),0,.109)
ferrule(upright(pipes,.621,-.582,-2.13),0,.108)
for(let i=0;i<3;i++)route(pipes,paths[i],i===2?.052:.063)
// Group casting and brew valve
for(let x of [-.518,.518])for(let y of [.043,-.745])bolt(chassis,x,y,1.033,.064)
rounded(groupHead,chrome,0,1.194,1.262,.893,1.29,.535,.112)
rounded(groupHead,steel,0,.973,1.59,.879,.555,1.032,.148)
rounded(groupHead,chrome,0,1.578,1.492,.702,.536,.749,.11)
let collar=upright(groupHead,0,.831,2.09)
lathe(collar,chrome,0,0,0,[[0,-.216],[.511,-.216],[.549,-.185],[.558,-.154],[.558,.096],[.553,.119],[.526,.132],[.476,.137],[.43,.146],[.361,.193],[.246,.282],[.215,.325],[.215,.498],[0,.498]])
disc(collar,black,0,0,-.211,.473,.024,.008)
ring(collar,steel,0,0,.12,.486,.557,.033,.008)
disc(collar,chrome,0,0,.486,.251,.161,.035)
for(let z of [.456,.532])ring(collar,black,0,0,z,.218,.258,.013,.003)
disc(collar,chrome,0,0,.602,.086,.219,.017)
let shaft=upright(groupHead,0,1.777,1.406)
disc(shaft,chrome,0,0,.168,.067,.333,.017)
ferrule(shaft,.187,.093,chrome)
disc(shaft,steel,0,0,.371,.106,.061,.016)
const g=group(meter,0,1.758,2.086)
g.rotation.y=.22;g.scale.setScalar(1.095)
disc(g,chrome,0,0,-.174,.17,.495,.016)
disc(g,steel,0,0,-.038,.364,.234,.037)
ring(g,chrome,0,0,.081,.309,.374,.085,.019)
ring(g,black,0,0,.102,.302,.317,.021,.004)
const gaugeFace=paint(1024,1024,c=>{
 c.fillStyle='#f4eacd';c.fillRect(0,0,1024,1024)
 c.translate(512,512);c.strokeStyle=c.fillStyle='#29251e';c.lineWidth=3
 c.textAlign='center';c.textBaseline='middle'
 for(let i=0;i<=60;i++){
 let a=(i/60-.5)*PI*1.5
 c.save();c.rotate(a);c.fillStyle=i>50?'#b43621':'#29251e'
 c.fillRect(-3,-465,i%5?5:9,i%5?30:61);c.restore()
 if(i%10===0){c.font='bold 90px Arial';c.fillText(i/5,sin(a)*338,-cos(a)*338)}
 }
 c.font='bold 74px Georgia';c.fillStyle='#1c1c1c';c.fillText('bar',0,225)
 c.beginPath();c.lineWidth=14;c.strokeStyle='#8c2914';c.arc(0,0,483,0,PI/2.7);c.stroke()
})
circle(g,mat(0xffffff,0,.54,{map:gaugeFace}),0,0,.103,.307)
let needle=moving(g,0,0,.125)
extrude(needle,black,polygon([[0,.273],[-.018,.05],[-.016,-.09],[.016,-.09],[.018,.05]]),0,0,0,.009,.002)
box(needle,mat(0xb41c0e,.15,.2),0,.196,.007,.012,.103,.005)
disc(g,chrome,0,0,.138,.062,.046,.009)
disc(g,black,0,0,.167,.037,.023,.006)
circle(g,mat(0xffffff,.71,.09,{transparent:true,opacity:.052}),0,0,.174,.309)
const lever=moving(port,0,.61,2.09)
let basket=upright(lever,0,0,0)
disc(basket,black,0,0,-.015,.433,.045,.009)
lathe(basket,chrome,0,0,0,[[0,-.284],[.261,-.284],[.309,-.249],[.315,-.157],[.374,-.142],[.392,-.112],[.392,-.059],[.417,-.049],[.421,-.006],[.364,.004],[.329,-.001],[.307,-.182],[0,-.182]])
const puck=paint(256,256,c=>{
 c.fillStyle='#342015';c.fillRect(0,0,256,256)
 for(let i=0;i<20000;i++){c.fillStyle=rand()>.52?'#b5602344':'#11060388';c.fillRect(rand()*256,rand()*256,1.9,1.9)}
})
circle(basket,mat(0xffffff,0,.88,{map:puck}),0,0,.006,.322)
for(let x of [-.421,.421])rounded(lever,steel,x,0,0,.152,.065,.144,.019,3)
disc(basket,steel,0,0,-.311,.105,.145,.011)
disc(basket,chrome,0,0,-.385,.081,.121,.009)
for(let sign of [-1,1]){
 wire(lever,chrome,[[0,-.413,0],[sign*.075,-.436,0],[sign*.175,-.497,0],[sign*.209,-.561,0],[sign*.209,-.615,0]],.061,24)
 ring(basket,chrome,sign*.209,0,-.607,.041,.068,.064,.009,36)
 disc(basket,black,sign*.209,0,-.631,.044,.009,.002,24)
}
let handle=group(lever,0,-.111,.312)
handle.rotation.x=.133;handle.rotation.y=-.137
lathe(handle,chrome,0,0,0,[[0,0],[.144,0],[.143,.11],[.101,.168],[.102,.235],[.141,.291],[.154,.312],[.156,.394],[0,.394]],56)
for(let z of [.181,.295,.382])disc(handle,steel,0,0,z,z<.2?.115:.171,.031,.011,48)
lathe(handle,walnut,0,0,0,[[0,.369],[.147,.37],[.154,.397],[.138,.494],[.134,.624],[.149,.824],[.185,1.16],[.218,1.421],[.237,1.64],[.235,1.731],[.218,1.807],[.166,1.875],[.083,1.918],[0,1.918]],64)
disc(handle,chrome,0,0,1.912,.103,.051,.024)
bolt(handle,0,0,1.942,.069)
batch(lever)
const knobs=[]
for(let sign of [-1,1]){
 let control=group(valves,1.402*sign,1.387,1.043)
 let tap=moving(control,0,0,.84);tap.name=sign>0?'steam':'water';knobs.push(tap)
 disc(control,steel,0,0,.048,.183,.107,.022)
 disc(control,chrome,0,0,.411,.115,.784,.018)
 for(let z of [.158,.45,.75,.806])disc(control,steel,0,0,z,.138,.054,.013)
 disc(tap,chrome,0,0,0,.135,.157,.014)
 for(let z of [.047,.091])disc(tap,black,0,0,z,.126,.022,.007)
 lathe(tap,walnut,0,0,0,[[0,.066],[.148,.066],[.166,.073],[.19,.105],[.196,.397],[.186,.478],[.16,.5],[0,.5]],56)
 disc(tap,steel,0,0,.485,.124,.046,.01)
 bolt(tap,0,0,.506,.099)
 batch(tap)
}
let steamPath=[[1.402,1.316,1.753],[1.402,1.035,1.753],[1.409,.875,1.791],[1.422,.79,1.913],[1.424,.773,2.294],[1.435,.706,2.427],[1.446,.594,2.482],[1.494,.186,2.502],[1.573,-.81,2.502]]
wire(valves,chrome,steamPath,.048,90,16)
wire(valves,rubber,steamPath.slice(5,8),.072,24,16)
let steamTip=upright(valves,1.57,-.884,2.502)
lathe(steamTip,steel,0,0,0,[[0,0],[.085,0],[.093,.031],[.093,.077],[.06,.173],[.049,.248],[0,.248]],36)
wire(valves,chrome,[[-1.402,1.316,1.753],[-1.402,.951,1.753],[-1.407,.809,1.908],[-1.481,.823,2.198],[-1.665,.974,2.505],[-1.688,.997,2.784],[-1.7,.919,2.959],[-1.7,.805,3.023],[-1.803,-.361,3.09]],.047,78,16)
bead(valves,steel,-1.806,-.373,3.09,.092,.119,.092)
route(valves,steamPath,.05)
// Porcelain with a rolled lip and a hollow foot
let mug=upright(cup,0,-1.186,2.09)
lathe(mug,porcelain,0,0,0,[[0,.053],[.271,.053],[.286,.016],[.3,.006],[.355,.006],[.369,.017],[.387,.044],[.414,.103],[.437,.227],[.49,.71],[.5,.785],[.495,.801],[.48,.806],[.463,.796],[.456,.772],[.401,.248],[.369,.153],[.332,.125],[.253,.112],[0,.112]],112)
wire(cup,porcelain,[[.438,-.575,2.072],[.643,-.549,2.072],[.769,-.606,2.072],[.802,-.737,2.072],[.756,-.918,2.072],[.598,-1.011,2.072],[.391,-.976,2.072]],.062,44,16)
const crema=paint(512,512,c=>{
 let g=c.createRadialGradient(253,253,20,253,253,257)
 for(let [t,v] of [[0,'#8e3e11'],[.67,'#b05718'],[.86,'#dd893d'],[.96,'#efb360'],[1,'#54200e']])g.addColorStop(t,v)
 c.fillStyle=g;c.fillRect(0,0,512,512)
 for(let i=0;i<4000;i++){
 let t=TAU*rand(),r=240*rand()**.3;c.fillStyle=rand()<.45?'#5e2b1655':'#ffd79066';c.beginPath()
 c.arc(256+r*sin(t),256+r*cos(t),rand()*2.31,0,TAU);c.fill()
 }
})
const liquid=moving(mug)
disc(liquid,mat(0x391701,0,.369),0,0,-.033,1,.06,.021)
circle(liquid,mat(0xfff7e9,.03,.333,{map:crema}),0,0,.001,1)
const streams=[]
for(let sign of [-1,1]){
 let a=moving(port,sign*.209,-.014,2.09)
 let stream=mesh(a,new T.CylinderGeometry(.022,.013,1,12),mat(0x77310b,.13,.256,{emissive:0x321305}),0,-.5,0)
 stream.userData.effect=true;streams.push(a)
}
const vapor=paint(96,96,c=>{
 let g=c.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'#fff');g.addColorStop(.5,'#ffffff88');g.addColorStop(1,'#fff0')
 c.fillStyle=g;c.fillRect(0,0,96,96)
})
let motes=[]
for(let i=0;i<40;i++){
 let o=add(valves,new T.Sprite(new T.SpriteMaterial({map:vapor,transparent:true,depthWrite:false})))
 motes.push(o)
}
let filter,mode,cutaway,pressure,fill,time,brewed,twist,drop,info,motion,steamTime
function reset(){
 filter='locked';mode='idle';cutaway=true;pressure=fill=time=brewed=twist=drop=motion=steamTime=0;info='Locked · Ready to brew'
}
function changeFilter(removing){
 if(mode!=='idle'){info='Stop the flow before handling the filter.';return}
 if(removing){
 if(filter==='locked'){info='Unlock the portafilter first.';return}
 filter=filter==='removed'?'inserted':'removed'
 }else{
 if(filter==='removed'){info='Insert the portafilter before locking.';return}
 filter=filter==='locked'?'inserted':'locked'
 }
 motion=.58
 info={locked:'Locked · Ready to brew',inserted:'Inserted · Twist to lock or remove',removed:'Removed · Insert to continue'}[filter]
}
function brew(){
 if(mode==='brew'){mode='idle';info='Extraction stopped';return}
 if(filter!=='locked'){info='Insert and lock the portafilter to brew.';return}
 if(motion>.01){info='Wait for the portafilter to seat.';return}
 if(fill>=60){info='Cup full · Empty the cup to brew.';return}
 mode='brew';brewed=0;pressure=0;info='Pre-infusion'
}
function steam(){
 mode=mode==='steam'?'idle':'steam';info=mode==='steam'?'Steam valve open':'Steam valve closed'
}
function empty(){
 if(mode==='brew'){info='Stop extraction to empty the cup.';return}
 fill=0;info='Cup emptied'
}
function cut(){cutaway=!cutaway}
$('#brew').onclick=brew;$('#steam').onclick=steam;$('#lock').onclick=()=>changeFilter(false)
$('#remove').onclick=()=>changeFilter(true);$('#cut').onclick=cut;$('#empty').onclick=empty
function tick(dt,spread,isolated){
 time+=dt;motion=Math.max(0,motion-dt)
 const follow=(v,w,s=8)=>v+(w-v)*(1-Math.exp(-dt*s))
 if(mode==='brew'){
 let prev=brewed;brewed+=dt
 fill=Math.min(60,fill+5.45*Math.max(0,brewed-Math.max(1.23,prev)))
 if(fill>=60){mode='idle';info='Cup full · Extraction complete'}
 else info=(brewed<1.23?'Pre-infusion':'Extracting')+' · '+Math.floor(fill)+' ml'
 }
 const extracting=mode==='brew',steaming=mode==='steam'
 let target=extracting?Math.min(9,brewed*5.61)+.085*sin(time*11):steaming?1.36+.043*sin(9*time):0
 pressure=follow(pressure,target,5.3)
 needle.rotation.z=(.5-pressure/12)*PI*1.5
 twist=follow(twist,filter==='locked'?0:-.832,10)
 drop=follow(drop,filter==='removed'?1:0)
 lever.rotation.y=twist;lever.position.set(-1.319*drop,.61-.543*drop,2.09+.372*drop)
 let height=.113+.623*fill/60
 liquid.visible=fill>.001;liquid.position.z=height;liquid.scale.set(.379+height*.111,.379+height*.111,1)
 liquid.rotation.z+=dt*(extracting?.54:.022)
 streams.forEach((o,i)=>{
 o.visible=extracting&&brewed>1.08
 o.scale.y=(1.178-height)*Math.min(1,Math.max(0,(brewed-1.08)*7))
 o.scale.x=o.scale.z=.972+.085*sin(i*3+time*20)
 })
 knobs[1].rotation.z=follow(knobs[1].rotation.z,steaming?2.46:0)
 steamTime=follow(steamTime,steaming?1:0)
 motes.forEach((o,i)=>{
 let t=(time*.721+i/40)%1,s=.069+t*.45
 o.visible=steamTime>.01
 o.material.opacity=.32*steamTime*sin(t*PI)**.63
 o.scale.set(s,s*1.15,s)
 o.position.set(1.57+.174*sin(17*i+t*6)*t+.169*t,-.857-.237*sin(t*PI)+t*t*.922,2.5+t*.42+t*.164*cos(i*7+t*4))
 })
 if(!isolated)panel.visible=!cutaway||spread>.025
 connections.forEach(({f,dots,m,curve},i)=>{
 f.visible=i===0?(extracting||steaming):i===1?extracting:steaming
 m.color.set(steaming?0x63c5ff:0xff8d23)
 dots.forEach((o,j)=>{curve.getPointAt((time*.438+j/dots.length)%1,o.position);o.material.color.set(steaming?0xb3f7ff:0xffdb7d)})
 })
 $('#readout').textContent=pressure.toFixed(1)+' bar'
 $('#brew').textContent=extracting?'Stop':'Brew'
 $('#steam').textContent=steaming?'Stop steam':'Steam'
 $('#lock').textContent=filter==='locked'?'Unlock':'Twist lock'
 $('#remove').textContent=filter==='removed'?'Insert':'Remove'
 $('#cut').setAttribute('aria-pressed',cutaway)
 $('#steam').setAttribute('aria-pressed',steaming)
 $('#status').textContent=info
}
run({yaw:.87,pitch:.255,distance:23.25,width:1.27,extension:.509,
 tip:'Drag to orbit. Pinch or scroll to zoom. Select a part to explore the mechanism.',
 inspect:()=>({filter,locked:filter==='locked',mode,pressure,fill,cutaway,steam:mode==='steam',brewing:mode==='brew',streams:streams[0].visible,feedback:info,route:connections.map(c=>c.f.visible)}),
 click(o,q){
 if(q===valves){while(o!==q){if(o.name==='steam'){steam();return true}o=o.parent}}
 return false
 },
 reset,tick,api:{brew,steam,empty,cut,lock:()=>changeFilter(false),remove:()=>changeFilter(true)}
})
