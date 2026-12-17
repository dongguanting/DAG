'use strict';

// Étoile • a two-register walnut and brass musical automaton
(function () {
  const { cv, W, H, still, syncMode } = window.DAGApp;
  const T = window.THREE, A = window.DAGAudio;
  const PI = Math.PI, TAU = PI * 2, { sin, cos, sqrt, min, max } = Math;
  const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = x => max(0, min(1, x));
  const mix = (a, b, f) => a + (b - a) * f;
  const smooth = u => (u = clamp(u), u * u * (3 - 2 * u));
  let seed = 1701;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;

  const renderer = new T.WebGLRenderer({canvas: cv, antialias: true, preserveDrawingBuffer: true});
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, W / H, .15, 100);
  scene.background = new T.Color(0x181f2b);
  scene.fog = new T.FogExp2(0x181f2b, .0045);

  function studio() {
    // Standard Three.js lighting without studio PMREM softbox reflections.
  }
  studio();

  function place(g, o, x = 0, y = 0, z = 0) {
    o.position.set(x, y, z);
    g.add(o);
    return o;
  }
  const group = (g, ...p) => place(g, new T.Group(), ...p);
  const fixed = group(scene);
  const light = (color, power, ...xyz) => place(scene, new T.DirectionalLight(color, power), ...xyz);
  const keyLight = light(0xfff4e4, 2.05, -6, 11, 6);
  const rim = light(0xa8c2e0, .85, 6, 5, -6);
  const kicker = light(0xd6c6b0, .55, -7, 5, -5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  Object.assign(keyLight.shadow.camera, {left: -8, right: 8, bottom: -7, top: 7, near: .2, far: 30});
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.bias = -.00025;
  keyLight.shadow.normalBias = .018;
  const gallery = place(scene, new T.SpotLight(0xffdfb0, 0, 28, .62, .82, 2), 2, 10, 3);
  const sky = new T.HemisphereLight(0xdce6f2, 0x4b5563, 1.05);
  scene.add(sky);

  // Seeded long-grain veneer, pore relief, hand-brushed metal and slate.
  function canvasMap(w, h, paint, color = false) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = min(8, renderer.capabilities.getMaxAnisotropy());
    if (color) tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  const field = Float32Array.from({length: 65536}, rand);
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    const s = smooth(x - i), t = smooth(y - j);
    const a = i & 255, b = (i + 1) & 255, c = (j & 255) << 8, d = ((j + 1) & 255) << 8;
    return mix(mix(field[c + a], field[c + b], s), mix(field[d + a], field[d + b], s), t);
  }
  function grain(kind, size = 512) {
    const tex = canvasMap(size, size, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      for (let j = 0, k = 0; j < h; ++j) {
        for (let i = 0; i < w; ++i) {
          const u = i / w, v = j / h;
          let r, g, b;
          if (kind === 'brass') {
            r = g = b = 174 + 48 * noise(u * 7, v * 190) + 22 * rand() + 23 * noise(u * 18, v * 18);
          } else if (kind === 'slate') {
            const f = v + .021 * noise(u * 4, v * 3) + .012 * sin(16 * u + 13 * v);
            r = g = b = 117 + 47 * noise(u * 6, f * 21) + 36 * noise(u * 29, f * 114) + 42 * rand();
          } else {
            const f = v + .105 * noise(u * 3, v * 6) + .012 * noise(u * 7, v * 14);
            const ring = sin(155 * f + 3 * noise(u * 7, v * 11));
            const fibers = noise(u * 12, f * 240);
            const t = .34 * noise(u * 5, f * 40) + .38 * fibers + .21 * noise(u * 2, f * 9)
              + .07 * ring - .17 * max(0, ring) ** 9 + .075 * rand();
            if (kind === 'wood') {
              r = 45 + 118 * t; g = 14 + 68 * t; b = 9 + 38 * t;
            } else r = g = b = 222 - 60 * t + 30 * (1 - fibers);
          }
          img.data[k++] = r; img.data[k++] = g; img.data[k++] = b; img.data[k++] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }, kind === 'wood');
    tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping;
    return tex;
  }
  const veneer = grain('wood', 768), pores = grain('pores', 768), brushed = grain('brass');
  const pbr = (color, metalness, roughness, opts) => new T.MeshStandardMaterial({color, metalness, roughness, ...opts});
  const metal = (color, rough = .52) => pbr(color, .42, Math.max(.46, rough));
  const brass = metal(0xc4954c, .52), gold = metal(0xd6ad60, .48), gilt = metal(0xdcba72, .48);
  const antique = metal(0x9a7040, .58), copper = metal(0xa46542, .54);
  const dark = metal(0x4b423c, .62), steel = metal(0x647486, .52);
  const navy = pbr(0x1f2b3a, .15, .68), black = pbr(0x20252e, .18, .65);
  const leather = pbr(0x28323c, .05, .82);
  const wood = pbr(0x5c4334, .05, .78);
  const burl = pbr(0x4d382c, .05, .80);
  const jewel = (tint, glow) => pbr(tint, .15, .42, {emissive: glow, emissiveIntensity: .06});
  const ruby = jewel(0xa6323e, 0xa6323e), blue = jewel(0x327c99, 0x327c99);

  // Reuse turned parts, then batch each rigid assembly in its own local coordinates.
  const geoCache = new Map(), up = vec(0, 1, 0);
  function cached(id, create) {
    if (!geoCache.has(id)) geoCache.set(id, create());
    return geoCache.get(id);
  }
  function mesh(g, geo, mat, x, y, z) {
    const o = new T.Mesh(geo, mat);
    o.castShadow = o.receiveShadow = true;
    return place(g, o, x, y, z);
  }
  function batch(g) {
    g.updateWorldMatrix(true, true);
    const inv = g.matrixWorld.clone().invert(), sets = new Map();
    g.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      if (!sets.has(m)) sets.set(m, {items: [], n: 0, k: 0});
      const set = sets.get(m), geom = o.geometry, n = geom.attributes.position.count;
      set.n += n;
      set.k += geom.index ? geom.index.count : n;
      set.items.push([geom, new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)]);
    });
    g.clear();
    const v = vec(), norm = new T.Matrix3();
    sets.forEach(({items, n, k}, mat) => {
      const data = new T.BufferGeometry();
      const pos = new Float32Array(n * 3), normal = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      const indices = n > 65535 ? new Uint32Array(k) : new Uint16Array(k);
      let base = 0, j = 0;
      for (const [geom, mx] of items) {
        const a = geom.attributes, count = a.position.count;
        norm.getNormalMatrix(mx);
        for (let i = 0; i < count; ++i) {
          v.fromBufferAttribute(a.position, i).applyMatrix4(mx).toArray(pos, 3 * (i + base));
          v.fromBufferAttribute(a.normal, i).applyNormalMatrix(norm).toArray(normal, 3 * (i + base));
          uv[2 * (base + i)] = a.uv.getX(i); uv[2 * (base + i) + 1] = a.uv.getY(i);
        }
        if (geom.index) {
          for (const p of geom.index.array) indices[j++] = p + base;
        } else for (let i = 0; i < count; ++i) indices[j++] = i + base;
        base += count;
      }
      data.setAttribute('position', new T.BufferAttribute(pos, 3));
      data.setAttribute('normal', new T.BufferAttribute(normal, 3));
      data.setAttribute('uv', new T.BufferAttribute(uv, 2));
      data.setIndex(new T.BufferAttribute(indices, 1));
      mesh(g, data, mat);
    });
  }
  function box(g, mat, x, y, z, w, h, d) {
    const o = mesh(g, cached('box', () => new T.BoxGeometry()), mat, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function extrude(shape, h, bevel = .012, res = 8) {
    return new T.ExtrudeGeometry(shape, {depth: h - 2 * bevel, steps: 1,
      bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2,
      curveSegments: res}).translate(0, 0, bevel - h / 2);
  }
  function block(g, mat, x, y, z, w, h, d, b = .025, r = b * 1.6) {
    const geo = cached(['block', w,h,d,b,r].join(), () => {
      const u = w / 2 - b, v = d / 2 - b, a = min(u, v, r);
      const s = new T.Shape();
      s.moveTo(-u + a, -v);
      s.lineTo(u - a, -v); s.quadraticCurveTo(u, -v, u, -v + a);
      s.lineTo(u, v - a); s.quadraticCurveTo(u, v, u - a, v);
      s.lineTo(-u + a, v); s.quadraticCurveTo(-u, v, -u, v - a);
      s.lineTo(-u, -v + a); s.quadraticCurveTo(-u, -v, -u + a, -v);
      const geom = extrude(s, h, b, 4).rotateX(-PI / 2);
      // Continuous grain across both bevels and the visible edge of each board.
      const {position: p, normal: n, uv} = geom.attributes;
      for (let i = 0; i < p.count; i++) {
        const vertical = Math.abs(n.getY(i)) < .55;
        uv.setXY(i, (Math.abs(n.getX(i)) > .65 ? p.getZ(i) : p.getX(i)) / 7.5 + .36,
          vertical ? p.getY(i) / 1.5 + .36 : p.getZ(i) / 3.5 + .5);
      }
      return geom;
    });
    return mesh(g, geo, mat, x, y, z);
  }
  function cyl(g, mat, x, y, z, r, h, segments = 32) {
    const geom = cached('c' + segments, () => new T.CylinderGeometry(1, 1, 1, segments));
    const o = mesh(g, geom, mat, x, y, z);
    o.scale.set(r, h, r);
    return o;
  }
  function disk(g, mat, x, y, z, r, h, segments) {
    const o = cyl(g, mat, x, y, z, r, h, segments);
    o.rotation.x = PI / 2;
    return o;
  }
  function ball(g, mat, x, y, z, r, n = 16) {
    const o = mesh(g, cached('s'+n, () => new T.SphereGeometry(1, n, n * .625)), mat, x,y,z);
    o.scale.setScalar(r);
    return o;
  }
  function lathe(g, mat, x, y, z, profile, segments = 40) {
    const geo = cached(['l',segments,...profile].join(), () =>
      new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), segments));
    return mesh(g, geo, mat, x, y, z);
  }
  function hoop(g, mat, x, y, z, r, thickness, vertical = false, n = 48) {
    const geo = cached(['o', r,thickness,n].join(), () => new T.TorusGeometry(r, thickness, 8, n));
    const o = mesh(g, geo, mat, x,y,z);
    if (!vertical) o.rotation.x = PI / 2;
    return o;
  }
  function rod(g, mat, a, b, r, n = 12) {
    const mid = a.clone().lerp(b, .5);
    const o = cyl(g, mat, mid.x,mid.y,mid.z, r, a.distanceTo(b), n);
    o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    return o;
  }
  function curve(points) {
    const line = new T.CatmullRomCurve3(points.map(p => p.isVector3 ? p : vec(...p)));
    line.arcLengthDivisions = 512;
    return line;
  }
  function tube(g, mat, path, r, n = 48, sides = 10, loop = false) {
    return mesh(g, new T.TubeGeometry(Array.isArray(path) ? curve(path) : path, n, r, sides, loop), mat);
  }
  function bolt(g, x,y,z, r = .054, mat = gold) {
    disk(g, dark, x,y,z, r * 1.26, .018, 16);
    disk(g, mat, x,y,z + .014, r, .024, 16);
    box(g, dark, x,y,z+.027, r*1.46, .011, .003).rotation.z = rand() * PI;
  }
  const floorMat = pbr(0x1f2735, .04, .94);
  const warmth = {value:0};
  const floor = place(scene, new T.Mesh(new T.PlaneGeometry(276,276), floorMat));
  floor.rotation.x = -PI/2;
  floor.receiveShadow = true;
  const pool = place(scene, new T.PointLight(0x285eec, 0, 12), 4, 1.7, -4.2);
  const warmPool = place(scene, new T.PointLight(0xfc792a, 0, 12), -4, 1.5, -3.7);
  const falloff = canvasMap(128,128, (ctx,w,h) => {
    const grad = ctx.createRadialGradient(64,64,0,64,64,64);
    for (const [p,a] of [[0,1],[.17,.78],[.42,.37],[.7,.09],[1,0]]) grad.addColorStop(p,'rgba(255,255,255,' + a + ')');
    ctx.fillStyle = grad;
    ctx.fillRect(0,0,w,h);
  });
  function shade(x,y,z,w,d,strength) {
    const o = place(scene, new T.Mesh(new T.PlaneGeometry(w,d), new T.MeshBasicMaterial({
      map: falloff, color: 0x000000, depthWrite: false, transparent: true, opacity: strength
    })), x,y+.002,z);
    o.rotation.x = -PI/2;
  }
  shade(0,0,0,19,9.3,.97);
  shade(0,0,0,16,7.6,.86);

  // Routed plinth, recessed soundboard, brass-bound corners and bun feet.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 5.7, z = sz * 2.46;
    shade(x,0,z,1.95,1.5,.97);
    lathe(fixed, antique, x,0,z, [[0,0],[.255,0],[.29,.035],[.29,.07],[.24,.09],[.195,.15],[.28,.19],[.29,.215],[0,.215]]);
    hoop(fixed, gold, x,.065,z,.274,.018);
  }
  const tier = (mat,y,h,w,d,b,r) => block(fixed, mat, 0,y,0,w,h,d,b,r);
  tier(burl,.251,.125,12.57,5.92,.033,.29);
  tier(gold,.323,.046,12.54,5.90,.01,.27);
  tier(wood,.465,.25,12.39,5.78,.048,.26);
  tier(antique,.596,.065,12.47,5.85,.016,.26);
  tier(burl,.69,.15,12.65,6.01,.04,.29);
  tier(gold,.769,.033,12.5,5.88,.008,.265);
  tier(wood,.799,.052,12.39,5.77,.014,.25);
  tier(brass,.828,.014,11.98,5.38,.004,.21);
  tier(leather,.84,.024,11.90,5.30,.007,.20);
  for (const sign of [-1,1]) {
    for (const y of [.404,.53]) box(fixed, brass, 0,y,sign*2.895,11.94,.013,.014);
    for (const side of [-1,1]) {
      const corner = group(fixed,side*5.91,0,sign*2.625);
      if (sign === -1) corner.rotation.y = PI;
      const k = sign*side;
      const plate = new T.Shape();
      plate.moveTo(0,.34);
      plate.lineTo(-.51*k,.34); plate.lineTo(-.57*k,.425);
      plate.lineTo(-.71*k,.47); plate.lineTo(-.57*k,.501);
      plate.lineTo(-.51*k,.596); plate.lineTo(0,.596);
      mesh(corner,extrude(plate,.045,.006),antique,0,0,.265);
      for (const offset of [.08,.44]) bolt(corner,-offset*k,.47,.295,.038);
      block(corner,brass,k*.271,.47,-.30,.048,.255,.68,.01);
      lathe(corner, brass,0,0,0, [[.244,.345],[.293,.345],[.293,.37],[.279,.399],[.279,.54],[.293,.56],[.293,.595],[.244,.595]]);
      cyl(corner, gold,0,.833,0,.123,.038);
      cyl(corner, navy,0,.856,0,.083,.018);
      ball(corner, antique,0,.863,0,.056).scale.y = .026;
    }
  }
  block(fixed, burl, 0,1.019,-1.14,11.66,.34,2.78,.052,.19);
  block(fixed, antique, 0,1.18,-1.14,11.78,.09,2.87,.015,.17);
  block(fixed, wood, 0,1.266,-1.14,11.86,.124,2.94,.031,.165);
  block(fixed, brass, 0,1.33,-1.14,11.6,.024,2.7,.006,.142);
  block(fixed, navy, 0,1.35,-1.14,11.52,.026,2.62,.006,.13);
  for (let i = -10; i <= 10; ++i) {
    box(fixed, brass, i*.524,1.028,.264,.084,.084,.018).rotation.z = PI/4;
    for(const s of [-1,1]) box(fixed, gold, i*.524+s*.147,1.028,.267,.12,.011,.015);
  }

  // Brass stringing on the two decks of the cabinet.
  for (const z of [-2.348,-2.297,.065]) box(fixed,antique,0,1.364,z,11.18,.007,.016);
  for (const s of [-1,1]) {
    for(const z of [2.713,2.764]) box(fixed,brass,0,.829,s*z,11.81,.007,.012);
    for(const x of [5.508,5.561]) box(fixed,antique,s*x,1.364,-1.13,.017,.006,2.397);
  }
  for (const x of [-4.425,1.774,4.202]) {
    const z=-1.12;
    for(const r of [.564,.492,.301]) hoop(fixed,antique,x,1.36,z,r,.009,false,52);
    for(let j=0;j<16;++j) {
      const a=TAU*j/16;
      box(fixed,brass,x+.388*cos(a),1.365,z+.388*sin(a),j%2 ? .084 : .148,.005,.022).rotation.y=-a;
    }
  }
  // Collared bearings, flared capitals and fluted walnut columns.
  function pillar(x,z,bottom,top,r,flutes = false,body = wood) {
    const g = group(fixed,x,bottom,z), h = top-bottom;
    const e = min(r*1.65, h*.29);
    cyl(g,body,0,h*.5,0,r,h-e,32);
    if (flutes) {
      for (let i=0; i<14; i++) {
        const a=TAU*i/14;
        cyl(g,antique,r*sin(a),h*.5,r*cos(a),r*.054,h-2*e,8);
      }
    }
    for (const s of [0,1]) {
      const cap = group(g,0,h*s,0);
      cap.rotation.x = PI*s;
      lathe(cap,brass,0,0,0,[[0,0],[1.66,0],[1.66,.13],[1.56,.19],[1.34,.22],[1.26,.34],
        [1.21,.55],[1.06,.68],[1.17,.75],[1.17,.85],[1,.91],[1,1],[0,1]].map(([u,v])=>[u*r,v*e]),28);
      hoop(cap,gold,0,e*.14,0,r*1.61,r*.075,false,28);
      hoop(cap,gilt,0,e*.83,0,r*1.14,r*.067,false,28);
      cyl(cap,dark,0,e*.5,0,r*1.262,e*.09,24);
    }
  }
  function finial(x,y,z,r) {
    lathe(fixed,gold,x,y,z,[[0,0],[r,0],[r,.16*r],[.58*r,.4*r],[.52*r,.82*r],[.76*r,.94*r],[0,1.18*r]],24);
    ball(fixed,brass,x,y+r*1.32,z,.69*r,20);
  }
  pillar(-5.31,-1.47,1.363,4.9,.245,true);
  pillar(-5.31,-1.47,.852,1.25,.215);
  block(fixed, antique,-4.9,4.85,-1.33,1.42,.165,.58,.034,.19);
  block(fixed, gold,-4.9,4.938,-1.33,1.42,.035,.58,.009,.19);
  rod(fixed,brass,vec(-5.24,4.04,-1.43),vec(-4.53,4.82,-1.24),.08);
  const HX = -4.48, HZ = -1.18;
  const bell = group(fixed,HX,0,HZ);
  // A hollow spun bell with a bright rolled rim, meridional flutes and an open throat.
  lathe(bell, brass,0,0,0,[[.284,4.785],[.347,4.785],[.347,4.97],[.4,5.055],
    [.57,5.19],[.81,5.35],[1.028,5.55],[1.128,5.69],[1.172,5.805],[1.195,5.86],
    [1.186,5.905],[1.102,5.905],[1.087,5.79],[1.01,5.64],[.76,5.395],
    [.526,5.241],[.346,5.083],[.284,4.968],[.284,4.785]],96);
  for(const [y,r,w,m] of [[5.89,1.17,.059,gilt],[5.805,1.165,.022,gold],[5.745,1.145,.019,dark],
    [5.694,1.129,.024,gold],[5.08,.428,.035,gold],[4.977,.364,.026,antique],
    [4.826,.351,.027,gilt],[5.522,.88,.012,antique],[5.745,1.06,.014,gold]]) hoop(bell,m,0,y,0,r,w,false,96);
  for(let i=0; i<40; ++i) {
    const a = TAU*i/40;
    tube(bell,i%2?antique:gold,[[.43,5.08],[.572,5.19],[.812,5.35],[1.031,5.55],[1.131,5.7]]
      .map(([r,y])=>[r*cos(a),y,r*sin(a)]),.015,12,6);
  }
  for (let i=0; i<48; ++i) {
    const a = TAU*i/48;
    ball(bell,gold,1.162*cos(a),5.772,1.162*sin(a),.022,8);
  }
  // Cut away the lower face of the spout to let the rolling ball leave the bell.
  const spout=new T.CylinderGeometry(.332,.327,.38,48,1,true,PI-.44,PI+.88);
  mesh(bell,spout,antique,0,4.628,0);
  for(const s of [-1,1]) {
    rod(bell,gold,vec(0,4.47,s*.283),vec(0,4.81,s*.283),.035);
    tube(bell,brass,[[.01,4.47,s*.283],[-.21,4.475,s*.23],[-.335,4.475,0]],.033,14);
  }
  // The mouth of the collector sits flush with the last key.
  const OUT = -5.29, KZ = 1.68;
  lathe(fixed,antique,OUT,.852,KZ,[[.13,0],[.38,0],[.38,.061],[.32,.105],[.33,.215],
    [.55,.427],[.565,.49],[.49,.49],[.252,.234],[.154,.083],[.13,0]],64);
  cyl(fixed,black,OUT,.932,KZ,.207,.035);
  hoop(fixed,gold,OUT,1.336,KZ,.546,.042);
  hoop(fixed,brass,OUT,1.238,KZ,.502,.019);
  hoop(fixed,gold,OUT,.929,KZ,.345,.025);

  // Astronomical chapter ring with engine-turned ground and gilt hour indices.
  const CX = 2.09, CY = 4.36, CZ = -1.8;
  function chapter(ctx,w,h) {
    const c = w/2;
    ctx.translate(c,c);
    ctx.fillStyle = '#081b2b';
    ctx.fillRect(-c,-c,w,h);
    function ring(r, color, line) {
      ctx.strokeStyle = color;
      ctx.lineWidth = line;
      ctx.beginPath();
      ctx.arc(0,0,r,0,TAU); ctx.stroke();
    }
    for (let i=0; i<112; i++) {
      ctx.rotate(TAU/112);
      ctx.strokeStyle = '#225064';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0,133,48,183,.44,0,TAU); ctx.stroke();
    }
    for (let i=100; i<385; i+=12) ring(i, '#173747', 1.7);
    for (const i of [376,382,398,466,494]) ring(i, '#daa650', 2);
    const numbers = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe4a0'; ctx.font = 'bold 52px Georgia, serif';
    for (let i=0; i<120; i++) {
      ctx.fillRect(i%5 ? -1 : -3, -492, i%5 ? 2 : 6, i%5 ? 13:25);
      if (i%10 === 0) ctx.fillText(numbers[i/10],0,-430);
      if (i%10 === 5) {
        ctx.save(); ctx.translate(0,-430); ctx.rotate(PI/4); ctx.fillRect(-6,-6,12,12); ctx.restore();
      }
      ctx.rotate(TAU/120);
    }
  }
  const face = pbr(0xffffff,.34,.42,{map: canvasMap(1024,1024,chapter,true)});
  disk(fixed,wood,CX,CY,CZ-.348,1.736,.251,112);
  disk(fixed,antique,CX,CY,CZ-.215,1.707,.07,112);
  mesh(fixed,new T.CircleGeometry(1.667,128),face,CX,CY,CZ-.17);
  for (const [r,t,m] of [[1.728,.025,brass],[1.658,.047,gilt],[1.605,.011,brass],[1.247,.019,antique]]) {
    hoop(fixed,m,CX,CY,CZ-.159,r,t,true,112);
  }
  for (const [x,y] of [[.08,4.96],[2.09,4.3],[4.23,4.5],[5.34,3.72]]) {
    pillar(x,-2.12,1.363,y,.15,true,burl);
    finial(x,y,-2.12,.144);
  }
  tube(fixed,antique,[[-.55,3.05,-2.23],[-.52,4.71,-2.23],[-.23,5.36,-2.23],
    [.39,5.62,-2.23],[1.12,5.37,-2.23],[2.2,5.19,-2.23],[3.94,5.41,-2.23],[4.57,5.26,-2.23],
    [5.36,4.47,-2.23],[5.52,3.75,-2.23],[5.55,1.42,-2.23]],.075,96);
  block(fixed,burl,2.21,2.72,-2.26,6.58,.32,.35,.048);
  block(fixed,brass,2.21,2.89,-2.26,6.62,.059,.39,.015);
  // Winding arbor and recessed rosette on the back of the movement.
  const back=group(fixed,CX,CY,CZ-.483);
  back.rotation.y=PI;
  disk(back,navy,0,0,.005,1.367,.034,96);
  for(const r of [1.63,1.542,1.391,1.304,.869,.821,.563,.478]) {
    hoop(back,r===1.391 ? gilt : brass,0,0,.024,r,r===1.391 ? .034 : .013,true,96);
  }
  for(let i=0;i<48;++i) {
    const petal=group(back);
    petal.rotation.z=TAU*i/48;
    box(petal,brass,1.199,0,.03,i%2 ? .114 : .169,.013,.015);
    if(i%4===0) {
      bolt(petal,1.495,0,.021,.049);
      for(const s of [-1,1]) {
        tube(petal,gold,[[.494,0,.041],[.716,s*.094,.042],[.901,s*.083,.042],[1.13,0,.041]],.013,12,6);
      }
      box(petal,gilt,.99,0,.046,.061,.061,.022).rotation.z=PI*.25;
    }
  }
  disk(back,antique,0,0,.064,.393,.117,64);
  disk(back,gold,0,0,.138,.361,.045,64);
  disk(back,steel,0,0,.184,.251,.074,32);
  const winder=group(scene,CX,CY,CZ-.632);
  disk(winder,brass,0,0,-.214,.122,.49,12);
  for (const s of [-1,1]) {
    hoop(winder,gold,s*.253,0,-.445,.241,.053,true);
    disk(winder,gold,s*.089,0,-.445,.121,.103,24);
  }
  hoop(winder,gilt,0,0,-.38,.148,.029,true,32);
  disk(winder,dark,0,0,-.522,.092,.051,20);
  batch(winder);
  const wheels = [];
  function gear(x,y,z,teeth,spokes,mat,previous,angle=0,module=.07) {
    const radius = teeth*module/2, pitch = TAU/teeth, rimRadius = radius-.066 - module;
    let phase=0, speed=.28;
    if (previous) {
      const span=radius+previous.radius;
      x=previous.x+span*cos(angle); y=previous.y+span*sin(angle);
      // Align a tooth with a space on the common pitch line. Preserve that phase for all time.
      phase = angle+PI - (PI - (angle-previous.phase)*previous.teeth)/teeth;
      speed = -previous.speed*previous.teeth/teeth;
    }
    const g=group(scene,x,y,z), shape=new T.Shape();
    const baseRadius = radius*cos(PI/9);
    const inv = r => {
      const t = Math.acos(min(1,baseRadius/r));
      return Math.tan(t)-t;
    };
    for(let i=0; i<teeth; ++i) {
      const a=i*pitch;
      const point = (theta,r,first=false) => shape[first?'moveTo':'lineTo'](r*cos(theta),r*sin(theta));
      point(a-pitch*.5,radius-module*1.14,i===0);
      for(const sign of [-1,1]) {
        for(let k=0; k<=4; ++k) {
          const r = radius + module*mix(-.98,.9,sign<0?k/4:1-k/4);
          point(a + sign*(pitch*.226+inv(radius)-inv(r)),r);
        }
      }
    }
    shape.closePath();
    const hub = radius*.28, arc=TAU/spokes;
    for(let i=0; i<spokes; ++i) {
      const hole = new T.Path(), a=i*arc, b=a+arc, s=.087, f=.196;
      hole.absarc(0,0,rimRadius,a+s,b-s,false);
      hole.bezierCurveTo(.85*rimRadius*cos(b-s),.85*rimRadius*sin(b-s),hub*1.2*cos(b-f),hub*1.2*sin(b-f),
        hub*cos(b-f),hub*sin(b-f));
      hole.absarc(0,0,hub,b-f,a+f,true);
      hole.lineTo(rimRadius*cos(a+s),rimRadius*sin(a+s));
      hole.closePath();
      shape.holes.push(hole);
    }
    mesh(g,extrude(shape,.119,.009,5),mat);
    hoop(g,gold,0,0,.063,rimRadius+.031,.012,true,64);
    hoop(g,antique,0,0,.061,radius-module*.95,.009,true,64);
    for (let i=0;i<spokes;++i) {
      const a=i*arc;
      const spoke=group(g);
      spoke.rotation.z=a;
      const r=radius*.69;
      if(radius>.59) {
        box(spoke,antique,r*.79,0,.064,r*.58,.021,.008);
        disk(spoke,dark,r*1.126,0,.065,.039,.009,16);
        disk(spoke,gilt,r*1.126,0,.072,.022,.014,12);
      }
      if (radius>1) bolt(spoke,radius*.909,0,.067,.036);
    }
    disk(g,antique,0,0,.061,hub*.97,.079,48);
    hoop(g,gold,0,0,.096,hub*.95,.018,true);
    disk(g,navy,0,0,.098,hub*.766,.034);
    disk(g,brass,0,0,.125,hub*.57,.058,12);
    disk(fixed,brass,x,y,z-.21,hub*.47,.75);
    disk(fixed,dark,x,y,z+.17,hub*.436,.036);
    hoop(fixed,gilt,x,y,z+.19,hub*.38,.016,true,28);
    const gem = ball(fixed,radius>.68?ruby:blue,x,y,z+.19,hub*.318,24);
    gem.scale.z*=.56;
    disk(fixed,brass,x,y,z-.55,hub,.065);
    batch(g);
    const wheel={x,y,z,radius,teeth,phase,speed,g};
    wheels.push(wheel);
    return wheel;
  }
  const drive = gear(CX,CY,CZ,36,8,brass);
  const pinion = gear(0,0,CZ,22,6,gilt,drive,.116);
  gear(0,0,CZ,14,5,copper,pinion,-.58);
  gear(0,0,CZ,16,5,gold,drive,PI-.318);
  const px=-3.41, py=3.775;
  pillar(px,-.56,1.363,py,.123,true,navy);
  pillar(-2.18,-.67,1.363,2.79,.134,true,burl);
  rod(fixed,brass,vec(px,py,-.49),vec(-2.18,2.79,-.49),.077);
  rod(fixed,antique,vec(-2.18,2.79,-.54),vec(-1.07,2.2,-.54),.087);
  const escape=gear(-2.18,2.79,-.15,24,6,gilt,null,0,.063);
  escape.speed=-.49;
  gear(0,0,-.15,14,4,copper,escape,-.57,.063);
  disk(fixed,brass,px,py,-.164,.131,.91);
  const pendulum = group(scene,px,py,.23);
  for(const x of [-.058,.058]) cyl(pendulum,gold,x,-.924,0,.026,1.82,16);
  cyl(pendulum,steel,0,-.924,0,.044,1.82);
  disk(pendulum,antique,0,0,0,.19,.15);
  disk(pendulum,gilt,0,0,.081,.148,.063);
  bolt(pendulum,0,0,.119,.074);
  // Anchor, forked pallets and a concentric lenticular bob.
  tube(pendulum,brass,[[0,0,-.10],[.32,.035,-.12],[.74,-.09,-.18],[1.18,-.16,-.25]],.05,20);
  for(const x of [.74,1.15]) {
    rod(pendulum,brass,vec(x,-.105,-.226),vec(x+.035,-.299,-.35),.044);
    box(pendulum,ruby,x+.038,-.29,-.35,.114,.077,.103);
  }
  const bob=group(pendulum,0,-1.69,0);
  disk(bob,antique,0,0,0,.47,.17,64);
  hoop(bob,gilt,0,0,.077,.443,.046,true,64);
  disk(bob,navy,0,0,.09,.408,.041,64);
  hoop(bob,brass,0,0,.121,.336,.017,true);
  ball(bob,gold,0,0,.12,.302,40).scale.z=.105;
  for (let i=0; i<36; i++) {
    const a=TAU*i/36;
    box(bob,gilt,.373*cos(a),.373*sin(a),.12,i%3 ? .031 : .059,.012,.012).rotation.z=a;
  }
  cyl(bob,gold,0,-.506,0,.076,.106,20);
  batch(pendulum);

  const SCALE = [293.66,329.63,369.99,440.00,493.88,587.33,659.25,739.99,880.00,987.77];
  const COLORS = [0xff0929,0xff4904,0xff9c00,0xffdf05,0x7add05,0x00e77d,0x00ebe5,0x0095ff,0x313cff,0xb32aff];
  const bars = [], pipes = [];
  const firstKey = -4.37, spacing=.524;
  const heightAt = x => 1.416+(x-firstKey)*.089;
  const keyTilt = .256;
  const coreLight = color => new T.MeshBasicMaterial({color, toneMapped:false});
  function glow(g,color,size,alpha) {
    const mat = new T.SpriteMaterial({map:falloff, color, blending:T.AdditiveBlending,
      depthWrite:false, transparent:true, toneMapped:false, opacity:alpha});
    const o = place(g, new T.Sprite(mat));
    o.scale.setScalar(size);
    return o;
  }
  // Each key has its own floating cut-glass cover, a luminous underlay and two sprung mounts.
  for (let i=0;i<10;++i) {
    const x = firstKey+spacing*i, y=heightAt(x), length=2.18-i*.059;
    const color = new T.Color(COLORS[i]);
    const cradle=group(fixed,x,y,KZ), key=group(scene,x,y,KZ);
    cradle.rotation.order=key.rotation.order='ZXY';
    key.rotation.z=cradle.rotation.z=Math.atan(.089);
    key.rotation.x=cradle.rotation.x=keyTilt;
    block(cradle,antique,0,-.245,0,.515,.091,length+.094,.021,.05);
    block(cradle,black,0,-.184,0,.493,.048,length+.043,.016,.035);
    for (const s of [-1,1]) {
      const z = s*(length*.5-.142);
      cyl(fixed,antique,x,(y-.245-z*sin(keyTilt)+.834)/2,KZ+z*cos(keyTilt)-.052,
        .072,max(.04,y-.245-z*sin(keyTilt)-.834),16);
      cyl(cradle,brass,0,-.155,z,.088,.101,16);
      block(cradle,gold,0,-.094,s*(length*.5+.018),.51,.162,.082,.023);
      box(cradle,gilt,s*.244,-.139,0,.02,.044,length);
    }
    const muted = color.clone().lerp(new T.Color(0x6b7480), .24);
    const live = pbr(muted, .14, .48, {emissive:muted, emissiveIntensity:.07});
    const glass = pbr(muted.clone().multiplyScalar(.92), .12, .42, {emissive:muted, emissiveIntensity:.04});
    block(key,live,0,-.095,0,.422,.085,length-.069,.024,.047);
    const pane=block(key,glass,0,-.079,0,.452,.13,length,.022,.035);
    pane.castShadow=true;
    for (const s of [-1,1]) {
      const z = s*(length*.5-.152);
      cyl(key,dark,0,.003,z,.054,.01,16);
      cyl(key,gilt,0,.015,z,.036,.02,12);
      box(key,brass,0,-.025,s*(length*.5-.061),.403,.013,.019);
    }
    const halo=glow(scene,muted,0.85,0), flash=glow(scene,0xfff2cc,.38,0);
    halo.position.set(x,y+.09,KZ+.13);
    flash.position.set(x,y+.072,KZ+.18);
    bars.push({x,y,key,glass,live,color:muted,freq:SCALE[i],halo,flash,age:10});
  }
  // Two short-lived lamps are shared by the most recent strikes.
  const sparks = [0,1].map(() => place(scene,new T.PointLight(0xffffff,0,1.58,2)));
  let sparkIndex = 0;
  function strike(i,route,age=0,silent=false) {
    const b=bars[i];
    b.age=age;
    const lamp = sparks[sparkIndex++%sparks.length];
    lamp.userData.bar=b;
    lamp.position.set(b.x,b.y+.29,KZ+.16);
    lamp.color.copy(b.color).lerp(new T.Color(1,1,1),.28);
    if (!silent) {
      ++st.notes;
      A.playChime(b.freq,route ? .78 : .95, (i%2===1)!==!!route, route ? .52 : .6);
    }
  }
  function ringOut() {
    for (let i=0;i<10;++i) {
      const b=bars[i], t=b.age, f=Math.exp(-t*7.5);
      b.key.position.y=b.y-.083*Math.exp(-t*13)*(1.08-cos(53*t));
      b.key.rotation.x=keyTilt+sin(58*t)*.083*f;
      b.key.rotation.z=Math.atan(.089)+.036*sin(76*t)*f;
      b.live.emissiveIntensity=.06+.65*f;
      b.glass.emissiveIntensity=.03+.45*f;
      b.halo.material.opacity=.18*f;
      b.flash.material.opacity=.45*f;
      b.flash.scale.set(.9*f+.15,.25*f+.08,1);
      pipes[i].rotation.z=sin(t*16)*Math.exp(-t*3.3)*.061;
    }
    for (const lamp of sparks) lamp.intensity=lamp.userData.bar ? .35*Math.exp(-lamp.userData.bar.age*13) : 0;
  }

  // A graduated rank of open-ended resonators in a recessed sound chest.
  block(fixed,burl,3.32,1.454,1.572,4.83,1.185,.34,.051,.105);
  block(fixed,navy,3.32,1.467,1.76,4.41,1.112,.093,.026);
  block(fixed,wood,3.32,2.126,2.052,4.85,.168,.79,.032,.114);
  block(fixed,gold,3.32,2.221,2.052,4.87,.043,.812,.011,.128);
  block(fixed,brass,3.32,2.047,2.053,4.78,.049,.824,.011,.093);
  for(const x of [1.036,5.607]) {
    pillar(x,2.137,.852,2.065,.145,true,burl);
    finial(x,2.238,2.051,.111);
  }
  for(let i=0;i<10;++i) {
    const x=1.472+i*.41, z=2.257, h=1.01-.055*i;
    box(fixed,antique,x,1.424,1.819,.023,1.101,.023);
    hoop(fixed,gold,x,2.014,z,.062,.015,true,20);
    bolt(fixed,x,2.123,2.448,.036);
    const pipe=group(scene,x,1.962,z);
    hoop(pipe,brass,0,0,0,.053,.014,true,20).rotation.y=PI/2;
    lathe(pipe,brass,0,0,0,[[.113,-h],[.163,-h],[.163,.04-h],[.14,.082-h],
      [.14,-.122],[.153,-.105],[.153,-.065],[.135,-.052],[.093,-.041],[.05,-.017],[0,-.017]],32);
    cyl(pipe,dark,0,.063-h,0,.116,.016,28);
    hoop(pipe,gold,0,.011-h,0,.158,.015,false,32);
    hoop(pipe,gilt,0,.073-h,0,.144,.011,false,32);
    hoop(pipe,gold,0,-.068,0,.149,.014,false,32);
    hoop(pipe,antique,0,-.137,0,.14,.009,false,32);
    box(pipe,dark,0,-.206,.135,.112,.063,.014);
    box(pipe,gilt,0,-.235,.143,.114,.014,.011);
    batch(pipe);
    pipes.push(pipe);
  }

  // Curves describe the centre between the rails. Use a horizontal gauge with a
  // small amount of cant at each turn instead of the spline's twisting Frenet frame.
  const radius=.254, wire=.049, gauge=.179;
  const lift=sqrt((radius+wire)**2-gauge**2);
  const fork=[-1.55,4.169,-.728], merge=[1.283,2.456,2.124];
  const inlet=curve([[HX,4.457,HZ],[-4.05,4.423,-1.165],[-3.26,4.369,-1.04],[-2.31,4.217,-.761],fork]);
  const routeA=curve([fork,[-.91,4.105,-.927],[.162,3.934,-1.277],[1.047,3.681,-.974],
    [2.241,3.46,-.467],[3.54,3.403,-.45],[4.62,3.344,-.438],[5.357,3.226,-.104],
    [5.746,3.069,.672],[5.709,2.96,1.531],[5.201,2.805,2.255],
    [4.262,2.68,2.612],[3.157,2.598,2.632],[2.007,2.53,2.372],merge]);
  const routeB=curve([fork,[-.988,3.928,-.433],[-.344,3.545,.37],[.564,3.267,.585],
    [1.835,3.179,.179],[2.684,3.112,.186],[3.273,3.028,.57],[3.366,2.96,1.102],
    [3.044,2.854,1.505],[2.294,2.712,1.727],merge]);
  const lipX=.514, endX=-4.712;
  const outfeed=curve([merge,[1.009,2.278,2.057],[.748,1.977,1.812],[lipX,heightAt(lipX),KZ]]);
  const keyboard=curve([[lipX,heightAt(lipX),KZ],[endX,heightAt(endX),KZ]]);
  const catchment=curve([[endX,heightAt(endX),KZ],[-4.98,1.349,KZ],[OUT,1.166,KZ],[OUT,.738,KZ]]);
  const cant = (line,u) => line===routeA ? -.155*Math.exp(-((u-.673)**2)/.017)
    : line===routeB ? -.139*Math.exp(-((u-.675)**2)/.024) : 0;
  function section(line,u) {
    const p=line.getPointAt(u), t=line.getTangentAt(u), h=vec(-t.z,0,t.x).normalize();
    const a=cant(line,u), sideways=h.clone().multiplyScalar(cos(a));
    sideways.y=sin(a);
    const normal=vec().crossVectors(sideways,t).normalize();
    return {p,t,sideways,normal};
  }
  function track(line, supports, color=gold) {
    const length=line.getLength(), count=Math.ceil(length/.095);
    const left=[],right=[];
    for(let i=0;i<=count;++i) {
      const {p,sideways}=section(line,i/count);
      left.push(p.clone().addScaledVector(sideways,gauge));
      right.push(p.clone().addScaledVector(sideways,-gauge));
    }
    for(const rail of [left,right]) tube(fixed,color,rail,wire,count,12);
    const crossbars=Math.max(2,Math.round(length/.525));
    function saddle(u,anchor) {
      const {p,t,sideways,normal}=section(line,u);
      const q=p.clone().addScaledVector(normal,-.081);
      const a=q.clone().addScaledVector(sideways,-.245), b=q.clone().addScaledVector(sideways,.245);
      rod(fixed,anchor?brass:antique,a,b,anchor ? .058 : .037);
      for (const s of [-1,1]) {
        const foot=q.clone().addScaledVector(sideways,s*gauge);
        const c=p.clone().addScaledVector(sideways,s*gauge);
        rod(fixed,brass,foot,c,.05);
        if(anchor) {
          rod(fixed,gilt,c.clone().addScaledVector(t,-.045),c.clone().addScaledVector(t,.045),.063);
          ball(fixed,gold,...(s>0?b:a).toArray(),.057,12);
        }
      }
      return q;
    }
    for (let j=0;j<crossbars;j++) {
      const u=(j+.5)/crossbars;
      if (!supports.some(s=>Math.abs(s[0]-u)*length<.218)) saddle(u,false);
    }
    for (const [u,bottom,r=.067] of supports) {
      const p=saddle(u,true);
      if(bottom===2.242 && p.z>2.4) {
        block(fixed,brass,p.x,2.217,(p.z+2.29)/2,.227,.062,p.z-2.013,.015);
      }
      pillar(p.x,p.z,bottom,p.y,r,false,steel);
      if (p.y-bottom>.66) hoop(fixed,gold,p.x,p.y-.32,p.z,r*1.11,.019,false,20);
    }
  }
  track(inlet,[[.019,1.363,.103],[.935,1.363,.103]]);
  track(routeA,[[.164,1.363,.092],[.353,1.363,.083],[.509,1.363,.087],[.663,.852,.106],
    [.805,2.242,.073],[.908,2.242,.064]]);
  track(routeB,[[.317,.852,.082],[.546,.852,.074],[.751,.852,.067]],gilt);
  track(outfeed,[[.785,.852,.069]]);
  // Low, interrupted safety wires leave the glass playing surface exposed to the ball.
  for(const s of [-1,1]) {
    const z=KZ+s*.321;
    const a=vec(endX,heightAt(endX)+.042,z), b=vec(lipX,heightAt(lipX)+.042,z);
    rod(fixed,brass,a,b,.017);
    for(const i of [0,3,6,9,10]) {
      const x=firstKey+(i-.5)*spacing, y=heightAt(x);
      cyl(fixed,antique,x,y-.11,z,.026,.30,12);
      ball(fixed,gilt,x,y+.056,z,.035,12);
    }
  }

  // A pivoting tongue and red counterweighted selector on an enamel quadrant.
  const switchSeat=group(fixed,...fork);
  cyl(switchSeat,antique,0,-.154,0,.448,.102,64);
  cyl(switchSeat,navy,0,-.097,0,.415,.03,64);
  hoop(switchSeat,gilt,0,-.081,0,.425,.022);
  for(let i=-6;i<=6;++i) {
    const a=PI/2+i*.118;
    box(switchSeat,gilt,.368*cos(a),-.074,.368*sin(a),i%3 ? .045 : .086,.014,.012).rotation.y=-a;
  }
  const tongue=group(scene,...fork);
  cyl(tongue,brass,0,-.055,0,.122,.11);
  const blade=group(scene,...fork);
  blade.rotation.order='YXZ';
  block(blade,brass,.396,-.038,0,.836,.068,.117,.021);
  block(tongue,gilt,0,-.043,.33,.159,.083,.692,.024);
  cyl(tongue,antique,0,.027,.593,.144,.116,32);
  hoop(tongue,gold,0,.079,.593,.129,.025);
  cyl(tongue,gold,0,.216,.593,.052,.29,24);
  ball(tongue,ruby,0,.383,.593,.152,32);
  hoop(tongue,brass,0,.305,.593,.126,.017);
  hoop(tongue,gold,0,.249,.593,.069,.017);
  for(const s of [-1,1]) {
    cyl(switchSeat,brass,s*.379,-.145,.525,.064,.231,16);
    ball(switchSeat,s===1?blue:ruby,s*.379,-.021,.525,.051,16);
    rod(switchSeat,antique,vec(s*.189,-.152,.308),vec(s*.379,-.152,.525),.057);
  }
  // Curved braces transmit the load of each long rail to its supporting columns.
  function brace(a,b,depth) {
    const p=vec(...a), q=vec(...b);
    const spine=[p, p.clone().lerp(q,.19), p.clone().lerp(q,.50), p.clone().lerp(q,.81), q];
    spine[1].y+=depth*.72; spine[2].y+=depth; spine[3].y+=depth*.72;
    tube(fixed,antique,spine,.06,32);
    tube(fixed,gilt,spine.map(v=>vec(v.x,v.y,v.z+.048)),.018,32,6);
  }
  brace([-4.425,3.44,-1.176],[-3.41,3.759,-.556],.33);
  brace([-3.41,3.759,-.556],[-1.746,3.43,-.733],.351);
  brace([.618,2.502,-1.16],[3.097,2.175,-.435],.76);
  brace([3.097,2.175,-.435],[5.23,2.24,-.201],.618);
  for (const [x,y,z] of [[-4.425,3.44,-1.176],[-1.746,3.43,-.733],[.618,2.502,-1.16],
    [3.097,2.175,-.435],[5.23,2.24,-.201]]) {
    cyl(fixed,brass,x,y,z,.135,.169);
    for (const s of [-1,1]) hoop(fixed,gilt,x,y+.075*s,z,.131,.014,false,24);
    bolt(fixed,x,y,z+.129,.041);
  }
  for(const w of wheels) {
    if (w===drive || w.z>-.4) continue;
    rod(fixed,brass,vec(w.x,w.y,w.z-.55),vec(w.x,2.881,-2.26),.084);
    bolt(fixed,w.x,2.741,-2.079,.064);
  }
  batch(tongue);
  batch(fixed);
  geoCache.clear();

  // Parameterise motion by distance, accelerating on the grades. Both paths use
  // the same entry, switch instant, and final run across the keyboard.
  function run(line, from, to) {
    const length=line.getLength(), duration=2*length/(from+to), count=Math.ceil(length*52);
    const samples=[];
    for(let i=0;i<=count;++i) {
      const u=i/count, {p,t}=section(line,u);
      const a=cant(line,u), l=line===keyboard || line===catchment ? radius : lift;
      p.addScaledVector(vec(-t.z,0,t.x).normalize(),-sin(a)*l);
      p.y+=l*cos(a)/sqrt(max(.68,1-t.y*t.y));
      samples.push(p);
    }
    return {
      duration,
      timeAt(u) {return 2*length*u/(from+sqrt(from*from+(to*to-from*from)*u));},
      at(time,out) {
        const f=clamp(time/duration);
        const k=count*clamp(f*(2*from+(to-from)*f)/(from+to)), j=min(count-1,Math.floor(k));
        return out.copy(samples[j]).lerp(samples[j+1],k-j);
      }
    };
  }
  const throat=run(inlet,3.1,4.12), paths=[run(routeA,4.12,5.5),run(routeB,4.12,5.5)];
  const slope=run(outfeed,5.5,4.21), keys=run(keyboard,4.21,3.12), drain=run(catchment,3.12,3.74);
  const wind=.59, splitAt=wind+throat.duration;
  const keyboardAt=paths.map(p=>splitAt+p.duration+slope.duration);
  const exitAt=keyboardAt.map(t=>t+keys.duration+drain.duration);
  const notesAt=bars.map(b=>keys.timeAt((lipX-b.x)/(lipX-endX)));
  function sample(time,route,out) {
    if(time<wind) {
      const t=clamp(time/wind), a=TAU*(.245+1.19*t);
      const r=.8*(1-smooth(t/.831));
      const y=5.075+.79*r+.382*(1-smooth(t/.24))-.371*smooth((t-.791)/.209);
      return out.set(HX+r*cos(a),y,HZ+r*sin(a));
    }
    if (time<splitAt) return throat.at(time-wind,out);
    const after=time-splitAt-paths[route].duration;
    if (after<0) return paths[route].at(time-splitAt,out);
    if (after<slope.duration) return slope.at(after,out);
    if (after<slope.duration+keys.duration) return keys.at(after-slope.duration,out);
    return drain.at(after-slope.duration-keys.duration,out);
  }

  // Dichroic ribbons and bubbles trapped inside optically thick glass.
  const marbleColors=[
    [0x36c4ff,0x0058e5,0x47ecff], [0xffb62b,0xff4a04,0xffee7a],
    [0x60ffe8,0x009a8a,0xa1fff9], [0xff5382,0xc3034a,0xffc878],
    [0x809aff,0x3818fc,0x9afcff], [0xe6fcff,0x239bc1,0xf9ffff]
  ];
  const marbleGeo=new T.SphereGeometry(radius,48,32);
  function ribbon(turn) {
    const v=[],ix=[];
    for (let i=0;i<=40;++i) {
      const y=(i/20-1), r=.224*sqrt(max(0,1-y*y)), a=y*2.78+turn;
      for(const j of [-1,1]) {
        const t=a+j*.551;
        v.push(r*cos(t),.237*y,r*sin(t));
      }
      const k=2*i;
      if (i) ix.push(k-2,k-1,k,k-1,k+1,k);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setIndex(ix); g.computeVertexNormals();
    return g;
  }
  const vanes=[ribbon(0),ribbon(PI)], poolOfBalls=[];
  const glintTex=canvasMap(64,64,(ctx,w,h)=>{
    const grad=ctx.createRadialGradient(32,32,0,32,32,32);
    grad.addColorStop(0,'white'); grad.addColorStop(.12,'#ffefbacc'); grad.addColorStop(.4,'#ffc86542');
    grad.addColorStop(1,'#ff990000'); ctx.fillStyle=grad; ctx.fillRect(0,0,w,h);
  });
  const beadMaterial=pbr(0xffefbe,.62,.12);
  function makeBall(index) {
    const [tint,accent,glowColor]=marbleColors[index%marbleColors.length];
    const g = group(scene);
    const material=pbr(tint, .32, .30, {emissive:accent, emissiveIntensity:.06});
    mesh(g,marbleGeo,material);
    const geom=new T.BufferGeometry(), count=27;
    const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
    const colors=[];
    for (let i=0;i<count;++i) {
      const k=(1-i/count)**1.32;
      colors.push(1.7*k,.86*k,.201*k);
    }
    geom.setAttribute('position',pos);
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const trail=place(scene,new T.Points(geom,new T.PointsMaterial({map:glintTex,transparent:true,
      size:.464,opacity:.87,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})));
    trail.frustumCulled=false;
    const streak=new T.Line(geom,new T.LineBasicMaterial({transparent:true,opacity:.57,
      blending:T.AdditiveBlending,vertexColors:true,depthWrite:false}));
    streak.frustumCulled=false;
    trail.add(streak);
    trail.visible=g.visible=false;
    return {g,trail,pos,age:0,route:0};
  }
  for (let i=0;i<8;i++) poolOfBalls.push(makeBall(i));

  const yaw0=.147, pitch0=.325;
  const st={t:0,route:0,marbles:[],notes:0,yaw:yaw0,pitch:pitch0,drag:null,
    autoTimer:0,flipTimer:0,autoDemo:!still,queue:0,gap:0,delay:0,next:0,mood:0,target:0,lever:.411,velocity:0};
  const axis=vec(), delta=vec(), trailPoint=vec();
  function pose(m,rolling) {
    const p=m.g.position;
    delta.copy(p).negate();
    sample(m.age,m.route,p);
    if (rolling) {
      delta.add(p);
      axis.crossVectors(up,delta).normalize();
      m.g.rotateOnWorldAxis(axis,delta.length()/radius);
    }
    for(let i=0;i<m.pos.count;++i) {
      sample(max(0,m.age-.0086*i),m.route,trailPoint);
      m.pos.setXYZ(i,trailPoint.x,trailPoint.y+.004*sin(i*1.74),trailPoint.z);
    }
    m.pos.needsUpdate=true;
    m.trail.visible=!still && m.age>.084;
  }
  function spawn(age=0,route=st.route,quiet=false) {
    if(st.marbles.length>=8) return false;
    while(poolOfBalls[st.next%8].g.visible) st.next++;
    const m=poolOfBalls[st.next++%8];
    m.route=route;
    m.age=age;
    m.pace=1;
    m.g.rotation.set(age*4,.86+age*.936,age*2.51);
    m.g.visible=true;
    pose(m,false);
    st.marbles.push(m);
    if(!quiet) A.playStoneClick();
    return true;
  }
  function flip() {
    st.route=1-st.route;
    st.flipTimer=0;
    A.playStoneClick();
  }
  function mechanism(dt) {
    const target=st.route?-.546:.411;
    st.velocity+=(645*(target-st.lever)-35*st.velocity)*dt;
    st.lever+=st.velocity*dt;
    blade.rotation.y=tongue.rotation.y=st.lever;
    blade.rotation.z=mix(-.097,-.412,clamp((.411-st.lever)/.957));
    const beat=st.t*4.67+.97;
    pendulum.rotation.z=.269*sin(beat);
    winder.rotation.z=.54-st.t*.084;
    const pulse=.102*sin(beat*2);
    for(const w of wheels) {
      w.g.rotation.z=w.phase+w.speed*(st.t-(w.z===-.15 ? .96 : .15)*pulse);
    }
  }
  function queueDrops(n,delay=.29) {
    st.queue=min(12,st.queue+n);
    st.gap=delay;
    st.autoTimer=0;
    release();
  }
  function release() {
    if(st.delay<=0 && st.queue && spawn()) {
      --st.queue;
      st.delay=st.gap;
      st.autoTimer=0;
    }
  }
  // Stagger entries to the common run. A ball can catch up via the shorter
  // route when the selector changes during a cascade.
  function choosePath(m) {
    m.route=st.route;
    const arrivals=[];
    for (const other of st.marbles) {
      if (other===m || other.age<splitAt) continue;
      const bendLeft=max(0,splitAt+paths[other.route].duration-other.age);
      arrivals.push(keyboardAt[other.route]-other.age+bendLeft*(1/other.pace-1));
    }
    let delay=0;
    for(const t of arrivals.sort((a,b)=>a-b)) {
      const gap=keyboardAt[m.route]-m.age+delay-t;
      if(Math.abs(gap)<.219) delay+=.219-gap;
    }
    const bend=paths[m.route].duration;
    m.pace=bend/(bend+delay);
  }
  function animate(dt) {
    st.t+=dt;
    st.delay-=dt;
    if (st.autoDemo) {
      st.yaw=yaw0+.237*sin(st.t*.322);
      st.pitch=pitch0+.048*sin(st.t*.446);
      st.flipTimer+=dt;
      if(st.flipTimer>=4.6-1e-9) flip();
    }
    mechanism(dt);
    for (const b of bars) b.age+=dt;
    for(let j=st.marbles.length-1;j>=0;--j) {
      const m=st.marbles[j], old=m.age;
      m.age+=dt*(old>=splitAt && old<splitAt+paths[m.route].duration ? m.pace : 1);
      if (old<splitAt && m.age>=splitAt) choosePath(m);
      const start=keyboardAt[m.route];
      if(m.age>=start) {
        for (let i=9;i>=0;--i) {
          const hit=start+notesAt[i];
          if(old<hit && m.age>=hit) strike(i,m.route,m.age-hit);
        }
      }
      if(m.age>=exitAt[m.route]) {
        m.g.visible=m.trail.visible=false;
        st.marbles.splice(j,1);
      } else pose(m,true);
    }
    if(st.queue>0) release();
    else if (!still) {
      st.autoTimer+=dt;
      if(st.autoTimer>=.8-1e-9 && spawn()) { st.autoTimer=max(0,st.autoTimer-.8); st.delay=.276; }
      st.autoTimer=min(st.autoTimer,.8);
    }
    st.mood+=(st.target-st.mood)*(1-Math.exp(-3*dt));
  }
  const coolFloor=new T.Color(0x141c2c), warmFloor=new T.Color(0x30201c);
  const coolTint=new T.Color(0x5d94ff), warmTint=new T.Color(0xffdfa1);
  function lightStudio() {
    const u=st.mood;
    warmth.value=u;
    rim.color.copy(coolTint).lerp(warmTint,u);
    rim.intensity=4.04-2.16*u;
    pool.intensity=21*(1-u);
    warmPool.intensity=12+u*20;
    keyLight.intensity=2.93-.81*u;
    kicker.intensity=2.1+u;
    gallery.intensity=410*u;
    floorMat.color.copy(coolFloor).lerp(warmFloor,u);
    renderer.toneMappingExposure=.95+.066*u;
  }
  // Fit the projected hull of the cabinet and both high points at every inclination.
  const hull=[];
  for(const x of [-1,1]) for(const z of [-1,1]) {
    hull.push([6.28*x,.198,2.93*z],[5.95*x,0,2.65*z],[6.28*x,.795,2.93*z]);
  }
  for(let i=0;i<20;++i) {
    const a=TAU*i/20;
    hull.push([HX+1.23*cos(a),6.03,HZ+1.23*sin(a)],[HX+.81*cos(a),6.32,HZ+.81*sin(a)],
      [CX+1.75*cos(a),CY+1.75*sin(a),CZ-.47]);
  }
  hull.push([5.81,3.54,1.58],[5.1,4.95,-2.15],[4.11,5.5,-2.16],[-5.72,5,-1.89]);
  function view() {
    const a=st.yaw, b=st.pitch, c=cos(b);
    const target=2.51+.08*b;
    let dist=19.32;
    const tan=Math.tan(camera.fov*PI/360);
    for(const [x,y,z] of hull) {
      const front=x*sin(a)+z*cos(a), depth=front*c+(y-target)*sin(b);
      const height=(y-target)*c-front*sin(b), side=x*cos(a)-z*sin(a);
      dist=max(dist,depth+max(Math.abs(height)/.911,Math.abs(side)*H/(W*.947))/tan);
    }
    camera.position.set(dist*sin(a)*c,target+dist*sin(b),dist*cos(a)*c);
    camera.lookAt(0,target,0);
  }
  function reset() {
    for(const m of poolOfBalls) m.g.visible=m.trail.visible=false;
    for (const b of bars) b.age=10;
    for (const lamp of sparks) lamp.userData.bar=null;
    sparkIndex=0;
    Object.assign(st,{t:0,route:0,notes:0,yaw:yaw0,pitch:pitch0,drag:null,marbles:[],autoTimer:0,
      flipTimer:0,autoDemo:!still,queue:0,delay:0,next:0,lever:.411,velocity:0});
    spawn(wind+throat.timeAt(.39),0,true);
    spawn(splitAt+paths[0].timeAt(.169),0,true);
    spawn(splitAt+paths[1].timeAt(.314),1,true);
    spawn(splitAt+paths[0].timeAt(.437),0,true);
    spawn(splitAt+paths[1].timeAt(.673),1,true);
    spawn(splitAt+paths[0].timeAt(.894),0,true);
    spawn(keyboardAt[0]+notesAt[3]+.021,0,true);
    strike(3,0,.021,true);
    mechanism(0); ringOut(); view(); lightStudio();
  }
  function init() { reset(); }
  function step(dt) {
    if(still || !Number.isFinite(dt) || dt<=0) return;
    const count=Math.ceil(dt*90);
    for(let i=0;i<count;i++) animate(dt/count);
    ringOut();
  }
  // A linear HDR buffer preserves the very bright glints on the teeth. Extract
  // only the highlights for a low-resolution diffusion pass, then expose once.
  function optics() {
    if (!renderer.capabilities.isWebGL2 || !renderer.extensions.has('EXT_color_buffer_float')) {
      return () => renderer.render(scene,camera);
    }
    const frame=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4,
      depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType)});
    const matte=()=>new T.WebGLRenderTarget(W/4,H/4,{type:T.HalfFloatType,depthBuffer:false});
    const bright=matte(), blur=matte(), bloom=matte();
    const quad=new T.Mesh(new T.PlaneGeometry(2,2)), lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
    quad.frustumCulled=false;
    function pass(uniforms,fragmentShader,final=false) {
      return new T.ShaderMaterial({
        uniforms,depthTest:false,depthWrite:false,toneMapped:final,
        vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:'varying vec2 v;\n'+fragmentShader
      });
    }
    const px={value:new T.Vector2(1/W,1/H)}, hdr={value:frame.texture};
    const threshold=pass({hdr,px}, `
      uniform sampler2D hdr;
      uniform vec2 px;
      vec3 highlight(vec2 uv) {
        vec3 c = texture2D(hdr,uv).rgb;
        float peak = max(max(c.r,c.g),c.b);
        return c * (smoothstep(.72,2.7,peak)*min(1.,7./max(peak,.001)));
      }
      void main() {
        vec2 d=px*vec2(1.,-1.);
        gl_FragColor=vec4((highlight(v+px)+highlight(v-px)+highlight(v+d)+highlight(v-d))*.25,1.);
      }`);
    const diffusion=pass({tex:{value:null},d:{value:new T.Vector2()}}, `
      uniform sampler2D tex;
      uniform vec2 d;
      void main() {
        vec3 c = texture2D(tex,v).rgb*.227027;
        c += (texture2D(tex,v+d*1.384615).rgb+texture2D(tex,v-d*1.384615).rgb)*.316216;
        c += (texture2D(tex,v+d*3.230769).rgb+texture2D(tex,v-d*3.230769).rgb)*.07027;
        gl_FragColor=vec4(c,1.);
      }`);
    const compose=pass({hdr,px,depth:{value:frame.depthTexture},veil:{value:bloom.texture},
      nearFar:{value:new T.Vector2(camera.near,camera.far)}}, `
      uniform sampler2D hdr,depth,veil;
      uniform vec2 px,nearFar;
      float linearZ(vec2 p) {
        return nearFar.x*nearFar.y/mix(nearFar.y,nearFar.x,texture2D(depth,p).x);
      }
      float horizon(float z,vec2 offset) {
        float dz = z-linearZ(v+px*offset);
        return smoothstep(.012,.087,dz)*(1.-smoothstep(.11,.56,abs(dz)));
      }
      void main() {
        vec3 c=texture2D(hdr,v).rgb;
        float z=linearZ(v), ao=0.;
        vec2 dir=vec2(1.,0.);
        for(int i=0;i<7;i++) {
          vec2 o=dir*(2.+float(i)*1.53);
          float a=horizon(z,o), b=horizon(z,-o);
          ao+=min(a,b)+.26*abs(a-b);
          dir=mat2(.36236,.93204,-.93204,.36236)*dir;
        }
        c *= 1.-.112*ao;
        c += texture2D(veil,v).rgb*.236;
        vec2 edge=(v-.5)*vec2(1.16,1.);
        c *= 1.065-.78*dot(edge,edge);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,true);
    function paint(material,target) {
      quad.material=material;
      renderer.setRenderTarget(target);
      renderer.render(quad,lens);
    }
    return () => {
      renderer.setRenderTarget(frame);
      renderer.render(scene,camera);
      paint(threshold,bright);
      diffusion.uniforms.tex.value=bright.texture;
      diffusion.uniforms.d.value.set(4.7/W,0);
      paint(diffusion,blur);
      diffusion.uniforms.tex.value=blur.texture;
      diffusion.uniforms.d.value.set(0,4.7/H);
      paint(diffusion,bloom);
      paint(compose,null);
    };
  }
  const expose=optics();
  function draw() {
    lightStudio();
    view();
    expose();
  }
  function pointer(k,x,y) {
    if (k==='down') {
      st.autoDemo=false;
      st.drag={x,y,ox:x,oy:y,moved:false};
    } else if (k==='move' && st.drag) {
      const p=st.drag;
      if(Math.hypot(x-p.ox,y-p.oy)>5) p.moved=true;
      st.yaw+=(x-p.x)*.006;
      st.pitch=max(.095,min(1.15,st.pitch+(y-p.y)*.004));
      p.x=x; p.y=y;
    } else if(k==='up') {
      if(st.drag && !st.drag.moved) queueDrops(1);
      st.drag=null;
    }
  }
  function key(code,down) {
    if(!down) return;
    if(code==='Space') queueDrops(1);
    if(code==='KeyE') flip();
  }
  function action(i) {
    if(i===-1) reset();
    if(i===0) queueDrops(5);
    if(i===1) flip();
  }
  function weather(v) {
    st.target=clamp(Number(v)||0);
    if(still) st.mood=st.target;
  }
  function tour() { st.autoDemo=!still; queueDrops(4,.29); }
  function clear() { st.drag=null; }
  function reading() {
    return `轨道 ${st.route ? 'B（旋律变奏）' : 'A（主音阶）'}  ·  运行弹珠 ${st.marbles.length} 颗  ·  已奏 ${st.notes} 音`;
  }
  // The standalone shared handler maps Space to the generic action button.
  // Keep its other bindings, with a single drop for this instrument's Space key.
  if(!syncMode) window.addEventListener('keydown',e=>{
    if(e.code!=='Space') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(!e.repeat) {
      A.ensure();
      key('Space',true);
      draw();
      const {id,dag}=window.DAGApp;
      window.parent.postMessage({reading:reading(),id,dag},'*');
    }
  },true);

  window.DAGApp.mount({ init, step, draw, pointer, key, action, weather, tour, clear, reading });
})();
