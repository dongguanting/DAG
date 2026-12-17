'use strict';
const $ = id => document.getElementById(id);
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const PI = Math.PI, TAU=2*PI, clamp = THREE.MathUtils.clamp;
let seed=12;
function rand(){ seed=seed*16807%2147483647; return seed/2147483647 }
const route = new THREE.CatmullRomCurve3([
 [0,0,0],[0,1,-85],[15,7,-162],[94,14,-226],[202,2,-175],
 [205,-5,-82],[166,2,-13],[242,11,52],[275,14,128],[188,3,196],
 [89,-5,145],[15,-2,85]
].map(v=>V(...v)),true);
route.arcLengthDivisions=1800;
const lengthM=route.getLength();
const wrap=d=>(d%lengthM+lengthM)%lengthM;
function frame(d) {
 const t=wrap(d)/lengthM,p=route.getPointAt(t),f=route.getTangentAt(t);
 const r=V(-f.z,0,f.x).normalize();
 return {p,f,r,yaw:Math.atan2(-f.x,-f.z),point:(x=0,y=0)=>p.clone().addScaledVector(r,x).add(V(0,y,0))};
}
const gates=[34,...Array.from({length:8},(_,i)=>lengthM*(i+1)/9),lengthM];
const renderer=new THREE.WebGLRenderer({canvas:$('flight'),antialias:true,alpha:false});
const camera=new THREE.PerspectiveCamera(58,1,.12,950), scene=new THREE.Scene();
scene.background=new THREE.Color(0xffedd2);
scene.fog=new THREE.FogExp2(0xbbe1db,.006);
function resize(){
 const w=innerWidth,h=innerHeight;
 renderer.setPixelRatio(Math.min(1.8,devicePixelRatio,1900/w));
 renderer.setSize(w,h,false);
 camera.aspect=w/h;
 camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(.55*Math.max(1,1.25/camera.aspect)));
 camera.updateProjectionMatrix();
}
resize(); addEventListener('resize',resize);
const sky=new THREE.Mesh(new THREE.SphereGeometry(700,32,24),new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;
 void main(){
  vec3 n=normalize(v);
  vec3 c=mix(vec3(.995,.951,.796),vec3(.32,.765,.822),smoothstep(-.135,.34,n.y));
  c=mix(c,vec3(.096,.452,.685),smoothstep(.26,.93,n.y));
  c=mix(c,vec3(.42,.778,.789),smoothstep(.03,.36,-n.y));
  float d=length(n-normalize(vec3(-.55,.32,-1.)));
  c+=vec3(.57,.28,.12)*exp(-d*4.);
  c=mix(c,vec3(1.,1.,.893),1.-smoothstep(.071,.073,d));
  gl_FragColor=vec4(c,1.);
 }`
}));
scene.add(sky);
// A single batch of painted triangles keeps the cliffs and track cheap to draw.
class Paint {
 constructor(){ this.pos=[];this.rgb=[] }
 tri(a,b,c,color,k=1){
  const col=new THREE.Color(color).multiplyScalar(k);
  this.pos.push(...a.toArray(),...b.toArray(),...c.toArray());
  for(let i=0;i<3;i++)this.rgb.push(col.r,col.g,col.b);
 }
 quad(a,b,c,d,col,k=1){this.tri(a,b,c,col,k);this.tri(a,c,d,col,k)}
 mesh(){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(this.rgb,3));
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true}));
 }
}
const ground=new Paint();
function cliff(x,z,top,w,h,trees=true){
 const n=13, ring=Array.from({length:n},(_,i)=>[TAU*(i+rand()*.48)/n,.8+rand()*.27]);
 const colors=[0x34636a,0x507677,0x5b7773,0x79928a,0x8a9c8f,0xb1ae92,0xe0ccab,0x997f69,0xdbc49e,0xffe1ae,0x3e8561,0x97c863];
 let prev;
 const layers=[[1,.04],[.74,.55],[.65,.64],[.49,.82],[.43,.75],[.28,.94],[.263,.97],[.24,.88],[.13,.95],[.06,1],[.04,1.02],[.013,.96],[0,.001]];
 layers.forEach(([y,r],j)=>{
  const row=ring.map(([a,b])=>{
   const radius=w*r*b*(.96+rand()*.09);
   return V(x+radius*Math.cos(a)+y*w*.23,top-y*h+w*(.066*Math.sin(a*2)+.04*Math.cos(a*3))*r,z+radius*Math.sin(a));
  });
  if(prev) row.forEach((p,i)=>{
   const l=(i+1)%n,a=ring[i][0];
   const k=j===12?1:.68-.39*Math.cos(a)+.12*Math.sin(a);
   ground.quad(prev[i],prev[l],row[l],p,colors[j-1],k*(.82+.31*rand()));
  });
  prev=row;
 });
 if(trees) for(let i=0;i<w*.78;i++){
  const a=rand()*TAU,r=rand()*w*.72,base=V(x+r*Math.cos(a),top-w*.055,z+r*Math.sin(a));
  const height=w*.06+rand()*Math.min(w*.35,7);
  for(let j=0;j<2;j++){
   const apex=base.clone().add(V(0,height*(.84+j*.24),0)),rad=height*(.23-j*.064);
   const pts=Array.from({length:6},(_,l)=>base.clone().add(V(rad*Math.cos(TAU*l/6),height*(.1+j*.33),rad*Math.sin(TAU*l/6))));
   pts.forEach((p,l)=>ground.tri(p,pts[(l+1)%6],apex,j?0x27764b:0x175545,.6-.5*Math.cos(TAU*l/6)));
  }
 }
}
const split=frame(86);
for(const [x,w,h] of [[-20,11,34],[2.6,4.1,25]]) {
 const p=split.point(x);cliff(p.x,p.z,h,w,h+43);
}
for(const [x,z,t,w,h] of [[-43,-40,9,21,60],[41,-52,17,17,66],[-63,-122,32,27,88],[68,-125,3,27,70],[-25,33,-6,13,36]])cliff(x,z,t,w,h);
const samples=Array.from({length:240},(_,i)=>frame(i*lengthM/240).p);
for(let i=0;i<185;i++){
 const x=rand()*810-270,z=rand()*790-410,w=7+rand()*46;
 if(samples.some(p=>Math.hypot(p.x-x,p.z-z)<w+19)) continue;
 cliff(x,z,rand()*81-29,w,57+rand()*91,i%3!==0);
}
function ribbonPoint(f,x,y=0){return f.point(x,y+x*x*.0015)}
const stripes=[
 [-13,-12.72,0xffdc96],[-12.72,-12.13,0xaf2f27],[-12.13,-11.98,0xffefba],
 [-11.98,11.98,0xed4028],[11.98,12.13,0xffefba],[12.13,12.72,0xb52c27],[12.72,13,0xffdc96]
];
const N=960;
for(let i=0;i<N;i++){
 const d=lengthM*i/N,a=frame(d),b=frame(lengthM*(i+1)/N);
 function stripe(l,r,c,y=0,k=1){
  ground.quad(ribbonPoint(a,l,y),ribbonPoint(b,l,y),ribbonPoint(b,r,y),ribbonPoint(a,r,y),c,k);
 }
 for(const [l,r,c] of stripes)stripe(l,r,c,0,.94+.09*Math.sin(d*.07));
 for(const side of [-1,1]){
  const x=side*13;
  ground.quad(a.point(x,.25),b.point(x,.25),b.point(x,-.35),a.point(x,-.35),0x931b27);
  if(i%7===0)stripe(side*10.75,side*11.9,0xffc898,.04);
 }
 if(d>48&&d<112){
  stripe(-10.6,-3,0xef682b,.04);
  if(i%6===0){
   for(const s of [-1,1]){
    const f=frame(d+2),g=frame(d+3);
    ground.quad(a.point(-6.8+s*3,.22),b.point(-6.8+s*3,.22),g.point(-6.8,.22),f.point(-6.8,.22),0xffed92);
   }
  }
 }
 if(i===0||i===1)for(let t=0;t<24;t++)stripe(t-12,t-11,(i+t)%2?0x213b43:0xfff3d6,.045);
}
for(const d of gates) {
 const f=frame(d);
 function arc(i,r,y=0){const a=PI*i/56;return f.point(Math.cos(a)*r,Math.sin(a)*r*.88+y)}
 for(let i=0;i<56;i++){
  for(const [r1,r2,c] of [[12.6,12.74,0xfffcd5],[12.74,13.18,0xffc744],[13.18,13.37,0xfff9c3],[13.37,13.68,0x124755],[13.68,13.79,0xffe0a0]]){
   ground.quad(arc(i,r1),arc(i+1,r1),arc(i+1,r2),arc(i,r2),c);
  }
  if(i%4===0)ground.quad(arc(i,13.84),arc(i+1,13.84),arc(i+1,14.26),arc(i,14.26),0xffeaac);
 }
 for(const s of [-1,1]){
  const p=(x,y)=>f.point(x*s,y);
  ground.quad(p(13,0),p(13.7,4.5),p(14.4,5.4),p(14,-1.4),0x133c47);
  ground.tri(p(14,5.3),p(16.2,4.6),p(14,4),0xff572d);
  ground.tri(f.point(0,10.2),p(1.4,11.7),f.point(0,11.2),0xfff6cf);
 }
}
scene.add(ground.mesh());
const clouds=new THREE.Group();
const puffGeo=new THREE.IcosahedronGeometry(1,1);
const puffMat=new THREE.MeshLambertMaterial({color:0xfffaf0,flatShading:true});
for(let i=0;i<70;i++){
 const x=rand()*900-310,z=rand()*900-450,y=i%3?-43-rand()*29:70+rand()*60;
 for(let j=0;j<6;j++){
  const blob=new THREE.Mesh(puffGeo,puffMat);
  const size=7+rand()*17;
  blob.position.set(x+j*14,y+rand()*5,z+rand()*16);
  blob.scale.set(size*1.75,size*.55,size);
  clouds.add(blob);
 }
}
scene.add(clouds,new THREE.HemisphereLight(0xfff9ed,0x69a3ac,2));
const sun=new THREE.DirectionalLight(0xfff6da,1.6); sun.position.set(-60,120,45); scene.add(sun);
function glider(body,trim,scale){
 const art=new Paint(), nose=V(0,0,-4.35), spine=V(0,.23,1.55);
 for(const s of [-1,1]){
  const point=(x,y,z)=>V(s*x,y,z);
  const fin=point(.53,.38,1.86),root=point(.77,-.19,1.53),tip=point(4.72,.46,2.02);
  const tab=point(3.96,.08,.92),tail=point(0,-.68,2.37);
  art.tri(nose,fin,spine,body,s===1?.73:.94);
  art.tri(nose,root,fin,trim,.91);
  art.tri(fin,spine,tail,trim,.54);
  art.tri(root,fin,tail,body,.56);
  const L=(k)=>nose.clone().lerp(tip,k),R=(k)=>root.clone().lerp(tip,k);
  for(const [l,r,c] of [[0,.55,body],[.55,.62,trim],[.62,.66,body],[.66,.68,trim],[.68,.92,body],[.92,1,trim]]){
   art.quad(L(l),L(r),R(r),R(l),c,s===1?.91:1.05);
  }
  art.tri(tip,tab,nose,body,.8);
  art.tri(tip,tab,point(4.77,.98,2.18),trim);
  // Fold the underside away from the upper wing to avoid overlapping faces.
  art.tri(nose,tail,R(.32),body,.7);
  art.tri(tail,root,R(.32),trim,.62);
  const a=point(3.4,.25,1.99),b=point(3.54,.26,1.99),c=point(3.4,.25,1.74);
  art.tri(a,b,c,0xffba56);
 }
 const mesh=art.mesh();mesh.scale.setScalar(scale);scene.add(mesh);return mesh;
}
const player=glider(0xfff9e5,0xf0311a,1);
const rivals=[glider(0x173952,0x50e1df,.76),glider(0xffbf26,0x402856,.8),glider(0x782b5f,0xffccc7,.77),glider(0x1f907e,0xdfff9b,.8)];
const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshBasicMaterial({color:0x55142a,transparent:true,opacity:.25}));
shadow.rotation.x=-PI/2; shadow.scale.set(3.6,1,1);scene.add(shadow);
function positionCraft(mesh,f,offset,height,bank){
 mesh.position.copy(f.point(offset,height));
 mesh.rotation.set(Math.asin(f.f.y),f.yaw,bank,'YXZ');
}
function renderRace(S){
 const f=frame(S.d),bank=-S.vx*.026;
 positionCraft(player,f,S.x,4.1+.1*Math.sin(S.t*3),bank);
 shadow.position.copy(ribbonPoint(f,S.x,.15));shadow.rotation.z=f.yaw;
 shadow.visible=Math.abs(S.x)<11;
 S.ai.forEach((d,i)=>{
  const x=aiLane(d,i);
  positionCraft(rivals[i],frame(d),x,4.8+.45*i+.6*Math.sin(d*.045+i),-.2*Math.cos(d*.054+i));
 });
 const back=frame(S.d-11);
 camera.position.copy(back.point(S.x*.9,8.2));
 camera.lookAt(frame(S.d+14).point(S.x*.9,5.6));
 camera.rotateZ(bank*.115);
 sky.position.copy(camera.position);
 clouds.position.x=17*Math.sin(S.t*.02);
 renderer.render(scene,camera);
}
