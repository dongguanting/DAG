'use strict';
// Case 15 (id === 14): Dust Site B — First-Person Tactical FPS (CS-inspired)
// Both LLM white-box and DAG PBR renderers share identical collision, ballistics, recoil, smoke occlusion, and bot AI.
var weather=0,state;
function initCSArena(){
 // Give the standalone canvas a self-contained site icon.
 if(!document.querySelector('link[rel=icon]')){
  const icon=document.createElement('link');
  icon.rel='icon';
  icon.href=URL.createObjectURL(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle fill="#34312d" cx="16" cy="16" r="16"/><path stroke="#80da80" stroke-width="3" d="M16 4v8m0 8v8M4 16h8m8 0h8"/></svg>'],{type:'image/svg+xml'}));
  document.head.appendChild(icon);
 }
 const T=THREE,vec=(...a)=>new T.Vector3(...a);
 const scene=new T.Scene();
 const cam=new T.PerspectiveCamera(dag?57.4:64,16/9,.03,420);
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 const initSize=still?1920:1280;
 r.setSize(initSize,initSize*9/16);
 let detail=initSize;
 const rand=seed(7355);
 const mats={},cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,16),sph=new T.SphereGeometry(1,16,12);
 const enemies=[],allies=[],tracers=[],shells=[],decals=[],sparks=[],smokes=[];
 let finishMode=0,paused=false,drag=null,first=true,keys={};

 function smoothstep(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
 function mat(c,rough=.7,metal=0){
  if(typeof c==='object')return c;
  const k=c+'_'+rough+'_'+metal;
  return mats[k]??=new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
 }
 function lit(c,op=1){
  const k='l_'+c+'_'+op;
  return mats[k]??=new T.MeshBasicMaterial({color:c,transparent:op<1,opacity:op});
 }
 function group(x,y,z,p=scene){const a=new T.Group();p.add(a);a.position.set(x,y,z);return a}
 function mesh(geo,c,x,y,z,p=scene){const a=new T.Mesh(geo,mat(c));a.position.set(x,y,z);p.add(a);return a}
 function cub(x,y,z,w,h,d,c,p=scene){const a=mesh(cube,c,x,y,z,p);a.scale.set(w,h,d);return a}
 function egg(x,y,z,w,h,d,c,p=scene){const a=mesh(sph,c,x,y,z,p);a.scale.set(w,h,d);return a}
 function tube(x,y,z,rt,rb,h,c,p=scene,seg=16){return mesh(new T.CylinderGeometry(rt,rb,h,seg),c,x,y,z,p)}
 function panel(x,y,z,w,h,m,p=scene){return mesh(new T.PlaneGeometry(w,h),m,x,y,z,p)}

 // Cross sections along local Y form a continuous organic surface.
 function loft(rows,material,parent,seg=22){
  const pts=[],uvs=[],idx=[],k=seg+1;
  for(let i=0;i<rows.length;i++){
   const [y,rx,rz,ox=0,oz=0]=rows[i];
   for(let j=0;j<=seg;j++){
    const a=j*TAU/seg;
    pts.push(ox+rx*sin(a),y,oz+rz*cos(a));
    uvs.push(j/seg,i/(rows.length-1));
    const f=i*k+j;
    if(i&&j)idx.push(f-k-1,f,f-k,f-k-1,f-1,f);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const m=typeof material==='object'?material:mat(material);
  m.side=T.DoubleSide;
  return mesh(geo,m,0,0,0,parent);
 }

 // Procedural noise & Canvas texture helpers
 const seedGrid=Float32Array.from({length:65536},rand);
 function noise(x,z){
  let u=floor(x),v=floor(z);
  const f=(a,b)=>seedGrid[(a&255)+((b&255)<<8)];
  x-=u;z-=v;x*=x*(3-2*x);z*=z*(3-2*z);
  return mix(mix(f(u,v),f(u+1,v),x),mix(f(u,v+1),f(u+1,v+1),x),z);
 }
 function fb(x,z){return noise(x,z)*.48+noise(x*2,z*2)*.25+noise(x*4,z*4)*.14+noise(x*8,z*8)*.08+noise(x*16,z*16)*.05}
 function pixels(w,h,fn){
  const im=g.createImageData(w,h),a=im.data;
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){const c=fn(i,j);a[k++]=c[0];a[k++]=c[1];a[k++]=c[2];a[k++]=c[3]??255}
  g.putImageData(im,0,0);
 }
 function tx(w,h,draw,repeat=false){
  const tex=new T.CanvasTexture(plate(w,h,draw));
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
  if(repeat){tex.wrapS=tex.wrapT=T.RepeatWrapping}
  return tex;
 }
 function paint(map,bump=.04,rough=.84,metal=0,env=null,envInt=.35){
  const opts={map,bumpMap:map,bumpScale:bump,roughness:rough,metalness:metal};
  if(env){opts.envMap=env;opts.envMapIntensity=envInt}
  return new T.MeshStandardMaterial(opts);
 }

 // Shared collision boxes: [x, z, w, d, h, kind]
 const wallSpecs=[
  [-7.2, 6.2, 6.2, 17.5, 7.6, 'wall'],
  [-11.8, -5.5, 6.0, 18.0, 7.4, 'wall'],
  [7.2, 6.8, 6.2, 16.5, 7.8, 'wall'],
  [10.2, -6.2, 7.4, 16.0, 7.2, 'wall'],
  [0, -14.8, 25.0, 3.2, 7.4, 'wall'],
  [5.4, -13.2, 6.4, 4.8, 10.6, 'tower'],
  [0, 17.2, 18.0, 2.6, 6.8, 'wall'],
  [-3.25, 2.3, 1.68, 1.68, 1.56, 'crate'],
  [-3.25, 2.3, 1.52, 1.52, 2.98, 'crateTop'],
  [-2.05, 0.75, 1.56, 1.56, 1.24, 'crate'],
  [2.15, -2.05, 2.65, 1.08, 1.24, 'lowWall'],
  [3.45, -3.55, 1.72, 1.72, 1.62, 'crate'],
  [-0.95, -5.65, 2.35, 1.35, 1.36, 'lowWall'],
  [-4.65, -4.8, 1.85, 1.85, 1.75, 'crate'],
  [-4.65, -7.2, 1.85, 1.85, 2.95, 'crate'],
  [4.85, 4.2, 1.65, 1.65, 1.32, 'crate'],
  [-6.8, -10.5, 2.4, 2.4, 2.1, 'crate'],
  [1.6, -9.8, 2.2, 1.8, 1.55, 'crate']
 ];
 const colliders=[];
 for(const [x,z,w,d,h,kind] of wallSpecs){
  if(kind==='crateTop')continue;
  colliders.push({x,z,w,d,h,kind});
 }
 colliders.find(c=>c.x===-3.25&&c.z===2.3).h=2.98;

 // Crisp high-contrast Mediterranean sunlit lighting (warm key + cool slate shadow bounce!)
 scene.background=new T.Color(dag?0x9cc5eb:0x8fb5d4);
 scene.fog=new T.FogExp2(dag?0xdcc9ad:0x9eb8ce,dag?.0048:.013);
 const hemi=new T.HemisphereLight(dag?0xb4d6f8:0xe6f2ff,dag?0x7d654b:0x8d7e6c,dag?.66:1.55);
 const sun=new T.DirectionalLight(dag?0xfff1d4:0xfff1d6,dag?3.55:2.1);
 sun.position.set(17,22,12);
 const fill=new T.DirectionalLight(0x88b4e4,dag?.11:0);
 fill.position.set(2,5,12);
 scene.add(hemi,sun,fill);
 if(dag){
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.012;sun.shadow.bias=-.00008;
  Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:2,far:72});
  sun.shadow.camera.updateProjectionMatrix();
 }

 // Materials palette (LLM white-box vs DAG sunlit Mediterranean PBR)
 let sandstoneMat,plasterMat,floorMat,crateMat,woodDoorMat,corrugatedMat,ironMat,darkArchMat,skyMesh,dustPoints;
 let gunMat,gunDarkMat,gunTanMat,gunAccentMat,gloveMat,glovePalmMat,sleeveMat,lensMat,reticleMat,envMap;
 let smokeTex,sparkTex,flashTex,decalTex,lanternLights=[];

 if(dag){
  // Equirectangular warm-sandstone + bright-sky environment reflection map (makes anodized metal gun & visor gleam!)
  envMap=tx(512,256,()=>{
   box(0,0,512,256,lin(0,0,0,256,'#7db7eb','#cbe2f6','#fff4dc','#d5b78c','#9a7f5d','#68543d'));
   oval(360,54,82,42,'rgba(255,252,235,.95)');
   for(let k=0;k<8;k++)box(k*64,132,38,90,'rgba(245,220,180,.18)');
  });
  envMap.mapping=T.EquirectangularReflectionMapping;

  // Seamless fractal fields. Coordinates wrap per octave so that chipped
  // mortar joints and exposed patches continue through texture boundaries.
  function tiled(u,v,n,off=0){
   const i=floor(u*n),j=floor(v*n),fx=u*n-i,fy=v*n-j;
   const cell=(a,b)=>seedGrid[((a+n)%n+((b+n)%n)*193+off)&65535];
   const dx=fx*fx*(3-2*fx),dy=fy*fy*(3-2*fy);
   return mix(mix(cell(i,j),cell(i+1,j),dx),mix(cell(i,j+1),cell(i+1,j+1),dx),dy);
  }
  function rock(x,y,f,offset){
   let s=0,amp=.44;
   for(let k=0;k<7;k++,amp*=.59,f*=2)s+=(tiled(x,y,f,offset+k*41)-.5)*amp;
   return s;
  }
  const stoneTex=tx(1024,1024,()=>{
   pixels(1024,1024,(i,j)=>{
    const x=i/1024,y=j/1024;
    const a=rock(x,y,4,35),b=rock(x,y,11,382),c=rock(x,y,43,1841);
    const fine=rand()-.5,grain=c*2.1+fine*.46;
    const yy=j+b*11+grain*2.5,by=mod(yy,64),row=mod(floor(yy/64),16);
    const xx=i+(row%2)*64+sin(row*42)*42+a*23+c*6+fine;
    const bx=mod(xx,128),ix=mod(floor(xx/128),8);
    const face=seedGrid[row*8+ix]-.5;
    const edge=min(bx,128-bx,by,64-by)-3-max(0,7-min(bx,128-bx))*.38+grain*4;
    const groove=1-smoothstep(-1,2.6,edge),lip=(1-smoothstep(2,6,edge))*(1-groove);
    const layer=a*.78+b*.48+c*.27+fine*.016;
    const exposed=1-smoothstep(-.061,-.049,layer);
    const broken=1-smoothstep(.004,.018,abs(layer+.051));
    const pit=max(0,-grain-.45)*98;
    const plaster=201+a*63+b*54+c*41+fine*15-pit;
    const stone=182+face*32+b*66+c*63+fine*23-62*groove+lip*21-pit;
    const v=mix(plaster,stone,exposed*.64)-broken*(21+c*32)+5;
    return [v+7,v*.887+exposed*4,v*.715+exposed*11+a*16];
   });
   for(let i=0;i<64;i++){
    let x=rand()*1024,y=rand()*1024,angle=rand()*TAU;
    for(let j=0;j<30;j++){
     const xx=x+cos(angle)*rand()*5,yy=y+sin(angle)*rand()*7;
     line(x+.9,y,xx+.9,yy,.96,'#fff5da65');
     line(x,y,xx,yy,1.18-j*.029,'#3b251995');
     angle+=rand()*1.43-.73;x=xx;y=yy;
    }
   }
  },true);
  sandstoneMat=paint(stoneTex,.021,.96);
  const plasterTex=tx(512,512,()=>{
   pixels(512,512,(i,j)=>{
    const x=i/512,y=j/512;
    const a=rock(x,y,4,423),b=rock(x,y,28,1019),p=rand()-.5;
    const v=207+a*85+b*66+p*27-max(0,-b-a-.15)*114;
    return [v+3,v*.896,v*.745];
   });
   for(let j=0;j<760;j++){
    const x=rand()*512,y=rand()*512,r=rand()**3*2.89;
    oval(x,y,r,r*.67,'#42291745');oval(x,y+r*.47,r,.49,'#ffefd355');
   }
  },true);
  plasterMat=paint(plasterTex,.019,.92);
  const paveTex=tx(1024,1024,()=>{
   pixels(1024,1024,(i,j)=>{
    const x=i/1024,y=j/1024;
    const a=rock(x,y,5,735),b=rock(x,y,28,23),fine=rand()-.5;
    const row=floor(j/128),by=mod(j+b*6+fine,128),xx=i+row%2*95;
    const bx=mod(xx+a*8+fine,204.8),col=floor(xx/204.8)%5;
    const edge=min(bx,204.8-bx,by,128-by)+b*4;
    const joint=1-smoothstep(.6,2.9,edge),lid=1-smoothstep(2.7,4.7,edge);
    const mask=smoothstep(-.11,.19,a+b*.44);
    const slab=194+sin(row*16.8+col*58.2)*8+a*50+b*39+fine*20-joint*78+lid*19;
    const dust=188+a*48+b*84+fine*32;
    const v=mix(slab,dust,mask);
    return [v+4,v*.89-mask*3,v*.756-mask*8];
   });
   for(let i=0;i<7000;i++){
    const x=rand()*1024,y=rand()*1024,r=rand()**4*2.3+.2;
    oval(x,y,r*1.34,r,'#51371d66');oval(x-1,y-.76,r*.95,r*.78,'#fff8ec6b');
   }
  },true);
  paveTex.repeat.set(10.8,10.8);
  floorMat=paint(paveTex,.011,.99);
  // Directional grain runs along each plank, including inclined battens.
  const timber=tx(512,512,()=>{
   pixels(512,512,(i,j)=>{
    const u=i/512,v=j/512;
    const wave=rock(u,v,3,35)*.055+sin(v*31+u*5)*.004;
    const q=(u+wave)*101;
    const f=noise(q,v*4)*.45+noise(q*2,v*6)*.34+noise(q*4,v*9)*.21;
    const val=157+83*(f-.5)+(noise(u*7,v*2)-.5)*39+sin(q*2+f)*6+(rand()-.5)*33;
    return [val+7,val*.831,val*.663];
   });
   for(let k=0;k<210;k++){
    const x=rand()*512,y=rand()*512;
    line(x,y,x+rand()*2-1,y+rand()*66,.3+rand(),k%3?'#321b104c':'#e5c59f87');
   }
  },true);
  crateMat=paint(timber,.008,.86);
  woodDoorMat=paint(timber,.012,.91);
  woodDoorMat.color.setHex(0xdad7cf);
  const corrTex=tx(256,512,()=>{
   pixels(256,512,(i,j)=>{
    const n=fb(i/15,j/36),v=96+(n-.5)*61+(rand()-.5)*24;
    const rust=smoothstep(.55,.72,n+sin(i*.22)*.08);
    return [v+rust*40,v+7-rust*6,v*.8-rust*21];
   });
   grain(rand,256,512,12000,1.45);
  },true);
  corrugatedMat=paint(corrTex,.008,.82,.18);
  corrugatedMat.side=T.DoubleSide;
  ironMat=new T.MeshStandardMaterial({color:0x292726,roughness:.65,metalness:.54,envMap,envMapIntensity:.2});
  darkArchMat=new T.MeshStandardMaterial({color:0x3c2f24,roughness:.95,metalness:0});

  // Bright Mediterranean sunlit azure sky dome
  const skyTex=tx(1024,256,()=>pixels(1024,256,(i,j)=>{
   const a=i*TAU/1024,h=(255-j)/256;
   const sunAmt=pow(max(0,cos(a-.55)),6)*exp(-h*2.2);
   const n=fb(i/52,j/24);
   const hor=pow(clamp(1-h*1.55,0,1),1.5);
   const R=mix(182,255,hor)+sunAmt*65+(n-.5)*14;
   const G=mix(212,251,hor)+sunAmt*55+(n-.5)*12;
   const B=mix(245,244,hor)+sunAmt*24+(n-.5)*8;
   return [clamp(R,0,255),clamp(G,0,255),clamp(B,0,255)];
  }));
  skyMesh=mesh(new T.SphereGeometry(240,48,24,0,TAU,0,PI*.52),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false}),0,-2,0);

  smokeTex=tx(256,256,()=>{
   pixels(256,256,(x,y)=>{
    const u=x/256,v=y/256;
    const mass=rock(u,v,4,79),curl=rock(u,v,16,418);
    const alpha=clamp(1-hypot(u-.5,v-.5)*2.18,0,1);
    const a=alpha**1.2*clamp(.54+mass*2.35+curl*1.4,0,1);
    return [225+mass*54,220+mass*48,218+mass*40,a*246];
   });
  });
  flashTex=tx(128,128,()=>{
   box(0,0,128,128,rad(64,64,64,'#fff','#ffe494','#ff942866','#ff480000'));
   for(let j=0;j<6;j++)at(64,64,j*PI/3,()=>poly([-4,0,0,-58,4,0,0,58],'#fff8d4'));
  });
  sparkTex=tx(64,64,()=>box(0,0,64,64,rad(32,32,32,'#fff','#ffdb76','#ff771400')));
  decalTex=tx(64,64,()=>{
   circle(32,32,26,rad(32,32,26,'#18120e','#2d2219','rgba(50,40,30,0)'));
   circle(32,32,10,'#090706');
  });

  // High-contrast matte black anodized gunmetal + coyote-tan polymer with crisp specular edge gleam!
  const metalTex=tx(256,256,()=>{
   box(0,0,256,256,'#999896');
   for(let j=0;j<256;j+=2)line(0,j,256,j,1,'rgba(255,255,255,.068)');
   for(let k=0;k<52;k++)line(rand()*256,rand()*256,rand()*256,rand()*256,.7,'rgba(215,222,232,.08)');
   grain(rand,256,256,5500,1.1);
  });
  gunMat=new T.MeshStandardMaterial({map:metalTex,color:0x6e7580,roughness:.35,metalness:.52,envMap,envMapIntensity:.43});
  gunDarkMat=new T.MeshStandardMaterial({map:metalTex,color:0x303033,roughness:.41,metalness:.54,envMap,envMapIntensity:.15});
  gunTanMat=new T.MeshStandardMaterial({map:metalTex,color:0xd2b385,roughness:.48,metalness:.14,envMap,envMapIntensity:.45});
  gunAccentMat=new T.MeshStandardMaterial({map:metalTex,color:0xa3a3a0,roughness:.39,metalness:.36,envMap,envMapIntensity:.46});

  const gloveTex=tx(256,256,()=>{
   box(0,0,256,256,'#69543f');
   for(let j=-256;j<256;j+=4){line(j,0,j+256,256,1,'rgba(44,34,22,.22)');line(j+256,0,j,256,1,'rgba(220,198,162,.16)')}
   grain(rand,256,256,6400,1.1);
  });
  gloveMat=paint(gloveTex,.009,.78,.04,envMap,.25);
  glovePalmMat=new T.MeshStandardMaterial({color:0x574c3d,roughness:.68,metalness:.06,envMap,envMapIntensity:.2});
  const sleeveTex=tx(256,256,()=>{
   box(0,0,256,256,'#685a47');
   for(let k=0;k<45;k++)oval(rand()*256,rand()*256,22+rand()*44,10+rand()*20,k%2?'rgba(56,50,36,.22)':'rgba(155,140,104,.20)',rand()*PI);
   grain(rand,256,256,5500,1.1);
  });
  sleeveMat=paint(sleeveTex,.032,.88,.02);
  lensMat=new T.MeshBasicMaterial({color:0x233b22,transparent:true,opacity:.53,side:T.DoubleSide,depthWrite:false});
  const retTex=tx(128,128,()=>{
   arc(64,64,25,7.2,'#6cff8c');
   circle(64,64,5.5,'#beffcc');
  });
  reticleMat=new T.MeshBasicMaterial({map:retTex,transparent:true,depthWrite:false,side:T.DoubleSide});
 }else{
  sandstoneMat=mat(0xc9b08a,.88);
  plasterMat=mat(0xd4bc96,.9);
  floorMat=mat(0xb8a382,.92);
  crateMat=mat(0x8c643b,.85);
  woodDoorMat=mat(0x5d432c,.9);
  corrugatedMat=mat(0x525d49,.7);
  ironMat=mat(0x2a2f35,.6);
  darkArchMat=mat(0x3a2f26,.95);
  gunMat=mat(0x3b4048,.5,.4);
  gunDarkMat=mat(0x20242a,.6,.3);
  gunTanMat=mat(0x8e7c62,.7);
  gunAccentMat=mat(0x565e68,.4,.5);
  gloveMat=mat(0x6d5c46,.85);
  glovePalmMat=mat(0x38322a,.85);
  sleeveMat=mat(0x554c3b,.9);
  lensMat=lit(0x55d89e,.18);
  reticleMat=lit(0x52ff7d,.9);
 }

 // Floor plane
 const groundPlane=cub(0,-.15,0,58,.3,58,floorMat);
 if(dag)groundPlane.receiveShadow=true;

 // Painted "B" bombsite floor mark
 const bMarkTex=tx(256,256,()=>{
  if(dag){
   arc(128,128,114,12,'#fffdf2cc');
   label('B',128,197,186,'#fff7dfce','center','Arial',900);
   label('B',128,197,174,'#986844bc','center','Arial',900);
   const scuff=seed(541);
   g.globalCompositeOperation='destination-out';
   for(let i=0;i<1900;i++)circle(scuff()*256,scuff()*256,scuff()*1.55,'#ffffff8c');
   return;
  }
  circle(128,128,108,'rgba(248,240,222,.07)');
  arc(128,128,96,9,'rgba(244,234,210,.46)');
  label('B',128,186,162,'rgba(248,240,220,.68)','center','Arial Black, Arial',900);
 });
 const bMark=panel(dag?-.48:0,.016,dag?-1.22:.4,3.1,3.1,new T.MeshBasicMaterial({map:bMarkTex,transparent:true,depthWrite:false}));
 bMark.rotation.x=-PI/2;

 // Architectural blocks & tactical cover
 for(const [x,z,w,d,h,kind] of wallSpecs){
  if(dag&&kind!=='wall'&&kind!=='tower')continue;
  const m=kind==='crate'||kind==='crateTop'?crateMat:kind==='lowWall'?plasterMat:sandstoneMat;
  const y=kind==='crateTop'?1.56+(h-1.56)/2:h/2;
  const hh=kind==='crateTop'?h-1.56:h;
  let height=hh;
  if(dag&&kind==='wall')height=x===-7.2?4.063:z===-14.8?11.15:hh;
  const o=cub(x,y+(height-hh)/2,z,w,height,d,m);
  if(dag){o.castShadow=true;o.receiveShadow=true}
  if(dag&&(kind==='wall'||kind==='tower')){
   const trim=cub(x,height+.12,z,w+.24,.28,d+.24,plasterMat);
   if(x===-7.2)trim.position.x-=.175;
   trim.castShadow=trim.receiveShadow=true;
  }
 }

 const chamfers=new Map();
 // The outlines of the cover still follow the shared collision boxes.
 function buildCover(){
  const wood=crateMat.clone(), steel=ironMat.clone(),frame=crateMat.clone();
  wood.color.setHex(0xdad8da);steel.color.setHex(0x1d1b18);frame.color.setHex(0xf1eee8);
  function boxCrate(x,cy,z,w,h,d,angle=0,stack=false){
   const p=group(x,cy,z);p.rotation.y=angle;
   const faceWood=z>6?wood.clone():wood;
   if(z>6){
    faceWood.color.setHex(0xa2a19e);
    faceWood.emissive.setHex(0x271907);faceWood.emissiveIntensity=.18;
   }
   const trim=z>6?.076:min(w,d,h)*.084;
   cub(0,0,0,w-.095,h-.061,d-.095,darkArchMat,p);
   for(let i=0;i<4;i++){
    const face=group(0,0,0,p);face.rotation.y=i*PI/2;
    const len=i%2?d:w, l=len/2,depth=(i%2?w:d)/2;
    if(len<3*trim){
     bevel(0,0,depth-.015,len,h,.038,.006,wood,face,1);
     continue;
    }
    const rail=(x,y,a,b,z,rot=0,m=frame)=>{
     const obj=bevel(x,y,depth+z,a,b,.048,.006,m,face,1);
     obj.rotation.z=rot;return obj;
    };
    // Vary the grain offsets so adjacent boards have independent knots.
    const vertical=(i%2===0)!==stack;
    const count=vertical?7:6;
    const step=(vertical?len:h)/count;
    for(let j=0;j<count;j++){
     const coord=step*(j+.5-count/2);
     const plank=vertical?rail(coord,0,step-.008,h-.048,-.05,0,faceWood)
      :rail(0,coord,step-.008,len-.056,-.05,PI/2,faceWood);
     const geo=plank.geometry=plank.geometry.clone(),uv=geo.attributes.uv,off=rand();
     for(let b=0;b<uv.count;b++)uv.setX(b,uv.getX(b)*.25+off);
    }
    for(const sign of [-1,1]){
     rail(sign*(l-trim/2),0,trim,h,-.013);
     rail(0,sign*(h-trim)/2,trim,len-trim*2,-.013,PI/2);
     for(const y of [-.41,0,.41])axle(sign*(l-trim/2),h*y,depth+.013,.012,face);
    }
    function axle(x,y,z,r,p){
     const o=tube(x,y,z,r,r,.005,steel,p,8);o.rotation.x=PI/2;
    }
    const ww=len-2.38*trim,hh=h-2.38*trim;
    rail(0,0,trim*.96,hypot(ww,hh),-.012,(i%2?-1:1)*atan2(ww,hh));
    if((i%2&&z<6)||z<-4)rail(0,0,trim*.88,hypot(ww,hh),.019,(i%2?1:-1)*atan2(ww,hh));
   }
   for(let i=-3;i<=3;i++)bevel(i*w/7,h/2-.018,0,w/7-.006,.035,d-.058,.005,wood,p,1);
   return p;
  }
  for(const [x,z,w,d,h,kind] of wallSpecs){
   if(kind==='lowWall'){
    const rows=3;
    cub(x,h/2,z,w-.13,h-.09,d-.13,darkArchMat);
    for(let j=0;j<rows;j++){
     let pos=0;
     while(pos<w-.01){
      let len=.59+rand()*.26;
      if(pos===0&&j%2)len*=.56;
      if(w-pos-len<.35)len=w-pos;
      const b=bevel(x+(pos+len/2-w/2),h/rows*(j+.5),z+(rand()-.5)*.05,len-.009,h/rows-.005,d-(rand()*.065),.052,plasterMat,scene,2);
      b.rotation.y=(rand()-.5)*.04;
      b.rotation.z=(rand()-.5)*.025;
      pos+=len;
     }
    }
   }else if(kind.startsWith('crate')){
    const top=kind==='crateTop',low=x===-3.25&&!top,base=top?1.56:0;
    const height=top?h-.394:h;
    const angle=top?.046:x===-2.05?.041:0;
    boxCrate(x+(x===-2.05?-.202:top?-.16:x===4.85?.26:0),(height+base)/2,z+(x===-2.05?.273:0),w-(low?.2:0),height-base,d,angle,top);
   }
  }
  // Detailed timber stacks above cover, plus a shallow stack against the right wall.
  boxCrate(3.556,2.27,-3.79,1.57,1.32,1.24,.078);
  boxCrate(-1.38,2.07,-5.82,1.37,1.43,1.05,-.05,true);
  boxCrate(3.875,.569,7.492,1.23,1.138,.192,-1.535,true);
  function sheet(x,z,w,h,a,folds){
   const geo=new T.PlaneGeometry(w,h,folds*8,2);
   const pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++){
    const f=(i%(folds*8+1))/8;
    pos.setZ(i,.028*cos(TAU*f)+.007*sin(f*1.7));
    pos.setY(i,pos.getY(i)+sin(f*2.8)*.007+.018*(f<folds*.5?1:-1));
   }
   geo.computeVertexNormals();
   const iron=corrugatedMat.clone();
   if(z>5)iron.color.setHex(0xb2afa7);
   const o=mesh(geo,iron,x,h*.5,z);
   o.rotation.set(-.062,a,0,'YXZ');
  }
  sheet(-3.26,3.23,1.19,1.57,.04,8);
  sheet(3.951,6.41,1.35,1.525,-1.387,9);
  sheet(3.91,6.1,.88,1.51,-1.383,7);
 }
 if(dag)buildCover();

 // Rich Mediterranean architecture (DAG)
 if(dag){
  // Contact ambient-occlusion grounding strips along alley wall & crate bases
  const aoStripMat=new T.MeshBasicMaterial({map:tx(64,64,()=>box(0,0,64,64,lin(0,0,0,64,'rgba(22,16,10,.48)','rgba(22,16,10,.16)','rgba(22,16,10,0)'))),transparent:true,depthWrite:false});
  const aoL=panel(-3.6,.014,6.2,1.1,17.2,aoStripMat);aoL.rotation.set(-PI/2,0,PI/2);
  const aoR=panel(3.6,.014,6.8,1.1,16.2,aoStripMat);aoR.rotation.set(-PI/2,0,-PI/2);
  const aoB=panel(0,.014,-12.7,24,1.2,aoStripMat);aoB.rotation.x=-PI/2;
  for(const c of colliders)if(c.kind==='crate'||c.kind==='lowWall'){
   const aoBox=panel(c.x,.013,c.z,c.w+1.1,c.d+1.1,new T.MeshBasicMaterial({map:tx(64,64,()=>circle(32,32,31,rad(32,32,31,'rgba(18,12,6,.55)','rgba(18,12,6,.22)','rgba(18,12,6,0)'))),transparent:true,depthWrite:false}));
   aoBox.rotation.x=-PI/2;
  }

 }
 // Small chamfers catch highlights on cut blocks, boards and cast parts.

 function bevel(x,y,z,w,h,d,b,m,p=scene,n=2){
  const key=[w,h,d,b,n].join();
  let geo=chamfers.get(key);
  if(!geo){
   geo=new T.BoxGeometry(w,h,d,2*n+1,2*n+1,2*n+1);
   const pos=geo.attributes.position,norm=geo.attributes.normal,uv=geo.attributes.uv;
   const v=vec(),q=vec(),size=vec(w,h,d),inner=size.clone().multiplyScalar(.5).addScalar(-b);
   const lo=inner.clone().negate();
   for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    for(const k of ['x','y','z']){
     const f=abs(v[k]/size[k])*(2*n+1)-.5;
     v[k]=Math.sign(v[k])*(inner[k]+b*f/n);
    }
    q.copy(v).clamp(lo,inner);v.sub(q).normalize();
    norm.setXYZ(i,v.x,v.y,v.z);q.addScaledVector(v,b);
    pos.setXYZ(i,q.x,q.y,q.z);
    const face=floor(i/((2*n+2)**2));
    uv.setXY(i,face<2?q.z/d+.5:q.x/w+.5,face>=2&&face<4?q.z/d+.5:q.y/h+.5);
   }
   chamfers.set(key,geo);
  }
  return mesh(geo,m,x,y,z,p);
 }
 function beam(p,a,b,rad,m,seg=8){
  const u=vec(...a),v=vec(...b),dir=v.clone().sub(u),mid=u.add(v).multiplyScalar(.5);
  const o=tube(mid.x,mid.y,mid.z,rad,rad,dir.length(),m,p,seg);
  o.quaternion.setFromUnitVectors(vec(0,1,0),dir.normalize());return o;
 }
 function extrude(p,pts,depth,z,m,b=.006){
  const shape=new T.Shape(pts.map(a=>new T.Vector2(...a)));
  return mesh(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1}),m,0,0,z,p);
 }
 function archStones(p,r,y,rise,b,d,z,n,m){
  for(let i=0;i<n;i++){
   const a=i*PI/n+.006,e=(i+1)*PI/n-.006;
   const polar=(t,t0)=>[(r+t0)*cos(t),y+(rise+t0)*sin(t)];
   const mid=(a+e)/2;
   extrude(p,[polar(a,0),polar(mid,0),polar(e,0),polar(e,b),polar(mid,b),polar(a,b)],d,z+rand()*.017,m);
  }
 }
 function lattice(p,w,h,z,m,step){
  for(let k=-1;k<=1;k+=2)for(let i=-w-h;i<w+h;i+=step){
   const low=max(-h,-w-i),high=min(h,w-i);
   if(low<high)beam(p,[i+low,k*low,z],[i+high,k*high,z],.013,m);
  }
 }
 function ringPull(p,x,y,z,r){
  const h=group(x,y,z,p);
  bevel(0,.06,-.04,.13,.23,.035,.012,ironMat,h);
  egg(0,r,0,.046,.052,.056,ironMat,h);
  mesh(new T.TorusGeometry(r,.014,8,24),ironMat,0,0,.016,h);
 }
 function pier(p,x,y,w,d,z){
  const rows=Math.ceil(y/.52);
  for(let j=0;j<rows;j++)bevel(x,(j+.5)*y/rows,z,w,y/rows-.009,d+.025*rand(),.022,plasterMat,p,1);
  for(const [height,pad,h] of [[.14,.09,.28],[y-.20,.045,.07],[y-.11,.1,.12],[y-.02,.17,.075]])
   bevel(x,height,z,w+pad,h,d+pad,.014,plasterMat,p);
 }

 if(dag){
  // Stepped parapets control the broken edge of the afternoon shadow.
  cub(3.35,7.52,3.17,2.13,.32,5.83,plasterMat);
  cub(-5.85,5.91,10.52,3.5,3.59,8.92,sandstoneMat);
  cub(-5.85,5.63,5.4,3.5,2.94,1.76,sandstoneMat);
  cub(-6.77,5.19,1.21,3.5,2.11,2.37,sandstoneMat);
  cub(-6.61,5.49,-1.54,3.48,2.87,2.12,plasterMat);

  bevel(-2.61,7.33,-12.95,5.86,.114,.267,.017,plasterMat);
  bevel(-5.26,6.25,-13.03,.65,7.67,.48,.025,plasterMat);
  bevel(-3.78,6.27,-13.09,.37,7.67,.31,.012,sandstoneMat);
  for(let i=0;i<12;i++)bevel(-.81,i*.58+.31,-13.02,.36,.57,.31,.023,plasterMat);
  // The wall behind the fanlight rises above the stepped eaves.
  cub(-5.85,4.56,4.195,3.5,1.01,1.415,sandstoneMat);
  const left=group(-4.093,0,4.983);left.rotation.y=PI/2;
  // Leave clearance for the camera at the shared walking boundary.
  left.scale.z=.699;
  const spring=3.14;
  cub(0,1.59,.024,2.46,3.1,.055,darkArchMat,left);
  for(const k of [-1,1]){
   const leaf=group(k*.595,1.59,.085,left);
   bevel(0,0,0,1.169,3.02,.067,.013,woodDoorMat,leaf);
   for(const x of [-.505,0,.505])bevel(x,0,.046,.105,2.99,.058,.011,woodDoorMat,leaf);
   for(const y of [-1.36,-.52,.76,1.39])bevel(0,y,.048,1.16,.104,.062,.008,woodDoorMat,leaf);
   for(const x of [-.26,.26])for(const [y,h] of [[-.94,.65],[.12,1.11],[1.08,.46]])
    bevel(x,y,.048,.347,h,.055,.024,woodDoorMat,leaf);
   pier(left,k*1.41,spring,.44,.48,.25);
   ringPull(left,k*.145,1.3,.23,.088);
  }
  bevel(0,.05,.37,3.35,.12,.75,.022,plasterMat,left);
  bevel(0,3.116,.09,2.42,.13,.23,.015,woodDoorMat,left);
  const fan=mesh(new T.CircleGeometry(1.214,40,0,PI),darkArchMat,0,spring,.038,left);
  fan.scale.y=1.222;
  for(const k of [-1,1])for(let x=-2.1;x<1.21;x+=.36){
   const t=(-x+sqrt(max(0,2*1.18**2-x*x)))/2,low=max(0,(-x-sqrt(max(0,2*1.18**2-x*x)))/2);
   if(t>low&&abs(low+x)<=1.18&&abs(t+x)<=1.18)
    beam(left,[k*(x+low),spring+low*1.222,.088],[k*(x+t),spring+t*1.222,.088],.014,mat(0x645956));
  }
  archStones(left,1.18,spring,1.452,.453,.48,.025,15,plasterMat);
  // Deep return of the near jamb and the neighboring stone courses.
  cub(-3.986,3.65,9.12,.38,7.3,5.14,sandstoneMat);
  for(let i=0;i<9;i++)bevel(-3.815+(rand()-.5)*.034,.206+i*.415,7.49,.15,.414,1.58,.031,sandstoneMat,scene,1).rotation.x=(rand()-.5)*.033;

  // Projecting mouldings at the spring of the arch.
  bevel(-3.845,2.98,6.489,.202,.11,.59,.015,plasterMat);
  bevel(-3.845,3.104,6.487,.239,.149,.69,.015,plasterMat);
  const right=group(4.09,0,4.218);right.scale.set(.869,.998,1);right.rotation.y=-PI/2;
  cub(0,1.4,.025,1.99,2.8,.06,darkArchMat,right);
  for(let j=0;j<11;j++)bevel((j-5)*.176,1.39,.066,.173,2.75,.07,.007,woodDoorMat,right);
  for(const k of [-1,1]){
   for(let j=0;j<8;j++)bevel(k*1.065,(j+.5)*.35,.112,.208,.345,.28,.013,plasterMat,right);
   bevel(0,1.4+k*.88,.108,1.94,.093,.045,.008,ironMat,right);
   for(let j=-4;j<=4;j++)egg(j*.21,1.4+k*.88,.135,.011,.011,.01,ironMat,right);
  }
  ringPull(right,.71,1.424,.17,.066);
  bevel(0,2.91,.12,2.47,.225,.33,.021,plasterMat,right);
  bevel(0,.064,.195,2.32,.13,.42,.013,plasterMat,right);
  // The return beside the balcony breaks the straight edge of its shadow.
  cub(3.16,6.97,4.12,1.39,.43,1.86,sandstoneMat);
  bevel(3.129,6.69,4.12,1.47,.16,1.95,.027,plasterMat);
  bevel(4.085,3.1,9.31,.26,6.2,4.71,.048,sandstoneMat);
  const balcony=group(3.89,6.71,1.62);balcony.rotation.y=-PI/2;
  for(let i=0;i<10;i++)bevel(i*.304-1.36,0,0,.3,.12,1.42,.009,woodDoorMat,balcony);
  for(const side of [-1,1]){
   bevel(side*1.17,-.14,0,.16,.2,1.53,.012,woodDoorMat,balcony);
   bevel(side*1.17,-.46,-.14,.13,.15,1.11,.01,woodDoorMat,balcony).rotation.x=-.64;
  }
  for(let j=-8;j<=8;j++)bevel(.184*j,.68,.645,.085,1.36,.1,.01,woodDoorMat,balcony);
  bevel(0,.14,.64,3.09,.16,.15,.012,woodDoorMat,balcony);
  bevel(0,1.31,.64,3.09,.14,.16,.012,woodDoorMat,balcony);

  // Two vaulted bays with open soffits, individual voussoirs and a pierced stone parapet.
  const arcade=group(4.15,0,-1.13);arcade.rotation.y=-PI/2+.169;
  const span=5.08;
  for(let i=0;i<=2;i++){
   const bay=group(-span*i,0,0,arcade);
   if(i===1){
    // A corbel over the traversable gap behind the cover.
    for(let j=0;j<4;j++)bevel(0,2.68+j*.133,-.26,.48+j*.14,.13,.77+j*.135,.012,plasterMat,bay);
    bevel(0,2.95,-1.45,.46,.38,1.91,.02,plasterMat,bay).rotation.x=.24;
   }else pier(bay,0,3.15,.69,.78,-.26);
   if(i===2)break;
   const arch=group(-span/2,0,0,bay);
   const rad=(span-.69)/2, rise=2.27;
   archStones(arch,rad,3.16,rise,.319,1.07,-.78,15,plasterMat);
   const points=[[-span/2,5.92],[span/2,5.92],[span/2,3.15]];
   for(let j=0;j<=30;j++)points.push([rad*cos(j*PI/30),3.15+rise*sin(j*PI/30)]);
   points.push([-span/2,3.15]);
   extrude(arch,points,.97,-.775,sandstoneMat);
   cub(0,5.72,-1.73,span,.42,3.55,sandstoneMat,arch);
   for(const y of [5.84,6.98])bevel(0,y,.026,span,.14,.612,.02,plasterMat,arch);
   for(let j=-2;j<=2;j++){
    const a=group(j*span/5,0,0,arch);
    for(const k of [-1,1])cub(.418*k,6.27,0,.16,.76,.37,sandstoneMat,a);
    const path=[[-.5,6.94],[.5,6.94],[.5,6.47]];
    for(let k=0;k<=10;k++)path.push([.336*cos(k*PI/10),6.47+.346*sin(k*PI/10)]);
    path.push([-.5,6.47]);extrude(a,path,.37,-.185,plasterMat,.003);
   }
  }
  cub(2.83,6.8,-13.86,7.24,13.6,1.56,sandstoneMat);
  cub(3.94,6.8,-12.1,3.48,13.6,2.6,sandstoneMat);
  cub(1.41,11.29,-12.1,4.4,4.62,2.6,sandstoneMat);
  cub(3.66,6.41,-12.1,3.11,.22,2.91,plasterMat);
  cub(2.13,13.48,-12.1,5.22,.4,2.94,plasterMat);
  for(let x=-10;x<=10;x+=2.49){
   const mer=group(x,11.43,-13.48);
   extrude(mer,[[-.426,0],[.426,0],[.426,.7],[.12,1.0],[-.12,1.0],[-.426,.7]],.59,0,plasterMat,.036);
  }
  for(const [x,y,z,w,h,rot] of [[-1.92,8.04,-13.14,.93,1.43,0],[3.4,10.77,-10.76,.93,1.56,0],[4.08,4.64,6.35,.58,1.27,-PI/2],[-4.08,3.18,-.08,.94,1.62,PI/2]]){
   const win=group(x,y,z);win.rotation.y=rot;
   cub(0,0,0,w,h,.14,darkArchMat,win);
   for(const k of [-1,1]){
    bevel(k*(w/2+.065),0,.07,.124,h+.06,.24,.016,plasterMat,win);
    bevel(0,k*(h/2+.08),.07,w+.39,.15,.294,.016,plasterMat,win);
   }
   lattice(group(0,0,.1,win),w/2,h/2,0,ironMat,.175);
  }
  for(const [x,y,z,k] of [[-4.08,4.72,1.73,1],[2.99,4.72,-5,-1]]){
   const p=group(x,y,z);
   beam(p,[0,0,0],[k*.9,0,0],.024,ironMat);
   beam(p,[0,-.33,0],[k*.6,0,0],.016,ironMat);
   beam(p,[k*.82,0,0],[k*.82,-.16,0],.014,ironMat);
   tube(k*.82,-.19,0,.034,.153,.095,ironMat,p);
  }

  // Wall iron lanterns (warm glow when shifting toward Sandstorm Dusk)
  for(const [lx,ly,lz] of [[-3.26,4.45,1.73],[2.17,4.45,-5],[6.15,4.1,-2.0]]){
   for(const k of [-1,1]){
    tube(lx,ly+k*.092,lz,.091,.093,.026,ironMat,scene,8);
    beam(scene,[lx+k*.082,ly+.09,lz],[lx+k*.082,ly-.09,lz],.009,ironMat);
   }
   const bulb=egg(lx,ly,lz,.068,.088,.068,lit(0xd9c8a4));
   const pl=new T.PointLight(0xffad4e,0,15);pl.position.set(lx+(lx<0?.65:-.65),ly-.2,lz);
   scene.add(pl);lanternLights.push([pl,bulb]);
  }

  // Scattered sandstone pebbles near wall edges
  const chip=new T.DodecahedronGeometry(1,0);
  for(let i=0;i<1050;i++){
   const side=i%2?-1:1;
   const rx=side*(3.84-rand()**2*3.67),rz=-7+rand()*17;
   const rad=(.014+.069*rand()**4)*(.26+abs(rx)*.18);
   const pebble=mesh(chip,i%3===0?0x977858:0xc0a686,rx,.19*rad,rz);
   pebble.scale.set(rad,rad*.45,rad*.81);
   pebble.rotation.set(rand()*.7,rand()*TAU,rand()*.32);
  }

  // Floating sunlit dust motes
  const pGeo=new T.BufferGeometry(),pArr=new Float32Array(620*3);
  for(let i=0;i<pArr.length;i+=3){pArr[i]=(rand()-.5)*20;pArr[i+1]=.4+rand()*7.5;pArr[i+2]=-12+rand()*26}
  pGeo.setAttribute('position',new T.BufferAttribute(pArr,3));
  dustPoints=new T.Points(pGeo,new T.PointsMaterial({color:0xfff4da,map:sparkTex,transparent:true,opacity:.14,size:.022,depthWrite:false,blending:T.AdditiveBlending}));
  scene.add(dustPoints);

  // Use metre-scaled UVs on all stone faces. Re-project locally on
  // each mesh so changes of camera position don't move the surface grain.
  scene.updateMatrixWorld(true);
  const stoneVariants=new Set([sandstoneMat,plasterMat]);
  function mapMasonry(o){
   if(!stoneVariants.has(o.material))return;
   const geo=o.geometry=o.geometry.clone();
   const {position,normal,uv}=geo.attributes,p=vec(),n=vec();
   const tile=o.material===plasterMat?1.11:6.3,ox=rand(),oy=rand();
   for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).multiply(o.scale);
    n.fromBufferAttribute(normal,i);
    const vertical=abs(n.y)>max(abs(n.x),abs(n.z));
    const u=abs(n.x)>abs(n.z)&&!vertical?p.z:p.x;
    uv.setXY(i,u/tile+ox,(vertical?p.z:p.y)/tile+oy);
   }
  }
  scene.traverse(mapMasonry);
  floorMat.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 paving;\n'+sh.vertexShader.replace('#include <worldpos_vertex>',
    '#include <worldpos_vertex>\n paving=(modelMatrix*vec4(transformed,1.)).xyz;');
   sh.fragmentShader='varying vec3 paving;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    float wall=smoothstep(1.66,4.25,abs(paving.x))*smoothstep(-1.,2.,paving.z);
    float bounce=1.-smoothstep(0.,.95,length((paving.xz-vec2(3.82,6.93))*vec2(.8,1.)));
    outgoingLight*=vec3(.978,.94,.91)*(1.-.48*wall)*(1.-.7*bounce);
    #include <opaque_fragment>`);
  };
  // Skylight is occluded low on walls and underneath the vaulted walkway.
  for(const m of stoneVariants){
   m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 masonry;\n'+sh.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\n masonry=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader='varying vec3 masonry;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      float soffit=smoothstep(3.,4.06,masonry.x)*(1.-smoothstep(-2.1,-1.3,masonry.z))*(1.-smoothstep(4.2,6.3,masonry.y));
      float base=smoothstep(0.,1.5,masonry.y);
      float high=smoothstep(4.,6.2,masonry.y)*smoothstep(.1,1.1,masonry.z)*smoothstep(3.3,4.,masonry.x);
      float recess=1.-smoothstep(-4.,-1.,masonry.z);
      float shadeLeft=(1.-smoothstep(-3.6,-2.1,masonry.x))*smoothstep(-2.2,1.,masonry.z);
      float zenith=smoothstep(5.,10.,masonry.y);
      float side=smoothstep(3.82,4.08,masonry.x)*smoothstep(-.5,1.6,masonry.z);
      float edgeLight=1.-smoothstep(3.1,3.94,abs(masonry.x));
      float wallTop=smoothstep(5.,7.5,masonry.y)*(1.-smoothstep(-1.,.1,masonry.z));
      outgoingLight*=1.+shadeLeft*(.184+.24*edgeLight)+zenith*.28+wallTop*.093-side*.205-high*.042;
      outgoingLight*=1.-.44*recess*(1.-smoothstep(2.,7.7,masonry.y));
      outgoingLight*=mix(vec3(.57,.57,.55),vec3(1.06),base)*(1.-.72*soffit);
      #include <opaque_fragment>`);
   };
  }
  scene.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o!==groundPlane&&o!==skyMesh){o.castShadow=true;o.receiveShadow=true}});
 }

 // Batch immutable architecture by material and courtyard section. Rigid
 // actors, interactive lights, transparent objects and moving effects stay separate.
 function batchStatic(){
  scene.updateMatrixWorld(true);
  const batches=new Map();
  scene.traverse(o=>{
   if(!o.isMesh||!o.castShadow||o.material.isMeshBasicMaterial)return;
   const p=vec().setFromMatrixPosition(o.matrixWorld);
   const id=o.material.id+'_'+floor(p.x/6)+'_'+floor(p.z/6);
   if(!batches.has(id))batches.set(id,[]);
   batches.get(id).push(o);
  });
  for(const objects of batches.values()){
   if(objects.length<3)continue;
   let count=0,faces=0;
   for(const {geometry:g} of objects){
    count+=g.attributes.position.count;faces+=g.index?g.index.count:g.attributes.position.count;
   }
   const pos=new Float32Array(count*3),norm=new Float32Array(count*3),uv=new Float32Array(count*2);
   const index=count<65535?new Uint16Array(faces):new Uint32Array(faces);
   const a=vec(),b=vec(),nm=new T.Matrix3();
   let v=0,i=0;
   for(const o of objects){
    const {position,normal,uv:coords}=o.geometry.attributes,ind=o.geometry.index;
    nm.getNormalMatrix(o.matrixWorld);
    for(let j=0;j<position.count;j++){
     a.fromBufferAttribute(position,j).applyMatrix4(o.matrixWorld).toArray(pos,(v+j)*3);
     b.fromBufferAttribute(normal,j).applyNormalMatrix(nm).toArray(norm,(v+j)*3);
     uv[(v+j)*2]=coords.getX(j);uv[(v+j)*2+1]=coords.getY(j);
    }
    for(let j=0;j<(ind?ind.count:position.count);j++)index[i++]=v+(ind?ind.getX(j):j);
    v+=position.count;o.removeFromParent();
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(pos,3));
   geo.setAttribute('normal',new T.BufferAttribute(norm,3));
   geo.setAttribute('uv',new T.BufferAttribute(uv,2));
   geo.setIndex(new T.BufferAttribute(index,1));
   const o=mesh(geo,objects[0].material,0,0,0);o.castShadow=o.receiveShadow=true;
  }
 }
 const masonrySurfaces=[];
 if(dag){
  batchStatic();
  scene.traverse(o=>{if(o.isMesh&&o.castShadow)masonrySurfaces.push(o)});
  scene.updateMatrixWorld(true);
 }
 // Map a confirmed scenery hit to the visible relief of that surface. This
 // affects the decal and particles only. Simulation uses the shared boxes.
 function projectImpact(pos,normal){
  const ray=new T.Raycaster(pos.clone().addScaledVector(normal,.64),normal.clone().negate(),0,1.06);
  const hit=ray.intersectObjects(masonrySurfaces,false)[0];
  if(!hit)return;
  pos.copy(hit.point);
  const n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  if(n.dot(normal)<0)n.negate();
  normal.copy(n);
 }

 // Sculpted Tactical Operatives with Fresnel rim light & clear readable gear
 function rimMat(hex,rough=.65,metal=.15){
  if(!dag)return mat(hex,rough,metal);
  const m=new T.MeshStandardMaterial({color:hex,roughness:rough,metalness:metal,envMap,envMapIntensity:.26,fog:false});
  m.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6);
    outgoingLight+=rim*vec3(.11,.092,.071);
    #include <opaque_fragment>`);
  };
  return m;
 }
 const opArmorT=rimMat(0x373f48,.48,.26),opArmorCT=rimMat(0x263e54,.56,.24),opVest=rimMat(0x1f2228,.64,.22),opSkin=mat(0xa88468,.78);

 function buildOperative(idx,x,z,side,patrol){
  const root=group(x,0,z),body=group(0,0,0,root);
  const armor=side?opArmorT:opArmorCT,accentCol=side?0xff7626:0x34e8ff;
  const torso=loft([
   [.88,.19,.13],[1.06,.21,.15],[1.32,.25,.16],[1.48,.24,.14],[1.56,.12,.10]
  ],armor,body,18);
  if(!dag){
   cub(0,1.24,-.02,.38,.44,.30,opVest,body);
   for(let k of [-1,1]){
    cub(k*.12,1.12,-.19,.10,.15,.07,0x42403a,body);
    egg(k*.27,1.40,0,.10,.13,.12,armor,body);
    cub(k*.34,1.41,0,.04,.08,.15,lit(accentCol),body);
   }
  }
  const legs=[];
  for(let k of [-1,1]){
   const leg=group(k*.11,.86,0,body);
   loft([[-.44,.08,.09],[0,.10,.11]],armor,leg,14);
   const shin=group(0,-.43,0,leg);
   loft([[-.42,.065,.07],[0,.08,.09]],opVest,shin,14);
   cub(0,-.40,-.04,.14,.11,.24,ironMat,shin);
   legs.push({leg,shin});
  }
  const head=group(0,1.67,0,body);
  if(!dag){
   egg(0,-.01,0,.135,.155,.145,opSkin,head);
   egg(0,.045,.01,.168,.148,.175,opVest,head);
   cub(0,.01,-.132,.22,.075,.07,ironMat,head);
   cub(0,.07,-.146,.19,.026,.04,lit(accentCol),head);
  }
  const arms=group(0,1.38,-.06,body);
  if(!dag)for(let k of [-1,1])cub(k*.25,-.06,-.18,.10,.11,.40,armor,arms);
  const npcGun=group(.13,-.05,-.38,arms);
  cub(0,0,0,.055,.08,.68,ironMat,npcGun);
  cub(0,-.08,.05,.042,.14,.08,opVest,npcGun);
  const muzzle=group(0,.01,-.38,npcGun);
  if(dag){
   // AI headings face local +Z. Keep the animated head and chest centred on
   // the same world-space volumes used by the white-box simulation.
   const webbing=mat(0x373537,.88),pad=mat(0x2a2925,.84),seal=mat(0x121316,.7);
   const lens=mat(0x241d18,.21,.42),stripe=mat(side?0xde6526:0x3081ad,.7);
   const vest=group(0,1.31,0,body);vest.rotation.set(.12,-.22,0);
   bevel(0,0,.084,.445,.441,.246,.067,opVest,vest);
   bevel(0,.02,-.16,.394,.386,.24,.055,pad,vest);
   for(let j=-2;j<=2;j++)bevel(0,.045*j,.213,.392,.025,.022,.008,webbing,vest,1);
   for(const k of [-1,1]){
    bevel(k*.164,.112,.18,.078,.28,.059,.018,webbing,vest).rotation.z=-k*.14;
    bevel(k*.164,.12,.209,.059,.041,.018,.007,ironMat,vest);
    bevel(k*.19,-.09,.198,.094,.16,.096,.018,pad,vest);
    bevel(k*.19,-.057,.24,.091,.058,.023,.006,webbing,vest);
    egg(k*.13,-.35,0,.146,.138,.148,opVest,vest);
    bevel(k*.128,-.826,.054,.141,.143,.109,.041,opVest,vest);
   }
   egg(-.012,1.573,.046,.16,.16,.14,seal,body);
   head.position.set(-.044,1.723,.087);
   head.rotation.set(.16,.11,.043);
   egg(0,-.017,0,.155,.178,.161,webbing,head);
   egg(0,.067,-.021,.187,.157,.191,armor,head);
   egg(0,.103,-.008,.176,.126,.181,opVest,head);
   bevel(0,.106,.156,.096,.09,.026,.012,ironMat,head);
   bevel(0,.053,.14,.258,.027,.084,.011,opVest,head);
   egg(0,-.073,.136,.109,.089,.072,seal,head);
   for(let j=-1;j<=1;j++)beam(head,[-.057,-.069+j*.019,.202],[.057,-.069+j*.019,.202],.005,webbing);
   for(const k of [-1,1]){
    bevel(.067*k,.007,.145,.13,.081,.07,.026,seal,head).rotation.y=.29*k;
    bevel(.067*k,.008,.162,.114,.058,.058,.019,lens,head).rotation.y=.29*k;
    bevel(.068*k,.019,.191,.084,.012,.009,.003,lit(side?0xff8537:0x6fb3d6),head).rotation.y=.29*k;
    egg(.173*k,-.018,-.004,.046,.083,.074,opVest,head);
    egg(.182*k,-.02,-.005,.04,.059,.052,webbing,head);
    beam(head,[.149*k,.082,.104],[.18*k,.003,.055],.013,ironMat);
   }
   arms.position.set(0,1.446,.096);arms.rotation.y=-.13;
   for(const k of [-1,1]){
    const a=vec(k*.254,-.007,.002),b=vec(k*.349,-.212,.147),c=k<0?vec(-.096,-.03,.303):vec(-.025,-.034,.516);
    const limb=(a,b,r,m)=>{
     const v=b.clone().sub(a),o=egg(...a.clone().lerp(b,.5).toArray(),r,v.length()*.7,r*.97,m,arms);
     o.quaternion.setFromUnitVectors(vec(0,1,0),v.normalize());
    };
    egg(a.x,a.y,0,.132,.149,.141,armor,arms);
    limb(a,b,.11,armor);limb(b,c,.085,opVest);
    egg(...b.toArray(),.099,.109,.113,webbing,arms);
    egg(...c.toArray(),.078,.07,.102,pad,arms);
    const badge=group(.337*k,-.034,.107,arms);badge.rotation.y=.66*k;
    bevel(0,0,0,.105,.103,.035,.01,webbing,badge);
    bevel(0,0,.019,.081,.053,.013,.006,stripe,badge);
    bevel(0,0,.027,.048,.011,.006,.002,opVest,badge);
    for(let j=-1;j<=1;j++)egg(c.x+.015*j,c.y+.025*j,c.z+.051,.053,.017,.054,webbing,arms);
   }
   npcGun.position.set(-.079,.031,.383);npcGun.rotation.set(.074,-.044,0);
   bevel(0,.062,-.084,.077,.083,.138,.014,opVest,npcGun);
   beam(npcGun,[0,0,.19],[0,0,.452],.034,seal);
   beam(npcGun,[0,0,.418],[0,0,.464],.044,ironMat);
   for(let j=0;j<5;j++)bevel(0,.042,.008+j*.045,.079,.022,.023,.006,opVest,npcGun,1);
   muzzle.position.z=.48;
  }
  const mFlash=new T.Sprite(new T.SpriteMaterial({map:dag?flashTex:null,color:0xffc458,blending:T.AdditiveBlending,transparent:true,opacity:0,depthWrite:false}));
  mFlash.scale.set(.52,.52,1);muzzle.add(mFlash);

  if(dag)root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  const op={
   idx,side,root,body,head,arms,legs,muzzle,mFlash,
   x,z,ox:x,oz:z,patrol,heading:side?0:PI,
   hp:100,alive:true,respawn:0,phase:idx*1.7,fireCd:.9+idx*.45,
   flashTimer:0,hurtTimer:0,crouch:0,torsoMesh:torso
  };
  if(side)enemies.push(op);else allies.push(op);
 }

 buildOperative(0,-1.85,-0.55,1,[[-1.85,-0.55],[-1.15,-0.55],[-2.35,-1.25]]);
 buildOperative(1, 1.75,-2.95,1,[[ 1.75,-2.95],[ 1.10,-3.10],[ 2.55,-3.65]]);
 buildOperative(2,-0.55,-7.65,1,[[-0.55,-7.65],[ 0.95,-7.10],[-2.15,-7.35]]);
 buildOperative(3,-2.55,12.2,0,[[-2.55,12.2],[-2.15,8.4]]);
 buildOperative(4, 2.45,11.6,0,[[ 2.45,11.6],[ 2.25,7.9]]);

 // First-person Tactical Carbine + Smooth Lofted Gloved Left Hand & Rolled Sleeve!
 const vmRoot=group(0,0,0,cam);
 scene.add(cam);
 const gunGroup=group(.185,-.175,-.36,vmRoot);
 let vmScene,vmCam,fpMuzzleFlash,fpMuzzleLight,fpMag,fpHoloReticle;

 if(dag){
  // Render the animated hands in camera space with their own soft studio bounce.
  // Compress foreground depths so the view model remains visible near walls.
  vmScene=new T.Scene();vmCam=cam.clone(false);
  vmScene.add(vmCam);vmCam.add(vmRoot);
  const key=new T.DirectionalLight(0xffebd6,3.5);
  key.position.set(-1.7,4,-2.3);
  const rim=new T.DirectionalLight(0xd8e7ff,.82);rim.position.set(2,3,1);
  vmScene.add(key,rim,new T.HemisphereLight(0xfff7f0,0x776753,.7));

  const bounceLight=new T.DirectionalLight(0xffecd7,.96);
  bounceLight.position.set(-3,.15,1.5);vmScene.add(bounceLight);
  const black=gunDarkMat, steel=gunMat, edge=gunAccentMat;
  const recess=mat(0x101014,.78,.2), rubber=mat(0x242322,.65,.21);
  const part=(x,y,z,w,h,d,b,m=steel,p=gunGroup)=>bevel(x,y,z,w,h,d,b,m,p,2);
  const axial=(x,y,z,r,len,m,p=gunGroup,n=36)=>{
   const o=tube(x,y,z,r,r,len,m,p,n);o.rotation.x=PI/2;return o;
  };
  const cap=(x,y,z,r,m,p=gunGroup)=>{
   const o=tube(x,y,z,r,r,.0032,m,p,24);o.rotation.z=PI/2;return o;
  };
  const groove=(x,y,z,r,t,m,p=gunGroup)=>mesh(new T.TorusGeometry(r,t,8,36),m,x,y,z,p);
  const bolt=(x,y,z,r,p=gunGroup)=>{
   axial(x,y,z,r,.0027,black,p,24);
   groove(x,y,z+.0013,r*.76,r*.095,steel,p);
   axial(x,y,z+.0015,r*.39,.0005,recess,p,6);
  };

  // Rounded upper silhouette and recessed side panels.
  axial(0,0,.026,.023,.203,steel);
  part(0,-.021,.016,.045,.051,.176,.004);
  part(0,.018,.02,.031,.015,.18,.003,black);
  part(0,-.048,-.034,.048,.053,.081,.004,steel);
  part(0,-.053,-.036,.05,.04,.068,.0025,black);
  part(0,-.075,-.034,.052,.008,.082,.0014);
  fpMag=part(0,-.125,-.034,.04,.155,.066,.004,black);fpMag.rotation.x=-.14;
  part(0,-.077,.084,.037,.114,.042,.008,rubber).rotation.x=.23;
  for(const s of [-1,1]){
   part(s*.022,-.024,.009,.005,.022,.157,.002,steel);
   part(s*.023,-.016,-.038,.004,.036,.013,.0015,black);
   part(s*.025,-.015,-.038,.003,.028,.009,.001,steel);
   for(const [y,z,r] of [[-.027,.078,.004],[-.019,.02,.0045],[-.016,-.056,.005],[.009,.063,.003]]){
    cap(s*.025,y,z,r,black);cap(s*.026,y,z,r*.64,edge);
   }
   part(s*.025,-.022,-.008,.004,.009,.024,.001,black);
   part(s*.028,-.022,-.008,.003,.006,.021,.001,steel);
   part(s*.026,-.035,.048,.006,.009,.026,.002,edge).rotation.x=-.35;
   for(let j=0;j<6;j++)part(s*.029,-.032,.05+j*.002,.001,.005,.0007,.0002,black);
  }
  for(const [z,r,d,m] of [[.119,.025,.026,steel],[.135,.024,.011,black],[.144,.023,.011,edge],[.161,.021,.025,black],[.205,.021,.06,edge],[.235,.025,.069,gunTanMat]]){
   axial(0,0,z,r,d,m);
   groove(0,0,z+d/2-.001,r-.001,.001,m);
  }
  for(let j=0;j<6;j++)groove(0,0,.139+j*.0017,.023,.0006,steel);
  part(0,.026,.123,.054,.009,.04,.003,black);
  part(0,.029,.133,.056,.011,.017,.003,steel);
  part(.004,.03,.136,.037,.009,.014,.003,black);
  part(-.007,.028,.137,.052,.005,.013,.002,black);
  for(const s of [-1,1]){
   part(.024*s,.01,.125,.011,.014,.025,.004,black);
   cap(.03*s,.008,.131,.0075,steel);
   cap(.032*s,.008,.131,.005,black);
  }
  part(0,.032,.094,.036,.01,.038,.003,steel);
  part(0,.038,.1,.024,.013,.022,.003,black);
  for(let i=-1;i<=1;i++)part(i*.008,.044,.096,.005,.003,.016,.001,edge);

  // Build a perforated cylindrical shell by wrapping an extruded, cut-out sheet.
  function roundedPath(x,y,w,h,b,hole=false){
   const a=hole?new T.Path():new T.Shape(),l=x-w/2,r=x+w/2,lo=y-h/2,hi=y+h/2;
   a.moveTo(l+b,lo);a.lineTo(r-b,lo);a.quadraticCurveTo(r,lo,r,lo+b);
   a.lineTo(r,hi-b);a.quadraticCurveTo(r,hi,r-b,hi);
   a.lineTo(l+b,hi);a.quadraticCurveTo(l,hi,l,hi-b);
   a.lineTo(l,lo+b);a.quadraticCurveTo(l,lo,l+b,lo);a.closePath();return a;
  }
  axial(0,0,-.216,.026,.26,mat(0x080709,.98));
  const radius=.032;
  for(let row=0;row<8;row++){
   const strip=roundedPath(-.218,0,.246,radius*PI/4+.00015,.0001);
   for(let j=0;j<9;j++)strip.holes.push(roundedPath(-.118-j*.0256,0,.016,.011,.0054,true));
   const geo=new T.ExtrudeGeometry(strip,{depth:.0022,curveSegments:4,bevelThickness:.00057,bevelSize:.00055,bevelSegments:2});
   const attr=geo.attributes.position;
   for(let i=0;i<attr.count;i++){
    const a=attr.getY(i)/radius+row*PI/4,R=radius+attr.getZ(i);
    attr.setXYZ(i,R*sin(a),R*cos(a),attr.getX(i));
   }
   geo.computeVertexNormals();
   mesh(geo,row%2||row===0?edge:steel,0,0,0,gunGroup);
  }
  for(const [z,r,d,m] of [[-.346,.035,.013,steel],[-.358,.031,.012,black],[-.369,.025,.01,edge],[-.39,.014,.041,black],[-.099,.035,.012,black],[-.086,.034,.014,steel],[-.075,.031,.009,black]]){
   axial(0,0,z,r,d,m);groove(0,0,z+d/2,r-.001,.001,m);
  }
  part(0,.034,-.218,.019,.007,.254,.0015,black);
  for(let j=0;j<25;j++){
   part(0,.039,-.338+j*.01,.024,.005,.006,.001,steel);
   part(-.034,-.007,-.338+j*.01,.005,.018,.006,.0008,black);
  }
  part(0,.048,-.327,.021,.017,.02,.003,steel);
  for(const s of [-1,1])part(s*.008,.068,-.333,.004,.027,.006,.001,black).rotation.z=-s*.085;
  part(0,.063,-.332,.002,.016,.004,.0005,steel);

  // Hollow, radiused sight housing. Both lips and the lens have independent depths.
  const optic=group(0,.076,.03,gunGroup);
  optic.rotation.y=-.2;
  function bezel(w,h,b,iw,ih,ir,start,len,m){
   const path=roundedPath(0,0,w,h,b);
   path.holes.push(roundedPath(0,0,iw,ih,ir,true));
   const geo=new T.ExtrudeGeometry(path,{depth:len,bevelSize:.0008,bevelThickness:.0008,bevelSegments:3,curveSegments:9});
   mesh(geo,m,0,0,start,optic);
  }
  bezel(.049,.04,.010,.043,.034,.007,-.02,.04,steel);
  bezel(.043,.034,.008,.039,.029,.006,-.018,.036,black);
  part(0,-.031,0,.054,.032,.047,.003,black,optic);
  part(0,-.031,.023,.05,.029,.003,.0013,steel,optic);
  part(0,-.048,.001,.056,.006,.053,.0017,steel,optic);
  for(const s of [-1,1]){
   part(.024*s,-.019,0,.004,.017,.042,.001,steel,optic);
   part(.012*s,-.031,.025,.011,.009,.002,.0008,black,optic);
   part(.012*s,-.031,.026,.007,.0008,.0007,.0002,steel,optic).rotation.z=s*.65;
   for(const y of [-.041,-.021])bolt(.018*s,y,.025,.0032,optic);
   cap(.027*s,-.026,-.004,.006,black,optic);
   cap(.028*s,-.026,-.004,.004,edge,optic);
  }
  axial(0,-.025,.026,.0054,.004,black,optic);
  axial(0,-.025,.028,.004,.001,steel,optic);
  const glass=mesh(new T.ShapeGeometry(roundedPath(0,0,.040,.03,.006)),lensMat,0,0,.003,optic);
  glass.renderOrder=3;
  fpHoloReticle=panel(0,0,.008,.008,.008,reticleMat,optic);
  fpHoloReticle.renderOrder=4;
  // A continuous bent arm, from the gathered cuff to the palm.
  const wrist=group(-.056,-.085,-.08,gunGroup);
  wrist.quaternion.setFromUnitVectors(vec(0,1,0),vec(.73,.623,-.61).normalize());
  const sleeve=loft([
   [-.26,.058,.059,-.036],[-.15,.057,.053,-.017],[-.11,.059,.05,-.009],
   [-.091,.057,.048,-.005],[-.086,.061,.054,-.004],[-.08,.063,.054,-.003],
   [-.067,.055,.05],[-.059,.049,.044],[-.055,.056,.052],[-.048,.057,.052],
   [-.023,.05,.046],[-.017,.046,.044],[-.015,.04,.038]
  ],sleeveMat,wrist,40);
  const cloth=sleeve.geometry.attributes.position;
  for(let i=0;i<cloth.count;i++){
   const a=i%41*TAU/40,y=cloth.getY(i),k=1+.031*sin(9*a+y*20)+.015*sin(13*a-y*80);
   cloth.setXYZ(i,cloth.getX(i)*k,y+.005*sin(a*2+y*42),cloth.getZ(i)*k);
  }
  sleeve.geometry.computeVertexNormals();
  loft([[-.035,.041,.038],[-.025,.044,.04],[-.01,.041,.037],[0,.041,.038],[.018,.041,.037],[.026,.036,.035]],mat(0x4e3526),wrist,32);
  loft([[-.013,.041,.04],[-.01,.046,.043],[-.006,.047,.044],[.012,.044,.041],[.018,.042,.039],[.022,.039,.037],[.034,.037,.035]],gloveMat,wrist,34);
  sleeve.scale.set(.927,1,.915);
  sleeve.position.x=-.005;
  const hand=group(0,0,0,wrist);
  hand.rotation.x=-.42;hand.rotation.z=.19;
  const palm=loft([[0,.034,.029],[.023,.038,.035],[.034,.04,.036],[.052,.042,.039],[.074,.039,.041],[.101,.034,.04],[.123,.025,.036],[.14,.012,.024],[.146,.002,.003]],gloveMat,hand,36);
  egg(-.028,-.041,-.158,.028,.026,.059,glovePalmMat,gunGroup);
  const thumb=group(-.042,-.022,-.198,gunGroup);thumb.rotation.x=-1.12;
  loft([[-.058,.01,.016],[-.041,.019,.022],[-.008,.018,.019],[.011,.017,.016],[.017,.016,.016],[.021,.017,.015],[.046,.014,.014,.004],[.054,.009,.01,.006],[.058,.002,.003,.007]],gloveMat,thumb,24);
  for(let j=0;j<4;j++){
   const z=-.145-j*.022;
   egg(.002,-.039,z,.045,.014,.012,glovePalmMat,gunGroup);
   egg(.035,-.019,z,.013,.027,.011,gloveMat,gunGroup);
  }
  for(const [y,rx,rz] of [[-.009,.046,.044],[.012,.044,.042],[.018,.042,.04],[.039,.04,.037],[.048,.041,.038]]){
   const band=mesh(new T.TorusGeometry(rx,.00085,6,44),glovePalmMat,0,y,0,y>.03?hand:wrist);
   band.rotation.x=PI/2;band.scale.y=rz/rx;
  }
  // Recessed seam lines and a suede reinforcement follow the curvature of
  // the palm. Use the same vertex rings as the loft so they move as one piece.
  const seamInk=mat(0x493322,.89),thread=mat(0x957350,.96);
  function seamAlong(o,segments,row,start,end,radius,m){
   const pts=[],pos=o.geometry.attributes.position;
   for(let i=start;i<=end;i++)pts.push(vec().fromBufferAttribute(pos,row*(segments+1)+i).multiplyScalar(1.004));
   const curve=new T.CatmullRomCurve3(pts);
   return mesh(new T.TubeGeometry(curve,24,radius,5,false),m,0,0,0,o);
  }
  for(const j of [2,3,6]){
   seamAlong(palm,36,j,0,36,.00104,seamInk);
   seamAlong(palm,36,j,0,36,.00056,thread).position.y=.00146;
  }
  for(const j of [4,6,9])seamAlong(sleeve,40,j,0,40,.00076,seamInk);
  function clothShade(o,m,amount){
   const pos=o.geometry.attributes.position,c=[];
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    const shade=1.-amount*smoothstep(-.021,.024,x+.46*z);
    c.push(shade,shade,shade);
   }
   o.geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
   o.material=m.clone();o.material.vertexColors=true;
  }
  clothShade(palm,gloveMat,.87);clothShade(sleeve,sleeveMat,.57);
  sleeve.material.color.setHex(0xddd8ce);
  const patch=group(-.004,.064,.037,hand);patch.rotation.x=-.014;
  egg(0,0,0,.028,.041,.009,glovePalmMat,patch);
  for(let i=-5;i<=5;i++)egg(.019*sin(i*.13),.005*i,.008,.0011,.00168,.00063,thread,patch);
  const strap=group(-.002,0,.043,wrist);
  part(0,.003,0,.042,.019,.006,.0028,glovePalmMat,strap);
  part(0,.003,.003,.033,.014,.003,.001,rubber,strap);
 }else{
  cub(0,0,0,.06,.08,.48,gunMat,gunGroup);
  cub(0,.06,.02,.04,.045,.10,gunDarkMat,gunGroup);
  cub(0,-.09,.02,.04,.13,.06,gunDarkMat,gunGroup);
  cub(0,.01,-.36,.022,.022,.26,gunDarkMat,gunGroup);
  cub(-.05,-.05,-.12,.07,.06,.18,gloveMat,gunGroup);
 }

 const fpMuzzlePos=group(0,.016,-.55,gunGroup);
 fpMuzzleFlash=new T.Sprite(new T.SpriteMaterial({map:dag?flashTex:null,color:0xffd47e,blending:T.AdditiveBlending,transparent:true,opacity:0,depthWrite:false}));
 fpMuzzleFlash.scale.set(.34,.34,1);fpMuzzlePos.add(fpMuzzleFlash);
 fpMuzzleLight=new T.PointLight(0xffb858,0,10);fpMuzzleLight.position.set(0,.05,-.57);gunGroup.add(fpMuzzleLight);

 // Linear scene and view model, graded together before the HUD pass.
 let postRender=null;
 if(dag){
  const rt=new T.WebGLRenderTarget(1280,720,{samples:r.capabilities.isWebGL2?2:0,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  rt.texture.generateMipmaps=true;
  const hasDepth=r.capabilities.isWebGL2;
  if(hasDepth){
   rt.depthTexture=new T.DepthTexture(1280,720,T.UnsignedIntType);
   cam.near=.015;vmCam.near=.086;
  }
  const pScene=new T.Scene(),pCam=new T.OrthographicCamera(-1,1,1,-1,.01,4);pCam.position.z=1;
  const uni={depthMap:{value:rt.depthTexture},tanHalf:{value:1},sceneMap:{value:rt.texture},weather:{value:0},clock:{value:0},hurt:{value:0},ads:{value:0},px:{value:new T.Vector2()}};
  const pMat=new T.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,vertexShader:`
   varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
  `,fragmentShader:`
   varying vec2 st;
   uniform sampler2D sceneMap;uniform float weather,clock,hurt,ads;uniform vec2 px;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   ${hasDepth?`   uniform sampler2D depthMap;
   uniform float tanHalf;
   // Reconstruct view space from the shared perspective depth buffer.
   vec3 viewPoint(vec2 uv){
    float z=1./max(.00004,1.-texture2D(depthMap,uv).x);
    return vec3((uv-.5)*vec2(3.55556,2.)*tanHalf,-1.)*z;
   }
   float contact(vec2 uv){
    vec3 center=viewPoint(uv);
    if(-center.z>4500.)return 1.;
    vec3 u=viewPoint(uv+vec2(px.x,0.))-center,l=center-viewPoint(uv-vec2(px.x,0.));
    vec3 t=viewPoint(uv+vec2(0.,px.y))-center,b=center-viewPoint(uv-vec2(0.,px.y));
    vec3 n=normalize(cross(abs(u.z)<abs(l.z)?u:l,abs(t.z)<abs(b.z)?t:b));
    float phase=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec2 direction=vec2(cos(phase),sin(phase));
    float sum=0.;
    for(int i=0;i<16;i++){
     float f=(float(i)+.5)/16.;
     vec2 xy=uv+direction*(.002+.062*f*f)*vec2(.5625,1.);
     vec3 d=(viewPoint(xy)-center)/(-center.z);
     float len=max(length(d),.00001);
     sum+=max(0.,dot(n,d)/len-.067)*(1.-smoothstep(.028,.22,len));
     direction=mat2(-.73737,.67549,-.67549,-.73737)*direction;
    }
    return clamp(1.-sum*.121,.31,1.);
   }
`:'float contact(vec2 uv){return 1.;}'}
   vec3 bloomSample(vec2 uv,float lod){vec3 t=texture2D(sceneMap,uv,lod).rgb;return max(t-vec3(.68),vec3(0.));}
   vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){
    vec2 uv=st;
    vec3 col=texture2D(sceneMap,uv).rgb;
    vec3 blur=texture2D(sceneMap,uv,1.45).rgb;
    col+=clamp((col-blur)*.22,-.025,.05);
    vec3 glow=bloomSample(uv,2.4)*.24+bloomSample(uv,4.0)*.28+bloomSample(uv,5.6)*.20;
    col*=contact(uv);
    col+=glow*mix(vec3(1.0,.94,.82),vec3(1.0,.76,.46),weather);
    col=mix(col,col*vec3(1.12,.86,.66)+vec3(.04,.020,.012),weather*.52);
    col=aces(col*mix(1.00,.96,weather));
    col=pow(max(col,vec3(0.)),vec3(1./2.2));
    col=col*.99+.029;
    col=mix(vec3(dot(col,vec3(.299,.587,.114))),col,.84);
    vec2 rel=(uv-.5)*vec2(1.38,1.);
    float v=dot(rel,rel);
    col*=1.-v*(.14+ads*.18);
    if(hurt>.01)col=mix(col,vec3(.92,.18,.12),clamp(v*hurt*.95,0.,.42));
    col+=(hash(floor(uv/px)+clock)-.5)*.042;
    gl_FragColor=vec4(clamp(col,0.,1.),1.);
   }
  `});
  pScene.add(new T.Mesh(new T.PlaneGeometry(2,2),pMat));
  postRender=(s)=>{
   const wh=r.getDrawingBufferSize(uni.px.value);
   if(rt.width!==wh.x||rt.height!==wh.y)rt.setSize(wh.x,wh.y);
   uni.px.value.set(1/wh.x,1/wh.y);
   uni.tanHalf.value=Math.tan(cam.fov*PI/360);
   uni.weather.value=weather;uni.clock.value=s.time;uni.hurt.value=s.hurt;uni.ads.value=s.ads;
   r.setRenderTarget(rt);r.render(scene,cam);
   vmCam.fov=cam.fov;vmCam.updateProjectionMatrix();
   r.autoClear=false;if(!hasDepth)r.clearDepth();r.render(vmScene,vmCam);r.autoClear=true;
   r.setRenderTarget(null);r.render(pScene,pCam);
  };
 }

 // Smoke grenade & visible initial ambient courtyard smoke wisp
 function spawnSmoke(x,y,z,vx,vy,vz,ambient=false){
  const g0=group(x,y,z);
  const can=ambient?null:tube(0,0,0,.045,.045,.15,dag?corrugatedMat:ironMat,g0,10);
  const puffs=[];
  const count=ambient?(dag?27:10):24;
  for(let i=0;i<count;i++){
   const a=i*2.399,rad0=(ambient?(dag?1.41:1.15):2.15)*sqrt((i+.5)/(dag&&ambient?21:count));
   const sp=new T.Sprite(new T.SpriteMaterial({
    map:dag?smokeTex:null,
    color:dag?(ambient?0xf3ede2:0xeee8dc):0xdad6ce,
    transparent:true,opacity:ambient?(dag?.29:.19):0,depthWrite:false
   }));
   sp.position.set(cos(a)*rad0,ambient?(dag?.25+i*.217:.7+i*.32):(.6+((i%5)*.48)),sin(a)*rad0);
   if(dag&&ambient){
    sp.position.x+=1.33-i*.147;
    if(i<5){
     sp.position.x+=.56;
     sp.position.z+=1.13;
    }
    sp.position.z+=.74;
    // A lower eddy sits behind the inner cover, separate from the tall plume.
    if(i>=21){
     sp.position.set(2.53+cos(a)*.43,1.28+sin(a*1.5)*.28,-1.98+sin(a)*.24);
     sp.material.color.setHex(0xb9afa5);
    }
    sp.material.rotation=i*1.78;
   }
   const baseScale=ambient?(dag?(i>=21?1.92:2.1+(i%4)*.52):2.4+(i%3)*.85):(2.8+(i%4)*.68);
   sp.scale.setScalar(ambient?baseScale:.1);
   g0.add(sp);
   puffs.push({sp,ox:sp.position.x,oy:sp.position.y,oz:sp.position.z,baseScale,ph:i*1.37});
  }
  smokes.push({g:g0,can,puffs,x,y,z,vx,vy,vz,age:0,deployed:ambient,ambient,life:ambient?999:14.5});
 }

 function addTracer(a,b,col=0xffe8a0){
  const geom=new T.BufferGeometry().setFromPoints([a,b]);
  const ln=new T.Line(geom,new T.LineBasicMaterial({color:col,transparent:true,opacity:.94}));
  scene.add(ln);tracers.push({ln,age:0,max:.085});
 }
 function addSparks(pos,normal,n=10,col=0xffd67e){
  for(let i=0;i<n;i++){
   const sp=new T.Sprite(new T.SpriteMaterial({map:dag?sparkTex:null,color:col,blending:T.AdditiveBlending,transparent:true,opacity:1,depthWrite:false}));
   sp.position.copy(pos);
   const sc=.06+rand()*.08;sp.scale.set(sc,sc,1);
   scene.add(sp);
   sparks.push({sp,age:0,max:.24+rand()*.2,vx:(normal.x+(rand()-.5)*1.4)*4.2,vy:(normal.y+rand()*1.2)*3.6,vz:(normal.z+(rand()-.5)*1.4)*4.2});
  }
 }
 function addDecal(pos,normal){
  const d=new T.Mesh(new T.PlaneGeometry(.15,.15),new T.MeshBasicMaterial({
   map:dag?decalTex:null,color:dag?0xffffff:0x1b1713,transparent:true,opacity:.86,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  }));
  d.position.copy(pos).addScaledVector(normal,.012);
  d.lookAt(pos.clone().add(normal));
  scene.add(d);decals.push(d);
  if(decals.length>42){scene.remove(decals.shift())}
 }
 function addShell(camPos,rightVec,upVec,fwdVec){
  const sh=mesh(cyl,0xefc85e,0,0,0);sh.scale.set(.008,.026,.008);
  sh.position.copy(camPos).addScaledVector(rightVec,.22).addScaledVector(upVec,-.13).addScaledVector(fwdVec,.38);
  const v0=rightVec.clone().multiplyScalar(1.9+rand()*.6).addScaledVector(upVec,1.35+rand()*.4).addScaledVector(fwdVec,-.4);
  shells.push({m:sh,vx:v0.x,vy:v0.y,vz:v0.z,age:0});
  if(shells.length>18){scene.remove(shells.shift().m)}
 }

 function rayBox(ox,oy,oz,dx,dy,dz,bx,by,bz,hw,hh,hd){
  let tmin=0,tmax=120,nx=0,ny=0,nz=0;
  const axes=[[ox,dx,bx-hw,bx+hw,1,0,0],[oy,dy,by-hh,by+hh,0,1,0],[oz,dz,bz-hd,bz+hd,0,0,1]];
  for(const [o,d,lo,hi,ax,ay,az] of axes){
   if(abs(d)<1e-6){if(o<lo||o>hi)return null;continue}
   let t1=(lo-o)/d,t2=(hi-o)/d,s=-1;
   if(t1>t2){[t1,t2]=[t2,t1];s=1}
   if(t1>tmin){tmin=t1;nx=ax*s;ny=ay*s;nz=az*s}
   tmax=min(tmax,t2);
   if(tmin>tmax)return null;
  }
  return {t:tmin,nx,ny,nz};
 }
 function raySphere(ox,oy,oz,dx,dy,dz,cx,cy,cz,R){
  const lx=ox-cx,ly=oy-cy,lz=oz-cz;
  const b=lx*dx+ly*dy+lz*dz,c=lx*lx+ly*ly+lz*lz-R*R;
  const disc=b*b-c;if(disc<0)return null;
  const t=-b-sqrt(disc);return t>0?t:null;
 }
 function smokeBlocks(ax,az,bx,bz){
  for(const sm of smokes){
   if(!sm.deployed||sm.ambient||sm.age>sm.life-1.5)continue;
   const vx=bx-ax,vz=bz-az,len2=vx*vx+vz*vz||1;
   const t=clamp(((sm.x-ax)*vx+(sm.z-az)*vz)/len2,0,1);
   if(hypot(ax+vx*t-sm.x,az+vz*t-sm.z)<2.35)return true;
  }
  return false;
 }
 function clearPos(x,z,pad=.42){
  if(abs(x)>12.8||z<-13.0||z>15.6)return false;
  return !colliders.some(c=>abs(x-c.x)<c.w/2+pad&&abs(z-c.z)<c.d/2+pad);
 }
 function walk(o,dx,dz){
  if(clearPos(o.x+dx,o.z))o.x+=dx;
  if(clearPos(o.x,o.z+dz))o.z+=dz;
 }

 function reset(){
  for(const t of tracers)scene.remove(t.ln);tracers.length=0;
  for(const sh of shells)scene.remove(sh.m);shells.length=0;
  for(const d of decals)scene.remove(d);decals.length=0;
  for(const sp of sparks)scene.remove(sp.sp);sparks.length=0;
  for(const sm of smokes)scene.remove(sm.g);smokes.length=0;
  spawnSmoke(dag?-3.15:-1.5,.15,dag?-4.8:-1.2,0,0,0,true);

  state={
   x:0,z:11.6,height:0,up:0,yaw:0,pitch:-.02,vx:0,vz:0,distance:0,time:0,
   hp:100,ammo:30,reserve:90,reloading:0,fireCd:0,shots:0,
   recoilPitch:0,recoilYaw:0,kickZ:0,spread:0,muzzleFlash:0,
   ads:0,adsTarget:false,smokesLeft:2,
   blue:5,red:3,kills:0,headshots:0,hitMarker:0,hitHead:false,hurt:0,killFeed:'',killFeedAge:0,
   tour:false,run:false,over:'',site:0,progress:0,cool:0,pulse:0
  };
  enemies.forEach((o,i)=>{
   o.x=o.ox;o.z=o.oz;o.hp=100;o.alive=true;o.respawn=0;o.heading=0;
   o.phase=i*1.7;o.fireCd=1.35+i*.55;o.flashTimer=0;o.hurtTimer=0;o.crouch=0;o.root.visible=true;
  });
  allies.forEach((o,i)=>{o.x=o.ox;o.z=o.oz;o.heading=PI;o.phase=i*2.1;o.root.visible=true});
  keys={};drag=null;paused=false;first=true;
  window.state=state;
 }

 function notify(kind){if(dag&&!still)parent.postMessage({sound:kind,id},'*')}

 function fireWeapon(){
  const s=state;
  if(s.fireCd>0||s.reloading>0||s.over||paused)return;
  if(s.ammo<=0){startReload();return}
  s.run=true;s.ammo--;s.shots++;s.fireCd=.108;s.muzzleFlash=.055;s.kickZ=.062;
  const adsMul=mix(1,.42,s.ads);
  s.recoilPitch=min(.14,s.recoilPitch+(.021+.004*min(6,s.spread*12))*adsMul);
  s.recoilYaw=clamp(s.recoilYaw+sin(s.shots*2.3)*.008*adsMul,-.06,.06);
  s.spread=min(1,s.spread+.22);
  notify('shot');

  const eyeY=1.64+s.height;
  const totalPitch=clamp(s.pitch+s.recoilPitch,-1.2,1.2);
  const totalYaw=s.yaw+s.recoilYaw;
  const fwd=vec(sin(totalYaw)*cos(totalPitch),sin(totalPitch),-cos(totalYaw)*cos(totalPitch)).normalize();
  const rightV=vec(cos(totalYaw),0,sin(totalYaw));
  const upV=vec().crossVectors(rightV,fwd).normalize();

  let bestT=95,hitPt=vec(s.x,eyeY,s.z).addScaledVector(fwd,95),hitNorm=fwd.clone().negate(),hitWall=false;
  if(fwd.y<-1e-4){
   const tf=-eyeY/fwd.y;
   if(tf>0&&tf<bestT){bestT=tf;hitPt.set(s.x+fwd.x*tf,0,s.z+fwd.z*tf);hitNorm.set(0,1,0);hitWall=true}
  }
  for(const c of colliders){
   const res=rayBox(s.x,eyeY,s.z,fwd.x,fwd.y,fwd.z,c.x,c.h/2,c.z,c.w/2,c.h/2,c.d/2);
   if(res&&res.t<bestT){bestT=res.t;hitPt.set(s.x+fwd.x*res.t,eyeY+fwd.y*res.t,s.z+fwd.z*res.t);hitNorm.set(res.nx,res.ny,res.nz);hitWall=true}
  }

  let hitEnemy=null,isHead=false;
  for(const o of enemies){
   if(!o.alive)continue;
   const dy=o.crouch*-.32;
   const ht=raySphere(s.x,eyeY,s.z,fwd.x,fwd.y,fwd.z,o.x,1.67+dy,o.z,.22);
   if(ht!==null&&ht<bestT){bestT=ht;hitEnemy=o;isHead=true;hitPt.set(s.x+fwd.x*ht,eyeY+fwd.y*ht,s.z+fwd.z*ht);hitNorm.copy(fwd).negate();hitWall=false}
   const bt=rayBox(s.x,eyeY,s.z,fwd.x,fwd.y,fwd.z,o.x,1.16+dy,o.z,.30,.46,.24);
   if(bt&&bt.t<bestT){bestT=bt.t;hitEnemy=o;isHead=false;hitPt.set(s.x+fwd.x*bt.t,eyeY+fwd.y*bt.t,s.z+fwd.z*bt.t);hitNorm.set(bt.nx,bt.ny,bt.nz);hitWall=false}
  }

  const barrelWorld=vec(s.x,eyeY,s.z).addScaledVector(rightV,mix(.17,0,s.ads)).addScaledVector(upV,mix(-.11,-.04,s.ads)).addScaledVector(fwd,.58);
  addTracer(barrelWorld,hitPt,0xffea9a);
  addShell(vec(s.x,eyeY,s.z),rightV,upV,fwd);

  if(hitEnemy){
   const dmg=isHead?100:34;
   hitEnemy.hp-=dmg;hitEnemy.hurtTimer=.22;
   s.hitMarker=.26;s.hitHead=isHead;
   addSparks(hitPt,hitNorm,isHead?14:8,isHead?0xffdf55:0xff8f44);
   if(hitEnemy.hp<=0){
    hitEnemy.alive=false;hitEnemy.respawn=4.2;hitEnemy.root.visible=false;
    s.blue++;s.kills++;if(isHead)s.headshots++;
    s.killFeed=(isHead?'HEADSHOT  ✦  ':'ELIMINATED  ·  ')+'BOT-0'+(hitEnemy.idx+1);
    s.killFeedAge=2.6;s.pulse=.55;
    notify(isHead?'headshot':'lock');
   }else notify('hit');
  }else if(hitWall){
   if(dag&&hitNorm.y<.9)projectImpact(hitPt,hitNorm);
   addDecal(hitPt,hitNorm);
   addSparks(hitPt,hitNorm,9,0xffe09c);
  }
 }

 function startReload(){
  const s=state;
  if(s.reloading>0||s.ammo===30||s.reserve<=0)return;
  s.reloading=1.15;s.adsTarget=false;notify('reload');
 }
 function throwSmoke(){
  const s=state;
  if(s.smokesLeft<=0||s.over||paused)return;
  s.run=true;s.smokesLeft--;
  const eyeY=1.56+s.height;
  const fwd=vec(sin(s.yaw)*cos(s.pitch),sin(s.pitch),-cos(s.yaw)*cos(s.pitch)).normalize();
  spawnSmoke(s.x+fwd.x*.6,eyeY-.1,s.z+fwd.z*.6,fwd.x*11.2,fwd.y*8.5+2.6,fwd.z*11.2,false);
  notify('smoke');
 }
 function setKey(k,b){
  if(k==='KeyR'&&b){reset();return}
  if(paused||state.over)return;
  if(b&&state.tour){keys={};state.tour=false}
  if(b){
   state.run=true;
   if(k==='Space'&&state.height<.001)state.up=5.1;
   if(k==='KeyE')startReload();
   if(k==='KeyQ')throwSmoke();
   if(k==='KeyV')state.adsTarget=!state.adsTarget;
   if(k==='KeyF')fireWeapon();
  }
  keys[k]=b;
 }
 function applyWeaponFinish(){
  if(!dag)return;
  const palettes=[
   [0x6e7580,0xd2b385,0xa3a3a0],
   [0xb89b6d,0x665842,0xd8bc8c],
   [0x2e6f62,0x364044,0x4ce0be]
  ];
  const [c1,c2,c3]=palettes[finishMode%3];
  gunMat.color.setHex(c1);gunTanMat.color.setHex(c2);gunAccentMat.color.setHex(c3);
  first=true;
 }

 function step(dt){
  const s=state;if(paused||s.over||!s.run)return;
  s.time=min(60,s.time+dt);

  if(s.tour){
   const t=s.time;keys={};
   if(t<1.05){
    keys.KeyW=true;
    s.yaw=mix(0,-.152,clamp(t/1.05,0,1));
    s.pitch=mix(-.02,-.005,clamp(t/1.05,0,1));
   }else if(t<1.55){
    const o=enemies[0],dx=o.x-s.x,dz=o.z-s.z,dy=1.64-(1.64+s.height);
    if(o.alive){s.yaw=atan2(dx,-dz);s.pitch=atan2(dy,hypot(dx,dz))}
    if(t>1.18&&t<1.50)fireWeapon();
   }else if(t<1.72){
    s.yaw=mix(s.yaw,0,.22);s.pitch=.06;
    if(s.smokesLeft===2)throwSmoke();
   }else if(t<2.95){
    keys.KeyD=t<2.35;keys.KeyW=t>2.1&&t<2.85;
    s.adsTarget=t>2.45;
    const o=enemies[1],dx=o.x-s.x,dz=o.z-s.z;
    const targetYaw=o.alive?atan2(dx,-dz):.18;
    s.yaw+=atan2(sin(targetYaw-s.yaw),cos(targetYaw-s.yaw))*min(1,dt*5.5);
    s.pitch=mix(s.pitch,-.01,dt*4);
   }else if(t<3.95){
    s.adsTarget=true;
    const o=enemies[1],dx=o.x-s.x,dz=o.z-s.z,dy=1.64-(1.64+s.height);
    if(o.alive){s.yaw=atan2(dx,-dz);s.pitch=atan2(dy,hypot(dx,dz))}
    if(t>3.25&&t<3.80)fireWeapon();
   }else if(t<5.25){
    s.adsTarget=false;
    if(s.ammo<30&&s.reloading===0)startReload();
    s.yaw=mix(s.yaw,-.12,dt*1.6);s.pitch=mix(s.pitch,.03,dt*2);
   }else{
    s.tour=false;s.run=false;keys={};
   }
  }

  s.fireCd=max(0,s.fireCd-dt);s.muzzleFlash=max(0,s.muzzleFlash-dt);
  s.hitMarker=max(0,s.hitMarker-dt);s.hurt=max(0,s.hurt-dt*2.4);
  s.pulse=max(0,s.pulse-dt);s.killFeedAge=max(0,s.killFeedAge-dt);
  s.kickZ*=exp(-18*dt);s.recoilPitch*=exp(-9.5*dt);s.recoilYaw*=exp(-9.5*dt);
  s.spread=max(0,s.spread-dt*2.1);
  s.ads=mix(s.ads,s.adsTarget&&s.reloading<=0?1:0,min(1,dt*14));

  if(s.reloading>0){
   s.reloading=max(0,s.reloading-dt);
   if(s.reloading===0){const need=min(30-s.ammo,s.reserve);s.ammo+=need;s.reserve-=need}
  }
  if(keys.KeyF)fireWeapon();

  s.yaw+=((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0))*dt*1.9;
  s.pitch=clamp(s.pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*1.1,-1.1,1.1);
  const f=(keys.KeyW?1:0)-(keys.KeyS?1:0),u=(keys.KeyD?1:0)-(keys.KeyA?1:0);
  const baseSpd=(keys.ShiftLeft||keys.ShiftRight?3.1:5.6)*(s.ads>.5?.68:1)/max(1,hypot(f,u));
  s.vx=mix(s.vx,baseSpd*(f*sin(s.yaw)+u*cos(s.yaw)),.22);
  s.vz=mix(s.vz,baseSpd*(-f*cos(s.yaw)+u*sin(s.yaw)),.22);
  walk(s,s.vx*dt,s.vz*dt);s.distance+=hypot(s.vx,s.vz)*dt;
  s.up-=14.5*dt;s.height=max(0,s.height+s.up*dt);if(!s.height)s.up=0;

  for(let i=smokes.length-1;i>=0;i--){
   const sm=smokes[i];sm.age+=dt;
   if(!sm.deployed){
    sm.vy-=13.8*dt;
    const nx=sm.x+sm.vx*dt,ny=sm.y+sm.vy*dt,nz=sm.z+sm.vz*dt;
    if(clearPos(nx,sm.z,.18))sm.x=nx;else sm.vx*=-.42;
    if(clearPos(sm.x,nz,.18))sm.z=nz;else sm.vz*=-.42;
    if(ny<.08){sm.y=.08;sm.vy=abs(sm.vy)*.28;sm.vx*=.55;sm.vz*=.55;if(abs(sm.vy)<.85||sm.age>.85)sm.deployed=true}
    else sm.y=ny;
    sm.g.position.set(sm.x,sm.y,sm.z);
    if(sm.can){sm.can.rotation.x+=dt*7;sm.can.rotation.z+=dt*5}
   }else{
    const bloom=sm.ambient?1:clamp((sm.age-.6)/1.25,0,1);
    const fade=sm.ambient?1:clamp((sm.life-sm.age)/2.2,0,1);
    for(const pf of sm.puffs){
     const drift=sin(s.time*.75+pf.ph)*.18;
     pf.sp.position.set(pf.ox*bloom+drift,pf.oy*bloom+cos(s.time*.55+pf.ph)*.08,pf.oz*bloom);
     pf.sp.scale.setScalar(max(.01,pf.baseScale*mix(.18,1,bloom)));
     pf.sp.material.opacity=(sm.ambient?(dag?.29:.19):dag?.94:.64)*bloom*fade;
    }
   }
   if(sm.age>sm.life){scene.remove(sm.g);smokes.splice(i,1)}
  }

  for(let i=tracers.length-1;i>=0;i--){
   const t=tracers[i];t.age+=dt;t.ln.material.opacity=max(0,1-t.age/t.max);
   if(t.age>=t.max){scene.remove(t.ln);tracers.splice(i,1)}
  }
  for(let i=shells.length-1;i>=0;i--){
   const sh=shells[i];sh.age+=dt;sh.vy-=12*dt;
   sh.m.position.x+=sh.vx*dt;sh.m.position.y=max(.02,sh.m.position.y+sh.vy*dt);sh.m.position.z+=sh.vz*dt;
   sh.m.rotation.x+=dt*18;sh.m.rotation.z+=dt*13;
   if(sh.m.position.y<=.021){sh.vy*=-.3;sh.vx*=.6;sh.vz*=.6}
   if(sh.age>2.4){scene.remove(sh.m);shells.splice(i,1)}
  }
  for(let i=sparks.length-1;i>=0;i--){
   const sp=sparks[i];sp.age+=dt;sp.vy-=9.5*dt;
   sp.sp.position.x+=sp.vx*dt;sp.sp.position.y+=sp.vy*dt;sp.sp.position.z+=sp.vz*dt;
   sp.sp.material.opacity=max(0,1-sp.age/sp.max);
   if(sp.age>=sp.max){scene.remove(sp.sp);sparks.splice(i,1)}
  }

  for(const o of enemies){
   o.flashTimer=max(0,o.flashTimer-dt);o.hurtTimer=max(0,o.hurtTimer-dt);
   if(!o.alive){
    o.respawn-=dt;
    if(o.respawn<=0){o.alive=true;o.hp=100;o.x=o.patrol[2][0];o.z=o.patrol[2][1];o.root.visible=true}
    continue;
   }
   const wpIdx=floor((s.time*.38+o.idx)%o.patrol.length);
   const [tx,tz]=o.patrol[wpIdx];
   const dx=tx-o.x,dz=tz-o.z,dLen=hypot(dx,dz);
   if(dLen>.12){walk(o,(dx/dLen)*2.25*dt,(dz/dLen)*2.25*dt);o.phase+=dt*7.5}
   const pdx=s.x-o.x,pdz=s.z-o.z,pDist=hypot(pdx,pdz);
   const aimYaw=atan2(pdx,pdz);
   o.heading+=atan2(sin(aimYaw-o.heading),cos(aimYaw-o.heading))*min(1,dt*7);
   o.crouch=mix(o.crouch,o.hurtTimer>0?1:0,min(1,dt*10));

   o.fireCd-=dt;
   if(o.fireCd<=0&&pDist<24&&!smokeBlocks(o.x,o.z,s.x,s.z)){
    const dir=vec(pdx,0,pdz).normalize();
    let blocked=false;
    for(const c of colliders){
     const res=rayBox(o.x,1.45,o.z,dir.x,0,dir.z,c.x,c.h/2,c.z,c.w/2,c.h/2,c.d/2);
     if(res&&res.t<pDist-.4){blocked=true;break}
    }
    if(!blocked){
     o.fireCd=1.35+.55*sin(s.time*2+o.idx);o.flashTimer=.07;
     const mPos=vec(o.x,1.38,o.z),miss=(sin(s.time*17+o.idx*3.1))*.55;
     addTracer(mPos,vec(s.x+miss,1.45+(cos(s.time*11)*.2),s.z),0xff8e42);
     if(abs(miss)<.24&&!s.tour){s.hp=max(10,s.hp-8);s.hurt=.85}
    }else o.fireCd=.5;
   }
  }
  if(s.time>=59.999)s.over=s.blue>s.red?'CT 防守获胜':s.blue===s.red?'平局':'T 突击获胜';
 }

 function updateWeatherLighting(){
  if(!dag)return;
  const lerpCol=(target,c1,c2)=>target.setHex(c1).lerp(new T.Color(c2),weather);
  lerpCol(scene.fog.color,0xdcc9ad,0xc8804e);
  scene.fog.density=mix(.0126,.024,weather);
  sun.position.set(mix(-11.05,-18,weather),mix(22,8.5,weather),mix(-7,-14,weather));
  sun.intensity=mix(4.4,1.85,weather);
  lerpCol(sun.color,0xffeacd,0xff9c54);
  hemi.intensity=mix(.714,.48,weather);
  lerpCol(hemi.color,0xd7d7e5,0x8a8ec0);
  lerpCol(hemi.groundColor,0xe7c7a7,0x5a3c28);
  if(skyMesh)lerpCol(skyMesh.material.color,0xffffff,0xc27850);
  for(const [pl,bulb] of lanternLights){
   pl.intensity=weather*24;
   bulb.material.color.setHex(weather>.18?0xffd272:0xcfc1a3);
  }
 }

 function drawHUD(){
  const s=state,t=max(0,Math.ceil(60-s.time));
  const num=n=>String(n).padStart(2,'0'),clockStr='0'+floor(t/60)+':'+num(t%60);
  const c='#6cff87',blu='#52d8ff',org='#ff8744',face='Arial, sans-serif';
  const text=(msg,x,y,n,fill='white',align='left',w=700)=>label(msg,x,y,n,fill,align,face,w);
  g.save();g.scale(v.width/W,v.height/H);

  const minimal=dag&&!s.run&&!s.time;
  if(dag){
   at(640,3,0,()=>{
    box(-34,0,68,22,'#191612ba');
    text(clockStr,0,18,19,'#fff','center');
    for(let side of [-1,1]){
     const col=side<0?'#81a9d0':'#e99a5c';
     box(side*48-11,0,22,22,'#211e1bbf');
     text(String(side<0?s.blue:s.red),48*side,17,17,col,'center');
     for(let j=0;j<3;j++){
      const x=side*(68+j*14),ink=side<0||enemies[j].alive?col:'#ffffff36';
      circle(x,8,2.9,ink);box(x-5,11,10,6,ink,2);
     }
    }
   });
  }else{
  box(0,0,W,92,lin(0,0,0,92,'#070a1070','#070a1000'));
  box(0,615,W,105,lin(0,615,0,H,'#06090e00','#06090e84'));

  at(640,14,0,()=>{
   box(-52,0,104,38,'#0b1018cc',5);
   text(clockStr,0,28,23,'#fff','center',900);
   box(-108,2,50,34,'#144260cc',4);text(String(s.blue),-83,27,22,blu,'center',900);
   box(58,2,50,34,'#5a2b14cc',4);text(String(s.red),83,27,22,org,'center',900);
   for(let j=0;j<3;j++){
    box(-126-j*14,11,9,16,blu,2);
    box(117+j*14,11,9,16,enemies[j].alive?org:'#ffffff2a',2);
   }
  });

  }
  if(!minimal)at(88,88,0,()=>{
   circle(0,0,66,'#090e14c4');arc(0,0,66,1.6,'#d8e6f066');
   g.save();g.beginPath();g.arc(0,0,63,0,TAU);g.clip();
   for(const w of colliders)box((w.x-w.w/2)*3.1,(w.z-w.d/2)*3.1,w.w*3.1,w.d*3.1,w.kind==='crate'?'#c99c66a6':'#92a2b285');
   for(const sm of smokes)if(sm.deployed&&!sm.ambient)circle(sm.x*3.1,sm.z*3.1,8,'#ffffff99');
   for(const o of enemies)if(o.alive)circle(o.x*3.1,o.z*3.1,3.2,org);
   for(const o of allies)circle(o.x*3.1,o.z*3.1,2.8,blu);
   at(s.x*3.1,s.z*3.1,s.yaw,()=>{poly([0,0,-19,-32,19,-32],lin(0,0,0,-32,'#88ffbb52','#fff0'));poly([0,-7,4.5,5,0,2.5,-4.5,5],'#fff')});
   g.restore();text('SITE B  /  DUST',0,84,12,'#f2eee5','center',800);
  });

  if(s.ads<.72){
   const gap=4.5+s.spread*16+hypot(s.vx,s.vz)*1.1,len=7.5;
   g.globalAlpha=1-s.ads*1.1;
   at(640,360,0,()=>{
    for(let j=0;j<4;j++)at(0,0,j*PI/2,()=>{line(gap,0,gap+len,0,3.4,'#000b');line(gap,0,gap+len,0,1.8,c)});
    circle(0,0,1.4,c);
   });
   g.globalAlpha=1;
  }

  if(s.hitMarker>0){
   g.globalAlpha=min(1,s.hitMarker*4);
   const col=s.hitHead?'#ffda44':'#ffffff';
   at(640,360,PI/4,()=>{for(let j=0;j<4;j++)at(0,0,j*PI/2,()=>line(7,0,17,0,s.hitHead?3.2:2.2,col))});
   g.globalAlpha=1;
  }

  if(s.killFeedAge>0){
   g.globalAlpha=min(1,s.killFeedAge*2);
   box(998,22,256,34,'#0a0f16cc',5);box(998,22,4,34,s.hitHead?'#ffcf44':c);
   text(s.killFeed,1014,45,14,s.hitHead?'#ffdf68':'#eef6ff','left',800);
   g.globalAlpha=1;
  }

  if(!minimal){
  g.save();g.shadowColor='#000b';g.shadowBlur=6;
  text('+ '+s.hp,36,684,28,'#fff','left',900);
  box(36,692,130,4,'#fff4');box(36,692,130*(s.hp/100),4,s.hp>40?c:'#ff5c3c');
  const hintTxt=s.reloading>0?'换弹中…':s.adsTarget?'全息瞄准 (V 退出) · 左键/F 射击':'左键/F 射击 · Q 投烟雾弹 · V 全息开镜 · E 换弹';
  text(hintTxt,640,690,15,'#f4f2ebcc','center',700);
  text(s.ammo+' / '+s.reserve,1244,682,30,s.ammo<=6?'#ff7048':'#fff','right',900);
  text('SMOKE ×'+s.smokesLeft+(dag?[' · 石墨',' · 沙色',' · 碳绿'][finishMode%3]:''),1244,650,13,'#d2dce6','right',700);
  g.restore();

  }
  if(s.over||paused){
   box(0,0,W,H,'#060a10bf');
   text(s.over||'暂停',640,350,58,c,'center',900);
   text(s.over?'R  重新开局':'P  继续',640,412,22,'#fff','center',700);
  }
  g.restore();
 }

 function draw(){
  const s=state,moveSpd=hypot(s.vx,s.vz);
  const bob=sin(s.distance*1.9)*min(.035,moveSpd*.0065)*(1-s.ads*.75);
  cam.fov=mix(dag?57.4:64,45,s.ads);cam.updateProjectionMatrix();
  cam.position.set(s.x,1.64+s.height+bob,s.z);
  cam.rotation.set(clamp(s.pitch+s.recoilPitch,-1.2,1.2),-(s.yaw+s.recoilYaw),bob*.12,'YXZ');
  cam.updateMatrixWorld();

  const relDip=s.reloading>0?sin(min(1,s.reloading/1.15)*PI):0;
  const swayX=cos(s.distance*.95)*.008*min(1,moveSpd/5)*(1-s.ads*.7);
  const swayY=abs(sin(s.distance*.95))*.008*min(1,moveSpd/5)*(1-s.ads*.7);
  gunGroup.position.set(
   mix(dag?.12:.185,0,s.ads)+swayX,
   mix(dag?-.099:-.175,dag?-.076:-.088,s.ads)-swayY-relDip*.12,
   mix(dag?-.366:-.36,-.275,s.ads)+s.kickZ
  );
  gunGroup.rotation.set(
   mix(dag?-.009:.012,0,s.ads)+s.recoilPitch*1.35-relDip*.48,
   mix(dag?.034:.048,0,s.ads)+relDip*.35,
   relDip*.22,'YXZ'
  );
  if(fpMag)fpMag.position.y=-.125-relDip*.14;
  if(fpHoloReticle){
   fpHoloReticle.material.opacity=mix(.94,1,s.ads);
   fpHoloReticle.parent.rotation.y=mix(-.2,0,s.ads);
  }
  fpMuzzleFlash.material.opacity=s.muzzleFlash>0?.96:0;
  fpMuzzleFlash.material.rotation=s.shots*1.7;
  fpMuzzleLight.intensity=s.muzzleFlash>0?18:0;

  for(const o of [...enemies,...allies]){
   o.root.position.set(o.x,0,o.z);
   o.root.rotation.y=o.heading;
   o.body.position.y=o.crouch*-.32+abs(sin(o.phase))*.03;
   o.legs[0].leg.rotation.x=sin(o.phase)*.45;
   o.legs[1].leg.rotation.x=-sin(o.phase)*.45;
   if(dag){
    o.arms.rotation.x=o.flashTimer*.87+.024*sin(s.time*2.1+o.idx);
    o.head.rotation.x=.14+o.crouch*.3+.024*sin(o.phase+s.time*1.4);
   }
   o.mFlash.material.opacity=o.flashTimer>0?.95:0;
   if(o.torsoMesh&&o.torsoMesh.material.emissive){
    o.torsoMesh.material.emissive.setHex(o.hurtTimer>0?0x551408:0x000000);
   }
  }

  if(dustPoints){
   const arr=dustPoints.geometry.attributes.position.array;
   for(let i=0;i<arr.length;i+=3){
    arr[i]+=sin(s.time*.4+i)*.0012;
    arr[i+1]=.4+mod(arr[i+1]+.0018,7.6);
   }
   dustPoints.geometry.attributes.position.needsUpdate=true;
  }
  if(skyMesh)skyMesh.position.set(s.x,-2,s.z);
  updateWeatherLighting();

  if(postRender)postRender(s);else r.render(scene,cam);
  g.drawImage(r.domElement,0,0,v.width,v.height);
  drawHUD();
  first=false;

  const msg=s.over||((s.tour?'战术演示':s.run?'交火中':s.time?'演示结束，点击射击或按 W 接管':'准备就绪')+'  ·  CT '+s.blue+' : '+s.red+' T  ·  弹药 '+s.ammo+'/30');
  if(msg!==window.reading){parent.postMessage({reading:msg,id,dag},'*');window.reading=msg}
 }

 reset();
 let accum=0,downPt=null,moved=false;
 function look(dx,dy){
  if(paused||state.over)return;
  if(state.tour){keys={};state.tour=false}
  state.yaw+=dx*.003;state.pitch=clamp(state.pitch-dy*.0027,-1.1,1.1);state.run=true;
 }

 window.step=step;window.draw=draw;window.reset=reset;window.setKey=setKey;
 window.fireWeapon=fireWeapon;window.throwSmoke=throwSmoke;

 onmessage=e=>{
  if(e.source!==parent)return;
  const d=e.data;
  if(d.type==='frame'){
   if((state.run&&!paused)||first){
    accum+=d.dt;while(accum>=1/60){step(1/60);accum-=1/60}
    if(!d.hide||first)draw();else first=false;
   }
   parent.postMessage({ack:d.seq,id},'*');return;
  }
  if(d.type==='mouse'){
   if(d.k==='down'){downPt={x:d.x,y:d.y};moved=false;drag=d;if(state.tour){state.tour=false;keys={}}state.run=!state.over;if(d.btn===2){state.adsTarget=!state.adsTarget;first=true}}
   else if(d.k==='up'){if(downPt&&!moved&&d.btn!==2)fireWeapon();drag=null;downPt=null}
   else if(drag){const dx=d.x-drag.x,dy=d.y-drag.y;if(hypot(d.x-(downPt?.x??d.x),d.y-(downPt?.y??d.y))>5)moved=true;look(dx,dy);drag=d}
  }
  if(d.type==='look')look(d.x,d.y);
  if(d.type==='fire')fireWeapon();
  if(d.type==='key')setKey(d.key,d.down);
  if(d.type==='refresh')first=true;
  if(d.type==='weather'&&dag){weather=clamp(d.value,0,1);first=true}
  if(d.type==='finish'&&dag){finishMode=(finishMode+1)%3;applyWeaponFinish()}
  if(d.type==='pause'){paused=d.value;first=true;keys={}}
  if(d.type==='clear'){keys={};drag=null}
  if(d.type==='tour'){reset();state.tour=state.run=true}
  if(d.type==='go'){if(d.i===-1)reset();else if(d.i===1){finishMode=(finishMode+1)%3;applyWeaponFinish()}else if(!state.over){state.run=true;if(state.tour){state.tour=false;keys={}}}}
  if(d.type==='hi'){const target=d.value?1920:1280;if(target!==detail){r.setSize(target,target*9/16);detail=target;first=true}}
 };
 draw();
 window.ready=true;
 parent.postMessage({ready:true,id,dag},'*');
}
if(id===14)initCSArena();
