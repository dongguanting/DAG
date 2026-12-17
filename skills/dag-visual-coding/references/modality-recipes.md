# Modality Craft Recipes (v2.0 Flagship Standard)

Always combine the target modality recipe below with the concrete code kits in [flagship-kits.md](flagship-kits.md).

---

## 1. Poster / Print Design (`image` → Tactile Print Studio Workbench)

- **Diffusion Dreamer Prompt**: Emphasize iconic mid-century Swiss / Japanese graphic design poster composition, crisp geometric silhouette, bold typography hierarchy, limited 4–5 ink screenprint / risograph palette, clean foreground/midground/background layering, zero messy clutter.
- **Flagship Realization Standard** (modeled on `three-ink-press` + `dag/rail`):
  - Render artwork at high resolution (`1400×1800` or `1600×1100`) on a **physical natural cotton paper sheet** with precomputed `tooth[]` micro-relief heightfield, 15,000–29,000 fine quadratic cotton fibers, and a procedural organic **`deckle()` torn paper edge** casting a soft realistic shadow onto a warm gallery desk (`#ebe6dd`).
  - Separate artwork into **3–5 real Ink Plates** (e.g., Midnight Indigo sky/peaks, Alpenglow Ochre/Cream, Pine Slate, Terracotta Express) composited with `globalCompositeOperation = 'multiply'` and modulated by `tooth[]` so inks exhibit authentic Risograph/lithograph dry-tooth texture and realistic overprint trapping!
  - Add precision `+` corner registration crosshairs and subtle plate micro-offset controls.
  - **Editorial Studio Chrome** (visible by default; hidden on `?clean=1` so full-bleed print fills viewport for anchor/edit metrics):
    - Top bar (`Brand · Print Studio · Paper Stock & Dimensions`)
    - Left editorial caption (`Series / Title / Edition Subtitle`)
    - Right **Ink Plates & Registration Panel**: selectable ink plate swatches, visibility toggles, **X / Y / Rotation (mm) misregistration sliders** (plus direct drag-on-print!), **Edition / Route Switcher**, **Train/Element Scrub**, and **`Export High-Res PNG`**!
- **Zero-Drift Visual Editing Architecture**:
  - Lock the cotton paper `tooth[]`, deckled contour, mountain/architecture geometry & starfield via seeded PRNG. Only swap editable semantic parameters (`title`, `stops`, `livery`, `plateColors`, `registration`).

---

## 2. Physics / Shader Video (`video` → Analytical GLSL + HDR Studio Reflections)

- **Diffusion Dreamer Prompt**: Dramatic studio macro or cosmic cinematic shot, high chiaroscuro contrast, unmistakable physical phenomenon (ferrofluid spikes, gravitational lensing accretion disk, optical Snell/Cauchy prism dispersion, laminar vortex), dual-temperature studio lighting, dark uncluttered backdrop.
- **Flagship Realization Standard** (modeled on `f18_blackhole_dag.js` + `prism_dag.html`):
  - Full-viewport **WebGL2 GLSL 300 es** fragment shader with **exact analytical 3D SDFs (`sdRoundCone + smin`)** or **high-order physical ODE/raytracing integrators** — NEVER unstable steep heightfields!
  - **HDR Studio Softbox IBL inside GLSL**: Evaluate 6–8 sharp bright rectangular studio strip lights (`radiance 4.0–8.0`) + dual-temperature key/rim panels in `sampleStudioEnv(reflect(rd, N))` so obsidian/liquid-metal/glass surfaces have razor-sharp photographic reflections.
  - **Procedural Micro-Surface Detail**: Add anisotropic machined-metal brushed grooves, copper coil windings, subtle surface roughness variation, soft SDF ambient occlusion (`calcAO`), soft shadows (`calcSoftshadow`), and **bit-exact `uvec2` integer hashing** (zero shimmer on orbit!).
  - **ACES Filmic Tone Mapping** + subtle chromatic dispersion / bloom glow + crisp darkroom studio vignette.
  - **Interactive Controls**: 360° camera orbit + zoom, live physical parameter sliders (Field $B$, Spin $a$, Wavelength, Mode switch), pause/play, and `?still=1` deterministic frozen phase.

---

## 3. 3D Mechanical / Product Assembly (`model3d` → Float32 HDR CAD Studio)

- **Diffusion Dreamer Prompt**: Iconic museum-grade horological, scientific, or industrial mechanism on an unobstructed dark/neutral cyclorama, rich material contrast (polished chrome/brass/copper, brushed steel, oiled walnut, ruby jewels, sapphire crystal), complete uncropped silhouette.
- **Flagship Realization Standard** (modeled on `column-wheel` + `crema-lab`):
  - **True Float32 HDR Studio Cyclorama (`THREE.FloatType` `DataTexture`)** with dark flags + `3.0–7.0×` luminous strip softboxes (Kit A).
  - **Telephoto Hero Lens (`FOV = 20°–26°`)** + `ACESFilmicToneMapping` + `2048×2048 PCFSoftShadowMap` + radial AO contact shadow decals under base.
  - **Precision Beveled CAD Geometry**: Build ALL parts using `makeRing`, `makeDisc`, `makeRounded`, `makeSpokedGear`, `extrude` (beveled `Shape` with `holes`), `LatheGeometry(96–256)`, `TubeGeometry` piping, **5-part slotted screws**, and **ruby jewel bearings**. Zero raw sharp-edged primitives!
  - **Physical Materials**: `MeshPhysicalMaterial` (`clearcoat: 0.94`, `roughness: 0.14–0.28`) for enamel/glass/jewels; high-res procedural `CanvasTexture` brushed-metal and walnut-grain maps bound to BOTH `map` and `bumpMap`.
  - **Living Kinematics + Inspection Workbench**: Meshing gears rotate at true tooth-ratio angular velocities from Frame 0; include **Exploded View slider**, **Raycast Click-to-Inspect Part + Isolate**, **Camera Reset**, **`.obj` 3D Export**, and **1-line semantic mode toggle**!

---

## 4. Playable 3D Game / Flight / Racing (`game3d` → Planar Reflection World + `skin(u,v)`)

- **Diffusion Dreamer Prompt**: Dynamic 3/4 behind-vehicle hero screenshot in a sunlit architectural or coastal world, clear focal target/arch ahead, rich water/road reflections, luminous sky gradients and sculpted clouds, readable vehicle silhouette.
- **Flagship Realization Standard** (modeled on `laguna-run` + `orrery-steps`):
  - **Real-Time Planar Mirror Water Reflection** (`WebGLRenderTarget(768, 432)` + inverted mirror camera) with Fresnel `pow(1-dot(N,V), 4)`, 3-octave animated ripple normal distortion, cast arch shadow darkening, and crisp solar glints (`pow(g, 160) * 4`).
  - **Parametric `skin(u,v)` Lofted Craft**: Build curved boat hulls / cambered airfoil biplane wings / vaulted stone masonry arch bridges with **radial stone voussoirs, keystones, balustrades, and cornices** — ZERO `DodecahedronGeometry` rock lumps!
  - **Rich Procedural Architectural Textures & `InstancedMesh` World**: `512×512` mortar-lined ashlar stone (45,000 weathering speckles), weathered terracotta/ochre plaster, `1024×512` painterly 2,100-puff cumulus cloud sprites, `4096×4096` shadows, classical colonnades/arches/cypress pines batched via `InstancedMesh`.
  - **Real Gameplay + Diegetic HUD + Web Audio**: Smooth keyboard (WASD/Arrows) + pointer steering + Space boost + auto-glide demo pilot until player takes control, ring/gate passage detection with Web Audio harmonic chime, and crisp glassmorphic **HUD (Speed, Gates/Score, Boost Bar, Live Course Minimap)** hidden cleanly on `?clean=1`.

---

## 5. Tactile Web App (`webapp` → Editorial Full-Viewport Listening / Instrument Room)

- **Diffusion Dreamer Prompt**: Strictly orthographic flat-lay or front-elevation Dieter Rams / Braun / Teenage Engineering industrial design object (turntable, synthesizer, espresso lab, analog synth bench) with distinct materials (walnut, brushed aluminum, terracotta knobs, backlit VU meters, glowing tubes).
- **Flagship Realization Standard** (modeled on `blue-hour-records` + `dag/signal`):
  - **Full-Viewport Editorial Layout** (NEVER a bare canvas with a dark floating pill!):
    - **Top Brand Header (`46px`)**: Brand emblem & title · Studio room label · Saved/Edition switcher.
    - **Tactile Desk Workspace**: Pair the photorealistic interactive hardware deck (`Layer 0` pixel-locked static hardware + `Layer 1` clipped spinning/animated dials, VU needles, glowing tubes & draggable knobs) with an **editorial interactive side panel** (e.g., illustrated Mid-Century modernist record sleeves, clickable tracklist, pressing edition switcher, or synth patch rack).
    - **Bottom Transport & Audio Bar (`58px`)**: Now-playing mini sleeve, Prev / Play-Pause / Next buttons, live progress scrubber & timecode, and Master Volume slider driving a genuine **procedural Web Audio API** synth + subtle analog texture!
  - **Clean Inspection Mode (`?clean=1` / `?still=1`)**: Expands the hardware deck cleanly to full viewport without chrome so `inspect_render.py` measures exact Anchor correlation (`luma_corr > 0.85`) and `verify_edit.py` certifies **`0.000%` exact zero-drift visual editing**!
