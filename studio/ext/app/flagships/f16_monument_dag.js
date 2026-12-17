'use strict';
// The hanging courts. All distances in the plan are measured in paving stones.
(() => {
  const {cv,W,H} = window.DAGApp, T = window.THREE, audio = window.DAGAudio;
  const pi = Math.PI, tau = pi*2, V = T.Vector3;
  const clamp = x => Math.max(0, Math.min(1,x));
  const ease = x => x*x*(3-2*x);
  let seed = 52741;
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296);
  const renderer = new T.WebGLRenderer({canvas:cv, antialias:true, preserveDrawingBuffer:true});
  renderer.setSize(W,H,false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const half = 378 / Math.sqrt(3200), side = half*W/H;
  const camera = new T.OrthographicCamera(-side,side,half,-half,.1,90);
  function group(parent,x=0,y=0,z=0) {
    const g = new T.Group();
    g.position.set(x,y,z);
    parent.add(g);
    return g;
  }
  const court = group(scene), fixed = group(court);
  court.scale.y = 50/Math.sqrt(2400);
  const hemi = new T.HemisphereLight(0xfff3ef,0x979cc7,1.91);
  const sun = new T.DirectionalLight(0xfff7e7,1.87);
  sun.position.set(-10.6,14,7.51);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:40});
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias = .014;
  sun.shadow.bias = -.00015;
  scene.add(sun,hemi);
  const clock = {value:0}, night = {value:0};
  const noise = new T.DataTexture(Uint8Array.from({length:256*256},()=>random()*256),
    256,256,T.RedFormat);
  noise.minFilter = noise.magFilter = T.LinearFilter;
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.needsUpdate = true;
  const uniforms = {tm:clock, dark:night, nmap:{value:noise}};
  const common = `
    uniform float tm,dark;
    uniform sampler2D nmap;
    float noise2(vec2 p){return texture2D(nmap,p/256.).r;}
    float fbm(vec2 p){
      mat2 m=mat2(1.65,-1.27,1.27,1.65);
      return .53*noise2(p)+.26*noise2(m*p)+.135*noise2(m*m*p)+.075*noise2(m*m*m*p);
    }
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float grain(){return (hash(gl_FragCoord.xy)-.5)*.014;}
  `;
  // Two depths of drifting vapour with a warm scattering lobe under the falls.
  function atmosphere(front){
    const m = new T.ShaderMaterial({
      uniforms,transparent:front,depthWrite:false,depthTest:false,
      vertexShader:`varying vec2 tex;
        void main(){tex=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: common + `
        varying vec2 tex;
        float puff(vec2 p,vec2 center,vec2 radius,float cloud){
          float d=length((p-center)/radius);
          return 1.-smoothstep(.35,1.45,d+(.5-cloud)*1.42);
        }
        void main(){
          vec2 p=tex;
          float x=p.x,y=p.y;
          vec2 st=vec2(1.78*x,y);
          vec2 wind=st+vec2(tm*.005,0.);
          float cloud=fbm(wind*10.+fbm(wind*6.));
          ` + (front ? `
          float veil=puff(p,vec2(.232,.853),vec2(.092,.104),cloud)
                    +puff(p,vec2(.696,.952),vec2(.033,.054),cloud)
                    +puff(p,vec2(.626,1.108),vec2(.035,.108),cloud);
          vec3 c=mix(vec3(1.,.955,.854),vec3(1.,.856,.772),x);
          gl_FragColor=vec4(mix(c,vec3(.29,.335,.556),dark),min(.946,veil*.9));
          ` : `
          float dusk=smoothstep(.144,1.017,y-.044*x+.02);
          vec3 high=mix(vec3(.793,.633,.585),vec3(.338,.397,.521),smoothstep(-.054,.833,x-.426*y));
          vec3 low=mix(vec3(.983,.858,.704),vec3(.881,.688,.646),smoothstep(.1,.92,x));
          vec3 c=mix(high,low,dusk);
          c+=vec3(.012,.025,.031)*exp(-pow(abs(x-.38)*2.,2.0))*exp(-pow(abs(y-.16)*7.,2.));
          c+=vec3(.051,.03,.022)*exp(-pow(abs(y-.476+.02*x)*3.91,2.));
          c+=vec3(.023,.021,.017)*smoothstep(.6,.775,y)*(1.-smoothstep(.8,1.,y))*(1.-x);
          c-=vec3(.026,.019,.006)*smoothstep(.58,.94,x)*exp(-pow(abs(y-.557)*4.05,2.));
          float beam=x-.5*y+.006*sin(3.*y+tm*.21);
          float ray=.119*exp(-pow(abs(beam-.007)*9.3,2.))-.079*exp(-y*19.)*exp(-12.*x)
             -.049*exp(-pow(abs(beam-.106)*55.,2.))+.035*exp(-pow(abs(beam-.067)*58.,2.))
             +.058*exp(-pow(abs(beam-.151)*36.,2.))
             +.061*exp(-pow(abs(beam-.206)*44.,2.))-.028*exp(-pow(abs(beam-.245)*52.,2.));
          c+=vec3(.79,.94,.716)*ray*(1.-smoothstep(.0,.52,y));
          vec3 blue=mix(vec3(.031,.052,.153),vec3(.293,.351,.557),smoothstep(.05,1.2,y+.22*(1.-x)));
          vec2 grid=st*36.;
          float s=hash(floor(grid));
          float star=1.-smoothstep(.0,.052,length(fract(grid)-.5));
          blue+=step(.76,s)*star*(.65+.28*sin(tm*2.+s*100.))*(1.-y);
          c=mix(c,blue,dark);
          float a=puff(p,vec2(.209,.689),vec2(.126,.146),cloud)
                 +puff(p,vec2(.411,.625),vec2(.119,.135),cloud)
                 +puff(p,vec2(.748,.606),vec2(.095,.104),cloud)
                 +puff(p,vec2(.79,.799),vec2(.086,.099),cloud);
          c=mix(c,mix(vec3(1.,.945,.86),vec3(.362,.379,.611),dark),min(1.,a)*(.254+.56*cloud));
          gl_FragColor=vec4(c+grain(),1.);
          `)+`
        }`
    });
    const sky = new T.Mesh(new T.PlaneGeometry(2,2),m);
    sky.frustumCulled=false;
    sky.renderOrder=front?10:-100;
    scene.add(sky);
  }
  atmosphere(false);
  atmosphere(true);

  const rose=0xffb095, clay=0xdb9789, terracotta=0xe9a092, mint=0x80aca9,
        sea=0x64969e, ivory=0xfff4df, sand=0xe6d0b6, buff=0xe9b79b, umber=0x654555;
  const stone = new T.MeshLambertMaterial({vertexColors:true});
  stone.onBeforeCompile = sh => {
    Object.assign(sh.uniforms,uniforms);
    const vary='varying vec3 wp; varying vec3 wn; varying vec3 trim;\n';
    sh.vertexShader = 'attribute vec3 carving;'+vary+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      wp=(modelMatrix*vec4(position,1.)).xyz;
      wn=normalize(mat3(modelMatrix)*normal);
      trim=carving;`);
    sh.fragmentShader = vary+common+sh.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vec2(wp.x+wp.z,wp.y);
      float fleck=fbm(p*3.1);
      outgoingLight*=.93+.123*fleck;
      outgoingLight*=mix(vec3(1.),vec3(.964,.981,1.024),step(abs(wn.y),.3));
      if(wn.y>.8) outgoingLight*=vec3(1.,1.007,1.015);
      if(trim.z>0.){
        vec2 edge=min(vUv,1.-vUv)*trim.xy;
        float d=min(edge.x,edge.y);
        outgoingLight*=1.-.4*(1.-smoothstep(.0,.016,d))+.071*(1.-smoothstep(.0,.037,d));
        if(trim.z>2.5 && abs(wn.y)<.01){
          vec2 motif=vec2(fract(vUv.x*floor(trim.x*4.8))-.5,(vUv.y-.48)*1.58);
          float line=abs(length(motif)-.364);
          outgoingLight*=1.-.26*(1.-smoothstep(.014,.09,line))
                         +.22*(1.-smoothstep(.032,.15,length(motif)));
        }
        if(wn.y>.9 && trim.z>1.5){
          vec2 marble=wp.xz*vec2(1.7,2.9);
          float vein=abs(fract(.49*marble.x+marble.y*.27+fbm(marble)*.72)-.5);
          outgoingLight*=1.-.161*(1.-smoothstep(.0,.04,vein));
        }
        if(abs(wn.y)<.01 && trim.z<1.5 && trim.y>.62){
          vec2 brick=p*vec2(.92,1.85);
          brick.x+=floor(brick.y)*.5;
          vec2 b=fract(brick);
          float cut=min(min(b.x,1.-b.x),min(b.y,1.-b.y)*.5);
          float r=hash(floor(brick));
          outgoingLight*=1.+(r-.5)*.084-.227*step(.672,r)*(1.-smoothstep(.0,.022,cut));
        }
      }
      #include <opaque_fragment>
    `).replace('#include <colorspace_fragment>',`
      #include <colorspace_fragment>
      float haze=smoothstep(3.57,6.414,-wp.y);
      float sideMist=smoothstep(3.32,5.43,-wp.y)*smoothstep(2.9,7.79,abs(wp.x-wp.z));
      haze=max(haze,sideMist*.799);
      float warmBounce=smoothstep(-2.,4.,wp.z-wp.x)*max(0.,wn.z);
      gl_FragColor.rgb+=vec3(.022,.023,.011)*warmBounce*(1.-dark);
      gl_FragColor.rgb*=1.-.037*smoothstep(.4,5.3,-wp.z-wp.x)*(1.-abs(wn.y));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(.957,.792,.685),vec3(.288,.337,.558),dark),haze)+grain();
    `);
  };
  stone.defines = {USE_UV:1};
  // Static relief and columns share a single draw call. Moving parts have their own local batches.
  const batches = new Map();
  function carve(parent,g,x,y,z,col,rot=0,kind=0){
    if(rot) g.rotateY(rot);
    g.translate(x,y,z);
    const a=g.attributes, v=a.position, c=new T.Color(col);
    const t=new Float32Array(v.count*3), rgb=new Float32Array(t.length);
    for(let i=0;i<v.count;i++){
      rgb.set([c.r,c.g,c.b],i*3);
      if(kind){
        const {width:w,height:h,depth:d}=g.parameters;
        const face=Math.floor(i/8);
        t.set([face===0?d:w,face===1?d:h,kind],i*3);
      }
    }
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    g.setAttribute('carving',new T.BufferAttribute(t,3));
    if(!batches.has(parent)) batches.set(parent,[]);
    batches.get(parent).push(g.index?g.toNonIndexed():g);
  }
  function bake(){
    for(const [parent,pieces] of batches){
      const g = new T.BufferGeometry();
      for(const attr of ['position','normal','color','uv','carving']){
        const data=pieces.map(p=>p.attributes[attr].array);
        const array=new Float32Array(data.reduce((s,a)=>s+a.length,0));
        let i=0;
        for(const a of data){array.set(a,i);i+=a.length;}
        g.setAttribute(attr,new T.BufferAttribute(array,attr==='uv'?2:3));
      }
      mesh(parent,g,stone);
    }
    batches.clear();
  }
  function mesh(parent,g,m,x=0,y=0,z=0,shadow=true){
    const o=new T.Mesh(g,m);
    o.castShadow=o.receiveShadow=shadow;
    parent.add(o);
    o.position.set(x,y,z);
    return o;
  }
  function box(x,y,z,w,h,d,col=rose,parent=fixed,kind=1){
    carve(parent,new T.BoxGeometry(w,h,d),x,y,z,col,0,kind);
  }
  function slab(x0,x1,z0,z1,base,top,col=rose,parent=fixed){
    box((x0+x1)/2,(base+top)/2,(z0+z1)/2,x1-x0,top-base,z1-z0,col,parent);
  }
  function pave(x0,x1,z0,z1,y,nx=1,nz=1,col=ivory,parent=fixed,h=.132){
    const w=(x1-x0)/nx,d=(z1-z0)/nz;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
      box(x0+w*(i+.5),y-h/2,z0+d*(j+.5),w,h,d,new T.Color(col).multiplyScalar(.969+.055*random()),parent,2);
  }
  // Vault spandrels extruded along the wall's thickness, with true curved reveals.
  function profile(shape,c,z,depth,col,alongZ=false,parent=fixed){
    const g=new T.ExtrudeGeometry(shape,{depth,curveSegments:14,bevelEnabled:false});
    g.translate(0,0,-depth/2);
    if(alongZ) carve(parent,g,z,0,c,col,-pi/2);
    else carve(parent,g,c,0,z,col);
  }
  function arch(c,z,w,d,base,peak,top,col,alongZ=false,r=w*.41,parent=fixed){
    const s=new T.Shape();
    s.moveTo(-w/2,base);
    s.lineTo(-r,base);
    s.lineTo(-r,peak-r);
    s.absarc(0,peak-r,r,pi,0,true);
    s.lineTo(r,base);
    s.lineTo(w/2,base);
    s.lineTo(w/2,top);
    s.lineTo(-w/2,top);
    s.closePath();
    profile(s,c,z,d,col,alongZ,parent);
  }
  function archTrim(x,z,y,peak,r,w,col,side=false){
    const s=new T.Shape(), h=peak-r;
    s.moveTo(-r,y);s.lineTo(-r,h);s.absarc(0,h,r,pi,0,true);
    s.lineTo(r,y);s.lineTo(r+w,y);s.lineTo(r+w,h);
    s.absarc(0,h,r+w,0,pi,false);
    s.lineTo(-r-w,y);s.closePath();
    profile(s,x,z,.067,col,side);
  }
  function stairs(x,z,dx,dz,width,y0,y1,n,base,col){
    const rise=(y1-y0)/n, w=Math.abs(dx)/n||width, d=Math.abs(dz)/n||width;
    for(let i=0;i<n;i++){
      const u=(i+.5)/n,cx=x+dx*u,cz=z+dz*u,top=y0+(i+1)*rise;
      box(cx,(top+base-.076)/2,cz,w,top-base-.076,d,col,fixed,0);
      box(cx,top-.039,cz,w+(dx?.012:0),.078,d+(dz?.012:0),0xfff6e2,fixed,0);
    }
  }
  function cornice(x,z,y,w,d,col=buff){
    box(x,y-.19,z,w,.32,d,col,fixed,3);
    box(x,y-.355,z,w+.042,.048,d+.042,sand);
    box(x,y-.044,z,w+.062,.088,d+.062,sand);
  }
  function pier(x,z,y,w,d,col){
    const h=z>5?.52:z<0?2.27:3.12;
    box(x,y-h/2,z,w,h,d,col);
    box(x,y-.05,z,w+.085,.1,d+.085,buff);
    box(x,y-.14,z,w+.04,.075,d+.04,sand);
  }

  // Outer viaduct and the two staircases framing the lower landing.
  const low=-2.32, west=-1.198, east=-.974;
  pave(3.45,4.3,-2.26,4.3,low,1,8);
  slab(3.45,4.3,3.306,4.3,low-.93,low-.132,terracotta);
  const viaduct=new T.Shape();
  viaduct.moveTo(-2.2,low-.132).lineTo(-2.2,low-.94);
  viaduct.lineTo(-1.52,low-1.27);
  for(const z of [.056,2.22]){
    viaduct.lineTo(z-.744,low-1.27);
    viaduct.absarc(z,low-1.27,.744,pi,0,true);
    pier(3.875,z-1.082,low-1.266,.8,.674,terracotta);
  }
  viaduct.lineTo(3.306,low-.93).lineTo(3.306,low-.132);
  profile(viaduct,0,3.875,.85,terracotta,true);
  slab(3.45,4.3,-4.28,-2.2,-3.28,low-.132,rose);
  pier(3.875,-3.6,-3.27,.85,.9,sea);
  stairs(3.875,-2.26,0,-1.19,.85,low+.036,east,11,low-.15,sand);
  pave(3.45,4.3,-4.28,-3.45,east);
  slab(3.45,4.3,-4.28,-3.45,low-.16,east-.132,sand);
  pave(1.45,3.45,3.45,4.3,low,2);
  slab(1.45,3.45,3.45,4.3,low-.93,low-.132,rose);
  pave(1.45,2.28,4.3,5.88,low,1,2);
  slab(1.45,2.28,4.3,5.88,low-.93,low-.132,rose);
  slab(-.52,1.45,5.03,5.88,low-.93,low-.14,rose);
  pier(.83,5.46,low-.92,.68,.77,clay);
  stairs(1.45,5.455,-1.12,0,.85,low,west,10,low-.16,sand);
  slab(-.52,.33,3.98,5.88,low-.17,west-.132,rose);
  pave(-.52,.33,5.03,5.88,west);
  stairs(-.095,5.03,0,-1.05,.85,west,0,10,west-.15,sand);
  slab(-.52,.33,3.12,3.98,-4.85,-.51,clay);
  arch(-1.789,3.55,2.538,.86,-1.96,-.619,-.132,rose,false,.715);
  slab(-3.64,-3.058,3.12,3.98,-1.96,-.132,rose);
  slab(-3.389,-2.4,3.12,3.978,-4.823,-1.93,sea);
  // The lower basin sits in a curved stone bracket over the mist.
  const corbel=new T.Shape();
  corbel.moveTo(-5.055,-2.31).lineTo(-5.055,-4.009);
  corbel.quadraticCurveTo(-4.245,-4.109,-4.194,-4.827);
  corbel.lineTo(-3.784,-4.87).lineTo(-3.784,-2.31);
  profile(corbel,0,2.476,.732,sand);
  slab(-1.1,-.52,3.12,3.98,-4.45,-1.96,clay);
  pave(-3.64,-.52,3.12,3.98,0,4);
  stairs(-3.21,3.12,0,-.65,.86,0,.62,6,-2.6,sand);
  slab(-3.64,-2.78,1.57,2.47,-3.1,.488,clay);
  pave(-3.64,-2.78,1.57,2.47,.62);
  // East return
  arch(2.55,-3.8625,1.8,.835,-2.58,east-.432,east-.132,0xecc7a8,false,.743);
  pave(1.65,3.45,-4.28,-3.45,east,2);
  stairs(1.65,-3.8625,-1.12,0,.835,east,-.047,10,-2.58,sand);
  pier(.98,-3.8625,-2.57,.9,.835,sea);
  slab(2.996,3.51,-5.225,-4.28,-3.43,-1.199,buff);
  slab(3.47,4.12,-3.23,-1.72,-4.428,-3.268,sea);

  // Rear cloister. The colonnade and the supporting aqueduct share a corner pier.
  const floor=-.734, roof=1.47;
  for(const alongZ of [false,true]){
    const orient=(fn,a,b,c,d,...args)=>alongZ?fn(c,d,a,b,...args):fn(a,b,c,d,...args);
    const a=alongZ?-5.19:-5.27, b=alongZ?-.78:-.75, bay=(b-a)/5;
    orient(slab,b-.114,alongZ?-.74:-.536,-5.753,-5.141,floor,roof-.132,clay);
    if(!alongZ){
      slab(b,-.539,-5.732,-4.99,roof-.223,roof,0xf2bb99);
      slab(b,-.539,-5.82,-4.85,floor-.422,floor,buff);
    }
    orient(pave,-4.85,b,-5.82,-4.85,floor,alongZ?1:5,alongZ?5:1);
    orient(pave,-4.99,b,-5.732,-4.99,roof,alongZ?1:5,alongZ?5:1,0xf0c0a3);
    orient(slab,-4.99,b,-5.732,-4.99,roof-.223,roof-.132,clay);
    orient(slab,-4.85,b,-5.82,-4.85,floor-.422,floor-.132,buff);
    const span=b+4.85, mid=b-span/2;
    box(alongZ?-4.85:mid,floor-.283,alongZ?mid:-4.85,
      alongZ?.032:span,.203,alongZ?span:.032,buff,fixed,3);
    arch(-3.49,-5.335,2.72,.97,-4.57,floor-.585,floor-.422,terracotta,alongZ,.762);
    arch(-1.335,-5.335,1.59,.97,-3.94,floor-.765,floor-.422,clay,alongZ,.595);
    for(let i=0;i<5;i++){
      const c=a+bay*i;
      arch(c+bay/2,-5.278,bay,.248,roof-.892,roof-.365,roof-.223,clay,alongZ,.396);
      if(!i)continue;
      const x=alongZ?-5.278:c,z=alongZ?c:-5.278;
      box(x,floor+.857,z,.135,1.518,.135,rose);
      for(const [w,h,v,col] of [[.28,.09,.045,clay],[.22,.105,.14,buff],[.178,.08,.23,rose],
           [.167,.07,1.319,clay],[.235,.07,1.382,buff],[.255,.042,1.433,clay]])
        box(x,floor+v,z,w,h,w,col);
    }
  }
  slab(-5.82,-4.85,-5.82,-4.85,-2.82,floor-.13,rose);
  pave(-5.82,-4.85,-5.82,-4.85,floor);
  slab(-5.732,-4.99,-5.732,-4.99,floor,roof-.13,rose);
  pave(-5.732,-4.99,-5.732,-4.99,roof,1,1,0xf0c0a3);

  function battlements(x,z,y,w,col){
    box(x,y-.061,z,w,.122,w,col);
    for(const a of [-1,1]){
      const d=w/2-.083;
      for(let i=-1;i<=1;i++)
        box(x+a*d,y+.087,z+i*d,.166,.175,.18,col);
      box(x,y+.087,z+a*d,.18,.175,.166,col);
    }
  }
  function tower(x,z,y,h,col,door,crenel){
    const top=y+h;
    const left=door==='x', right=door==='z';
    slab(x-.515,x+.31,z-.515,z+.31,y-.01,top,col);
    // Recesses on both visible sides.
    for(const side of [false,true]){
      const entry=side?left:right, r=entry?.292:.14;
      const c=(side?z:x)-.056,wall=side?x:z;
      const sill=y+(entry?0:.74), cap=y+(entry?1.42:1.35);
      arch(c,wall+.413,.933,.204,sill,cap,top,col,side,r);
      if(!entry){
        if(side) box(wall+.413,(y+sill)/2,c,.204,sill-y,.933,col);
        else box(c,(y+sill)/2,wall+.413,.933,sill-y,.204,col);
      }
      if(side) box(wall+.32,(sill+cap)/2,c,.04,cap-sill,r*2,umber);
      else box(c,(sill+cap)/2,wall+.32,r*2,cap-sill,.04,umber);
    }
    box(x+.462,y+h/2,z+.462,.106,h,.106,col);
    box(x,top-.117,z,1.09,.083,1.09,col);
    if(crenel)battlements(x,z,top+.065,1.146,buff);
    else cornice(x,z,top+.076,1.13,1.13,mint);
  }
  function cupola(x,z,y,w){
    box(x,y+.056,z,w,.112,w,sand);
    box(x,y+.149,z,w*.918,.097,w*.918,buff);
    const dome=new T.LatheGeometry([[.65,.192],[.592,.276],[.355,.467],[.016,.627]]
      .map(([r,h])=>new T.Vector2(w*r,h)),4);
    dome.rotateY(pi/4);
    const shell=dome.toNonIndexed();
    shell.computeVertexNormals();
    carve(fixed,shell,x,y,z,0xffddba);
  }
  // Western gate and rooftop aqueduct
  slab(-6.73,-3.702,-.68,.17,-1.67,.118,rose);
  arch(-.255,-3.606,.85,.192,-1.67,-.593,.118,rose,true,.147);
  archTrim(-.255,-3.484,-1.416,-.593,.152,.077,buff,true);
  box(-3.645,-1.044,-.255,.1,.814,.31,umber);
  box(-3.625,-1.55,-.255,.23,.28,.42,rose);
  slab(-6.73,-5.7,-.86,-.68,-1.67,.12,rose);
  slab(-4.47,-3.41,-.764,.26,-5.9,-1.67,sea);
  cornice(-4.605,-.255,.12,2.21,.85,rose);
  pave(-5.7,-3.51,-.68,.17,.25,3);
  tower(-6.215,-.345,.25,1.804,rose,'x',true);
  cupola(-6.215,-.345,2.142,.79);
  // Eastern stair tower
  slab(-.54,.49,-6.325,-4.02,-5.14,.11,terracotta);
  slab(-.51,.34,-4.02,-3.16,-3.194,-.34,terracotta);
  arch(-3.49,.047,2.04,.807,-5.62,-3.535,-3.193,clay,true,.654);
  pave(-.38,.447,-3.16,-1.862,-3.184,1,2,0xf5ddba);
  slab(-.54,.49,-6.325,-5.30,.11,.78,rose);
  stairs(-.086,-4.02,0,-1.28,.91,.18,.912,10,.069,0xffedcc);
  pave(-.54,.49,-6.325,-5.30,.912);
  cornice(-.025,-4.64,.054,1.03,1.35,rose);
  tower(-.025,-5.81,.912,1.824,terracotta,'z',true);
  slab(.49,1.61,-6.13,-4.825,-4.35,.733,sea);
  arch(-5.477,1.7025,1.305,.185,-4.35,.138,.733,sea,true,.145);
  box(1.663,-.162,-5.477,.118,.612,.318,0x344052);
  box(1.704,-2.396,-5.477,.182,3.91,.41,sea);
  battlements(1.1425,-5.4775,.833,1.35,mint);
  slab(.49,1.19,-4.825,-4.28,-1.74,-.215,mint);
  slab(.49,1.19,-4.825,-4.28,-4.9,-1.74,sea);
  slab(2.37,3.4,-6.255,-5.225,-3.445,-1.93,sea);
  tower(2.885,-5.74,-1.93,1.825,mint,'',false);
  cupola(2.885,-5.74,-.023,.775);
  // Spring and catch basin
  const flowVertex=`
    varying vec2 st;
    varying vec3 local;
    uniform float tm;
    void main(){
      st=uv;
      local=position;
      #ifdef CURTAIN
        local.z+=.024*sin(uv.x*36.+tm+uv.y*2.)*uv.y+.012*cos(uv.x*18.-uv.y*9.+tm*4.);
        local.x+=.018*sin(uv.y*6.+tm*2.)*uv.y;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
    }`;
  function pool(x,z,w,d,y,out,drop,splash){
    const edge=z+d/2;
    slab(x-w/2,x+w/2,z-d/2,edge,y-(splash?2.08:2.05),y-.187,sand);
    cornice(x,z,y-.185,w,d,buff);
    for(const s of [-1,1]){
      box(x+s*(w/2-.065),y-.115,z,.13,.23,d,sand);
      box(x+s*(w+out)*.25,y-.115,edge-.065,(w-out)/2,.23,.13,sand);
    }
    box(x,y-.115,z-d/2+.065,w-.26,.23,.13,sand);
    const surface=new T.ShaderMaterial({
      uniforms,vertexShader:flowVertex,
      fragmentShader:common+`
        varying vec2 st;
        varying vec3 local;
        void main(){
          vec2 q=st-vec2(.397,.538);
          float r=length(q)+.022*noise2(q*14.+tm);
          float a=fbm(st*vec2(8.,18.)+vec2(.2,-1.6)*tm);
          float rim=min(st.x,1.-st.x);
          vec3 c=mix(vec3(.21,.47,.48),vec3(.55,.824,.756),smoothstep(0.,.23,rim)*(.55+a*.45));
          c-=.15*st.y;
          c+=.27*smoothstep(.65,.83,a);
          `+(splash?`
          c+=.28*pow(.5+.5*cos(69.*r-tm*4.),9.)*(1.-smoothstep(.16,.44,r));
          c=mix(c,vec3(.93,1.,.965),1.-smoothstep(.12,.21,r+.106*(a-.5)));`:'')+`
          gl_FragColor=vec4(c*mix(vec3(1.),vec3(.44,.746,.92),dark),1.);
        }`
    });
    const water=new T.PlaneGeometry(w-.245,d-.129);
    water.rotateX(-pi/2);
    mesh(court,water,surface,x,y-.108,z+.065,false);
    const geo=new T.PlaneGeometry(1,1,24,52);
    const {position,uv}=geo.attributes;
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i)-.5,v=uv.getY(i);
      position.setXYZ(i,u*out*(1+.09*Math.sin(pi*v)), -drop*v*v,
        .286*(1-Math.exp(-v*7))-.065+.027*v-.075*u*u);
    }
    geo.computeVertexNormals();
    const curtain=new T.ShaderMaterial({
      uniforms,defines:{CURTAIN:1}, vertexShader:flowVertex,side:T.DoubleSide,
      transparent:true,depthWrite:false,
      fragmentShader:common+`
        varying vec2 st;
        void main(){
          vec2 p=st;
          float a=fbm(p*vec2(8.,6.)-vec2(0.,tm*1.68));
          float b=fbm(p*vec2(37.,4.)-vec2(0.,tm*1.34));
          float rim=smoothstep(.35,.5,abs(p.x-.5));
          float air=1.-smoothstep(0.,.23,abs(p.y-.167));
          float froth=smoothstep(.589,.781,b+.142*air);
          vec3 c=mix(vec3(.298,.652,.668),vec3(.72,.933,.882),a);
          c+=.18*rim+.14*air;
          c=mix(c,vec3(.945,1.,1.),froth);
          float fade=`+(splash?'1.-smoothstep(.875,1.,p.y)':'1.')+`;
          gl_FragColor=vec4(c*mix(vec3(1.),vec3(.48,.77,1.),dark),fade*(.833+.167*froth));
        }`
    });
    mesh(court,geo,curtain,x,y-.106,edge,false).renderOrder=2;
  }
  pool(-6.215,.858,1.03,1.375,.25,.48,2.158,false);
  pool(-5.862,1.898,1.98,1.89,-1.94,.99,5.54,true);
  const sprayShape=new T.BufferGeometry();
  const droplets=[];
  for(let i=0;i<190;i++)droplets.push(random()*tau,random(),random());
  sprayShape.setAttribute('position',new T.Float32BufferAttribute(droplets,3));
  const spray=new T.Points(sprayShape,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float tm;varying float alpha;
      void main(){
        float t=fract(position.y+tm*(1.+position.z));
        vec2 s=vec2(cos(position.x),sin(position.x));
        float r=.08+t*(.11+.34*position.z);
        vec3 p=vec3(s.x*r,.02+t*(1.-t)*(.25+.91*position.z),s.y*r);
        alpha=(1.-t*t)*.94;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=1.45+position.z*2.1;
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){gl_FragColor=vec4(.88,1.,.99,alpha*(1.-smoothstep(.24,.5,length(gl_PointCoord-.5))));}`
  }));
  spray.position.set(-6.215,-2,1.9);
  spray.renderOrder=3;
  court.add(spray);
  const mist=spray.clone();
  mist.position.set(-5.92,-6.18,3.19);
  mist.scale.set(1.68,2.,1.36);
  court.add(mist);
  // Carousel and load-bearing drum
  const deck=.146;
  const bridge=group(court,0,deck,0), wheel=group(court,1.97,-1.77,0);
  const gold=new T.MeshStandardMaterial({color:0xe4ac69,metalness:.22,roughness:.36});
  const brass=new T.MeshStandardMaterial({color:0xffeac8,emissive:0x846544,metalness:.06,roughness:.3});
  function cyl(p,x,y,z,r,h,m,axle=false){
    const o=mesh(p,new T.CylinderGeometry(r,r,h,32),m,x,y,z);
    if(axle)o.rotation.z=pi/2;
    return o;
  }
  slab(-1.335,1.335,-1.335,1.023,-4.778,-2.44,sea);
  for(const x of [-.6675,.6675]){
    arch(x,1.179,1.335,.312,-4.778,-3.035,-2.447,mint,false,.284);
    box(x,-3.92,1.025,.589,1.77,.04,0x32293d);
    archTrim(x,1.345,-4.78,-3.035,.284,.084,sand);
  }
  pave(-1.335,1.335,-1.335,1.335,-2.32,3,3,0xf3e0c4);
  cornice(0,0,-2.44,2.674,2.674,sand);
  box(0,-1.615,0,1.2,1.04,1.2,0xc1ab92);
  box(0,-2.235,0,1.37,.17,1.37,sand);
  box(0,-1.04,0,1.3,.116,1.3,sand);
  cyl(court,0,-.92,0,.462,.14,gold);
  cyl(court,0,-.62,0,.342,.564,brass);
  box(0,-.279,0,1.105,.298,4.6,0xad9886,bridge);
  box(0,-.446,0,1.055,.046,4.53,0x886f62,bridge);
  const brace=new T.Shape();
  brace.moveTo(-2.28,-.411);
  brace.quadraticCurveTo(-.48,-.44,-.39,-.836);
  brace.lineTo(.39,-.836);
  brace.quadraticCurveTo(.48,-.44,2.28,-.411);
  brace.closePath();
  profile(brace,0,0,1.01,0x977f72,true,bridge);
  profile(new T.Shape().moveTo(-.376,-.84).lineTo(-.376,-.447)
    .absarc(0,-.447,.376,pi,0,true).lineTo(.376,-.84),0,0,1.192,0xb29a87,true,bridge);
  for(const s of [-1,1]){
    cyl(bridge,.608*s,-.462,0,.182,.073,gold,true);
    cyl(bridge,.659*s,-.462,0,.146,.039,brass,true);
  }
  pave(-.5525,.5525,-2.3,2.3,0,1,5,0xe2d2bb,bridge);
  for(const s of [-1,1]){
    box(s*.504,-.083,0,.146,.339,4.6,0xcab199,bridge);
    box(s*.581,-.213,0,.012,.054,4.49,0x9a8271,bridge);
    for(let j=0;j<4;j++)
      box(s*.504,.088,(j-1.5)*1.15,.146,.028,1.15,0xd0bda2,bridge);
  }
  cyl(court,1.31,-1.77,0,.095,1.42,gold,true);
  cyl(court,.716,-1.77,0,.337,.232,gold,true);
  const aged=new T.MeshStandardMaterial({color:0x775541,roughness:.6});
  for(const [x,r,h,m] of [[.6,.394,.086,aged],[.812,.274,.105,brass],[.927,.19,.126,aged],
                           [1.838,.149,.1,brass],[1.982,.154,.13,gold]]){
    cyl(court,x,-1.77,0,r,h,m,true);
  }
  for(const [r,t,x,m] of [[.744,.018,0,aged],[.691,.018,.064,brass],[.61,.016,.026,aged],
                          [.18,.023,.107,aged],[.121,.015,.139,brass]]){
    mesh(wheel,new T.TorusGeometry(r,t,8,64),m,x).rotation.y=pi/2;
  }
  cyl(wheel,.126,0,0,.131,.043,gold,true);
  cyl(wheel,.152,0,0,.078,.041,brass,true);
  box(.846,-2.041,0,.24,.485,.296,0xab7e4a);
  box(.969,-2.029,0,.024,.386,.195,0x946535);
  for(const [h,r] of [[-.979,.491],[-.869,.46],[-.757,.369]]){
    cyl(court,0,h,0,r,.034,aged);
  }
  box(.846,-2.244,0,.31,.091,.41,0xc4965b);
  mesh(wheel,new T.TorusGeometry(.674,.069,10,56),gold).rotation.y=pi/2;
  cyl(wheel,0,0,0,.18,.226,brass,true);
  for(let i=0;i<8;i++){
    const spoke=group(wheel);
    spoke.rotation.x=tau*i/8;
    cyl(spoke,0,.38,0,.037,.57,gold);
    cyl(spoke,0,.808,0,.071,.212,brass);
    cyl(spoke,0,.732,0,.08,.044,aged);
    mesh(spoke,new T.SphereGeometry(.076,12,8),brass,0,.906);
  }
  const pads=[group(court),group(court)];
  for(const pad of pads){
    box(0,-.316,0,.85,.374,.86,rose,pad);
    pave(-.425,.425,-.43,.43,0,1,1,ivory,pad);
  }
  const summit=group(court,-.025,3.70,-5.81);
  const beacon=mesh(summit,new T.OctahedronGeometry(.411),new T.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec3 coord;varying vec3 facet;
      void main(){
        coord=position;facet=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 coord;varying vec3 facet;
      void main(){
        vec3 edge=abs(coord);
        float seam=min(edge.x,min(edge.y,edge.z));
        vec3 c=mix(vec3(.932,.475,.096),vec3(1.,.84,.39),clamp(facet.y*.764+.47-facet.x*.43,0.,1.));
        c+=.24*abs(coord.y);
        gl_FragColor=vec4(mix(vec3(1.,.992,.818),c,smoothstep(0.,.025,seam)),1.);
      }`
  }),0,0,0,false);
  const pulse={value:-1};
  const aura=mesh(summit,new T.PlaneGeometry(4.25,4.25),new T.ShaderMaterial({
    uniforms:{...uniforms,pulse},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 st;
      void main(){st=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
        gl_Position=projectionMatrix*(p+vec4(position.xy,.51,0.));}`,
    fragmentShader:`
      varying vec2 st;uniform float tm,pulse;
      void main(){
        float r=length(st);
        float k=(.54*exp(-r*r*82.)+.161*exp(-r*r*22.))*smoothstep(.02,.106,r);
        k*=.95+.09*sin(tm*2.7);
        if(pulse>=0.){
          float ring=r-.464*sqrt(pulse);
          k+=(1.-pulse)*(.89*exp(-abs(ring)*154.)+1.04*exp(-r*r*18.)*smoothstep(.025,.1,r));
        }
        gl_FragColor=vec4(1.,.716,.303,k);
      }`
  }),0,0,0,false);
  aura.renderOrder=4;
  // A flared robe, little articulated feet and a tilted paper headdress.
  const traveler=group(court), coat=group(traveler);
  const white=new T.MeshLambertMaterial({color:0xe6ebff,emissive:0xabc0c9});
  const ink=new T.MeshBasicMaterial({color:0x252333});
  const hem=[[.021,.284],[.184,.286],[.212,.323],[.156,.421],[.09,.674],[.076,.782],[.01,.799]];
  mesh(coat,new T.LatheGeometry(hem.map(([r,h])=>new T.Vector2(r,h)),22),white);
  mesh(coat,new T.SphereGeometry(.092,16,12),ink,.052,.914,0).scale.set(.92,1.34,.91);
  const hat=mesh(coat,new T.ConeGeometry(.15,.426,16),white,-.125,.984,0);
  hat.rotation.z=1.096;
  const legs=[-1,1].map(s=>{
    const hip=group(traveler,s*.043,.365,s*.045);
    cyl(hip,0,-.175,0,.026,.343,ink);
    mesh(hip,new T.SphereGeometry(.045,10,6),ink,.026,-.339,0).scale.set(1.42,.574,.695);
    return hip;
  });
  const sparks= new T.Points(sprayShape,new T.ShaderMaterial({
    uniforms:{pulse},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying float light;
      uniform float pulse;
      void main(){
        float t=max(0.,pulse-position.z*.16);
        float a=position.x+1.84*t;
        float r=(.21+position.y*2.37)*sqrt(t);
        vec3 p=vec3(cos(a)*r,1.8*t*(position.z*1.5-.38)-t*t*1.34,sin(a)*r);
        light=smoothstep(0.,.07,t)*(1.-smoothstep(.26,.81,t));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=1.6+3.8*position.z;
      }`,
    fragmentShader:`varying float light;
      void main(){gl_FragColor=vec4(1.,.802,.32,light*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}`
  }));
  sparks.renderOrder=5;
  summit.add(sparks);
  const lamp=new T.PointLight(0xffba51,0,4.1,1.6);
  summit.add(lamp);
  const halos=[0,1,2].map(i=>{
    const ring=mesh(summit,new T.TorusGeometry(1,.011,6,100),
      new T.MeshBasicMaterial({color:0xffed95,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,0,0,false);
    ring.rotation.x=pi*.5+i*.18;
    ring.renderOrder=5;
    return ring;
  });
  bake();
  // Contact shadows from paired, opposite depth samples. Opposite slopes cancel
  // on a flat wall. Only concave discontinuities darken the indirect light.
  const target=new T.WebGLRenderTarget(W,H,{
    samples:4,depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType)
  });
  const post=new T.Scene();
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const pass=new T.ShaderMaterial({
    uniforms:{...uniforms,frame:{value:target.texture},depth:{value:target.depthTexture}},
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: common+`
      varying vec2 st;
      uniform sampler2D frame;
      uniform sampler2D depth;
      float slope(vec2 delta,float z){
        float h=(z-texture2D(depth,st+delta/vec2(1280.,720.)).r)*4843.;
        return mix(h*inversesqrt(dot(delta,delta)+h*h),-.82,smoothstep(30.,108.,abs(h)));
      }
      void main(){
        vec3 c=texture2D(frame,st).rgb;
        float z=texture2D(depth,st).r;
        if(z<.95){
          float angle=hash(gl_FragCoord.xy)*3.14159;
          vec2 ray=vec2(cos(angle),sin(angle));
          float occ=0.;
          for(int i=0;i<13;i++){
            float r=2.+float(i*i)*.298;
            vec2 d=floor(ray*r+.5);
            float curvature=slope(d,z)+slope(-d,z);
            occ+=max(-.032,curvature-.055);
            ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
          }
          c*=1.-vec3(.028,.035,.03)*occ;
          vec2 dx=vec2(.91/1280.,0.),dy=vec2(0.,.91/720.);
          float behind=max(max(texture2D(depth,st+dx).r,texture2D(depth,st-dx).r),
                           max(texture2D(depth,st+dy).r,texture2D(depth,st-dy).r));
          c*=1.-.124*smoothstep(.0014,.007,behind-z)*(1.-step(.95,behind));
        }
        gl_FragColor=vec4(c,1.);
      }`
  });
  mesh(post,new T.PlaneGeometry(2,2),pass,0,0,0,false);
  // Composite the atmosphere and stone in display space before the contact pass.
  function displaySpace(shader){
    shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',
      'gl_FragColor = sRGBTransferOETF(gl_FragColor);');
  }
  scene.traverse(o=>{
    const m=o.material;
    if(!m || m.isShaderMaterial || m.userData.displaySpace)return;
    const prev=m.onBeforeCompile;
    m.onBeforeCompile=function(sh,r){prev.call(this,sh,r);displaySpace(sh);};
    m.userData.displaySpace=true;
  });
  function draw(){
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(post,screen);
  }
  // On the diagonal the two shuttles look like sections of a single staircase.
  // Their curved tracks clear the turning blade and dock flush with its ends.
  const nearRail=new T.CatmullRomCurve3([
    new V(-.095,0,3.55),new V(-.095,.061,2.62),new V(-2.22,deck,1.155),
    new V(-2.725,deck,1.052),new V(-2.725,deck,0)
  ]);
  const farRail=new T.CatmullRomCurve3([
    new V(2.725,deck,0),new V(2.725,deck,-1.31),new V(.041,.18,-2.924),new V(-.086,.18,-3.59)
  ]);
  const colors=[0xfff3ef,0x979cc7,0xfff7e7,0xaacaff,0x705cb6,0xb5eaff].map(c=>new T.Color(c));
  const scale=[293.66,369.99,440,554.37,659.26,739.99,880,1108.73];
  const state={time:0,elapsed:0,active:false,solved:false,autoLoop:false,orbit:0,aim:0,drag:null,weather:0};
  const turnEnd=1.28, boarding=3.18, dock=4.76, crossing=7.46, landing=8.99, door=10.91, victory=11.96;
  const cues=[
    [.32,()=>audio.playChime(293.66,.84,true,.31)],
    [.58,()=>audio.playStoneClick()],
    [.88,()=>audio.playChime(440,.92,false,.41)],
    [1.17,()=>audio.playStoneClick()],
    [turnEnd,()=>audio.playChord([293.66,369.99,440,554.37],1.27)],
    [boarding,()=>audio.playChime(659.26,1.22,true,.54)],
    [dock,()=>audio.playStoneClick()],
    [crossing,()=>audio.playChime(880,1.16,true,.5)],
    [landing,()=>audio.playStoneClick()],
    [door,()=>audio.playChime(1174.66,1.8,true,.45)],
    [victory,()=>audio.playChord([523.25,659.25,783.99,987.77,1174.66],2.76)]
  ];
  for(const [a,b,n,first] of [[turnEnd,boarding,6,0],[dock,crossing,8,2],[landing,door,6,4]]){
    for(let i=0;i<n;i++)cues.push([a+(i+.65)*(b-a)/n,
      ()=>audio.playChime(scale[first+Math.floor(i/2)],.46,false,i%2?.152:.262)]);
  }
  cues.sort((a,b)=>a[0]-b[0]);
  const mix=(a,b,u)=>a+(b-a)*u;
  function climb(v,start,end,count){
    const s=clamp(v+.38/count)*count;
    return mix(start,end,(Math.floor(s)+ease(clamp((s%1)*2+.13)))/count);
  }
  function animate(){
    const {time,elapsed:t,orbit}=state;
    const span=(a,b)=>clamp((t-a)/(b-a));
    const turn=span(0,turnEnd);
    const angle=ease(turn)*pi/2;
    bridge.rotation.y=angle;
    wheel.rotation.x=angle*2+.019*Math.sin(turn*tau*8)*Math.sin(turn*pi);
    const ride=span(boarding,dock), walk=span(dock,crossing), lift=span(door,victory);
    nearRail.getPointAt(ease(ride),pads[0].position);
    const farTravel=1-ease(span(dock,crossing-.59))+ease(span(crossing,landing));
    farRail.getPointAt(farTravel,pads[1].position);
    const pos=traveler.position;
    let pace=0, face=pi/2;
    if(t<boarding){
      const u=span(turnEnd,boarding);
      const z=mix(5.455,3.55,u);
      pos.set(-.095,climb((5.03-z)/1.05,west,0,10),z);
      pace=u*14;
      face=mix(.746,pi/2,ease(span(turnEnd,turnEnd+.236)));
    }else if(t<dock){
      pos.copy(pads[0].position);
      face=(1-ease(ride))*pi/2;
    }else if(t<crossing){
      pos.set(mix(-2.725,2.725,walk),deck,0);
      face=0;
      pace=walk*18;
    }else if(t<landing){
      pos.copy(pads[1].position);
      face=ease(span(crossing,landing))*pi/2;
    }else{
      const u=span(landing,door);
      const z=mix(-3.59,-5.441,u);
      pos.set(-.086,climb((-4.02-z)/1.28,.18,.912,10),z);
      pace=u*14;
      if(t>=door){
        pos.z=mix(-5.441,-5.81,ease(clamp(lift*3)));
        pos.y=mix(.912,2.801,ease(lift));
        face=mix(pi/2,-.82,ease(lift));
      }
    }
    traveler.rotation.y=face;
    coat.position.y=.034*Math.abs(Math.sin(pace*pi))+.006*Math.sin(time*2.79);
    for(let i=0;i<2;i++)legs[i].rotation.z=(i?1:-1)*.458*Math.sin(pace*pi);
    const glow=span(victory,victory+2.22);
    pulse.value=t>=victory&&glow<1?glow:-1;
    sparks.visible=pulse.value>=0;
    halos.forEach((ring,i)=>{
      const r=clamp((glow-i*.128)*1.45);
      ring.visible=r>0&&r<1;
      ring.scale.setScalar(.19+2.49*Math.sqrt(r));
      ring.position.y=-.24+r*.38;
      ring.material.opacity=.94*(1-r);
    });
    beacon.rotation.y=.72+time*.846+tau*ease(glow);
    summit.position.y=3.7+.071*Math.sin(time*2.7)+.89*ease(lift);
    lamp.intensity=.31+night.value*2.184+(pulse.value>=0?6*(1-glow):0);
    const n=night.value;
    hemi.color.copy(colors[0]).lerp(colors[3],n);
    hemi.groundColor.copy(colors[1]).lerp(colors[4],n);
    sun.color.copy(colors[2]).lerp(colors[5],n);
    hemi.intensity=mix(1.91,1.023,n);
    sun.intensity=mix(1.825,1.24,n);
    const a=pi/4+orbit, pullback=ease(span(landing+.24,victory+.21));
    const pan=.436*pullback+.32*Math.max(0,orbit);
    camera.zoom=1-.115*pullback-.094*Math.abs(orbit);
    camera.updateProjectionMatrix();
    camera.position.set(25*Math.cos(a),25/Math.sqrt(3)+pan,25*Math.sin(a));
    camera.lookAt(0,pan,0);
  }
  function step(dt){
    state.time+=dt;
    clock.value=state.time;
    if(state.autoLoop&&!state.drag){
      state.aim=Math.sin(state.time*.52)*.15;
    }
    if(state.active){
      const old=state.elapsed;
      state.elapsed+=dt;
      for(const [at,play] of cues)if(old<at&&at<=state.elapsed)play();
      state.solved=state.elapsed>=victory;
      if(state.elapsed>=victory+2.22){
        if(state.autoLoop){state.elapsed=0;state.solved=false;}
        else state.active=false;
      }
    }
    state.orbit+= (state.aim-state.orbit)*(1-Math.exp(-9*dt));
    night.value+=(state.weather-night.value)*(1-Math.exp(-4.2*dt));
    animate();
  }
  function reset(manual=false){
    const auto=!manual&&!window.DAGApp.still;
    Object.assign(state,{elapsed:0,active:auto,solved:false,autoLoop:auto,aim:0,orbit:0,drag:null});
    animate();
  }
  function turn(){
    state.autoLoop=false;
    if(state.active&&state.elapsed<victory){return;}
    state.elapsed=0;
    state.solved=false;
    state.active=true;
    audio.playStoneClick();
    animate();
  }
  const setOrbit=v=>{state.autoLoop=false;state.aim=Math.max(-.47,Math.min(.47,v));};
  window.DAGApp.mount({
    init:()=>reset(false),step,draw,
    action(i){
      if(i===-1)reset(true);
      if(i===0)turn();
      if(i===1)setOrbit(Math.abs(state.aim-.342)<.006?0:.342);
    },
    pointer(k,x,y){
      const d=state.drag;
      if(k==='down'){state.autoLoop=false;state.drag={x,y,origin:state.aim,moved:false};}
      else if(d){
        if(Math.hypot(x-d.x,y-d.y)>6)d.moved=true;
        if(d.moved)setOrbit(d.origin+(x-d.x)*.00254);
        if(k==='up'){
          if(!d.moved)turn();
          state.drag=null;
        }
      }
    },
    key(code,down){
      if(!down)return;
      if(code==='KeyR')reset(true);
      if(code==='Space'||code==='KeyE')turn();
      if(code==='ArrowLeft'||code==='KeyA')setOrbit(state.aim-.12);
      if(code==='ArrowRight'||code==='KeyD')setOrbit(state.aim+.12);
    },
    tour(){reset(false);},
    clear(){state.drag=null;},
    weather(v){state.weather=clamp(v);},
    set(p){
      if(!p)return;
      if(p.orbit!==undefined)setOrbit(+p.orbit);
      if(p.weather!==undefined)state.weather=clamp(+p.weather);
      if(p.turn)turn();
      if(p.reset)reset(true);
    },
    reading(){
      const t=state.elapsed;
      if(state.solved)return '圣殿信标已点亮 · 按 R 复位';
      if(!state.active)return '断桥未接通 · 点击转盘或按空格旋转 90°';
      if(t<turnEnd)return '黄铜轮转动 · 石桥正在对齐';
      if(t<dock)return '石桥已接通 · 行者登上浮台';
      if(t<crossing)return '行者正在过桥';
      return '行者正在攀登信标塔';
    }
  });
})();
