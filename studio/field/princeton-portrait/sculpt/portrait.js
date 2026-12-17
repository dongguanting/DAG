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
  // Use a common deformation field so eyelids, brows, whiskers and skin stay registered.
  if(category==='face'||category==='hair'){
    for(let i=0;i<positions.length;i+=3){
      const x=positions[i],y=-positions[i+1],z=positions[i+2],a=abs(x);
      const mask=smooth(20,142,z),chin=bell((y-441)/68),jaw=bell((y-419)/96);
      const socket=bell((y-242)/46)*bell((a-64)/44);
      const asym=sin(x*.022)*bell((y-306)/128);
      const breadth=1-.022*jaw+.007*socket*mask+.066*bell((y-149)/79);
      positions[i]=x*breadth*(1-.011*bell((y-430)/38))-1.9*mask+1.8*sin(y*.023)*mask;
      const jawline=bell((y-461)/56)*smooth(-42,5,z)*smooth(194,22,z);
      positions[i+1]=-y+mask*(1.6*socket-3*chin+1.2*asym)+jawline*(8+5*smooth(19,87,a));
      // Project the cheeks and curl the nose into the philtrum. Apply the same
      // continuous adjustment to brows, eye sockets, lips and whiskers.
      const lower=bell((y-340)/27)*bell(a/49);
      const philtrum=bell((y-362)/49)*bell(a/59);
      const jowl=bell((y-389)/65)*bell((a-99)/34);
      positions[i+2]=z+mask*(-3*chin+3.3*bell((y-314)/62)+1.7*asym-2.5*lower
        +6.4*philtrum+10.8*jowl+10*bell((a-81)/28)*bell((y-429)/48)+3.6*bell((y-330)/28)*bell(a/16)
        +5.4*bell((y-395)/32)*bell(a/55)+3.6*bell((y-251)/40)*bell((a-56)/47));
      if(name==='Hair_foundation'||name==='Swept_waves'){
        const spread=smooth(105,197,a),back=smooth(30,-95,z);
        const knot=sin(.048*y+.026*z+.014*x)+.52*sin(y*.095-.039*z);
        const bend=smooth(67,209,y)*(.67*back+.91*spread);
        positions[i]+=Math.sign(x)*bend*(2+5.2*knot)+sin(.046*y+.038*z)*4;
        positions[i+1]+=bend*(5.1*sin(.055*z+.03*x)-2*knot)
          -4*bell((y-104)/53)*smooth(60,122,z);
        // Clear the helix, tuck wisps into the swept mass above the ear.
        const rim=bell((z-27)/35)*bell((y-323)/54)*smooth(107,137,a)*smooth(189,153,a)
        positions[i+2]-=26*rim;
        positions[i+2]+=bend*(3.9*knot+3.1*sin(y*.052+x*.088))-18*back*bell((y-201)/120);
      }
    }
  }
  if(category==='tailoring'){
    for(let i=0;i<positions.length;i+=3){
      const x=positions[i],y=-positions[i+1];
      positions[i]=x*(1+.067*smooth(83,242,abs(x)));
      positions[i+1]=-y+6*smooth(124,211,abs(x))*bell((y-450)/105);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mat=new T.MeshPhongMaterial({color,specular:0x0c0c0c,shininess:14,side:T.DoubleSide,shadowSide:T.DoubleSide});
  // A procedural cast-plaster finish. Work in object space so the pores
  // and the broad marks left by the modelling tool follow the sculpture.
  mat.customProgramCacheKey=()=>category;
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 plasterP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nplasterP=position;');
    const strength=category==='face'?1.05:category==='tailoring'?.76:category==='stone'?.43:.55;
    shader.fragmentShader=`
      varying vec3 plasterP;
      float grainHash(vec3 p){
        p=fract(p*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float plaster(vec3 p){
        vec3 a=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        vec3 b=vec3(1.,0.,0.);
        return mix(
          mix(mix(grainHash(a),grainHash(a+b),u.x),mix(grainHash(a+b.yxz),grainHash(a+b+b.yxz),u.x),u.y),
          mix(mix(grainHash(a+b.yzx),grainHash(a+b+b.yzx),u.x),mix(grainHash(a+b.yxz+b.yzx),grainHash(a+1.),u.x),u.y),
          u.z)-.5;
      }
    `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 pp=plasterP;
      float pit=plaster(pp*.89);
      float small=plaster(pp*.326);
      float tool=plaster(pp*.091);
      float relief=(.053*pit+.119*small+.41*tool+.65*plaster(pp*.042))*${strength};
      vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
      vec3 dX=cross(py,normal),dY=cross(normal,px);
      float determinantN=dot(px,dX);
      vec3 grad=dFdx(relief)*dX+dFdy(relief)*dY;
      normal=normalize(normal-sign(determinantN)*grad/max(abs(determinantN),.004));
      diffuseColor.rgb*=1.+.068*tool+.052*pit+.044*small+.066*plaster(pp*.058);
      // Contact darkening below the jaw and around the nasolabial crease.
      vec2 cheek=vec2(abs(pp.x),-pp.y);
      vec2 j=(cheek-vec2(78.,405.))/vec2(14.,56.);
      vec2 under=(cheek-vec2(0.,393.))/vec2(55.,14.);
      vec2 neck=(cheek-vec2(42.,481.))/vec2(92.,32.);
      diffuseColor.rgb*=1.-smoothstep(72.,140.,pp.z)*(.39*exp(-dot(j,j))+.38*exp(-dot(under,under))+.65*exp(-dot(neck,neck)));
    `);
  };
  const mesh=new T.Mesh(geo,mat);
  mesh.name=name;mesh.userData.category=category;
  if(category==='hair'&&['Swept_waves','Hair_foundation'].includes(name)){
    geo.scale(1.012,.983,1);
    geo.translate(-1,0,11);
  }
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
    const l=grooves?r*(1+.046*cos(q)+.023*sin(q*2)+.046*cos(3*a+v*5)):r;
    const x=sin(a)*l,z=cos(a)*l*aspect;
    return [p.x+x*side.x+z*normal.x,p.y+x*side.y+z*normal.y,p.z+x*side.z+z*normal.z];
  },true,true);
  return frames;
}
const taper=t=>pow(max(0,sin(PI*t)),.54);
const headRows=[ // y / half width / sagittal centre / forehead or jaw / occiput
 [42,.01,14,14,14],[51,49,16,62,-51],[66,82,17,95,-93],[87,105,17,126,-122],
 [118,127,15,157,-145],[150,133,18,174,-154],[183,135,22,183,-158],
 [212,134,25,180,-159],[237,132,28,173,-155],[256,132,29,172,-153],
 [280,137,30,173,-149],[307,134,33,175,-140],[344,129,33,178,-137],
 [376,123,30,183,-132],[405,114,26,184,-127],[431,103,17,195,-121],
 [449,97,5,194,-120],[462,93,-5,179,-119],[472,92,-10,156,-118],
 [489,92,-19,119,-119],[510,90,-29,88,-119],[534,89,-31,63,-114],
 [551,86,-31,48,-99],[568,51,-31,30,-79],[575,.01,-31,-31,-31]
];
const dorsum=[
 [178,0,23],[203,5,22],[218,11,20],[232,16.5,18],[244,24,17],[259,34.5,18.5],
 [282,46.8,20],[301,53,21.5],[315,56,23],[324,56,24],[331,55,24],[337,53,23.2],
 [342,52,21],[346,43,18],[349,31,15],[352,16,13],[356,6,10],[367,0,8]
];
function front(x,y,row=section(headRows,y),nose=section(dorsum,y)){
  const [w,c,f]=row, t=x/w;
  const base=c+(f-c)*pow(max(0,1-t*t),.404+.09*bell((y-457)/33));
  let z=0;
  const sign=x<0?-1:1, a=abs(x);
  const g=(cx,cy,sx,sy)=>bell((a-cx)/sx)*bell((y-cy)/sy);
  z+=1.35*sin(x*.033+y*.02)+1.3*sin(.031*y-.08*x)*sin(.021*y);
  if(y<301){
    z+=5*g(55,145,62,55)-8*g(119,207,23,41)+3*g(95,193,23,42);
    for(let i=0;i<4;i++){
      const curve=128+16.3*i+(37+5*sign)*pow(a/106,4.5)+1.7*sin(.048*x+.6*i)+1.2*cos(.103*x+i)+.51*sin(.195*x+.71*i);
      const dy=y-curve, weight=(.37+i*.14)*smooth(130,93,a)*(i===3?smooth(12,38,a):1)*(.98+.24*cos(x*.085+i));
      z+=weight*(1.22*bell((dy-7)/7.5)-.72*bell(dy/1.49)-.51*bell((dy-2)/4));
    }
    z-=2.1*bell((a-104-.29*(y-183)+cos(y*.2))/3.4)*bell((y-207)/27);
    const furrow=a-11-(209-y)*.08-1.8*sin(y*.15+sign);
    z+=(3.35*bell((furrow-7)/8)-1.56*bell(furrow/3.3))*bell((y-203)/21);
    z+=7*g(0,208,26,19);
  }
  // Orbital socket, supraorbital arch, malar plane and tear trough.
  const ey=y+sign*1.8;
  const arch=207+.0058*(a-52)**2+sign*2;
  z+=8*bell((ey-arch)/23)*bell((a-58)/53)-9*g(59,247,38,27)
     +5*g(66,252,34,20)+5*g(51,280,34,24)+15*g(82,298,37,32)+9*g(100,273,30,23)
     -7*g(105,335,20,31)+6*g(35,270,13,38);
  const bag=277-.008*(a-58)**2+.068*(a-58)+sign*1.6+1.7*sin(x*.091);
  const dy=ey-bag;
  z+=(1.95*bell((dy+6)/10)-.92*bell(dy/3.6)
    -1.14*bell((dy-9+.27*(a-50))/3.2)+2.1*bell((dy-14)/7))*bell((a-57)/29);
  z+=(-1.7*bell((dy-20+.32*(a-55))/2.5)+1.9*bell((dy-26)/10))*bell((a-51)/22);
  for(let i=0;i<5;i++){
    const line=ey-250-7.4*i-(a-93)*(.23*i-.46)-1.62*sin(x*.19+i+.3*sign)-.8*cos(.38*a-i);
    z+=(1.6*bell((line-4)/4.6)-1.32*bell(line/1.86))*bell((a-99-2*i)/19)*smooth(72,94,a);
  }
  for(let i=0;i<3;i++){
    const crescent=y-286-11*i-(a-58)*(.64+.055*i)-2*sin(x*.14+i);
    z-=.85*bell(crescent/2.65)*bell((a-77-3*i)/17);
  }
  z-=1.6*bell((a-103+.41*(y-322)+1.3*cos(y*.23))/3.8)*bell((y-337)/29);
  z+=3.4*bell((a-108+.49*(y-336))/11)*bell((y-352)/32);
  z+=5*g(108,309,14,37)-4*g(99,324,7,27);
  const dx=abs(x+1.8*sin(y*.045)+.7);
  z+=nose[0]*exp(-pow(dx/(nose[1]*.92),2.1));
  z+=6.7*g(0,283,33,48)+15*g(26,324,15,19)-4.8*g(38,327,6.2,15)
    -14*g(22,337,12,5)+3*g(7,353,4,14);
  z+=11*g(33,369,43,35)+16*g(78,338,29,37)-4*g(81,393,16,38)
     +8*g(105,355,21,50)+7*g(91,409,23,28);
  const fold=a-35-.94*(y-330)+.0066*(y-330)**2-sign*1.6-1.1*sin(y*.11);
  z+=(10*bell((fold-12)/19)-6.6*bell(fold/8.7)-3.6*bell((fold-27)/7.4))*bell((y-365)/50);
  const marionette=a-64+.007*(y-398)**2+.7*sin(x*.34);
  z+=(-1.7*bell(marionette/5.5)+7*bell((marionette-9)/14))*bell((y-404)/33);
  const mouth=y-390+.0024*a*a+.022*x;
  z+=(6*bell((mouth+5)/6)+9.5*bell((mouth-10)/10.7)-2.4*bell(mouth/2))*bell(a/48)
    -2*g(54,382,7,7)-1.8*g(3,416,39,9)+14*g(0,441,58,33)+3*g(25,444,19,16);
  z-=1.07*bell((a-54+(y-394)*.45)/2.3)*bell((y-409)/15);
  z+=2.4*g(30,422,13,11)-.8*g(1,447,9,10);
  const tendon=a-89+.61*(y-407);
  z+=(11*bell(tendon/13)-6*bell((tendon-18)/9)+5*g(0,499,17,28)-2*bell((y-512+a*.22)/4))*smooth(416,475,y);
  z-=9.7*bell((y-472+.0048*a*a)/19)*bell((a-58)/48);
  z+=.048*sin(x*.51+y*.18)*sin(y*.49-x*.19)+.033*sin(x*.7)*cos(y*.7);
  z+=.15*sin(x*.11-y*.21)*sin(y*.155+x*.22)+.21*sin(.17*x+.044*y)*cos(.06*y-.15*x);
  let height=base+z*smooth(.99,.84,abs(t));
  // Blend the domed wings and tip into the bridge without a visible join.
  if(y>282&&y<366&&a<52){
    // Use a rounded superelliptic mound, with a tangent skirt for the alar crease.
    const wing=(a-24-.84*sign)/15, noseY=(y-324-.75*sign+.16*(a-24))/15;
    const wingZ=216.5-14*(wing*wing+noseY*noseY)-2.25*(wing**4+noseY**4);
    const tipZ=244-13.4*(dx/16.45)**2-4.65*((y-328)/13)**2-.49*((y-328)/13)**4;
    for(const top of [wingZ,tipZ]){
      const h=sat(.5+(top-height)/20);
      height=mix(height,top,h)+10*h*(1-h);
    }
  }
  return height;

}
const rows=Array.from({length:449},(_,i)=>{
  const y=42+533*i/448;return [section(headRows,y),section(dorsum,y)];
});
surface(576,448,(u,v)=>{
  const y=42+533*v,[row,nose]=rows[Math.round(v*448)];
  // More samples across the facial planes than at the rear of the skull.
  const theta=u<.75?(u/.75-.5)*PI:PI*.5+4*(u-.75)*PI;
  const [w,c,f,b]=row, x=w*sin(theta);
  return [x,y,cos(theta)>=0?front(x,y,row,nose):c+(b-c)*pow(-cos(theta),.76)];
},true);
bake('Cranium_and_facial_planes','face',0xeee6d7);
for(const s of [-1,1])oval(21*s,337,210,7.3,3.1,4.3,-.27*s,.24*s);
bake('Nares','face',0x746550);
function line3(start,end,count,fn){return Array.from({length:count},(_,i)=>fn(mix(start,end,i/(count-1))))}
sweep(line3(-54,54,16,x=>{const y=390-.0024*x*x-.022*x;return [x,y,front(x,y)+1]}),t=>1.4*taper(t),1.4,[0,0,1],0,10,40);
bake('Lip_line','face',0x9a866e);
for(const s of [-1,1]){
  const yc=248-s*1.4, xc=55.8, label=s<0?'R':'L';
  // Spherical cornea with a smooth transition into the canthi.
  const radius=39.5;
  function globe(d,h){
    const socket=front(s*(xc+d),yc+h);
    const eye=173.2-.26*d+sqrt(max(0,radius*radius-d*d-h*h))-radius;
    const delta=eye-socket-.35;
    const contact=.35+.5*(delta+sqrt(delta*delta+2.25));
    return socket+mix(contact,.18,smooth(.52,1,abs(d)/27.7));
  }
  function edge(t,upper){
    const d=27.7*t;
    const h=(upper?(-10.6-s*.75):7.3)*pow(max(0,1-t*t),.92)+.6-1.5*t+1.6*t*t+1.22*sin(3.45*t+s*.45);
    return [s*(xc+d),yc+h,globe(d,h)];
  }
  surface(76,32,(u,v)=>{
    const t=u*2-1,[x,y]=edge(t,true),Y=mix(y,edge(t,false)[1],v);
    return [x,Y,globe(27.7*t,Y-yc)];
  },false,s<0);
  bake('Sclera_'+label,'face',0xede5d7);
  for(const upper of [true,false]){
    surface(88,32,(u,v)=>{
      const [x,y,z]=edge(u*2-1,upper), a=sin(PI*u);
      const X=x+s*(2*u-1)*15*v, Y=y+(upper?-1:1)*v*(2+27*a**.59);
      // Roll the lid over the globe, then end tangent to the orbital skin.
      const taper=1-smooth(.06,1,v);
      const roll=upper?2.95*bell((v-.16)/.21)-1.14*bell((v-.52)/.115)+2.36*bell((v-.78)/.22)
        :1.95*bell((v-.1)/.16)-.34*bell((v-.32)/.11)+1.3*bell((v-.58)/.25);
      const margin=z-front(x,y);
      const skin=front(X,Y);
      const wrapped=skin+(margin+.84)*taper+roll*a**.78-.64*v**3;
      const fold=mix(z+.9,skin-1.2,smooth(0,.94,v))+roll*a**.78;
      return [X,Y,mix(fold,wrapped,upper?.54:.34)];
    },false,upper?s>0:s<0);
    sweep(line3(-1,1,21,t=>edge(t,upper)),t=>(upper?1.22:1.06)*taper(t),1.06,[0,0,1],0,10,48);
  }
  bake('Palpebral_folds_'+label,'face',0xeee6d7);
  // Low relief incised iris and pupil, trimmed under both lids.
  function iris(r0,r1,hue,name,depth){
    surface(60,10,(u,v)=>{
      const r=mix(r0,r1,v),d=r*sin(tau*u)-.45-s*6.9;
      const h=max(edge(d/27.7,true)[1]-yc,min(edge(d/27.7,false)[1]-yc,r*cos(tau*u)-2.65));
      return [s*(xc+d),yc+h,globe(d,h)+depth(v)];
    },true,s<0);
    bake(name+'_'+label,'face',hue);
  }
  iris(.01,10.9,0xc7bba9,'Incised_iris',v=>.22+.36*bell((v-.81)/.14));
  iris(10.2,11.1,0xab9a84,'Limbus',v=>.55-v*.22);
  iris(0,4.9,0x796950,'Pupil',v=>.76+.55*v*v);
  // Scapha, helix and concha in a local plane tilted toward the face.
  function ear(a,b,h){return [s*(134+.48*a+.86*h-.134*b),310+b,22-.88*a+.48*h+.213*b]}
  function auricle(t,r){
    const b=-63*cos(t)*r, a=sin(t)*r*(35-.112*b)+b*.016;
    const h=(cx,cy,w,d)=>bell((a-cx)/w)*bell((b-cy)/d);
    const helix=14*bell((r-.815)/.184);
    const tragus=15*h(-18,9,7,10)-8*h(-7,7,8,9);
    const antihelix=11*bell((r-.50)/.164)*smooth(-18,6,a)*smooth(42,27,b)
       +7*h(3,-30,17,7)+6*h(11,-28,6,16)+9*h(-1,28,11,8);
    const lobe=19*h(-2,47,22,21);
    const z=12+helix*(1-.55*smooth(27,52,b))-7*bell(r/.44)+antihelix+tragus+lobe-3*r**8;
    return ear(a,b,z);
  }
  surface(118,62,(u,v)=>auricle(u*tau,v),true,s>0);
  surface(118,32,(u,v)=>{
    const [x,y,z]=auricle(u*tau,1),[X,Y,Z]=ear(0,0,-25);
    return [mix(x,X,v**2.7),mix(y,Y,v**2.7),mix(z,Z,v)];
  },true,s>0);
  bake('Auricle_'+label,'face',0xeee6d7);
}
for(const s of [-1,1]){
  function brow(t,offset=0,height=0){
    const x=s*(30+78*t),y=204+1.6*s-2.1*sin(t*PI)+29*t**3+offset;
    return [x,y,front(x,y)+height];
  }
  sweep(line3(0,1,14,t=>brow(t)),t=>7.9*taper(t)*(1.11-.43*t),.58,[s*.34,0,1],10,40,36);
  for(let j=0;j<74;j++){
    const t0=random()*.85,duration=min(1-t0,.16+.24*random()),dy=jitter()*8.6;
    const bend=3+jitter()*4;
    sweep(line3(0,1,6,t=>brow(t0+t*duration,dy+4*(t-.5)-bend*sin(PI*t),4.4+2.9*sin(PI*t)-abs(dy)*.28)),t=>(1.59-.74*t)*taper(t),1,[0,0,1],0,6,9);
  }
}
bake('Brows','hair',0xeee5d4);
for(const s of [-1,1]){
  function whisker(t,u,lift=0,drop=0){
    const x=s*((48+34*t)*u+2*t+1.35*sin(t*5+u*17)*sin(PI*t));
    const y=333+11*u**2+(41-10*u*u+drop+3.6*sin(PI*u)+s*1.33)*t;
    return [x,y,212+9*sin(PI*t)-40*u**2+6*t+lift+1.4*sin(PI*t*2+u*11)];
  }
  surface(85,42,(u,v)=>{
    const [x,y,z]=whisker(v,u);
    return [x,y,z+1.4*sin(u*130+v*6)-10*exp(-v*22)-16*v**9];
  },false,s<0);
  for(let j=0;j<68;j++){
    const u=(j+random())/68,d=jitter()*5.2,h=jitter()*4.6, curly=jitter()*5.85;
    const path=line3(0,1,9,t=>{
      const p=whisker(t,u,h,d);
      p[0]+=curly*sin(t*7.25+u*3);p[2]-=10*(1-t)**7+3.2*t**7;
      return p;
    });
    sweep(path,t=>3.05*taper(t)*(1.37-.54*t),1.16,[s*.2,.14,1],4,14,22);
    sweep(path.map(([x,y,z])=>[x+s,y+1,z+2.6]),t=>1.13*taper(t),1,[0,0,1],0,6,15);
  }
}
bake('Walrus_moustache','hair',0xeee5d4);
// Continuous sculpted scalp with combed waves. Every ridge runs down to
// a curled point at the nape. The cut at the ear stops above the helix.
const capRows=[[19,1,-4,-4,0],[31,63,59,-64,0],[49,106,88,-102,0],
 [71,131,103,-128,0],[85,142,119,-146,0],[95,147,122,-153,.565],
 [119,158,125,-163,.69],[152,171,126,-174,.76],[199,190,123,-189,.807],
 [231,204,118,-196,.82],[252,211,110,-199,.99],[267,212,96,-200,1.37],
 [284,211,87,-198,1.71],[310,200,76,-189,1.84],[338,181,55,-170,1.98],
 [356,163,40,-145,2.21],[382,118,12,-128,2.63],[401,52,-50,-116,3.12]];
function waveCap(t,v,inset=0){
  const side=t<0?-1:1,k=abs(t),a=k*PI;
  const yEnd=78+22*smooth(0,.72,a)+146*smooth(.62,.92,a)+20*smooth(.92,1.72,a)+
     79*smooth(1.43,1.93,a)+22*bell((a-2.04)/.55);
  let y=mix(19,yEnd,v);
  const A=t*PI;
  const drift=.062*sin(y*.041+A*2.4)+.038*cos(y*.068-A*3.1)+.018*sin(y*.083+A*8);
  const wave=A+drift+.056*sin(7.5*A+.017*y)+.055*sin(y*.028+3*A);
  const phase=(A+.038*sin(y*.047+2*A)+.025*sin(y*.072-3*A)+.032*sin(8*A+y*.016)+.011*sin(11*A-y*.082))*36+1.4*sin(11*A+y*.033);
  const hair=sin(phase*.5+3*A);
  const tip=sin(phase)+.25*cos(phase*2+.7);
  y+=pow(v,7)*(10*tip+7*hair+8*sin(A*7)+8*sin(A*11))*smooth(1.1,1.85,a);
  const [w,f,b]=section(capRows,y);
  const large=5.1*tip+2.5*hair+2.9*sin(phase*.5+v*2);
  const small=1.71*sin(phase*3+hair)+1.12*cos(phase*4+.68*sin(y*.07))+.64*sin(7*phase+.14*y);
  const body=smooth(22,70,y);
  const edge=smooth(.91,1,v), z=cos(a);
  const radius=body*(large+small+5*edge+7*sin(y*.042+A*6)*edge)-inset-27*v**6*(1-smooth(.76,1.19,a))-18*smooth(.7,1.34,a)*smooth(2,1.3,a)*smooth(.7,1,v);
  return [side*(w+radius)*sin(a),y,z*(z<0?-b:f)+radius*z];
}
// Use angular sections on the rear, with regularly flowing waves and
// a scalloped edge turning under into the mass of the hair.
surface(868,170,(u,v)=>waveCap(2*u-1,v));
surface(868,10,(u,v)=>{
  const [x,y,z]=waveCap(2*u-1,1);
  const tuck=smooth(10,-56,z)*smooth(142,183,abs(x));
  return [x*(1-v*.61),y-39*v*v-14*tuck*v,mix(z,-79,v*.66)];
},false,true);
bake('Hair_foundation','hair',0xe8dfcf);
// Sculpt a continuous mass in a curving frame. Small channels share its
// flow, instead of placing a separate cylinder for every hair.
function comb(knots,t){
  const p=t*(knots.length-1),i=min(knots.length-2,Math.floor(p));
  return knots[i].map((v,k)=>cubic(knots[max(0,i-1)][k],v,knots[i+1][k],knots[min(knots.length-1,i+2)][k],p-i));
}
function scalp(rows,u,v){return comb(rows.map(row=>comb(row,v)),u)}
function chisel(u,v,phase){
  const a=7.3*u+.13*sin(9*v+9*u+phase)+.14*cos(4*v+13*u);
  const b=3.3*a+.23*sin(21*u+8*v+phase)+.16*cos(8*u-11*v);
  return 2.65*cos(tau*a)+.55*sin(2*tau*a)+.92*cos(tau*b)
    +.5*cos(tau*(2*b+.16*sin(21*v+6*u)))+.26*sin(tau*(9*a+.33*cos(11*v+u*7)));
}
const temple=[
  [[49,96,53],[62,70,76],[75,60,68],[97,61,53],[118,65,28],[132,98,-27],[133,137,-71],[115,181,-126],[97,224,-130]],
  [[78,125,61],[94,89,86],[108,70,85],[127,71,79],[148,95,33],[163,129,-24],[162,162,-67],[154,200,-104],[127,248,-122]],
  [[95,158,68],[114,131,96],[130,114,90],[155,109,73],[175,122,41],[188,163,-11],[182,212,-59],[170,243,-89],[146,296,-111]],
  [[103,196,58],[122,180,89],[144,166,87],[172,158,79],[192,170,57],[204,205,6],[201,249,-31],[185,280,-74],[144,321,-95]],
  [[106,227,54],[127,221,83],[151,218,83],[181,192,72],[210,204,54],[222,239,17],[215,282,-22],[196,324,-54],[155,353,-85]],
  [[110,251,47],[131,259,80],[152,251,78],[181,226,65],[212,232,39],[224,268,6],[215,306,-14],[192,343,-42],[157,369,-67]],
  [[115,262,44],[133,273,64],[154,264,63],[181,245,51],[202,251,29],[214,278,6],[207,307,-12],[188,351,-34],[166,378,-56]],
  [[117,251,37],[131,266,48],[153,256,43],[173,245,28],[192,258,12],[199,282,-3],[194,317,-14],[181,349,-30],[166,366,-42]],
  [[114,231,9],[123,250,9],[141,243,10],[159,239,3],[173,261,-8],[178,282,-18],[177,310,-32],[162,333,-49],[151,353,-65]]
];
const crest=[
  [[-113,174,49],[-126,120,81],[-142,104,79],[-153,112,43],[-162,144,1],[-164,161,-48],[-161,192,-78],[-136,223,-97]],
  [[-84,113,75],[-96,88,104],[-114,71,93],[-134,77,65],[-148,93,22],[-154,111,-24],[-147,146,-70],[-125,184,-103]],
  [[-48,107,84],[-61,73,119],[-82,54,112],[-107,52,85],[-124,67,44],[-138,81,-1],[-135,104,-54],[-109,166,-104]],
  [[-11,100,93],[-27,65,127],[-52,44,120],[-76,32,91],[-94,37,52],[-107,58,-8],[-105,87,-78],[-97,137,-111]],
  [[21,101,94],[11,61,127],[-5,35,119],[-31,24,91],[-48,22,46],[-57,38,-12],[-70,61,-74],[-75,107,-106]],
  [[47,106,89],[42,68,118],[32,45,106],[18,29,81],[6,23,42],[-5,32,-14],[-12,55,-74],[-16,92,-118]],
  [[69,111,77],[71,78,106],[68,55,94],[61,46,63],[51,35,35],[42,40,-17],[35,60,-75],[30,105,-123]],
  [[93,139,65],[105,95,89],[111,77,76],[109,71,52],[104,64,12],[99,73,-31],[89,90,-73],[74,126,-117]],
  [[104,175,50],[126,130,68],[138,107,60],[148,113,28],[151,129,-11],[144,152,-53],[129,182,-86],[110,216,-113]]
];
function wave(rows,u,v,s){
  const crown=rows===crest;
  const [x,y,z]=scalp(rows,u,v);
  const r=chisel(u,v,s)*smooth(0,.11,v)*smooth(1,.82,v)*smooth(0,.14,u)*smooth(1,.86,u);
  if(crown)return [x+sin(u*27)*v*2,y-r*sin(PI*v)-2*sin(u*28+v*8),z+r*cos(PI*v)];
  const curl=sin(14*u+7*v+s)*5.1+sin(u*19-9*v+s)*4.4;
  return [s*(x+r*sin(PI*v)+curl+5*sin(v*19+u*6)*smooth(.37,.63,v)),y+4*sin(u*14+s)+r*(u-.42)*2.1+7*sin(v*17+u*5)*smooth(.36,.61,v),z+r*cos(PI*v)+curl*.6+1.5*s-13*bell((v-.64)/.18)+6*sin(v*22+u*6)*smooth(.34,.6,v)];
}
surface(458,84,(u,v)=>wave(crest,u,v,1));
for(const s of [-1,1]){
  surface(438,94,(u,v)=>wave(temple,u,v,s),false,s>0);
  // An undercurl follows the upper helix, continuing down behind the lobe.
  const inset=[
    [[119,233,46],[134,244,58],[149,235,55],[178,217,48],[198,224,32],[210,258,22],[203,292,-1],[188,333,-21],[153,360,-51]],
    [[119,242,43],[131,251,49],[150,249,48],[173,233,43],[190,243,34],[200,264,23],[194,294,11],[179,341,-13],[153,359,-45]],
    [[116,245,25],[130,247,36],[149,251,34],[170,241,28],[181,251,20],[188,275,15],[182,304,7],[169,339,-8],[143,365,-33]],
    [[110,240,3],[128,254,8],[143,259,5],[159,253,-1],[171,263,1],[173,281,-4],[166,310,-5],[156,337,-14],[142,350,-32]],
    [[108,254,-21],[117,260,-21],[136,263,-24],[146,270,-31],[156,276,-31],[152,297,-31],[153,321,-28],[146,339,-37],[130,346,-53]]
  ];
  surface(182,68,(u,v)=>{
    const [x,y,z]=scalp(inset,u,v),r=sin(PI*v)*sin(PI*u)*(1.3*sin(97*u+v*8)+3*sin(34*u+sin(v*5)));
    return [s*(x+r),y+r*.6,z+r];
  },false,s>0);
  for(let j=0;j<14;j++){
    const u=.11+random()*.62,n=7*jitter(),w=2.2+random()*3.7;
    const l=line3(0,1,17,t=>{
      const [x,y,z]=scalp(inset,u,t);
      return [s*(x+n*sin(t*8)+12*t**5),y+14*t**4,z+2+6*sin(t*6+j*2)];
    });
    sweep(l,t=>w*taper(t),.8,[s,.1,.7],5,16,36);
  }
  // Short tapered filaments that emerge at the edge of the main waves.
  for(let j=0;j<106;j++){
    const u=.05+random()*.81,v0=.04+.36*random(),v1=.63+.36*random();
    const d=1+random()*3,p=random()*6;
    const line=line3(0,1,19,t=>{
      const v=mix(v0,v1,t),h=d*sin(PI*t)-5*(1-t)**3;
      const [x,y,z]=wave(temple,u+.01*sin(t*6+p),v,s);
      return [x+s*h*sin(PI*v),y+2*sin(t*8+p),z+h*cos(PI*v)];
    });
    const w=.6+random()*.80;
    sweep(line,t=>w*taper(t),.89,[s,0,1],0,7,28);
  }
  // Fine frayed ends, grouped where the temple curls lift above the ear.
  for(let j=0;j<48;j++){
    const u=.34+.39*random(),v0=.29+random()*.21;
    const sign=jitter(),dy=42+65*random(),freq=5+random()*3;
    const p=wave(temple,u,v0,s),q=wave(temple,u,v0+.12,s);
    const curl=12+9*random(),out=8+random()*18;
    const l=line3(0,1,15,t=>{
      const b=smooth(.01,.45,t),h=t*t,arc=freq*t+sign;
      return [p[0]+(q[0]-p[0])*b+s*(-7+out*t+curl*sin(arc)*t-.15*dy*h),
        p[1]+(q[1]-p[1])*b+dy*h+8*sin(arc)*t,
        p[2]+(q[2]-p[2])*b+12*sin(arc+1.5)*t-28*h-4];
    });
    const r=.75+random()*1.98;
    sweep(l,t=>r*taper(t)*(1.33-t),.9,[s,.15,.6],3,9,31);
  }
  for(let j=0;j<21;j++){
    const u=.14+random()*.55,q=7*jitter(),f=j%5===0;
    const line=line3(0,1,15,t=>{
      const v=.15+t*(f?.5:.84),[x,y,z]=wave(temple,u,v,s);
      return [x+s*(-6+17*t+q*sin(t*7)+16*t**6),y+q*t+16*sin(t*6)*t,z+8*t];
    });
    const w=1.1+random()*2.13;
    sweep(line,t=>w*taper(t)*(1.35-t*.9),.79,[s,.1,.72],5,19,32);
  }
}
for(let j=0;j<87;j++){
  const u=.04+random()*.92,v0=.015+.15*random(),v1=.54+.34*random(),d=3.6*jitter()+2;
  const line=line3(0,1,15,t=>{
    const v=mix(v0,v1,t),h=d*sin(PI*t)-5*(1-t)**3;
    const [x,y,z]=wave(crest,u+.012*sin(t*5+u*9),v,1);
    return [x,y-h*sin(PI*v),z+h*cos(PI*v)];
  });
  const w=.89+random()*1.52;
  sweep(line,t=>w*taper(t),.84,[0,-1,.4],0,7,26);
}
bake('Swept_waves','hair',0xefe6d5);
// The back plane is a shallow diagonal section through the shoulders.
const torso=[[323,85,-48,-118],[356,132,-22,-151],[382,161,9,-169],
 [406,206,18,-184],[430,245,21,-188],[448,251,26,-183],[487,247,42,-169],
 [530,235,58,-151],[574,220,73,-129],[610,205,82,-111],[626,193,86,-99],
 [647,151,91,-76],[662,105,93,-57],[669,61,91,-40],[671,.1,34,34]];
function coat(a,y){
  const [w,f,b]=section(torso,y),c=cos(a),s=sin(a),x=w*s;
  const mid=.66*b+.34*f, flank=smooth(360,459,y);
  const back=mid+(b-mid)*pow(max(0,-c),.51);
  const drape=mid+(f-mid)*pow(max(0,c),1.18+flank*.12);
  const ridge=bell((y-381-20*(x/167)**2)/9)*smooth(192,137,abs(x));
  return [x,y,c<0?back-10*ridge+1.4*cos(a*9+y*.02):drape+1.1*sin(a*11+y*.03)];
}
function grain(x,y,z){
  return .34*sin(x*.46+y*.29-z*.1)*sin(z*.43+y*.51)+.19*cos(x*.23+y*.64+z*.19)+.39*jitter();
}
surface(448,185,(u,v)=>{
  const a=tau*u,[x,y,z]=coat(a,mix(323,671,v)),g=grain(x,y,z);
  return [x+g*sin(a),y,z+g*cos(a)-32*smooth(134,96,abs(x))*smooth(575,493,y)*smooth(0,.43,cos(a))];
},true);
bake('Tweed_jacket','tailoring',0xe2d9ca);
function knit(x,y){
  return 82+.092*(y-527)-.00125*x*x+1.4*sin(x*.067+y*.05);
}
surface(236,140,(u,v)=>{
  const x=(u-.5)*(232-102*v),y=mix(535-24*(2*u-1)**2,668,v);
  const rib=x*.98+.63*sin(y*.15)+1.4*sin(x*.15)*sin(y*.33);
  return [x,y,knit(x,y)+.85*cos(rib)+.35*cos(1.8*rib)*sin(y*.98)+.29*jitter()-10*v**40];
});
surface(570,55,(u,v)=>{
  const a=tau*u,c=cos(a), w=96+(15+17*smooth(0,.25,c))*v;
  const k=1.32*cos(a*83+.22*sin(v*19))+3*sin(v*PI)+.3*jitter();
  const y=448+73*c+59*v-4*sin(a*2)+20*min(0,c);
  return [(w+k)*sin(a),y,(c>0?86+9*v:81)*c+k*c+3*(1-c*c)-16*exp(-v*18)*max(c,0)-11*v**18];
},true);
bake('Ribbed_crewneck','tailoring',0xe9dfcb);
for(const s of [-1,1]){
  const edges=[[353,88,111,-52,-79],[370,102,133,-34,-80],[410,108,176,8,-95],
    [456,105,202,32,-72],[523,100,207,68,-22],[570,87,209,84,10],[584,83,208,87,19],
    [597,79,165,89,36],[600,78,177,91,32],[613,74,183,95,37],[640,65,152,98,55],
    [661,59,113,100,74],[670,56,73,95,84]];
  surface(112,205,(u,v)=>{
    const y=mix(353,670,v),[a,b,h,k]=section(edges,y),x=mix(a,b,u);
    let z=mix(h,k,u)+9*sin(PI*u)+3*bell((u-.066)/.046)+grain(x,y,h)*.7+1.4*sin(y*.052+x*.09);
    const [w]=section(torso,y);
    const ground=coat(Math.asin(min(x/w,1)),y)[2];
    z=max(z,ground+5.6+grain(x,y,k)*.6);
    z-=20*((1-u)**54+u**54)+17*v**42;
    z-=1.9*bell((u-.44-(y-542)*.006)/.018)*bell((y-564)/38);
    return [s*x,y,mix(ground-7,z,smooth(356,408,y))];
  },false,s<0);
}
bake('Notched_lapels','tailoring',0xe4dac8);
// Circular ogee on a bevelled, almost square plinth.
const stem=[[640,44],[658,57],[669,56],[676,58],[683,66],[690,71],[697,71],[702,67],[704,61],[710,60]];
surface(144,42,(u,v)=>{
  const y=mix(640,710,v),[r]=section(stem,y);
  return [r*sin(tau*u),y,4+r*cos(tau*u)];
},true);
const block=[[708,.01],[708,154],[709,156],[711,157],[781,157],[783,156],[784,154],[784,.01]];
for(let i=0;i<block.length-1;i++){
  const [top,r0]=block[i],[bottom,r1]=block[i+1];
  surface(192,1,(u,v)=>{
    const a=tau*u,r=mix(r0,r1,v),k=r/pow(abs(sin(a))**46+abs(cos(a))**46,1/46);
    return [k*sin(a),mix(top,bottom,v),4+k*cos(a)];
  },true);
}
bake('Carved_stone_socle','stone',0xe0d4c1);

//VIEWER
const clean=new URLSearchParams(location.search).get('render')==='1';
if(clean)document.querySelectorAll('header,section,nav,footer').forEach(e=>e.hidden=true);
const canvas=$('#view');
const renderer=new T.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
// Sample a broad source with a spiral kernel in the directional shadow map.
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(
  /#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?(?=#elif|#else)/,
  `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
    vec2 texel = 1. / shadowMapSize;
    float turn = 6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
    vec2 ray = vec2(cos(turn),sin(turn));
    shadow=0.;
    for(int ii=0;ii<24;ii++){
      float r=(float(ii)+.5)/24.;
      shadow+=texture2DCompare(shadowMap, shadowCoord.xy + ray * texel * r * 28.,shadowCoord.z-r*.006);
      ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
    }
    shadow/=24.;
    `);
const distanceToLens=3410;
const cam=new T.PerspectiveCamera(14,1,distanceToLens-991,distanceToLens+1009);
cam.position.z=distanceToLens;
function light(color,power,x,y,z){
  const sun=new T.DirectionalLight(color,power);sun.position.set(x,y,z);scene.add(sun);return sun;
}
const key=light(0xfffbf2,3.13,950,633,505);key.castShadow=true;
Object.assign(key.shadow.camera,{left:-492,right:492,top:492,bottom:-492,near:1,far:1900});
key.shadow.camera.updateProjectionMatrix();
key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00048;key.shadow.normalBias=.86;key.shadow.radius=3;
scene.add(new T.HemisphereLight(0xe8ecff,0xffe1c8,.32));
light(0xf7f4f0,.48,-572,589,490);
light(0xfff8ea,1.81,-180,420,-490);
light(0xfff7eb,1.3,320,245,-390);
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
  float getZ(vec2 p){return 2419.-2419.*4419./(4419.-2000.*texture2D(zMap,p).x);}
  float hash(vec2 p){return fract(52.982*.999*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){
    vec2 uv=uv0, pixel=1./resolution, xy=(uv-.5)*resolution/scale;
    float d=getZ(uv),rnd=hash(gl_FragCoord.xy);
    vec3 color;
    if(d< -1999.){
      color=mix(vec3(.011,.013,.016),vec3(.036,.039,.044),exp(-dot(xy,xy)/246000.));
      vec2 p=(xy-vec2(-18.,ground))/vec2(195.,19.);
      color*=1.-.78*exp(-dot(p,p));
    }else{
      vec2 a=vec2(getZ(uv+vec2(pixel.x,0.)),getZ(uv+vec2(0.,pixel.y)))-d;
      vec2 b=d-vec2(getZ(uv-vec2(pixel.x,0.)),getZ(uv-vec2(0.,pixel.y)));
      vec3 N=normalize(vec3(-mix(a,b,step(abs(b),abs(a)))*scale,1.));
      vec2 dir=vec2(cos(rnd*6.283),sin(rnd*6.283));
      float occ=0.;
      for(int i=0;i<46;i++){
        float f=(float(i)+rnd)/46.;
        float r=.95+47.*f*f;
        vec2 delta=floor(dir*r*scale+.5);
        vec3 diff=vec3(delta/scale,getZ(uv+delta*pixel)-d);
        float len=length(diff)+.01;
        occ+=max(0.,dot(N,diff)/len-.095)*smoothstep(0.,1.,len)*(1.-smoothstep(24.,97.,len));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      color=texture2D(beauty,uv).rgb*exp(-.236*occ);
      color*=1.+.072*(rnd-.5);
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`
});
post.add(new T.Mesh(new T.PlaneGeometry(2,2),pass));
const views={all:[406,845,592],portrait:[293,621,528],face:[308,593,500],hair:[207,467,512],tailoring:[496,406,584],stone:[714,245,476]};
let yaw,pitch,zoom,part,wire,panX,panY;
function render(){
  const w=innerWidth,h=innerHeight;if(!w||!h)return;
  const ratio=min(2,max(1.75,devicePixelRatio),2350/max(w,h));
  const W=Math.round(w*ratio),H=Math.round(h*ratio);
  if(canvas.width!==W||canvas.height!==H){renderer.setSize(W,H,false);target.setSize(W,H)}
  const [center,height,width]=views[part];
  const margin=!clean&&(w<=900||h<=480)&&h>350?95:0;
  const angle=yaw*PI/180, oblique=abs(sin(2*angle));
  // Broad fill across the far cheek for pure profile studies.
  key.position.x=815+380*min(0,sin(angle));
  key.position.z=570+168*abs(sin(angle));
  const fitW=part==='stone'?357+123*oblique:width;
  const fitH=part==='all'?838+10*oblique:height;
  const scale=min((h-margin)/fitH,w/fitW)*zoom;
  cam.aspect=w/h;cam.fov=360/PI*Math.atan(h/(2*scale*distanceToLens));cam.updateProjectionMatrix();
  sculpture.rotation.set(pitch*PI/180,yaw*PI/180,0,'XYZ');
  sculpture.position.set(0,center,0).applyQuaternion(sculpture.quaternion);
  sculpture.position.x+=panX/scale;sculpture.position.y-=panY/scale;
  pass.uniforms.resolution.value.set(W,H);pass.uniforms.scale.value=scale*ratio;
  pass.uniforms.ground.value=['all','stone'].includes(part)?center-785-panY/scale:-5000;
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
  yaw=19;pitch=2;zoom=1;part='all';wire=false;panX=panY=0;parts();render();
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
  yaw=Number(b.dataset.angle)===90?-90:Number(b.dataset.angle);pitch=panX=panY=0;zoom=1;render()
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
      block+='v '+p[i].toFixed(4)+' '+(p[i+1]+784).toFixed(4)+' '+p[i+2].toFixed(4)+'\n';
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
