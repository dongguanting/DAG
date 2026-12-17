'use strict';
const T=THREE, $=s=>document.querySelector(s), pi=Math.PI, tau=2*pi;
if(new URLSearchParams(location.search).get('render')==='1')document.body.className='clean';
const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1280,720,false);
const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,2.8125,-2.8125,.1,40);
camera.position.set(0,9.05,11);camera.lookAt(0,1.05,0);
const light=new T.DirectionalLight(0xffecd1,2.35);
light.position.set(-5,8,-4);
scene.add(light,new T.HemisphereLight(0xfff6e6,0xd2b98e,1.63));
const fill=new T.DirectionalLight(0xfffcef,.54);fill.position.set(4,4,6);scene.add(fill);
let seed=415;
function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function texture(w,h,paint,repeat=1){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 paint(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);return t;
}
function mesh(p,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,m.isMaterial?m:new T.MeshStandardMaterial(m));o.position.set(x,y,z);p.add(o);return o
}
function plane(p,w,h,m,y=0){const o=mesh(p,new T.PlaneGeometry(w,h),m,0,y);o.rotation.x=-pi/2;return o}
function ring(p,r,t,y,color){const o=mesh(p,new T.TorusGeometry(r,t,12,96),{color,roughness:.26},0,y);o.rotation.x=pi/2;return o}
const wood=texture(2048,1024,(c,w,h)=>{
 c.fillStyle='#deb580';c.fillRect(0,0,w,h);
 for(let i=0;i<4900;i++){
  let x=w*rand(),y=h*rand();c.strokeStyle=rand()<.5?'#7e401219':'#ffeabb30';c.lineWidth=rand()*2;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+130,y+rand()*8-4,x+rand()*780,y+rand()*3);c.stroke()
 }
 for(let y=0;y<h;y+=256){c.fillStyle='#89592677';c.fillRect(0,y,w,2)}
});
plane(scene,19,14,{map:wood},-.035);
const linen=texture(2048,1024,(c,w,h)=>{
 c.fillStyle='#85854e';c.fillRect(0,0,w,h);
 for(let i=0;i<w;i+=3){
  c.fillStyle=rand()<.5?'#fff2cb28':'#41381e44';c.fillRect(i,0,1.5,h);
  c.fillStyle=rand()<.5?'#fff2cb33':'#41381e55';c.fillRect(0,i,w,1.4)
 }
 for(let i=0;i<90000;i++){c.fillStyle=rand()<.5?'#ffffcd25':'#28230a30';c.fillRect(w*rand(),h*rand(),4,1)}
 for(let y of [20,30,56,h-23,h-33,h-59]){
  c.fillStyle='#e5d7ae';c.fillRect(0,y,w,3);
  if(y===30||y===h-33)for(let x=0;x<w;x+=10)c.fillRect(x,y+ (y<100?8:-8),6,2)
 }
});
plane(scene,14,5.85,{map:linen,bumpMap:linen,bumpScale:.012}).rotation.z=.095;
// Soft diagonal window shade at opposite corners.
const shade=texture(512,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,w,h);
 for(let [s,a] of [[0,.4],[.22,.28],[.24,0],[.72,0],[.76,.28],[.79,.28],[.80,.05],[.83,.05],[.85,.34],[1,.4]])g.addColorStop(s,'rgba(41,34,36,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,w,h)
});
plane(scene,11,13,new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),.001);
const items={};
function item(name,x,z,w,d){
 const body=new T.Group();scene.add(body);
 const marks=texture(256,256,c=>{
  c.strokeStyle='#f7ebbcaa';c.setLineDash([6,5]);c.lineWidth=2;c.beginPath();c.arc(128,128,121,0,tau);c.stroke()
 });
 const marker=plane(scene,w*1.28,d*1.28,new T.MeshBasicMaterial({map:marks,transparent:true,depthWrite:false}),.003);
 marker.position.set(x,.003,z);
 function shadow(k){
  const tex=texture(256,256,c=>{
   let g=c.createRadialGradient(128,128,0,128,128,127);
   for(const [s,a] of [[0,1],[.38,.86],[.63,.42],[.85,.08],[1,0]])g.addColorStop(s,'rgba(28,17,11,'+a+')');
   c.fillStyle=g;c.fillRect(0,0,256,256)
  });
  return plane(scene,k*w,k*d,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),.006)
 }
 items[name]={body,x,z,contact:shadow(1.45),cast:shadow(1.95)};return body;
}
const cup=item('cup',-2.92,-.38,1.58,1.58);
const ceramic={color:0xfff3d8,roughness:.21},blue=0x225079;
function lathe(profile,mat){return mesh(cup,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),112),mat)}
lathe([[0,0],[.55,0],[.58,.06],[.58,.12],[.69,.18],[.76,.32],[.82,.66],[.855,1.42],[.845,1.46],[.815,1.48],[.78,1.45],[.76,1.39],[.69,.4],[0,.32]],ceramic);
ring(cup,.815,.032,1.465,blue);ring(cup,.85,.017,1.305,blue);
ring(cup,.76,.018,.335,blue);
for(let i=0;i<26;i++){
 const a=tau*i/26;
 const petal=mesh(cup,new T.SphereGeometry(1,16,12),{color:blue,roughness:.25},.822*Math.sin(a),.845,.822*Math.cos(a));
 petal.rotation.order='YXZ';petal.rotation.y=a;petal.rotation.x=.067;petal.scale.set(.047,.29,.014)
}
const handle=new T.CatmullRomCurve3([[-.76,1.17],[-1.2,1.19],[-1.34,.91],[-1.19,.58],[-.725,.37]].map(([x,y])=>new T.Vector3(x,y,0)));
mesh(cup,new T.TubeGeometry(handle,60,.106,20),ceramic);
cup.rotation.y=.36;
mesh(cup,new T.CylinderGeometry(.77,.76,.05,96),{color:0x482415,roughness:.23},0,1.24);
ring(cup,.743,.019,1.264,0xbc793c);
const toast=item('toast',-.03,.65,2.25,2.42);
const outline=new T.Shape();
outline.moveTo(-.88,-1.03);outline.quadraticCurveTo(-1,-1.03,-1,-.89);
outline.lineTo(-.96,.44);outline.bezierCurveTo(-1.45,.87,-.91,1.37,.02,1.19);
outline.bezierCurveTo(.81,1.31,1.48,.88,.98,.43);outline.lineTo(1,-.91);
outline.quadraticCurveTo(1,-1.03,.86,-1.03);outline.closePath();
const crumb=texture(512,512,(c,w,h)=>{
 const g=c.createRadialGradient(240,220,15,250,250,333);
 ['#da873a','#ebb15b','#f5c87a','#b05919'].forEach((v,i)=>g.addColorStop(i/3,v));
 c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<42000;i++){
  const x=rand()*w,y=rand()*h,r=.45+rand()**8*3;
  c.fillStyle=rand()<.5?'#74340542':'#ffeb9c69';c.beginPath();c.ellipse(x,y,r,r*.72,rand()*pi,0,tau);c.fill()
 }
});
const crust=new T.ExtrudeGeometry(outline,{depth:.15,bevelSize:.067,bevelThickness:.067,bevelSegments:6,curveSegments:36});
mesh(toast,crust,{color:0x993e13,bumpMap:crumb,bumpScale:.035},0,.067).rotation.x=-pi/2;
const topGeo=new T.ShapeGeometry(outline,48),uv=topGeo.attributes.uv;
for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2.5+.5,uv.getY(i)/2.5+.45);
const topFace=mesh(toast,topGeo,{map:crumb,bumpMap:crumb,bumpScale:.022},0,.285);
topFace.rotation.x=-pi/2;topFace.scale.setScalar(.964);
const fruit=item('orange',2.86,-.32,1.74,1.74);
const peel=texture(1024,512,(c,w,h)=>{
 c.fillStyle='#ff8b0a';c.fillRect(0,0,w,h);
 for(let i=0;i<45000;i++){
  c.fillStyle=rand()<.5?'#af400969':'#ffd64866';c.beginPath();c.arc(rand()*w,rand()*h,rand()*1.85,0,tau);c.fill()
 }
});
const sphere=new T.SphereGeometry(.89,128,80),v=sphere.attributes.position;
for(let i=0;i<v.count;i++){
 let x=v.getX(i),z=v.getZ(i),y=v.getY(i),r=Math.hypot(x,z);
 v.setY(i,y*.957-Math.sign(y)*.054*Math.exp(-r*r*29))
}
sphere.computeVertexNormals();sphere.computeBoundingBox();
const center=-sphere.boundingBox.min.y;
mesh(fruit,sphere,{map:peel,bumpMap:peel,bumpScale:.027,roughness:.59},0,center);
for(let i=0;i<6;i++){
 const a=tau*i/6;
 const tip=mesh(fruit,new T.SphereGeometry(1,16,10),{color:0x647023},.068*Math.sin(a),center+.813,.068*Math.cos(a));
 tip.rotation.y=a;tip.scale.set(.039,.021,.087)
}
mesh(fruit,new T.CylinderGeometry(.036,.052,.11,12),{color:0x705522},0,center+.854);
// In seconds. The sole revision changes the start and end of the fruit's descent.
let time=0,playing=false,slow=false,origin=0;
function ease(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function pose(name,start,land,height,phase){
 const {body,x,z,contact,cast}=items[name],t=time;
 const lift=ease((t-start)/.92)*ease((land-t)/.86);
 const h=lift*(height+.061*Math.sin(t*3+phase));
 const dx=lift*.14*Math.sin(2*t+phase),dz=lift*.12*Math.cos(2.25*t+phase);
 body.position.set(x+dx,h,z+dz);
 if(name==='toast')body.rotation.set(.16*lift,-.24+.2*lift*Math.sin(t*1.7),-.12*lift);
 contact.position.set(x+dx,.008,z+dz);contact.material.opacity=.75*Math.exp(-5*h);
 const offset=h+(name==='cup'?.86:name==='orange'?.82:.16);
 cast.position.set(x+dx+.49*offset,.007,z+dz+.37*offset);
 cast.scale.setScalar(1+.16*h);cast.material.opacity=.52/(1+.57*h);
}
function draw(){
 pose('cup',.32,4.34,1.54,0);
 pose('toast',.66,3.99,1.92,2);
 pose('orange',1.02,slow?4.15:3.65,1.39,4);
 renderer.render(scene,camera);
 $('#time').value=time;$('output').textContent=time.toFixed(2)+' / 5.00 s';
 $('#play').textContent=playing?'Pause':'Play';$('#delay').checked=slow
}
function setTime(seconds,slowOrange=slow){
 playing=false;time=Math.max(0,Math.min(5,Number(seconds)));slow=Boolean(slowOrange);draw()
}
function inspect(){
 return {time,playing,slowOrange:slow,objects:Object.fromEntries(Object.entries(items).map(([name,{body}])=>{
  const {x,y,z}=body.getWorldPosition(new T.Vector3());return [name,{x,y,z}]
 }))}
}
window.lab={inspect,setTime};
let frame;
function tick(){
 if(!playing)return;
 time=Math.min(5,(performance.now()-origin)/1000);
 playing=time<5;draw();if(playing)frame=requestAnimationFrame(tick)
}
$('#play').onclick=()=>{
 cancelAnimationFrame(frame);
 if(playing)return setTime(time);
 if(time>=5)time=0;playing=true;origin=performance.now()-time*1000;tick()
};
$('#reset').onclick=()=>setTime(0);
$('#time').oninput=e=>setTime(e.target.value);
$('#delay').onchange=e=>{slow=e.target.checked;draw()};
draw();
