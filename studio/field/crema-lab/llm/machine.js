const chrome=mat(0xf6f7f8,1,.127),brushed=mat(0xbfc5cb,.84,.314),deep=mat(0x20211f,.56,.347)
const paint=new T.MeshPhysicalMaterial({color:0x074238,metalness:.27,roughness:.225,clearcoat:.84,clearcoatRoughness:.17})
const cream=mat(0xfff8eb,.03,.17),black=mat(0x121311,.15,.57),red=mat(0xb74b20,.24,.2)
const brass=mat(0xe6af55,.85,.36),gold=mat(0xf0c47a,.89,.221),copper=mat(0xe98854,.85,.24)
const woodMap=map(1024,512,(c,w,h)=>{
 c.fillStyle='#743a1d';c.fillRect(0,0,w,h)
 for(let i=0;i<1050;i++){
  const x=i-12
  c.beginPath();c.moveTo(x,0)
  const wave=12*Math.cos(i*.042)
  c.bezierCurveTo(x+wave+12,140,x+wave*1.25,410,x+5,512)
  c.lineWidth=.9+2*Math.random();c.strokeStyle=i%2?'#2b130b55':'#df91442c';c.stroke()
 }
})
const walnut=mat(0xffffff,.02,.365,{map:woodMap})
const parts={}
for(const o of by('isolate').options)if(o.value)parts[o.value]=group(model)
const [body,tank,pipes,gauge,head,port,wand,cup,base]=Object.values(parts)
function turned(p,m,x,y,z,profile,n=80){
 return mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n),m,x,y,z)
}
function cyl(p,m,x,y,z,r,h,n=64){
 return mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z)
}
function face(p,m,x,y,z,r,h,n=64){
 const a=cyl(p,m,x,y,z,r,h,n);a.rotation.x=PI/2;return a
}
function disc(p,m,x,y,z,r,h,b=.025){
 return turned(p,m,x,y,z,[[0,-h/2],[r-b,-h/2],[r,-h/2+b],[r,h/2-b],[r-b,h/2],[0,h/2]])
}
function hoop(p,m,x,y,z,r,t,vertical=false){
 const a=mesh(p,new T.TorusGeometry(r,t,10,88),m,x,y,z)
 if(!vertical)a.rotation.x=PI/2
 return a
}
function panel(p,m,x,y,z,w,h,d,r=.18,b=.035){
 return extrude(p,m,rounded(w,h,r),x,y,z-d/2,d,b)
}
function slab(p,m,x,y,z,w,h,d,r=.18,b=.035){
 const g=group(p,x,y,z);g.rotation.x=PI/2
 return panel(g,m,0,0,0,w,d,h,r,b)
}
const vec=a=>new T.Vector3(...a)
function tube(p,m,points,r,s=48){
 const path=new T.CatmullRomCurve3(points.map(vec))
 const a=mesh(p,new T.TubeGeometry(path,s,r,14,false),m);return path
}
function bolt(p,x,y,z,r=.09){
 face(p,deep,x,y,z,r,.028,24);face(p,chrome,x,y,z+.015,r*.9,.03,24)
 box(p,black,x,y,z+.032,r*1.48,r*.16,.005).rotation.z=x*y
}
// Enamel chassis with wraparound stainless beads.
const shade=shadow(root,0,-4.52,0,15.5,14,.6);shade.rotation.x=-PI/2
const contact=shadow(root,0,-4.505,.24,11,10,.9);contact.rotation.x=-PI/2
for(const x of [-2.81,2.81])for(const z of [-2.34,3.01]){
 disc(base,black,x,-4.33,z,.391,.35);disc(base,chrome,x,-4.22,z,.402,.22)
}
slab(base,chrome,0,-4.033,.32,6.93,.211,6.69,.48)
slab(base,paint,0,-3.775,.32,6.86,.345,6.61,.464)
slab(base,brushed,0,-3.513,.32,6.953,.174,6.698,.49)
slab(base,chrome,0,-3.399,2.108,6.769,.124,2.992,.377)
slab(base,deep,0,-3.321,2.11,6.31,.045,2.562,.25,.016)
for(let j=-18;j<=18;j++){
 const x=j*.166
 slab(base,brushed,x,-3.259,2.102,.077,.056,Math.abs(j)>17?2.369:2.533,.035,.014)
}
panel(body,paint,0,.14,-2.762,6.662,7.243,.279,.415,.08)
panel(body,paint,-3.158,.12,-1.044,.395,7.218,3.51,.157,.06)
panel(body,paint,0,-1.124,.63,6.675,4.73,.323,.184,.05)
panel(body,brushed,0,-1.164,.843,6.142,4.15,.095,.162)
panel(body,chrome,0,-1.168,.924,5.96,3.793,.056,.146,.018)
for(const i of [-1,1])for(const j of [-1,1])bolt(body,2.88*i,-1.148+1.74*j,.972)
panel(body,paint,0,2.55,1.52,6.755,2.756,1.467,.32,.092)
slab(body,chrome,0,1.257,1.51,6.79,.114,1.55,.287,.044)
slab(body,chrome,0,3.969,-.301,6.894,.195,5.185,.385,.055)
slab(body,brushed,0,4.1,-.312,6.524,.054,4.87,.292,.018)
for(let i=-10;i<=10;i++)slab(body,deep,i*.28,4.135,-.37,.064,.018,3.803,.03,.008)
const cover=group(body,3.382,.254,-1.015)
cover.rotation.y=PI/2
const frameShape=rounded(3.79,7.303,.355);frameShape.holes.push(rounded(3.24,6.779,.394))
extrude(cover,chrome,frameShape,0,0,-.14,.192,.05)
const side=panel(cover,paint,0,0,-.019,3.306,6.82,.129,.439,.029)
for(const x of [-1.666,1.666])for(const y of [-3.376,3.376])bolt(cover,x,y,.11)
for(const z of [-2.529,1.94])for(const x of [-3.016,3.016]){
 cyl(body,chrome,x,4.42,z,.068,.643)
 disc(body,brushed,x,4.18,z,.113,.102)
}
for(const y of [4.44,4.741]){
 const rail=new T.CurvePath(),P=(x,z)=>new T.Vector3(x,y,z)
 const corner=(a,b,c)=>rail.add(new T.QuadraticBezierCurve3(P(...a),P(...b),P(...c)))
 const line=(a,b)=>rail.add(new T.LineCurve3(P(...a),P(...b)))
 line([2.78,1.94],[-2.78,1.94]);corner([-2.78,1.94],[-3.016,1.94],[-3.016,1.7])
 line([-3.016,1.7],[-3.016,-2.29]);corner([-3.016,-2.29],[-3.016,-2.529],[-2.78,-2.529])
 line([-2.78,-2.529],[2.78,-2.529]);corner([2.78,-2.529],[3.016,-2.529],[3.016,-2.29])
 line([3.016,-2.29],[3.016,1.7]);corner([3.016,1.7],[3.016,1.94],[2.78,1.94])
 mesh(body,new T.TubeGeometry(rail,180,.063,10,false),chrome)
}
// Pressure gauge with relief bezel and printed dual-arc scale.
const hub=group(gauge,-1.587,2.642,2.317)
face(hub,deep,0,0,.006,1.285,.123)
face(hub,chrome,0,0,.138,1.239,.264)
hoop(hub,chrome,0,0,.269,1.137,.104,true)
hoop(hub,deep,0,0,.267,1.017,.036,true)
const gaugeTex=map(1024,1024,c=>{
 c.fillStyle='#f9f0da';c.fillRect(0,0,1024,1024);c.translate(512,512)
 c.lineWidth=28;c.strokeStyle='#31705f';c.beginPath();c.arc(0,0,431,-1.44,-.91);c.stroke()
 c.strokeStyle='#b24c36';c.beginPath();c.arc(0,0,431,-.73,.516);c.stroke()
 c.fillStyle='#28241f';c.textAlign='center';c.textBaseline='middle'
 for(let i=0;i<=80;i++){
  const a=(i/80-.5)*4.21
  c.save();c.rotate(a);c.fillRect(-3,-461,i%5?5:10,i%5?29:69)
  c.translate(0,-325);c.rotate(-a);c.font='bold 85px Georgia'
  if(i%10===0)c.fillText(i/5,0,0)
  c.restore()
 }
 c.font='bold 54px Georgia';c.fillText('P O R T O',0,173)
 c.font='48px Arial';c.fillText('bar',0,-156)
 c.font='30px Arial';c.fillText('M A N O M E T R O',0,270)
})
mesh(hub,new T.CircleGeometry(1.017,112),mat(0xffffff,.02,.55,{map:gaugeTex}),0,0,.286)
const needle=group(hub,0,0,.32)
const arrow=new T.Shape()
arrow.moveTo(-.062,-.248);arrow.lineTo(.062,-.248);arrow.lineTo(0,.896);arrow.closePath()
extrude(needle,red,arrow,0,0,0,.012,.007)
face(hub,gold,0,0,.376,.113,.064);face(hub,black,0,0,.415,.044,.016)
const logo=map(1024,300,c=>{
 c.textBaseline='middle';c.textAlign='center';c.fillStyle='#f4d193'
 c.font='italic bold 203px Georgia';c.fillText('Porto',512,114)
 c.font='40px Arial';c.fillText('S E R I E    0 1',512,254)
})
mesh(body,new T.PlaneGeometry(3.182,.864),new T.MeshBasicMaterial({map:logo,transparent:true}),.818,3.107,2.359)
const light=mat(0xefac40,.28,.211,{emissive:0xff891a,emissiveIntensity:.58})
for(const [x,m] of [[.361,light],[1.286,chrome]]){
 face(body,black,x,1.996,2.377,.268,.122)
 face(body,chrome,x,1.996,2.477,.223,.125)
 face(body,m,x,1.996,2.555,.161,.061)
}
const valve=group(wand,2.629,2.357,2.357)
face(valve,chrome,0,0,.089,.516,.24)
face(valve,deep,0,0,.215,.44,.152)
face(valve,walnut,0,0,.484,.461,.466)
for(let i=0;i<24;i++){
 const a=i*TAU/24
 face(valve,walnut,.448*Math.cos(a),.448*Math.sin(a),.483,.042,.428,12)
}
face(valve,chrome,0,0,.724,.29,.064);face(valve,deep,0,0,.761,.22,.039)
box(valve,cream,0,.113,.784,.03,.143,.029)
// Brew group and walnut-handled bayonet basket.
const gx=-.767,gz=2.093
const brewHead=group(head,gx,0,gz)
for(const [m,y,r,h] of [[deep,1.193,1.194,.112],[chrome,1.013,1.22,.242],[brushed,.791,.927,.215],[chrome,.639,1.053,.129],[chrome,.438,.974,.29],[deep,.266,.989,.075],[chrome,.114,1.105,.254],[brushed,-.064,1.088,.098],[chrome,-.176,1.126,.139],[black,-.29,.906,.133]]){
 disc(brewHead,m,0,y,0,r,h)
}
for(let i=0;i<8;i++)cyl(brewHead,chrome,Math.sin(i*PI/4)*1.06,.843,Math.cos(i*PI/4)*1.06,.087,.123,6)
const holder=group(port,gx,-.288,gz)
turned(holder,chrome,0,0,0,[[0,-.736],[.477,-.736],[.648,-.694],[.787,-.617],[.86,-.528],[.917,-.228],[.985,-.191],[.985,-.053],[.961,-.019],[.865,-.019],[.794,-.506],[0,-.506]])
disc(holder,brushed,0,-.167,0,1.009,.072)
disc(holder,mat(0x342015,.09,.92),0,-.104,0,.841,.126)
for(const sign of [-1,1]){
 box(holder,brushed,sign*.921,-.058,0,.325,.111,.376)
 tube(holder,chrome,[[0,-.757,0],[0,-.865,0],[sign*.32,-.994,0],[sign*.325,-1.135,0]],.096)
 cyl(holder,deep,sign*.325,-1.142,0,.069,.018)
}
disc(holder,chrome,0,-.785,0,.238,.209)
const grip=group(holder,0,-.329,0);grip.rotation.x=PI/2+.082
disc(grip,chrome,0,1.168,0,.234,.723)
disc(grip,brushed,0,1.467,0,.301,.192)
disc(grip,gold,0,1.59,0,.296,.062)
turned(grip,walnut,0,0,0,[[0,1.615],[.273,1.615],[.323,1.683],[.334,1.839],[.295,2.316],[.322,3.146],[.399,4.12],[.393,4.266],[.365,4.32],[.291,4.373],[0,4.373]])
disc(grip,chrome,0,4.39,0,.27,.062)
const rod=group(wand,2.487,1.25,1.88)
disc(rod,chrome,0,-.25,0,.31,.547);cyl(rod,brass,0,-.588,0,.259,.171,6)
mesh(rod,new T.SphereGeometry(.226,24,16),chrome,0,-.787,0)
tube(rod,chrome,[[0,-.795,0],[0,-1.186,0],[.287,-1.57,.56],[.556,-1.961,1.067],[.562,-2.667,1.113],[.337,-3.594,1.044]],.091)
disc(rod,deep,.557,-2.237,1.097,.153,.64)
for(let i=0;i<7;i++)hoop(rod,black,.557,-2.45+i*.072,1.1,.154,.011)
disc(rod,chrome,.327,-3.59,1.044,.148,.339).rotation.z=-.209
// Porcelain cup, glaze lip, foot ring, and a separate crema surface.
const vessel=group(cup,gx,-3.202,gz)
turned(vessel,cream,0,0,0,[[0,.066],[.455,.066],[.489,.006],[.586,.006],[.62,.129],[.755,.209],[.855,.391],[.926,.651],[.989,1.087],[.988,1.146],[.955,1.174],[.891,1.165],[.871,1.113],[.819,.663],[.751,.423],[.621,.256],[.49,.202],[0,.202]])
tube(vessel,cream,[[.917,.943,0],[1.338,1.038,0],[1.519,.869,0],[1.422,.526,0],[.818,.316,0]],.108)
vessel.rotation.y=-.54
const liquid=mat(0x592713,.08,.242)
const foamMap=map(512,512,c=>{
 c.fillStyle='#c2813d';c.fillRect(0,0,512,512)
 for(let i=0;i<3000;i++){
  const a=Math.random()*TAU,r=252*Math.sqrt(Math.random())
  c.beginPath();c.arc(256+r*Math.cos(a),256+r*Math.sin(a),Math.random()*(r>206?6:3),0,TAU)
  c.fillStyle=i%4?'#efc9786d':'#80442178';c.fill()
 }
})
const fill=group(vessel)
cyl(fill,liquid,0,-.054,0,.98,.095)
cyl(fill,mat(0xffffff,.02,.431,{map:foamMap}),0,0,0,1,.027)
const streams=[-.325,.325].map(x=>cyl(cup,liquid,gx+x,-2,gz,.031,1,14))
// Side-mounted boiler, flanges and compression fittings
const boiler=group(tank,1.426,0,-.923)
turned(boiler,brass,0,0,0,[[0,-2.443],[.693,-2.4],[1.085,-2.248],[1.267,-2.008],[1.331,-1.62],[1.331,2.011],[1.282,2.267],[1.041,2.482],[.633,2.58],[0,2.592]])
for(const y of [-1.785,2.026]){
 disc(boiler,gold,0,y,0,1.436,.198)
 hoop(boiler,copper,0,y,0,1.429,.026)
 for(let i=0;i<14;i++)cyl(boiler,chrome,1.348*Math.cos(i*TAU/14),y+.132,1.348*Math.sin(i*TAU/14),.091,.123,6)
}
for(const y of [-1.328,-1.21,1.39,1.51])hoop(boiler,gold,0,y,0,1.321,.034)
const badge=group(boiler,1.319,.158,0);badge.rotation.y=PI/2
panel(badge,deep,0,0,0,1.018,.579,.044,.076,.016)
const plateMap=map(512,256,c=>{
 c.textAlign='center';c.fillStyle='#edd395';c.font='bold 83px Georgia'
 c.fillText('P O R T O',256,103);c.font='44px Arial';c.fillText('01   /   1.6 L',256,194)
})
mesh(badge,new T.PlaneGeometry(.905,.45),new T.MeshBasicMaterial({map:plateMap,transparent:true}),0,0,.045)
const routes=[]
function union(a,b){
 const joint=group(pipes,...a)
 joint.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vec(b).sub(vec(a)).normalize())
 cyl(joint,brass,0,0,0,.228,.195,6)
 disc(joint,gold,0,.126,0,.204,.066)
 disc(joint,brushed,0,.184,0,.149,.073)
}
function conduit(mode,points){
 const path=tube(pipes,copper,points,.095,64)
 union(points[0],points[1]);union(points.at(-1),points.at(-2))
 if(!mode)return
 const g=group(pipes)
 const color=mode==='steam'?0xffb440:0x50f9ec
 const flow=new T.MeshBasicMaterial({color})
 const trace=new T.MeshBasicMaterial({color,transparent:true,opacity:.42,depthWrite:false})
 mesh(g,new T.TubeGeometry(path,72,.105,10,false),trace)
 const dots=Array.from({length:Math.ceil(path.getLength()*1.76)},()=>mesh(g,new T.SphereGeometry(.129,10,8),flow))
 routes.push({mode,path,g,dots})
}
conduit('both',[[1.366,-3.32,-2.389],[2.788,-3.121,-2.389],[3.038,-2.817,-2.118],[3.029,-2.629,-.894],[2.754,-2.331,-.689],[2.447,-1.981,-.681]])
conduit('brew',[[2.594,-.75,-.257],[3.058,-.75,.022],[3.182,-.535,.239],[3.18,1.982,.225],[2.88,2.632,.207],[1.35,2.786,.19],[-.695,2.443,.345],[gx,1.75,gz],[gx,1.254,gz]])
conduit('steam',[[1.561,2.569,-.924],[1.56,3.157,-.926],[2.178,3.479,-.913],[3.032,3.351,-1.026],[3.124,2.722,-1.66],[3.134,.941,-1.79],[3.026,.653,-.61],[2.901,1.264,.627],[2.487,1.342,1.827]])
conduit(null,[[2.25,-.904,-1.99],[2.922,-.907,-2.369],[3.078,-.417,-2.445],[3.093,2.71,-2.39],[2.406,3.087,-2.391],[.768,3.168,-2.361],[.714,2.355,-1.329]])
conduit(null,[[1.53,-2.38,-.937],[1.593,-2.956,-.966],[2.64,-2.979,.169],[3.021,-2.581,.269],[3.026,-1.67,.221],[2.24,-1.296,.052]])
const mistMap=map(128,128,c=>{
 const g=c.createRadialGradient(64,64,1,64,64,64)
 g.addColorStop(0,'#fff');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)
})
const clouds=Array.from({length:32},()=>{
 const a=new T.Sprite(new T.SpriteMaterial({map:mistMap,transparent:true,depthWrite:false}))
 wand.add(a);return a
})
// The bayonet must be seated and turned before pressure can build.
let state,mode,pressure,volume,cutaway,split,part,seconds,rotation,draw,actionTime
function note(text,warn=false){by('message').textContent=text;by('message').classList.toggle('warn',warn)}
function refresh(){
 by('state').textContent=state
 by('twist').textContent=state==='locked'?'Unlock':'Lock'
 by('move').textContent=state==='removed'?'Insert':'Remove'
 by('brew').textContent=mode==='brew'?'Stop brew':'Brew'
 by('steam').textContent=mode==='steam'?'Stop steam':'Steam'
 for(const id of ['brew','steam'])by(id).setAttribute('aria-pressed',mode===id)
 by('cutaway').setAttribute('aria-pressed',cutaway)
 by('amount').textContent=Math.round(split*100)+'%'
 by('isolate').value=part
 side.visible=!cutaway
 for(const [i,[k,a]] of Object.entries(parts).entries()){
  a.visible=!part||k===part
  a.position.copy(vec([[-1,1,-1.6],[1.55,.67,-.41],[3.3,.54,.98],[-1,2,1.39],[-.6,1.3,1.16],[-1.04,.196,1.92],[1.62,.02,1.38],[-1.84,-1.344,2.54],[0,-2.09,-.11]][i])).multiplyScalar(split)
 }
 shade.visible=contact.visible=!part&&!split
 model.position.set(0,-.08,0)
 if(part){
  const box=new T.Box3().setFromObject(parts[part])
  box.getCenter(model.position).negate()
 }
}
function twist(){
 if(mode==='brew')return note('Stop brewing before unlocking.',true)
 if(state==='removed')return note('Insert the portafilter before locking.',true)
 state=state==='locked'?'unlocked':'locked'
 note(state==='locked'?'Portafilter locked. Ready to brew.':'Unlocked. Remove the basket or lock it again.')
 refresh()
}
function move(){
 if(state==='locked')return note('Unlock the portafilter before removal.',true)
 state=state==='removed'?'unlocked':'removed'
 note(state==='removed'?'Basket removed. Insert it to continue.':'Basket seated. Twist to lock before brewing.')
 refresh()
}
function operate(request){
 if(mode===request){mode='idle';note('Stopped.');refresh();return}
 if(request==='brew'){
  if(state!=='locked')return note('Insert and lock the portafilter to brew.',true)
  if(volume>=60)return note('Cup full. Empty the cup before brewing.',true)
 }
 actionTime=seconds;mode=request
 note(mode==='brew'?'Extracting · Follow the turquoise water line.':'Steaming · Follow the amber steam line.')
 refresh()
}
function setCamera(){
 Object.assign(orbit,{x:.232,y:-.666,z:0,zoom:1,base:24.3+split*9})
 if(part){
  const size=new T.Box3().setFromObject(parts[part]).getSize(new T.Vector3())
  orbit.base=Math.max(6.8,2.51*Math.max(size.x+size.z*.42,size.y+size.z*.2))
  if(part==='Gauge')orbit.y=-.176
  if(part==='Drip tray')orbit.x=.63
 }
 fit()
}
function reset(){
 state='locked';mode='idle';pressure=volume=seconds=split=draw=actionTime=0
 rotation=-.666;cutaway=true;part='';by('explode').value=0
 note('Ready to brew. The portafilter is locked.');refresh();setCamera();advance(0)
}
by('twist').onclick=twist;by('move').onclick=move
by('brew').onclick=()=>operate('brew');by('steam').onclick=()=>operate('steam')
by('empty').onclick=()=>{
 if(mode==='brew')mode='idle'
 volume=0;note('Cup emptied.');refresh()
}
by('cutaway').onclick=()=>{
 cutaway=!cutaway
 if(part){part='';setCamera()}
 refresh()
}
by('explode').oninput=e=>{
 split=e.target.value/100
 if(part){part='';setCamera()}
 orbit.base=24.3+split*9;refresh();fit()
}
by('isolate').onchange=e=>{
 part=e.target.value
 split=0;by('explode').value=0
 refresh();setCamera()
}
by('reset').onclick=reset
holder.userData.click=()=>state==='removed'?move():twist()
valve.userData.click=()=>operate('steam')
side.userData.click=()=>by('cutaway').click()
let prev=performance.now()
function advance(dt){
 seconds+=dt
 const smooth=1-Math.exp(-dt*8)
 rotation+=((state==='locked'?-.666:.317)-rotation)*smooth
 draw+=((state==='removed'?1:0)-draw)*smooth
 holder.rotation.y=rotation;holder.position.set(gx-1.15*draw,-.288-.45*draw,gz+2.01*draw)
 valve.rotation.z+=((mode==='steam'?1.81:0)-valve.rotation.z)*smooth
 const demand=mode==='brew'?9.1+.136*Math.sin(seconds*7):mode==='steam'?1.5:0
 pressure+=(demand-pressure)*(1-Math.exp(-dt*3.4))
 needle.rotation.z=(.5-pressure/16)*4.21
 light.emissiveIntensity=mode==='idle'?.32:1.77
 if(mode==='brew'&&seconds-actionTime>.62&&Math.abs(rotation+.666)<.03&&draw<.02){
  volume=Math.min(60,volume+dt*6.8)
  if(volume>=60){mode='idle';note('Cup full. Extraction stopped.');refresh()}
 }
 const level=.264+.818*Math.pow(volume/60,.815)
 fill.visible=volume>0;fill.position.y=level
 fill.scale.x=fill.scale.z=Math.min(.883,.634+.315*Math.sqrt(level-.255))
 for(const a of streams){
  a.visible=mode==='brew'&&seconds-actionTime>.62&&!split&&!part&&draw<.02&&Math.abs(rotation+.666)<.03
  a.scale.y=3.202-level-1.41;a.position.y=-1.41-a.scale.y/2
  a.scale.x=a.scale.z=1+.148*Math.sin(seconds*28+a.position.x)
 }
 routes.forEach(({mode:route,path,g,dots})=>{
  g.visible=mode!=='idle'&&(route==='both'||route===mode)
  if(g.visible)dots.forEach((a,i)=>a.position.copy(path.getPointAt((seconds*.36+i/dots.length)%1)))
 })
 clouds.forEach((a,i)=>{
  a.visible=mode==='steam'
  if(!a.visible)return
  const f=((seconds*.68+i/32)%1)
  a.position.set(2.77+f*(.724+.417*Math.sin(i)),-2.51-1.556*f+f*f*2.668,2.944+1.146*f+.2*f*Math.sin(i*3))
  a.scale.setScalar(.183+f*.977);a.material.opacity=.414*(1-f)
 })
 by('pressure').innerHTML=pressure.toFixed(1)+' <small>bar</small>'
 by('cup').innerHTML=Math.floor(volume)+' <small>ml</small>'
}
function frame(){
 const now=performance.now(),dt=Math.min(.25,(now-prev)/1000)
 prev=now;advance(dt);renderer.render(scene,camera);requestAnimationFrame(frame)
}
window.lab={reset,inspect:()=>({portafilter:state,mode,pressure,volume,cutaway,explode:split,part:part||'All',orbit:{...orbit},streams:streams[0].visible,flow:mode})}
reset();frame()
