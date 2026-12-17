// Three-dimensional art pass. All maps are generated here, including weathering.
function buildScene(){
  cam.fov=snow?63:59;
  cam.updateProjectionMatrix();

  // Only the decorative placeholder landmarks of the white model are replaced.
  for(const obj of scene.children)if(obj.geometry===cube&&obj!==floorPlane&&!walls.some(w=>w.o===obj))obj.visible=false;
  const white=0xe1ecf4,steel=0x424c59,metal=0xaab2b7,black=0x18222e;
  const tx=(w,h,draw)=>{let tex=new T.CanvasTexture(plate(w,h,draw));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());return tex};
  const paint=(map,b=.025)=>new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:b,roughness:.69});
  const panel=(x,y,z,w,h,material,p)=>mesh(new T.PlaneGeometry(w,h),material,x,y,z,p);
  const bulb=tx(128,128,()=>{let l=rad(64,64,64,'#fff','#fffe','#ffffff36','#ffffff15','#fff0');box(0,0,128,128,l)});

  function flare(p,x,y,z,w,c){let a=new T.Sprite(new T.SpriteMaterial({map:bulb,color:c,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.78}));p.add(a);a.position.set(x,y,z);a.scale.set(w,w,1);return a}
  const blobMat=new T.MeshBasicMaterial({map:tx(128,128,()=>box(0,0,128,128,rad(64,64,64,'#000e','#0007','#0000'))),transparent:true,depthWrite:false});

  function blob(o,w,d){panel(0,.013,0,w,d,blobMat,o).rotation.x=-PI/2}
  const seedGrid=Float32Array.from({length:65536},rand);

  function noise(x,z){let u=floor(x),v=floor(z);let f=(a,b)=>seedGrid[(a&255)+((b&255)<<8)];x-=u;z-=v;x*=x*(3-2*x);z*=z*(3-2*z);return mix(mix(f(u,v),f(u+1,v),x),mix(f(u,v+1),f(u+1,v+1),x),z)}

  function fb(x,z){return noise(x,z)*.46+noise(x*2,z*2)*.26+noise(x*4,z*4)*.13+noise(x*8,z*8)*.08+noise(x*16,z*16)*.044+noise(x*32,z*32)*.03}

  function pixels(w,h,fn){const im=g.createImageData(w,h),a=im.data;for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){let c=fn(i,j);a[k++]=c[0];a[k++]=c[1];a[k++]=c[2];a[k++]=255}g.putImageData(im,0,0)}

  const sky=tx(2048,512,()=>pixels(2048,512,(i,j)=>{
    let a=i*TAU/2048,h=(511-j)/512,sc=4/(h+.16);
    let n=fb(71+sin(a)*sc,44+cos(a)*sc),l=clamp(1-h*(snow?3.24:2.33),0,1);
    let b=(n-.5)*(snow?14:117),d=pow(max(0,cos(a-4.12)),6)*(snow?88:36);
    let streak=0;
    if(snow){
      // Thin wind-sheared cirrus across the sunlit side of the valley.
      let u=sin(a)*sc,v=cos(a)*sc;
      streak=pow(fb(53+v*.41,62+u*1.73+v*.38),6)*168;
      d=98*pow(max(0,cos(a-3.77)),4)+25*pow(max(0,cos(a-5.16)),20);
    }
    return snow?[23+l*161+b+d+streak,73+l*137+b+d*.8+streak,138+l*95+b+d*.41+streak]:
    [49+60*l+b+d,78+54*l+b+d*.81,105+50*l+b+d*.76]}));
  const skyMesh=mesh(new T.SphereGeometry(330,60,30,0,TAU,0,PI*.51),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false}),0,-2,0);
  scene.fog=new T.FogExp2(snow?0xc4d8eb:0x99a9b5,snow?.0074:.015);
  hemi.color.set(snow?0xbcd7ff:0xcedff6);hemi.groundColor.set(0x657086);hemi.intensity=snow?1.61:1.06;
  sun.position.set(snow?19:-18,snow?22:19,snow?-13:-22);sun.color.set(snow?0xfff9f1:0xffe4b8);sun.intensity=snow?2.45:2.25;

  // The mirror and the main view use the same sun shadow map.
  r.shadowMap.enabled=true;r.shadowMap.autoUpdate=false;r.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.017;sun.shadow.bias=-.00017;
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:31,bottom:-31,near:1,far:91});sun.shadow.camera.updateProjectionMatrix();

  const asphalt=tx(1024,1024,()=>{
    pixels(1024,1024,(i,j)=>{let n=fb(i/68,j/82),t=.3*rand()+.7*rand();let c=snow?166+64*n+25*t:8+76*n+55*t;return [c,c+(snow?5:1),c+(snow?13:0)]});
    for(let i=0;i<1000;i++){let x=rand()*1024,y=rand()*1024;oval(x,y,rand()*6+.4,rand()*2+.2,snow?'#a0afbb40':'#0c101939',rand()*PI)}
    if(!snow){for(let i=0;i<20;i++){let x=rand()*1024,y=rand()*1024;for(let j=0;j<27;j++){let X=x+(rand()-.42)*33,Y=y+rand()*29;line(x,y,X,Y,.6+rand()*.8,'#15172093');x=X;y=Y}}}
  });
  asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.set(10,10);

  // Two independent length scales: accretion (cm), aggregate (mm).
  let ground=floorPlane.material=paint(asphalt,snow?.066:.058);floorPlane.receiveShadow=true;
  let reflect=()=>{};

  const field=tx(768,768,()=>pixels(768,768,(x,y)=>{
    let a=x/768,b=y/768;
    let n=fb(x/122,y/81),m=fb(x/54+n*.35,y/52+n),q=fb(x/8,y/8);
    let fade=sin(PI*a)*sin(PI*b);
    return [128+(n-.5)*359*min(1,fade*12),m*255,q*155+rand()*100]}));
  field.colorSpace=T.NoColorSpace;field.wrapS=field.wrapT=T.RepeatWrapping;
  const res=new T.Vector2();
  let mirror;
  if(!snow){
    mirror=new T.WebGLRenderTarget(896,504);const ghost=cam.clone();
    reflect=()=>{r.getDrawingBufferSize(res);ghost.position.copy(cam.position);ghost.position.y*=-1;ghost.rotation.set(-cam.rotation.x,cam.rotation.y,-cam.rotation.z,'YXZ');floorPlane.visible=false;r.setRenderTarget(mirror);r.render(scene,ghost);r.setRenderTarget(null);floorPlane.visible=true};
  }

  // Impressions in compacted snow. Blue is the depression, red the sunlit lip.
  const tracks=snow&&tx(1024,2048,()=>{
    box(0,0,1024,2048,'#000');
    for(let i=0;i<4600;i++){
      let x=rand()*1024,y=rand()*2048;
      for(let k=0;k<5;k++){
        let X=x+(rand()-.5)*23,Y=y+(rand()-.5)*29;
        let w=rand()*4,h=rand()*3;
        oval(X,Y,w,h,'#4e1600');oval(X-1.8,Y-2.1,w,h,'#000045')
      }
    }
    for(let offset of [-277,25,287])for(let d of [-1,1])for(let j=0;j<252;j++){
      let y=j*8.2,x=512+offset+d*54+32*sin(y*.0042+offset)+10*sin(y*.007)+rand()*2;
      at(x,y,.134*cos(y*.0042+offset)+.07*cos(y*.007),()=>{
        box(-10,-6,21,12,'#00002b');
        for(let k of [-1,1]){
          line(0,-1,k*11,-4,3.8,'#661100');line(0,1,k*10,-2,4.5,'#00009c');
          line(k*10,-4,k*11,6,2.5,k>0?'#00006f':'#943900')
        }
      })
    }
    for(let k=0;k<6;k++)for(let j=0;j<58;j++){
      let side=j%2?1:-1,y=j*36+rand()*6;
      let x=238+k*105+sin(y*.01+4*k)*27+side*6+rand()*5;
      at(x,y,.26*cos(y*.01+4*k)+side*.14,()=>{
        box(-4,-10,9,18,'#a63300',4);box(-3,-9,9,18,'#000081',4);
        for(let i=0;i<5;i++)box(-2,i*3-7,7,1.45,'#0000c9')
      })
    }
    for(let i=0;i<95000;i++)circle(rand()*1024,rand()*2048,rand()*2.4,'#0006')
  });
  if(snow){
    tracks.colorSpace=T.NoColorSpace;tracks.wrapS=tracks.wrapT=T.RepeatWrapping;
    let geo=new T.PlaneGeometry(95,95,384,384);geo.rotateX(-PI/2);
    let pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      let x=pos.getX(i),z=pos.getZ(i);
      let n=fb(x*1.32,z*1.16);
      pos.setY(i,-.012+(n-.5)*(.121+.27*clamp(abs(x)-1.42,0,1)))
    }
    geo.computeVertexNormals();floorPlane.geometry=geo;floorPlane.position.y=0;floorPlane.scale.setScalar(1)
  }
  ground.onBeforeCompile=sh=>{
    if(snow)sh.uniforms.tracks={value:tracks};
    sh.uniforms.wear={value:field};
    if(!snow){sh.uniforms.water={value:mirror.texture};sh.uniforms.screensize={value:res}}
    sh.fragmentShader='uniform sampler2D tracks;uniform sampler2D wear; uniform sampler2D water; uniform vec2 screensize;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 noiseA=texture2D(wear,vMapUv*1.29).rgb;
    vec3 noiseB=texture2D(wear,vMapUv*4.1+.14).rgb;
    float d=length(vViewPosition);
    float fine=noiseB.z-.5;
    float level=.64*noiseA.x+.32*noiseA.y+.16*(noiseB.x-.37)+.094*fine;
    `+(snow?`
    vec2 world=(vMapUv-5.)*9.5;
    vec3 track=texture2D(tracks,world*vec2(.0625,.03125)+.5+fine*.0016).rgb;
    float trough=smoothstep(.27,.7,level);
    outgoingLight*=1.+track.r*.5-track.b*.594;
    outgoingLight*=.84+.33*trough+.26*fine+.31*(noiseB.g-.45);
    outgoingLight+=vec3(.76,.93,1.)*pow(max(.01,noiseB.z),26.)*3.;
    `:`
    float puddle=1.-smoothstep(.428,.528,level);
    vec2 q=gl_FragCoord.xy/screensize;q.y=1.-q.y;
    vec2 rough=vec2(noiseB.z-.5,noiseA.z-.5)*mix(.18,.042,puddle);
    vec3 shine=texture2D(water,q+rough*vec2(.36,.74)).rgb;
    shine+=max(shine-vec3(.4),vec3(0.))*.72;
    float wet=mix(.124,.586,puddle)*smoothstep(.5,4.,d);
    outgoingLight=mix(outgoingLight*(.69+noiseB.z*.63),shine*vec3(.91,.963,1.),wet);
    outgoingLight+=.074*shine*vec3(.73,.84,1.);
    // Long, broken highlights from the two masts on the rough aggregate.
    vec3 pavement=vec3((vMapUv.x-5.)*9.5,0.,(5.-vMapUv.y)*9.5);
    vec3 eye=normalize(cameraPosition-pavement);
    vec3 ray=reflect(-eye,normalize(vec3(fine*.13,1.,(noiseA.z-.5)*.26)));
    float lobe=0.;
    for(int i=0;i<2;i++){
      vec3 tower=i==0?vec3(-10.12,13.82,-8.):vec3(7.,12.5,-17.);
      vec3 dir=normalize(tower-pavement);
      float angle=dot(normalize(dir.xz),normalize(ray.xz));
      lobe+=pow(max(0.,angle),285.)*exp(-3.1*abs(dir.y-ray.y));
    }
    outgoingLight+=vec3(.26,.182,.096)*lobe*(.04+1.63*noiseB.z*noiseB.z)
      *(1.-smoothstep(2.7,4.,abs(pavement.x)))*smoothstep(.45,2.,d);
    `)+`
    #include <opaque_fragment>`);
  };
  const warnings=paint(tx(512,64,()=>{box(0,0,512,64,'#1e2226');for(let i=-1;i<8;i++)poly([i*64,0,i*64+32,0,i*64+64,64,i*64+32,64],'#f4b42a');grain(rand,512,64,1800,3)}));

  function cargo(color){
    return paint(tx(1024,512,()=>{
      box(0,0,1024,512,color);
      for(let i=0;i<29;i++){let x=i*36;box(x,0,36,512,lin(x,0,x+36,0,'#0008','#0007','#0000','#fff2','#fff1','#0001','#0007'))}
      for(let j=0;j<3;j++){box(0,j===0?0:j===1?498:12,1024,j===2?5:14,j===2?'#0008':color)}
      box(0,0,1024,512,lin(0,0,0,512,'#0e102252','#fff0','#fff0','#141217a8'));
      for(let i=0;i<450;i++){let x=rand()*1024,y=rand()*512;box(x,y,rand()*4,rand()*96,'#320b072c');for(let j=0;j<9;j++)oval(x+rand()*7,y+rand()*16,rand()*3,rand()*3,i%3?'#2d1a144e':'#fa8a322e')}
      for(let i=0;i<87;i++){
        let x=floor(rand()*29)*36+rand()*7,y=rand()*490;
        let h=rand()*105+9;
        box(x,y,rand()*3+2,h,lin(x,y,x,y+h,'#31181588','#c55b2422','#a1623700'));
        for(let k=0;k<21;k++)circle(x+rand()*9,y+rand()*22,rand()*2.4,k%4?'#24171174':'#e795484c');
      }
      label('TCLU    2480 7    [9]',962,58,20,'#efeee2','right','monospace');label('22G1    38 75',962,86,20,'#eeeae0','right','monospace');box(859,344,52,51,'#dea534');label('2.9 m',864,375,17,'#181b24');grain(rand,1024,512,25000,2)
    }),.058)}
  const surfaces=snow?[]:['#692823','#1c3e53','#36647d','#642c2a'].map(cargo);
  for(let coating of surfaces)coating.roughness=.864;

  const shell=paint(tx(1024,512,()=>{
    box(0,0,1024,512,lin(0,0,0,512,'#dd6428','#ff893a','#fd7727','#ab481b'));for(let i=0;i<1024;i+=128){box(i,0,1.6,512,'#341a1866');box(i+2,0,1,512,'#fff5');for(let j=8;j<511;j+=47)circle(i+9,j,2,'#30161588')}
    for(let i=0;i<960;i++)box(rand()*1024,rand()*512,rand()*6,rand()*96,'#3b140611');
    label('NORTH    /    32',939,446,28,'#fff9','right');grain(rand,1024,512,15000,2)
  }),.014);
  if(snow){
    // Bounce from the snow keeps the orange paint legible in diffuse light.
    shell.emissiveMap=shell.map;shell.emissive.set(0x58453e);
  }

  const glazing=paint(tx(768,256,()=>{
    box(0,0,768,256,lin(0,0,0,256,'#122333','#2f4050','#1c2731','#1b2229','#425262'));
    for(let j=0;j<3;j++){
      let p=[0,256];for(let x=0;x<=768;x+=2)p.push(x,192-110*fb(x*.015,16+j*10)-34*sin(.027*x+j*8)+j*34);
      poly(p.concat([768,256]),j?'#10172191':'#a6c8d325')
    }
    for(let i=0;i<18000;i++){
      let x=rand()*768,y=rand()*256,t=min(x,768-x,y,256-y);
      if(t<7+49*pow(fb(x/38,y/22),2))circle(x,y,rand()*3,'#dfedf752')
    }
    grain(rand,768,256,11000,1)
  }),.004);

  // Subdivide the box only along its bevels, retaining proper UVs on all faces.
  const bevels=new Map();

  function rounded(p,x,y,z,w,h,d,radius,m){
    let key=[w,h,d,radius].join('/');
    if(!bevels.has(key)){
      let geo=new T.BoxGeometry(1,1,1,7,7,7),pos=geo.attributes.position,nrm=geo.attributes.normal,uv=geo.attributes.uv;
      for(let i=0;i<pos.count;i++){
        let v=[pos.getX(i),pos.getY(i),pos.getZ(i)],n=v.map(u=>Math.sign(u)*(abs(u)*7-.5)/3),l=hypot(...n);
        let dims=[w,h,d],point=n.map((u,j)=>Math.sign(v[j])*(dims[j]/2-radius)+u*radius/l);
        let face=abs(nrm.getX(i))?0:abs(nrm.getY(i))?1:2;
        let u=face===0?2:0,t=face===1?2:1;
        uv.setXY(i,.5+Math.sign(uv.getX(i)-.5)*abs(point[u])/dims[u],.5+Math.sign(uv.getY(i)-.5)*abs(point[t])/dims[t]);
        pos.setXYZ(i,...point);nrm.setXYZ(i,...n.map(a=>a/l))
      }
      bevels.set(key,geo)
    }
    let v=mesh(bevels.get(key),m,x,y,z,p);v.castShadow=v.receiveShadow=true;return v
  }
  const stripe=(x,y,z,w,h,d,p)=>cub(x,y,z,w,h,d,warnings,p);
  const lamp=lit(snow?0xffecaf:0xffdfa0);
  if(snow){
    glazing.emissiveMap=glazing.map;glazing.emissive.set(0x858994);
  }
  const rail=0x989e9f;
  const reflectedSun=snow&&new T.DirectionalLight(0xfff6e6,.85);
  if(snow){reflectedSun.position.set(1,.02,-.08);scene.add(reflectedSun)}

  function cabin(p,L,D,entry){
    // The catwalk, steps and posts all lie inside the collision footprint.
    const len=L-(entry?1.28:.15),width=D-(entry?1.81:.34),cx=entry?-.63:0;
    rounded(p,cx,2.056,0,len,2.30,width,.19,shell);
    rounded(p,cx,3.19,0,len+.04,.144,width+.05,.071,white);
    cub(cx,.815,0,len,.185,width+.1,steel,p);
    for(let dir of [-1,1]){
      const side=group(cx,0,dir*width/2,p);if(dir<0)side.rotation.y=PI;
      const far=dir*(len/2-.935),glassW=len*(dir===1?.461:.532);
      rounded(side,-dir*len*.207,2.268,.016,glassW+.15,.986,.12,.058,metal);
      rounded(side,-dir*len*.207,2.268,.078,glassW+.077,.921,.094,.046,black);
      rounded(side,-dir*len*.207,2.268,.12,glassW,.856,.059,.028,glazing);
      for(let u of [-1,1]){
        let x=u*(len*.5-.23);
        cub(x,1.98,.018,.036,2.17,.03,0x9f431f,side);
        cub(x+.02,1.98,.028,.012,2.13,.025,metal,side)
      }
      rounded(side,far,1.873,.055,1.15,2.08,.12,.059,steel);
      rounded(side,far,1.873,.106,1.048,1.965,.115,.056,shell);
      rounded(side,far,2.191,.163,.509,.66,.074,.036,black);
      rounded(side,far,2.191,.198,.421,.573,.032,.015,glazing);
      cub(far-.364*dir,1.64,.185,.119,.217,.085,metal,side);
      cub(far,2.99,.108,.38,.094,.106,steel,side);cub(far,2.99,.168,.29,.049,.025,lamp,side);
      const vx=far-1.31*dir;
      rounded(side,vx,2.363,.046,.992,.8,.1,.049,metal);
      cub(vx,2.363,.097,.9,.722,.057,black,side);
      for(let n=0;n<9;n++)cub(vx,2.065+n*.077,.14,.865,.049,.082,rail,side).rotation.x=-.24;
      let segments=Math.ceil(len/2.3);
      for(let j=0;j<segments;j++)stripe(-len*.5+len*(j+.5)/segments,1.09,.04,len/segments,.167,.03,side);
      for(let i=-2;i<=2;i++){
        let u=i*len*.22;
        cub(u,.373,.006,.105,.746,.158,steel,side);
        cub(u,3.456,-.158,.04,.48,.036,rail,side)
      }
      for(let y of [3.482,3.681])cub(0,y,-.158,len*.886,.033,.038,steel,side);
      let end=group(cx+dir*len*.5,0,0,p);end.rotation.y=dir*PI/2;
      rounded(end,0,2.16,.024,width*.7,.97,.1,.05,black);
      rounded(end,0,2.16,.074,width*.7-.095,.84,.052,.025,glazing);
      stripe(0,1.112,.034,width-.42,.153,.049,end);
      if(!entry)continue;
      cub(0,.773,.451,len+.1,.125,.92,rail,side);
      cub(0,.857,.451,len+.09,.027,.926,0x99a4b0,side);
      for(let j=0;j<5;j++)cub(len*(j*.2-.4),.874,.451,len*.193,.016,.83,0xd1dce2,side);
      cub(0,.671,.83,len,.113,.078,black,side);
      for(let j=0;j<5;j++){
        let x=len*(j/5-.403);
        cub(x,.511,.41,.087,.18,.907,steel,side);
        cub(x,.29,.74,.057,.58,.075,steel,side)
      }
      for(let h of [.718,.842])cub(0,h,.904,len+.1,.037,.046,steel,side);
      for(let j=0;j<6;j++){
        const u=len*(j/5-.5);
        cub(u,1.249,.856,.043,.992,.046,steel,side);
        if(j%2) cub(u,.35,.85,.103,.7,.103,steel,side)
      }
      for(let y of [1.22,1.683]){
        cub(0,y,.856,len,.041,.047,rail,side);
        cub(0,y+.025,.856,len,.008,.041,metal,side);
      }
      for(let j=0;j<5;j++){
        const u=dir*(len/2+.13+j*.248);
        cub(u,.748-j*.16,.452,.242,.057,.847,steel,side);
        cub(u,.78-j*.16,.452,.24,.014,.83,metal,side)
      }
      for(let v of [.058,.854]){
        let end=dir*(len/2+1.23);
        cub(end,.467,v,.048,.899,.045,steel,side);
        for(let y of [.677,1.227,1.681])rod([dir*len/2,y,v],[end,y-.747,v],y<1?.05:.023,rail,side)
      }
    }
  }
  const driftPaint=new T.MeshStandardMaterial({color:0xf1f5fb,bumpMap:asphalt,bumpScale:.058,roughness:.94});

  function drift(parent,x,z,w,h,d){
    let geo=new T.SphereGeometry(1,26,12),pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      let u=pos.getX(i),v=pos.getY(i),s=pos.getZ(i);
      let n=fb(x*4+u*w*2+v,z*4+s*d*2+v),b=1+(n-.52)*.42;
      pos.setXYZ(i,u*b,v*b*(.89+.19*sin(4*u+s)),s*b)
    }
    geo.computeVertexNormals();
    let m=mesh(geo,driftPaint,x,-.025,z,parent);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true
  }
  const cargoTiers=(index,height)=>index===0?2:index===5?1:height/2.75;
  const perimeter=paint(tx(1024,128,()=>{box(0,0,1024,128,'#647586');for(let i=0;i<1024;i+=48)box(i,0,6,128,'#243244');grain(rand,1024,128,8000,3)}));
  const occlusion=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tx(128,128,()=>{for(let i=0;i<63;i++)box(i,i,128-2*i,128-2*i,'rgba(8,12,21,'+(i*.00078)+')',14)})});
  for(const [i,o] of walls.entries()){
    let {x,z,w,d,h}=o;
    if(i>=12){
      if(snow){
        o.o.material=white;o.o.position.y=-.48;
        for(let j=-20;j<=20;j+=2.3)drift(scene,x+(w>1?j:0),z+(d>1?j:0),1.86,.62+.51*rand(),1.93);
        continue
      }
      o.o.material=perimeter;o.o.position.y=.04;
      cub(x,1.54,z,w+.03,.08,d+.03,metal);for(let v=-21;v<=21;v+=3)cub(x+(w>1?v:0),1.68,z+(d>1?v:0),.16,.78,.16,steel);continue}
    o.o.visible=false;
    panel(x,.006,z,w+2.5,d+2.5,occlusion).rotation.x=-PI/2;
    let a=group(x,0,z),D=min(d,w),L=max(d,w);a.rotation.y=d>w?PI/2:0;
    if(snow){
      if((i>=2&&i<=5)||i===8||i===10){
        // Snow-covered moraines occupy the same footprints as the inner obstacles.
        drift(a,0,0,L*.542,1.44,D*.518);
        for(let m=0;m<16;m++){
          let u=(rand()-.5)*L*.88,v=(rand()-.5)*D*.79;
          drift(a,u,v,L*.176,rand()*.8+.28,D*.185);
          if(m%3===0){
            let rock=mesh(new T.DodecahedronGeometry(.52),0x767880,u,.09,v,a);rock.rotation.set(rand(),rand(),rand());
            rock.scale.set(1,.69,1.06);rock.castShadow=true
          }
        }
        continue
      }
      let platform=group(0,.105,0,a);platform.scale.y=.899;
      cabin(platform,L,D,i<2);
      for(let k of [-1,1])for(let j=0;j<9;j++)drift(a,(rand()-.5)*L,k*D*.49,.52+rand()*.76,.075+rand()*.21,.42+rand()*.42);
    }else{
      if(i<2)a.scale.y=1.036;

      // Separate short and long freight units at the entry to the lane.
      let sections=i<2?[[i?5.485:5.345,i?1:0],[i?3.515:3.655,i?3:1]]:[[L,i%4]];
      let offset=-L/2;
      for(let [span,paintIndex] of sections){
        let unit=group(offset+span/2,0,0,a);offset+=span;
        let L=span-.028;
        for(let j=0;j<cargoTiers(i,h);j++){
          let p=group(0,j*2.75,0,unit),index=i===1&&j?paintIndex===1?3:1:paintIndex,coat=surfaces[index];
          let c=[0x42221f,0x213446,0x293d46,0x4a2624][index];
          cub(0,1.375,0,L,2.71,D,coat,p);
          if(i<2)for(let k of [-1,1]){
            for(let rib=0;rib<29;rib++){
              let u=L*(rib+.54)/29-L*.5;
              cub(u,1.39,k*(D*.5+.009),L*.009,2.5,.034,c,p)
            }
            cub(0,2.637,k*(D*.5+.041),L,.027,.025,black,p);
            for(let q of [-1,1])for(let t of [.135,2.6]){
              cub(q*(L*.5-.086),t,k*(D*.5+.047),.177,.19,.059,c,p);
              cub(q*(L*.5-.086),t,k*(D*.5+.078),.065,.079,.015,0x0d0d0f,p)
            }
          }
          for(let k of [-1,1]){
            cub(0,.099,D*k/2,L,.16,.09,c,p);cub(0,2.694,D*k/2,L,.102,.12,c,p);
            for(let q of [-1,1])cub(L*q/2,1.37,D*k/2,.117,2.74,.132,c,p);
            let end=group(L*k/2,0,0,p);end.rotation.y=k*PI/2;
            for(let q of [-1,1]){cub(0,1.365+q*1.28,.024,D,.139,.103,c,end);for(let f of [.166,.39]){
                cub(q*D*f,1.365,.095,.058,2.53,.057,metal,end);
                for(let l of [.28,1.06,2.34])cub(q*D*f,l,.13,.138,.083,.077,steel,end);
                cub(q*(D*f-.13),1.052,.185,.33,.053,.055,metal,end)}}
            cub(0,1.38,.042,.044,2.6,.03,black,end)
          }
        }
      }
    }
  }

  // Gameplay landmarks. High-alpine weather station or a loading dock.
  if(snow){
    const dome=scene.children.find(a=>a.geometry?.type==='IcosahedronGeometry');
    dome.position.set(-13.36,10.36,-27);dome.scale.setScalar(.802);
    dome.material=new T.MeshStandardMaterial({color:0xfdfdf9,emissive:0x766f66,flatShading:true});
    let net=new T.LineSegments(new T.WireframeGeometry(dome.geometry),new T.LineBasicMaterial({color:0x8b9db0,transparent:true,opacity:.52}));net.position.copy(dome.position);net.scale.setScalar(.804);scene.add(net);
    const top=group(-13.36,0,-27);top.scale.set(1.09,1,1.09);
    mesh(new T.CylinderGeometry(.93,1.11,7.41,14),metal,0,3.69,0,top);
    mesh(new T.CylinderGeometry(5.05,4.93,.27,20),steel,0,7.54,0,top);
    for(let i=0;i<8;i++){
      let p=group(0,0,0,top);p.rotation.y=i*PI/4;
      cub(0,3.78,3.53,.25,7.55,.25,steel,p);
      rod([0,1,3.53],[2.49,6.88,2.49],.092,steel,p);
      rod([0,6.88,3.53],[2.49,1,2.49],.092,steel,p);
      cub(0,8,4.97,.068,.92,.068,steel,p);
      for(let y of [7.99,8.44])rod([0,y,4.97],[3.51,y,3.51],.036,steel,p)
    }
    for(let j=0;j<19;j++){
      let x=3.35+j*.2,y=7.34-j*.204;
      cub(x,y,2.95,.216,.076,1.26,rail,top);
      cub(x,7.34-y,2.95,.216,.076,1.26,rail,top);
      if(j%3===0)for(let z of [2.34,3.56]){
        cub(x,y+.43,z,.039,.89,.04,steel,top);
        cub(x,7.78-y,z,.039,.89,.04,steel,top)
      }
    }
    for(let z of [2.34,3.56]){
      for(let y of [0,.46,.89]){
        rod([3.35,y+7.34,z],[7.05,y+3.59,z],.036,steel,top);
        rod([3.35,y,z],[7.05,y+3.66,z],.036,steel,top)
      }
      cub(7.1,1.79,z,.128,3.58,.128,steel,top)
    }
    const tower=group(18.79,0,-26);tower.scale.set(1.28,1.295,1.28);
    for(let j=0;j<11;j++)for(let k of [-1,1]){
      let tint=floor(j/2)%2?white:0xaa2521;
      for(let t of [-1,1]){
        cub(.99*k,.85+j*1.7,t*.99,.159,1.74,.159,tint,tower);
        rod([k,1.7*j,t],[k,1.7*j+1.7,-t],.059,tint,tower)
      }
      rod([-.99,1.7*j,k],[.99,1.7*j+1.7,k],.047,tint,tower);rod([.99,1.7*j,k],[-.99,1.7*j+1.7,k],.047,tint,tower);
      cub(0,1.7*j,k,2,.096,.09,tint,tower)
    }
    for(let k of [-1,1]){
      cub(2*k,17,0,3,.125,.15,steel,tower);cub(3*k,18,0,.18,4,.24,metal,tower);cub(3*k,18.6,0,.62,1,.43,white,tower);
      rod([0,16,0],[14*k,0,5],.027,black,tower);
      rod([.9*k,11,.9],[8*k,0,4],.024,black,tower);
      rod([.9*k,14,-.9],[11*k,0,-9],.028,steel,tower)
    }
    cub(0,18,0,.08,9,.08,steel,tower);flare(tower,0,22.5,0,.83,hot);

    // Procedural ridged terrain. A high frequency surface-normal test exposes rock on steep faces.
    // Polar height field. Break up the ridgelines with several scales of erosion.
    const geo=new T.PlaneGeometry(1,1,1152,148),pos=geo.attributes.position;
    const crests=[[-.82,23],[-.65,36],[-.58,37],[-.39,23],[-.27,13],[-.064,10],[.13,16],[.25,11],[.42,18],[.626,32],[.765,30]];
    for(let i=0;i<pos.count;i++){
      let angle=pos.getX(i)*TAU,d=29+(pos.getY(i)+.5)*138;
      let x=sin(angle)*d,z=19-cos(angle)*d;
      let h=abs(angle)>.93?19+7*sin(9*angle)+4*sin(angle*21):8;
      for(let [q,y] of crests)h=max(h,y-82*abs(angle-q));
      let n=fb((x+z*.6)/7,z/9),f=fb(x/3,z/4),ridge=1-abs(2*n-1);
      let peak=115+9*sin(8*angle)+5*cos(24*angle);
      let mass=clamp(1-abs(d-peak)/60,0,1);
      let gully=fb(83*angle+sin(.11*d+angle*7),.06*d);
      ridge+=.784*(gully-.5);
      let y=mass*(h+4.25*(ridge-.62)+3.18*(f-.5)+.83*sin(69*angle)+.57*sin(121*angle)+.42*sin(228*angle))+(noise(.14*x,z*.12)-.37)*3.7;
      pos.setXYZ(i,x,y*clamp((d-31)/34,0,1)-.55,z)
    }
    geo.computeVertexNormals();let norm=geo.attributes.normal,colors=[];
    for(let i=0;i<pos.count;i++){
      let up=abs(norm.getY(i)),n=fb(pos.getX(i)*.18,pos.getZ(i)*.19);
      let t=clamp((up-.711+(n-.48)*1.25)*7,0,1);
      let v=mix(.117+n*.18,1.043+n*.18,t);colors.push(v*.9,v*.961,v*1.037)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    let rock=tx(768,768,()=>pixels(768,768,(x,y)=>{let t=fb((x+12*noise(x/34,y/11))/27,y/12),v=clamp(235*t+123+(rand()-.5)*72,33,255);return [v,v+3,v+9]}));
    rock.wrapS=rock.wrapT=T.RepeatWrapping;rock.repeat.set(75,18);
    mesh(geo,new T.MeshStandardMaterial({vertexColors:true,map:rock,bumpMap:rock,bumpScale:.295,side:T.DoubleSide}),0,0,0);
  }else{
    for(let k of [-1,1]){
      let l=new T.PointLight(0xffd9aa,23,16);l.position.set(k*2.8,4.65,4.5);scene.add(l);
    }

    const hoist=paint(tx(512,128,()=>{
      box(0,0,512,128,lin(0,0,0,128,'#77552a','#edaf43','#cf8531','#d19232','#805632'));
      for(let j=0;j<320;j++)box(rand()*512,rand()*128,rand()*3,rand()*31,'#331a0a26');
      for(let x=0;x<512;x+=32)box(x,0,1.4,128,'#411b144b');
      grain(rand,512,128,5500,2)
    }),.021);
    hoist.emissiveMap=hoist.map;hoist.emissive.set(0x524516);
    for(let m=0;m<4;m++){
      let p=group([-3.46,56,-57,0][m],0,[-20,-28,-24,39][m]);p.rotation.y=m?(m===3?PI:PI*.5):-.272;
      for(let z of [-3.64,.3]){
        cub(0,16,z,15.31,1.04,.825,hoist,p);
        for(let y of [15.47,16.54])cub(0,y,z,15.54,.069,.965,0x614b2d,p);
        for(let k of [-1,1]){
          cub(k*7.11,8,z,.79,16,.841,hoist,p);
          cub(k*7.11,1.15,z,1.088,2.22,1.173,0x6c5736,p);
          stripe(k*7.11,.68,z+.595,1.09,.71,.055,p);
          if(z>0)cub(k*7.11,13.47,-1.64,.19,.22,3.94,hoist,p);
          for(let d of [-1,1])cub(k*7.11+d*.311,8,z+.431,.038,15,.039,0x91612b,p);
          if(z<0)continue;
          for(let d of [-1,1])cub(k*7.11+d*.371,8,z+.51,.041,15,.041,steel,p);
          for(let j=0;j<40;j++)cub(k*7.11,.78+j*.38,z+.515,.73,.037,.044,0x886f4d,p);
          for(let i=0;i<6;i++){
            let h=1.88+i*2.37,dir=i%2?1:-1;
            cub(k*7.61,h,-1.52,.732,.089,4.23,steel,p);
            rod([k*7.78,h+.8,-1.6-dir*1.77],[k*7.78,h+3.17,-1.6+dir*1.77],.042,hoist,p)
          }
        }
      }
      for(let x=-7.4;x<=7.6;x+=.764) cub(x,17,.72,.038,.891,.035,steel,p);
      for(let h of [16.956,17.409])cub(0,h,.72,15.11,.04,.041,steel,p);
      cub(3.74,16.933,-1.36,2.62,.85,4.92,0x66553c,p);
      for(let j=0;j<3;j++)cub(3.74,16.8+j*.126,1.11,1.87,.041,.056,black,p);
      cub(5.96,15.04,.32,1.18,.991,1.16,hoist,p);
      cub(5.96,15.123,.911,1.13,.612,.069,glazing,p);
      for(let x of [-5.55,-1.31,4.69]){
        cub(x,16,.723,1.192,.267,.035,metal,p);
        cub(x,15.41,.361,.26,.107,.29,lamp,p)
      }
      let load=group(3.32,9.79,-1.65,p);
      load.rotation.y=-.16;
      cub(0,0,0,2.69,2.76,6.34,surfaces[0],load);
      cub(0,1.482,0,2.5,.273,5.91,hoist,load);
      for(let k of [-1,1]){
        cub(0,0,k*3.178,2.678,2.714,.045,surfaces[3],load);
        for(let q of [-1,1]){
          cub(q*1.31,0,k*3.205,.071,2.75,.069,steel,load);
          for(let j=0;j<4;j++)cub(q*.642,j*.565-.846,k*3.227,1.233,.078,.074,0x763326,load);
          for(let u of [.289,1.01])cub(q*u,0,k*3.259,.043,2.63,.048,metal,load);
          cub(q*.84,1.776,k*1.975,.36,.442,.49,hoist,load);
          for(let r of [-1,1])rod([q*.84+r*.105,1.84,k*1.975],[q*.771+r*.267,6.311,k*1.93],.014,black,load)
        }
      }
    }

    // Distant quay cranes, rigging and gantry lights across the water.
    for(let [x,z,h] of [[21,-53,16],[14,-62,13],[34,-68,13],[-39,58,17]]){
      const p=group(x,0,z),truss=0x4e5054;p.scale.setScalar(h/16);
      for(let k of [-1,1]){
        cub(4*k,5.36,0,.64,10.73,.84,truss,p);
        rod([4*k,10.55,0],[0,15.87,0],.16,truss,p);
        for(let u of [6,9,12])rod([0,15.87,.1],[k*u,10.75,.1],.052,steel,p);
        cub(k*11.57,10.88,0,.277,.18,.33,lamp,p);flare(p,k*11.57,10.89,0,1.72,0xffce98)
      }
      cub(0,10.41,0,23.42,.56,1.416,truss,p);
      cub(0,8.43,0,.47,15.62,.75,truss,p);
      cub(0,5.74,0,9,.539,1.11,truss,p);
      for(let j=-4;j<=4;j++){cub(j*2.5,10.09,.61,.19,.121,.245,lamp,p);flare(p,j*2.5,9.99,.69,.71,0xffdfb6)}
    }
    for(let i=-8;i<9;i++)for(let k of [-1,1]){
      let num=i===-2?5:i===-1?4:1+floor(rand()*(abs(i)<2?1:3));
      for(let j=0;j<num;j++){
        let row=group(i*6.87,1.37+j*2.76,k*(31+rand()*.61));
        if(k<0&&i<0&&i>-4){
          for(let f of [-1,1]){
            let q=group(f*1.71,0,0,row);
            cub(0,0,0,3.38,2.721,5.3,surfaces[j===4?0:floor(rand()*4)],q);
            for(let l of [-1,1]){
              for(let t of [-1,1])cub(.828*l,1.289*t,2.69,1.642,.088,.08,steel,q);
              for(let u of [.289,1.37]){
                cub(l*u,0,2.74,.073,2.621,.052,metal,q);
                cub(l*u,.285,2.78,.29,.079,.081,steel,q)
              }
              for(let h of [-.84,-.29,.29,.84])cub(l*.843,h,2.671,1.64,.08,.096,rail,q)
            }
          }
        }else cub(0,0,0,6.84,2.73,4,surfaces[floor(rand()*4)],row)
      }
    }
    for(let [x,y,z,I,d] of [[-5,8,-23,86,20],[5,5,-10,168,21],[2.68,6.2,4,107,14],[13,6,-11,184,18]]){
      let L=new T.PointLight(0xffdfad,I,d);L.position.set(x,y,z);scene.add(L)
    }
    for(let j=0;j<14;j++){
      let x=5.2+j*1.65,z=-26+cos(j)*1.5;
      cub(x,3.1,z,.072,6.2,.07,steel);
      cub(x,6.11,z,.4,.196,.22,lamp);
      flare(scene,x,6.17,z+.12,1.26,0xffd994)
    }
    for(let [x,z,h] of [[-10.12,-8,13.82],[7,-17,12.5],[10,14,9],[-16,-18,13],[-11,19,13],[18,19,11]]){
      let p=group(x,0,z);cub(0,h/2,0,.119,h,.109,steel,p);
      for(let k of [-1,1]){cub(k*.355,h/2,0,.066,h,.066,steel,p);
        for(let j=0;j<h;j++)rod([-.4*k,j,0],[k*.4,j+1,0],.027,steel,p)}
      cub(0,h-.37,0,1.78,.148,.748,black,p);
      for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
        const x=i*.351,y=h+j*.351-.152-.076*i*i;
        cub(x,y,.02,.339,.318,.418,steel,p);
        egg(x,y,.241,.131,.129,.054,lit(0xfff3dd),p);flare(p,x,y,.321,.61,0xffdfad)
      }
      flare(p,0,h,.51,3.67,0xffcf94);
      let l=new T.PointLight(0xffdcac,47,21);l.position.set(x*.71,h-1.77,z+1.22);scene.add(l)
    }
    for(let k of [-1,1]){
      const ochre=0xc7922c;
      cub(3.06*k,.008,0,.103,.01,43.6,ochre);
      for(let j=0;j<32;j++){cub(3.48*k,.009,-21+1.38*j,.202,.009,1.118,ochre).rotation.y=k*.92}
      for(let j=0;j<24;j++)cub(13*k,.008,-21+1.85*j,.07,.012,.88,white)
    }
    for(let j=0;j<3;j++){
      let a=beacons[j].a;
      let m=new T.MeshBasicMaterial({map:tx(256,256,()=>label('ABC'[j],128,217,240,'#a7ffff','center')),transparent:true,depthWrite:false});
      panel(0,.025,0,3.59,4.56,m,a).rotation.x=-PI/2;
      mesh(new T.CylinderGeometry(4.64,4.64,.38,96,1,true),new T.MeshBasicMaterial({map:tx(8,64,()=>box(0,0,8,64,lin(0,0,0,64,'#22edff00','#22edff0a','#22edff22','#22edff32'))),side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),0,.20,0,a);
      let trace=mesh(new T.RingGeometry(4.16,4.191,128),new T.MeshBasicMaterial({color:0xb2fbff,transparent:true,opacity:.69,depthWrite:false}),0,.021,0,a);
      trace.rotation.x=-PI/2;
      let glowMap=tx(256,256,()=>box(0,0,256,256,rad(128,128,128,'#0c9aba03','#0ccafa0a','#35ecef08','#21cff917','#55faff51','#2db8eb00')));
      panel(0,.019,0,11.56,11.56,new T.MeshBasicMaterial({map:glowMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),a).rotation.x=-PI/2;
      let l=new T.PointLight(cold,4.49,8);a.add(l);l.position.y=1
    }
  }
  if(snow)beacons.forEach(({circle,a},i)=>{
    a.clear();a.rotation.y=.435;
    circle.material=new T.MeshBasicMaterial({color:0xffc568,transparent:true,opacity:.33,depthWrite:false});
    const caseMat=new T.MeshStandardMaterial({color:0x545b62,bumpMap:field,bumpScale:.016,roughness:.51});
    const brass=new T.MeshStandardMaterial({color:0xe0b66d,metalness:.23,roughness:.41});

    const plaque=paint(tx(256,128,()=>{
      box(0,0,256,128,'#262a31');label(i===3?'HQ':'0'+(i+1),128,106,117,'#fffbef','center','Arial',600);
      grain(rand,256,128,900,2)
    }));
    plaque.emissiveMap=plaque.map;plaque.emissive.set(0xb5ad9c);
    rounded(a,0,.51,0,1.91,1.02,1.04,.104,caseMat);
    rounded(a,0,1.008,0,1.935,.226,1.067,.098,caseMat);
    rounded(a,0,.894,0,1.948,.073,1.077,.035,brass);
    for(let d of [-1,1]){
      rounded(a,d*.644,.555,0,.166,1.132,1.127,.067,black);
      rounded(a,d*.644,.575,0,.073,1.137,1.143,.033,brass);
      cub(0,.531,d*.528,.968,.57,.023,brass,a);
      cub(0,.531,d*.548,.897,.518,.027,caseMat,a);
      let plate=panel(0,.54,d*.565,.737,.38,plaque,a);plate.rotation.y=d===1?0:PI;
      cub(.953*d,.563,0,.054,.366,.489,brass,a);
      cub(.976*d,.563,0,.041,.278,.403,black,a);
      cub(0,.911,.553*d,.435,.129,.05,brass,a);
      for(let k of [-1,1]){
        cub(k*.643,.768,d*.575,.149,.248,.059,metal,a);
        cub(k*.643,.768,d*.609,.089,.149,.025,steel,a);
        cub(k*.643,.735,d*.628,.033,.042,.008,black,a);
        rounded(a,d*.848,.451,k*.429,.243,.842,.233,.072,steel);
      }
    }
    blob(a,3.36,2.52)
  });

  // Place contact detail and wayfinding in the world. Nothing here is screen-fixed.
  const shadowMat=new T.MeshBasicMaterial({map:tx(128,64,()=>box(0,0,128,64,lin(0,0,0,64,'#020613cb','#06092432','#06092400'))),transparent:true,depthWrite:false});
  if(!snow)for(let [j,o] of walls.slice(0,12).entries()){
    let {x,z,w,d,h}=o;
    for(let k of [-1,1]){
      let L=max(w,d),D=min(w,d);
      let p=group(x,0,z);p.rotation.y=(d>w?PI/2:0)+(k<0?PI:0);
      let face=group(0,0,D*.5,p);
      panel(0,.012,.475,L,.95,shadowMat,face).rotation.x=-PI/2;
      for(let u of [-1,1])for(let layer=0;layer<cargoTiers(j,h);layer++){
        cub(u*(L*.5-.32),layer*2.75+2.22,.036,.24,.23,.025,warnings,face);
        cub(u*(L*.5-.275),layer*2.75+1.88,.03,.156,.27,.035,perimeter,face);
        for(let f=0;f<3;f++)cub(u*(L*.5-.264),layer*2.75+1.944-.064*f,.061,.129,.019,.014,white,face)
      }
      if(j<2){
        let tr=group(0,.018,.32,face);
        for(let q of [-1,1])cub(0,0,q*.092,L,.008,.022,0x667075,tr);
        cub(0,-.01,0,L,.009,.18,black,tr);
        for(let q=0;q<80;q++)cub(L*(q/80-.495),.003,0,.033,.012,.16,steel,tr)
      }
    }
  }

  // Batch stationary architecture to keep the number of calls down.
  let buckets=new Map();scene.updateMatrixWorld(true);
  scene.traverse(o=>{
    if(!o.isMesh||o===floorPlane||o===skyMesh||o.material.transparent||!o.visible)return;
    o.receiveShadow=true;
    let dyn=false;for(let p=o;p;p=p.parent)if(runners.some(x=>x.a===p)||beacons.some(x=>x.a===p||x.circle===p))dyn=true;
    if(dyn){o.castShadow=true;return}
    if(o.geometry!==cube&&(o.geometry.type!=='CylinderGeometry'||o.geometry.parameters.radialSegments!==8))return;
    let key=(o.geometry===cube?'c':'r')+o.material.uuid;if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(o)
  });
  for(let [key,list] of buckets){let pipe=key.startsWith('r'),inst=new T.InstancedMesh(pipe?new T.CylinderGeometry(1,1,1,7):cube,list[0].material,list.length);
    list.forEach((o,i)=>{let m=o.matrixWorld.clone(),a=o.geometry.parameters;if(pipe)m.scale(vec(a.radiusTop,a.height,a.radiusTop));inst.setMatrixAt(i,m);o.removeFromParent()});
    inst.receiveShadow=inst.castShadow=true;scene.add(inst)}
  racingTeam(tx,blob);

  // Foreground equipment.
  const palms=[],kit=group(0,0,0,cam);
  scene.add(cam);

  const hide=!snow&&tx(512,256,()=>{
    pixels(512,256,(i,j)=>{
      let n=fb(i*.17,j*.14),s=clamp(168+n*78+rand()*32,0,255);
      return [s,s,s]
    });
    for(let i=0;i<8300;i++)oval(rand()*512,rand()*256,rand()*1.6,.69,'#1914164c',rand()*PI)
  });

  function textile(c,roughness,metalness=0){
    let m=new T.MeshStandardMaterial({color:c,map:hide,bumpMap:hide,bumpScale:.0014,roughness,metalness,side:T.DoubleSide});
    m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=1.-abs(dot(normal,normalize(vViewPosition)));
      float softbox=max(0.,dot(normal,normalize(vec3(-.54,.72,.34))));
      outgoingLight+=pow(edge,3.)*vec3(.039,.053,.071)+pow(softbox,6.)*vec3(.036,.029,.022);
      #include <opaque_fragment>`)};
    return m
  }

  function stitch(p,points,r,m){
    let line=new T.CatmullRomCurve3(points.map(pt=>vec(...pt)));
    return mesh(new T.TubeGeometry(line,16,r,6),m,0,0,0,p)
  }

  function gloveLoft(rows,m,p,seg=18){
    let pts=[],uvs=[],idx=[],k=seg+1;
    for(let i=0;i<rows.length;i++){
      let [z,rx,ry,ox=0,oy=0]=rows[i];
      for(let j=0;j<=seg;j++){
        let a=j*TAU/seg;pts.push(ox+rx*cos(a),oy+ry*sin(a),z);uvs.push(j/seg,i/(rows.length-1));
        let f=i*k+j;if(i&&j)idx.push(f-k-1,f-k,f,f-k-1,f,f-1);
      }
    }
    let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(idx);geo.computeVertexNormals();
    m.side=T.DoubleSide;return mesh(geo,m,0,0,0,p);
  }
  if(!snow){
    const leather=textile(0x232934,.49),rubber=textile(0x151c25,.467,.14),teal=textile(0x079cc3,.471);
    const cuffMat=textile(0x192735,.492),cord=textile(0x101519,.72),piping=textile(0x565858,.615);
    for(let d of [-1,1]){
      let hand=group(0,0,0,kit);palms.push(hand);

      // The two gloves share the same local anatomy, thumb on the positive X side.
      hand.scale.x=-d;
      let folds=[];
      for(let i=0;i<29;i++){
        let t=i/28,z=.206-.131*t,crease=.0059*sin(i*1.13)*sin(PI*t),r=.056-.012*t+crease;
        folds.push([z,r,r*.88,.002*sin(i*.79),.002*cos(i*.97)])
      }
      gloveLoft(folds,cuffMat,hand,30);
      stitch(hand,folds.map(([z,x,y,dx,dy])=>[x*.449+dx,dy+y*.839,z]),.0092,teal);
      stitch(hand,folds.map(([z,x,y,dx,dy])=>[x*.135+dx,dy+y*.981,z]),.0019,piping);
      for(let j of [-1,1])stitch(hand,folds.map(([z,x,y,dx,dy])=>[x*.52*j+dx,dy+y*.854,z]),.0016,rubber);
      gloveLoft([[.085,.044,.039],[.081,.049,.043],[.076,.049,.045],[.059,.048,.042],[.054,.047,.04],[.049,.043,.035]],rubber,hand,26);
      for(let z of [.06,.078]){
        gloveLoft([[z+.0013,.049,.043],[z,.0496,.0445],[z-.001,.049,.043]],cord,hand,28)
      }
      gloveLoft([[.056,.042,.036],[.043,.041,.032],[.032,.043,.031],[.019,.045,.029],[.009,.044,.028],[0,.046,.028],[-.018,.046,.024],[-.036,.044,.021],[-.044,.041,.015],[-.049,.029,.009],[-.05,.001,.001]],leather,hand,32);
      for(let k=0;k<14;k++){
        let z=.014+.0023*k;
        stitch(hand,[[-.037,.015,z],[-.022,.026,z],[0,.029+.00012*k,z],[.023,.025,z],[.037,.014,z]],.00081,cord)
      }
      egg(.017,.029,.043,.014,.0041,.016,teal,hand).rotation.z=-.33;
      stitch(hand,[[.013,.043,.078],[.022,.039,.078],[.032,.032,.078],[.041,.023,.078]],.00163,teal);
      gloveLoft([[.011,.028,.005,0,.024],[.006,.036,.008,0,.024],[-.006,.04,.009,0,.024],[-.026,.041,.009,0,.019],[-.038,.032,.006,0,.018],[-.04,.019,.002,0,.016]],rubber,hand,26);
      for(let k of [-1,1]){
        stitch(hand,[[k*.037,.016,.044],[k*.041,.014,.012],[k*.044,.007,-.015],[k*.039,.006,-.038]],.0014,cord);
        stitch(hand,[[k*.008,.032,.008],[k*.031,.027,.005],[k*.04,.022,-.015],[k*.038,.022,-.028]],.00072,piping)
      }

      // Independent phalanges, knuckle cups and curved seams.
      for(let j=0;j<4;j++){
        let x=(1.5-j)*.0217,len=[.094,.101,.094,.077][j],z=-.036+.0016*j*j,curve=[.017,.044,.058,.062][j];
        let fg=group(x,.005-.001*j,z,hand);
        fg.rotation.y=(j-1.6)*.102;
        let segments=[];
        for(let k=0;k<17;k++){
          let u=k/16,v=1-u*.215+.049*cos(u*5*PI);
          if(k>13)v*=sqrt(1-pow((k-13)/3.01,2));
          segments.push([-len*(u-.15*u*u),.0115*v,.012*v,0,.011*sin(PI*u)-curve*u*u])
        }
        gloveLoft(segments,leather,fg,16);
        for(let k of [6,12]){
          let [z,rx,ry,ox,y]=segments[k];
          stitch(fg,[[-rx*.92,y+ry*.46,z],[0,y+ry,z],[rx*.92,y+ry*.46,z]],.00074,cord)
        }
        egg(0,.017,.009,.0111,.0069,.018,rubber,fg);
        egg(0,.017,-.021,.0087,.0033,.0136,rubber,fg);
        stitch(fg,segments.slice(0,14).map(([z,x,h,a,y])=>[x*.806,y+h*.58,z]),.00063,cord)
      }
      const thumb=group(.028,-.003,.011,hand);
      thumb.rotation.y=-.846;
      egg(.005,-.003,-.008,.024,.021,.032,leather,thumb);
      stitch(hand,[[.017,.038,.058],[.028,.033,.058],[.036,.024,.058],[.043,.01,.058]],.00166,teal);
      gloveLoft([[.018,.013,.011],[.006,.022,.019],[-.01,.024,.02,0,-.005],[-.027,.019,.017,.001,-.007],[-.043,.015,.015,0,-.009],[-.056,.014,.015,-.003,-.007],[-.069,.014,.014,-.01,-.004],[-.077,.011,.012,-.015,0],[-.082,.007,.008,-.018,.002],[-.084,.001,.001,-.02,.003]],leather,thumb,22);
      stitch(thumb,[[.009,.017,.006],[.018,.008,-.015],[.013,.003,-.042],[.002,.006,-.067],[-.009,.01,-.078]],.0011,cord);
    }
  }

  function sway(s){
    const motion=min(1,hypot(s.vx,s.vz)/6);
    palms.forEach((h,j)=>{
      let d=j?1:-1,m=d*sin(s.distance*1.74)*motion;
      h.position.set(d*(.236+.014*m),-.165+.019*m+.003*sin(s.time*3+j)+.006*s.height,-.401-.021*m);
      h.rotation.set(.352-.096*m,d*.51,d*.535+.047*m,'YXZ')
    })
  }
  const flakes=new T.BufferGeometry(),pts=new Float32Array((snow?1450:860)*3);
  for(let i=0;i<pts.length;i+=3){pts[i]=rand()*48-24;pts[i+1]=rand()*12;pts[i+2]=rand()*48-24}
  flakes.setAttribute('position',new T.BufferAttribute(pts,3));let dust=new T.Points(flakes,new T.PointsMaterial({color:0xe2f6ff,transparent:true,opacity:snow?.58:.31,map:bulb,alphaTest:.022,size:snow?.039:.03,depthWrite:false}));scene.add(dust);

  // Particles follow the feet, with a short trail in the runner's wake.
  const sprayN=runners.length*40,sprayGeo=new T.BufferGeometry(),sprayPts=new Float32Array(sprayN*3);
  sprayGeo.setAttribute('position',new T.BufferAttribute(sprayPts,3));
  const sprayMat=new T.PointsMaterial({color:snow?0xf2f8ff:0xbce8ff,map:bulb,transparent:true,opacity:snow?.55:.48,size:snow?.192:.067,depthWrite:false,blending:T.AdditiveBlending});
  const spray=new T.Points(sprayGeo,sprayMat);scene.add(spray);
  const skyTint=skyMesh.material.color;
  const points=[];scene.traverse(item=>{if(item.isPointLight)points.push([item,item.intensity])});
  if(snow)for(let w of [walls[0],walls[1],walls[6],walls[7]]){
    const beacon=new T.PointLight(0xff993c,0,7);beacon.position.set(w.x+(w.x<0?1:-1)*(w.w/2+1.26),2.68,w.z);scene.add(beacon);points.push([beacon,0])
  }
  const shade=(v,original,target)=>v.set(original).lerp(new T.Color(target),weather);
  let lastWeather=-1;
  return s=>{
    cam.rotation.x=s.pitch+(snow?.049:.089);cam.updateMatrixWorld();
    if(lastWeather!==weather){
      lastWeather=weather;
      shade(skyTint,0xffffff,snow?0x15346c:0xffcc99);
      shade(scene.fog.color,snow?0xc4d8eb:0x99a9b5,snow?0x203761:0xf4b181);
      scene.fog.density=snow?mix(.0077,.021,weather):mix(.0104,.023,weather);
      sun.intensity=snow?mix(2.76,.58,weather):mix(1.92,4.32,weather);
      shade(sun.color,snow?0xfff9f1:0xffe4b8,snow?0x86bcff:0xffb263);
      hemi.intensity=snow?mix(1.81,.42,weather):mix(1.044,1.76,weather);
      shade(hemi.color,snow?0xbcd7ff:0xcedff6,snow?0x86a9ff:0xffd4ac);
      if(snow)reflectedSun.intensity=1.24*(1-weather);
      if(!snow){sun.position.set(mix(-18,14,weather),mix(19,11,weather),-22);skyMesh.material.color.multiplyScalar(1+weather*2.5)}
      for(let [l,i] of points)l.intensity=i?i*mix(1,snow?1.55:.48,weather):weather*28;
    }
    runners.forEach((o,ri)=>{
      o.pose(s);
      for(let k=0;k<40;k++){
        const p=(ri*40+k)*3,cyc=mod(s.time*2.6+k*.37+ri*.9,1);
        const ang=k*2.399+o.heading,spread=.05+cyc*.326;
        const trail=.095+cyc*.575;
        sprayPts[p]=o.x+sin(ang)*spread+sin(o.heading)*trail;
        sprayPts[p+1]=max(.02,.04+sin(cyc*PI)*(snow?.20:.142)*(.49+.47*sin(k*1.618)));
        sprayPts[p+2]=o.z+cos(ang)*spread+cos(o.heading)*trail;
      }
    });
    sprayGeo.attributes.position.needsUpdate=true;
    sprayMat.opacity=(snow?.405:.33*(1-weather*.6))*(s.time>0.01?1:.45);
    if(!snow)beacons.forEach(({a},i)=>{a.visible=s.site===i});
    dust.position.x=sin(s.time*.41)*1.9;for(let i=1;i<pts.length;i+=3)pts[i]=mod(17.71*i-s.time*(snow?1.24:8.3),12);flakes.attributes.position.needsUpdate=true;
    dust.material.opacity=snow?.69:.39*(1-weather);
    r.shadowMap.needsUpdate=true;
    skyMesh.position.set(s.x,-2,s.z);kit.visible=false;reflect();sway(s);kit.visible=!snow
  }
}
