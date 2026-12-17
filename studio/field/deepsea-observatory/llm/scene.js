(() => {
  const viewport = document.querySelector('#scene');
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  viewport.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x103337, .042);
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 70);
  const target = new THREE.Vector3(0, 1.22, 0);
  const initial = { yaw: -.70, pitch: 1.25, distance: 10.0 };
  const view = { ...initial, cutaway: false, light: 'amber' };
  const upper = new THREE.Group();
  const cabin = new THREE.Group();
  scene.add(upper, cabin);

  let seed = 4130;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const vector = p => new THREE.Vector3(...p);
  const surface = (color, metalness = .1, roughness = .54) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const hull = surface(0x557674, .64, .36);
  const dark = surface(0x293b3c, .62, .51);
  const rim = surface(0xb19b71, .62, .43);
  const ceramic = surface(0xe4d7b0, .29, .45);
  const rubber = surface(0x192527, .08, .87);
  const seat = surface(0xa76d43, .12, .69);
  const stone = [0x20272a, 0x303b3d, 0x323538, 0x3f4440, 0x232c2d].map(c => surface(c, .02, .96));
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x7dc9c8, transparent: true, opacity: .24, metalness: .13, roughness: .15, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xdce6db, emissive: 0xffb258, emissiveIntensity: 2.3 });
  const display = new THREE.MeshStandardMaterial({ color: 0x375c58, emissive: 0x3ba798, emissiveIntensity: 1.05 });

  function mesh(geometry, material, point, parent = scene) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(...point);
    parent.add(object);
    return object;
  }

  function box(dimensions, material, point, parent = scene) {
    return mesh(new THREE.BoxGeometry(...dimensions), material, point, parent);
  }

  function beam(start, end, radius, material, parent = scene, endRadius = radius) {
    const a = vector(start), b = vector(end), delta = b.clone().sub(a);
    const rod = mesh(new THREE.CylinderGeometry(endRadius, radius, delta.length(), 10), material, a.clone().lerp(b, .5).toArray(), parent);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    return rod;
  }

  function cylinder(radius, length, material, point, parent = scene, start = 0, arc = 2 * Math.PI) {
    const part = mesh(new THREE.CylinderGeometry(radius, radius, length, 64, 1, true, start, arc), material, point, parent);
    part.rotation.x = Math.PI / 2;
    return part;
  }

  function ring(radius, tube, z, material, parent = scene, arc = 2 * Math.PI) {
    return mesh(new THREE.TorusGeometry(radius, tube, 12, 70, arc), material, [0, 1.65, z], parent);
  }

  function domePoint(angle, arc) {
    return new THREE.Vector3(1.05 * Math.cos(angle) * Math.sin(arc), 1.65 + 1.05 * Math.sin(angle) * Math.sin(arc), 1.05 + .84 * Math.cos(arc));
  }

  function windowSegment(first, last) {
    const vertices = [], indices = [];
    for (let r = 0; r <= 12; r++) {
      for (let c = 0; c <= 12; c++) {
        vertices.push(...domePoint(first + (last - first) * c / 12, .17 + (Math.PI / 2 - .17) * r / 12).toArray());
        if (r < 12 && c < 12) {
          const i = r * 13 + c;
          indices.push(i, i + 13, i + 14, i, i + 14, i + 1);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    mesh(geometry, glass, [0, 0, 0], upper).renderOrder = 5;
  }

  function tube(points, radius, material, parent) {
    const path = new THREE.CatmullRomCurve3(points);
    return mesh(new THREE.TubeGeometry(path, Math.max(points.length * 2, 8), radius, 8, false), material, [0, 0, 0], parent);
  }

  function makeWater() {
    const buffer = document.createElement('canvas');
    buffer.width = 1280;
    buffer.height = 736;
    const ctx = buffer.getContext('2d');
    const water = ctx.createLinearGradient(0, 0, 120, 736);
    water.addColorStop(0, '#125054');
    water.addColorStop(.57, '#0a3139');
    water.addColorStop(1, '#06191e');
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, 1280, 736);
    for (let i = 0; i < 12; i++) {
      const x = 40 + i * 26, end = x + 470 + random() * 260;
      const shaft = ctx.createLinearGradient(x, 0, end, 650);
      shaft.addColorStop(0, 'rgba(138,221,193,.12)');
      shaft.addColorStop(1, 'rgba(136,214,190,0)');
      ctx.fillStyle = shaft;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(end, 700);
      ctx.lineTo(end + 38 + random() * 45, 700);
      ctx.lineTo(x + 4, 0);
      ctx.fill();
    }
    const shade = ctx.createRadialGradient(575, 280, 145, 625, 340, 735);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,11,18,.56)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 1280, 736);
    const texture = new THREE.CanvasTexture(buffer);
    texture.colorSpace = THREE.SRGBColorSpace;
    scene.background = texture;

    const dots = [];
    for (let i = 0; i < 470; i++) dots.push((random() - .5) * 29, .1 + random() * 12, (random() - .5) * 32);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3));
    scene.add(new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xa6d8cd, size: .028, opacity: .5, transparent: true, depthWrite: false })));
  }

  makeWater();

  const seabed = mesh(new THREE.PlaneGeometry(80, 80), surface(0x102326, 0, 1), [0, -.26, 0]);
  seabed.rotation.x = -Math.PI / 2;
  const ledge = mesh(new THREE.DodecahedronGeometry(2.7), stone[1], [.05, -.13, .13]);
  ledge.scale.set(1.38, .26, .90);
  ledge.rotation.y = .24;
  const talus = new THREE.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 150; i++) {
    const angle = random() * Math.PI * 2;
    const reach = .45 + Math.sqrt(random()) * 8;
    const scale = Math.pow(random(), 2.9) * .69 + .055;
    const elevation = Math.max(-.22, .32 - reach * .15);
    const rock = mesh(talus, stone[i % stone.length], [Math.cos(angle) * reach, elevation, Math.sin(angle) * reach]);
    rock.scale.set(scale * (1 + random()), scale * (.32 + random() * .65), scale * (.85 + random()));
    rock.rotation.set(random() * 3, random() * 4, random() * 3);
  }
  for (let i = 0; i < 14; i++) {
    const x = (i % 7 - 3) * .28 + 2.25, z = .55 + random() * 1.3;
    const stem = .19 + random() * .31;
    const seaLife = surface(i % 3 === 0 ? 0x8c7159 : 0x56746d, 0, .84);
    beam([x, .04, z], [x + .08, stem, z - .18], .012, seaLife);
    beam([x + .04, stem * .55, z - .07], [x - .05, stem + .04, z - .13], .008, seaLife);
  }

  for (const side of [-1, 1]) {
    for (const z of [-.88, .75]) {
      const top = [side * .7, 1.21, z], foot = [side * 1.50, .29, z * 1.35];
      beam(top, foot, .105, hull);
      beam([side * 1.03, .80, z], foot, .055, rim);
      box([.47, .12, .40], dark, [foot[0], .23, foot[2]]);
    }
    beam([side * 1.15, .55, -1.24], [side * 1.15, .55, 1.23], .075, dark);
    box([.30, .24, 1.89], ceramic, [side * 1.02, 1.35, -.22]);
    for (let i = 0; i < 4; i++) box([.32, .025, .08], rubber, [side * 1.02, 1.40, -.71 + i * .25]);
  }
  cylinder(1.09, 2.45, hull, [0, 1.65, -.18], scene, -Math.PI / 2, Math.PI);
  cylinder(1.09, 2.45, hull, [0, 1.65, -.18], upper, Math.PI / 2, Math.PI);
  box([1.80, .12, 2.36], dark, [0, 1.03, -.13], cabin);
  for (let i = 0; i < 9; i++) box([1.66, .025, .058], rim, [0, 1.105, -.99 + .23 * i], cabin);

  const rear = mesh(new THREE.SphereGeometry(1.075, 56, 24, Math.PI, Math.PI), hull, [0, 1.65, -1.41], upper);
  rear.scale.z = .48;
  const rearService = mesh(new THREE.CylinderGeometry(.46, .46, .12, 40), dark, [0, 1.63, -1.92], upper);
  rearService.rotation.x = Math.PI / 2;
  const rearBezel = ring(.47, .045, -2.0, rim, upper);
  rearBezel.position.y = 1.63;
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * 2 / 6 * i;
    const pin = mesh(new THREE.CylinderGeometry(.04, .04, .045, 8), ceramic, [.37 * Math.cos(a), 1.63 + .37 * Math.sin(a), -2.0], upper);
    pin.rotation.x = Math.PI / 2;
  }
  for (const z of [-1.40, -.88, -.25, .38, 1.045]) {
    ring(1.092, z > 1 ? .086 : .043, z, z > 1 ? rim : dark, upper, Math.PI);
    ring(1.092, z > 1 ? .086 : .043, z, z > 1 ? rim : dark).rotation.z = Math.PI;
  }

  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    windowSegment(a, a + Math.PI / 4);
    tube(Array.from({ length: 13 }, (_, j) => domePoint(a, .15 + (Math.PI / 2 - .15) * j / 12)), .033, rim, upper);
  }
  const nose = ring(.169, .028, 1.875, rim, upper);
  nose.position.y = 1.65;
  const porthole = mesh(new THREE.CircleGeometry(.152, 36), glass, [0, 1.65, 1.879], upper);
  porthole.renderOrder = 5;

  for (const x of [-.405, .405]) {
    beam([x, 1.10, -.16], [x, 1.37, -.16], .08, rim, cabin);
    box([.48, .12, .44], seat, [x, 1.32, -.08], cabin);
    box([.45, .48, .15], seat, [x, 1.54, -.28], cabin).rotation.x = -.12;
    box([.26, .14, .12], rubber, [x, 1.83, -.30], cabin);
    for (const side of [-1, 1]) box([.07, .065, .29], dark, [x + side * .23, 1.52, -.09], cabin);
  }
  box([1.43, .14, .29], dark, [0, 1.43, .71], cabin);
  for (const x of [-.55, .55]) beam([x, 1.11, .82], [x, 1.43, .71], .044, rim, cabin);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .43;
    box([.29, .15, .07], display, [x, 1.56, .72], cabin).rotation.x = -.30;
    for (let j = 0; j < 3; j++) box([.025, .014, .026], j === 0 ? lamp : ceramic, [x + .064 * (j - 1), 1.512, .64], cabin);
  }
  box([1.12, .06, .29], rim, [0, 2.23, .05], cabin);
  box([.91, .063, .20], lamp, [0, 2.19, .05], cabin);
  const cabinLight = new THREE.PointLight(0xffb258, 13.0, 4.5, 2.0);
  cabinLight.position.set(0, 2.04, .48);
  cabin.add(cabinLight);
  const spot = new THREE.PointLight(0xb0e3d8, 8, 8, 2);
  spot.position.set(-2.1, 2.30, 3.8);
  scene.add(spot, new THREE.HemisphereLight(0xb6e9df, 0x546a60, 2.0));
  const key = new THREE.DirectionalLight(0xbaf0e3, 2.6);
  key.position.set(-4, 7, 1);
  const edge = new THREE.DirectionalLight(0x63b1b5, 2.3);
  edge.position.set(2, 3, -5);
  scene.add(key, edge);

  function draw() {
    const offset = new THREE.Vector3().setFromSpherical(new THREE.Spherical(view.distance, view.pitch, view.yaw));
    camera.position.copy(target).add(offset);
    camera.lookAt(target);
    renderer.render(scene, camera);
  }

  function setMode(cutaway) {
    view.cutaway = cutaway;
    upper.visible = !cutaway;
    cabin.visible = true;
    for (const [id, pressed] of [['exterior', !cutaway], ['cutaway', cutaway]]) document.getElementById(id).setAttribute('aria-pressed', String(pressed));
    draw();
  }

  function setLight(name) {
    const color = name === 'ice' ? 0x83d6ff : 0xffb258;
    view.light = name;
    lamp.emissive.setHex(color);
    cabinLight.color.setHex(color);
    for (const id of ['amber', 'ice']) document.getElementById(id).setAttribute('aria-pressed', String(id === name));
    draw();
  }

  let drag;
  viewport.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    viewport.setPointerCapture(event.pointerId);
    viewport.focus({ preventScroll: true });
  });
  viewport.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    view.yaw -= (event.clientX - drag.x) * .009;
    view.pitch = THREE.MathUtils.clamp(view.pitch - (event.clientY - drag.y) * .008, .51, 1.55);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    draw();
  });
  viewport.addEventListener('lostpointercapture', () => { drag = undefined; });
  viewport.addEventListener('wheel', event => {
    event.preventDefault();
    view.distance = THREE.MathUtils.clamp(view.distance * Math.exp(event.deltaY * .001), 5, 16);
    draw();
  }, { passive: false });
  viewport.addEventListener('keydown', event => {
    const movement = { ArrowLeft: [-.13, 0], ArrowRight: [.13, 0], ArrowUp: [0, -.10], ArrowDown: [0, .10] }[event.key];
    if (!movement) return;
    event.preventDefault();
    view.yaw += movement[0];
    view.pitch = THREE.MathUtils.clamp(view.pitch + movement[1], .51, 1.55);
    draw();
  });
  document.querySelector('#exterior').onclick = () => setMode(false);
  document.querySelector('#cutaway').onclick = () => setMode(true);
  document.querySelector('#amber').onclick = () => setLight('amber');
  document.querySelector('#ice').onclick = () => setLight('ice');
  document.querySelector('#reset').onclick = () => { Object.assign(view, initial); draw(); };

  function resize() {
    const { width, height } = viewport.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1.3 ? 41 : 34;
    camera.updateProjectionMatrix();
    draw();
  }
  new ResizeObserver(resize).observe(viewport);
  resize();
  window.observatory = {
    inspect: () => ({ ...view, cabinVisible: cabin.visible, exteriorVisible: upper.visible, hull: hull.color.getHex(), hullRoughness: hull.roughness, glass: glass.color.getHex(), glassOpacity: glass.opacity, lamp: lamp.emissive.getHex(), rearPosition: rearService.position.toArray() })
  };
})();
