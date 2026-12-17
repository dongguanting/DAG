'use strict'
const T=THREE,V=T.Vector3,scene=new T.Scene(),camera=new T.PerspectiveCamera(71,1,.04,145),renderer=new T.WebGLRenderer({antialias:true}),$=id=>document.getElementById(id),query=new URLSearchParams(location.search),manual=query.has('manual'),auto=query.has('auto')
document.body.append(renderer.domElement)
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
resize();onresize=resize
const cyan=0x28faff,coral=0xff533c,team=[cyan,coral],dark=0x172639,steel=0x52647a,yellow=0xe7ab36,white=0xdafaff,pi=Math.PI
let seed=125,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
function group(parent,...p){return add(parent,new T.Group(),...p)}
const mats=new Map(),cube=new T.BoxGeometry(),batch=group(scene)
function mat(c,lit=false){
 if(typeof c==='object')return c
 const k=c+':'+lit
 if(!mats.has(k))mats.set(k,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.54,metalness:.2}))
 return mats.get(k)
}
function box(x,y,z,w,h,d,c,p=batch,lit=false){const o=add(p,new T.Mesh(cube,mat(c,lit)),x,y,z);o.scale.set(w,h,d);return o}
function beam(a,b,r,c,p=batch,lit=false){let v=new V(...a),u=new V(...b),m=v.clone().lerp(u,.5),o=box(...m.toArray(),r,r,v.distanceTo(u),c,p,lit);o.lookAt(u);return o}
function canvas(w,h,draw){let a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h);return new T.CanvasTexture(a)}
function radial(color){return canvas(128,128,g=>{let f=g.createRadialGradient(64,64,0,64,64,64);f.addColorStop(0,color);f.addColorStop(.32,color+'77');f.addColorStop(1,color+'00');g.fillStyle=f;g.fillRect(0,0,128,128)})}
let flare=radial('#ffffff'),shade=radial('#000000')
function glow(x,y,z,r,c,p=scene){let o=add(p,new T.Sprite(new T.SpriteMaterial({map:flare,color:c,opacity:.65,blending:T.AdditiveBlending,depthWrite:false})),x,y,z);o.scale.set(r,r,1);return o}
function shadow(x,y,z,w,d,p=scene){let o=add(p,new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:.86})),x,y+.014,z);o.rotation.x=-pi/2}
function sign(s,x,y,z,w,h,c,bg,p=scene){
 let tex=canvas(512,256,(g,W,H)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}g.fillStyle='white';g.textAlign='center';g.font='900 230px Arial';g.fillText(s,256,211,490)})
 return add(p,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,color:c,transparent:true,depthWrite:false})),x,y,z)
}
scene.fog=new T.FogExp2(0x8495ac,.019)
scene.background=new T.Color(0x8395af)
add(scene,new T.HemisphereLight(0xd4eaff,0x8d8ba1,1.22))
add(scene,new T.DirectionalLight(0xc2d8ff,1.35),-20,26,8)
let sky=canvas(1024,512,(g,w,h)=>{
 for(let n=4;n<=256;n*=2){let t=document.createElement('canvas');t.width=n;t.height=n/2;let a=t.getContext('2d');for(let i=0;i<n*n/2;i++){let v=rand()*255;a.fillStyle='rgb('+v+','+v+','+v+')';a.fillRect(i%n,i/n|0,1,1)}g.globalAlpha=n===4?1:.37*Math.pow(4/n,.3);g.drawImage(t,0,0,w,h)}
 let a=g.getImageData(0,0,w,h);for(let i=0;i<w*h;i++){let v=(a.data[i*4]-120)*1.25+65+Math.max(0,i/w-188)*.85;for(let j=0;j<3;j++)a.data[i*4+j]=v+j*17}g.putImageData(a,0,0)
})
add(scene,new T.Mesh(new T.SphereGeometry(105,48,24),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false})))
const blocks=[],pads=[{x:-7,z:-5,name:'A'},{x:9,z:-5,name:'B'}]
function floor(x,z){
 if(z>=12)return Math.max(0,5.5-Math.max(0,Math.abs(x)-2.6)*.56)
 if(Math.abs(x)<=2.6&&z>=-3)return 2+Math.max(0,z-2)*.35
 return Math.min(2,Math.max(0,(2-z)*.4))
}
function slab(x,z,w,d,a,b,c){let o=box(x,(a+b)/2-.15,z,w,.3,Math.hypot(d,b-a),c);o.rotation.x=-Math.atan2(b-a,d)}
box(0,-.25,0,46,.5,40,0x44556a)
slab(0,-8,44,10,2,2,0x706966);slab(0,-.5,44,5,2,0,steel)
slab(0,-.5,5.2,5,2,2,steel);slab(0,7,5.2,10,2,5.5,steel)
box(0,2.75,15,5.2,5.5,6,steel)
for(let s of [-1,1]){
 let o=box(s*7.51,2.6,15,11.26,.3,6,steel);o.rotation.z=-s*Math.atan(.56)
 for(let z=-3;z<=12;z+=1.5){let y=floor(0,z);box(s*2.54,y+.48,z,.095,1,.095,dark)
 if(z<12)for(let h of [.44,.98])beam([s*2.54,y+h,z],[s*2.54,floor(0,z+1.5)+h,z+1.5],.085,h>.5?yellow:dark)}
 for(let z=-2.9;z<12;z+=.4){let y=floor(0,z);box(s*2.34,y+.018,z,.28,.036,.25,yellow);box(s*1.96,y+.022,z,.06,.04,.41,white)}
}
for(let z=-3;z<12;z+=.2)box(0,floor(0,z)+.015,z,3.8,.035,.045,0x283748)
for(let x=-21;x<22;x+=3)box(x,2.004,-8,.024,.014,10,dark)
for(let z=-12;z<=-3;z+=3)box(0,2.004,z,44,.014,.025,dark)
function cover(x,y,z,w,h,d,c){
 blocks.push({x,z,w:w/2,d:d/2,y:y+h});box(x,y+h/2,z,w,h,d,c);shadow(x,y,z,w*2,d*2)
 for(let i of [-1,1]){box(x+i*(w/2-.08),y+h/2,z,.16,h+.05,d+.08,dark);box(x,y+h/2+i*(h/2-.07),z,w,.14,d+.1,dark)}
 for(let i=-w/2+.22;i<w/2-.15;i+=.24)box(x+i,y+h/2,z,.095,h-.25,d+.075,c)
 for(let s of [-1,1])for(let j=-d/2+.22;j<d/2;j+=.24)box(x+s*w/2,y+h/2,z+j,.08,h-.25,.1,c)
 box(x-w*.29,y+h-.32,z+d/2+.05,.54,.2,.04,yellow)
}
for(let i=0;i<5;i++)for(let j=0;j<6;j++){
 let x=-13-i*4.5,z=-19+j*7.5;if(x>-19&&z>-4&&z<6)continue
 cover(x,z<-3?2:0,z,3.4,rand()>.56&&x<-17?5:2.5,6.1,[0x24518a,0x304a74,0x1665a1][j%3])
}
for(let s of [-1,1]){
 cover(s*6,0,6,3.6,2.4,3,0x275d94);cover(s*12,0,4,3.6,1.55,3,0x38689c)
 cover(s*4,2,-8,2.6,1.65,2,0x635d51);cover(s*12.5,2,-6,2.5,2.1,2,0x8b633d)
 for(let z=0;z<=17;z+=6)cover(s*20,0,z,3,4,5.8,0x244474)
}
// Breakwater, service bays and lattice cranes
for(let x=-11;x<19;x+=5){
 box(x,6,-12,5,10,.5,0x564941)
 for(let i=-2.45;i<2.5;i+=.2)box(x+i,8,-11.72,.08,6,.1,0x493c37)
 box(x-2.45,6,-11.5,.28,10,.52,dark)
 box(x,3.6,-11.56,3,3.2,.26,dark)
 for(let i=0;i<13;i++)box(x,2.1+i*.225,-11.37,2.7,.2,.14,0x6a6260)
 box(x,8.7,-11,2,.1,.32,0xffe7ad,batch,true);glow(x,8.6,-10.75,4,0xff993e)
 add(scene,new T.PointLight(0xff9a46,4,10,1.4),x,6.1,-9.8)
 for(let i=0;i<5;i++)box(x-2.42,2.3+.41*i,-11.21,.29,.21,.1,yellow)
}
box(1.5,6,-11,30,.32,1.8,dark);box(1.5,7,-10.25,30,.09,.09,yellow)
for(let x=-13;x<17;x++)box(x,6.5,-10.25,.07,1,.07,dark)
box(1.5,11,-10.8,30,.42,3.5,dark)
sign('RELAY  //  07',1.5,7.88,-10.9,5,1.1,white,'#222d38')
for(let x of [-26,-38,30]){
 for(let s of [-1,1])beam([x+s*4,0,-22],[x+s,18,-22],.56,0xb76832)
 for(let h of [15,17])box(x,h,-22,34,.34,.4,0xb76832)
 for(let i=-17;i<17;i+=2)beam([x+i,15,-22],[x+i+1.9,17,-22],.16,dark)
 box(x,19,-22,1,6,.9,dark);beam([x,22,-22],[x+15,17,-22],.1,dark);beam([x,22,-22],[x-15,17,-22],.1,dark)
 glow(x,22,-22,2,coral)
}
for(let i=0;i<65;i++)box(rand()*110-55,0,-39-rand()*18,4,rand()*23,6,steel)
for(let [i,p] of pads.entries()){
 let {x,z,name}=p,c=team[i]
 box(x,2.07,z,3,.14,3,dark)
 for(let s of [-1,1]){box(x+s*1.38,2.16,z,.08,.06,2.85,c,batch,true);box(x,2.16,z+s*1.38,2.85,.06,.08,c,batch,true)}
 add(scene,new T.PointLight(c,4,5,1),x,3,z)
 glow(x,3.44,z,5,c);sign(name,x,3.64,z,3.7,2.65,0xffffff)
 p.ring=add(scene,new T.Mesh(new T.TorusGeometry(.93,.046,8,48),mat(c,true)),x,2.42,z);p.ring.rotation.x=pi/2
}
for(let s of [-1,1]){
 for(let i=0;i<9;i++)box(s*(3.2+.61*i),2.02,-3.24,.3,.022,.24,yellow).rotation.y=-.44
 for(let i=0;i<10;i++)box(s*8.8,.012,2.5+i*.94,.11,.02,.61,white)
 for(let x of [3,9,15])box(s*x,.01,9,5.8,.02,.08,yellow)
 
}
// Instance static structures
for(let m of new Set(batch.children.map(o=>o.material))){
 let list=batch.children.filter(o=>o.material===m),mesh=new T.InstancedMesh(cube,m,list.length)
 list.forEach((o,i)=>{o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.frustumCulled=false;scene.add(mesh)
}
scene.remove(batch)
const rain=[]
for(let i=0;i<900;i++){let x=rand()*40-20,y=rand()*22,z=rand()*26-10;rain.push(x,y,z,x+.035,y-.28,z)}
let drops=add(scene,new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(rain,3)),new T.LineBasicMaterial({color:white,transparent:true,opacity:.24})))
function avatar(c){
 let a=group(scene);shadow(0,0,0,2.2,1.6,a)
 let part=(x,y,z,w,h,d,b,l=false)=>box(x,y,z,w,h,d,b,a,l)
 part(0,.97,0,.55,.68,.39,dark);part(0,1.18,0,.7,.32,.46,c)
 part(0,1.6,0,.52,.49,.53,dark);part(0,1.62,0,.57,.18,.55,c,true)
 part(0,1.87,0,.45,.08,.38,c);part(0,1,-.22,.14,.29,.1,white,true)
 a.legs=[]
 for(let s of [-1,1]){
 let leg=group(a,s*.18,.73,0);a.legs.push(leg)
 box(0,-.35,0,.23,.7,.27,dark,leg);box(0,-.45,0,.25,.17,.3,c,leg,true)
 part(s*.42,1.2,0,.2,.27,.36,c,true);part(s*.42,1,-.18,.19,.21,.51,dark);part(s*.42,1,-.46,.2,.17,.12,c,true)
 }
 glow(0,1.6,0,1.5,c,a);return a
}
scene.add(camera)
const glove=group(camera,.34,-.31,-.55)
glove.rotation.set(.35,-.33,-.23)
box(0,-.03,.18,.2,.14,.46,dark,glove)
for(let i=0;i<3;i++)box(0,0,.155+i*.085,.22,.13,.07,i===1?cyan:steel,glove,i===1)
for(let i=-2;i<3;i++){let f=group(glove,i*.046,.045,-.025+Math.abs(i)*.025);f.rotation.y=-i*.15;box(0,0,-.065,.04,.05,.135,dark,f);box(0,.012,-.135,.039,.05,.045,cyan,f,true)}
let orb=add(glove,new T.Mesh(new T.IcosahedronGeometry(.048),mat(white,true)),0,.142,-.055)
glow(0,.142,-.055,.32,cyan,glove)
for(let s of [-1,1])add(glove,new T.Mesh(new T.TorusGeometry(.081,.003,5,36),mat(cyan,true)),0,.142,-.055).rotation.x=s*.97
const solid=blocks.filter(o=>Math.abs(o.x)<20&&Math.abs(o.z)<20)
function free(x,z){return Math.abs(x)<16&&z>-11&&z<17&&!solid.some(b=>Math.abs(x-b.x)<b.w+.36&&Math.abs(z-b.z)<b.d+.36)}
function moveable(x,z,X,Z){return free(X,Z)&&floor(X,Z)-floor(x,z)<.36}
function clear(a,b){
 let d=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*3)
 for(let i=1;i<d;i++){let u=i/d,x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u,y=a.y+1.5+(b.y-a.y-.4)*u
 if(y<floor(x,z)||solid.some(k=>y<k.y&&Math.abs(x-k.x)<k.w&&Math.abs(z-k.z)<k.d))return false}
 return true
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const routes=new Map()
function field(t){
 let key=t.x+','+t.z
 if(routes.has(key))return routes.get(key)
 let q=[t],path=new Map([[key,t]])
 for(let p of q)for(let [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
 let x=p.x+dx,z=p.z+dz,k=x+','+z
 if(path.has(k)||!free(x,z)||floor(p.x,p.z)-floor(x,z)>.61)continue
 path.set(k,p);q.push({x,z})
 }
 routes.set(key,path);return path
}
let pilots=Array.from({length:8},(_,i)=>({id:i,team:i>>2,model:avatar(team[i>>2])})),player=pilots[0],score,attack,round,objective,timer,phase,winner,elapsed,rest,reason,yaw,pitch,flash,carry,keys={},shots=[]
function spawn(a){
 let [x,z]=[[0,12.6],[-3,-2],[4,1],[-9,1],[-6,-8],[6,-6],[1,-6],[11,-8]][a.id]
 Object.assign(a,{x,z,y:floor(x,z),hp:3,cd:.55+rand(),out:0,link:0,goal:null})
 if(!a.id){yaw=.195;pitch=-.307}
}
function start(){
 reason=null;for(let s of shots)scene.remove(s.ray);shots=[]
 attack=(round-1)%2;objective=null;timer=48;phase='play';winner=null;flash=0;pilots.forEach(spawn)
}
function reset(){seed=216;carry=elapsed=0;score=[0,0];round=1;start()}
function finish(t,r){winner=t;reason=r;phase=++score[t]>=5?'match':'round';rest=3}
function walk(a,x,z,v){
 let k=v/(Math.hypot(x,z)||1),X=a.x+x*k,Z=a.z+z*k
 if(moveable(a.x,a.z,X,a.z))a.x=X
 if(moveable(a.x,a.z,a.x,Z))a.z=Z
 a.y=floor(a.x,a.z)
}
function seek(a,t,dt){
 if(dist(a,t)<.65)return
 let map=field(t),x=Math.round(a.x),z=Math.round(a.z),p=map.get(x+','+z)||t
 if(p.x===x&&Math.abs(a.x-x)>.31||p.z===z&&Math.abs(a.z-z)>.31)p={x,z}
 walk(a,p.x-a.x,p.z-a.z,dt*3.35)
}
function fire(a,target){
 a.cd=a===player&&!auto?.21:.58+rand()*.42
 let f=[a.x,a.y+1.14,a.z],b=target?[target.x,target.y+1.2,target.z]:new V(0,0,-23).applyEuler(new T.Euler(pitch,yaw,0,'YXZ')).add(new V(a.x,a.y+1.6,a.z)).toArray()
 if(a===player)f=new V(.29,-.17,-.53).applyEuler(new T.Euler(pitch,yaw,0,'YXZ')).add(new V(a.x,a.y+1.6,a.z)).toArray()
 let ray=beam(f,b,.038,team[a.team],scene,true);shots.push({ray,until:elapsed+.115})
 if(target){if(target===player)flash=.25;if(--target.hp<=0){target.out=3.5;target.link=0}}
}
function tick(dt){
 elapsed+=dt;flash-=dt
 while(shots.length&&shots[0].until<=elapsed)scene.remove(shots.shift().ray)
 if(phase!=='play'){if(phase==='round'&&(rest-=dt)<=0){round++;start()}return}
 timer-=dt
 if(timer<=0){finish(objective?attack:1-attack,objective?'Relay complete':'Time expired');return}
 for(let a of pilots){
 if(a.out>0){if((a.out-=dt)<=0)spawn(a);continue}
 a.cd-=dt
 let bot=a!==player||auto,atk=a.team===attack,n=a.id%4
 let site=objective||pads[(Math.floor((round-1)/2)+(n===3?1:0))%2]
 if(bot){
 let dest=site
 if(!atk&&!objective)dest={x:(n%2?9:-7)+(n<2?1:-1),z:-6}
 if(objective&&atk&&n)dest={x:site.x+(n===1?-2:2),z:n===3?-3:-5}
 seek(a,dest,dt)
 }else{
 let x=+!!keys.KeyD-!!keys.KeyA,z=+!!keys.KeyS-!!keys.KeyW
 walk(a,x*Math.cos(yaw)+z*Math.sin(yaw),z*Math.cos(yaw)-x*Math.sin(yaw),dt*4.9)
 site=objective||pads.find(p=>dist(a,p)<2)
 }
 let enemies=pilots.filter(e=>e.team!==a.team&&!e.out).sort((u,v)=>dist(a,u)-dist(a,v))
 if(bot){
 let e=enemies.find(e=>dist(a,e)<17&&clear(a,e))
 let t=e||site;a.model.rotation.y=Math.atan2(a.x-t.x,a.z-t.z)
 if(a===player){yaw=a.model.rotation.y;pitch=Math.atan2((e?e.y:2)-a.y-.36,dist(a,t))}
 if(e&&a.cd<=0){if(rand()<.54)fire(a,e);else a.cd=.45}
 }else if(keys.fire&&a.cd<=0){
 let dir=new V(0,0,-1).applyEuler(new T.Euler(pitch,yaw,0,'YXZ'))
 fire(a,enemies.find(e=>{let v=new V(e.x-a.x,e.y+1-a.y-1.6,e.z-a.z);return v.dot(dir)>0&&v.cross(dir).length()<.78&&clear(a,e)}))
 }
 if((bot||keys.KeyE)&&site&&dist(a,site)<1.95&&atk===!objective){
 a.link+=dt
 if(a.link>=1.65){if(objective){finish(a.team,'Beacon disabled');return}
 objective=site;timer=15;pilots.forEach(p=>p.link=0)}
 }else a.link=0
 }
}
function draw(){
 for(let s of shots)if(s.until<=elapsed)scene.remove(s.ray)
 shots=shots.filter(s=>s.until>elapsed)
 for(let a of pilots){
 a.model.position.set(a.x,a.y,a.z);a.model.visible=!a.out&&a!==player
 a.model.legs.forEach((l,i)=>l.rotation.x=Math.sin(elapsed*10+a.id+i*pi)*.24)
 }
 drops.position.y=-elapsed*8%7;orb.rotation.y=elapsed
 for(let p of pads)p.ring.position.y=2.4+.13*Math.sin(elapsed*3)+(objective===p?.4:0)
 camera.position.set(player.x,player.y+1.6,player.z);camera.rotation.set(pitch,yaw,0,'YXZ')
 glove.position.y=-.31+Math.sin(elapsed*3)*.006+Math.max(0,player.cd-.13)*.06
 $('left').textContent='GH  /  07　 '+(player.z<-3?'SERVICE HALL':player.y>=2?'SKYBRIDGE':'BLUE YARD')
 $('cyan').textContent=score[0];$('red').textContent=score[1]
 $('time').textContent='00:'+String(Math.max(0,Math.ceil(timer))).padStart(2,'0')
 $('mission').textContent='R'+String(round).padStart(2,'0')+'　 '+(objective?(attack?'DISABLE ':'HOLD ')+objective.name:(attack?'DEFEND A + B':'LINK A OR B'))
 $('energy').textContent='◈　'+('▰ '.repeat(Math.max(0,player.hp)))+'▱ '.repeat(3-player.hp)
 $('action').textContent=player.out?'RECONNECT　'+Math.ceil(player.out):pads.some(p=>dist(p,player)<2&&(!attack&&!objective||attack&&objective===p))?'HOLD E　'+Math.floor(player.link/1.65*100)+'%':''
 $('hud').style.boxShadow=flash>0?'inset 0 0 95px #ff432ba0':'inset 0 0 100px #05132644'
 $('end').innerHTML=phase==='play'?'':(winner?'CORAL':'CYAN')+'　'+(phase==='match'?'WINS THE MATCH':'TAKES THE ROUND')+'<small>'+reason+'　'+(phase==='match'?'R TO RESET':'SWITCHING SIDES')+'</small>'
 renderer.render(scene,camera)
}
function step(ms){carry+=ms*60;while(carry>=1000){tick(1/60);carry-=1000}draw()}
function inspect(){let ps=pilots.map(({model,...p})=>p);return {player:ps[0],pilots:ps,round,score:[...score],roles:{attack},objective:objective?.name||null,phase,winner,timer,reason}}
window.lab={step,inspect,reset(){reset();draw()}}
onkeydown=e=>{keys[e.code]=true;if(e.code==='KeyR')lab.reset()}
onkeyup=e=>keys[e.code]=false
onblur=()=>keys={}
onmousedown=e=>{if(!document.pointerLockElement)renderer.domElement.requestPointerLock();if(!e.button)keys.fire=true}
onmouseup=()=>keys.fire=false
onmousemove=e=>{if(document.pointerLockElement||e.buttons){yaw-=e.movementX*.0024;pitch=Math.max(-1.47,Math.min(1.47,pitch-e.movementY*.0024))}}
lab.reset()
let last=performance.now()
function frame(now){step(Math.min(100,now-last));last=now;requestAnimationFrame(frame)}
if(!manual)requestAnimationFrame(frame)
