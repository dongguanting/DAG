# Flagship Craft Kits (v2.0 Studio Reference Implementations)

Extracted directly from the highest-scoring demos on `dongguanting.github.io/DAG` (`column-wheel`, `crema-lab`, `laguna-run`, `three-ink-press`, `blue-hour-records`, `f18_blackhole`). Copy and adapt these exact primitives instead of falling back to naive boxes, flat canvas fills, or muddy LDR materials.

---

## Kit A — 3D Mechanical / Product Assembly (`Three.js` Studio + Beveled CAD)

Why flagship 3D assemblies (`column-wheel`, `crema-lab`) look like KeyShot / Octane CGI renders instead of plastic Three.js toys:
1. **True HDR Float32 Studio Cyclorama (`FloatType` `DataTexture`)** — dark studio flags (`0.015`) contrasted against **10 luminous strip softboxes (`3.0–7.0` HDR radiance!)**. Never use a clamped `0..255` `CanvasTexture` for metallic `envMap`.
2. **Telephoto Product Camera (`FOV = 18°–26°`)** — eliminates wide-angle distortion and gives Leica macro horological gravitas.
3. **Every Edge Physically Chamfered** — zero raw `BoxGeometry` / sharp `CylinderGeometry`. Always use `ring`, `disc`, `rounded`, `extrude` (with `bevelEnabled: true`), `lathe(96–256)`, `wire` (`TubeGeometry`), `arcPlate` (punched `Shape.holes`), `screw`, `jewel`, and `batch()`.
4. **Grounded Contact AO + Shadow Maps (`2048×2048`)** — radial soft shadow decals under every foot/base + `ShadowMaterial` floor.

```js
// 1. True HDR Float32 Studio Cyclorama (warm=true for brass/walnut, false for chrome/steel)
function installStudioHDR(scene, warm = false) {
  const W = 768, H = 384, data = new Float32Array(W * H * 4);
  const strips = [
    [.025,.194,.28,.89, 4.0], [.205,.223,.37,.86, 3.0], [.29,.414,.50,.91, 6.0],
    [.420,.430,.44,.79, 2.0], [.530,.665,.245,.88, 3.8], [.67,.688,.21,.80, 6.0],
    [.730,.810,.50,.78, .95], [.870,.955,.38,.95, 7.0], [.08,.880,.913,.974, 4.0],
    [.305,.730,.12,.26, 1.6]
  ];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = i / W, b = j / H, k = 4 * (i + j * W);
    let v = b < .36 ? (.015 + .65 * (.36 - b)) : (.022 + .16 * b + .10 * Math.cos(9 * a) ** 2);
    for (const [l, r, d, u, s] of strips) {
      if (a > l && a < r && b > d && b < u)
        v += s * (.18 + .82 * (b - d) / (u - d)) * (.32 + .68 * (a - l) / (r - l));
    }
    data.set([v * (warm ? 1.04 : .86), v * (warm ? .97 : .93), v * (warm ? .88 : 1.09), 1], k);
  }
  const env = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  env.mapping = THREE.EquirectangularReflectionMapping;
  env.needsUpdate = true;
  scene.environment = env;

  const key = new THREE.DirectionalLight(warm ? 0xfff1dc : 0xfff7ed, 2.25);
  key.position.set(-5, 8, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.005;
  key.shadow.bias = -0.00016;
  scene.add(key);
  scene.add(new THREE.DirectionalLight(warm ? 0x9fc4ff : 0xc7dcff, 0.85).position.set(5, 4, -3) && new THREE.DirectionalLight(0xc7dcff, 0.85));
}

// 2. Micro-Beveled CAD Primitives (every chamfer catches 7x HDR strip reflections!)
function makeRing(mat, r, R, d, b = 0.008, n = 96) {
  b = Math.min(b, d * .44, (R - r) * .44); const k = d / 2;
  const pts = [[r+b,-k],[R-b,-k],[R,-k+b],[R,k-b],[R-b,k],[r+b,k],[r,k-b],[r,-k+b],[r+b,-k]];
  const g = new THREE.LatheGeometry(pts.map(([x,y]) => new THREE.Vector2(x,y)), n);
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}
function makeDisc(mat, R, d, b = 0.008, n = 64) {
  b = Math.min(b, d * .46, R * .44); const k = d / 2;
  const pts = [[0,-k],[R-b,-k],[R,-k+b],[R,k-b],[R-b,k],[0,k]];
  const g = new THREE.LatheGeometry(pts.map(([x,y]) => new THREE.Vector2(x,y)), n);
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}
function makeSpokedGear(mat, teethN, pitch, depth, spokes = 6) {
  const R = teethN * pitch, root = R - pitch * 1.19, shape = new THREE.Shape();
  for (let i = 0; i < teethN; i++) {
    for (const [a, rad] of [[-.5,root],[-.31,root],[-.14,R+.92*pitch],[.14,R+.92*pitch],[.31,root]]) {
      const t = (i + a) * Math.PI * 2 / teethN;
      const x = rad * Math.cos(t), y = rad * Math.sin(t);
      if (i === 0 && a === -.5) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
  }
  shape.closePath();
  const h = root * .86, r = root * .26;
  for (let i = 0; i < spokes; i++) {
    const hole = new THREE.Path(), t = i * Math.PI * 2 / spokes, u = t + Math.PI * 2 / spokes;
    hole.absarc(0, 0, h, t + .06, u - .06, false);
    hole.absarc(0, 0, r, u - .16, t + .16, true);
    hole.closePath(); shape.holes.push(hole);
  }
  const b = Math.min(0.004, depth * .25);
  return new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2*b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 6
  }), mat);
}
```
Also include **Exploded View slider**, **Raycast Part Selection + Isolate**, and **`.obj` 3D export** on every mechanical/product assembly!

---

## Kit B — Playable 3D World / Flight / Racing (`laguna-run` Craft Standard)

Why `laguna-run` looks like a Pixar / Studio Ghibli game instead of a low-poly prototype:
1. **True Planar Mirror Reflection Water (`WebGLRenderTarget` + Inverted Mirror Camera)** — reflects bridges, cliffs, architecture, clouds, and vehicles with Fresnel falloff (`pow(1 - dot(N, V), 4)`), animated multi-octave normal perturbation, bridge cast-shadow darkening, and crisp solar glints (`pow(g, 160) * 4`).
2. **Parametric Lofted Surfaces `skin(p, mat, n, k, fn(u,v))`** — sculpts true doubly-curved hulls, cambered airfoil wings, and vaulted stone masonry arches with radial voussoirs (NEVER raw `DodecahedronGeometry` rock blobs or flat `BoxGeometry` wings!).
3. **High-Density Procedural Architectural Textures + `InstancedMesh` Batching** — `512×512` ashlar stone blocks with mortar + 45,000 speckles, `1024×512` 2,100-puff warm/cool cumulus cloud sprites, `4096×4096` sun shadow map, and `THREE.InstancedMesh` for hundreds of architectural details at 60 fps.

```js
// 1. Parametric Lofted Surface Builder (curved hulls, airfoil wings, stone arch spandrels)
function skin(parent, mat, n, k, fn) {
  const geo = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  for (let j = 0; j <= k; j++) for (let i = 0; i <= n; i++) {
    const t = j * (n + 1) + i;
    pos.push(...fn(i / n, j / k));
    uv.push(i / n, j / k);
    if (i && j) idx.push(t - n - 2, t - n - 1, t, t - n - 2, t, t - 1);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}

// 2. Real-Time Planar Reflection Pass (call before main renderer.render!)
// mirrorCam.position.set(cam.position.x, 2*waterY - cam.position.y, cam.position.z);
// mirrorCam.lookAt(lookTarget.x, 2*waterY - lookTarget.y, lookTarget.z);
// waterMesh.visible = false; renderer.setRenderTarget(reflRT); renderer.render(scene, mirrorCam);
// renderer.setRenderTarget(null); waterMesh.visible = true;
```

---

## Kit C — Tactile Print / Poster Studio (`three-ink-press` Craft Standard)

Why `three-ink-press` feels like a museum risograph workshop instead of a flat digital SVG:
1. **Physical Cotton Paper Substrate (`tooth[]` heightfield + 29,000 pulp fibers + organic `deckle()` torn edge)** — precomputed once at high resolution (`1500×1800` or `1600×1100`).
2. **Separate Multiply-Blended Ink Plates (`globalCompositeOperation = 'multiply'`)** — each ink color is rendered onto its own offscreen plate and modulated pixel-by-pixel by the shared `tooth[]` paper grain (creating authentic dry-tooth micro-speckle & realistic overprint trapping where two inks overlap!).
3. **Editorial Gallery Workbench Chrome** — serene warm-stone studio desk (`#ebe6dd`), clean top header (`Brand · Studio · Paper Spec`), left editorial title/caption, right tactile **Ink Plates + Registration (X/Y/Rotation mm) + Route/Theme Edition + `Export PNG`** panel, and direct pointer dragging on the print! Keep `?clean=1` showing the pure full-bleed print for automated anchor/drift inspection.

```js
// Shared Cotton Paper Tooth & Deckled Edge
function buildDecklePath(W, H, noise, rand) {
  const path = new Path2D();
  function side(x, y, dx, dy, len, n) {
    for (let i = 0; i <= len; i += 0.5) {
      const r = 4.2*noise(i/17, n) + 3.1*noise(i/7, n+1) + 1.4*noise(i/2.3, n) + 1.2*(rand() - .5);
      path.lineTo(x + i*dx - r*dy, y + i*dy + r*dx);
    }
  }
  side(8, 8, 1, 0, W-16, 71); side(W-8, 8, 0, 1, H-16, 100);
  side(W-8, H-8, -1, 0, W-16, 180); side(8, H-8, 0, -1, H-16, 350);
  path.closePath(); return path;
}
```

---

## Kit D — Physics / Shader Video (`f18_blackhole` + Studio HDR GLSL)

Why flagship shaders feel cinematic and photographic:
1. **True Analytical / High-Order Physics** (exact `sdRoundCone + smin` SDFs, high-order ODE integrators, exact Snell-Fresnel Cauchy dispersion — zero Lipschitz tearing or fake wobble).
2. **HDR Strip-Box Environment IBL inside GLSL** — sample 6–8 sharp bright rectangular studio softboxes (`intensity 4.0–8.0`) in `sampleEnv(reflect(rd, N))` so dark liquid metals / glass / obsidian gleam with razor-sharp photographic studio highlights!
3. **Bit-Exact `uvec2` Integer Hashing** (no `sin(dot(...))` precision shimmer during camera motion) + **ACES Filmic Tonemapping** (`(x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14)`).

---

## Kit E — Editorial Tactile Web App (`blue-hour-records` Craft Standard)

Never deliver a Web App as a lonely `<canvas>` floating inside black bars with a tiny translucent pill at the bottom!
Build a **cohesive full-viewport product experience**:
- **Top Studio Header** (`48px`): Brand icon & title · Edition / Room label · Collection / Saved / Preset switcher.
- **Full-Bleed Tactile Workspace**: Combine rich tactile HTML/CSS/SVG editorial panels (e.g., interactive record jacket / tracklist / preset cards / parameter matrix) alongside the photorealistic interactive hardware deck (`Canvas 2D` / `WebGL`).
- **Bottom Transport / Status Dock** (`64px`): Now-playing mini artwork, Play/Pause/Prev/Next transport, live scrub bar with timecode, and tactile Volume slider driving a real procedural **Web Audio API** synthesizer.
- **Clean Mode (`?clean=1` / `?still=1`)**: Hides chrome or locks to the exact hardware framing so `inspect_render.py` and `verify_edit.py` still measure exact `0.000%` pixel-level zero-drift visual edits!
