'use strict';
const T=THREE, $=q=>document.querySelector(q), pi=Math.PI;
const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1280,720,false);
if ('outputColorSpace' in renderer) renderer.outputColorSpace=T.SRGBColorSpace;
else renderer.outputEncoding=T.sRGBEncoding;
const scene=new T.Scene(), camera=new T.OrthographicCamera(-5.45,5.45,3.065625,-3.065625,.1,80);
camera.position.set(0,10.95,20);camera.lookAt(0,.95,0);
let seed=8271;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function texture(n,paint,color=true){
 const c=document.createElement('canvas');c.width=c.height=n;paint(c.getContext('2d'),n);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
 if(color){if('colorSpace' in t)t.colorSpace=T.SRGBColorSpace;else t.encoding=T.sRGBEncoding}
 return t
}
function pixels(c,n,fn){
 const a=c.createImageData(n,n);
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){const rgb=fn(i,j);for(let v of rgb)a.data[k++]=v;a.data[k++]=255}
 c.putImageData(a,0,0)
}
function noise(n){
 const a=Array.from({length:n*n},()=>rand()-.5);
 return (x,y)=>{
 x*=n;y*=n;const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
 const at=(p,q)=>a[(q%n)*n+(p%n)];
 return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1))
 }
}
function mesh(parent,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,(m.isMaterial||Array.isArray(m))?m:new T.MeshStandardMaterial(m));parent.add(o);o.position.set(x,y,z);return o
}
function group(){let g=new T.Group();scene.add(g);return g}
function floor(w,d,y,z,m){
 const p=mesh(scene,new T.PlaneGeometry(w,d),m,0,y,z);p.rotation.x=-pi/2;return p
}
const hem=new T.HemisphereLight(0xfff4e6,0xffcca0,1.47);
scene.add(hem);
function sun(x,y,z,p,color){
 const l=new T.DirectionalLight(color,p);l.position.set(x,y,z);scene.add(l)
}
sun(4,6,-5,3.35,0xffecc5);sun(-4,4,4,1.05,0xfff9ef);
if(renderer.useLegacyLights===true || Number(T.REVISION)<155)scene.children.filter(o=>o.isLight).forEach(o=>o.intensity/=pi);
const wood=texture(512,(c,n)=>{
 const bands=noise(35);
 pixels(c,n,(x,y)=>{const f=rand()*6+14*bands(x/n,y/n)+5*Math.sin(y*.65+Math.sin(x*.02));return [203+f,169+f,125+f]})
});wood.repeat.set(1,4);
floor(17,12,-.045,1.15,{map:wood});
const cabinet=texture(1024,(c,n)=>{
 const grad=c.createLinearGradient(0,0,n,n);grad.addColorStop(0,'#473221');grad.addColorStop(1,'#93734d');c.fillStyle=grad;c.fillRect(0,0,n,n);
 c.filter='blur(5px)';
 for(let x of [200,580,900]){
 c.fillStyle='#3c2c20';c.fillRect(x,-20,10,n+40);
 c.fillStyle='#b48f67';c.fillRect(x+10,-20,4,n+40);
 c.fillStyle='#281a11';c.fillRect(x+66,595,165,20);
 c.fillStyle='#e6c79b';c.fillRect(x+66,587,165,12)
 }
});
mesh(scene,new T.PlaneGeometry(13,6),new T.MeshBasicMaterial({map:cabinet}),0,1.4,-5.1);
const linen=texture(1024,(c,n)=>{
 const big=noise(9),small=noise(55),fibers=Array.from({length:n},()=>rand()*12);
 pixels(c,n,(x,y)=>{
 const u=x/n,v=y/n,a=big(u,v),b=small(u,v);
 const f=32*a+16*b+fibers[x]+fibers[y]+(rand()-.5)*22+11*Math.sin(x*1.57+3*b)+10*Math.cos(y*1.57+a*4);
 return [118+f,120+f,76+f]
 });
 for(let i=0;i<5000;i++){c.fillStyle=rand()<.5?'#372c171e':'#fff5c52e';c.fillRect(rand()*n,rand()*n,rand()*18,rand()*2)}
});linen.repeat.set(2.5,1);
const cloth=new T.PlaneGeometry(15,6,300,150);cloth.rotateX(-pi/2);
const pos=cloth.attributes.position;
for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),z=pos.getZ(i),e=Math.pow(Math.abs(z)/3,6);
 pos.setXYZ(i,x,e*(.014*Math.sin(x*10+z)+.02*Math.cos(16*z+x*2)+rand()*.009),z+e*(.025*Math.cos(5*x)+rand()*.023))
}
mesh(scene,cloth,{map:linen,bumpMap:linen,bumpScale:.035,roughness:1},0,0,.45);
for(let z of [-2.43,3.33])for(let offset of [-.03,.03])floor(15,.019,.038,z+offset,{color:0xbbb68c});
const shade=texture(1024,(c,n)=>{
 c.filter='blur(26px)';c.fillStyle='#221b12';
 c.transform(1,0,-.34,1,0,0);c.fillRect(-10,-60,322,1200);c.fillRect(832,-60,58,1200);c.fillRect(1080,-60,400,1200);
},false);
floor(15,11,.041,.7,new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.36,depthWrite:false}));
const cup=group(),orange=group(),toast=group();
const glaze=new T.MeshPhysicalMaterial({color:0xede6d3,roughness:.22,clearcoat:.48});
const profile=[[0,0],[.52,0],[.56,.02],[.58,.09],[.7,.21],[.89,.59],[.98,1],[1.04,1.78],[1.045,1.84],[1.02,1.87],[.984,1.855],[.975,1.78],[.905,1],[.81,.6],[.65,.34],[.5,.23],[0,.21]];
const path=new T.SplineCurve(profile.map(p=>new T.Vector2(...p)));
mesh(cup,new T.LatheGeometry(path.getPoints(110),128),glaze);
const handle=new T.CatmullRomCurve3([[-.97,1.49],[-1.34,1.54],[-1.63,1.35],[-1.65,1.01],[-1.42,.71],[-.8,.42]].map(p=>new T.Vector3(...p,0)));
mesh(cup,new T.TubeGeometry(handle,64,.087,24),glaze);
const rind=texture(1024,(c,n)=>{
 const patch=noise(18),grain=noise(205);
 pixels(c,n,(x,y)=>{let f=grain(x/n,y/n)*22+patch(x/n,y/n)*20+rand()*8;return [240+f,106+f,6+f*.3]});
 for(let i=0;i<23000;i++){
 let x=rand()*n,y=rand()*n,r=rand()*1.8+1;
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#a43200');g.addColorStop(1,'#ee8b1600');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
});
const fruit=new T.SphereGeometry(.93,128,96),fp=fruit.attributes.position;
for(let i=0;i<fp.count;i++){
 const x=fp.getX(i),y=fp.getY(i),z=fp.getZ(i),d=x*x+z*z;
 fp.setY(i,y*(.95-.092*Math.exp(-d*35))+.88)
}
fruit.computeVertexNormals();
mesh(orange,fruit,{map:rind,bumpMap:rind,bumpScale:.027,roughness:.46});
for(let i=0;i<6;i++){
 const a=i*pi/3;
 let leaf=mesh(orange,new T.SphereGeometry(.095,16,10),{color:0x66601d},.072*Math.cos(a),1.724,.072*Math.sin(a));
 leaf.scale.set(1,.24,.44);leaf.rotation.y=-a
}
mesh(orange,new T.CylinderGeometry(.038,.057,.075,12),{color:0x79502b},0,1.759);
const crumb=texture(1024,(c,n)=>{
 const a=noise(8),b=noise(32),d=noise(164);
 pixels(c,n,(x,y)=>{
 let u=x/n,v=y/n;
 const edge=Math.pow(Math.max(Math.abs(2*u-1),Math.abs(2*v-1)),6);
 const f=44*a(u,v)+38*b(u,v)+66*d(u,v)+35*(rand()-.5)-edge*53;
 return [221+f*.72,159+f,83+f*.88]
 });
 for(let i=0;i<18500;i++){
 let x=rand()*n,y=rand()*n,r=1+Math.pow(rand(),5)*8;
 c.beginPath();c.ellipse(x,y,r,r*(.4+.6*rand()),rand()*pi,0,2*pi);c.fillStyle='#76340a66';c.fill();
 c.strokeStyle='#ffedab66';c.lineWidth=1.7;c.stroke()
 }
});
const crust=texture(256,(c,n)=>pixels(c,n,()=>{let f=rand()*55;return [126+f,54+f*.7,9+f*.4]}));
const slice=new T.Shape();
slice.moveTo(-.92,-1.06);
slice.bezierCurveTo(-1.3,-1.07,-.97,-.05,-1.105,.38);
slice.bezierCurveTo(-1.55,1.02,-.59,1.42,.015,1.12);
slice.bezierCurveTo(.62,1.38,1.49,1.04,1.10,.395);
slice.bezierCurveTo(.98,-.18,1.29,-1.09,.89,-1.06);
slice.bezierCurveTo(.3,-1.06,-.48,-1,-.92,-1.06);
const bread=new T.ExtrudeGeometry(slice,{depth:.148,bevelEnabled:true,bevelThickness:.066,bevelSize:.078,bevelSegments:5,curveSegments:36});
const uv=bread.attributes.uv,bp=bread.attributes.position;
for(let i=0;i<bp.count;i++){
 let x=bp.getX(i),y=bp.getY(i);
 uv.setXY(i,x/2.6+.5,y/2.6+.46);

}
const loaf=mesh(toast,bread,[new T.MeshStandardMaterial({map:crumb,color:0xefdcb8,bumpMap:crumb,bumpScale:.019,roughness:1}),new T.MeshStandardMaterial({map:crust,color:0xeecfbb,bumpMap:crust,bumpScale:.024})],0,.066);
loaf.rotation.x=-pi/2;
const shadowMap=texture(256,(c,n)=>{
 const g=c.createRadialGradient(128,128,0,128,128,128);
 for(let [s,a] of [[0,1],[.5,.94],[.68,.79],[.85,.2],[1,0]])g.addColorStop(s,'rgba(255,255,255,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,n,n)
});
function shadow(){
 const m=new T.MeshBasicMaterial({map:shadowMap,color:0x211704,transparent:true,depthWrite:false});
 return floor(1,1,.044,0,m)
}
// Frame numbers specify takeoff, crest, start of descent, first grounded frame.
const tracks={
 cup:{node:cup,x:-3.08,z:-.06,keys:[10,38,59,86],height:1.04,width:1.79,depth:2.45},
 toast:{node:toast,x:.15,z:.55,keys:[18,47,68,95],height:1.17,width:2.55,depth:2.36},
 orange:{node:orange,x:3.45,z:.12,keys:[27,53,77,101],height:1.22,width:1.87,depth:1.87}
};
for(const tr of Object.values(tracks)){tr.cast=shadow();tr.contact=shadow()}
function smooth(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
function animate(frame,delay){
 for(const tr of Object.values(tracks)){
 const {node,keys:[a,b,c,d],height,width,depth,cast,contact}=tr;
 const extra=node===orange&&delay?12:0;
 const h=smooth((frame-a)/(b-a))*smooth((d+extra-frame)/(d-c));
 const phase=(frame-a)*.068;
 const y=h*(height+.063*Math.sin(phase));
 const x=tr.x+.15*h*Math.sin(phase-.8),z=tr.z+.11*h*Math.cos(phase);
 node.position.set(x,y,z);
 node.rotation.y=node===toast?-.14+h*.23:node===cup?.09*h:.45*h;
 if(node===toast){node.rotation.x=h*(.43+.052*Math.sin(phase));node.rotation.z=.063*h}
 const size=1+y*.22;
 cast.position.set(x-.43-y*.52,.044,z+.53+y*.62);
 cast.scale.set(width*1.37*size,depth*1.49*size,1);
 cast.rotation.order='YXZ';cast.rotation.y=-.57;
 cast.material.opacity=.59-.15*y;
 const foot=node===cup?1.55:node===toast?3.35:1.43;
 contact.position.set(x,.045,z);contact.scale.set(foot+y,foot+y,1);
 contact.material.opacity=.83*Math.exp(-3.6*y)
 }
}
let time=0,playing=false,slowOrange=false,start=0,request;
function draw(t){
 time=Math.max(0,Math.min(5,t));animate(time*24,slowOrange);renderer.render(scene,camera);
 $('#time').value=time;$('output').textContent=time.toFixed(2)+' / 5.00'
}
function pause(){cancelAnimationFrame(request);playing=false;$('#play').textContent='Play'}
function tick(now){draw((now-start)/1000);if(time>=5)pause();else request=requestAnimationFrame(tick)}
$('#play').onclick=()=>{
 if(playing)return pause();
 if(time>=5)draw(0);playing=true;$('#play').textContent='Pause';start=performance.now()-time*1000;request=requestAnimationFrame(tick)
};
$('#reset').onclick=()=>{pause();draw(0)};
$('#time').oninput=e=>{pause();draw(+e.target.value)};
$('#delay').onchange=e=>{slowOrange=e.target.checked;draw(time)};
window.lab={
 setTime(t,delay=slowOrange){pause();slowOrange=$('#delay').checked=!!delay;draw(+t)},
 inspect(){const objects={};for(const [name,tr] of Object.entries(tracks)){const {x,y,z}=tr.node.position;objects[name]={x,y,z}}return {time,playing,slowOrange,objects}}
};
draw(0);
