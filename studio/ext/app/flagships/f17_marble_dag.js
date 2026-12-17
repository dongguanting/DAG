'use strict';
// Nocturne in D · a two-course rolling ball instrument
(() => {
  const { cv, W, H } = window.DAGApp;
  const T = window.THREE, audio = window.DAGAudio;
  const PI = Math.PI, TAU = 2 * PI, V = (x,y,z) => new T.Vector3(x,y,z);
  const clamp = T.MathUtils.clamp, mix = T.MathUtils.lerp;
  let seed = 118;
  const rand = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);
  const renderer = new T.WebGLRenderer({canvas:cv, antialias:true, preserveDrawingBuffer:true});
  renderer.setSize(W,H,false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .88;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(360/PI*Math.atan(3.78/26),W/H,.3,95);
  const home = {yaw:.405, pitch:.32};
  const state = { ...home, time:0, route:0, notes:0, drag:null, queue:[], balls:[], auto:0 };
  function aim() {
    const {yaw,pitch} = state;
    const d = 26 + 2*Math.sin(yaw-home.yaw)**2 + 7*Math.max(0,pitch-.34);
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*d,2.33+Math.sin(pitch)*d,Math.cos(yaw)*Math.cos(pitch)*d);
    camera.lookAt(0,2.33,0);
    camera.updateMatrixWorld();
  }
  aim();

  // Linear-radiance panorama. Large flags between the softboxes give the
  // polished brass black bands even when the light strikes it edge-on.
  function studio() {
    const w=1024, h=w/2, pixels=new Uint16Array(w*h*4);
    const softboxes = [
      // azimuth, elevation, angular half sizes, RGB radiance
      [-.46, .87, .356, .072, 4.9,4.62,4.24],
      [-.50, .32, .24, .095, .68,.62,.58],
      [-1.06,.23, .066,.72, 2.7,2.8,3.4],
      [-2.2,.68,.32,.26, 1.4,1.2,1.1],
      [2.45,.18,.16,.65, 4.5,2.76,1.44],
      [1.14,.32,.21,.47, .87,.72,.53],[-.08,.13,.075,.68,.94,.87,.77],
      [.32,-.32, .79,.038,.41,.4,.36],
      [-.07,-.07,.32,.23,.23,.23,.24],[-.53,-.34,.225,.18,.093,.1,.119],[-.16,-.408,.066,.149,1.33,1.32,1.29],[-.54,-1.155,.49,.405,.39,.35,.31],[-1.85,-.23,.65,.21,.23,.22,.2],
      [2,1.38,2.8,.082,.81,.81,.87]
    ];
    for(let j=0,k=0;j<h;j++) {
      const b=PI*((j+.5)/h-.5);
      for(let i=0;i<w;i++) {
        const a=PI/2-TAU*((i+.5)/w-.5);
        let r=.006+.034*Math.max(0,Math.sin(b)),g=r*.89,bl=r*.81;
        for(const box of softboxes) {
          const y=Math.abs(b-box[1])/box[3];
          if(y>1.6) continue;
          const x=Math.abs(((a-box[0]+PI+TAU)%TAU)-PI)/box[2];
          if(x>1.6) continue;
          const f=1/(1+(x*x)**4+(y*y)**4);
          r+=box[4]*f; g+=box[5]*f; bl+=box[6]*f;
        }
        pixels[k++]=T.DataUtils.toHalfFloat(r);
        pixels[k++]=T.DataUtils.toHalfFloat(g);
        pixels[k++]=T.DataUtils.toHalfFloat(bl);
        pixels[k++]=15360;
      }
    }
    const env=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType);
    env.mapping=T.EquirectangularReflectionMapping;
    env.needsUpdate=true;
    const pm=new T.PMREMGenerator(renderer);
    scene.environment=pm.fromEquirectangular(env).texture;
    env.dispose(); pm.dispose();
  }
  studio();
  function sun(color,strength,x,y,z) {
    const light=new T.DirectionalLight(color,strength);
    light.position.set(x,y,z);
    scene.add(light);
    return light;
  }
  const main=sun(0xffe3c0,2.45,-4,8,5);
  main.castShadow=true;
  main.shadow.mapSize.set(2048,2048);
  Object.assign(main.shadow.camera,{left:-6,right:6,top:7,bottom:-5,near:.5,far:25});
  main.shadow.normalBias=.008;
  main.shadow.bias=-.00016;
  sun(0xb9d4ff, .79,-7,3,1);
  // A broad, low strip below the lens lights the dial faces and bevels.
  function lamp(x,y,z,power,color,reach) {
    const light=new T.PointLight(color,power,reach,2);
    light.position.set(x,y,z);scene.add(light);
  }
  lamp(-1.08,3.34,4.5,3.92,0xfff3e7,8);
  lamp(2.62,3.8,2.38,2.1,0xffe4c7,4.95);
  lamp(-2.22,1.48,3.78,1.67,0xd9e1ff,4.6);
  const rim=sun(0xffb975,1.5,6,4,-5);
  const focus=new T.SpotLight(0xffcc7d,0,22,.54,.76);
  focus.position.set(-1,8.5,3.5);
  focus.target.position.set(0,2,0);
  scene.add(focus,focus.target);
  function weather(v) {
    const t=clamp(v,0,1);
    focus.intensity=t*165;
    main.intensity=2.45+t*.75;
    rim.intensity=1.5+t*1.6;
    renderer.toneMappingExposure=.88+.22*t;
  }

  function group(parent,x=0,y=0,z=0) {
    const obj=new T.Group();
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  const frame=group(scene);
  function mesh(parent,geometry,material,x=0,y=0,z=0) {
    const m=new T.Mesh(geometry,material);
    m.position.set(x,y,z);
    m.castShadow=m.receiveShadow=true;
    parent.add(m);
    return m;
  }
  const mat=(color,metalness,roughness,extra={}) =>
    new T.MeshStandardMaterial({color,metalness,roughness,...extra});
  const yAxis=V(0,1,0);
  function rod(parent,a,b,r,m,segments=16,rt=r) {
    const mid=a.clone().lerp(b,.5);
    const o=mesh(parent,new T.CylinderGeometry(rt,r,a.distanceTo(b),segments),m,...mid);
    o.quaternion.setFromUnitVectors(yAxis,b.clone().sub(a).normalize());
    return o;
  }
  function spindle(p,x,y,z,r,length,m,n=32) {
    return rod(p,V(x,y,z-length/2),V(x,y,z+length/2),r,m,n);
  }
  function drum(p,x,y,z,r,length,m,n=48) {
    return mesh(p,new T.CylinderGeometry(r,r,length,n),m,x,y,z);
  }
  const ballGeo=new T.SphereGeometry(1,16,10);
  function bead(p,x,y,z,r,m) {
    const o=mesh(p,ballGeo,m,x,y,z);
    o.scale.setScalar(r);
    return o;
  }
  function ring(p,x,y,z,r,t,m,horizontal=false,n=48) {
    const o=mesh(p,new T.TorusGeometry(r,t,r<.2?6:9,n),m,x,y,z);
    if(horizontal) o.rotation.x=PI/2;
    return o;
  }
  function turned(p,x,y,z,profile,m,n=96) {
    return mesh(p,new T.LatheGeometry(profile.map(pt=>new T.Vector2(...pt)),n),m,x,y,z);
  }
  // Bevel each edge of a rectangular blank. Longest dimension follows the grain.
  function block(p,x,y,z,w,h,d,m,r=.014) {
    const g=new T.BoxGeometry(w,h,d,5,5,5);
    const pos=g.attributes.position, norm=g.attributes.normal, uv=g.attributes.uv;
    const size=[w,h,d],long=size.indexOf(Math.max(...size));
    r=Math.min(r,.45*Math.min(w,h,d));
    const offset=rand();
    for(let i=0;i<pos.count;i++) {
      const v=V().fromBufferAttribute(pos,i);
      const core=V(),a=V();
      for(let j=0;j<3;j++) {
        const half=size[j]/2, f=v.getComponent(j)/half;
        core.setComponent(j,Math.sign(f)*(half-r));
        a.setComponent(j,Math.sign(f)*(Math.abs(f)-.2)/.8);
      }
      a.normalize();
      v.copy(core).addScaledVector(a,r);
      pos.setXYZ(i,...v); norm.setXYZ(i,...a);
      const other=(long+1)%3, last=(long+2)%3;
      uv.setXY(i,v.getComponent(long)/4+offset,offset+(Math.abs(a.getComponent(other))>.65 ? v.getComponent(last):v.getComponent(other))*.84);
    }
    return mesh(p,g,m,x,y,z);
  }
  // Smooth the continuous cut edges, preserving the flat cheeks of the wood.
  function smoothEdges(g) {
    const {position:q,normal:n}=g.attributes, normals=new Map();
    const id=i=>[q.getX(i),q.getY(i),q.getZ(i)].map(v=>Math.round(1000*v)).join('/');
    for(let i=0;i<n.count;i++) {
      const k=id(i), vec=V().fromBufferAttribute(n,i);
      if(!normals.has(k)) normals.set(k,[]);
      normals.get(k).push(vec);
    }
    for(let i=0;i<n.count;i++){
      const v=V().fromBufferAttribute(n,i), sum=V();
      for(const w of normals.get(id(i)))if(w.dot(v)>.78)sum.add(w);
      n.setXYZ(i,...sum.normalize());
    }
  }
  function slab(p,shape,t,m,bevel=.008) {
    const g=new T.ExtrudeGeometry(shape,{depth:t-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:10});
    g.translate(0,0,-t/2+bevel);
    if(m===wood)smoothEdges(g);
    return mesh(p,g,m);
  }
  function wire(p,pts,r,m,steps=100,sides=12) {
    const path=new T.CatmullRomCurve3(pts);
    return mesh(p,new T.TubeGeometry(path,steps,r,sides),m);
  }
  // Seeded value noise for the small-scale texture of timber, velvet and metal.
  const lattice=Float32Array.from({length:65536},()=>rand()-.5);
  const noise=(x,y)=>{
    const i=Math.floor(x),j=Math.floor(y);
    let u=x-i,v=y-j;
    u*=u*(3-2*u);v*=v*(3-2*v);
    const n=(a,b)=>lattice[(a&255)+((b&255)<<8)];
    return mix(mix(n(i,j),n(i+1,j),u),mix(n(i,j+1),n(i+1,j+1),u),v);
  };
  function surface(w,h,pixel) {
    const data=new Uint8Array(w*h*4);
    for(let j=0,k=0;j<h;j++) for(let i=0;i<w;i++) {
      const rgb=pixel(i/w,j/h);
      for(let c=0;c<3;c++) data[k++]=clamp(rgb[c],0,255);
      data[k++]=255;
    }
    const map=new T.DataTexture(data,w,h);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;
    map.anisotropy=4;
    map.needsUpdate=true;
    return map;
  }
  const grain=surface(512,512,(u,v)=>{
    const y=v+.026*noise(5*u,4*v)+.013*noise(7*u,14*v);
    const f=1+.64*noise(7*u,29*y)+.89*noise(16*u,178*y)+.23*noise(78*u,400*y)+.17*(rand()-.5);
    return [58*f,39*f,32*f];
  });
  grain.colorSpace=T.SRGBColorSpace;
  const brush=surface(256,256,(u,v)=>{
    const a=218+38*noise(5*u,231*v)+24*(rand()-.5);
    return [a,a,a];
  });
  const wood=mat(0xffffff,.074,.398,{map:grain});
  const darkWood=mat(0xaba3a0,.07,.46,{map:grain});
  const brass=mat(0xd6b17e,.936,.334,{map:brush,roughnessMap:brush});
  const champagne=mat(0xffd89e,.96,.22,{map:brush,roughnessMap:brush});
  const oldGold=mat(0xc0905f,.932,.384,{map:brush,roughnessMap:brush});
  const bronze=mat(0x553625,.91,.409,{map:brush});
  const aged=mat(0x966935,.959,.423,{map:brush,roughnessMap:brush,envMapIntensity:.55});
  const iron=mat(0x201512,.44,.58);
  const rails=mat(0xffd196,.971,.16,{envMapIntensity:.76});
  // Fine longitudinal pores interrupt the varnish. Grain direction is
  // defined in the local UVs of the blank, including on the curved feet.
  const scratches=surface(512,512,(u,v)=>{
    const f=174+85*noise(6*u,314*v)+38*(rand()-.5);
    return [f,f,f];
  });
  for(const timber of [wood,darkWood]) {
    timber.roughnessMap=scratches;
    timber.bumpMap=scratches; timber.bumpScale=.012;
    timber.roughness=.632;
    timber.envMapIntensity=.582;
    timber.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 wN=inverseTransformDirection(normal,viewMatrix);
        float polish=.75*wN.z*wN.z+.25*wN.x*wN.x;
        outgoingLight+=vec3(.013,.014,.019)*polish*texture2D(map,vMapUv).r*22.;
        #include <opaque_fragment>`);
    };
  }
  // Light falloff at either end of the bench; the central run is polished smooth.
  rails.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 metalPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmetalPos=position;');
    s.fragmentShader='varying vec3 metalPos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float end=smoothstep(1.85,3.98,abs(metalPos.x));
      outgoingLight*=1.-.81*end;
      #include <opaque_fragment>`);
  };
  function screw(p,x,y,z,r=.047) {
    spindle(p,x,y,z,r,.026,oldGold,16);
    bead(p,x,y,z+.012,r*.8,champagne).scale.z=r*.44;
    const slot=block(p,x,y,z+.012+r*.431,r*1.03,r*.14,.004,bronze,.001);
    slot.rotation.z=rand()*PI;
  }

  const backdrop=mesh(scene,new T.SphereGeometry(55,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
      void main(){
        vec3 v=normalize(dir);
        float b=asin(v.y)+.259;
        float x=atan(v.x,v.z);
        float a=exp(-b*b*59.-pow(abs(sin(x-.405)),2.)*42.);
        float n=fract(sin(dot(gl_FragCoord.xy,vec2(17.13,63.17)))*897.42);
        gl_FragColor=vec4((vec3(4.,4.,5.)+a*vec3(38.,29.,22.)+n*1.8)/255.,1.);
      }`
  }));
  backdrop.castShadow=backdrop.receiveShadow=false;
  const velvet=mat(0x080810,0,.82);
  const cloth=new T.PlaneGeometry(24,13.54,384,220);
  cloth.rotateX(-PI/2);
  const cp=cloth.attributes.position;
  for(let i=0;i<cp.count;i++) {
    const x=cp.getX(i),z=cp.getZ(i);
    const u=x+.56*noise(x*1.1,z*.9),v=z+.71*noise(x*.82,z*.73);
    const lift=.201*noise(u*1.23,v*1.084)+.083*noise(u*2.15,v*3.06)+.015*noise(x*5,z*7);
    cp.setY(i,-.013+lift*T.MathUtils.smoothstep(Math.hypot(x,z),3.27,4.7));
  }
  cloth.computeVertexNormals();
  velvet.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 rug;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrug=position;');
    s.fragmentShader='varying vec3 rug;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float ao=smoothstep(.55,1.1,length(rug.xz/vec2(5.,3.6)));
      float nap=fract(sin(dot(floor(rug.xz*320.),vec2(41.5,4.8)))*12405.);
      outgoingLight*= ( .24+ao*.76)*(.65+.7*nap)*(.17+.83*(1.-smoothstep(4.,8.,abs(rug.x))));
      float folds=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
      outgoingLight=outgoingLight.bbb*vec3( .71,.73,.89)*(.4+folds*6.62)*(1.-smoothstep(1.,9.,rug.x)*.78)+vec3(.0013,.0014,.0021)*(.46+nap);
      #include <opaque_fragment>`);
  };
  const table=mesh(scene,cloth,velvet);
  table.rotation.y=home.yaw;
  table.castShadow=false;


  // Mortised frame. Curved feet are cut in the side plane of each stile.
  function foot(x,z,top,w,reach) {
    const p=group(frame,x,0,z);
    const s=new T.Shape();
    s.moveTo(-reach,0);
    s.lineTo(-reach,.2);
    s.bezierCurveTo(-.09,.36,-.12,.69,-.13,top-.3);
    s.lineTo(-.16,top);s.lineTo(.16,top);
    s.lineTo(.13,.55);s.quadraticCurveTo(.12,.29,.19,.01);
    s.closePath();
    const leg=slab(p,s,w,wood,.017);
    leg.rotation.y=PI/2;
    const {position,uv}=leg.geometry.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,position.getY(i)/3,(position.getX(i)+position.getZ(i))*.72);
    block(p,0,0,reach*.45,w+.01,.043,reach*1.09,darkWood);
  }
  for(const x of [-1.99,3.03]) {
    foot(x,1.78,1.97,.27,.398);
    block(frame,x,1.93,1.78,.32,.53,.42,wood,.019);
    block(frame,x,1.86,.04,.23,.24,3.4,wood);
    block(frame,x,.21,-.04,.22,.22,3.54,wood);
    block(frame,x,1.39,-1.87,.24,2.79,.24,darkWood);
    block(frame,x,2.46,-.95,.24,.265,1.96,wood);
    block(frame,x,1.35,-.12,.235,2.38,.27,wood);
    for(const [z,y] of [[1.8,1.93],[-.1,2.46],[-.95,2.46],[-1.86,.2],[.5,.2]]) {
      const pin=group(frame,x+.135,y,z);
      pin.rotation.y=PI/2; screw(pin,0,0,0,.05);
    }
  }
  foot(-3.67,1.13,1.9,.23,.326);
  for(const y of [.26,1.85]) {
    block(frame,-.36,y,-1.86,6.86,.22,.25,darkWood);
    block(frame,.46,y,1.39,5.12,.18,.2,darkWood);
    block(frame,-2.86,y,1.07,1.65,.2,.23,wood);
  }
  block(frame,-3.64,1.03,-.98,.23,2.08,.23,darkWood);
  block(frame,-3.65,1.89,.16,.24,.23,2.36,wood);
  block(frame,-2.98,1.9,1.32,1.72,.25,.32,wood);
  block(frame,-2.81,1.965,1.18,1.64,.13,.39,wood);
  block(frame,.52,1.88,1.74,4.91,.19,.23,wood);
  block(frame,.52,1.966,1.74,4.9,.04,.25,darkWood);
  for(const x of [-1.73,2.78,-2.29]) screw(frame,x,1.86,x<-2?1.49:1.86);
  block(frame,.06,2.469,-.125,5.94,.277,.26,wood,.021);
  block(frame,.15,2.596,-.116,5.62,.043,.275,darkWood);
  block(frame,-.11,2.43,-1.86,6.4,.19,.24,darkWood);
  block(frame,.41,3.533,-1.81,4.28,.233,.25,wood);
  block(frame,-2.709,3.548,-.453,.25,2.2,.233,wood);
  block(frame,-1.56,3.385,-1.506,.203,2.235,.208,darkWood);
  block(frame,-3.57,3.392,-2.137,.18,2.269,.19,darkWood);
  block(frame,-2.95,2.43,-1.05,.24,.23,1.77,wood);
  block(frame,-2.56,3.375,-1.66,2.18,.12,.22,darkWood);
  block(frame,-2.705,3.37,-.991,.2,.12,1.153,wood);
  block(frame,-2.71,4.587,-.471,.234,.067,.205,darkWood);
  block(frame,-3.533,2.43,-1.223,.225,.21,2.11,darkWood);
  block(frame,-1.557,2.45,-1.306,.23,.224,1.185,darkWood);
  block(frame,2.48,3.002,-1.826,.206,1.186,.18,wood);
  block(frame,3.037,2.935,-1.849,.23,.845,.252,wood);
  block(frame,2.776,3.33,-1.849,.74,.162,.23,wood);
  block(frame,.482,1.677,1.483,4.94,.159,.178,darkWood);
  rod(frame,V(-2,.82,1.12),V(3,.82,1.12),.028,aged);
  for(const x of [-1.99,3.03])block(frame,x,.825,1.255,.155,.135,1.04,darkWood);
  for(const x of [-1.98,3.02]) {
    const s=new T.Shape();
    s.moveTo(-.18,2.31);s.lineTo(-.18,2.55);
    s.bezierCurveTo(.05,2.7,.04,3.16,.05,3.36);
    s.lineTo(.45,3.36);s.quadraticCurveTo(.19,3.05,.15,2.31);s.closePath();
    const bracket=slab(frame,s,.24,wood,.015);
    bracket.position.set(x,0,-.12);bracket.rotation.y=PI/2;
    if(x<0) bracket.position.y=-.65;
    else block(frame,x,3.26,-1.07,.23,.195,1.67,wood);
  }

  // A wheel is an annular, toothed blank with bevelled radial arms, raised
  // beads on each face, and a turned collet. Pairs share a circular pitch.
  const wheels=[];
  function wheel(x,y,z,n,module,speed,phase=0,spokes=6,m=brass) {
    const p=group(scene,x,y,z);
    const r=n*module/2,t=.071, rimR=r-module*3.26;
    const s=new T.Shape();
    for(let i=0;i<n;i++) {
      for(const [f,h] of [[-.5,-1.1],[-.33,-1.1],[-.16,.93],[.16,.93],[.33,-1.1]]) {
        const a=(i+f)*TAU/n, radius=r+module*h;
        if(i===0&&f===-.5)s.moveTo(radius*Math.cos(a),radius*Math.sin(a));
        else s.lineTo(radius*Math.cos(a),radius*Math.sin(a));
      }
    }
    s.closePath();
    const hole=new T.Path();hole.absarc(0,0,rimR,0,TAU,true);s.holes.push(hole);
    slab(p,s,t,m,.0023);
    for(let j=0;j<spokes;j++) {
      const a=j*TAU/spokes;
      const b=block(p,Math.cos(a)*rimR/2,Math.sin(a)*rimR/2,0,rimR+.012,r*.134,.054,m,.007);
      b.rotation.z=a;
    }
    ring(p,0,0,.032,rimR+.007,.009,champagne);
    spindle(p,0,0,0,.257*r,.113,m);
    spindle(p,0,0,.059,.176*r,.052,bronze);
    screw(p,0,0,.089,.126*r);
    p.rotation.z=phase;
    wheels.push({p,speed,phase});
    return p;
  }
  function train(x,y,z,counts,angles,speed,module=.014,m=brass) {
    let phase=.11, last;
    counts.forEach((n,i)=>{
      if(i) {
        const a=angles[i-1],prev=counts[i-1],d=(n+prev)*module/2;
        x+=Math.cos(a)*d; y+=Math.sin(a)*d;
        phase=a+PI+(PI-(phase-a)*prev)/n;
        speed*=-prev/n;
      }
      wheel(x,y,z,n,module,speed,phase,n>45?6:5,m);
      spindle(frame,x,y,z-.22,.043,.49,oldGold);
      spindle(frame,x,y,z-.4,.083,.072,bronze);
      const bearing=V(x,y,z-.41);
      if(last)rod(frame,last,bearing,.042,oldGold);
      else rod(frame,bearing,V(x,2.43,z>0?-.127:-1.855),.052,bronze);
      last=bearing;
    });
  }
  train(-2.885,2.462,.575,[63,30,56],[-1.49,-1.26],.41,.014);
  train(-3.186,1.982,.36,[62,29],[.19],-.31,.014,aged);
  train(1.99,2.65,-.62,[61,20,36],[1.155,1.342],-.48,.014);
  train(2.15,2.64,-1.22,[61,27,36],[3.444,3.323],.36,.014,aged);
  train(.09,2.65,-.8,[50,25,32],[3.47,3.51],.69,.014,aged);
  train(-2.72,3.19,-2.36,[65,34],[-1.23],-.46,.014,oldGold);
  for(const [x,y,z] of [[1.99,2.65,-.62],[.09,2.65,-.8],[-2.885,2.462,.575]]) {
    spindle(frame,x,y,z+.19,.035,.41,champagne);
    block(frame,x,y-.13,z+.36,.135,.32,.073,bronze).rotation.z=.22;
    screw(frame,x,y,z+.397,.057);
  }
  // The winding arbor, inset bridge, counterweight and return cups.
  rod(frame,V(-2.91,2.465,.58),V(-2.873,2.423,-.24),.051,brass);
  block(frame,-2.1,2.224,.051,.25,.475,.323,wood);
  block(frame,-2.317,2.448,-.261,.34,.285,.667,wood);
  block(frame,2.927,2.369,-.123,.303,.406,.252,wood);
  rod(frame,V(1.974,2.655,-.66),V(1.974,2.655,-.048),.046,iron);
  for(const side of [-1,1]) {
    const t=block(frame,1.974+side*.122,2.567,-.048,.074,.352,.069,darkWood);
    t.rotation.z=side*.703;
  }
  screw(frame,1.974,2.654,.002,.068);
  rod(frame,V(.135,2.613,-.946),V(1.434,2.392,-1.072),.032,brass);
  rod(frame,V(.135,2.613,-.946),V(.715,2.572,-1.782),.056,bronze);
  const barrel=group(frame,.49,2.526,-1.617);
  turned(barrel,0,0,0,[[.207,-.034],[.235,-.032],[.235,.058],[.218,.079],[.099,.135],[.061,.14],[.061,.028]],brass,52);
  strut(.49,-1.617,2.62,3.411,.019);
  spindle(frame,.49,3.441,-1.729,.048,.243,oldGold);
  for(const x of [-2.727,-1.823,2.86])screw(frame,x,2.468,.01,.045);
  rod(frame,V(-2.83,1.185,.27),V(-2.67,1.185,.69),.038,bronze);
  strut(3.149,-.9,1.231,2.37);
  spindle(frame,3.142,2.372,-.9,.051,.219,oldGold);
  bead(frame,3.149,1.046,-.9,.203,oldGold);
  ring(frame,3.149,1.052,-.9,.198,.017,aged,true);
  const cups=[V(3.276,2.052,-.903),V(-2.07,2.084,.62)];
  for(const [x,y,z] of cups) {
    turned(frame,x,y,z,[[.135,-.44],[.175,-.414],[.197,-.027],[.194,0],[.172,0],[.166,-.34],[.135,-.44]],bronze,36);
    ring(frame,x,y,z,.191,.016,aged,true,36);
    rod(frame,V(x,y-.265,z),V(x>0?3.03:-1.99,1.846,z),.059,oldGold);
  }
  const pendulum=group(scene,-2.875,2.387,1.205);
  rod(pendulum,V(),V(0,-1.69,0),.037,brass);
  spindle(pendulum,0,-1.42,0,.245,.115,brass,56);
  const lens=turned(pendulum,0,-1.42,.057,[[.22,0],[.218,.018],[.05,.037],[.002,.05]],oldGold,80);
  lens.rotation.x=PI/2;
  ring(pendulum,0,-1.42,.077,.221,.012,brass);
  spindle(frame,-2.875,2.387,.95,.05,.54,oldGold);
  screw(frame,-2.875,2.387,1.25,.054);

  // Spun hopper with a rolled lip, fluted skirt, throat and escapement.
  const hx=-2.60,hz=-1.64,hy=4.89;
  const hopper=group(frame,hx,hy,hz);
  const spun=mat(0xd6b384,.919,.333,{map:brush,roughnessMap:brush,envMapIntensity:.77});

  // The polished inner surface catches a narrower reflection than the flutes.
  spun.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 worldN=inverseTransformDirection(normal,viewMatrix);
      vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float lobe=dot(normalize(R.xz),normalize(vec2(-.74,.58)));
      outgoingLight += vec3(.173,.124,.079)*smoothstep(.3,.6,-worldN.y)*(.48+.52*exp((lobe-1.)*5.));
      float white=dot(normalize(R.xz),normalize(vec2(-.922,.386)));
      outgoingLight+=vec3(.84,.651,.479)*exp((white-1.)*22.)*smoothstep(.45,.66,worldN.y);
      vec3 stripDir=normalize(vec3(-.48,.015,.87));
      outgoingLight+=vec3(.826,.636,.423)*exp((dot(R,stripDir)-1.)*29.);
      #include <opaque_fragment>`);
  };
  const collar=mat(0xad814a,.95,.296,{map:brush});
  turned(hopper,0,0,0,[[1.144,-.162],[1.201,-.16],[1.202,-.028],[1.144,-.026],[1.144,-.162]],collar);
  const profile=[
    [.25,-1.38],[.29,-1.38],[.29,-1.02],[.34,-.98],[1.035,-.26],
    [1.197,-.204],[1.226,-.174],[1.229,-.044],[1.222,-.014],
    [1.202,0],[1.132,0],[1.112,-.022],[1.096,-.142],
    [1.085,-.155],[.231,-.997],[.218,-1.035],[.218,-1.38],[.25,-1.38]
  ];
  // The tangent exit cuts a slot below the rolled rim.
  mesh(hopper,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),132,2.685,TAU-.79),spun);
  mesh(hopper,new T.LatheGeometry([...profile.slice(0,4),[.745,-.566],[.68,-.55],...profile.slice(-4)].map(v=>new T.Vector2(...v)),24,1.895,.79),spun);
  for(const a of [1.895,2.685]){
    const point=(r,y)=>V(r*Math.sin(a),y,r*Math.cos(a));
    rod(hopper,point(.7,-.56),point(1.15,-.165),.028,oldGold);
  }
  for(const [r,y,t,m] of [[1.203,-.012,.014,champagne],[1.221,-.147,.014,champagne],[1.18,-.199,.033,bronze],[1.095,-.151,.009,oldGold],[.332,-1,.036,brass],[.291,-1.094,.014,champagne],[.297,-1.334,.017,brass],[.353,-1.417,.036,oldGold]]) ring(hopper,0,y,0,r,t,m,true,112);
  for(let i=0;i<36;i++) {
    const a=i*TAU/36;
    if(a>1.875&&a<2.72)continue;
    const rib=group(hopper);
    rib.rotation.y=a;
    const slot=new T.Shape();
    slot.moveTo(-.024,0); slot.lineTo(-.053,.83);
    slot.quadraticCurveTo(0,.953,.053,.83); slot.lineTo(.024,0);slot.closePath();
    const flute=slab(rib,slot,.026,iron,.002);
    flute.position.set(0,-.952,.374);flute.rotation.x=.774;
  }
  drum(hopper,0,-1.417,0,.368,.091,brass);
  drum(hopper,0,-1.51,0,.303,.09,bronze);
  drum(hopper,0,-1.68,0,.162,.3,brass);
  const escapement=wheel(hx,3.01,hz,63,.018,.62);
  escapement.rotation.x=-PI/2;
  for(const y of [2.83,2.91,3.11]) {
    drum(frame,hx,y,hz,.46,.046,oldGold);
    ring(frame,hx,y,hz,.46,.015,champagne,true);
  }
  spindle(frame,hx,2.84,-1.01,.052,1.385,bronze);
  drum(frame,hx,2.66,hz,.092,.38,brass);


  // Arc length is the common coordinate for the rails, trestles and balls.
  const spline=pts=>{
    const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
    curve.arcLengthDivisions=1200;
    curve.updateArcLengths();
    return curve;
  };
  const upper=spline([
    [-2.269,4.55,-2.423],[-1.932,4.539,-2.294],[-1.54,4.527,-2.25],
    [-1.018,4.508,-2.233],[-.82,4.418,-2.19],[-.362,4.229,-1.992],[.02,4.195,-1.86],
    [1.08,4.114,-1.86],[2.12,4.039,-1.86]
  ]);
  const course=spline([
    [2.12,4.039,-1.86],[2.53,4.004,-1.86],[3.08,3.963,-1.76],
    [3.498,3.89,-1.42],[3.63,3.874,-.91],[3.57,3.809,-.415],
    [3.21,3.743,-.01],[2.63,3.669,.12],[1.55,3.547,.12],
    [.22,3.396,.12],[-1.25,3.228,.12],[-1.95,3.199,.083],
    [-2.84,3.137,.102],[-3.47,3.008,.18],[-3.88,2.875,.39],
    [-3.968,2.8,.811],[-3.775,2.658,1.182],[-3.36,2.562,1.359],
    [-2.88,2.534,1.38],[-.15,2.367,1.38],[1.59,2.27,1.38],
    [3.08,2.193,1.38],[3.66,2.178,1.155],[3.944,2.151,.644],
    [3.937,2.132,.012],[3.69,2.107,-.621],[3.278,2.09,-.903]
  ]);
  const descent=spline([
    [2.12,4.039,-1.86],[2.46,3.98,-1.8],[2.95,3.773,-1.639],
    [3.336,3.465,-1.341],[3.52,3.18,-.83],[3.516,2.937,-.24],
    [3.351,2.685,.297],[3.036,2.574,.595],[2.65,2.498,.62],
    [.54,2.35,.62],[-1.63,2.195,.62],[-2.07,2.124,.62]
  ]);
  const lateral=t=>V(-t.z,0,t.x).normalize();
  const trackPoint=(c,u,x=0,y=0)=>c.getPointAt(u).addScaledVector(lateral(c.getTangentAt(u)),x).addScaledVector(yAxis,y);
  const gauge=.125, railR=.029, guardOffset=.194;
  const marbleRadius=.151;
  const rollingHeight=(slope,r)=>Math.sqrt((marbleRadius+r)**2-gauge**2-slope**2);
  const rollRadius=rollingHeight(0,railR);
  function railLevel(c,u,lip,outside) {
    if(c===descent)return 0;
    const turn=c===upper?0:T.MathUtils.smoothstep(u,.01,.11);
    const front=c===course?T.MathUtils.smoothstep(u,.48,.55):0;
    const lift=mix(.105,.211,turn);
    if(lip)return mix(lift,.132,front);
    const bank=mix(.006,-.034,turn);
    return mix(outside?bank:mix(-.033,.016,turn),.009,front);
  }
  function railsFor(c,count,stations,hand,guard=true) {
    for(const offset of [-gauge,gauge,hand*guardOffset]) {
      const lip=Math.abs(offset)>gauge;
      if(lip&&!guard)continue;
      const list=[];
      for(let i=0;i<=count;i++) {
        const u=i/count;
        const level=railLevel(c,u,lip,offset*hand>0);
        list.push(trackPoint(c,u,offset,level));
      }
      wire(frame,list,guard ? (lip ? .024 : railR) : .021,guard ? rails : bronze,count,16);
    }
    for(const u of stations) {
      const a=trackPoint(c,u,-hand*.144,.008),b=trackPoint(c,u,hand*.16,.004);
      const mid=trackPoint(c,u,0,-.092);
      const end=trackPoint(c,u,hand*guardOffset,railLevel(c,u,true,true));
      const pts=[a,trackPoint(c,u,-hand*.125,-.047),mid,trackPoint(c,u,hand*.128,-.055),b];
      if(guard)pts.push(end);
      wire(frame,pts,.027,oldGold,18,10);
      for(const v of guard?[a,b,end]:[a,b]) bead(frame,...v,.041,brass);
    }
  }
  railsFor(upper,116,[.238,.339,.537,.632,.953],-1);
  railsFor(course,535,[.054,.119,.19,.298,.36,.417,.5,.581,.628,.705,.84,.936,.989],-1);
  railsFor(descent,185,[.175,.317,.429,.59,.764,.9],1,false);
  // A longitudinal stay joins the saddles under the middle crossing.
  const stay=[];
  for(let i=0;i<=36;i++) {
    const u=.188+.167*i/36;
    stay.push(trackPoint(course,u,.221,-.068));
  }
  wire(frame,stay,.0185,rails,54);
  for(const u of [.188,.298,.355]) {
    rod(frame,trackPoint(course,u,.221,-.068),trackPoint(course,u,.106,-.048),.023,brass);
  }
  function strut(x,z,from,to,r=.031) {
    rod(frame,V(x,from,z),V(x,to,z),r,brass);
    for(const y of [from+.035,to-.035]) drum(frame,x,y,z,r*1.86,.052,oldGold,20);
  }
  for(const [x,z,y,y2] of [[-3.57,1.195,2.015,2.56],[-2.05,1.38,2.03,2.4],[3.02,1.38,2.02,2.16],
    [-1.215,.12,2.56,3.15],[.32,.12,2.57,3.31],[2.54,.12,2.55,3.59],
    [-1.043,-2.232,3.54,4.451],[.014,-1.86,3.6,4.135],[2.12,-1.86,3.54,4.034]]) strut(x,z,y,y2);
  for(const [x,z,y] of [[-1.215,.12,2.5],[.32,.12,2.5],[2.54,.12,2.5]]) {
    spindle(frame,x,y,z-.09,.054,.395,oldGold);
    screw(frame,x,y,z+.118,.051);
  }
  const switches=[];
  function lever(x,y,z,h,scale=1) {
    const base=group(scene,x,y,z);
    base.scale.setScalar(scale);
    const contour=new T.Shape();
    contour.moveTo(-.148,-h); contour.quadraticCurveTo(-.202,-h+.06,-.13,-h+.161);
    contour.lineTo(-.083,0); contour.quadraticCurveTo(0,.15,.083,0);
    contour.lineTo(.13,-h+.161);contour.quadraticCurveTo(.202,-h+.06,.148,-h); contour.closePath();
    slab(base,contour,.076,oldGold,.012);
    for(const dx of [-.096,.096]) screw(base,dx,-h+.079,.044,.04);
    spindle(base,0,0,-.275,.053,.61,bronze);
    spindle(base,0,0,.052,.109,.075,brass);
    screw(base,0,0,.096,.069);
    const handle=group(scene,x,y,z);
    handle.scale.setScalar(scale);
    for(const dz of [0,-.55]) {
      rod(handle,V(0,0,dz),V(0,.419,dz),.066,brass,16,.045);
      spindle(handle,0,.42,dz,.073,.068,brass);
    }
    spindle(handle,0,.42,-.273,.041,.6,champagne);
    screw(handle,0,.42,.037,.036);
    switches.push({handle,base});
    return handle;
  }
  const blade=lever(2.099,3.943,-1.57,.48);
  lever(.068,4.097,-1.568,.591);
  lever(.419,3.275,.411,.735,1.06);
  const selector=group(scene,2.12,4.024,-1.86);
  // Rocker pivot carried through both cheeks.
  spindle(frame,.419,3.275,-.031,.043,.883,oldGold);
  spindle(frame,1.26,3.773,-1.644,.047,.467,bronze);
  strut(1.26,-1.81,3.605,3.775);
  // Tie the vertical standards into the underside of both rails.
  for(const [x,y,z] of [[-1.215,3.164,.12],[.32,3.352,.12],[2.54,3.597,.12],
      [-2.05,2.425,1.38],[3.02,2.139,1.38],[-3.57,2.566,1.214]]) {
    wire(frame,[V(x,y+.04,z-.124),V(x,y,z),V(x,y+.041,z+.124)],.026,brass,12,8);
  }
  spindle(frame,2.527,2.482,.048,.053,.205,oldGold);
  rod(frame,V(3.15,2.453,-.08),V(3.482,2.788,-.063),.024,bronze);
  spindle(frame,-.034,2.797,.016,.049,.649,brass);
  strut(-.034,-.12,2.542,2.799,.042);
  strut(.067,-1.865,3.566,4.02,.04);
  spindle(frame,.421,2.594,.203,.035,.483,brass);
  block(selector,.19,0,0,.39,.06,.051,champagne);
  block(frame,-1,3.57,-1.65,.83,.13,.07,brass,.02);
  for(const x of [-1.32,-.68]) screw(frame,x,3.57,-1.607,.04);
  strut(-.884,-1.76,2.56,4.3,.04);
  rod(frame,V(-.884,4.276,-1.76),V(-1.043,4.4,-2.232),.023,brass);
  spindle(frame,-1.043,3.555,-2.013,.038,.441,oldGold);
  spindle(frame,-1.043,4.42,-2.232,.034,.304,brass);
  drum(frame,-.884,3.57,-1.76,.106,.176,brass);
  rod(frame,V(-.88,3.55,-1.76),V(-.29,2.45,-.76),.037,brass);
  rod(frame,V(.419,3.275,-.39),V(1.26,3.773,-1.451),.056,champagne);
  spindle(frame,1.26,3.773,-1.55,.071,.24,oldGold);
  screw(frame,1.26,3.773,-1.41,.065);
  block(frame,-.068,2.64,.29,.757,.123,.071,brass,.027);
  screw(frame,-.364,2.639,.334,.052);
  const handwheel=wheel(-.034,2.797,.36,37,.012,-.67,0,5);
  ring(handwheel,0,0,.032,.215,.025,brass);

  // Tuned glass slips and graduated banks of hollow resonators.
  const keys=[], frequencies=[293.665,329.628,369.994,440,493.883,587.33,659.255,739.989,880,987.767];
  const palette=[0x4b0612,0x76121b,0xb51b10,0xff6e13,0xf18e1c,0xe5a337,0x02777a,0x00677a,0x164089,0x102e78];
  const pipe=mat(0xe2b574,.975,.31,{map:brush,envMapIntensity:.42});
  // A narrow strip close to the bass resonators, reflected by the cylindrical normals.
  function stripLight(material,axis,color,width) {
    material.customProgramCacheKey=()=>axis.join(',');
    material.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 reflection=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float k=dot(normalize(reflection.xz),normalize(vec2(${axis.join(',')})));
        float strip=exp((k-1.)*${width.toFixed(1)});
        outgoingLight+=vec3(${color.join(',')})*strip;
        #include <opaque_fragment>`);
    };
  }
  stripLight(pipe,[-.68,.79],[.33,.223,.11],19);
  for(let i=0;i<15;i++) {
    const x=-1.212+i*.2733,top=1.687, length=1.54-.065*i;
    turned(frame,x,top,1.75,[[.061,0],[.061,-length],[.067,-length-.002],[.072,-length+.006],[.072,-.012],[.071,0],[.061,0]],pipe,32);
    drum(frame,x,top-.028,1.75,.06,.01,iron,20);
    drum(frame,x,top+.045,1.75,.016,.15,brass,10);
    ring(frame,x,top-.033,1.75,.071,.005,oldGold,true,24);
    ring(frame,x,top-length+.018,1.75,.071,.004,brass,true,24);
  }
  const foil=surface(128,256,(x,y)=>{
    const f=154+110*noise(x*8,y*14)+65*noise(x*30,y*90)+rand()*47;
    return [f,f,f];
  });
  for(let i=0;i<10;i++) {
    const x=-1.505+i*.465,p=group(scene,x,2.022,.934);
    const tint=new T.Color(palette[i]);
    const glass=new T.MeshPhysicalMaterial({
      color:tint,metalness:.34,roughness:.21,clearcoat:.83,clearcoatRoughness:.164,envMapIntensity:.264,roughnessMap:foil,bumpMap:foil,bumpScale:.009,
      transparent:true,opacity:.73,ior:1.53,emissive:tint,emissiveIntensity:.08
    });
    const base=mat(palette[i],.49,.26,{emissive:tint,emissiveIntensity:.07,envMapIntensity:.112,map:foil});
    block(p,0,-.038,0,.388,.062,1.805,base,.014);
    block(p,0,.017,0,.393,.066,1.81,glass,.022);
    for(const z of [-.68,.683]) {
      drum(p,0,.054,z,.056,.021,bronze,24);
      bead(p,0,.067,z,.043,champagne).scale.y=.032;
    }
    for(const [z,y] of [[.446,2.359-.055*x],[-.314,2.303+.07*x]]) {
      const h=y-2.104;
      drum(p,0,.05+h/2,z,.014,h,oldGold,10);
      bead(p,0,.05+h,z,.029,brass);
    }
    keys.push({x,p,base,glass,age:10});
  }


  // Diffuse halos only appear around lit glass and the motion of the beads.
  const bloom=surface(96,96,(x,y)=>{
    const d=Math.hypot(x-.5,y-.5)*2, a=255*Math.max(0,1-d)**3;
    return [a,a,a];
  });
  function glow(p,color,w) {
    const m=new T.SpriteMaterial({map:bloom,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true});
    const flare=new T.Sprite(m);
    p.add(flare); flare.scale.set(w,w,1);
    return flare;
  }
  for(const key of keys) {
    key.flare=glow(key.p,key.glass.color,1.85);
    key.flare.position.set(0,.19,.38);key.flare.visible=false;
  }

  const crystal=new T.MeshPhysicalMaterial({color:0xb7b6a6,metalness:.62,roughness:.087,clearcoat:1,
    ior:1.52,specularIntensity:1,transparent:true,opacity:.48,envMapIntensity:1.56});
  crystal.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float incidence=abs(dot(normalize(vViewPosition),normal));
      float edge=pow(1.-incidence,2.);
      vec3 light=normalize((viewMatrix*vec4(-.36,.87,.39,0.)).xyz);
      float spec=pow(max(0.,dot(normal,normalize(light+normalize(vViewPosition)))),116.);
      outgoingLight+=vec3(1.,.94,.85)*(spec*5.+edge*.28);
      diffuseColor.a=clamp(.37+edge+spec*2.,0.,1.);
      #include <opaque_fragment>`);
  };
  const silver=mat(0xc1bcaa,.98,.14);
  // Batch rigid parts in their own local coordinate system. Leave the
  // control pivots and each moving mechanism independently pickable.
  function batch(root) {
    root.updateMatrixWorld(true);
    const local=new T.Matrix4().copy(root.matrixWorld).invert(), batches=new Map();
    root.traverse(o=>{
      if(!o.isMesh)return;
      if(!batches.has(o.material))batches.set(o.material,[]);
      batches.get(o.material).push(o);
    });
    for(const [material,parts] of batches) {
      if(parts.length<2)continue;
      let vertices=0,indices=0;
      for(const {geometry:g} of parts){
        vertices+=g.attributes.position.count;
        indices+=g.index?g.index.count:g.attributes.position.count;
      }
      const g=new T.BufferGeometry();
      const index=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);
      let base=0,next=0;
      const pos=new T.BufferAttribute(new Float32Array(vertices*3),3);
      const normal=new T.BufferAttribute(new Float32Array(vertices*3),3);
      const uv=new T.BufferAttribute(new Float32Array(vertices*2),2);
      const v=V(),transform=new T.Matrix4(),normals=new T.Matrix3();
      for(const o of parts) {
        const geo=o.geometry, attr=geo.attributes, n=attr.position.count;
        transform.multiplyMatrices(local,o.matrixWorld);
        normals.getNormalMatrix(transform);
        for(let i=0;i<n;i++) {
          v.fromBufferAttribute(attr.position,i).applyMatrix4(transform);
          pos.setXYZ(base+i,v.x,v.y,v.z);
          v.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normals);
          normal.setXYZ(base+i,v.x,v.y,v.z);
        }
        uv.array.set(attr.uv.array,base*2);
        if(geo.index)for(const i of geo.index.array)index[next++]=base+i;
        else for(let i=0;i<n;i++)index[next++]=base+i;
        base+=n;
        o.removeFromParent();
        if(geo!==ballGeo)geo.dispose();
      }
      g.setAttribute('position',pos).setAttribute('normal',normal).setAttribute('uv',uv);
      g.setIndex(new T.BufferAttribute(index,1));
      mesh(root,g,material);
    }
  }
  batch(frame);
  for(const {p} of [...wheels,...keys])batch(p);
  for(const {base,handle} of switches){batch(base);batch(handle);}
  const pool=[];
  function marble() {
    if(pool.length)return pool.pop();
    const p=group(scene);
    const shell=mesh(p,new T.SphereGeometry(marbleRadius,40,28),crystal);
    shell.castShadow=false;
    ring(p,0,0,0,marbleRadius-.004,.0045,silver).rotation.y=.46;
    bead(p,.072,.076,.096,.023,silver);
    const trail=Array.from({length:6},(_,i)=>{
      const f=glow(scene,0xffd490,.25-i*.019);
      f.material.opacity=.17-i*.024;
      return f;
    });
    return {p,trail};
  }
  function release(m) {
    m.p.visible=false;
    for(const f of m.trail)f.visible=false;
    pool.push(m);
  }
  function pointAt(c,s) {
    if(s<0) {
      const a=.4-PI/2+s/.85;
      return V(hx+.85*Math.cos(a),4.55+rollRadius-s*.023+Math.max(0,-s-3.7)**2*.59,hz+.85*Math.sin(a));
    }
    // Solve the two circle contacts in the banked rail cross-section.
    const u=Math.min(s/c.getLength(),1);
    const left=railLevel(c,u,false,true),right=railLevel(c,u,false,false);
    const slope=(right-left)*.5, span=Math.hypot(gauge,slope);
    const lift=rollingHeight(slope,c===descent ? .021 : railR)/span;
    const pos=c.getPointAt(u);
    if(slope)pos.addScaledVector(lateral(c.getTangentAt(u)),-slope*lift);
    pos.y+=(left+right)*.5+gauge*lift;
    return pos;
  }
  function put(c=upper,u=0) {
    const m=marble();
    m.p.visible=true;
    m.p.quaternion.identity();
    m.c=c;m.s=c===upper&&u===0?-4.68:u*c.getLength();
    m.fall=0;
    m.speed=m.s<0?2.78:3.8;
    m.p.position.copy(pointAt(c,m.s));
    for(const f of m.trail) { f.position.copy(m.p.position); f.visible=false; }
    state.balls.push(m);
  }
  function note(i,backward) {
    const key=keys[i];
    key.age=0; state.notes++;
    key.flare.position.z=backward?-.36:.402;
    audio.playChime(frequencies[i],backward?1.38:1.04,backward||i%3===0,.57);
  }
  function advance(m,dt) {
    const prev=m.p.position.clone();
    m.s+=dt*m.speed;
    if(m.s>m.c.getLength()) {
      if(m.c!==upper) {
        // The end stop takes up horizontal momentum before the ball falls
        // through the flared mouth of the collector.
        if(!m.fall)m.p.position.copy(pointAt(m.c,m.c.getLength()));
        const cup=cups[m.c===course?0:1];
        m.fall+=dt;
        m.p.position.y-=9.81*(m.fall-.5*dt)*dt;
        for(const f of m.trail)f.visible=false;
        return m.p.position.y>cup.y-marbleRadius-.028;
      }
      m.s-=upper.getLength();
      m.c=state.route?descent:course;
    }
    const v=pointAt(m.c,m.s);
    const dx=v.clone().sub(prev);
    // Rolling without slip: translational energy plus 2/5 rotational inertia.
    const gain=(prev.y-v.y)*9.81/1.4;
    m.speed=clamp(Math.sqrt(Math.max(0,m.speed*m.speed+2*gain))-.058*dt*m.speed,2.8,4.55);
    const axis=V(dx.z,0,-dx.x).normalize();
    m.p.rotateOnWorldAxis(axis,dx.length()/rollRadius);
    m.p.position.copy(v);
    const back=m.c===descent;
    if((back&&v.z>.55&&v.x<prev.x)||(!back&&v.z>1.31&&v.x>prev.x)) {
      keys.forEach(({x},i)=>{
        if(back?prev.x>x&&v.x<=x:prev.x<x&&v.x>=x)note(i,back);
      });
    }
    let dest=prev;
    for(const f of m.trail) {
      f.visible=true;
      f.position.lerp(dest,Math.min(1,dt*52));
      dest=f.position;
    }
    return true;
  }
  function switchRoute() {
    state.route=1-state.route;
    audio.playStoneClick();
  }
  function mechanism(dt) {
    for(const {p,speed,phase} of wheels)p.rotation.z=phase+state.time*speed*1.65;
    pendulum.rotation.z=.21*Math.sin(state.time*4.4);
    const target=state.route ? -.49 : .084;
    for(const {handle} of switches)handle.rotation.z=mix(handle.rotation.z,target,1-Math.exp(-18*dt));
    selector.rotation.y=.67*blade.rotation.z;
    for(const key of keys) {
      const age=key.age+=dt, e=Math.exp(-4.6*age), wobble=Math.exp(-11*age);
      key.p.position.y=2.022-wobble*(.102+.032*Math.sin(64*age));
      key.p.rotation.x=wobble*.048*Math.cos(61*age);
      key.glass.emissiveIntensity=.015+e*4.2;
      key.base.emissiveIntensity=.021+e*2.7;
      key.flare.visible=age<1.1;
      key.flare.material.opacity=e*2.1;
    }
  }
  function step(dt) {
    let remain=dt;
    while(remain>0) {
      const delta=Math.min(1/90,remain);
      remain-=delta; state.time+=delta; state.auto+=delta; state.flip=(state.flip||0)+delta;
      if(state.autoDemo&&!state.drag) {
        state.yaw=home.yaw+Math.sin(state.time*.45)*.25;
        state.pitch=home.pitch+Math.sin(state.time*.31)*.045;
        aim();
        if(state.flip>=4.6) { state.flip=0; state.route=1-state.route; }
      }
      if(state.queue.length&&state.time>=state.queue[0]) {
        state.queue.shift(); put();audio.playStoneClick();state.auto=0;
      }
      if(state.auto>=.78&&state.balls.length<8) { put();state.auto=0; }
      for(let i=state.balls.length-1;i>=0;i--) {
        if(!advance(state.balls[i],delta)) release(state.balls.splice(i,1)[0]);
      }
      mechanism(delta);
    }
  }
  function reset() {
    state.balls.forEach(release);
    Object.assign(state,home,{time:0,route:0,drag:null,auto:0,flip:0,autoDemo:!window.DAGApp.still,balls:[],queue:[],notes:0});
    for(const key of keys)key.age=10;
    mechanism(2); weather(0); aim();
    put(upper,.745);
    for(const u of [.22,.346,.646,.711])put(course,u);
  }
  function launch(count) {
    for(let i=0;i<count;i++) {
      if(i===0&&!state.queue.length) { put(); audio.playStoneClick(); state.auto=0; }
      else state.queue.push(Math.max(state.time,state.queue[state.queue.length-1]||0)+.32);
    }
  }
  function action(i) {
    if(i===-1)reset();
    if(i===0)launch(6);
    if(i===1){state.autoDemo=false;switchRoute();}
  }
  const ray=new T.Raycaster();
  function pointer(k,x,y) {
    if(k==='down'){state.autoDemo=false;state.drag={x,y,yaw:state.yaw,pitch:state.pitch,moved:false};}
    const d=state.drag;
    if(!d)return;
    if(k==='move') {
      const dx=x-d.x,dy=y-d.y;
      if(Math.hypot(dx,dy)>4)d.moved=true;
      if(d.moved) {
        state.yaw=d.yaw-dx*.007;
        state.pitch=clamp(d.pitch+dy*.005,-.045,1.49);
        aim();
      }
    }
    if(k==='up') {
      if(!d.moved) {
        ray.setFromCamera({x:x*2/W-1,y:1-y*2/H},camera);
        if(ray.intersectObjects(switches.flatMap(s=>[s.handle,s.base]),true).length)switchRoute();
        else launch(1);
      }
      state.drag=null;
    }
  }
  function key(code,down) {
    if(!down)return;
    if(code==='KeyE')switchRoute();
    if(code==='Space')launch(1);
  }
  // The shared standalone handler normally binds Space to action zero.
  if(!window.DAGApp.syncMode)window.addEventListener('keydown',e=>{
    if(e.code==='Space') {
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)key(e.code,true);
    }
  },true);
  // Optical diffusion. The only source is the current antialiased WebGL frame.
  const film=new T.FramebufferTexture(W,H);
  film.magFilter=film.minFilter=T.LinearFilter;
  const lensScene=new T.Scene(), lensCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  lensScene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{film:{value:film},texel:{value:new T.Vector2(1/W,1/H)}},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;
      uniform sampler2D film;
      uniform vec2 texel;
      void main(){
        vec3 c=texture2D(film,v).rgb;
        vec3 close=vec3(0.),light=vec3(0.);
        vec2 dir=vec2(.71,.71);
        for(int i=0;i<12;i++){
          float r=float(i);
          vec3 tap=texture2D(film,v+texel*dir*(2.+r*.9)).rgb;
          light+=tap*tap;
          if(i<6)close+=texture2D(film,v+dir*texel*1.36).rgb;
          dir=mat2(-.7374,.67549,-.67549,-.7374)*dir;
        }
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        c=mix(c,close/6.,.306);
        c+=light*.0093+grain*.023;
        gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.299,.587,.114))),.068),1.);
      }`
  })));
  const origin=new T.Vector2();
  function draw() {
    renderer.render(scene,camera);
    renderer.copyFramebufferToTexture(origin,film);
    renderer.render(lensScene,lensCamera);
  }
  window.DAGApp.mount({
    init:reset,step,draw,
    pointer,key,action,weather,tour:()=>launch(6),clear(){state.drag=null;},
    reading:()=>`轨道 ${state.route?'B（下行）':'A（上行）'}  ·  运行弹珠 ${state.balls.length} 颗  ·  已奏 ${state.notes} 音`
  });
})();
