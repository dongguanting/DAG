'use strict';
const $=s=>document.querySelector(s), T=THREE, V=T.Vector3;
const {PI, sin, cos, abs, sqrt, exp, max, min, pow, atan2}=Math, tau=2*PI;
const sat=x=>max(0,min(1,x)), mix=(a,b,u)=>a+(b-a)*u;
const smooth=(l,h,x)=>{const t=sat((x-l)/(h-l));return t*t*(3-2*t)};
const bell=t=>abs(t)>3.5?0:exp(-t*t);
let seed=72;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const jitter=()=>random()*2-1;
function cubic(a,b,c,d,t){
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}
function section(rows,y){
  const last=rows.length-1;
  let i=0;while(i<last-1 && y>rows[i+1][0])i++;
  const a=rows[max(0,i-1)], b=rows[i], c=rows[i+1], d=rows[min(last,i+2)];
  const h=c[0]-b[0], t=sat((y-b[0])/h), s=1-t;
  return b.slice(1).map((v,j)=>{
    const k=j+1;
    return mix(v,c[k],t*t*(1+2*s))+t*s*h*(s*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0]));
  });
}
const scene=new T.Scene(), sculpture=new T.Group();scene.add(sculpture);
const meshes=[];
let positions=[], indices=[];
function surface(nx,ny,point,wrap=false,flip=false){
  let start=positions.length/3, stride=nx+(wrap?0:1);
  for(let j=0;j<=ny;j++)for(let i=0;i<stride;i++){
    const [x,y,z]=point(i/nx,j/ny);
    positions.push(x,-y,z);
    if(i<nx && j<ny){
      let a=start+j*stride+i,b=start+j*stride+(i+1)%stride;
      if(flip)indices.push(a,b,a+stride,b,b+stride,a+stride);
      else indices.push(a,a+stride,b,b,a+stride,b+stride);
    }
  }
}
function bake(name,category,color){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mat=new T.MeshPhongMaterial({color,specular:0x181613,shininess:14,side:T.DoubleSide,shadowSide:T.DoubleSide});
  const mesh=new T.Mesh(geo,mat);
  mesh.name=name;mesh.userData.category=category;
  mesh.castShadow=mesh.receiveShadow=true;
  sculpture.add(mesh);meshes.push(mesh);
  positions=[]; indices=[];
}
function oval(x,y,z,w,h,d,roll=0,turn=0,n=32){
  surface(n,n/2,(u,v)=>{
    const a=u*tau, b=(v-.5)*PI;
    const X=w*sin(a)*cos(b),Y=h*sin(b),Z=d*cos(a)*cos(b);
    const Xr=X*cos(roll)-Y*sin(roll);
    return [x+Xr*cos(turn)+Z*sin(turn),y+X*sin(roll)+Y*cos(roll),z+Z*cos(turn)-Xr*sin(turn)];
  },true);
}
// Parallel transport keeps the grooves of each lock aligned through bends.
function sweep(points,radius,aspect=1,guide=[0,0,1],grooves=0,n=9,m=20){
  const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)),false,'catmullrom',.48);
  let normal=new V(...guide).normalize();const frames=[],phase=random()*tau;
  for(let j=0;j<=m;j++){
    const t=j/m, p=curve.getPoint(t), tangent=curve.getTangent(t);
    if(abs(tangent.dot(normal))>.999)normal.set(1,0,0);
    const side=normal.clone().cross(tangent).normalize();
    normal=tangent.clone().cross(side).normalize();
    frames.push({p,side,normal,r:typeof radius==='function'?radius(t):radius});
  }
  surface(n,m,(u,v)=>{
    const {p,normal,side,r}=frames[Math.round(v*m)], a=u*tau;
    const q=a*grooves+phase+sin(6*v+phase)*.54;
    const l=grooves?r*(1+.056*cos(q)+.026*sin(q*2)+.042*cos(3*a+v*5)):r;
    const x=sin(a)*l,z=cos(a)*l*aspect;
    return [p.x+x*side.x+z*normal.x,p.y+x*side.y+z*normal.y,p.z+x*side.z+z*normal.z];
  },true,true);
  return frames;
}
const taper=t=>pow(max(0,sin(PI*t)),.54);
const headRows=[ // y / half width / sagittal centre / forehead or jaw / occiput
 [42,.01,-9,-9,-9],[50,51,-9,48,-68],[67,87,-7,89,-103],[86,111,-5,116,-130],
 [116,132,-2,139,-151],[149,145,0,151,-162],[190,150,1,155,-170],
 [214,149,3,151,-171],[244,146,5,143,-170],[265,145,6,144,-166],
 [292,149,9,147,-158],[320,146,14,144,-148],[351,137,24,145,-133],
 [379,128,37,146,-110],[405,118,60,141,-74],[432,103,81,143,-21],
 [451,84,96,148,36],[466,59,108,145,78],[477,32,112,135,95],[481,.01,114,114,114]
];
const dorsum=[
 [181,0,16],[202,3,20],[224,7,18],[236,8,16],[248,14,15],[267,26,16],
 [288,42,17],[310,54,19],[325,62,21],[335,63,22],[341,60,21],[347,50,18],
 [351,35,15],[354,21,11],[358,11,9],[365,2,9],[375,0,8]
];
function front(x,y,row=section(headRows,y),nose=section(dorsum,y)){
  const [w,c,f]=row, t=x/w;
  const base=c+(f-c)*pow(max(0,1-t*t),.38);
  let z=0;
  const sign=x<0?-1:1, a=abs(x);
  const g=(cx,cy,sx,sy)=>bell((a-cx)/sx)*bell((y-cy)/sy);
  z+=1.5*sin(x*.033+y*.02)+1.1*sin(.031*y-.08*x)*sin(.021*y);
  if(y<252){
    z+=4*g(53,147,62,55)-7*g(127,212,24,50);
    for(let i=0;i<4;i++){
      const curve=137+16*i+13*pow(a/102,4)+2*sin(.068*x+.4*i)+1.2*cos(.113*x+i)+.8*sin(.167*x);
      const dy=y-curve, weight=(.48+i*.23)*smooth(120,79,a)*(i===3?smooth(14,39,a):1);
      z+=weight*(1.32*bell((dy-5)/5.4)-1.44*bell(dy/1.55));
    }
    const furrow=a-11-(209-y)*.18-2*sin(y*.19+sign);
    z+=(2.7*bell((furrow-7)/6)-2.3*bell(furrow/2.1))*bell((y-203)/21);
    z+=8*g(0,218,23,20);
  }
  // Orbital socket, supraorbital arch, malar plane and tear trough.
  const ey=y-sign*1.5;
  const arch=211+.0048*(a-52)**2+sign*3;
  z+=17*bell((ey-arch)/18)*bell((a-61)/51)-13*g(60,251,42,31)
     +9*g(63,254,32,23)+10*g(83,292,44,29)+6*g(107,274,28,28)
     -6*g(112,335,22,31)+5*g(35,278,14,40);
  const bag=286-.013*(a-58)**2+.038*(a-58)+sign*1.8;
  z+=(3.8*bell((ey-bag+7)/9)-2.5*bell((ey-bag)/2.5)
    -1.9*bell((ey-bag-9+.10*(a-50))/1.95)+1.7*bell((ey-bag-14)/6))*bell((a-62)/31);
  if(a>76&&y<321){
    for(let i=0;i<4;i++){
      const line=ey-254-6*i-(a-93)*(.19*i-.46)-1.2*sin(x*.21+i);
      z+=(1.5*bell((line-4)/4)-1.65*bell(line/1.6))*bell((a-106)/19);
    }
  }
  // Long arched nose, flattened planes of its bridge and raised alae.
  const dx=abs(x+1.8*sin(y*.045)+.7);
  z+=nose[0]*exp(-pow(dx/nose[1],2.18));
  z+=8*g(0,292,31,57)+22*g(26,332,13.6,15)-4*g(39,336,5,13)
    -3.5*g(22,346,11,4)+4*g(7,359,4,14);
  z+=12*g(35,372,46,34)+9*g(84,332,33,35)-5*g(85,407,16,27)
     +4*g(113,377,20,42)+3*g(96,422,17,26);
  const fold=a-42-.68*(y-341)+.0054*(y-341)**2-sign*1.6-sin(y*.14);
  z+=(6*bell((fold-12)/10)-5.4*bell(fold/4)-2*bell((fold-21)/4))*bell((y-372)/41);
  const mouth=y-394+.0038*a*a+.043*x;
  z+=(6*bell((mouth+5)/6)+9*bell((mouth-8)/9)-4.5*bell(mouth/2))*bell(a/48)
    -5*g(54,391,6,6)-5.5*g(3,419,41,8)+11*g(0,443,49,26)+3*g(26,453,15,14);
  z-=3.5*bell((a-56-(y-397)*.21)/3.3)*bell((y-410)/18);
  z+=.048*sin(x*.51+y*.18)*sin(y*.49-x*.19)+.033*sin(x*.7)*cos(y*.7);
  return base+z*smooth(.99,.84,abs(t));
}
function ring(row,t,y){
  const [w,c,,b]=row,x=w*sin(t);
  return [x,y,cos(t)>=0?front(x,y,row):c+(b-c)*pow(-cos(t),.76)];
}
const rows=Array.from({length:361},(_,i)=>{
  const y=42+439*i/360;return [section(headRows,y),section(dorsum,y)];
});
surface(448,360,(u,v)=>{
  const y=42+439*v,[row,nose]=rows[Math.round(v*360)];
  // More samples across the facial planes than at the rear of the skull.
  const theta=u<.75?(u/.75-.5)*PI:PI*.5+4*(u-.75)*PI;
  const [w,c,f,b]=row, x=w*sin(theta);
  return [x,y,cos(theta)>=0?front(x,y,row,nose):c+(b-c)*pow(-cos(theta),.76)];
},true);
bake('Cranium_and_facial_planes','face',0xe2d3be);
for(const s of [-1,1]){
  oval(25*s,335,165,13,12,11,.2*s,.3*s);
  oval(22*s,344.2,174,8.8,3.3,5.7,-.26*s,.18*s);
}
bake('Nasal_wings','face',0xd9c9b4);
for(const s of [-1,1])oval(22*s,345.5,174.8,8,2.8,4,-.27*s,.24*s);
bake('Nares','face',0x826e5b);
function line3(start,end,count,fn){return Array.from({length:count},(_,i)=>fn(mix(start,end,i/(count-1))))}
sweep(line3(-54,54,16,x=>{const y=394-.0038*x*x-.043*x;return [x,y,front(x,y)+1]}),t=>1.8*taper(t),2,[0,0,1],0,10,40);
bake('Lip_line','face',0x937d69);
for(const s of [-1,1]){
  const yc=251+s*1.35, xc=61, label=s<0?'R':'L';
  function eye(d,h){return 146.8-d*.34-(d*d+h*h)*.0148}
  function edge(t,upper){
    const d=29*t;
    const h=(upper?(-10.5-s*1.25):8.5)*pow(max(0,1-t*t),1.19)+1.65-1.6*t+1.5*t*t+.48*sin(5*t+s);
    return [s*(xc+d),yc+h,eye(d,h)];
  }
  surface(76,32,(u,v)=>{
    const t=u*2-1,[x,y]=edge(t,true),Y=mix(y,edge(t,false)[1],v);
    return [x,Y,eye(29*t,Y-yc)];
  },false,s<0);
  bake('Sclera_'+label,'face',0xeaddca);
  for(const upper of [true,false]){
    surface(88,32,(u,v)=>{
      const [x,y,z]=edge(u*2-1,upper), a=sin(PI*u);
      const X=x+s*(2*u-1)*11*v, Y=y+(upper?-1:1)*v*(6+16*a);
      const dz=upper?4.5*bell((v-.22)/.22)-2*bell((v-.57)/.1)+3*bell((v-.8)/.21)
        :3.3*bell((v-.13)/.145)-1.25*bell((v-.34)/.066)+3.2*bell((v-.58)/.24);
      return [X,Y,mix(z,front(X,Y)-1.6,smooth(0,1,v))+dz*a+1-v];
    },false,upper?s>0:s<0);
    sweep(line3(-1,1,21,t=>edge(t,upper)),t=>(upper?2.35:1.82)*taper(t),1.06,[0,0,1],0,10,48);
  }
  bake('Palpebral_folds_'+label,'face',0xdfceb6);
  // Low relief incised iris and pupil, trimmed under both lids.
  function iris(r0,r1,hue,name,depth){
    surface(60,10,(u,v)=>{
      const r=mix(r0,r1,v),d=r*sin(tau*u)-2.2+s*.9;
      const h=max(edge(d/29,true)[1]-yc,min(edge(d/29,false)[1]-yc,r*cos(tau*u)-.8));
      return [s*(xc+d),yc+h,eye(d,h)+depth(v)];
    },true,s<0);
    bake(name+'_'+label,'face',hue);
  }
  iris(.01,10.5,0xb8a389,'Incised_iris',v=>.26+1.06*bell((v-.81)/.14));
  iris(9.6,10.95,0x9d8970,'Limbus',v=>1.32-v);
  iris(0,4.65,0x846d56,'Pupil',v=>.9+.7*v*v);
  oval(s*(xc-2.2)-1.7,yc-3,eye(-2.2,-3)+1,1.76,1.75,1.2);
  bake('Pupil_relief_'+label,'face',0xe9dac6);
  // Scapha, helix and concha in a local plane tilted toward the face.
  function ear(a,b,h){return [s*(146+.69*a+.725*h-.042*b),310+b,6-.725*a+.69*h-.18*b]}
  function auricle(t,r){
    const b=-59*cos(t)*r, a=sin(t)*r*(29-.14*b)+b*.044;
    const z=8+13*bell((r-.84)/.13)-11*bell(r/.46)+8*bell((b-43)/15)-6*r**8;
    return ear(a,b,z);
  }
  surface(84,40,(u,v)=>auricle(u*tau,v),true,s>0);
  surface(84,16,(u,v)=>{
    const [x,y,z]=auricle(u*tau,1),[X,Y,Z]=ear(0,0,-19);
    return [mix(x,X,v*v),mix(y,Y,v*v),mix(z,Z,v)];
  },true,s>0);
  for(const path of [[[1,35,11],[12,16,12],[14,-5,11],[9,-17,12],[-4,-27,12]],[[12,-8,9],[14,-25,12],[11,-37,14]],[[-12,-4,7],[-8,6,13],[-10,15,11]]]){
    sweep(path.map(p=>ear(...p)),t=>5.8*taper(t),1.1,[s,.1,1],0,14,24);
  }
  oval(...ear(-1,47,11),14,17,13,0,0);
  bake('Auricle_'+label,'face',0xd9c8af);
}
const neckRows=[[298,75,-22,86,-125],[361,99,-8,93,-131],[425,104,1,105,-132],
 [483,101,-3,107,-137],[535,109,-10,116,-130],[575,117,-20,108,-128],[611,135,-33,80,-122]];
surface(180,110,(u,v)=>{
  const y=mix(298,611,v),[w,c,f,b]=section(neckRows,y),a=tau*u;
  let x=w*sin(a),z=c+cos(a)*(cos(a)>0?f-c:c-b);
  const tendon=abs(x)-82+(y-437)*.72;
  if(cos(a)>0)z+=(9*bell(tendon/14)-5*bell((tendon-18)/8)+6*bell(x/22)*bell((y-483)/26)
    -2*bell((y-502+abs(x)*.19)/3))*smooth(0,.55,cos(a));
  return [x,y,z+1.8*sin(9*a+y*.045)*sin(5*a)];
},true);
bake('Neck','face',0xd6c5ae);
for(const s of [-1,1]){
  function brow(t,offset=0,height=0){
    const x=s*(27+83*t),y=205+3*s-2*sin(t*PI)+28*t**3+offset;
    return [x,y,front(x,y)+height];
  }
  sweep(line3(0,1,14,t=>brow(t)),t=>10*taper(t)*(1.4-.69*t),.58,[s*.34,0,1],10,40,36);
  for(let j=0;j<74;j++){
    const t0=random()*.85,duration=min(1-t0,.16+.24*random()),dy=jitter()*8;
    const bend=3+jitter()*4;
    sweep(line3(0,1,6,t=>brow(t0+t*duration,dy+4*(t-.5)-bend*sin(PI*t),6.1+2.5*sin(PI*t)-abs(dy)*.26)),t=>(1.35-.7*t)*taper(t),1,[0,0,1],0,6,9);
  }
}
bake('Brows','hair',0xd9c9b1);
for(const s of [-1,1]){
  function whisker(t,u,lift=0,drop=0){
    const x=s*((48+29*t)*u+5*t+2.1*sin(t*5+u*11)*sin(PI*t));
    const y=346+17*u**2+(45-21*u*u+drop+1.6*sin(PI*u)+s*1.9)*t;
    return [x,y,177+9*sin(PI*t)-37*u**2-6*t+lift+1.4*sin(PI*t*2+u*11)];
  }
  surface(85,42,(u,v)=>{
    const [x,y,z]=whisker(v,u);
    return [x,y,z+1.4*sin(u*130+v*6)-10*exp(-v*22)-16*v**9];
  },false,s<0);
  for(let j=0;j<57;j++){
    const u=(j+random())/57,d=jitter()*5,h=jitter()*3, curly=jitter()*4;
    const path=line3(0,1,9,t=>{
      const p=whisker(t,u,h,d);
      p[0]+=curly*sin(t*6);p[2]-=10*(1-t)**7+6*t**7;
      return p;
    });
    sweep(path,t=>3.35*taper(t)*(1.3-.68*t),1.26,[s*.2,.14,1],5,14,17);
    sweep(path.map(([x,y,z])=>[x+s,y+1,z+2.6]),t=>1.13*taper(t),1,[0,0,1],0,6,15);
  }
}
bake('Walrus_moustache','hair',0xdcccb5);
// Coiffure. Each section is an arch around the scalp, cut away at the temples.
const arcs=[[20,2,-24,-20,0],[27,61,47,-83,0],[52,110,109,-130,0],
 [83,143,134,-155,0],[99,157,146,-167,.68],[125,170,148,-184,.91],
 [178,187,145,-197,.96],[216,200,145,-201,.92],[248,211,142,-201,.89],
 [270,214,132,-198,1.13],[291,212,106,-194,1.46],[322,201,85,-185,1.74],
 [354,180,73,-170,1.99],[383,158,57,-150,2.36],[407,90,0,-125,2.82],[415,48,-40,-111,3.1]];
function cap(y,theta,rise=0){
  const [w,f,b]=section(arcs,y),r=cos(theta),sw=sin(theta);
  const rough=3.8*sin(13*theta+y*.052)+2.2*sin(theta*21-y*.038);
  const radius=rise+rough;
  return [(w+radius)*sw,y,(r>0?f:-b)*r+r*radius];
}
surface(170,128,(u,v)=>{
  const y=mix(20,415,v),m=section(arcs,y)[3];
  return cap(y,m+(tau-2*m)*u,-10-30*(u**24+(1-u)**24));
});
bake('Hair_foundation','hair',0xc6b49c);
function lock(points,width,normal,nFine=4){
  const thick=t=>width*pow(max(.00001,sin(PI*t)),.55)*(1.38-.87*t);
  const frames=sweep(points,thick,.68,normal,12,42,32);
  for(let j=0;j<nFine;j++){
    const angle=jitter()*1.44,offset=random()*1.6+.15,r=random()*1.23+.62;
    const line=frames.filter((p,i)=>i%4===0).map(({p,normal,side,r},i)=>{
      const a=angle+.13*sin(i+angle);
      const pos=p.clone().addScaledVector(normal,cos(a)*(.66*r+offset)).addScaledVector(side,sin(a)*(r+offset));
      return pos.toArray();
    });
    sweep(line,t=>r*taper(t),1,normal,0,6,21);
  }
}
for(const s of [-1,1]){
  // Swept, off-centre part above the high forehead.
  for(let j=0;j<13;j++){
    const u=j/12, x=29+s*u*(s>0?80:137), r=8*jitter();
    lock([[x,93+32*u**3,112-38*u*u],[x,76+23*u*u,126-34*u*u],
      [x+s*19,46+24*u*u,113-40*u*u],[x-23+s*12,30+42*u*u+r+7*s,77-40*u*u],
      [x-24+s*21,35+48*u*u+5*s,35-64*u*u],[x+s*65,55+65*u*u,-29-50*u*u],
      [x+s*57,92+89*u*u,-97+17*u*u]],13+random()*7,[0,-.62,.75],6);
  }
  // Lateral waves over the temple and top of the ear.
  for(let i=0;i<15;i++){
    const u=i/14,Y=108+158*u;
    const line=line3(0,1,11,t=>{
      const a=s*(mix(.68+.12*sin(u*3),1.86+.25*u,t)+.07*sin(t*6));
      const y=Y-43*sin(PI*t)+23*sin(t*9+u*2-.8)+t*t*(115-5*u)+jitter()*2.3;
      return cap(y,a,7*sin(PI*t)-46*(1-t)**5+13*t**5);
    });
    lock(line,12+random()*8,[.78*s,-.17,.61],5);
  }
  for(let j=0;j<25;j++){
    const u=j/24, a=mix(1.32,3.19,u), begin=34+random()*49, end=349+55*u+18*jitter(), phase=random()*3;
    const line=line3(0,1,12,t=>{
      const y=mix(begin,end,t), w=.096*sin(t*8+phase)+.055*cos(t*11);
      return cap(y,s*(a+w+.16*t),6*sin(PI*t)+7*cos(13*t+phase)+18*t**9-23*(1-t)**7);
    });
    lock(line,13+random()*9,[s*sin(a),-.19,cos(a)],4);
  }
  for(let j=0;j<17;j++){
    const u=j/16, a=mix(1.28,3.34,u), phase=random()*tau;
    const line=line3(0,1,10,t=>cap(25+182*t+15*cos(t*3+phase),s*(a+.17*sin(t*5)+.16*t),13*sin(PI*t)+4*sin(phase+t*11)-16*t**4));
    lock(line,14+9*random(),[s*sin(a),-.5,cos(a)],4);
  }
  // Waves lifting from above the ears.
  for(let j=0;j<11;j++){
    const u=j/10,y=149+103*u, delta=10*jitter();
    lock([[123*s,y,58],[141*s,y+6+delta*.4,79+delta],[165*s,y-21+delta,71+delta],[194*s,y-28+delta,55+delta],[(211+delta)*s,y-3,24+delta],
      [214*s,y+32+delta,-1],[(212+jitter()*13)*s,y+71,-30]],10+jitter()*3,[.72*s,-.09,.72],4);
  }
  // Individual flyaways and open tips break the silhouette.
  for(let j=0;j<38;j++){
    const theta=mix(1.12,2.52,random()),y0=mix(97,265,random()),length=66+random()*92;
    const phase=random()*tau;
    const line=line3(0,1,9,t=>cap(y0+t*length,s*(theta+.21*t+.12*sin(phase+t*7)),2+t*26+10*sin(8*t+phase)));
    const w=random()*1.6+.7;
    sweep(line,t=>w*taper(t)*(1.75-t*1.5),.8,[s,0,0],4,12,24);
  }
}
for(let j=0;j<30;j++){
  const u=j/29,x=57-146*u,offset=8*jitter(),d=7*jitter();
  const points=[[x,111,99-27*u],[x,86+15*u*u,130-27*u*u],
    [x-13,54+23*u*u,130-24*u*u+d],[x-42,28+51*u*u+offset,94-16*u*u+d],
    [x-66,32+70*u*u+offset,56+d],[x-80,74+62*u*u,26],[x-93,106+63*u*u,-28]];
  const w=3.1+2.6*jitter();
  sweep(points,t=>w*taper(t),.9,[0,-.55,.83],6,20,28);
}
bake('Swept_waves','hair',0xe6d7c0);
const torso=[[385,109,68,-143],[415,170,77,-162],[451,245,81,-173],[476,272,90,-174],
 [510,274,99,-167],[553,269,129,-157],[580,262,169,-149],[611,253,181,-139],[652,231,179,-123],
 [679,193,168,-100],[694,142,137,-78],[697,.1,29,29]];
function coat(a,y){
  const [w,f,b]=section(torso,y),c=cos(a);
  return [w*sin(a),y,c*(c>0?f:-b)+2.6*sin(18*a+y*.021)+1.8*cos(25*a-y*.014)];
}
surface(240,140,(u,v)=>{
  const a=tau*u,[x,y,z]=coat(a,mix(385,697,v));
  const grain=1.26*jitter();
  return [x+grain*sin(a),y,z+grain*cos(a)-69*smooth(125,84,abs(x))*smooth(560,501,y)*smooth(0,.43,cos(a))];
},true);
bake('Tweed_jacket','tailoring',0xc2b39d);
function knit(x,y){
  const [w,f]=section(torso,y);
  return f*sqrt(max(0,1-(x/w)**2))+6;
}
surface(248,150,(u,v)=>{
  const x=(u-.5)*(254-104*v),y=mix(542-27*(2*u-1)**2,687,v);
  const rib=x*.98+sin(y*.15)+1.5*sin(x*.15)*sin(y*.33);
  return [x,y,knit(x,y)+1.3*cos(rib)+.72*cos(1.8*rib)*sin(y*.98)+.5*jitter()-9*v**36];
});
surface(620,55,(u,v)=>{
  const a=tau*u,c=cos(a), w=111+36*v;
  const k=1.7*cos(a*93+.27*sin(v*19))+3*sin(v*PI)+.6*jitter();
  const y=452+77*c+58*v-3*sin(a*2);
  return [(w+k)*sin(a),y,(c>0?133+69*v:126)*c+k*c+29*(1-c*c)-31*exp(-v*15)*max(c,0)-18*v**18];
},true);
bake('Ribbed_crewneck','tailoring',0xdacbb4);
for(const s of [-1,1]){
  const edges=[[382,103,119,-39,-52],[408,108,175,45,-5],[463,114,203,110,52],[527,110,212,138,66],
    [575,95,219,185,103],[602,84,220,195,124],[615,79,175,195,150],[618,78,193,195,143],[640,72,199,191,131],
    [676,65,157,179,125],[689,62,115,159,136]];
  surface(94,178,(u,v)=>{
    const y=mix(382,689,v),[a,b,h,k]=section(edges,y),x=mix(a,b,u);
    let z=mix(h,k,u)+12*sin(PI*u)+4*bell((u-.07)/.052)+.94*jitter()+1.2*sin(y*.067+x*.12);
    z+=smooth(423,487,y)*max(0,knit(x,y)+5-z)+jitter()*.75;
    z-=38*((1-u)**42+u**42)+27*v**36;
    z-=3*bell((u-.46-(y-562)*.005)/.018)*bell((y-583)/37);
    return [s*x,y,z];
  },false,s<0);
}
bake('Notched_lapels','tailoring',0xcdbfa9);
const stone=[[678,.01],[680,69],[686,73],[701,69],[710,82],[717,82],[723,75],[727,75],[729,155],[731,159],[757,159],[760,156],[761,.01]];
for(let i=0;i<stone.length-1;i++){
  const [top,r0]=stone[i],[bottom,r1]=stone[i+1];
  surface(144,1,(u,v)=>{
    const a=tau*u,r=mix(r0,r1,v),p=i>6?.48:1;
    const signed=x=>Math.sign(x)*pow(abs(x),p);
    return [r*signed(sin(a)),mix(top,bottom,v),27+r*signed(cos(a))*(i>6?.77:1)];
  },true);
}
bake('Carved_stone_socle','stone',0xb9aa95);

//VIEWER
const clean=new URLSearchParams(location.search).get('render')==='1';
if(clean)document.querySelectorAll('header,section,nav,footer').forEach(e=>e.hidden=true);
const canvas=$('#view');
const renderer=new T.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const cam=new T.OrthographicCamera(-640,640,368,-368,1,2001);
cam.position.z=1000;
function light(color,power,x,y,z){
  const sun=new T.DirectionalLight(color,power);sun.position.set(x,y,z);scene.add(sun);return sun;
}
const key=light(0xfff8ef,2.63,675,588,523);key.castShadow=true;
Object.assign(key.shadow.camera,{left:-492,right:492,top:492,bottom:-492,near:1,far:1900});
key.shadow.camera.updateProjectionMatrix();
key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00048;key.shadow.normalBias=.86;key.shadow.radius=3;
scene.add(new T.HemisphereLight(0xe4ecff,0xffdebf,.67));
light(0xe8eeff,.37,-660,285,290);
light(0xfff4dc,2.23,-310,280,-490);
light(0xfff4dc,1.33,320,90,-390);
const target=new T.WebGLRenderTarget(1,1);
target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
const post=new T.Scene(), screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
const pass=new T.ShaderMaterial({
  uniforms:{beauty:{value:target.texture},zMap:{value:target.depthTexture},resolution:{value:new T.Vector2()},scale:{value:1},ground:{value:0}},
  vertexShader:`varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D beauty,zMap;
  uniform vec2 resolution;
  uniform float scale,ground;
  varying vec2 uv0;
  float getZ(vec2 p){return -2000.*texture2D(zMap,p).x;}
  float hash(vec2 p){return fract(52.982*.999*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){
    vec2 uv=uv0, pixel=1./resolution, xy=(uv-.5)*resolution/scale;
    float d=getZ(uv),rnd=hash(gl_FragCoord.xy);
    vec3 color;
    if(d< -1999.){
      color=mix(vec3(.011,.013,.016),vec3(.052,.056,.061),exp(-dot(xy,xy)/246000.));
      vec2 p=(xy-vec2(-18.,ground))/vec2(195.,19.);
      color*=1.-.78*exp(-dot(p,p));
    }else{
      vec2 a=vec2(getZ(uv+vec2(pixel.x,0.)),getZ(uv+vec2(0.,pixel.y)))-d;
      vec2 b=d-vec2(getZ(uv-vec2(pixel.x,0.)),getZ(uv-vec2(0.,pixel.y)));
      vec3 N=normalize(vec3(-mix(a,b,step(abs(b),abs(a)))*scale,1.));
      vec2 dir=vec2(cos(rnd*6.283),sin(rnd*6.283));
      float occ=0.;
      for(int i=0;i<36;i++){
        float f=(float(i)+rnd)/36.;
        float r=1.2+40.*f*f;
        vec2 delta=floor(dir*r*scale+.5);
        vec3 diff=vec3(delta/scale,getZ(uv+delta*pixel)-d);
        float len=length(diff)+.01;
        occ+=max(0.,dot(N,diff)/len-.095)*smoothstep(0.,1.,len)*(1.-smoothstep(14.,66.,len));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      color=texture2D(beauty,uv).rgb*exp(-.139*occ);
      color*=1.+.042*(rnd-.5);
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`
});
post.add(new T.Mesh(new T.PlaneGeometry(2,2),pass));
const views={all:[390,797,602],portrait:[304,662,496],face:[326,627,416],hair:[214,459,503],tailoring:[537,376,608],stone:[718,165,380]};
let yaw,pitch,zoom,part,wire,panX,panY;
function render(){
  const w=innerWidth,h=innerHeight;if(!w||!h)return;
  const ratio=min(2,max(1.45,devicePixelRatio),2050/max(w,h));
  const W=Math.round(w*ratio),H=Math.round(h*ratio);
  if(canvas.width!==W||canvas.height!==H){renderer.setSize(W,H,false);target.setSize(W,H)}
  const [center,height,width]=views[part];
  const margin=!clean&&(w<=900||h<=480)&&h>350?95:0;
  const scale=min((h-margin)/height,w/width)*zoom;
  cam.top=h/(2*scale);cam.bottom=-cam.top;cam.right=w/(2*scale);cam.left=-cam.right;cam.updateProjectionMatrix();
  sculpture.rotation.set(pitch*PI/180,yaw*PI/180,0,'XYZ');
  sculpture.position.set(0,center,0).applyQuaternion(sculpture.quaternion);
  sculpture.position.x+=panX/scale;sculpture.position.y-=panY/scale;
  pass.uniforms.resolution.value.set(W,H);pass.uniforms.scale.value=scale*ratio;
  pass.uniforms.ground.value=['all','stone'].includes(part)?center-760-panY/scale:-5000;
  renderer.setRenderTarget(target);renderer.render(scene,cam);
  renderer.setRenderTarget(null);renderer.render(post,screen);
}
function parts(){
  for(const mesh of meshes){
    const group=mesh.userData.category;
    mesh.visible=part==='all'||part===group||part==='portrait'&&['face','hair'].includes(group);
    mesh.material.wireframe=wire;
  }
  $('#part').value=part;$('#clay').setAttribute('aria-pressed',String(wire));
}
function reset(){
  yaw=17;pitch=3;zoom=1;part='all';wire=false;panX=panY=0;parts();render();
}
function inspect(){
  return {yaw,pitch,zoom,part,wireframe:wire,panX,panY,groups:meshes.filter(m=>m.visible).map(m=>m.name),
    vertices:meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0)};
}
window.lab={reset,inspect};
$('#reset').onclick=reset;
$('#part').onchange=e=>{part=e.target.value;zoom=1;panX=panY=0;pitch=part==='stone'?14:0;parts();render()};
$('#clay').onclick=()=>{wire=!wire;parts();render()};
document.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{
  yaw=Number(b.dataset.angle);pitch=panX=panY=0;zoom=1;render()
});
function limit(){pitch=min(78,max(-78,pitch));zoom=min(4.5,max(.56,zoom));render()}
const pointers=new Map();
function distance(){
  const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y);
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const last=pointers.get(e.pointerId),dx=e.x-last.x,dy=e.y-last.y;
  const pinch=pointers.size===2?distance():0;
  pointers.set(e.pointerId,e);
  if(pinch>1){zoom*=distance()/pinch;panX+=dx*.5;panY+=dy*.5}
  else if(e.shiftKey||e.buttons===2){panX+=dx;panY+=dy}
  else{yaw+=dx*.44;pitch+=dy*.38}
  limit();
};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{
  e.preventDefault();const old=zoom;zoom=min(4.5,max(.56,zoom*exp(-e.deltaY*.0013)));
  panX+=(e.x-innerWidth/2-panX)*(1-zoom/old);panY+=(e.y-innerHeight/2-panY)*(1-zoom/old);limit();
};
canvas.onkeydown=e=>{
  if(e.key==='ArrowLeft')yaw-=8;else if(e.key==='ArrowRight')yaw+=8;
  else if(e.key==='ArrowUp')pitch-=7;else if(e.key==='ArrowDown')pitch+=7;
  else if(e.key==='+')zoom*=1.12;else if(e.key==='-')zoom/=1.12;else return;
  e.preventDefault();limit();
};
$('#export').onclick=()=>{
  const chunks=['# Albert Einstein | Princeton portrait\n'];let offset=1;
  for(const mesh of meshes)if(mesh.visible){
    let block='g '+mesh.name+'\n';
    const p=mesh.geometry.attributes.position.array,idx=mesh.geometry.index.array;
    for(let i=0;i<p.length;i+=3){
      block+='v '+p[i].toFixed(4)+' '+(p[i+1]+761).toFixed(4)+' '+p[i+2].toFixed(4)+'\n';
      if(i%30000===0){chunks.push(block);block=''}
    }
    for(let i=0;i<idx.length;i+=3){
      block+='f '+(offset+idx[i])+' '+(offset+idx[i+1])+' '+(offset+idx[i+2])+'\n';
      if(i%30000===0){chunks.push(block);block=''}
    }
    chunks.push(block);offset+=p.length/3;
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:'text/plain'}));
  a.download='Einstein-'+part+'.obj';a.click();URL.revokeObjectURL(a.href);
};
window.addEventListener('resize',render);
reset();
