'use strict';
// The Orchard of Hours · 云上水庭
(function () {
  const { cv, W, H, still } = window.DAGApp;
  const T = window.THREE, A = window.DAGAudio;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const { sin, cos, PI, sqrt, abs, pow } = Math, TAU = 2 * PI, Q = PI / 2;
  const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
  let seed = 70719;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = a => a[Math.floor(rand() * a.length)];

  const renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), height = 12.5, width = height * W / H;
  const camera = new T.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, .1, 95);
  const time = { value: 0 }, dusk = { value: 0 }, yaw = { value: 0 };
  const globals = { uTime: time, uDusk: dusk, uYaw: yaw };
  const sun = new T.DirectionalLight(0xfff5e8, 2.05);
  sun.position.set(-9, 15, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -11.8, right: 11.8, top: 10.5, bottom: -10.5, near: 3, far: 40 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.00025;
  sun.shadow.normalBias = .024;
  const skyLight = new T.HemisphereLight(0xeef5fc, 0x8d9aae, 1.55);
  const rim = new T.DirectionalLight(0xbad6ec, .35);
  rim.position.set(4, 4, -8);
  const altarLight = new T.PointLight(0xffd27a, 1.4, 3.6, 1.8);
  scene.add(sun, skyLight, rim, altarLight);

  // Two sheets of cloud, with a distant chain of hanging gardens between them.
  // The offscreen canvas only holds our own cut-paper silhouettes.
  function horizon() {
    const paper = document.createElement('canvas');
    paper.width = 2048; paper.height = 1024;
    const ctx = paper.getContext('2d');
    ctx.scale(1.6, 1024 / 720);
    function city(x, y, s, alpha) {
      ctx.save();
      ctx.translate(x, y); ctx.scale(s, s);
      ctx.fillStyle = '#fff';
      const tower = (u, h, w) => {
        ctx.fillRect(u - w / 2, -h, w, h + 14);
        ctx.fillRect(u - w * .64, -h, w * 1.28, w * .14);
        ctx.beginPath();
        ctx.moveTo(u - w / 2, -h);
        ctx.quadraticCurveTo(u - w * .64, -h - w * .42, u, -h - w);
        ctx.quadraticCurveTo(u + w * .64, -h - w * .42, u + w / 2, -h);
        ctx.fill();
        ctx.fillRect(u - 1, -h - w * 1.4, 2, w);
      };
      ctx.globalAlpha = alpha;
      for (let k = -6; k <= 6; ++k) {
        const dy = (7 - abs(k)) * (9 + rand() * 11);
        ctx.fillRect(k * 13 - 7, -rand() * 19, 15, dy);
      }
      for (let k = 0; k < 8; ++k) tower(rand() * 122 - 61, rand() * 57 + 10, rand() * 14 + 5);
      tower(-12, 93, 35); tower(25, 135, 10); tower(-45, 69, 9);
      ctx.restore();
    }
    city(43, 371, .89, .52); city(1182, 289, .73, .57);
    city(1103, 366, .38, .29); city(816, 186, .32, .29);
    city(420, 191, .31, .26); city(1220, 599, 1.15, .32);
    const tex = new T.CanvasTexture(paper);
    tex.minFilter = T.LinearFilter;
    return tex;
  }
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { ...globals, cities: { value: horizon() } },
    vertexShader: `varying vec2 v;
      void main(){ v=uv; gl_Position=vec4(position.xy, .9999, 1.); }`,
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D cities;
      uniform float uTime,uDusk,uYaw;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float tuft(vec2 p) {
        return noise(p)*.65+noise(p*2.1+31.)*.26+noise(p*5.4)*.09;
      }
      // Long low banks with a brighter scalloped sunward edge.
      float bank(vec2 p,float n) {
        vec2 pos=vec2(p.x*6.+n,p.y*9.);
        float a=floor(pos.x);
        float f=-4.;
        for(int j=-1;j<=1;j++) {
          float k=a+float(j);
          vec2 q=pos-vec2(k+.32*hash(vec2(k,n)),.23*hash(vec2(2.,k))-.14);
          q.y*=1.54;
          f=max(f,.25+.68*hash(vec2(k,4.1))-length(q));
        }
        return smoothstep(-.085,.068,f)*smoothstep(-.46,-.02,pos.y);
      }
      float strand(vec2 p,float n){
        float t=tuft(p*vec2(4.0,12.)+n);
        float lip=tuft(vec2(p.x*7.+n,5.1))*1.52-.81;
        return smoothstep(.33,.68,t+lip*.3-abs(p.y)*2.45);
      }
      void main(){
        float d=uDusk;
        vec3 lo=mix(vec3(.78,.84,.89),vec3(.22,.26,.40),d);
        vec3 mid=mix(vec3(.69,.79,.87),vec3(.16,.21,.35),d);
        vec3 hi=mix(vec3(.52,.69,.82),vec3(.09,.13,.25),d);
        vec3 c=mix(lo,mid,smoothstep(0.,.52,v.y));
        c=mix(c,hi,smoothstep(.45,1.,v.y));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled = false; sky.renderOrder = -100;
  scene.add(sky);
  const air = new T.Group(); // Clean flat atmosphere without volumetric god-rays.

  // Clean architectural indie-game palette (standard matte Lambert shading).
  const chalk = 0xe8edf2, bone = 0xd6dfe8, sand = 0xbbc8d4, rose = 0x9cb0c0;
  const clay = 0x7c93a6, wine = 0x5c7185, plum = 0x455669, shadow = 0x323d4f;
  const jade = 0x3b8691, leaf = 0x52a1a8, mint = 0x8bc7cc, peacock = 0x2c6470, ink = 0x1e4554;
  const gold = 0xdcb35c, copper = 0x9b7448, gleam = 0xecd285, brass = 0xc99c4a;
  const silk = 0xf7f9fc, ruby = 0xb85a5e, glow = 0xf2cf72, aqua = 0x72cad6;
  const paint = new T.MeshLambertMaterial({ vertexColors: true });
  paint.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, globals);
    shader.vertexShader = `attribute vec2 finish;
      varying vec2 surface;\n` + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
       surface=finish;`);
    shader.fragmentShader = `uniform float uDusk;
      varying vec2 surface;\n` + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
      outgoingLight+=surface.y*diffuseColor.rgb*(.45+.35*uDusk);
      #include <opaque_fragment>`);
  };

  function group(parent, x = 0, y = 0, z = 0, turn = 0) {
    const g = new T.Group();
    g.position.set(x, y, z); g.rotation.y = turn; parent.add(g);
    return g;
  }
  const stone = group(scene);
  const cube = new T.BoxGeometry(), orb = new T.IcosahedronGeometry(1, 0);
  const sphere = new T.SphereGeometry(1, 16, 10), gem = new T.OctahedronGeometry(1);
  const cache = new Map();
  function geometry(key, create) {
    if (!cache.has(key)) cache.set(key, create());
    return cache.get(key);
  }
  function part(p, geo, color, x, y, z, sx = 1, sy = 1, sz = 1) {
    const m = new T.Mesh(geo, paint);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.userData.tint = color;
    p.add(m); return m;
  }
  function box(p, c, x, y, z, w, h, d) {
    return part(p, cube, c, x, y, z, w, h, d);
  }
  function ball(p, c, x, y, z, r, h = r, d = r) {
    return part(p, sphere, c, x, y, z, r, h, d);
  }
  function jewel(p, c, x, y, z, r, h = r, d = r) {
    return part(p, gem, c, x, y, z, r, h, d);
  }
  function cyl(p, c, x, y, z, rt, rb, h, sides = 32) {
    const ratio = rt / rb;
    const g = geometry('c' + sides + '/' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, sides));
    return part(p, g, c, x, y, z, rb, h, rb);
  }
  function ring(p, c, x, y, z, r, t, flat = true, sides = 48) {
    const g = geometry('o' + [r,t,sides], () => new T.TorusGeometry(r, t, 7, sides));
    const m = part(p, g, c, x, y, z);
    if (flat) m.rotation.x = Q;
    return m;
  }
  function rod(p, c, a, b, r, top = r, sides = 8) {
    const v = V(...b).sub(V(...a)), h = v.length();
    const mid = v.clone().multiplyScalar(.5).add(V(...a));
    const m = cyl(p,c,mid.x,mid.y,mid.z,top,r,h,sides);
    m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize()); return m;
  }
  function slab(p,c,points,depth,x,y,z) {
    const s = new T.Shape(points.map(([a,b]) => new T.Vector2(a,b)));
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    return part(p,g,c,x,y,z-depth/2);
  }
  function lozenge(p,c,x,y,z,size,flat = false) {
    const b = box(p,c,x,y,z,size,size,.027);
    if (flat) b.rotation.x = -Q;
    b.rotation.z = PI / 4;
    return b;
  }
  // Flatten the local transforms once per rigid assembly, including the small
  // relief carvings. Each complete moving part then costs a single draw call.
  function bake(p) {
    p.updateWorldMatrix(true,true);
    const inv = p.matrixWorld.clone().invert(), objects = [];
    let count = 0, indices = 0;
    p.traverse(o => {
      if (!o.isMesh) return;
      objects.push(o);
      const g = o.geometry;
      count += g.attributes.position.count;
      indices += g.index ? g.index.count : g.attributes.position.count;
    });
    const pos = new Float32Array(count * 3), norm = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3), finish = new Float32Array(count * 2);
    const idx = new (count >= 65535 ? Uint32Array : Uint16Array)(indices);
    const mat = new T.Matrix4(), nmat = new T.Matrix3(), v = V(), col = new T.Color();
    let start = 0, face = 0;
    for (const o of objects) {
      const geo = o.geometry, a = geo.attributes, tint = o.userData.tint;
      mat.multiplyMatrices(inv,o.matrixWorld); nmat.getNormalMatrix(mat);
      col.setHex(tint);
      const metal = [brass,copper,gleam,gold].includes(tint);
      const lit = (tint === glow || tint === aqua) ? 1 : (tint === silk ? .22 : 0);
      for (let j=0; j<a.position.count; ++j) {
        const k = start+j;
        v.fromBufferAttribute(a.position,j).applyMatrix4(mat).toArray(pos, k*3);
        v.fromBufferAttribute(a.normal,j).applyNormalMatrix(nmat).toArray(norm,k*3);
        col.toArray(colors,k*3);
        finish[k*2] = +metal; finish[k*2+1] = lit;
      }
      if (geo.index) for (const j of geo.index.array) idx[face++] = start+j;
      else for (let j=0; j<a.position.count; ++j) idx[face++] = start+j;
      start += a.position.count;
    }
    const g = new T.BufferGeometry();
    for (const [name,data] of Object.entries({position:pos,normal:norm,color:colors,finish})) {
      g.setAttribute(name,new T.BufferAttribute(data,name === 'finish' ? 2 : 3));
    }
    g.setIndex(new T.BufferAttribute(idx,1));
    const m = new T.Mesh(g,paint);
    m.castShadow = m.receiveShadow = true;
    p.clear(); p.add(m);
    return m;
  }


  // Aedicules, arcades and the cusped arches all use the same spring line.
  const both = [-1,1];
  function curve(r,h,pointed) {
    const a = [];
    for (let j=0; j<=24; ++j) {
      const t = PI*(j/24-.5);
      a.push([r*sin(t), h*cos(t)*(pointed ? 1-.33*abs(sin(t)) : 1)]);
    }
    return a;
  }
  function arch(p,x,spring,z,w,rise,top,depth,c,pointed=false,trim=bone) {
    const r = w/2, a = curve(r,rise,pointed);
    slab(p,c,[...a,[r,top-spring],[-r,top-spring]], depth,x,spring,z);
    const t = Math.min(.11,w*.077);
    const b = curve(r+t,rise+t,pointed).reverse();
    slab(p,trim,[...a,...b],.055,x,spring,z+depth/2+.022);
    slab(p,trim,[[-t*.8,0],[t*.8,0],[t*1.28,t*1.85],[-t*1.28,t*1.85]],
      .082,x,spring+rise-.02,z+depth/2+.045);
  }
  function column(p,x,y,z,h,w,c=chalk) {
    box(p,c,x,y+h*.5,z,w*.71,h,w*.71);
    box(p,sand,x,y+.1,z,w,.2,w);
    box(p,bone,x,y+.23,z,w*.88,.07,w*.88);
    box(p,brass,x,y+h-.21,z,w*.81,.075,w*.81);
    box(p,c,x,y+h-.092,z,w,.145,w);
    box(p,bone,x,y+h-.01,z,w*1.16,.066,w*1.16);
  }
  function cap(p,x,y,z,w,d,c=chalk) {
    box(p,clay,x,y-.38,z,w-.24,.24,d-.24);
    box(p,bone,x,y-.295,z,w-.09,.095,d-.09);
    box(p,sand,x,y-.197,z,w-.14,.11,d-.14);
    box(p,c,x,y-.072,z,w,.144,d);
  }
  function pendant(p,x,y,z,size) {
    cyl(p,brass,x,y,z,.064,.064,.11,8);
    cyl(p,copper,x,y-size*.33,z,.018,.018,size*.66,6);
    jewel(p,gold,x,y-size*.77,z,size*.125,size*.29);
    ball(p,glow,x,y-size*1.08,z,.04);
  }
  function anchor(p,x,y,z,w,d,h,c=rose) {
    box(p,c,x,y-h/2,z,w,h,d);
    box(p,bone,x,y-h,z,w+.13,.145,d+.13);
    box(p,clay,x,y-h-.138,z,w*.87,.145,d*.87);
    box(p,c,x,y-h-.30,z,w*.71,.19,d*.71);
    box(p,peacock,x,y-h-.485,z,w*.5,.185,d*.5);
    box(p,brass,x,y-h-.62,z,w*.32,.115,d*.32);
    pendant(p,x,y-h-.67,z,.63);
  }
  function recess(p,x,y,z,w,h,pointed=true,c=rose,interior=ink) {
    const r=w*.38, rise=r*(pointed ? 1.42 : 1), spring=h-rise-.15;
    const g = group(p,x,y,z);
    box(g,interior,0,h/2,0,w,h,.04);
    arch(g,0,spring,.105,2*r,rise,h,.19,c,pointed,bone);
    for (const a of both) {
      box(g,c,a*(w/2+r)*.5,h/2,.105,w/2-r,h,.19);
      box(g,bone,a*(r+.032),spring/2,.214,.07,spring,.047);
      box(g,chalk,a*(r+.025),spring,.22,.14,.084,.08);
    }
    box(g,bone,0,0,.14,w+.04,.095,.27);
    lozenge(g,gold,0,spring+.05,.042,w*.19);
    lozenge(g,glow,0,spring+.05,.063,w*.10);
  }
  function post(p,x,y,z,s=1) {
    const g = group(p,x,y,z); g.scale.setScalar(s);
    box(g,bone,0,.18,0,.2,.36,.2);
    box(g,chalk,0,.36,0,.26,.11,.26);
    cyl(g,brass,0,.45,0,.05,.105,.08,8);
    ball(g,gold,0,.525,0,.069);
  }
  function rail(p,x,y,z,len,turn=0,s=1) {
    const g = group(p,x,y,z,turn);
    for (const a of both) post(g,a*len/2,0,0,s);
    box(g,sand,0,.077*s,0,len,.154*s,.14*s);
    box(g,chalk,0,.298*s,0,len,.082*s,.137*s);
    const n = Math.ceil(len/(.28*s));
    for (let i=1;i<n;++i) box(g,bone,len*(i/n-.5),.2*s,0,.073*s,.244*s,.089*s);
  }
  function pavement(p,x,y,z,r,base=peacock) {
    cyl(p,gold,x,y+.014,z,r,r,.034,32);
    cyl(p,base,x,y+.032,z,r*.945,r*.945,.018,32);
    ring(p,gold,x,y+.044,z,r*.81,.012);
    for (let j=0;j<8;++j) {
      const a=TAU*j/8;
      const g=group(p,x,y+.052,z,a);
      jewel(g,j%2 ? brass : gleam,0,0,r*.41,r*.104,.009,r*(j%2 ? .21:.36));
    }
    cyl(p,gold,x,y+.058,z,r*.19,r*.19,.015,8);
  }
  function banner(p,x,y,z,w,h,turn=0) {
    // Keep stone facade clean without ornate banners.
  }
  function finial(p,x,y,z,s) {
    // Minimal flat parapet cap.
  }
  function dome(p,x,y,z,r) {
    // Clean stepped geometric block roof instead of ornate onion cupola.
    const g = group(p,x,y,z); g.scale.setScalar(r);
    box(g,peacock,0,.18,0,1.45,.36,1.45);
    box(g,sand,0,.46,0,.95,.22,.95);
  }
  function pavilion(x,y,z,r,high) {
    const p = group(stone,x,y,z); p.scale.setScalar(r);
    const side=.812, spring=high ? 1.04 : .86, top=spring+1.035;
    for (const i of both) for (const j of both) column(p,side*i,0,side*j,spring,.34);
    for (let i=0;i<4;++i) {
      const g=group(p,0,0,0,i*Q);
      arch(g,0,spring,side,1.38,.84,top,.24,chalk,true,sand);
      for (const a of both) box(g,chalk,side*a,(spring+top)/2,side,.245,top-spring,.246);
      for (let j=-3;j<=3;++j) lozenge(g,brass,j*.24,top+.09,.998,.094);
    }
    box(p,peacock,0,top+.093,0,1.98,.19,1.98);
    box(p,chalk,0,top+.248,0,2.23,.14,2.23);
    box(p,gold,0,top+.33,0,2.135,.037,2.135);
    for (const i of both) for (const j of both) finial(p,.93*i,top+.34,.93*j,.53);
    cyl(p,jade,0,top+.425,0,.89,.98,.183,24);
    dome(p,0,top+.47,0,.883);
    if (high) {
      const lamp=group(p,.256,.621,.699,.33);
      cyl(lamp,gold,0,.667,0,.023,.023,1.401);
      jewel(lamp,glow,0,0,0,.149,.288);
      ring(lamp,gold,0,0,0,.251,.027,false);
      jewel(lamp,gold,0,-.34,0,.068,.117);
    }
  }


  // The elevated waterway turns twice around the open well of the machine.
  const canal = .72, rear = -3.82, head = -8;
  function viaduct(x,z,turn,len,n,y) {
    const p = group(stone,x,y,z,turn), bay=len/n;
    for (let i=0;i<n;++i) {
      const mid = bay*(i+.5);
      arch(p,mid,-1.62,0,bay-.43,1.13,-.24,1.18,sand,false,chalk);
      lozenge(p,clay,mid-bay*.41,-.677,.603,.168);
    }
    for (let i=0;i<=n;++i) {
      const X=i*bay;
      box(p,sand,X,-.918,0,.436,1.39,1.18);
      if (i===0 || i===n) continue;
      for (const a of both) column(p,X,-4.47,.378*a,2.855,.52,bone);
      box(p,rose,X,-3.03,0,.344,2.84,.70);
      box(p,clay,X,-4.5,0,.68,.26,1.35);
      box(p,bone,X,-4.71,0,.5,.185,1.16);
      pendant(p,X,-4.8,0,.74);
    }
    box(p,bone,len/2,-.191,0,len,.207,1.33);
    box(p,jade,len/2,-.053,0,len,.103,1.07);
    for (const a of both) {
      box(p,chalk,len/2,.002,.613*a,len,.2,.18);
      box(p,gold,len/2,-.32,.614*a,len,.042,.025);
      for (let i=0;i<=n;++i) post(p,bay*i,.084,.6*a,.63);
    }
  }
  viaduct(head,rear,0,5.55,2,canal);
  viaduct(-2.45,rear,0,6.7,3,canal);
  viaduct(head,rear,-Q,4.92,2,canal);
  anchor(stone,head,canal-.2,rear,1.62,1.62,4.43);
  cap(stone,head,canal,rear,1.95,1.95);
  for (const x of both) for (const z of both) post(stone,head+x*.804,canal,rear+z*.804);
  anchor(stone,-2.45,canal-.21,rear,1.77,1.81,4.03,rose);
  cap(stone,-2.45,canal,rear,2.18,2.18);
  pavilion(-2.45,canal,rear,.804,true);
  banner(stone,-2.45,.507,rear+1.078,.748,2.11);
  anchor(stone,head,canal-.19,1.14,1.48,1.53,3.69,rose);
  cap(stone,head,canal,1.14,1.89,1.94);
  pavilion(head,canal+.045,1.19,.756,false);
  for (const a of both) box(stone,chalk,head+a*.72,canal+.054,1.47,.235,.19,1.49);
  box(stone,peacock,head,canal+.006,1.35,1.19,.088,1.68);
  box(stone,leaf,head,canal+.057,1.35,1.14,.019,1.75);

  function tree(x,y,z,s) {
    // Keep clean low-poly plinth without foliage clutter.
    const p=group(stone,x,y,z); p.scale.setScalar(s);
    box(p,bone,0,.12,0,.62,.24,.62);
  }
  function cypress(x,y,z,h) {
    // Clean architectural silhouette.
  }
  function vine(x,y,z,h,count) {
    // Keep architecture crisp without hanging foliage clutter.
  }
  cypress(-8.699,canal,rear-.132,.904); cypress(-8.312,canal,rear-.699,1.219);
  vine(-5.24,canal+.06,rear+.72,1.21,5);
  vine(-1.88,canal,rear+1.094,1.43,3);
  vine(-7.19,canal+.04,2.124,1.38,3);


  const L=-4.16, R=4.16, floor=-1.68, summit=2.73, goalZ=-5.44;
  const stair1={ x:L, from:3.47, to:.93, base:floor, top:0, n:10 };
  const stair2={ x:R, from:-.94, to:-4.36, base:0, top:summit, n:14 };
  function flight({x,from,to,base,top,n}) {
    const h=(top-base)/n, dz=(from-to)/n;
    const p=group(stone,x,base,from,Q);
    const len=from-to, rise=top-base;
    slab(p,sand,[[0,0],[len,rise],[len,rise-.56],[0,-.56]],1.436,0,0,0);
    for (const a of both) {
      rod(p,bone,[0,-.47,a*.712],[len,rise-.47,a*.712],.061);
      rod(p,brass,[0,-.335,a*.719],[len,rise-.335,a*.719],.025);
    }
    for (let j=0;j<n;++j) {
      const cx=(j+.5)*dz, cy=(j+1)*h;
      box(p,j%2 ? rose : sand,cx,cy-h*.73,0,dz,h*1.46,1.475);
      box(p,chalk,cx-.013,cy-.033,0,dz+.034,.066,1.54);
      for(const a of both) {
        box(p,bone,cx,cy+.021,a*.708,dz+.016,.147,.167);
        if (j%3===1) lozenge(p,brass,cx,cy-.108,a*.75,.079);
      }
    }
  }
  flight(stair1); flight(stair2);
  // Arrival pier, hollow loggias and the two abutments.
  anchor(stone,L,floor-.26,4.45,2.15,1.81,1.77,rose);
  cap(stone,L,floor,4.45,2.68,2.08,bone);
  pavement(stone,L,floor,4.49,.902);
  for (const a of both) {
    const p=group(stone,L+a*.527,floor-1.904,5.346);
    recess(p,0,0,0,1.057,1.428,true,rose,plum);
    rail(stone,L+1.17*a,floor,4.444,1.69,Q,.91);
  }
  vine(L-.827,floor+.005,5.491,.817,4);
  vine(L+.97,floor,5.51,1.18,3);
  for (const x of [L,R]) {
    const dark=x<0 ? jade : rose;
    anchor(stone,x,-.24,0,1.97,1.61,3.545,dark);
    cap(stone,x,0,0,2.36,1.9);
    const front=group(stone,x,-3.476,.788);
    recess(front,0,0,.026,1.418,2.995,true,dark,ink);
    const side=group(stone,x,-3.476,0,Q);
    recess(side,0,0,.986,1.385,2.995,false,dark,plum);
    for (const a of both) {
      box(stone,bone,x+a*.874,-1.94,.80,.122,2.989,.163);
      post(stone,x+a*.91,0,.775,.92);
      post(stone,x+a*.91,0,-.775,.92);
    }
    pavement(stone,x,.001,0,.591,jade);
  }
  rail(stone,L,0,-.813,1.52,0,.78);
  rail(stone,R,0,.818,1.52,0,.78);
  // Terraced planters tucked into the outside bends.
  anchor(stone,-5.892,-.995,1.375,1.454,1.525,1.78,clay);
  cap(stone,-5.892,-.74,1.375,1.98,2.055);
  tree(-5.94,-.74,1.35,.908);
  vine(-6.353,-.74,2.411,.73,4);
  cypress(-5.43,-.74,.72,.81);
  anchor(stone,6.68,-.88,-.862,2.13,2.04,2.24,rose);
  cap(stone,6.68,-.58,-.862,2.761,2.58);
  tree(6.836,-.58,-.747,1.15);
  cypress(5.829,-.58,-1.493,1.11); cypress(6.21,-.58,-1.79,1.526);
  rail(stone,7.878,-.58,-.843,2.21,Q,.93);
  vine(7.458,-.58,.435,1.18,6);
  banner(stone,6.454,-.743,.449,.686,1.92);

  const temple=group(stone,R,0,goalZ);
  anchor(temple,0,summit-.29,0,2.122,1.965,6.368,clay);
  for(let j=0;j<4;++j) {
    const face=group(temple,0,0,0,j*Q);
    const z=j%2 ? 1.05 : .966;
    recess(face,0,-3.107,z,1.718,2.664,true,rose,plum);
    for (const a of both) {
      recess(face,a*.477,-.092,z,.952,2.234,true,sand,peacock);
      box(face,bone,a*.918,-1.875,z+.115,.121,2.61,.142);
    }
  }
  cap(temple,0,-.256,0,2.653,2.54,bone);
  box(temple,jade,0,summit-.44,0,2.567,.275,2.336);
  for(let j=-4;j<=4;++j) {
    lozenge(temple,gold,j*.249,summit-.485,1.182,.107);
    lozenge(group(temple,0,0,0,Q),gold,j*.23,summit-.485,1.292,.107);
  }
  cap(temple,0,summit,0,2.843,2.343);
  for(const a of both) {
    rail(temple,1.239*a,summit,0,1.978,Q);
    finial(temple,1.238*a,summit+.4,-.99,.815);
  }
  rail(temple,0,summit,-.99,1.912,0,.79);
  cyl(temple,brass,0,summit+.061,0,.87,.932,.123,12);
  cyl(temple,chalk,0,summit+.137,0,.805,.819,.093,12);
  pavement(temple,0,summit+.184,0,.713);
  // Side portico under the rising stair.
  const under=group(stone,R,-.78,-.86,Q);
  arch(under,1.74,-1.97,0,3.035,1.528,0,1.267,rose,true,bone);
  box(under,bone,1.74,.055,0,3.49,.15,1.417);
  for (let j=0;j<3;++j) {
    const a=1.115+j*.954;
    for (const b of both) column(under,a,.127,b*.486,.359+a*.8,.336,bone);
  }
  vine(R+.867,-.014,.947,1.315,4);
  vine(R+.944,summit,-4.253,1.155,3);
  cypress(-3.269,floor,3.872,.811);


  for (const [x,y,z,w,h] of [
    [L+1.054,floor-1.878,4.45,1.304,1.381],
    [7.736,-2.86,-.862,1.539,1.815],
    [-7.277,-2.918,1.14,1.238,3.176]
  ]) {
    const side=group(stone,x,y,z,Q);
    recess(side,0,0,0,w,h,false,rose,peacock);
    pendant(side,0,h-.64,.128,.53);
  }
  // Clockwork. The upper race turns on a fixed octagonal drum. The forward
  // face of the drum carries the dial and a projecting crank handle.
  const drum=group(stone,0,0,0,.603);
  const oct=(c,y,r1,r2,h)=> {
    const m=cyl(drum,c,0,y,0,r1,r2,h,8);
    m.rotation.y=PI/8;
  };
  oct(peacock,-2.312,1.349,1.29,2.974);
  oct(ink,-3.859,1.436,1.39,.22);
  oct(gold,-3.985,1.379,1.379,.055);
  oct(jade,-4.192,1.306,.887,.357);
  oct(copper,-4.462,.81,.652,.179);
  oct(peacock,-4.67,.677,.398,.255);
  pendant(drum,0,-4.783,0,.749);
  for (let i=0;i<8;++i) {
    const s=group(drum,0,0,0,(i+.5)*PI/4);
    box(s,leaf,0,-2.306,1.293,.089,2.872,.078);
    box(s,brass,0,-3.57,1.32,.179,.246,.113);
    box(s,gold,0,-1.247,1.32,.144,.228,.131);
  }
  oct(brass,-1.01,1.42,1.387,.161);
  oct(bone,-.882,1.463,1.502,.152);
  cyl(drum,ink,0,-.684,0,1.1,1.1,.289,48);
  const bridge=group(scene), drive=group(bridge);
  cyl(drive,brass,0,-.663,0,1.215,1.215,.184,48);
  for(let i=0;i<32;++i) {
    const a=i*TAU/32;
    box(drive,gold,1.242*sin(a),-.667,1.242*cos(a),.14,.168,.184).rotation.y=a;
  }
  cyl(drive,ink,0,-.512,0,1.331,1.252,.155,48);
  ring(drive,gold,0,-.438,0,1.309,.035);
  box(bridge,peacock,0,-.277,0,5.79,.342,1.496);
  box(bridge,brass,0,-.453,0,5.683,.069,1.439);
  box(bridge,bone,0,-.103,0,5.844,.144,1.602);
  for(const a of both) {
    slab(bridge,jade,[[a*.818,-.424],[a*2.829,-.424],[a*2.589,-.575],
      [a*2.19,-.601],[a*1.094,-.982],[a*.818,-.982]],1.206,0,0,0);
    for (const b of both) {
      rail(bridge,1.749*a,0,.716*b,1.79,0,.794);
      box(bridge,gold,a*2.83,-.23,b*.719,.082,.413,.108);
      for(let k=0;k<5;++k) lozenge(bridge,brass,(.921+k*.397)*a,-.299,.752*b,.116);
    }
  }
  for(let j=-6;j<=6;++j) {
    const x=j*.45;
    box(bridge,j%2 ? chalk : bone,x,-.019,0,.439,.047,1.38);
    lozenge(bridge,brass,x,.004,0,.25,true);
    lozenge(bridge,jade,x,.016,0,.173,true);
    for(const a of both) box(bridge,jade,x,.007,a*.495,.436,.018,.074);
  }
  pavement(bridge,0,.014,0,.609);
  bake(bridge);
  const dialY=-2.339;
  const mount=group(drum,0,dialY,1.227);
  function disc(p,c,r,z,h) {
    const m=cyl(p,c,0,0,z,r,r,h,56); m.rotation.x=Q;
  }
  disc(mount,ink,1.183,.018,.225);
  ring(mount,brass,0,0,.152,1.139,.041,false,64);
  for (let j=0;j<32;++j) {
    const a=j*TAU/32;
    box(mount,j%4?brass:gleam,1.071*sin(a),1.071*cos(a),.156,.035,j%4 ? .07:.124,.039).rotation.z=-a;
  }
  const axle=group(scene,0,0,0,.603);
  const wheel=group(axle,0,dialY,1.499);
  ring(wheel,copper,0,0,-.058,.888,.119,false,64);
  ring(wheel,gold,0,0,.041,.919,.077,false,64);
  ring(wheel,brass,0,0,.069,.802,.029,false);
  for (let j=0;j<8;++j) {
    const spoke=group(wheel); spoke.rotation.z=j*TAU/8;
    cyl(spoke,brass,0,.531,0,.048,.094,.658,10);
    cyl(spoke,gleam,0,.699,0,.068,.068,.049,10);
    cyl(spoke,gold,0,.386,0,.093,.106,.083,10);
    ball(spoke,brass,0,.872,.052,.115,.117,.086);
    ball(spoke,gleam,0,.886,.126,.055,.055,.04);
    lozenge(spoke,copper,0,.978,0,.113);
  }
  disc(wheel,copper,.347,.011,.243);
  disc(wheel,gold,.297,.139,.11);
  disc(wheel,peacock,.222,.202,.049);
  ring(wheel,gleam,0,0,.239,.19,.022,false);
  jewel(wheel,aqua,0,0,.249,.118,.154,.078);
  rod(wheel,copper,[.637,.637,.07],[.637,.637,.44],.086,.073);
  ball(wheel,gold,.637,.637,.426,.151,.151,.144);
  ball(wheel,gleam,.618,.668,.552,.063);
  bake(wheel);


  // A parabolic sheet rolls over the lip. The stream coordinates follow
  // flight time instead of distance, so the foam accelerates as it falls.
  const poolY=-3.231, poolZ=3.004, poolX=head;
  // A continuous run of blue tile beneath the reflecting current.
  const flumeShader=`
    varying vec2 flow;
    uniform float uTime, uDusk;
    void main() {
      float x=flow.x+.48*uTime, y=flow.y;
      float s=sin(18.*y+1.8*sin(3.8*x+6.*y)+x*1.1);
      float w=sin(y*76.+4.*sin(x*2.3+y*5.)+.24*sin(x*22.));
      float line=smoothstep(.82,.98,s)*smoothstep(.09,.89,w);
      float glints=smoothstep(.87,.998,cos(35.*x+sin(4.*y)))*
                   smoothstep(.55,.93,sin(40.*y+sin(4.*x)));
      vec3 c=mix(vec3(.04,.565,.637),vec3(.232,.882,.842),
                 .52+.19*s+.08*w+.135*cos(12.*y+x));
      c=mix(c,vec3(.767,1.,.968),.44*line+.84*glints+smoothstep(.44,.51,abs(y))*.56);
      gl_FragColor=vec4(c*mix(vec3(1.),vec3(.39,.61,.84),uDusk),1.);
    }`;
  function channel(x,z,len,turn,h) {
    const mat=new T.ShaderMaterial({
      uniforms:{...globals,run:{value:len}},
      vertexShader:`varying vec2 flow; uniform float run;
        void main(){
          flow=(uv-.5)*vec2(run,1.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:flumeShader
    });
    const mesh=new T.Mesh(new T.PlaneGeometry(len,1.053),mat);
    mesh.rotation.order='YXZ'; mesh.rotation.y=turn; mesh.rotation.x=-Q;
    mesh.position.set(x,canal+h,z); scene.add(mesh);
  }
  channel(-2.04,rear,12.962,0,.027);
  channel(head,-1.057,6.562,Q,.071);
  for (const a of both) {
    box(stone,bone,-2.45,canal+.047,rear+a*.623,2.19,.096,.167);
    box(stone,bone,head-.629,canal+.043,rear+a*.45,.154,.099,.449);
    box(stone,gold,head+a*.617,canal+.078,2.137,.083,.105,.266);
  }
  const falls = [];
  function cascade(x,y,z,w,drop,reach,tail=false,turn=0) {
    const mat = new T.ShaderMaterial({
      uniforms: {...globals, span:{value:w}, fall:{value:drop}, arc:{value:reach}, tail:{value:+tail}},
      transparent:true, depthWrite:false, side:T.DoubleSide,
      vertexShader:`
        varying vec2 v;
        uniform float span,fall,arc,uTime;
        void main(){
          v=vec2(uv.x,1.-uv.y);
          float t=v.y;
          float x=(uv.x-.5)*span*(1.-.09*sin(3.14159*t)+.09*t*t);
          float wobble=.016*sin(t*18.-uTime*6.+x*3.)+.012*sin(x*28.+t*6.-uTime*3.);
          vec3 p=vec3(x+wobble*t,-fall*t*t,arc*t+wobble*(.06+t));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec2 v;
        uniform float uTime,uDusk,tail;
        void main(){
          float x=v.x, f=v.y, t=f-.71*uTime;
          float j=x+.012*sin(13.*t+7.*x)*f;
          float streak=.52*sin(j*32.+t*2.5)+.34*sin(j*89.-t*6.4)+.22*sin(j*135.+t*5.);
          vec3 a=mix(vec3(.035,.64,.73),vec3(.035,.32,.54),uDusk);
          vec3 b=mix(vec3(.36,.96,.91),vec3(.11,.81,.93),uDusk);
          float edge=abs(j-.5)*2.;
          vec3 c=mix(a,b,clamp(.33+streak*.25+.4*edge+.28*f,0.,1.));
          float foam=smoothstep(.61,.78,streak*.68+.34*sin(21.*t+j*4.)+.16*cos(j*81.-t*11.));
          foam+=.35*smoothstep(.45,.8,cos(j*59.+sin(t*15.)))*smoothstep(.4,1.,sin(t*22.));
          foam+=smoothstep(.89,.995,edge)*.84+.75*exp(-pow(abs(f-.092)*13.,2.));
          foam+=(1.-tail)*smoothstep(.87,.99,f)*.68;
          c=mix(c,vec3(.88,1.,.985),clamp(foam,0.,1.));
          gl_FragColor=vec4(c,(.92+.07*streak)*(1.-tail*smoothstep(.24,1.,f)));
        }`
    });
    const m=new T.Mesh(new T.PlaneGeometry(1,1,16,42),mat);
    m.frustumCulled=false; m.renderOrder=3; m.position.set(x,y,z); m.rotation.y=turn;
    scene.add(m); falls.push(m);
  }
  const basin=group(stone,poolX,poolY,poolZ);
  cyl(basin,clay,0,-.601,0,1.431,.951,.774,16);
  cyl(basin,peacock,0,-1.064,0,.951,.699,.202,16);
  cyl(basin,brass,0,-1.234,0,.73,.352,.183,16);
  pendant(basin,0,-1.29,0,.68);
  cyl(basin,jade,0,-.196,0,1.487,1.445,.297,32);
  ring(basin,gold,0,-.218,0,1.457,.043,true,32);
  for(let j=0;j<32;++j) {
    if (j<2 || j>29 || j===7 || j===8) continue;
    const a=(j+.5)*TAU/32;
    box(basin,j%4?chalk:bone,1.425*sin(a),.013,1.425*cos(a),.281,.213,.165).rotation.y=a;
  }
  cascade(head,canal+.069,2.198,1.142,canal+.094-poolY,.737);
  cascade(head,poolY,4.417,1.021,3.75,.63,true);
  cascade(head+1.422,poolY,poolZ,.529,2.772,.406,true,Q);
  const water = new T.ShaderMaterial({
    uniforms: globals,
    vertexShader:`varying vec2 v;
      void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      uniform float uTime,uDusk;
      varying vec2 v;
      void main(){
        float r=length(v);
        float w=sin(v.x*22.+uTime*3.)*sin(v.y*29.+uTime)*.02;
        float rings=sin((r+w)*32.-uTime*4.4);
        vec3 col=mix(vec3(.06,.65,.71),vec3(.20,.932,.848),.55+.32*rings-.37*r);
        float light=smoothstep(.91,.97,rings)*(.44+.433*sin(v.x*18.+v.y*3.))+.8*smoothstep(.91,.99,r);
        col*=mix(vec3(1.),vec3(.42,.715,.918),uDusk);
        gl_FragColor=vec4(mix(col,vec3(.85,1.,1.),light),1.);
      }`
  });
  const pool = new T.Mesh(new T.CircleGeometry(1.468,64),water);
  pool.rotation.x=-Q; pool.position.set(head,poolY,poolZ); scene.add(pool);
  function puffTexture() {
    const paper=document.createElement('canvas');
    paper.width=paper.height=96;
    const ctx=paper.getContext('2d');
    const grad=ctx.createRadialGradient(48,48,0,48,48,48);
    grad.addColorStop(0,'white'); grad.addColorStop(.26,'rgba(255,255,255,.68)');
    grad.addColorStop(.64,'rgba(255,255,255,.16)'); grad.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=grad; ctx.fillRect(0,0,96,96);
    return new T.CanvasTexture(paper);
  }
  const soft=puffTexture();
  function aura(p,c,x,y,z,s,opacity) {
    const m=new T.Sprite(new T.SpriteMaterial({map:soft,color:c,transparent:true,opacity,
      blending:T.AdditiveBlending,depthWrite:false}));
    m.scale.set(s,s,1); m.position.set(x,y,z); m.renderOrder=6;
    p.add(m); return m;
  }
  const vapour=Array.from({length:19},() => {
    const m=aura(scene,0xa5fcff,head,poolY,poolZ,1,.25);
    return {m,offset:rand(),x:rand()*1.36-.68,z:rand()*.61,s:rand()*.74+.49};
  });
  const spray=new T.InstancedMesh(orb,new T.MeshBasicMaterial({color:0xd7fff9}),82);
  const temp=new T.Object3D();
  scene.add(spray); spray.frustumCulled=false;
  function splash(t) {
    for (let i=0;i<spray.count;++i) {
      const a=i*2.39, f=(i*.618+t*(.84+.47*sin(i)))%1, foam=i<39;
      const r=foam ? .19+.35*abs(cos(i*12.4)):.21+.78*f;
      const h=foam ? .073+.055*sin(t*5+a):1.61*f*(1-f)*(.93+.38*cos(i));
      const size=foam ? .119+.05*cos(a+t*3):.045*(1-f*f);
      temp.position.set(head+r*cos(a)*1.27,poolY+h,2.976+r*sin(a)*.84);
      temp.scale.set(size,size*(foam ? .83:1.6),size);
      temp.updateMatrix(); spray.setMatrixAt(i,temp.matrix);
    }
    spray.instanceMatrix.needsUpdate=true;
    for (const b of vapour) {
      const f=(b.offset+t*.537)%1;
      b.m.position.set(head+b.x*(1+f)+.151*sin(6*f),poolY+f*1.08,poolZ+b.z);
      b.m.scale.setScalar(b.s*(.65+f)); b.m.material.opacity=.29*sin(f*PI);
    }
  }
  bake(stone);
  cache.clear();


  // The traveler. Local +Z points out of the face. Sections of the hood
  // bend back above the brow, with a scalloped, wind-swept lower mantle.
  const traveler=group(scene), body=group(traveler), cloak=group(body), hood=group(body);
  const boots=both.map(s=>{
    const g=group(traveler,s*.088,0,0);
    cyl(g,ink,0,.179,0,.045,.038,.245,9);
    ball(g,shadow,0,.063,.033,.058,.067,.099);
    bake(g); return g;
  });
  function cloth(p,c,sections,flute) {
    const n=36, verts=[], elements=[];
    sections.forEach(([y,r,d,z],i)=>{
      for(let j=0;j<n;++j) {
        const a=TAU*j/n, f=1+flute*cos(7*a)*r;
        verts.push(r*f*sin(a),y+flute*r*.51*cos(a),z+d*f*cos(a));
        if(i) {
          const k=(i-1)*n+j, m=(i-1)*n+(j+1)%n;
          elements.push(k,m,k+n,m,m+n,k+n);
        }
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setIndex(elements); geo.computeVertexNormals(); part(p,geo,c,0,0,0);
  }
  cloth(cloak,silk,[[.212,.304,.338,-.077],[.303,.275,.298,-.063],[.565,.194,.177,-.017],
                     [.697,.177,.155,0],[.759,.089,.093,0]],.183);
  cloth(cloak,gold,[[.211,.309,.344,-.077],[.24,.298,.329,-.074]],.183);
  cyl(cloak,ruby,0,.715,0,.191,.229,.099,24);
  jewel(cloak,gold,0,.651,.172,.055,.091,.036);
  bake(cloak);
  ball(hood,silk,0,.916,-.007,.242,.259,.226);
  ball(hood,0x171830,0,.899,.136,.197,.185,.131);
  for(const a of both) ball(hood,glow,a*.076,.904,.258,.018,.032,.012);
  cloth(hood,silk,[[1.008,.309,.329,.013],[1.056,.279,.283,.01],[1.206,.192,.183,-.029],
                    [1.387,.101,.102,-.089],[1.536,.053,.051,-.164],[1.597,.003,.003,-.241]],0);
  const brim=ring(hood,bone,0,1.006,.013,.313,.019); brim.scale.y=1.047;
  jewel(hood,gold,0,1.089,.261,.039,.07,.031);
  ball(hood,gold,0,1.587,-.239,.037);
  bake(hood);
  const scarfGeo=new T.PlaneGeometry(1,1,1,16);
  const scarf=new T.Mesh(scarfGeo,new T.MeshLambertMaterial({color:ruby,side:T.DoubleSide}));
  scarf.castShadow=true; scarf.frustumCulled=false; body.add(scarf);
  const contact=new T.Mesh(new T.PlaneGeometry(.99,.71),
    new T.MeshBasicMaterial({map:soft,color:0x482344,opacity:.64,depthWrite:false,transparent:true}));
  contact.rotation.x=-Q; contact.position.y=.014; traveler.add(contact);

  // The sunstone has a six-sided girdle with alternating triangular facets.
  const beacon=group(scene,R,summit+1.978,goalZ), crystal=group(beacon);
  const layers=[[.668,.0,0],[.176,.388,.28],[-.024,.429,0],[-.648,.0,.31]];
  const facetColor=[0xfffbab,0xffd748,0xfe8830,0xffc223,0xfff383,0xffae18];
  const point=(i,j)=>{
    const [h,r,o]=layers[i], a=(j+o)*PI/3;
    return [r*cos(a),h,r*sin(a)];
  };
  for (let i=0;i<3;++i) for (let j=0;j<6;++j) {
    const a=point(i,j), b=point(i,j+1), c=point(i+1,j), d=point(i+1,j+1);
    const faces = i===0 ? [[a,c,d]] : i===2 ? [[a,c,b]] : [[a,c,b],[b,c,d]];
    faces.forEach((tri,k)=>{
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(tri.flat(),3));
      geo.computeVertexNormals();
      part(crystal,geo,facetColor[(i*2+j+k)%6],0,0,0);
    });
    rod(crystal,gleam,a,c,.012);
  }
  const cut=bake(crystal);
  cut.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  cut.castShadow=false;
  const halo=group(beacon);
  ring(halo,glow,0,0,-.126,.805,.014,false,80);
  for (let i=0;i<12;++i) {
    const a=i*PI/6;
    jewel(halo,glow,.81*cos(a),.81*sin(a),-.125,.036,i%3 ? .036:.075,.015);
  }
  const haloMesh=bake(halo);
  haloMesh.castShadow=false;
  haloMesh.material=new T.MeshBasicMaterial({color:0xfff5a6,transparent:true,opacity:.86,depthWrite:false});
  const orbits=both.map((s,i)=>{
    const m=new T.Mesh(new T.TorusGeometry(.632+i*.121,.014,6,72),
      new T.MeshBasicMaterial({color:0xffec78,transparent:true,depthWrite:false}));
    m.rotation.x=Q; beacon.add(m); return m;
  });
  const radiance=aura(beacon,0xffb12e,0,0,-.32,1.5,.14);
  const glint=aura(beacon,0xffec77,-.21,.191,.352,.35,.18);
  const lightWell=aura(scene,0xffbe2f,R,summit+.458,goalZ,1.1,.12);

  // Camera-facing four-point glints. Shared buffers keep the sky dust,
  // sunstone sparks and the arrival burst on the same draw call.
  const sparkGeo=new T.BufferGeometry(), count=180;
  const sparks=new T.BufferAttribute(new Float32Array(count*3),3);
  const sizes=new T.BufferAttribute(new Float32Array(count),1);
  sparkGeo.setAttribute('position',sparks); sparkGeo.setAttribute('size',sizes);
  const fireflies=new T.Points(sparkGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`attribute float size;
      void main(){gl_PointSize=max(.01,size);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      void main(){
        vec2 d=abs(gl_PointCoord-.5)*2.;
        float a=1.-smoothstep(.6,1.,sqrt(d.x)+sqrt(.76*d.y));
        a+=.31*max(0.,1.-length(d)*1.2);
        gl_FragColor=vec4(1.,.79+.19*a,.22+.55*a,a);
      }`
  }));
  fireflies.renderOrder=9; fireflies.frustumCulled=false; scene.add(fireflies);
  const motes=Array.from({length:count},()=>[rand(),rand(),rand(),rand()]);
  function sparkle(t,age) {
    motes.forEach(([a,b,c,d],i)=>{
      const phase=TAU*a+t*(.57+b), big=sin(phase*3.2)*.5+.5;
      let size;
      if(i<85) {
        sparks.setXYZ(i,22*a-11+.19*sin(phase),((b*13+t*.197)%13)-6,13*c-7);
        size=(2+6*d)*big;
      } else if(i<111) {
        sparks.setXYZ(i,R+cos(phase)*(.48+c*.58),summit+.22+(2.61*b+t*.49)%2.61,goalZ+sin(phase)*.717);
        size=(5+11*d)*big;
      } else {
        const f=clamp((age-.15*c)/(1.27+.55*d)), r=(.52+1.438*a)*(1-pow(1-f,3));
        sparks.setXYZ(i,R+r*cos(TAU*b),summit+1.428+f*(4.53*c+1.33)-3.5*f*f,goalZ+r*sin(TAU*b));
        size=f===0 ? 0 : (10+21*d)*(1-f)*(.48+.52*big);
      }
      sizes.setX(i,size);
      if (size<.66) sparks.setY(i,-100);
    });
    sparks.needsUpdate=sizes.needsUpdate=true;
  }
  // Petals follow a slow helical drift out of the two flowering trees.
  const petals=new T.InstancedMesh(orb,new T.MeshLambertMaterial({color:0xff8379}),44);
  petals.frustumCulled=false; petals.visible=false; scene.add(petals);
  function drift(t) {
    for(let i=0;i<petals.count;++i) {
      const left=i%2===0, f=(i*.38197+t*(.154+.031*cos(i)))%1;
      const a=i*4.742+f*7.72, size=.054*sin(f*PI);
      temp.position.set((left ? -5.94 : 6.836)+.802*sin(a)+f*.83,
        (left ? .64 : 1.08)-4.43*f+.095*sin(a*3),
        (left ? 1.35 : -.747)+.61*cos(a*1.21)+f*1.55);
      temp.rotation.set(a,a*1.7,t*1.2+i);
      temp.scale.set(size,size*.352,size*.67);
      temp.updateMatrix(); petals.setMatrixAt(i,temp.matrix);
    }
    temp.rotation.set(0,0,0);
    petals.instanceMatrix.needsUpdate=true;
  }
  const swifts=[];
  for(let j=0;j<9;++j) {
    const bird=group(scene), wings=[];
    for(const a of both) {
      const g=group(bird);
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute([
        0,0,.03, a*.139,.061,-.019, a*.272,.023,-.148,
        0,0,.03, a*.139,.061,-.019, 0,-.044,-.076],3));
      g.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:0x695266,side:T.DoubleSide})));
      wings.push(g);
    }
    bird.scale.setScalar(.5+rand()*.39); swifts.push({bird,wings});
  }


  // Route distance is measured along the paving. On a tread the foot rises
  // just before the nosing, then stays planted for the rest of the stride.
  const startZ=4.49, corner=startZ, endBridge=corner+R-L, length=endBridge-goalZ;
  const enter=corner-L-2.941, leave=corner-L+2.941;
  const state={
    t:0, autoLoop:!still, turn:0, target:0, start:0, turnAge:0, duration:0, proceed:false,
    travel:0, walk:0, gait:0, face:1.15, rider:null, solved:false,
    hold:0, age:-1, orbit:0, pitch:0, drag:null, weather:0, foot:0, blink:0
  };
  const onSpan=()=>state.travel>enter && state.travel<leave;
  const aligned=()=>state.turn===state.target && abs(state.target%2)===1 && !state.drag?.crank;
  const bridgeAngle=()=>Q*(1-state.turn);
  function floorAt(stair,z) {
    const q=clamp((stair.from-z)/(stair.from-stair.to),0,1)*stair.n;
    const step=Math.floor(q);
    return mix(stair.base,stair.top,(step+smooth((q-step)*3.4))/stair.n);
  }
  function pointOnPath(s) {
    if (s<corner) {
      const z=startZ-s;
      return V(L,floorAt(stair1,z)+.063*(1-smooth((s-.7)*4))+.063*smooth((.68-z)*5),z);
    }
    if(s<endBridge) {
      const x=L+s-corner;
      const y=.065*(1-smooth((abs(x)-.44)*7)+smooth((abs(x)-3.485)*6));
      return V(x,y+.025*(1-smooth((abs(x)-2.86)*10)),0);
    }
    const z=endBridge-s;
    return V(R,floorAt(stair2,z)+.061*(1-smooth((-z-.46)*6))+
      .122*smooth((-z-4.51)*9)+.115*smooth((-z-4.75)*10),z);
  }
  function catchRider() {
    if(onSpan() && state.rider===null) state.rider=bridgeAngle();
  }
  function releaseRider() {
    if(state.rider===null || !aligned()) return;
    if(cos(bridgeAngle()-state.rider)<0) state.travel=enter+leave-state.travel;
    state.face+=bridgeAngle()-state.rider;
    state.rider=null;
  }
  function turnTo(next,duration,proceed=true) {
    catchRider();
    state.start=state.turn; state.target=next; state.turnAge=0;
    state.duration=duration; state.walk=0; state.proceed=proceed;
    if(proceed && duration>0 && !state.autoLoop) A.playStoneClick();
  }
  function begin(auto) {
    Object.assign(state,{autoLoop:auto,turn:0,target:0,duration:0,travel:0,
      gait:0,face:1.15,rider:null,solved:false,hold:0,age:-1,
      orbit:0,pitch:0,drag:null,walk:0,foot:0,blink:0});
    if(auto) turnTo(1,2.35);
  }
  function manual() {
    if(state.autoLoop) {
      state.autoLoop=false; state.walk=0; state.blink=0;
      if(state.duration) {
        const nearest=Math.round(state.turn);
        turnTo(nearest,.4,false);
      }
    }
  }
  function crank() {
    manual();
    const q=state.duration && !state.proceed ? Math.floor(state.turn) : state.target;
    turnTo(q+1,1.22);
  }
  function advance(dt) {
    const s=state;
    if(s.duration>0 && !s.drag?.crank) {
      s.turnAge+=dt;
      const q=clamp(s.turnAge/s.duration);
      s.turn=mix(s.start,s.target,smooth(q));
      if(q>=1) {
        s.turn=s.target; s.duration=0;
        releaseRider();
        A.playStoneClick();
        if(aligned()) {
          A.playChime(587.33,.7,false,.65);
          if(!s.solved && s.proceed) s.walk=1;
        } else if(s.autoLoop) turnTo(s.target+1,2.35);
      }
    }
    if(s.walk && !s.drag?.crank) {
      const previous=s.travel;
      const stair=(s.travel>.885 && s.travel<3.591) ||
        (s.travel>endBridge+.88 && s.travel<endBridge+4.39);
      const speed=stair?1.195:1.746;
      const pace=s.walk*dt*speed;
      let next=clamp(previous+pace,0,length);
      if(!aligned()) {
        if(previous<=enter) next=Math.min(next,enter);
        else if(previous>=leave) next=Math.max(next,leave);
        else next=previous;
      }
      s.travel=next;
      const stride=stair ? .25:.395;
      s.gait+=abs(next-previous)*PI/stride;
      if(s.gait>s.foot+PI) {
        s.foot=s.gait;
        const notes=[392,440,493.88,587.33,659.25,783.99];
        A.playChime(notes[Math.floor(5*next/length)],.176,false,.166);
      }
      if(next===previous || next===0) s.walk=0;
      if(next===length && !s.solved) {
        s.solved=true; s.age=0; s.walk=0; s.hold=2.63;
        A.playChord([523.25,659.25,783.99,987.77,1174.66],1.8);
      }
    }
    if(s.solved) {
      s.age+=dt;
      if(s.autoLoop) {
        s.hold-=dt;
        s.blink=1-smooth(s.hold/.47);
        if(s.hold<=0) {
          s.travel=s.gait=s.foot=0; s.face=1.15; s.age=-1;
          s.solved=false; s.blink=1;
          turnTo(s.target+1,1.66);
        }
      }
    } else if(s.blink) s.blink=clamp(s.blink-dt*2);
  }

  function dress(t,dt) {
    const s=state, walking=!!s.walk && !s.drag?.crank, phase=s.gait;
    const a=pointOnPath(s.travel);
    let facing=1.15;
    if(walking) {
      const b=pointOnPath(clamp(s.travel+s.walk*.28,0,length));
      facing=Math.atan2(b.x-a.x,b.z-a.z);
    } else if(s.solved) facing=.566;
    else if(s.travel>.01) facing=s.face;
    const delta=facing-s.face;
    s.face+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-12*dt));
    const rot=s.rider===null?0:bridgeAngle()-s.rider;
    traveler.rotation.y=s.face+rot;
    traveler.position.copy(a.applyAxisAngle(V(0,1,0),rot));
    traveler.scale.setScalar(.945*(1-.999*s.blink));
    boots.forEach((m,i)=>{
      const f=phase+PI*i;
      m.position.z=walking?sin(f)*.126:0;
      m.position.y=walking?Math.max(0,cos(f))*.123:0;
      m.rotation.x=walking ? .29*sin(f):0;
    });
    body.position.y=walking ? .054*abs(sin(phase)):.013*sin(t*3.11);
    body.rotation.z=walking ? .057*cos(phase):.012*sin(2*t);
    cloak.rotation.x=.031*sin(t*3.47)+(walking ? .11:0);
    hood.rotation.x=(s.solved?-.174:0)+.044*sin(t*2.18);
    hood.rotation.y=.144*sin(t*1.96);
    const pos=scarfGeo.attributes.position;
    for(let i=0;i<pos.count;++i) {
      const f=Math.floor(i/2)/16;
      pos.setXYZ(i,.228*f+.11*sin(6*f-4*t)*f,.74-.239*f+.078*f*sin(t*5-7*f)+(i%2-.5)*.119,
        -.14-f*(walking ? .841:.569));
    }
    pos.needsUpdate=true; scarfGeo.computeVertexNormals();
  }
  const colorA=new T.Color(),colorB=new T.Color();
  function tint(c,a,b,d) { c.lerpColors(colorA.setHex(a),colorB.setHex(b),d); }
  function compose(dt) {
    const s=state, t=s.t, night=dusk.value;
    time.value=t; yaw.value=s.orbit;
    bridge.rotation.y=bridgeAngle(); wheel.rotation.z=-s.turn*Q*2.5;
    const az=.606+s.orbit, elevation=.467+s.pitch;
    const approach=smooth((s.travel-length+2.19)/2.19)*(1-s.blink);
    const aim=.25+(s.autoLoop ? .058*sin(t*.413) : 0)+.368*approach;
    // Fit the halo's whole oscillation envelope, avoiding camera motion at
    // the frequency of the crystal's bob when looking along the stairs.
    const high=(summit+2.01+.89*approach-aim)*cos(elevation)
      -(R*sin(az)+goalZ*cos(az))*sin(elevation)+.931+.127*approach;
    camera.zoom=Math.min(5.98/high,1-.23*abs(s.orbit)-.51*abs(s.pitch)-.075*approach);
    camera.position.set(sin(az)*cos(elevation)*31,aim+31*sin(elevation),cos(az)*cos(elevation)*31);
    camera.lookAt(0,aim,0); camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    tint(skyLight.color,0xfff3fc,0x9fafed,night);
    tint(skyLight.groundColor,0xc294c4,0x8a5a96,night);
    skyLight.intensity=2.02-.49*night;
    tint(sun.color,0xffe4be,0xb1c9ff,night); sun.intensity=3.17-1.428*night;
    tint(rim.color,0x8df5ff,0xff969a,night); rim.intensity=.795+.59*night;
    const pulse=.5+.5*sin(t*3.2), burst=s.age<0?0:Math.exp(-2.18*s.age);
    beacon.position.y=summit+1.918+.089*sin(t*2.24)+.754*approach+.125*burst;
    crystal.rotation.y=.285+t*1.178;
    halo.quaternion.copy(camera.quaternion);
    halo.rotateZ(t*.18); halo.scale.setScalar(.88+.05*pulse+.12*burst);
    haloMesh.material.opacity=.28+.18*pulse;
    orbits.forEach((m,i)=>{
      m.position.y=-.57+i*.174+.069*sin(t*2.61+i);
      m.rotation.y=.072*sin(t*1.53+i*PI);
      m.scale.setScalar(.91+.21*(i?pulse:1-pulse)+.75*burst);
      m.material.opacity=.59+.362*sin(t*2.35+i);
    });
    altarLight.position.copy(beacon.position); altarLight.position.y-=.661;
    altarLight.intensity=2.345+.62*pulse+night*2.927+11*burst;
    radiance.material.opacity=.52+.22*pulse+.33*burst;
    glint.material.opacity=.72+.28*sin(t*4.81);
    lightWell.material.opacity=.347+.19*pulse+.39*burst;
    swifts.forEach(({bird,wings},j)=>{
      const k=j%5, x=(j<5?-7.317:6.75)+k*.485+.623*sin(t*.373+j*.338);
      const y=(j<5?4.694:4.121)+.317*sin(j*1.743)+.21*sin(t*.915+j);
      bird.position.set(cos(az)*x-sin(az)*10, y/cos(elevation)-10*Math.tan(elevation),
        -sin(az)*x-cos(az)*10);
      bird.rotation.y=az+.4*sin(t*.55+j);
      wings[0].rotation.z=-.456*sin(t*4.89+j*1.24);
      wings[1].rotation.z=-wings[0].rotation.z;
    });
    dress(t,dt); splash(t); drift(t); sparkle(t,s.age);
  }
  function step(dt) {
    if(!(dt>0) || !Number.isFinite(dt)) return;
    // Use the same small strides for externally clocked and real-time frames.
    while(dt>0) {
      const h=Math.min(1/60,dt); dt-=h;
      state.t+=h;
      dusk.value=mix(dusk.value,state.weather,1-Math.exp(-h*3.218));
      if(state.autoLoop) state.orbit=.047*sin(state.t*.358);
      advance(h);
      compose(h);
    }
  }
  function draw() { renderer.render(scene,camera); }
  function screen(v) {
    const n=v.clone().project(camera);
    return {x:(1+n.x)*W/2,y:(1-n.y)*H/2};
  }
  function pivot() {
    return screen(V(1.605*sin(.603),dialY,1.605*cos(.603)));
  }
  function pointer(k,x,y) {
    const s=state;
    if(k==='move' && !s.drag && cv.style) {
      const c=pivot();
      cv.style.cursor=Math.hypot(x-c.x,y-c.y)<72?'grab':'pointer';
    }
    if(k==='down') {
      manual();
      const c=pivot();
      s.drag={x,y,c,ox:s.orbit,oy:s.pitch,turn:s.turn,moved:false,
        angle:Math.atan2(y-c.y,x-c.x),dial:Math.hypot(x-c.x,y-c.y)<72};
    } else if(k==='move' && s.drag) {
      const d=s.drag, dx=x-d.x, dy=y-d.y;
      if(Math.hypot(dx,dy)>5) d.moved=true;
      if(!d.moved) return;
      if(d.dial) {
        catchRider(); d.crank=true; s.walk=0; s.duration=0;
        const a=Math.atan2(y-d.c.y,x-d.c.x), diff=a-d.angle;
        d.turn+=Math.atan2(sin(diff),cos(diff))/(Q*2.5);
        s.turn=d.turn; d.angle=a;
      } else {
        s.orbit=clamp(d.ox+dx*.0024,-.475,.475);
        s.pitch=clamp(d.oy+dy*.0011,-.129,.157);
      }
    } else if(k==='up' && s.drag) {
      const d=s.drag; s.drag=null;
      if(d.crank) turnTo(Math.round(s.turn),.397);
      else if(!d.moved) crank();
    }
    compose(0);
  }
  function key(code,down) {
    if(!down) return;
    const s=state;
    manual();
    if(code==='Space' || code==='KeyE') crank();
    if(code==='ArrowLeft' || code==='KeyA') s.orbit=clamp(s.orbit-.102,-.475,.475);
    if(code==='ArrowRight' || code==='KeyD') s.orbit=clamp(s.orbit+.102,-.475,.475);
    if(code==='ArrowUp' || code==='ArrowDown') {
      if(code==='ArrowDown') { s.solved=false; s.age=-1; }
      if(!s.solved && !s.duration) s.walk=code==='ArrowUp'?1:-1;
    }
    if(code==='KeyR') begin(false);
    compose(0);
  }
  window.DAGApp.mount({
    init() {
      if(cv.style) { cv.style.cursor='pointer'; cv.style.touchAction='none'; }
      begin(!still); compose(0);
    },
    step, draw, pointer, key,
    action(i) {
      manual();
      if(i===-1) begin(false);
      if(i===0) crank();
      if(i===1) { state.orbit=state.orbit>.21?0:.341; state.pitch=0; }
      compose(0);
    },
    weather(v) {
      state.weather=clamp(Number(v)||0);
      if(still) { dusk.value=state.weather; compose(0); }
    },
    set(p) {
      if(!p) return;
      manual();
      if(p.reset) begin(false);
      if(p.orbit!==undefined) state.orbit=clamp(+p.orbit,-.475,.475);
      if(p.weather!==undefined) state.weather=clamp(+p.weather);
      if(p.turn) crank();
      compose(0);
    },
    tour() { begin(true); compose(0); },
    clear() {
      if(state.drag?.crank) turnTo(Math.round(state.turn),.374);
      state.drag=null;
    },
    reading() {
      if(state.solved) return '已登顶点燃圣殿光柱 · 按复位重玩';
      if(state.duration || state.drag?.crank) return '黄铜转盘旋转中 · 石桥正在转向';
      if(aligned()) return state.walk ? (state.walk>0?'断桥已视错觉接通 · 行者攀登中':'断桥已接通 · 行者返回中') :
        '断桥已接通 · 按 ↑ 继续攀登';
      return '断桥未连通 · 点击转盘或按空格旋转 90°';
    }
  });
})();

