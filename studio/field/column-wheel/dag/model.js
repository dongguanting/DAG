'use strict'
studio()
const chrome=mat(0xe3e9f4,1,.095),steel=mat(0xbbc5d5,.93,.29),slate=mat(0x515965,.89,.275),night=mat(0x1c202b,.84,.3)
const gold=mat(0xffcd76,.9,.24),honey=mat(0xc18a44,.92,.25),ruby=mat(0xdc0034,.6,.16,{emissive:0x350314}),garnet=mat(0x680d29,.74,.28)
const blue=mat(0x144686,.76,.2),navy=mat(0x062148,.85,.19),azure=mat(0x548dde,.84,.18),red=mat(0xd30d24,.56,.2,{emissive:0x5c0000})
const parchment=mat(0xe3cfab,.34,.48),ink=mat(0x151820,.25,.38)
let seed=1893
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const brush=paint(512,512,(c,w,h)=>{
 c.fillStyle='#d1d1d1';c.fillRect(0,0,w,h)
 for(let i=0;i<4000;i++){c.fillStyle=random()<.5?'#fff3':'#0001';c.fillRect(random()*w,random()*h,random()*w,.5)}
})
brush.wrapS=brush.wrapT=T.RepeatWrapping;brush.repeat.set(2.5,3)
const brushed=mat(0xe2e4eb,.83,.38,{map:brush})
const body=part('Case & pushers','Press the upper pusher to time an interval. The lower one returns the counter to zero.',0,0,-.45)
const back=part('Exhibition back','An annular caseback frames the rear wheel train and winding bridges.',0,0,-3.9)
const base=part('Main plate','The recessed main plate supports the train and carries the winding wheels.',0,0,-2.15)
const trains=part('Wheel train','Meshing brass wheels transfer motion from the barrel to the escape wheel.',0,0,.67)
const balance=part('Balance','A spiral hairspring returns the rim through the pallet lever’s alternating impulses.',0,0,1.92)
const bridge=part('Bridges','Machined bridges locate the pivots in ruby bearings. Slotted screws hold the assembly.',0,0,3.04)
const chapter=part('Chapter ring','Applied steel batons frame a fifth-second scale. The left dial counts minutes, the right shows seconds.',0,0,4.42)
const hands=part('Hands','The red tip measures elapsed seconds. The blued hands keep independent time.',0,0,5.68)
const glass=part('Bezel & sapphire','A beveled steel bezel holds a slightly domed sapphire crystal.',0,0,7.05)
balance.userData.center=new V(0,-1.17,.18)
function screw(p,x,y,z,r=.085){
 let a=group(p,x,y,z);a.rotation.z=random()*PI
 disc(a,night,0,0,0,r*1.2,.025,.007,24);disc(a,chrome,0,0,.014,r,.031,.011,28);disc(a,steel,0,0,.03,r*.82,.004,.001,28)
 box(a,night,0,0,.034,r*1.7,r*.25,.005)
 box(a,chrome,0,-r*.122,.036,r*1.62,r*.043,.002)
}
function jewel(p,x,y,z,r=.14){
 disc(p,night,x,y,z,r*1.18,.03,.005,40)
 disc(p,gold,x,y,z+.018,r*1.05,.041,.01,40)
 ring(p,chrome,x,y,z+.044,r*.76,r*.94,.02,.005,40)
 disc(p,garnet,x,y,z+.044,r*.78,.026,.01,32)
 bead(p,ruby,x,y,z+.052,r*.62,r*.62,.035)
 disc(p,night,x,y,z+.081,r*.24,.015,.005,24)
 disc(p,chrome,x,y,z+.091,r*.13,.008,.003,20)
}
function circleHole(s,x,y,r){let h=new T.Path();h.absarc(x,y,r,0,TAU,true);s.holes.push(h)}
function arcPlate(p,m,x,y,z,r,holes,d,b){
 let s=new T.Shape();s.absarc(0,0,r,0,TAU)
 for(let a of holes)circleHole(s,...a)
 return extrude(p,m,s,x,y,z,d,b,36)
}
function textRing(p,z,words,r,size,front,m=0x282d36){
 const map=paint(1024,1024,c=>{
 c.translate(512,512);c.font='600 '+size+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='white'
 for(let [word,start,spacing] of words){
 for(let i=0;i<word.length;i++){c.save();c.rotate(start+spacing*(i-(word.length-1)/2));c.fillText(word[i],0,-455);c.restore()}
 }
 })
 let o=circle(p,new T.MeshBasicMaterial({color:m,map,transparent:true,depthWrite:false}),0,0,z,r*512/455)
 if(!front)o.rotation.y=PI
 return o
}
// Turned case, gasket grooves and polished crown tubes
lathe(body,brushed,0,0,0,[[2.53,-.6],[2.8,-.6],[2.97,-.52],[3.032,-.43],[3.045,-.37],[3.045,.31],[3.02,.38],[2.98,.42],[2.57,.42],[2.53,.4],[2.53,-.6]],192)
for(let z of [-.5,.39])ring(body,chrome,0,0,z,2.85,3.015,.049,.015,192)
ring(body,night,0,0,.427,2.61,2.996,.024,.005,192)
ring(body,steel,0,0,.45,2.48,2.92,.05,.017,192)
let actuators=[]
for(let [angle,type] of [[.63,'play'],[0,'wind'],[-.63,'zero']]){
 let a=group(body);a.rotation.z=angle
 let socket=group(a,2.93,0,-.02);socket.rotation.y=PI/2
 let crown=!angle,R=crown?.533:.427
 disc(socket,night,0,0,.085,R*.83,.17,.02)
 disc(socket,chrome,0,0,.172,R*.76,.17,.02)
 let cap=moving(socket);cap.name=type;actuators.push(cap)
 disc(cap,steel,0,0,.25,R*.95,.08,.012)
 let d=crown?.47:.302
 disc(cap,slate,0,0,.256+d/2,R,d,.02,96)
 let n=crown?36:28
 for(let i=0;i<n;i++){
 let t=TAU*i/n,flute=group(cap,R*cos(t),R*sin(t),.256+d/2);flute.rotation.z=t
 lathe(flute,chrome,0,0,0,[[0,-d*.5],[.037,-d*.5],[.052,-d*.45],[.052,d*.45],[.037,d*.5],[0,d*.5]],10)
 }
 disc(cap,chrome,0,0,.286+d,R*.991,.081,.025)
 disc(cap,chrome,0,0,.34+d,R*.89,crown?.088:.33,.038)
 disc(cap,crown?steel:slate,0,0,(crown?.39:.509)+d,R*(crown?.53:.71),.012,.005)
 batch(cap)
}
lathe(glass,chrome,0,0,0,[[2.518,.449],[2.97,.449],[3.01,.48],[3.01,.505],[2.998,.52],[2.966,.541],[2.691,.726],[2.659,.739],[2.62,.739],[2.59,.72],[2.562,.68],[2.52,.51],[2.518,.449]],256)
ring(glass,slate,0,0,.683,2.545,2.589,.045,.009,192)
ring(glass,chrome,0,0,.658,2.516,2.549,.056,.008,192)
const sapphire=mat(0xc6deff,.58,.14,{transparent:true,opacity:.067,depthWrite:false})
lathe(glass,sapphire,0,0,0,[[2.548,.62],[2.548,.692],[2.52,.71],[2.45,.721],[2,.745],[1,.766],[0,.772]],192)
let glint=paint(512,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,310,485)
 for(let [t,a] of [[0,.25],[.45,.05],[.453,0],[.88,0],[1,.1]])g.addColorStop(t,'rgba(184,213,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,w,h)
})
circle(glass,new T.MeshBasicMaterial({map:glint,transparent:true,depthWrite:false}),0,0,.778,2.52).renderOrder=2
// Exhibition back
ring(back,chrome,0,0,-.615,2.15,2.93,.18,.052,192)
ring(back,brushed,0,0,-.712,2.25,2.78,.022,.009,192)
ring(back,night,0,0,-.716,2.162,2.22,.021,.007,160)
circle(back,new T.MeshStandardMaterial({color:0xa1baff,roughness:.2,transparent:true,opacity:.09,side:T.DoubleSide,depthWrite:false}),0,0,-.68,2.165)
let rear=group(back);rear.rotation.y=PI
for(let i=0;i<8;i++)screw(rear,2.523*cos(i*PI/4),2.523*sin(i*PI/4),.727,.098)
textRing(back,-.735,[['COLUMN WHEEL',PI/8,.045],['CAL. 03',-PI/8,.05],['MECHANICAL',PI*7/8,.048],['STAINLESS',PI*9/8,.05]],2.53,22,false)
disc(base,slate,0,0,-.238,2.575,.177,.036,160)
ring(base,brushed,0,0,-.122,2.247,2.533,.061,.013,160)
for(let i=0;i<7;i++){
 let a=i*TAU/7
 ring(base,night,1.62*cos(a),1.62*sin(a),-.143,.43,.616,.025,.005)
}
function gear(p,x,y,z,n,pitch,rpm,spokes=6,phase=0,finish=gold){
 const R=n*pitch,root=R-pitch*1.19
 let wheel=moving(p,x,y,z),teeth=[]
 for(let i=0;i<n;i++){
 for(let [a,b] of [[-.5,root],[-.314,root],[-.14,R+.92*pitch],[.14,R+.92*pitch],[.314,root]]){
 let t=(i+a)*TAU/n;teeth.push([b*cos(t),b*sin(t)])
 }
 }
 let s=polygon(teeth),h=root*.89,r=root*.255
 for(let i=0;i<spokes;i++){
 let path=new T.Path(),t=i*TAU/spokes,u=t+TAU/spokes
 let gap=.052,f=.16
 path.absarc(0,0,h,t+gap,u-gap,false);path.absarc(0,0,r,u-f,t+f,true);path.closePath();s.holes.push(path)
 }
 extrude(wheel,finish,s,0,0,0,.046,.0026,5,1)
 ring(wheel,finish,0,0,.024,root*.896,root*.926,.008,.002,72)
 disc(wheel,honey,0,0,0,root*.235,.071,.012,32)
 disc(wheel,chrome,0,0,.043,root*.17,.068,.008,32)
 disc(wheel,slate,0,0,.08,root*.10,.02,.006,32)
 batch(wheel)
 packets.push(t=>wheel.rotation.z=phase+t*rpm*TAU/60)
 return wheel
}
let train=[[.07,.976,88],[1.395,.788,46],[1.425,.009,32],[1.315,-.863,56],[.576,-1.32,31],[-.014,-1.196,29]]
for(let i=0;i<train.length;i++){
 let [x,y,n]=train[i]
 gear(trains,x,y,.025,n,.01,(i%2?-1:1)*64/n,i===0?8:6,PI/n)
 shadow(base,x+.03,y-.05,-.086,n*.025)
}
gear(trains,-1.195,.829,-.055,72,.01,-1.2,6)
gear(trains,-1.48,-.183,-.055,33,.01,2.62,5)
gear(trains,-.76,-.588,-.055,50,.01,-1.728,6)
gear(trains,.05,.98,-.071,56,.011,-1.95,5,0,honey)
gear(trains,.05,-1.155,-.063,62,.011,1.2,6)
let underside=group(base);underside.rotation.y=PI
for(let [x,y,n,s] of [[-.73,.32,96,.55],[.74,.77,58,-.91],[.63,-.6,80,.66],[-.585,-1.052,50,-1.056]]){
 gear(underside,x,y,.425,n,.01,s,7)
 jewel(underside,x,y,.522,.141)
}
for(let i=0;i<3;i++){
 let a=group(underside);a.rotation.z=i*TAU/3+.46
 let s=polygon([[-.54,2.04],[-.79,1.73],[-.33,1.24],[-.18,.37],[.06,.165],[.31,.315],[.255,.84],[.68,1.55],[.5,2.04]])
 circleHole(s,.09,.55,.097);circleHole(s,-.015,1.543,.25)
 extrude(a,brushed,s,0,0,.54,.062,.021,12)
 for(let x of [-.4,.4])screw(a,x,1.79,.574)
}
jewel(underside,0,0,.59,.155)
// Escape wheel, anchor, oscillating rim and breathing spiral
const by=-1.166
const rim=moving(balance,0,by,.133)
ring(rim,gold,0,0,0,.689,.767,.064,.014,128)
ring(rim,honey,0,0,.029,.701,.726,.024,.005)
for(let i=0;i<16;i++){
 let t=i*PI/8,p=group(rim);p.rotation.z=t
 disc(p,gold,.724,0,.042,.027,.042,.006,12)
 if(i%4===0)box(p,gold,.35,0,0,.712,.051,.045)
}
batch(rim)
const spring=moving(balance,0,by,.204),coil=[]
for(let i=0;i<=350;i++){
 let a=i*.16,r=.066+i*.00155;coil.push([r*cos(a),r*sin(a),0])
}
wire(spring,steel,coil,.009,600,6)
const anchor=moving(balance,.838,-.71,.135)
extrude(anchor,steel,polygon([[-.32,-.05],[.04,-.043],[.222,-.189],[.27,-.155],[.135,.003],[.251,.166],[.206,.185],[.046,.044],[-.32,.05]]),0,0,0,.044,.006)
for(let d of [-1,1])box(anchor,ruby,.231,d*.165,.014,.075,.053,.035)
screw(balance,.838,-.71,.181,.058)
packets.push(t=>{let a=sin(t*PI*5);rim.rotation.z=2.86*a;spring.rotation.z=.27*a;spring.scale.setScalar(1+.072*a);anchor.rotation.z=.13*Math.tanh(8*cos(t*PI*5))})
// Skeletonized bridge with countersunk fasteners
let holes=[[.07,.976,.93],[0,by,.831],[-1.36,1.156,.244],[-1.015,1.698,.206],[1.394,1.227,.293],[1.117,1.749,.148],[-1.6,-.91,.195],[-1.12,-1.05,.139],[1.38,-1.04,.211],[1.71,-.742,.132],[-1.043,-1.632,.218],[1.02,-1.655,.246]]
arcPlate(bridge,brushed,0,0,.166,2.376,holes,.099,.016)
for(let side of [-1,1]){
 for(let [x,y,r] of [[1.18,.907,.09],[1.782,.886,.075],[1.596,1.472,.075],[.77,1.863,.066],[1.22,-.791,.079],[1.63,-1.258,.084],[.796,-1.126,.061],[.832,-1.948,.058],[1.904,-.157,.056]])
 screw(bridge,x*side,y,.217,r)
 jewel(bridge,1.925*side,.58,.216,.082)
 jewel(bridge,1.03*side,-.881,.216,.062)
}
for(let i=0;i<8;i++){
 let p=group(bridge,0,by,.255);p.rotation.z=i*PI/4+.06
 extrude(p,brushed,polygon([[-.029,.14],[.029,.14],[.019,.652],[.097,.874],[-.105,.874],[-.032,.65]]),0,0,0,.059,.009)
}
disc(bridge,brushed,0,by,.264,.24,.098,.015)
jewel(bridge,0,by,.32,.141)
disc(trains,gold,.07,.976,.108,.27,.072,.012)
jewel(trains,.07,.976,.163,.18)
textRing(bridge,.218,[['CALIBRE  03',-.54,.041],['COLUMN WHEEL',.55,.039]],1.96,14,true)
// Dial furniture
ring(chapter,slate,0,0,.33,2.03,2.564,.165,.011,192)
ring(chapter,parchment,0,0,.431,2.014,2.542,.095,.013,192)
ring(chapter,chrome,0,0,.424,1.992,2.014,.078,.005,192)
ring(chapter,chrome,0,0,.489,2.473,2.53,.054,.01,192)
for(let i=0;i<300;i++){
 let a=group(chapter);a.rotation.z=i*TAU/300
 let l=i%5?.064:i%25?.127:.23
 box(a,ink,0,2.467-l/2,.48,i%5?.006:.012,l,.004)
 if(!(i%25)){
 let s=polygon([[-.046,-.126],[.046,-.126],[.038,.126],[-.038,.126]])
 extrude(a,chrome,s,0,2.155,.508,.058,.011)
 box(a,steel,0,2.15,.538,.052,.231,.005)
 }
}
let smallHands=[]
for(let side of [-1,1]){
 let p=group(chapter,1.107*side,-.013,0)
 disc(p,night,0,0,.287,.764,.095,.021)
 ring(p,chrome,0,0,.348,.683,.743,.055,.014)
 disc(p,parchment,0,0,.33,.697,.043,.007)
 for(let i=0;i<(side<0?30:60);i++){
 let q=group(p);q.rotation.z=i*TAU/(side<0?30:60)
 let l=i%5?.093:.174
 box(q,ink,0,.665-l/2,.354,.01,l,.004)
 }
 const face=paint(512,512,c=>{
 c.translate(256,256);c.fillStyle='#152234';c.textAlign='center';c.textBaseline='middle'
 c.font='500 52px Georgia'
 let labels=side<0?['30','10','20']:['60','15','30','45']
 for(let j=0;j<labels.length;j++){
 let b=j*TAU/labels.length;c.fillText(labels[j],sin(b)*151,-cos(b)*151)
 }
 c.font='600 25px Arial';c.fillText(side<0?'MIN':'SEC',0,73)
 })
 circle(p,new T.MeshBasicMaterial({transparent:true,map:face,depthWrite:false}),0,0,.36,.69)
 let h=moving(p,0,0,.392);smallHands.push(h)
 extrude(h,blue,polygon([[-.017,-.061],[.017,-.061],[.009,.516],[0,.62],[-.009,.516]]),0,0,0,.023,.004)
 disc(h,blue,0,0,.005,.094,.052,.014)
 disc(h,chrome,0,0,.034,.033,.016,.005)
}
function blade(radius,w,z){
 let p=moving(hands,0,0,z)
 let s=[[-.054,-.131],[.054,-.131],[w*.51,.139],[w*.55,radius*.66],[w,radius*.752],[0,radius],[-w,radius*.752],[-w*.55,radius*.66],[-w*.51,.139]]
 extrude(p,navy,polygon(s),0,0,0,.046,.007)
 extrude(p,blue,polygon(s.slice(1,6).concat([[0,0]])),0,0,.024,.005,.001)
 extrude(p,azure,polygon([[0,.14],[0,radius],[-w*.96,radius*.752],[-w*.5,radius*.65],[-w*.44,.14]]),0,0,.024,.005,.001)
 extrude(p,chrome,polygon([[-w*.6,radius*.757],[0,radius*.704],[w*.6,radius*.757],[0,radius*.948]]),0,0,.029,.004,.001)
 disc(p,blue,0,0,0,.143,.061,.012)
 return p
}
const hour=blade(1.42,.097,.464),minute=blade(2.088,.068,.54)
const chrono=moving(hands,0,0,.61)
box(chrono,navy,0,.379,0,.032,1.64,.024)
ring(chrono,red,0,1.099,0,.048,.075,.025,.004,36)
extrude(chrono,red,polygon([[-.015,1.159],[.015,1.159],[.021,1.94],[0,2.388],[-.021,1.94]]),0,0,0,.021,.003)
disc(chrono,blue,0,0,.003,.101,.058,.014)
disc(chrono,chrome,0,0,.038,.044,.026,.008)
disc(chrono,steel,0,0,.053,.026,.012,.003)
let running,elapsed,clock,slow,rearView,mechanism,lastEvent,visual,zeroing
let pressed={}
function toggle(){
 running=!running;zeroing=false;visual=elapsed;pressed.play=.21;lastEvent=running?'Timing in progress':'Timing stopped'
}
function zero(){
 pressed.zero=.21
 if(running){lastEvent='Stop timing before zeroing.';return}
 elapsed=0;zeroing=true;lastEvent='Ready to time'
}
$('#play').onclick=toggle;$('#zero').onclick=zero
$('#slow').onclick=()=>{slow=!slow}
$('#back').onclick=()=>{rearView=!rearView;lab.view(rearView?PI+.33:.423,rearView?.15:.125)}
function reset(){
 elapsed=0;clock=36590;mechanism=0;running=slow=rearView=zeroing=false;visual=0;lastEvent='Ready to time';pressed={}
}
function tick(dt){
 if(running)elapsed+=dt
 clock+=dt;mechanism+=dt*(slow?.1:1)
 if(zeroing){visual*=Math.exp(-dt*18);if(visual<.003)zeroing=false}else visual=elapsed
 hour.rotation.z=-clock*TAU/43200;minute.rotation.z=-clock*TAU/3600;chrono.rotation.z=-visual*TAU/60
 smallHands[0].rotation.z=-visual*TAU/1800;smallHands[1].rotation.z=-clock*TAU/60
 for(let f of packets)f(mechanism)
 for(let p of actuators){pressed[p.name]=Math.max(0,(pressed[p.name]||0)-dt);p.position.z=-.106*sin(pressed[p.name]*PI/.21)}
 let pad=n=>String(Math.floor(n)).padStart(2,'0')
 $('#readout').textContent=pad(elapsed/60)+':'+pad(elapsed%60)+'.'+pad(elapsed*100%100)
 $('#play').textContent=running?'Stop':elapsed?'Resume':'Start'
 $('#slow').setAttribute('aria-pressed',slow)
 $('#back').textContent=rearView?'Dial view':'Caseback'
 $('#status').textContent=slow?'Movement ×0.1 · clocks in real time':lastEvent
}
run({yaw:.423,pitch:.125,roll:.064,distance:23.8,width:1.13,extension:.54,
 tip:'Drag to orbit. Scroll or pinch to zoom. Select a component to inspect it.',
 reset,tick,click(o,q){if(q!==body)return false
 while(o!==body){if(o.name==='play'){toggle();return true}if(o.name==='zero'){zero();return true}o=o.parent}
 return false},
 inspect:()=>({running,elapsed,clock,slow,caseback:rearView,balance:rim.rotation.z,escape:anchor.rotation.z,chronographAngle:chrono.rotation.z,mechanism}),
 api:{start:()=>{if(!running)toggle()},stop:()=>{if(running)toggle()},zero}
})
