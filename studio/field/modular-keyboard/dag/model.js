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
const caps=new Map(),profiles=new Map();
function keycap(group,k,i){
 const {label,w,x,z}=k;
 const shade=label==='Enter'?'#eaa47a':(/^(Esc|Tab|Caps|Shift|Back|Ctrl|Alt|Win|Fn|Menu|Prt|Del|Home|End|PgUp|PgDn|F[5678]|[←↑→↓])$/.test(label)?'#62737c':'#f7f0df');
 if(!caps.has(label)){
 const map=texture(512,256,c=>{
 c.fillStyle=shade;c.fillRect(0,0,512,256);c.scale(512/w,256/pitch);
 c.fillStyle=shade==='#62737c'?'#faf4e5':'#20292c';
 c.textAlign='center';c.textBaseline='middle';c.font='600 '+(label.length>=4?3.45:label.length>=2?4.1:5.5)+'px Arial';
 c.fillText(label,w/2,pitch/2+.15,w-6);
 });
 caps.set(label,material(0xffffff,0,.48,{map,vertexColors:true}));
 }
 if(!profiles.has(w)){
 const v=[],uv=[],color=[],idx=[],N=28;
 const rings=[[0,.95,1.25,.62],[.25,.65,1.55,.74],[.75,.6,1.6,.85],[8.6,2.4,1.95,.98],[9,2.58,1.93,1],[9.25,2.86,1.8,1],[9.34,3.22,1.62,1],[9.34,4,1.45,1],[9.34,6,1,1]];
 for(const [j,[y,inset,r,tint]] of rings.entries()){
   for(let a=0;a<4;a++)for(let b=0;b<=6;b++){
    const angle=(a+b/6)*Math.PI/2,px=(a===0||a===3?1:-1)*(w/2-inset-r)+r*Math.cos(angle),
    pz=(a<2?1:-1)*(pitch/2-inset-r)+r*Math.sin(angle);
    v.push(px,y+(j>=3?.52*(pz/7)**2:0),pz);
    uv.push(.5+px/w,.5-pz/pitch);color.push(tint,tint,tint);
    let m=j*N+a*7+b,n=j*N+(a*7+b+1)%N;
    if(j)idx.push(m-N,m,n,n,n-N,m-N);
   }
 }
 const top=v.length/3,bot=top+1;v.push(0,9.34,0,0,0,0);uv.push(.5,.5,0,0);color.push(1,1,1,.5,.5,.5);
 for(let a=0;a<N;a++){let b=(a+1)%N;idx.push(a,b,bot,top-N+b,top-N+a,top)}
 const g=new T.BufferGeometry();
 for(const [name,arr,size] of [['position',v,3],['color',color,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size));
 g.setIndex(idx);g.computeVertexNormals();profiles.set(w,g);
 }
 mesh(group,'Cap_'+(i+1)+'_'+(label||'Space').replace(/[^A-Za-z0-9]/g,'_'),profiles.get(w),caps.get(label),x,0,z);
}
const sun=new T.DirectionalLight(0xfff4e2,2.1),fill=new T.DirectionalLight(0xe5f1ff,.95);
sun.position.set(-140,330,130);fill.position.set(60,90,-170);
scene.add(sun,fill,new T.HemisphereLight(0xfffcf6,0xdacfc2,1.8));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-216,right:216,top:180,bottom:-180,near:10,far:700});
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.15;sun.shadow.radius=3;
const ground=mesh(scene,'Shadow',new T.PlaneGeometry(1300,1300),new T.ShadowMaterial({opacity:.075}),0,-.3);
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
const blur=texture(1024,512,c=>{
 c.filter='blur(24px)';c.fillStyle='#382a21';c.fillRect(56,60,912,392);
});
let big=true,exploded=true,yaw=17,elevation=37,zoom=1,current,layers,plate;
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
 mesh(base,'Fastener',new T.CylinderGeometry(1.24,1.24,2,20),black,X,6.7,Z);
 mesh(base,'Hex',new T.CylinderGeometry(.68,.68,.18,6),edge,X,7.7,Z);
 }
 mesh(base,'Bezel',extrude(rim,6.3,.44),alloy,0,2.5);
 const aw=W-11,ad=D-11;
 const silk=texture(2048,1024,c=>{
 c.scale(2048/aw,1024/ad);c.translate(aw/2,ad/2);c.fillStyle='#203534';c.fillRect(-aw/2,-ad/2,aw,ad);
 for(const {x,z} of keys){
 c.lineWidth=.19;c.strokeStyle='#456158';
 for(let j=0;j<5;j++){c.beginPath();c.moveTo(x-10,z+j*.58+4);c.lineTo(x-4+j*.42,z+j*.58+4);c.lineTo(x+1+j*.42,z+j*.58-1);c.lineTo(x+10,z+j*.58-1);c.stroke()}
 c.strokeStyle='#aab7a3';c.strokeRect(x-7,z-7,14,14);
 c.fillStyle='#b8a572';c.fillRect(x-2,z+5,4,.8);
 }
 });
 const boardGeo=extrude(rect(aw,ad,2),1.6,0),p=boardGeo.attributes.position;
 for(let i=0;i<p.count;i++)boardGeo.attributes.uv.setXY(i,.5+p.getX(i)/aw,.5-p.getZ(i)/ad);
 mesh(board,'Circuit',boardGeo,material(0xffffff,.14,.48,{map:silk}));
 const socket=new T.BoxGeometry(10,4,8),pad=new T.CylinderGeometry(1.46,1.46,.25,16),via=new T.CylinderGeometry(.7,.7,.3,12);
 keys.forEach((k,i)=>{
 const {x,z}=k;
 holes.holes.push(rect(aperture+.32,aperture+.32,.46,x,-z,true));
 keycap(tops,k,i);
 mesh(board,'Socket_'+i,socket,black,x,3.6,z);
 for(const sign of [-1,1]){
 mesh(board,'Pad',pad,gold,x+sign*5.8,1.73,z+sign*3.8);
 mesh(board,'Via',via,black,x+sign*5.8,1.76,z+sign*3.8);
 }
 });
 const plate=mesh(mount,'Switch_plate',extrude(holes,1.6,.16),sheet);
 for(const g of groups)g.children.forEach(m=>m.castShadow=m.receiveShadow=true);
 const shadow=mesh(base,'Contact',new T.PlaneGeometry(W*1.13,D*1.27),new T.MeshBasicMaterial({map:blur,transparent:true,opacity:.22,depthWrite:false}),0,-.15,0);
 shadow.rotation.x=-Math.PI/2;
 return {groups,W,D,keys,plate,count:holes.holes.length};
}
function switchModel(value){
 if(layers)layers.forEach(g=>scene.remove(g));
 big=value;
 if(!models.has(big))models.set(big,build(big));
 current=models.get(big);layers=current.groups;plate=current.plate;
 scene.add(...layers);space(exploded);
}
function space(value){
 exploded=value;
 const heights=value?[0,17,34,51]:[0,3,9,11];
 layers.forEach((g,i)=>g.position.y=heights[i]);
 for(const [id,on] of Object.entries({small:!big,large:big,openLayers:value,closeLayers:!value}))$(id).setAttribute('aria-pressed',on);
 draw();
}
function draw(){
 const w=innerWidth,h=innerHeight,reserve=still?0:document.querySelector('nav').offsetHeight+22;
 const a=yaw*deg,b=elevation*deg;
 const size=exploded?61:21;
 cam.position.set(Math.sin(a)*Math.cos(b)*600,Math.sin(b)*600+size/2,Math.cos(a)*Math.cos(b)*600);
 cam.lookAt(0,size/2,0);
 const extent=Math.abs(Math.cos(a))*current.W+Math.abs(Math.sin(a))*current.D;
 const depth=Math.abs(Math.sin(a))*current.W+Math.abs(Math.cos(a))*current.D;
 const unit=Math.max(extent/(.875*w),(depth*Math.sin(b)+size*Math.cos(b))/(.87*(h-reserve)))/zoom;
 Object.assign(cam,{left:-w*unit/2,right:w*unit/2,top:(h-reserve)*unit/2,bottom:-(h+reserve)*unit/2});
 cam.updateProjectionMatrix();renderer.render(scene,cam);
}
function resize(){renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);if(current)draw()}
window.onresize=resize;
let drag;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,elevation]};
canvas.onpointermove=e=>{if(!drag)return;yaw=drag[2]-(e.clientX-drag[0])*.32;elevation=Math.max(4,Math.min(89,drag[3]+(e.clientY-drag[1])*.26));draw()};
canvas.onlostpointercapture=()=>drag=null;
canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.55,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));draw()};
$('small').onclick=()=>switchModel(false);$('large').onclick=()=>switchModel(true);
$('openLayers').onclick=()=>space(true);$('closeLayers').onclick=()=>space(false);
$('reset').onclick=()=>{yaw=17;elevation=37;zoom=1;draw()};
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
resize();switchModel(true);
