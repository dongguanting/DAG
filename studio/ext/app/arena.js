'use strict';
const T=THREE, snow=id===13, vec=(...a)=>new T.Vector3(...a),scene=new T.Scene(),cam=new T.PerspectiveCamera(dag?64:70,16/9,.045,460),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
const size=still?1920:1280;r.setSize(size,size*9/16);let detail=size;
const rand=seed(414),mats={},cube=new T.BoxGeometry(),ell=new T.SphereGeometry(1,18,13),walls=[],runners=[],sites=snow?[[0,6],[-13,-6],[12,-14],[0,18]]:[[0,0],[-14,-10],[14,11]],cold=0x26e3ff,hot=0xff6b26,amber=0xffb514;
function mat(c){if(typeof c==='object')return c;return mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.66})}
function lit(c){return mats['l'+c]??=new T.MeshBasicMaterial({color:c})}
function group(x,y,z,p=scene){let a=new T.Group();p.add(a);a.position.set(x,y,z);return a}
function mesh(geo,c,x,y,z,p=scene){let a=new T.Mesh(geo,mat(c));a.position.set(x,y,z);p.add(a);return a}
function cub(x,y,z,w,h,d,c,p){let a=mesh(cube,c,x,y,z,p);a.scale.set(w,h,d);return a}
function egg(x,y,z,w,h,d,c,p){let a=mesh(ell,c,x,y,z,p);a.scale.set(w,h,d);return a}
function rod(a,b,radius,c,p){let A=vec(...a),B=vec(...b),C=A.clone().lerp(B,.5),o=mesh(new T.CylinderGeometry(radius,radius,A.distanceTo(B),8),c,...C.toArray(),p);o.quaternion.setFromUnitVectors(vec(0,1,0),B.sub(A).normalize());return o}
function ring(x,y,z,R,w,c){let t=mesh(new T.RingGeometry(R-w,R,96),lit(c),x,y,z);t.rotation.x=-PI/2;return t}
function wall(x,z,w,d,h,c){let o=cub(x,h/2,z,w,h,d,c);walls.push({x,z,w,d,h,c,o});return o}
const day=snow?0xa1cbdf:0x32466c;
scene.background=new T.Color(day);scene.fog=new T.FogExp2(day,snow?.011:.017);
const hemi=new T.HemisphereLight(0xe5f5ff,0x9f92a6,snow?1.63:2.15),sun=new T.DirectionalLight(snow?0xffe0b8:0xb4cdff,snow?2.31:1.32);sun.position.set(-21,26,8);scene.add(sun,hemi);
const floorPlane=cub(0,-.14,0,95,.28,95,snow?0xe5f1f6:0x41506a);
const layout=[[-6,12,4,9],[6.5,13.5,5,9],[-8,-2,6,4],[8,-2,5.5,4],[-5,-13,4,7],[5,-14,4,7],[-17,5,5,8],[17,-5,4,7],[-16,-17,7,3],[16,18,8,3],[17,-19,6,3],[-16,17,5,4]];
layout.forEach(([x,z,w,d],i)=>wall(x,z,w,d,snow?3.85:i%4===1?5.5:2.75,snow?0xd8420b:[0x8e3029,0x1f5982,0x206071,0x953321][i%4]));
for(let k of [-1,1]){wall(k*22,0,.35,46,2.2,0x424e61);wall(0,k*22,44,.4,2.2,0x4f5d72)}
if(snow){
 cub(-8,2.3,-27,12,4.6,10,0x7e8289);mesh(new T.IcosahedronGeometry(6.2,2),0xf5f9ff,-8,7,-27);
 cub(9,8,-26,1,16,1,0xbb2026);for(let i=0;i<6;i++)cub(9,3+i*2,-26,1.1,1,1.1,0xffffff);
}else{
 for(let k of [-1,1])cub(k*12,8,-26,1.6,16,2,0xd88514);
 cub(0,16,-26,33,2.2,2.2,0xea9316);
 for(let k of [-1,1])for(let i=0;i<5;i++)cub(k*24,2.65,-20+i*10,3,5.3,9.8,i%2?0x206481:0xaf3620);
}
const beacons=sites.map(([x,z],i)=>{
 const circle=ring(x,.024,z,snow?2.22:4.65,.115,snow?amber:cold);
 let a=group(x,0,z);if(snow){cub(0,.46,0,1.13,.92,.85,0x494551,a);cub(0,1.01,0,1.18,.23,.91,lit(amber),a);cub(0,.51,.443,.62,.32,.04,0x182326,a)}
 return {circle,a}
});
function avatar(i,x,z,side){
 let a=group(x,0,z),b=group(0,0,0,a),coat=side?0xd33e09:0x167f99,body=0x27384a,legs=[],arms=[],trim=lit(side?hot:cold);
 egg(0,1.29,0,.308,.407,.203,coat,b);egg(0,.991,0,.256,.193,.198,body,b);
 egg(0,1.805,0,.189,.225,.198,body,b);egg(0,1.813,-.084,.193,.111,.151,0x101621,b);
 cub(0,1.329,.205,.38,.44,.148,body,b);cub(0,1.49,.292,.339,.048,.029,trim,b);
 for(let d of [-1,1]){
 let thigh=group(d*.143,.946,0,b),shin=group(0,-.416,0,thigh),arm=group(d*.321,1.517,0,b),fore=group(0,-.326,0,arm);
 egg(0,-.21,0,.128,.261,.139,body,thigh);egg(0,-.193,0,.1,.245,.1,body,shin);
 cub(0,-.389,-.041,.185,.148,.303,0x15212b,shin);
 egg(0,-.139,0,.105,.224,.116,coat,arm);egg(0,-.145,0,.087,.208,.093,body,fore);egg(0,-.335,0,.084,.105,.079,0x151829,fore);
 legs.push({thigh,shin});arms.push({arm,fore});
 }
 runners.push({a,b,legs,arms,x,z,ox:x,oz:z,side,phase:i*1.8,heading:side?PI:0,delay:i===0?0:.6*i})
}
avatar(0,-1.72,14.3,0);avatar(1,1.83,12.65,0);
if(!snow){avatar(2,-2.3,-7.5,1);avatar(3,2.5,-9.2,1);avatar(4,.8,-13.3,1)}
const enrich=dag?buildScene():null;
let state,keys={},paused=false,drag,first=true;
function reset(){
 state={x:0,z:18.94,height:0,up:0,tour:false,yaw:0,pitch:-.052,vx:0,vz:0,distance:0,time:0,site:0,progress:0,code:0,wrong:0,blue:0,red:0,cool:0,pulse:0,run:false,over:'',aim:false};
 runners.forEach((o,i)=>{o.x=o.ox;o.z=o.oz;o.phase=i*1.8;o.heading=o.side?PI:0});keys={};drag=null;paused=false;first=true
}
function clear(x,z,pad=.38){return !walls.some(o=>abs(x-o.x)<o.w/2+pad&&abs(z-o.z)<o.d/2+pad)&&abs(x)<21.41&&abs(z)<21.41}
function walk(a,dx,dz){if(clear(a.x+dx,a.z))a.x+=dx;if(clear(a.x,a.z+dz))a.z+=dz}
function vector(s){let [x,z]=sites[s.site];return [x-s.x,z-s.z,hypot(x-s.x,z-s.z)]}
function finish(t){state.over=t;state.run=false;first=true}
function setKey(k,b){
 if(k==='KeyR'&&b){reset();return}
 if(paused||state.over)return;
 if(b&&state.tour){keys={};state.tour=false}
 if(b&&snow&&state.site===3&&vector(state)[2]<2.22&&/^Digit[123]$/.test(k)){
 let s=state;
 if(+k.slice(-1)===[2,1,3][s.code]){
 s.code++;s.wrong=0;notify('lock');if(s.code===3)finish('接力完成')
 }else{s.code=0;s.wrong=.8}
 return
 }
 if(b){state.run=true;if(k==='Space'&&state.height<.001)state.up=5.28}
 keys[k]=b
}
function npc(o,i,dt){
 const s=state,[tx,tz]=sites[snow?i?2:1:s.site],r=1.25+(i%3)*.73,angle=i*2.05+s.time*.56;
 let x=tx+r*cos(angle),z=tz+r*sin(angle);
 if(snow){x=o.ox+11*sin(s.time*.42+i*.3);z=o.oz-11+10*cos(s.time*.42);if(i===0)x=-abs(x);else x=abs(x)}
 let dx=x-o.x,dz=z-o.z,len=hypot(dx,dz),pace=min(len*2.2,3.4+(i%2)*.68);
 if(!snow&&s.time<o.delay)pace=0;
 if(len>.01){
 let rot=atan2(-dx,-dz);
 for(let turn of [0,.46,-.46,.94,-.94,1.45,-1.45,1.95,-1.95]){
 let h=rot+turn;if(clear(o.x-sin(h)*.31,o.z-cos(h)*.31)){walk(o,-sin(h)*pace*dt,-cos(h)*pace*dt);o.heading+=atan2(sin(h-o.heading),cos(h-o.heading))*min(1,10*dt);break}}
 }
 o.phase+=dt*(2+pace*2.5);
}
function step(dt){
 let s=state;if(paused||s.over||!s.run)return;
 s.time=min(60,s.time+dt);
 if(s.tour){
 let t=s.time,reach=snow?2.31:3.44,pan=clamp((t-reach-.9)/3.5,0,1);
 keys={KeyW:t<reach,KeyE:t>reach-.05&&t<reach+1.13};
 s.yaw=(snow?-1.22:PI*1.16)*(.5-.5*cos(pan*PI));
 s.pitch=-.052+.128*sin(PI*pan);
 if(pan>=1){keys={};s.tour=false;s.run=false}
 }
 s.cool=max(0,s.cool-dt);s.pulse=max(0,s.pulse-dt);
 if(!snow)s.site=min(2,floor(s.time/20));
 s.yaw+=((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0))*dt*2;
 s.pitch=clamp(s.pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt,-1.2,1.2);
 let f=(keys.KeyW?1:0)-(keys.KeyS?1:0),u=(keys.KeyD?1:0)-(keys.KeyA?1:0),speed=(keys.ShiftLeft||keys.ShiftRight?8.66:5.39)/max(1,hypot(f,u));
 s.vx=mix(s.vx,speed*(f*sin(s.yaw)+u*cos(s.yaw)),.18);s.vz=mix(s.vz,speed*(-f*cos(s.yaw)+u*sin(s.yaw)),.18);
 walk(s,s.vx*dt,s.vz*dt);s.distance+=hypot(s.vx,s.vz)*dt;
 s.up-=14.2*dt;s.height=max(0,s.height+s.up*dt);if(!s.height)s.up=0;
 runners.forEach((o,i)=>npc(o,i,dt));
 let dist=vector(s)[2];if(snow){
 s.wrong=max(0,s.wrong-dt);s.progress=s.site<3&&dist<2.22&&keys.KeyE?min(1,s.progress+dt/.85):max(0,s.progress-dt*1.6);
 if(s.progress>=1){s.progress=0;s.pulse=.6;notify('lock');s.site++}
 }else{
 let blue=0,red=0;
 for(let o of runners)if(hypot(o.x-sites[s.site][0],o.z-sites[s.site][1])<4.65){if(o.side)red++;else blue++}
 if(dist<4.65){
 blue+=2;if(!s.cool&&keys.KeyE){s.cool=6;s.blue+=4;s.pulse=.55;notify('bonus')}
 }
 s.blue+=dt*blue*.56;s.red+=dt*red*.56;
 }
 if(s.time>=59.99999)finish(snow?'接力超时':int(s.blue)>int(s.red)?'蓝队获胜':int(s.blue)===int(s.red)?'平局':'橙队获胜')
}
function notify(kind){if(dag&&!still)parent.postMessage({sound:kind,id},'*')}
function ui(){
 if(dag)return sportHUD();
 const s=state,t=max(0,60-s.time),[dx,dz,dist]=vector(s),c=snow?'#ffc949':'#54eaff',target=snow?(s.site===3?'HQ':'0'+(s.site+1)):'ABC'[s.site];
 g.save();g.scale(1.5,1.5);
 box(0,0,W,106,lin(0,0,0,106,'#0009','#0000'));box(0,540,W,180,lin(0,540,0,H,'#08101a00','#0609139c'));
 box(584,19,112,53,'#08131bb8',5);label('0'+floor(t/60)+':'+String(floor(t%60)).padStart(2,'0'),640,54,28,'#fff','center','monospace');
 if(!snow){
 for(let d of [-1,1]){let col=d<0?'#4cefff':'#ff8752';box(640+d*127-62,21,124,48,'#0d1524b8',4);box(640+d*127-62,19,124,4,col);
 label((d===-1?'BLU ':'ORG ')+String(int(d===-1?s.blue:s.red)).padStart(2,'0'),640+d*127,54,24,col,'center','Arial')}
 }else label(s.site+' / 3',727,54,27,c);
 g.save();shadowText();label(snow?'SUMMIT    /    3200 M':'DOCK  07    /    3  VS  3',32,47,19,'#fff');g.restore();
 let mark=vec(sites[s.site][0],snow?1.96:2.85,sites[s.site][1]).project(cam),dir=atan2(dx,-dz)-s.yaw;
 let x=clamp((1+mark.x)*640,60,1220),y=clamp((1-mark.y)*360,121,549);
 if(cos(dir)<.05){x=sin(dir)>0?1220:60;y=325}
 if(dist>.99){at(x,y,0,()=>{shadowText();poly([-26,0,0,-26,26,0,0,26],'#101721d6');poly([-26,0,0,-26,26,0,0,26,-26,0],c,2.5);label(target,0,8,23,'#fff','center');label(int(dist)+' m',0,48,18,'white','center')})}
 for(let i=0;i<4;i++)at(640,360,i*PI/2,()=>{line(4,0,12,0,4,'#0007');line(4,0,12,0,2,'#fff')});circle(640,360,1.5,'#fff');
 if(s.progress)arc(640,360,36,6,c,-PI/2,TAU*s.progress-PI/2);
 at(112,595,0,()=>{circle(0,0,86,'#06111eb5');arc(0,0,86,1.4,'#ffffff8c');g.save();g.beginPath();g.arc(0,0,84,0,TAU);g.clip();
 for(let {x,z,w,d} of walls)box((x-w/2)*3,(z-d/2)*3,w*3,d*3,'#a9b6bc75');
 for(let o of runners)circle(o.x*3,o.z*3,3,o.side?'#ff7839':'#12e7ff');
 arc(sites[s.site][0]*3,sites[s.site][1]*3,snow?7:13.9,2,c);
 at(s.x*3,s.z*3,s.yaw,()=>poly([0,-9,6,6,0,3,-6,6],'#fff'));g.restore()});
 let on=dist<(snow?2.22:4.65);
 let desc=snow?(s.site===3?(on?'按顺序输入三个数字':'返回 HQ  ·  解开校验码'):on?'按住 E 同步终端':'抵达 '+target+' 号终端'):(on?(s.cool?'加分冷却 '+s.cool.toFixed(1)+' s':'区域内  ·  E 加分'):'进入 '+target+' 区占点');
 box(478,639,324,48,'#08131cba',7);label(desc,640,671,21,on?c:'white','center');
 label(snow?'CHECKPOINT   '+target:'ZONE   '+target+'    /   '+Math.ceil(min(60-s.time,20-s.time%20))+'s',1240,666,22,c,'right');
 if(snow&&s.site>0){
 let codes=['3','1','2'];let local=s.site===3&&on;
 at(1108,46,0,()=>{for(let i=0;i<3;i++){let x=i*46;box(x,-23,39,42,i<s.code?'#3f957c':'#101622b3',4);
 label(i<s.site?codes[i]:'–',x+19,7,24,i<s.code?'white':c,'center','monospace')}});
 if(local){box(475,557,330,55,'#08131ccc',7);label(s.wrong?'顺序错误 · 从头输入':'将右上角的密码倒序输入',640,593,23,s.wrong?'#ff7040':c,'center')}
 }
 if(s.pulse>0){g.globalAlpha=min(1,s.pulse*3);label(snow?'SYNCED':'+ 4',640,239+s.pulse*55,36,c,'center');g.globalAlpha=1}
 if(s.over||paused){box(0,0,W,H,'#07101ccb');label(s.over||'暂停',640,356,68,c,'center');label(s.over?'R  重新开局':'P  继续',640,419,25,'white','center')}
 g.restore()
}
function shadowText(){g.shadowColor='#000b';g.shadowBlur=7;g.shadowOffsetY=2}
let weather=0;
const composite=dag?optics():null;
function draw(){
 let s=state;let amp=sin(s.distance*1.75)*min(.049,hypot(s.vx,s.vz)*.009);
 cam.position.set(s.x,1.66+s.height+amp,s.z);cam.rotation.set(s.pitch,-s.yaw,amp*.15,'YXZ');cam.updateMatrixWorld();
 beacons.forEach(({circle,a},j)=>{circle.visible=j===s.site; a.visible=!snow||j>=s.site&&(j!==3||s.site===3)});
 runners.forEach((o,j)=>{
 o.a.position.set(o.x,0,o.z);o.a.rotation.y=o.heading;o.b.position.y=abs(sin(o.phase))*.064;o.b.rotation.x=-.123;
 for(let k=0;k<2;k++){let a=o.phase+k*PI;let {thigh,shin}=o.legs[k],{arm,fore}=o.arms[k];thigh.rotation.x=.25+.63*sin(a);shin.rotation.x=-.37-.6*max(0,cos(a));arm.rotation.x=-.44-.64*sin(a);fore.rotation.x=1.07+.13*cos(a)}
 });
 enrich?.(s);if(composite)composite(s);else r.render(scene,cam);g.drawImage(r.domElement,0,0,v.width,v.height);ui();first=false;
 const msg=s.over||((s.tour?'走位演示':s.run?'进行中':s.time?'演示结束，按 W 接管':'准备就绪')+'  ·  '+(snow?s.site+' / 3':'蓝 '+int(s.blue)+'   橙 '+int(s.red)));
 if(msg!==window.reading){parent.postMessage({reading:msg,id,dag},'*');window.reading=msg}
}
reset();let accum=0;
onmessage=e=>{if(e.source!==parent)return;let d=e.data;
 if(d.type==='frame'){
 if((state.run&&!paused)||first){accum+=d.dt;while(accum>=1/60){step(1/60);accum-=1/60}if(!d.hide||first)draw();else first=false}
 parent.postMessage({ack:d.seq,id},'*');return}
 if(d.type==='mouse'){if(d.k==='down'){drag=d;if(state.tour){state.tour=false;keys={}}state.run=!state.over}else if(d.k==='up')drag=null;else if(drag){look(d.x-drag.x,d.y-drag.y);drag=d}}
 if(d.type==='look')look(d.x,d.y);
 if(d.type==='key')setKey(d.key,d.down);
 if(d.type==='refresh')first=true;
 if(d.type==='weather'&&dag){weather=clamp(d.value,0,1);first=true}
 if(d.type==='pause'){paused=d.value;first=true;keys={}}
 if(d.type==='clear'){keys={};drag=null}
 if(d.type==='tour'){reset();state.tour=state.run=true}
 if(d.type==='go'){if(d.i===-1)reset();else if(!state.over){state.run=true;if(state.tour){state.tour=false;keys={}}}}
 if(d.type==='hi'){let target=d.value?1920:1280;if(target!==detail){r.setSize(target,target*9/16);detail=target;first=true}}
};
function look(dx,dy){if(paused||state.over)return;if(state.tour){keys={};state.tour=false}state.yaw+=dx*.0031;state.pitch=clamp(state.pitch-dy*.0028,-1.21,1.21);state.run=true}
draw();window.ready=true;parent.postMessage({ready:true,id,dag},'*');
