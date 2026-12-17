'use strict';
const T=THREE, v=(x,y,z)=>new T.Vector3(x,y,z), $=s=>document.querySelector(s);
if(new URLSearchParams(location.search).has('render'))document.body.className='render';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1280,736,false);
$('#scene').append(renderer.domElement);
const world=new T.Scene(), cam=new T.OrthographicCamera(-5.55,5.55,3.19125,-3.19125,.1,65);
cam.position.set(0,16,12);cam.lookAt(0,0,0);
const sun=new T.DirectionalLight(0xffecd5,2.15);
sun.position.set(-5,9,-5);world.add(sun,new T.HemisphereLight(0xf7fbff,0xffdfbc,1.79));
function mesh(g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);world.add(o);return o
}
const flat=opts=>new T.MeshBasicMaterial(opts), lit=opts=>new T.MeshLambertMaterial(opts);
function paint(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 fn(c.getContext('2d'),w,h);
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
let seed=423;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const {sin,cos,PI,sqrt,abs}=Math;
function surface(c,w,h,water){
 let a=c.createImageData(w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let x=i/w,y=j/h,k=(i+j*w)*4;
  const u=y+.019*sin(x*4+y*13)+.006*sin(x*7-y*25)+.003*sin(x*16+4*y);
  const grain=2*sin(335*u+4*sin(110*u))+1.5*sin(790*u+sin(26*x))+sin(1390*u);
  const s=x*24+sin(y*24+sin(17*x)),r=y*29+sin(x*17+y*5);
  const light=sin(s+r)+sin(s*1.4-r*.7)+cos(r*1.7+s*.2);
  let d=water?light*3+Math.pow((light+3)/6,6)*23+15*x-17*y:
    grain+3*sin(u*80)+5*sin(14*u)+6*(rand()-.5)+12-18*x-11*y
    -22*Math.exp(-((x+y*.35-.06)**2)/.006)-17*Math.exp(-((x+y*.42-1.39)**2)/.012);
  let base=water?[132,200,202]:[228,195,157];
  for(let n=0;n<3;n++)a.data[k+n]=base[n]+d;
  a.data[k+3]=255
 }c.putImageData(a,0,0)
}
const plane=(w,h,m,...pos)=>{let o=mesh(new T.PlaneGeometry(w,h),m,...pos);o.rotation.x=-PI/2;return o};
plane(12,8.4,flat({map:paint(1600,1120,(...a)=>surface(...a,false))}));
const trayX=2.6;
function round(w,h,r,y,m){
 let p=new T.Shape(),a=w/2,b=h/2;
 p.moveTo(a-r,b);p.lineTo(-a+r,b);p.absarc(-a+r,b-r,r,PI/2,PI);
 p.lineTo(-a,-b+r);p.absarc(-a+r,-b+r,r,PI,PI*1.5);
 p.lineTo(a-r,-b);p.absarc(a-r,-b+r,r,PI*1.5,2*PI);
 p.lineTo(a,b-r);p.absarc(a-r,b-r,r,0,PI/2);
 let g=new T.ShapeGeometry(p,24),uv=g.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/w,.5+uv.getY(i)/h);
 mesh(g,m,trayX,y,.13).rotation.x=-PI/2
}
let shade=paint(700,900,c=>{c.filter='blur(14px)';c.fillStyle='#48260995';c.beginPath();c.roundRect(51,70,605,769,79);c.fill()});
plane(5.84,7.55,flat({map:shade,transparent:true}),2.67,.001,.26);
for(let i=0;i<=12;i++)round(4.98+i*.006,6.35+i*.006,.62,i*.025+.005,flat({color:new T.Color(0x9f856a).lerp(new T.Color(0xe9dac2),i/12)}));
round(5.04,6.41,.65,.31,flat({color:0xfffaf0}));
round(4.79,6.16,.54,.314,flat({color:0xd1c8b5}));
round(4.74,6.11,.52,.316,flat({color:0x709ea0}));
round(4.69,6.06,.51,.318,flat({map:paint(660,860,(...a)=>surface(...a,true))}));
const ripple=[];
for(let i=0;i<3;i++){
 let o=mesh(new T.RingGeometry(.987,1,128),flat({transparent:true,color:0xe6ffff,depthWrite:false}),trayX,.324,.13);
 o.rotation.x=-PI/2;ripple.push(o)
}
const smooth=(x,a,b)=>{let u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)};
const mix=(a,b,u)=>a+(b-a)*u;
const shadowMap=paint(384,384,()=>{}),sc=shadowMap.image.getContext('2d');
const shadow=plane(6,6,flat({map:shadowMap,transparent:true,depthWrite:false}),0,.01,0);
const paper=new T.Group();world.add(paper);
const faces=[],edges=[];
const edgeMaterial=new T.LineBasicMaterial({color:0xa4e3ff,transparent:true,opacity:.58});
function geometry(){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));return g
}
for(let i=0;i<16;i++){
 let g=geometry(),face=new T.Mesh(g,lit({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
 let edge=new T.LineLoop(g,edgeMaterial);
 face.frustumCulled=edge.frustumCulled=false;
 paper.add(face,edge);faces.push(face);edges.push(edge)
}
let count=0;
function triangle(a,b,c,color,line=true){
 const f=faces[count],g=f.geometry;
 f.visible=true;edges[count++].visible=line;
 f.material.color.set(color);
 f.material.emissive.set(color).multiplyScalar(.085);
 [a,b,c].forEach((p,i)=>g.attributes.position.setXYZ(i,p.x,p.y,p.z));
 g.attributes.position.needsUpdate=true;g.computeVertexNormals();
}
const blue=0x2289d8, sky=0x359fee, sea=0x187dcf, deep=0x1266b1;
function shape(t,q){
 count=0;
 const s=1.85,d=s/Math.SQRT2;
 if(t<1.6){
  const a=PI*smooth(t,.22,.82),b=PI*smooth(t,.86,1.44),h=s*sin(b)/Math.SQRT2;
  const A=v(0,0,-s),O=v(0,0,0);
  for(let j of [-1,1]){
   let C=v(j*s,0,0),P=v(j*s*(1+cos(b))/2,h,-s*(1+cos(b))/2);
   triangle(A,O,C,blue,false);
   triangle(A,C,P,b===0?blue:j<0?sky:blue,b>0);
  }
  if(t<.82){
   let L=v(-s,0,0),R=v(s,0,0),F=v(-s,s*sin(a),s*cos(a)),G=v(s,s*sin(a),s*cos(a));
   triangle(L,R,F,blue,false);triangle(F,R,G,blue,false)
  }
 }else if(t<2.65){
  // Four right triangles hinged along the lines from the apex.
  const a=q*PI/2,r=sqrt(1+sin(a)**2),z=s*r/2;
  let A=v(0,0,-z);
  for(let j of [-1,1])for(let k of [-1,1]){
   let B=v(j*s*cos(a)**2,j*s*sin(a)*cos(a),z);
   let D=v(-k*s*sin(a)**2/r,k*s*sin(a)*cos(a)/r,s/r-z);
   if(q===0?k===1:q===1?j===1:true)triangle(A,D,B,j===1?(k>0?blue:sky):(k>0?sky:blue))
  }
 }else{
  let a=smooth(t,2.65,3.03)*1.48,b=smooth(t,3.05,3.55);
  let peak=v(0,mix(d*sin(a),1.57,b),mix(-d*cos(a),-.16,b));
  for(let k of (b===0?[1]:[-1,1])){
   let rim=v(0,.47*b,k*.81*b),base=v(0,0,k*.36*b);
   for(let j of [-1,1]){
    let keel=v(j*mix(d,1.02,b),0,0);
    let tip=v(j*1.84*b,mix(d*sin(a),.72,b),d*cos(a)*(1-b));
    triangle(peak,keel,base,k<0?deep:j>0?sky:blue);
    triangle(tip,keel,rim,k<0?deep:j<0?blue:sky);
    if(b>0)triangle(rim,keel,base,k<0?deep:sea)
   }
  }
 }
 for(let i=count;i<faces.length;i++)faces[i].visible=edges[i].visible=false
}
function frame(t,slow){
 let q=smooth(t,1.6,slow?2.50:2.05);
 shape(t,q);
 let slide=smooth(t,3.69,4.56),water=smooth(t,4.19,4.53),float=Math.max(0,t-4.4);
 let x=mix(-2.68,2.57,slide),z=(t<1.6?.925*smooth(t,.22,.82):0)+slide*.13;
 paper.rotation.set(.05*sin(10*float)*Math.exp(-2*float),-.105+.19*slide,.072*sin(12*float)*Math.exp(-2*float));
 paper.position.set(x,0,z);paper.updateMatrixWorld();
 let lowest=0;
 const paths=[];
 for(let i=0;i<count;i++){
  let path=[];
  for(let j=0;j<3;j++){
   let p=new T.Vector3().fromBufferAttribute(faces[i].geometry.attributes.position,j).applyMatrix4(paper.matrixWorld);
   path.push(p);lowest=Math.min(lowest,p.y)
  }paths.push(path)
 }
 const rise=.39*smooth(t,3.70,4.08)-.123*water+.044*sin(12*float)*Math.exp(-2*float);
 paper.position.y=.018+rise-lowest*(1-water);
 shadow.position.set(x,water>.25?.322:.009,z);
 sc.clearRect(0,0,384,384);
 sc.beginPath();
 for(let path of paths){
  const [a,b,c]=path.map(p=>[p.x+.29*p.y,p.z+.32*p.y]);
  if((b[0]-a[0])*(c[1]-a[1])<(b[1]-a[1])*(c[0]-a[0]))path.reverse();
  for(let [i,p] of path.entries()){
   let y=p.y+paper.position.y-.31*water;
   sc[i?'lineTo':'moveTo'](192+64*(p.x-x+.29*y),192+64*(p.z-z+.32*y))
  }sc.closePath()
 }
 sc.filter='blur(6px)';sc.fillStyle=water>.25?'#06445885':'#592c1480';sc.fill();shadowMap.needsUpdate=true;
 ripple.forEach((o,i)=>{
  let u=(t-4.22-i*.14);
  o.visible=u>0;o.material.opacity=.65*smooth(u,0,.12)*(1-smooth(u,.25,.88));
  o.scale.set(1.24+u*1.22,.37+u*2.26,1)
 });
 renderer.render(world,cam);return q
}
let time=0,playing=false,progress=0,start;
function draw(t){
 time=Math.min(5,Math.max(0,t));progress=frame(time,$('#slow').checked);
 $('#time').value=time;$('output').textContent=time.toFixed(2)+' / 5.00 s'
}
function setTime(t,slow=$('#slow').checked){
 playing=false;$('#slow').checked=slow;draw(t)
}
function tick(now){
 if(!playing)return;
 draw((now-start)/1000);
 if(time===5)playing=false;else requestAnimationFrame(tick)
}
$('#play').onclick=()=>{if(!playing){playing=true;start=performance.now()-(time===5?0:time*1000);requestAnimationFrame(tick)}};
$('#pause').onclick=()=>playing=false;
$('#time').oninput=e=>setTime(+e.target.value);
$('#slow').onchange=()=>draw(time);
$('#reset').onclick=()=>setTime(0);
window.lab={setTime,inspect:()=>({time,playing,foldProgress:progress,phase:time<=.22?'flat':time<1.44?'folding':time<1.6?'triangle':progress<1?'opening':time<2.65?'diamond':time<3.55?'folding':time<4.5?'boat':'afloat'})};
draw(0);
