'use strict';
const T = THREE, tau = 2*Math.PI;
const model = new T.Group();
const parts = {}, finishes = {}, layers = [];
const separation = {value:0};
function group(parent, x=0, y=0, z=0) {
  const g = new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
}
function layer(name, x,y,z) {
  const g = group(model); g.name = name;
  parts[name] = g;
  layers.push([g,new T.Vector3(x,y,z)]);
  return g;
}
const base=layer('Plinth',0,0,0), shell=layer('Enamel',0,1.05,0),
  plate=layer('Chassis',0,2,0), spring=layer('Spring',-4.73,3.06,1.75),
  train=layer('Gears',-6.15,3.55,.53), drum=layer('Cylinder',7.47,3.15,-.94),
  comb=layer('Comb',6.52,3.47,-2.83), lid=layer('Cover',0,7.96,0),
  key=layer('Winder',-4.95,6.12,.81);

// A small analytical studio reflected in the polished and satin finishes.
const vert = `
varying vec3 w,n,p;
void main(){
 p=position;
 w=(modelMatrix*vec4(p,1.)).xyz;
 n=(vec4(normalMatrix*normal,0.)*viewMatrix).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const frag = `
varying vec3 w,n,p;
uniform vec3 tint;
uniform float metal, shine, alpha, focus, deck, split;
float box2(vec2 q,vec2 size){vec2 h=abs(q)-size;return length(max(vec2(0.),h))+min(max(h.x,h.y),0.);}
float light(float x,float c,float a,float b){return 1.-smoothstep(a,b,abs(x-c));}
void main(){
 vec3 N=normalize(n), V=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
 vec3 R=reflect(-V,N);
 float f=pow(1.-abs(dot(N,V)),3.);
 float top=dot(N,normalize(vec3(-.48,1.,.26)));
 float side=dot(N,normalize(vec3(.72,.44,-.53)));
 float soft=.52+.19*N.y+.25*max(0.,top)+.17*max(0.,side);
 float u=R.y+.22*R.x;
 float env=.28+.31*smoothstep(-.3,.13,R.y)+.31*max(0.,R.y);
 env+=.31*light(u,.44,.07,.29)+.65*light(R.x,-.65,.03,.18);
 env+=.65*light(u,-.48,.02,.21)+.49*light(R.z,-.52,.02,.12);
 env-=.31*light(u,.03,.026,.14);
 env+=.75*light(u,.78,.02,.1)*smoothstep(-.3,.4,-R.z);
 float pin=light(u,.59,.002,.028)+light(R.x,.62,.003,.034)+light(u,-.21,.004,.042);
 vec3 c=tint*mix(soft,env,metal);
 c+=shine*(.07*env+.075*pin+.29*f+.40*max(env-1.25,0.));
 c+=metal*vec3(1.,.96,.9)*(.13*pin+.2*max(0.,env-1.));
 if(deck>.5){
   vec2 q=w.xz;
   float d=min(length(q-vec2(-2.33,.78))-1.02,box2(q-vec2(1.32,1.06),vec2(2.06,.52)));
   d=min(d,box2(q-vec2(1.32,-.61),vec2(2.02,1.04)));
   d=min(d,box2(q-vec2(-2.,-1.),vec2(.84,.55)));
   c*=1.-.60*(1.-smoothstep(-.12,.30,d))*(1.-split);
   c*=.78+.22*smoothstep(0.,.20,abs(box2(q,vec2(3.87,2.18))));
 }
 float noise=fract(sin(dot(p.xz+p.y*vec2(5.7,12.4),vec2(112.7,375.1)))*7359.1);
 c+=(noise-.5)*(.014+.035*metal);
 c=mix(c,c*vec3(1.08,.77,.55)+vec3(.35,.09,.02),focus*.68);
 float a=alpha;
 if(alpha<1.){
   c=tint+.14*env+.27*pin+f*.38;
   a=alpha+f*.48+.055*pin+.22*max(env-1.23,0.)+.14*focus;
   c+=focus*vec3(.65,.12,.02);
 }
 gl_FragColor=vec4(c,a);
}`;
const colors = {
 ivory:[0xfff7e8,0,.69], pearl:[0xe8e1d3,0,.51], shadow:[0x4d4942,.3,.26],
 navy:[0x172b51,.16,.48,1,1], blue:[0x132649,.23,.46], black:[0x101827,.12,.16],
 gold:[0xefbb67,.92,.49], pale:[0xffd790,.85,.48], dark:[0xa46b2e,.91,.45],
 nickel:[0xeadfc9,.9,.42], steel:[0xaab6c6,.88,.45], red:[0xe12810,.11,.91],
 glass:[0x151719,0,0,.105], smoke:[0x302318,0,0,.44]
};
function finish(owner, id) {
  const tag=owner.name+id;
  if(!finishes[tag]){
    const [hex,metal,shine,alpha=1,deck=0]=colors[id];
    const tint=new T.Color(hex).convertLinearToSRGB();
    const uniforms={split:separation};
    for(const [k,value] of Object.entries({tint,metal,shine,alpha,deck,focus:0})) uniforms[k]={value};
    const mat=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,
      transparent:alpha<1,depthWrite:alpha===1,side:T.FrontSide});
    mat.name=id; mat.owner=owner.name; finishes[tag]=mat;
  }
  return finishes[tag];
}
function mesh(parent,id,geo,x=0,y=0,z=0) {
  let owner=parent;
  while(owner.parent!==model)owner=owner.parent;
  const obj=new T.Mesh(geo,finish(owner,id));
  obj.position.set(x,y,z); parent.add(obj);
  obj.userData.part=owner.name;
  if(id==='glass')obj.renderOrder=5;
  return obj;
}
const shapes=new Map();
function cached(k,fn){ if(!shapes.has(k)) shapes.set(k,fn()); return shapes.get(k); }
function block(g,m,x,y,z,a,b,c) {
  return mesh(g,m,cached([a,b,c].join(),()=>new T.BoxGeometry(a,b,c)),x,y,z);
}
function disk(g,m,x,y,z,r,h,s=64){
  return mesh(g,m,cached('d'+[r,h,s],()=>new T.CylinderGeometry(r,r,h,s)),x,y,z);
}
function hoop(g,m,x,y,z,r,t) {
  const obj=mesh(g,m,cached('r'+[r,t],()=>new T.TorusGeometry(r,t,10,84)),x,y,z);
  obj.rotation.x=Math.PI/2;return obj;
}
function screw(g,x,y,z,r=.067,id='pale'){
  disk(g,'black',x,y,z,r*1.25,.022,28);
  disk(g,id,x,y+.015,z,r,.031,28);
  block(g,'dark',x,y+.031,z,r*1.62,.003,r*.26).rotation.y=(x*11+z*7)%3;
}
// Sweep a rounded rectangle through a list of [height, inset] pairs.
// Returning down the inside wall creates the open frame of the case.
function profile(g,m,width,depth,radius,path,solid=true,x=0,z=0) {
  const v=[], indices=[], steps=18, count=4*(steps+1);
  for(const [h,inset] of path){
    const r=radius-inset;
    for(let j=0;j<4;j++)for(let i=0;i<=steps;i++){
      const a=(j+i/steps)*tau/4;
      v.push((j===0||j===3?1:-1)*(width/2-radius)+r*Math.cos(a),h,
        (j<2?1:-1)*(depth/2-radius)+r*Math.sin(a));
    }
  }
  for(let k=0;k<path.length-1;k++)for(let j=0;j<count;j++){
    const a=k*count+j,b=k*count+(j+1)%count;
    indices.push(a,a+count,b,b,a+count,b+count);
  }
  if(solid) {
    for(const k of [0,path.length-1]){
      const center=v.length/3; v.push(0,path[k][0],0);
      for(let i=0;i<count;i++){
        const a=k*count+i,b=k*count+(i+1)%count;
        indices.push(center,k?b:a,k?a:b);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setIndex(indices); geo.computeVertexNormals();
  return mesh(g,m,geo,x,0,z);
}
function slab(g,id,w,d,r,b,t,bevel,x=0,z=0) {
  const a=bevel;
  return profile(g,id,w,d,r,[[b,a+.012],[b,a],[b+a*.29,a*.29],[b+a,0],
    [t-a,0],[t-a*.29,a*.29],[t,a],[t,a+.012]],true,x,z);
}
slab(base,'pearl',9.68,6.32,.46,.035,.23,.091);
slab(base,'ivory',9.49,6.13,.43,.184,.315,.061);
slab(base,'ivory',9.21,5.86,.40,.285,.51,.094);
slab(base,'shadow',7.94,4.8,.69,.499,.59,.035);
profile(shell,'ivory',8.58,5.43,.89,[
  [.57,.43],[.57,.23],[.60,.13],[.68,.05],[.8,.01],[1.04,0],[1.21,.018],
  [1.32,.057],[1.39,.116],[1.43,.19],[1.44,.235],[1.44,.282],[1.42,.325],
  [1.37,.36],[.83,.36],[.75,.39],[.69,.47],[.68,.50],[.68,.52]
]);
slab(plate,'black',7.815,4.675,.539,.91,1.085,.06);
slab(plate,'navy',7.8,4.66,.534,1.037,1.185,.049);
for(const x of [-3.52,3.52]) for(const z of [-2,2])screw(plate,x,1.19,z,.081);
for(const x of [-1.14,.23,1.6,2.97])screw(plate,x,1.19,1.995,.057);

// Smoked cover and rolled lip
profile(lid,'smoke',7.97,4.82,.60,[[1.415,0],[1.454,0],[1.466,.017],[1.466,.053],[1.42,.06],[1.415,0]],false);
profile(lid,'glass',7.94,4.79,.587,[[1.434,0],[1.88,0],[1.958,.018],[2.05,.071],[2.118,.167],[2.145,.256],[2.148,.32],[2.148,.36]]);
profile(lid,'smoke',7.945,4.795,.59,[[1.46,0],[1.478,0],[1.48,.019]],false);

// Vermilion ball on a turned spindle
const knob=group(key,-3.16,0,-1.25);
disk(knob,'blue',0,1.27,0,.277,.16);
disk(knob,'dark',0,1.685,0,.102,.75);
disk(knob,'gold',0,1.99,0,.165,.27);
disk(knob,'black',0,2.153,0,.242,.045);
disk(knob,'gold',0,2.196,0,.206,.051);
disk(knob,'dark',0,2.267,0,.136,.108);
hoop(knob,'pale',0,2.3,0,.128,.023);
mesh(knob,'red',new T.SphereGeometry(.276,56,36),0,2.55,0).scale.set(1,.93,1);

// Toothed rims are extruded as a single silhouette. Adjacent wheels
// share a pitch and carry one another's angular phase.
function cog(g,R,teeth,h,id,cut=0){
  const shape=new T.Shape();
  for(let i=0;i<teeth;i++){
    for(const [fraction,delta] of [[0,-.032],[.18,-.032],[.32,.031],[.65,.031],[.8,-.032]]){
      const a=(i+fraction)*tau/teeth, x=(R+delta)*Math.cos(a), y=(R+delta)*Math.sin(a);
      if(!i&&!fraction)shape.moveTo(x,y);else shape.lineTo(x,y);
    }
  }
  shape.closePath();
  if(cut){const hole=new T.Path();hole.absarc(0,0,cut,0,tau,true);shape.holes.push(hole);}
  const geo=new T.ExtrudeGeometry(shape,{depth:h,steps:1,curveSegments:44,
    bevelEnabled:true,bevelThickness:.006,bevelSize:.005,bevelSegments:1});
  const obj=mesh(g,id,geo,0,-h/2,0);
  obj.rotation.x=-Math.PI/2;
}
function spokes(g,r,thickness,count,id,y=0){
  for(let i=0;i<count;i++){
    const arm=group(g,0,y);arm.rotation.y=i*tau/count;
    block(arm,id,r/2,0,0,r,.046,thickness);
  }
}
const wheel=group(spring,-2.382,1.341,.785);
disk(wheel,'black',0,-.083,0,1.051,.121,96);
cog(wheel,1.05,42,.063,'gold');
disk(wheel,'dark',0,.119,0,.974,.158,96);
disk(wheel,'black',0,.195,0,.911,.022,96);
hoop(wheel,'pale',0,.186,0,.941,.038);
const coils=[];
for(let i=0;i<=336;i++){
  const a=tau*i/42,r=.163+i*.00218;
  coils.push(new T.Vector3(r*Math.sin(a),.227,r*Math.cos(a)));
}
mesh(wheel,'gold',new T.TubeGeometry(new T.CatmullRomCurve3(coils),336,.021,6,false));
disk(wheel,'dark',0,.264,0,.178,.143);
const fly=group(wheel,0,.322,0);
const rim=mesh(fly,'gold',new T.ExtrudeGeometry((()=>{
  const ring=new T.Shape(),hole=new T.Path();
  ring.absarc(0,0,.892,0,tau,false); hole.absarc(0,0,.727,0,tau,true);
  ring.holes.push(hole);return ring;
})(),{depth:.042,curveSegments:64,bevelSize:.009,bevelThickness:.009,bevelSegments:2}),0,-.021,0);
rim.rotation.x=-Math.PI/2;
spokes(fly,.764,.156,3,'gold');
hoop(fly,'pale',0,.023,0,.873,.008);
disk(fly,'gold',0,.016,0,.261,.082);
disk(fly,'dark',0,.066,0,.185,.045);
disk(fly,'pale',0,.095,0,.141,.036);
screw(fly,0,.12,0,.085,'nickel');
const gears=[];
for(const [x,z,n] of [[-2.04,-.779,22],[-1.111,-.472,17],[-1.173,.2,10],[-2.524,-1.618,17]]){
  const r=n*.025;
  disk(train,'black',x,1.234,z,r*.8,.08);
  disk(train,'dark',x,1.286,z,r*.76,.044);
  const rotor=group(train,x,1.341,z); gears.push({rotor,n});
  cog(rotor,r,n,.059,'gold',r*.68);
  spokes(rotor,r*.75,r*.199,5,'pale');
  disk(rotor,'gold',0,.055,0,.126,.108);
  disk(rotor,'dark',0,.136,0,.076,.108);
  hoop(rotor,'pale',0,.062,0,r*.80,.009);
  screw(rotor,0,.211,0,.068);
}
function strut(g,x1,z1,x2,z2,y,t){
  const len=Math.hypot(z2-z1,x2-x1);
  block(g,'gold',(x1+x2)/2,y,(z1+z2)/2,len,.058,t).rotation.y=Math.atan2(z1-z2,x2-x1);
  for(const [x,z] of [[x1,z1],[x2,z2]])disk(g,'gold',x,y,z,t*.72,.058,32);
}
strut(train,-2.524,-1.618,-2.04,-.779,1.506,.121);
strut(train,-2.04,-.779,-1.111,-.472,1.506,.118);
strut(train,-1.111,-.472,-1.173,.2,1.506,.107);
strut(train,-1.173,.2,-.904,.648,1.506,.108);
disk(train,'dark',-.904,1.381,.648,.089,.26);
screw(train,-.904,1.54,.648);

// Drum with stepped journals and two fluted end bands.
const axle=group(drum,1.284,1.558,1.085);
const roller=group(axle);roller.rotation.z=-Math.PI/2;
disk(roller,'gold',0,0,0,.392,3.83,112);
disk(roller,'dark',0,0,0,.115,4.58);
for(const s of [-1,1]){
  disk(roller,'dark',0,s*1.903,0,.405,.043);
  disk(roller,'pale',0,s*1.943,0,.412,.042);
  disk(roller,'gold',0,s*1.99,0,.364,.055);
  disk(roller,'pale',0,s*2.035,0,.185,.082);
  hoop(roller,'dark',0,s*1.84,0,.391,.009);
  hoop(roller,'pale',0,s*1.811,0,.391,.008);
  const bearing=group(drum,1.284+s*2.124,1.195,1.085);
  slab(bearing,'blue',.185,1.352,.084,0,.176,.038);
  block(bearing,'gold',0,.24,0,.125,.36,.478);
  disk(bearing,'gold',0,.39,0,.239,.13).rotation.z=tau/4;
  disk(bearing,'dark',s*.073,.39,0,.153,.039).rotation.z=tau/4;
  disk(bearing,'pale',s*.096,.39,0,.119,.039).rotation.z=tau/4;
  for(const z of [-.51,.51])screw(bearing,0,.179,z,.058);
}
const endGear=group(roller,0,-2.284,0);
cog(endGear,.305,20,.048,'gold',.172);
spokes(endGear,.185,.057,5,'gold');
disk(endGear,'gold',0,0,0,.137,.087);
slab(drum,'blue',3.97,.253,.104,1.189,1.324,.047,1.284,1.786);
slab(drum,'gold',3.9,.14,.055,1.324,1.388,.023,1.284,1.786);
for(const x of [-.522,3.09])screw(drum,x,1.388,1.786,.048);

// Tuned strips pivot from the bridge. The pin phase is the exact inverse
// of the cylinder angle at each score event.
slab(comb,'blue',4.154,1.36,.155,1.189,1.63,.062,1.284,-1.075);
slab(comb,'dark',4.023,.743,.117,1.628,1.938,.041,1.284,-1.206);
slab(comb,'gold',4.084,.398,.122,1.923,2.003,.034,1.284,-1.477);
for(const x of [-.58,.66,1.907,3.148])screw(comb,x,2.004,-1.477,.078,'nickel');
block(comb,'gold',1.284,1.89,-.87,3.96,.061,.158);
const tines=[], lane=i=>1.284+(i-15.5)*.113;
for(let i=0;i<32;i++){
  const t=group(comb,lane(i),1.974,-1.284);tines.push(t);
  const len=2.246-.019*Math.sin(i*.14);
  block(t,'nickel',0,0,len/2,.086,.044,len);
  block(t,'steel',0,-.014,len-.023,.081,.056,.041);
  block(t,'steel',0,-.043,.423+i*.022,.081,.061,.192);
}
const step=.197, period=64*step, contact=-.308;
const tune=[12,19,24,26,28,24,19,16,9,16,21,24,28,26,24,19,
  5,12,17,21,24,21,17,12,7,14,19,23,26,23,19,14,
  4,11,16,19,23,28,31,28,9,16,21,24,28,24,21,19,
  5,12,17,21,26,24,21,17,7,14,19,23,24,19,16,12];
const score=[];
function pin(beat,idx){
  const at=step*beat, a=contact-at*tau/period;
  const peg=group(axle,lane(idx)-1.284,0,0);peg.rotation.x=a;
  disk(peg,'dark',0,.396,0,.033,.014,12);
  disk(peg,'pale',0,.421,0,.021,.053,12);
  score.push({at,idx});
}
const harmony=[7,19,4,21,0,17,2,19,11,16,4,21,0,17,2,16];
tune.forEach((note,i)=>{pin(i,note);
  if(i%4===0)pin(i,harmony[i/4]);
  if(i%8===2)pin(i,note-12);
});
score.sort((a,b)=>a.at-b.at);
function pose(time){
  const angle=tau*time/period;
  axle.rotation.x=angle;
  wheel.rotation.y=-angle*10/42;
  gears.forEach(({rotor,n},i)=>rotor.rotation.y=(i===0?1:-1)*angle*10/n+i*.126);
  knob.rotation.y=-angle*10/42;
  const bend=new Float32Array(tines.length);
  for(const {at,idx} of score){
    const dt=((time-at+.1+period)%period)-.1;
    if(dt<0)bend[idx]=.022*Math.max(0,1+dt/.074);
    else if(dt<.34)bend[idx]=.022*Math.cos(dt*116)*Math.exp(-dt*11);
  }
  tines.forEach((t,i)=>t.rotation.x=-bend[i]);
}
pose(0);
