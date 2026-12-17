'use strict';
const $=id=>document.getElementById(id),still=new URLSearchParams(location.search).get('render')==='1';
if(still)document.body.className='still';
const T=THREE, scene=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,1,2000);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true}),canvas=renderer.domElement;
document.body.prepend(canvas);
if(T.SRGBColorSpace) renderer.outputColorSpace=T.SRGBColorSpace;else renderer.outputEncoding=T.sRGBEncoding;
const pitch=19.05, aperture=14, deg=Math.PI/180;
function layout(big){
 const keys=[],cols=big?16:15,rows=big?6.23:5;
 function row(index,spec,last){
   let x=-cols/2;
   if(big&&last)spec.push(last);
   for(const token of spec){
    let [label,u=1]=typeof token==='string'?[token]:token;
    keys.push({label,w:u*pitch,x:(x+u/2)*pitch,z:(index+.5-rows/2+(big ? 1.23 : 0))*pitch});
    x+=u;
   }
   if(Math.abs(x-cols/2)>1e-6)throw Error('Width mismatch '+index);
 }
 if(big)row(-1.23,['Esc',...Array.from({length:12},(_,n)=>'F'+(n+1)),'Prt','Del','Home']);
 row(0,[big?'`':'Esc',...'1234567890-=',['Back',2]],'PgUp');
 row(1,[['Tab',1.5],...'QWERTYUIOP[]',['\\',1.5]],'PgDn');
 row(2,[['Caps',1.75],..."ASDFGHJKL;'",['Enter',2.25]],'End');
 row(3,[['Shift',2.25],...'ZXCVBNM,./',['Shift',big?1.75:2.75],...(big?['↑']:[])],'Ins');
 row(4,[['Ctrl',1.25],['Win',1.25],['Alt',1.25],['',6.25],...(big?['Alt','Fn','Ctrl','←','↓','→']:['Alt','Fn','Menu','Ctrl'].map(k=>[k,1.25]))]);
 return {keys,W:cols*pitch+12,D:rows*pitch+12};
}
function texture(w,h,paint,srgb=true){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));
 const t=new T.CanvasTexture(c);
 if(srgb){if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;else t.encoding=T.sRGBEncoding}
 t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
let seed=404;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const brush=texture(1024,1024,c=>{
 c.fillStyle='#dbdbdb';c.fillRect(0,0,1024,1024);
 for(let i=0;i<65000;i++){
 c.fillStyle=random()<.5?'#ffffff60':'#55555525';
 c.fillRect(random()*1100-76,random()*1024,random()*80,1)}
});
brush.wrapS=brush.wrapT=T.RepeatWrapping;brush.repeat.set(.006,.015);
const material=(color,metalness=0,roughness=.55,opt={})=>new T.MeshStandardMaterial({color,metalness,roughness,...opt});
const alloy=material(0x707678,.52,.36,{map:brush}),sheet=material(0x959791,.49,.38,{map:brush}),gold=material(0xe2b576,.39),black=material(0x1e2527),edge=material(0xb8b8ab,.52);
function mesh(parent,name,geo,mat,x=0,y=0,z=0){
 const o=new T.Mesh(geo,mat);o.name=name;o.position.set(x,y,z);parent.add(o);return o;
}
function rect(w,d,r,x=0,y=0,hole=false){
 const s=hole?new T.Path():new T.Shape(),l=x-w/2,a=x+w/2,b=y-d/2,t=y+d/2;
 s.moveTo(l+r,b);s.lineTo(a-r,b);s.quadraticCurveTo(a,b,a,b+r);s.lineTo(a,t-r);s.quadraticCurveTo(a,t,a-r,t);
 s.lineTo(l+r,t);s.quadraticCurveTo(l,t,l,t-r);s.lineTo(l,b+r);s.quadraticCurveTo(l,b,l+r,b);return s;
}
function extrude(shape,h,b){
 const geo=new T.ExtrudeGeometry(shape,{depth:h-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:4});
 geo.rotateX(-Math.PI/2);geo.translate(0,b,0);
 // World-scale mapping keeps the grain continuous across the long edges.
 const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,Math.abs(n.getX(i))>.8?p.getZ(i):p.getX(i),Math.abs(n.getY(i))>.65?p.getZ(i):p.getY(i));
 return geo;
}
// Long studio cards reflected in the anodized perimeter.
const studio=texture(1024,512,c=>{
 c.fillStyle='#393b41';c.fillRect(0,0,1024,512);
 for(const [x,y,w,h] of [[0,40,1024,140],[65,180,96,142],[420,200,335,45],[815,200,144,120]]){
 c.fillStyle='#fff';c.fillRect(x,y,w,h)}
});
studio.mapping=T.EquirectangularReflectionMapping;scene.environment=studio;
const paints=[
 ['#eeeae1','#43505b','#ed5825',0x49515a,0xc0bcb2],
 ['#34373c','#202329','#efaa3c',0x303438,0x858890],
 ['#d5e1de','#254e4e','#d6dd76',0x315450,0xadbfba]
];
let finish=0;
const caps=new Map(),profiles=new Map();
function keycap(group,k,i){
 const {label,w,x,z}=k;
 const tone=/^(Enter|Esc)$/.test(label)?2:/^(Tab|Caps|Shift|Back|Ctrl|Alt|Win|Fn|Menu|Prt|Del|Home|End|PgUp|PgDn|Ins|F[5678]|[←↑→↓])$/.test(label)?1:0;
 const id=[label,w,finish].join('/');
 if(!caps.has(id)){
 const map=texture(w>50?1024:256,256,c=>{
 c.fillStyle=paints[finish][tone];c.fillRect(0,0,c.canvas.width,256);
 c.scale(c.canvas.width/w,256/pitch);
 c.fillStyle=tone===1||(!tone&&finish===1)||tone===2&&!finish?'#ffffff':'#161c22';
 c.textAlign='center';c.textBaseline='middle';
 const print=(l,x,y,size)=>{c.font='bold '+size+'px Arial';c.fillText(l,x,y,w-6)};
 const alt=label&&'~!@#$%^&*()_+{}|:"<>?'['`1234567890-=[]\\;\',./'.indexOf(label)];
 if(alt){print(alt,w/2,6.6,3.8);print(label,w/2,12,4.1)}
 else if(label)print(label,w/2,9.35,label.length>=4?3.9:label.length>=2?4.45:6);
 else{for(let j=-1;j<=1;j++)c.fillRect(w/2+j*2-.45,8,.9,3)}
 });
 caps.set(id,material(0xffffff,0,.58,{map,vertexColors:true,envMapIntensity:.24}));
 }
 if(!profiles.has(w)){
 const v=[],uv=[],color=[],idx=[],N=28;
 const rings=[[0,.75,.95,.16],[.28,.47,1.1,.22],[.67,.46,1.12,.32],[7.9,2.18,1.62,.68],[8.52,2.31,1.61,.77],[8.92,2.56,1.55,.89],[9.15,2.9,1.4,.98],[9.21,3.22,1.3,1],[9.21,4,1.2,.99],[9.21,6,1,.95]];
 for(const [j,[y,inset,r,tint]] of rings.entries()){
   for(let a=0;a<4;a++)for(let b=0;b<=6;b++){
    const angle=(a+b/6)*Math.PI/2,px=(a===0||a===3?1:-1)*(w/2-inset-r)+r*Math.cos(angle),
    pz=(a<2?1:-1)*(pitch/2-inset-r)+r*Math.sin(angle);
    v.push(px,y+(j>=3?.81*(pz/7)**2:0),pz);
    uv.push(.5+px/w,.5-pz/pitch);color.push(tint,tint,tint);
    let m=j*N+a*7+b,n=j*N+(a*7+b+1)%N;
    if(j)idx.push(m-N,m,n,n,n-N,m-N);
   }
 }
 const top=v.length/3,bot=top+1;v.push(0,9.21,0,0,0,0);uv.push(.5,.5,0,0);color.push(1,1,1,.5,.5,.5);
 for(let a=0;a<N;a++){let b=(a+1)%N;idx.push(a,b,bot,top-N+b,top-N+a,top)}
 const g=new T.BufferGeometry();
 for(const [name,arr,size] of [['position',v,3],['color',color,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size));
 g.setIndex(idx);g.computeVertexNormals();profiles.set(w,g);
 }
 const cap=mesh(group,'Cap_'+(i+1)+'_'+(label||'Space').replace(/[^A-Za-z0-9]/g,'_'),profiles.get(w),caps.get(id),x,0,z);
 cap.userData.key=k;
 cap.rotation.x=(z<-30?-6:z<-10?-3:z<10?0:z<30?3:5)*deg;
 cap.position.y=cap.userData.rest=Math.abs(cap.rotation.x)*9;

}
const sun=new T.DirectionalLight(0xfff8ef,1.72),fill=new T.DirectionalLight(0xe5f1ff,.87);
sun.position.set(-140,330,130);fill.position.set(60,90,-170);
scene.add(sun,fill,new T.HemisphereLight(0xfffcf6,0xdacfc2,.87));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-216,right:216,top:180,bottom:-180,near:10,far:700});
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.15;sun.shadow.radius=3;
const blur=texture(1024,512,c=>{
 for(const [r,a] of [[34,.42],[11,.52],[4,.45]]){
 c.filter='blur('+r+'px)';c.fillStyle='rgba(29,23,20,'+a+')';c.fillRect(81,84,862,344)}
});
let big=true,exploded=true,yaw=19,elevation=34,zoom=1,current,layers,plate;
const models=new Map();
function build(big){
 const {keys,W,D}=layout(big),groups=['Case','PCB','Plate','Caps'].map(name=>{const g=new T.Group();g.name=name;return g});
 const [base,board,mount,tops]=groups;
 mesh(base,'Tray',extrude(rect(W-1,D-1,4),2.6,.5),alloy);
 const rim=rect(W-1,D-1,4);rim.holes.push(rect(W-9,D-9,2,0,0,true));
 const holes=rect(W-11,D-11,1.8);
 for(let x of [-1,1])for(let z of [-1,1]){
 const X=x*(W/2-3.1),Z=z*(D/2-3.1);
 const bore=new T.Path();bore.absarc(X,-Z,1.73,0,2*Math.PI,false);rim.holes.push(bore);
 mesh(base,'Fastener',new T.CylinderGeometry(1.25,1.25,2,20),edge,X,7.55,Z);
 mesh(base,'Hex',new T.CylinderGeometry(.73,.73,.18,6),black,X,8.5,Z);
 }
 const trim=rect(W-.62,D-.62,4);trim.holes.push(rect(W-5,D-5,2,0,0,true));
 mesh(base,'Polished_seam',extrude(trim,.31,.1),edge,0,2.43);
 for(const sign of [-1,1]){
 mesh(base,'Gasket',extrude(rect(W-22,2,.8),.65,.13),black,0,2.6,sign*(D/2-10));
 mesh(base,'Foot',extrude(rect(40,4,1),.38,.12),black,sign*(W/2-35),-.37,D/2-12);
 }
 mesh(base,'Bezel',extrude(rim,6.3,.44),alloy,0,2.5);
 const aw=W-11,ad=D-11;
 const silk=texture(2048,1024,c=>{
 c.scale(2048/aw,1024/ad);c.translate(aw/2,ad/2);c.fillStyle='#203534';c.fillRect(-aw/2,-ad/2,aw,ad);
 for(const [n,{x,z}] of keys.entries()){
 const shade=c.createRadialGradient(x,z,3,x,z,12);
 shade.addColorStop(0,'#000d');shade.addColorStop(1,'#0000');
 c.fillStyle=shade;c.fillRect(x-12,z-12,24,24);
 c.fillStyle='#d6d9c9';c.font='1.5px monospace';c.fillText('SW'+(n+1),x-6,z+8.8);

 c.lineWidth=.19;c.strokeStyle='#456158';
 for(let j=0;j<5;j++){c.beginPath();c.moveTo(x-10,z+j*.58+4);c.lineTo(x-4+j*.42,z+j*.58+4);c.lineTo(x+1+j*.42,z+j*.58-1);c.lineTo(x+10,z+j*.58-1);c.stroke()}
 c.strokeStyle='#aab7a3';c.strokeRect(x-7,z-7,14,14);
 c.fillStyle='#b8a572';c.fillRect(x-2,z+5,4,.8);
 }
 });
 const boardGeo=extrude(rect(aw,ad,2),1.6,0),p=boardGeo.attributes.position;
 for(let i=0;i<p.count;i++)boardGeo.attributes.uv.setXY(i,.5+p.getX(i)/aw,.5-p.getZ(i)/ad);
 mesh(board,'Circuit',boardGeo,material(0xffffff,.14,.48,{map:silk}));
 const socket=new T.BoxGeometry(13.45,3.1,13.45),pad=new T.CylinderGeometry(1.1,1.1,.25,16),via=new T.CylinderGeometry(.49,.49,.3,12);
 const housing=extrude(rect(11.9,11.9,1),3,.45),collar=new T.CylinderGeometry(3.8,4.3,1,20);
 const nylon=material(0x4b5355,.18,.34),stem=material(0xee752d),cross=new T.BoxGeometry(4,2.8,1.25),clip=new T.BoxGeometry(1.4,2.25,4);
 const diode=new T.BoxGeometry(3,.72,1.4);
 keys.forEach((k,i)=>{
 const {x,z}=k;
 holes.holes.push(rect(aperture+.32,aperture+.32,.46,x,-z,true));
 keycap(tops,k,i);
 mesh(board,'Socket_'+i,socket,black,x,3.15,z);
 mesh(board,'Housing',housing,nylon,x,4.68,z);
 mesh(board,'Collar',collar,black,x,8.15,z);
 mesh(board,'MX',cross,stem,x,9,z);
 mesh(board,'MX',cross,stem,x,9,z).rotation.y=Math.PI/2;
 mesh(board,'Diode',diode,edge,x,2,z-8);

 for(const sign of [-1,1]){
 mesh(board,'Latch',clip,gold,x+sign*6,5.7,z);
 mesh(board,'Pad',pad,gold,x+sign*8,1.73,z+sign*3.8);
 mesh(board,'Via',via,black,x+sign*8,1.76,z+sign*3.8);
 }
 });
 // Wire stabilizers and moulded guides on long keys
 for(const {w,x,z} of keys.filter(k=>k.w>=2*pitch)){
 const span=w>100?100:23.8;
 mesh(board,'Wire',new T.BoxGeometry(span,.96,.96),edge,x,3.55,z+6.55);
 for(const sign of [-1,1]){
 const X=x+sign*span/2;
 mesh(board,'Link',new T.BoxGeometry(.96,.96,7),edge,X,3.55,z+3.5);
 mesh(board,'Guide',new T.BoxGeometry(5,4,8),black,X,3.6,z);
 mesh(board,'Insert',new T.BoxGeometry(3,1.1,4),nylon,X,5.8,z);
 }
 }
 const plate=mesh(mount,'Switch_plate',extrude(holes,1.6,.16),sheet);
 for(const g of groups)g.children.forEach(m=>m.castShadow=m.receiveShadow=true);
 const shadow=mesh(base,'Contact',new T.PlaneGeometry(W*1.2,D*1.53),new T.MeshBasicMaterial({map:blur,transparent:true,opacity:.74,depthWrite:false}),0,-.15,0);
 shadow.rotation.x=-Math.PI/2;
 // A ray through every switch centre must miss the plate. The adjacent web must be solid.
 plate.updateMatrixWorld();
 const probe=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 for(const {x,z} of keys){
 probe.ray.origin.set(x,5,z);
 if(probe.intersectObject(plate,false).length)throw Error('Blocked opening');
 probe.ray.origin.x+=7.6;
 if(!probe.intersectObject(plate,false).length)throw Error('Missing web');
 }
 return {groups,W,D,keys,plate,count:holes.holes.length};
}
function switchModel(value){
 if(layers)layers.forEach(g=>scene.remove(g));
 big=value;
 const key=big+'-'+finish;
 alloy.color.setHex(paints[finish][3]);sheet.color.setHex(paints[finish][4]);
 if(!models.has(key))models.set(key,build(big));
 current=models.get(key);layers=current.groups;plate=current.plate;
 scene.add(...layers);
 $('spec').textContent=current.keys.length+' KEYS  /  '+current.W.toFixed(1)+' MM';
 space(amount);
}
let amount=1,frame;
function space(v){
 amount=v;exploded=v>.001;
 $('spread').value=v*100;
 const heights=[0,3+21*v,9+39*v,11+64*v];
 layers.forEach((g,i)=>g.position.y=heights[i]);
 for(const [id,on] of Object.entries({small:!big,large:big,openLayers:v===1,closeLayers:v===0}))$(id).setAttribute('aria-pressed',on);
 isolate();
}
function isolate(){
 const n=$('part').selectedIndex;
 layers.forEach((g,i)=>g.visible=!n||n===i+1);draw();
}
$('part').onchange=isolate;
$('finish').onchange=()=>{finish=$('finish').selectedIndex;switchModel(big)};
function animate(end){
 cancelAnimationFrame(frame);$('part').selectedIndex=0;
 const start=performance.now(),from=amount;
 function tick(t){
 const f=Math.max(0,Math.min(1,(t-start)/450));
 space(f===1?end:from+(end-from)*f*f*(3-2*f));
 if(f<1)frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
}
$('spread').oninput=e=>{cancelAnimationFrame(frame);$('part').selectedIndex=0;space(+e.target.value/100)};
function draw(){
 const w=innerWidth,h=innerHeight,reserve=still?0:document.querySelector('nav').offsetHeight-33;
 const a=yaw*deg,b=elevation*deg;
 const n=$('part').selectedIndex,size=n?11:22+64*amount;
 const center=n?layers[n-1].position.y+[0,4,5,1,5][n]:size/2;
 cam.position.set(Math.sin(a)*Math.cos(b)*600,Math.sin(b)*600+center,Math.cos(a)*Math.cos(b)*600);
 cam.lookAt(0,center,0);
 const extent=Math.abs(Math.cos(a))*current.W+Math.abs(Math.sin(a))*current.D;
 const depth=Math.abs(Math.sin(a))*current.W+Math.abs(Math.cos(a))*current.D;
 const unit=Math.max(extent/(.9*w),(depth*Math.sin(b)+size*Math.cos(b))/(.9*Math.max(80,h-reserve-(still?0:100))))/zoom;
 Object.assign(cam,{left:-w*unit/2,right:w*unit/2,top:(h-reserve)*unit/2,bottom:-(h+reserve)*unit/2});
 cam.updateProjectionMatrix();renderer.render(scene,cam);
}
function resize(){renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);if(current)draw()}
window.onresize=resize;
let drag,audio,muted=false;
$('sound').onclick=()=>{$('sound').textContent=(muted=!muted)?'Sound off':'Sound on'};
function press(m){
 if(!m||!layers[3].visible)return;
 clearTimeout(m.userData.timer);
 m.position.y=m.userData.rest-1.8;draw();
 m.userData.timer=setTimeout(()=>{m.position.y=m.userData.rest;draw()},120);
 if(muted||!window.AudioContext)return;
 audio??=new AudioContext();
 const t=audio.currentTime;
 for(const hz of [245,820,2010]){
 const o=audio.createOscillator(),g=audio.createGain();
 o.type='triangle';o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(hz*.54,t+.031);
 g.gain.value=.044;g.gain.exponentialRampToValueAtTime(.0001,t+.048);
 o.connect(g).connect(audio.destination);o.start();o.stop(t+.05);
 }
}
window.onkeydown=e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,select'))return;
 const label=({Escape:'Esc',Backspace:'Back',Control:'Ctrl',CapsLock:'Caps',Delete:'Del',Insert:'Ins',ArrowRight:'→',ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',' ':''})[e.key]??e.key;
 const keys=layers[3].children.filter(m=>m.userData.key.label.toLowerCase()===label.toLowerCase());
 press(keys[e.location===2?keys.length-1:0]);
};
const ray=new T.Raycaster();
canvas.onpointercancel=e=>{touches.delete(e.pointerId);drag=null};
canvas.onpointerup=e=>{
 touches.delete(e.pointerId);
 if(!drag||Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>5)return;
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
 press(ray.intersectObjects(layers[3].children)[0]?.object);
};

const touches=new Map();
let gap;
function distance(){const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
 touches.set(e.pointerId,e);
 if(touches.size===2){canvas.setPointerCapture(e.pointerId);gap=distance();drag=null;return}
 canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,elevation]};
canvas.onpointermove=e=>{
 if(touches.has(e.pointerId))touches.set(e.pointerId,e);
 if(touches.size===2){const d=distance();zoom=Math.max(.55,Math.min(3,zoom*d/Math.max(1,gap)));gap=d;draw();return}
 if(!drag)return;yaw=drag[2]-(e.clientX-drag[0])*.32;elevation=Math.max(4,Math.min(89,drag[3]+(e.clientY-drag[1])*.26));draw()};
canvas.onlostpointercapture=()=>drag=null;
canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.55,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));draw()};
$('small').onclick=()=>switchModel(false);$('large').onclick=()=>switchModel(true);
$('openLayers').onclick=()=>animate(1);$('closeLayers').onclick=()=>animate(0);
$('reset').onclick=()=>{yaw=19;elevation=34;zoom=1;draw()};
function save(){
 const out=['# Keyboard in millimeters, Y up\n'];let offset=1;
 scene.updateMatrixWorld(true);
 const v=new T.Vector3();
 for(const group of layers)for(const m of group.children){
 if(m.name==='Contact')continue;
 const {attributes:{position:p},index}=m.geometry;
 const id=i=>offset+(index?index.getX(i):i);
 let s='o '+group.name+'_'+m.name+'_'+offset+'\n';
 for(let i=0;i<p.count;i++){
 v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
 s+='v '+v.toArray().map(n=>n.toFixed(5)).join(' ')+'\n';
 }
 for(let i=0;i<(index?index.count:p.count);i+=3)s+='f '+id(i)+' '+id(i+1)+' '+id(i+2)+'\n';
 offset+=p.count;out.push(s);
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(out,{type:'text/plain'}));
 a.download='keyboard-'+(big?75:60)+'.obj';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('save').onclick=save;
window.lab={inspect:()=>({layout:big?'75%':'60%',keyCount:current.keys.length,cutoutCount:current.count,caseWidth:current.W,exploded,yaw,elevation,layerHeights:layers.map(g=>g.position.y)})};
resize();switchModel(new URLSearchParams(location.search).get('layout')!=='60');
