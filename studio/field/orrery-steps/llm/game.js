const T=THREE,$=s=>document.getElementById(s),pi=Math.PI,V=(...a)=>new T.Vector3(...a),params=new URLSearchParams(location.search)
const renderer=new T.WebGLRenderer({canvas:$('game'),alpha:true,antialias:true,preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.OrthographicCamera(-10,10,6,-6,.1,100)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const sun=new T.DirectionalLight(0xffe3bd,2.05)
sun.position.set(6,15,9);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.1,far:40});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.025
scene.add(sun,new T.HemisphereLight(0xfff5ec,0xc4a1cc,1.7))
const ivory=0xffe4bb,cream=0xfff4cf,sand=0xd69970,gold=0xe39635,blue=0x20365d,teal=0x347b79,copper=0xb75731,glow='#fff7b4'
let world,water,rotors,hero,legs,scarf,beacon,stars,targets,marks,orb
const mats={},geos={}
function place(p,m,x,y,z){p.add(m);m.position.set(x,y,z);return m}
function group(p,...a){return place(p,new T.Group(),...a)}
function mesh(p,g,c,...a){let m=place(p,new T.Mesh(g,mats[c]??=(typeof c==='string'?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.68,metalness:c===gold?.32:0}))),...a);m.castShadow=typeof c!='string';m.receiveShadow=true;return m}
function box(p,c,x,y,z,w,h,d){let m=mesh(p,geos.box??=new T.BoxGeometry(),c,x,y,z);m.scale.set(w,h,d);return m}
function cyl(p,c,x,y,z,r,h,t=r,n=32){return mesh(p,geos[[r,h,t,n]]??=new T.CylinderGeometry(t,r,h,n),c,x,y,z)}
function ball(p,c,x,y,z,r,h=r){let m=mesh(p,geos.ball??=new T.SphereGeometry(1,20,14),c,x,y,z);m.scale.set(r,h,r);return m}
function ring(p,c,x,y,z,r,d=.035){return mesh(p,geos['r'+[r,d]]??=new T.TorusGeometry(r,d,8,72),c,x,y,z)}
function star(p,x,y,z,r,c){let g=group(p,x,y,z);for(let i=0;i<4;i++){let a=group(g,0,0,0);a.rotation.z=i*pi/2;cyl(a,c,0,r*.46,0,r*.32,r,0,4)}return g}
function tree(p,x,y,z,h){cyl(p,sand,x,y+.16,z,.22,.32,.29);cyl(p,cream,x,y+.31,z,.32,.07);for(let i=0;i<3;i++)cyl(p,[0x19494c,0x21635b,0x38806a][i],x,y+.33+h*(.33+i*.17),z,.27-i*.05,h*.67,.03,8)}
function arch(p,x,y,z,w,h,angle=0){let a=group(p,x,y,z);a.rotation.y=angle
for(let s of [-1,1]){box(a,ivory,s*w/2,h/2,0,.24,h,.28);box(a,cream,s*w/2,h,0,.32,.12,.37)}
for(let i=0;i<13;i++){let t=(i+.5)*pi/13;box(a,i===6?gold:ivory,Math.cos(t)*w/2,h+Math.sin(t)*w/2,0,.144*w,.24,.31).rotation.z=t-pi/2}}
function base(v,r=1.52){let [x,y,z]=v,g=group(world,x,y,z)
cyl(g,0xba8171,0,-4.28,0,r*.65,7.8,r*.59,8)
for(let i=0;i<8;i++){let a=group(g,0,0,0);a.rotation.y=i*pi/4;box(a,ivory,0,-4.2,r*.55,.23,7.5,.2);box(a,blue,0,-3.34,r*.57,.25,4.7,.06)}
for(let [dy,s,c] of [[-.7,.7,sand],[-.55,.76,ivory],[-.42,.81,gold],[-.27,.91,ivory],[-.1,1,cream]])box(g,c,0,dy,0,r*s,.2,r*s)
return g}
function stairs(a,b){let g=group(world,...a);g.rotation.y=Math.atan2(b[0]-a[0],b[2]-a[2]);for(let i=0;i<8;i++){box(g,ivory,0,(i+1)/8-.24,.84+i*.188,1.13,.47,.19);box(g,cream,0,(i+1)/8,.84+i*.188,1.2,.054,.21)}
for(let s of [-1,1])for(let i=0;i<2;i++){box(g,ivory,s*.62,i+.2,.66+i*1.68,.15,.4,.15);ball(g,gold,s*.62,i+.43,.66+i*1.68,.1)}}
function tower(v){let g=base(v,2.65)
for(let i=0;i<8;i++){let a=group(g,0,0,0);a.rotation.y=i*pi/4;arch(a,0,0,1.09,.9,1.54);cyl(a,gold,0,1.55,1.1,.027,.48);if(i%2===1)tree(a,0,0,1.44,1.1)}
for(let [y,r,h,c] of [[2.13,1.29,.23,ivory],[2.25,1.41,.09,gold],[2.4,1.25,.24,teal],[2.55,1.33,.1,cream]])cyl(g,c,0,y,0,r,h)
let dome=group(g,0,2.6,0)
for(let i=0;i<10;i++){let f=t=>1.24*Math.sqrt(1-(t/10)**2);cyl(dome,i%2?blue:0x263f6b,0,.07+i*.14,0,f(i),.142,f(i+1),48)}
for(let i=0;i<12;i++){let a=group(dome,0,0,0);a.rotation.y=i*pi/6;for(let j=0;j<9;j++){let t=(j+.5)*pi/18;box(a,gold,0,1.4*Math.sin(t),1.24*Math.cos(t),.022,.27,.025).rotation.x=-t}}
cyl(g,gold,0,4.25,0,.14,.82,.005);ball(g,gold,0,4.14,0,.17)
beacon=group(g,0,1.22,0);ball(beacon,glow,0,0,0,.55)
orb=group(beacon,0,0,0)
for(let i=0;i<4;i++){let a=ring(orb,gold,0,0,0,1.46+i*.13,.049);a.rotation.set(.25+i*.65,i*.56,.3);ball(a,gold,0,1.46+i*.13,0,.094)}
let halo=ring(beacon,gold,0,0,0,2.05,.065)
for(let i=0;i<48;i++){let t=i*pi/24;box(halo,i%4?gold:glow,2.04*Math.cos(t),2.04*Math.sin(t),0,i%4?.12:.28,.036,.045).rotation.z=t}
g.add(new T.PointLight(0xffaf39,4,4));g.children.at(-1).position.y=1.2}
function garden(){let g=group(world,2.3,-1,-4.6)
for(let i=0;i<4;i++){arch(g,i*1.45-2.175,-7,0,1.45,5.94);tree(g,i*1.45-2.175,-.06,-.48,1.45+(i%3)*.49)}
box(g,ivory,0,-.22,0,6.32,.38,1.35);box(g,0x55c5c3,0,.01,.18,6.32,.09,.63)
for(let s of [-1,1])box(g,cream,0,.06,.18+s*.39,6.32,.21,.15)
for(let i=0;i<8;i++){box(g,0x72c5c7,3.13,-4,.18+(i-3.5)*.079,.09,8,.08);water.push(box(g,'#c5fff7',3.19,-i,.18+(i-3.5)*.079,.015,.3+i*.1,.026))}
for(let [x,z,h] of [[-4.9,1.3,2],[-5.4,2,1.3],[1.5,5.9,1.45]]){let p=base([x,-.4,z],1);tree(p,0,0,0,h)}}
let level,state,historyStack,points,edges,items,clock,motion,angle,ended,focus,next,auto,until,muted=false,audio
function bridge(id){
let p=group(world,...points[id]);rotors[id]=p;cyl(p,teal,0,-4.22,0,.5,7.8,.61,12)
for(let i=0;i<3;i++)cyl(p,i===1?gold:copper,0,-.5+i*.14,0,.63+i*.09,.16)
box(p,copper,0,-.18,0,4.46,.28,1.03)
for(let i=-9;i<=9;i++)box(p,i%2?0xe48c50:0xce7341,i*.232,-.04,0,.22,.085,1)
for(let s of [-1,1])box(p,gold,0,0,s*.5,4.47,.09,.07)
cyl(p,blue,0,.02,0,.49,.06);star(p,0,.09,0,.43,glow).rotation.x=pi/2
ring(p,gold,0,.09,0,.48).rotation.x=pi/2
}
function courier(){hero=group(world,0,0,0);legs=[-1,1].map(s=>box(hero,blue,s*.086,.15,0,.13,.27,.14))
cyl(hero,blue,0,.39,0,.24,.37,.14,12);ball(hero,0x171d3b,0,.72,0,.235);cyl(hero,gold,0,.79,0,.271,.043);ball(hero,blue,0,.8,0,.218,.18);ball(hero,gold,0,1,0,.053)
for(let s of [-1,1])ball(hero,glow,s*.077,.715,.216,.031)
cyl(hero,0xff8c09,0,.555,0,.208,.115)
box(hero,blue,.25,.42,.075,.17,.12,.15);cyl(hero,gold,.34,.34,.12,.013,.25);cyl(hero,glow,.34,.24,.12,.09,.18);for(let y of [.13,.35])cyl(hero,gold,.34,y,.12,.11,.04)
scarf=Array.from({length:9},(_,i)=>box(hero,0xff8305,-.12,.54,-.15-i*.076,.118,.042,.104))}
function init(n){
level=n;ended=false;$('end').hidden=true;motion=null;focus=null;historyStack=[];state={at:'A',view:0,B:0,D:0,got:[]};angle=pi/4
if(world)scene.remove(world)
world=group(scene,0,0,0);water=[];rotors={};stars={};marks={};targets=[]
points={A:[0,0,6],L:[0,1,3],B:[0,1,0],F:[0,1,-3],P:[-3,3.4,0]}
if(n)points.S=[3,1,0]
if(n===2)Object.assign(points,{D:[-3,3.4,-3],K:[-6,3.4,-3],T:[-3,3.4,-6]})
else points.T=[-3,4.4,-3]
items=[['F'],['S'],['S','K']][n]
edges=[['A','L'],['L','B',1],['B','F',1],['B','S',0],...(n===2?[['P','D',1],['D','K',0],['D','T',1]]:[['P','T']])]
for(let [id,v] of Object.entries(points)){
if('BD'.includes(id))bridge(id)
else if(id==='T')tower(v)
else base(v)
let m=ring(world,glow,v[0],v[1]+.07,v[2],.32,.044);m.rotation.x=pi/2;marks[id]=m
let hit=box(world,cream,v[0],v[1]+.32,v[2],'BD'.includes(id)?1.52:1.66,id==='T'?4:1.15,1.62);hit.visible=false;hit.userData.id=id;targets.push(hit)
if(items.includes(id))stars[id]=star(world,v[0],v[1]+.76,v[2],.45,'#ffb11d')
}
stairs(points.A,points.L);if(n<2)stairs(points.P,points.T)
garden();courier();$('chapter').textContent='CHAPTER  '+['I','II','III'][n]+'   /   III';$('nameplate').textContent=['The Sun Gate','Copper Gardens','Twin Meridians'][n]
$('toast').textContent='';sync()}
function sync(){hero.position.set(...points[state.at]);for(let id in rotors)rotors[id].rotation.y=state[id]*pi/2;angle=pi/4+state.view*pi/2;camera();$('cargo').textContent='✦  '+state.got.length+' / '+items.length+'  starlight'}
function camera(){let t=V(0,3.78,0);cam.position.copy(t).add(V(Math.cos(angle),.8/Math.sqrt(2),Math.sin(angle)).multiplyScalar(35));cam.lookAt(t);cam.updateMatrixWorld();beacon.quaternion.copy(cam.quaternion)}
function aligned(){let a=V(...points.F).project(cam),b=V(...points.P).project(cam);return Math.hypot(a.x-b.x,a.y-b.y)<.0001&&b.z<a.z}
function reach(){let set={[state.at]:[]};for(let u of Object.keys(points))for(let [a,b,r] of edges){if(!points[b]||r!=null&&state[['B','D'].includes(a)?a:b]!==r)continue
if(set[a]&&!set[b])set[b]=set[a].concat(b)
if(set[b]&&!set[a])set[a]=set[b].concat(a)}
delete set[state.at];return set}
function say(s){$('toast').textContent=s;until=clock+2800}
function note(f){if(!audio||muted)return;let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.86);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.9)}
function crank(){return level===2&&'PDKT'.includes(state.at)?'D':'B'}
function act(id){
if(ended||motion)return
let path=reach()[id],type=['<','>'].includes(id)?'view':id==='turn'?'turn':'walk'
if(type==='walk'&&!path){note(156);say(advice());return}
historyStack.push(JSON.stringify(state));focus=null;$('toast').textContent=''
motion={type,start:clock,path,d:760,angle,id:crank()}
if(type==='view')state.view+=id==='>'?1:-1
if(type==='turn')state[motion.id]^=1
note(370)}
function advice(){
if(state.at==='F'&&(!level||state.got.includes('S')))return 'Turn the view left to overlap the two moon rings.'
let r=reach(),goal=items.find(k=>!state.got.includes(k))||('ALBS'.includes(state.at)?'F':'T')
if(state.at==='F'&&r.B)return 'Walk back onto the crank.'
if(r[goal])return goal==='F'?'Walk to the far moon ring.':goal==='T'?'Walk to the sun.':'Walk to the golden star.'
if(r[crank()])return 'Walk onto the star crank.'
return 'Turn the copper bridge.'}
function tick(){
if(!motion)return
let m=motion,t=Math.min(1,(clock-m.start)/m.d),f=t*t*(3-2*t)
if(m.type==='walk'){
let a=V(...points[state.at]),b=V(...points[m.path[0]]),d=b.clone().sub(a);hero.rotation.y=Math.atan2(d.x,d.z);hero.position.lerpVectors(a,b,t);hero.position.y+=.075*Math.abs(Math.sin(t*pi*6));legs.forEach((l,i)=>l.rotation.x=(i?1:-1)*.72*Math.sin(t*pi*6))
}else if(m.type==='view')angle=m.angle+(pi/4+state.view*pi/2-m.angle)*f
else rotors[m.id].rotation.y=(1-state[m.id]+(2*state[m.id]-1)*f)*pi/2
if(t<1)return
if(m.type==='walk'){state.at=m.path.shift();if(items.includes(state.at)&&!state.got.includes(state.at)){state.got.push(state.at);note(987)}else note(494)
if(m.path.length){m.start=clock;return}}
motion=null;sync()
if(state.at==='F'&&level&&!state.got.includes('S'))say('Return to the crank for the golden star.')
else if(state.at==='F'&&aligned()){state.at='P';sync();say('The moon rings align.');note(740)}
if(state.at==='T'){if(state.got.length===items.length){motion={type:'win',start:clock,d:1400};note(1175)}else say('Collect all starlight first.')}
next=clock+220}
let route
function reset(){clock=0;auto=params.has('auto');next=0;route=['L','turn','F','>','T','L','turn','B','turn','S','B','turn','F','>','T','L','turn','B','turn','S','B','turn','F','>','turn','D','turn','K','D','turn','T'];init(0)}
function advance(dt){
clock+=dt;if(clock>until)$('toast').textContent=''
if(motion?.type==='win'){let t=(clock-motion.start)/1400;orb.scale.setScalar(1+t*.55);if(t>=1){if(level===2){ended=true;motion=null;$('end').hidden=false}else init(level+1);next=clock+430}}
else tick()
if(auto&&!motion&&!ended&&clock>=next&&route.length)act(route.shift())
}
function resize(){
let w=innerWidth,h=innerHeight,s=Math.max(13.95,18*h/w)
Object.assign(cam,{top:s/2,bottom:-s/2,left:-s*w/h/2,right:s*w/h/2});cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(w,h,false)
let c=$('sky');c.width=w;c.height=h;let ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,0,h)
;['#f3ada0','#ffdbb2','#ffefca','#efc6b6','#9899b8'].forEach((v,i)=>g.addColorStop(i/4,v));ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
let seed=98,rand=()=>((seed=seed*16807%2147483647)/2147483647)
for(let j=0;j<4;j++){
ctx.beginPath();ctx.moveTo(0,h)
for(let i=0;i<=60;i++)ctx.lineTo(i*w/60,h*(.42+.095*j+.074*Math.sin(i*.34+j*2)+rand()*.052))
ctx.lineTo(w,h);let grad=ctx.createLinearGradient(0,h*(.31+j*.095),0,h*(.59+j*.095));grad.addColorStop(0,['#d99484','#c2868a','#957d98','#786f91'][j]);grad.addColorStop(1,'#ffe6cd');ctx.fillStyle=grad;ctx.fill()
for(let i=0;i<190;i++){let x=w*rand(),y=h*(.53+j*.105+rand()*.19),r=h*(.022+rand()*.098);let cg=ctx.createLinearGradient(0,y-r,0,y+r);cg.addColorStop(0,'#fff5debb');cg.addColorStop(1,'#fff2dc00');ctx.fillStyle=cg;ctx.beginPath();ctx.ellipse(x,y,r*2,r,0,0,pi*2);ctx.fill()}}
}
function draw(){camera();let t=clock/1000,r=reach()
for(let [id,m] of Object.entries(marks)){m.visible=!!r[id]||'FP'.includes(id);m.material=mats[focus===id?'#ffb11d':glow];m.scale.setScalar(focus===id?1.52:r[id]?1+.1*Math.sin(t*4):.68)}
for(let [k,s] of Object.entries(stars)){s.visible=!state.got.includes(k);s.quaternion.copy(cam.quaternion);s.rotation.z+=t;s.position.y=points[k][1]+.8+.09*Math.sin(t*4)}
water.forEach((m,i)=>m.position.y=-((t*3+i*2.71)%8))
scarf.forEach((m,i)=>m.position.y=.54+Math.sin(t*6-i*.6)*i*.011)
orb.rotation.y=t*.25;orb.rotation.x=t*.1
$('turn').textContent='✧　Turn bridge'
renderer.render(scene,cam)}
function step(ms){while(ms>0){let d=Math.min(16,ms);advance(d);ms-=d}draw()}
function input(){auto=false;if(!audio&&window.AudioContext)audio=new AudioContext()}
function control(k){input()
if(k==='mute'){muted=!muted;$('mute').textContent=muted?'×':'♫';note(523);return}
if(ended)return
if(k==='undo'){if(historyStack.length){motion=null;state=JSON.parse(historyStack.pop());sync();orb.scale.setScalar(1);focus=null}return}
if(k==='restart')return init(level)
if(k==='hint')return say(advice())
if(k==='left'||k==='right')return act(k==='left'?'>':'<')
if(k==='cycle'){let a=Object.keys(reach());focus=a[(a.indexOf(focus)+1)%a.length];return}
if(k==='enter')return act(focus||Object.keys(reach())[0])
act(k)}
for(let k of ['hint','undo','restart','mute','left','right','turn'])$(k).onclick=()=>control(k)
$('again').onclick=()=>{reset();auto=false}
onkeydown=e=>{let k=({q:'left',e:'right',arrowleft:'left',arrowright:'right',arrowup:'cycle',arrowdown:'cycle',enter:'enter',' ':'turn',u:'undo',r:'restart',h:'hint',m:'mute'})[e.key.toLowerCase()];if(k){e.preventDefault();control(k)}}
$('game').onpointerdown=e=>{input();let ray=new T.Raycaster();ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
let hits=ray.intersectObjects(targets,false).map(h=>h.object.userData.id),id=hits[0]
if(id==='P'&&aligned()&&reach().F)id='F'
if(id==='B'||id==='D'){if(!reach()[id]&&id===crank())return act('turn')}
act(id)}
onresize=resize;resize();reset();draw()
window.lab={inspect:()=>({level:level+1,...state,ended,clock,aligned:aligned(),reachable:Object.keys(reach()),motion:motion?.type||null,auto}),step,reset:()=>{reset();draw()}}
if(!params.has('manual')){let last=performance.now();function loop(now){step(Math.min(70,now-last));last=now;requestAnimationFrame(loop)}requestAnimationFrame(loop)}
