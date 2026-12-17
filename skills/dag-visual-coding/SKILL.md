---
name: dag-visual-coding
description: End-to-end Diffusion-Augmented Generation (DAG) v2.0 workflow for coding flagship, studio-grade interactive visuals matching dongguanting.github.io/DAG quality—tactile Risograph/lithograph print studios, HDR Float32 studio-lit 3D CAD assemblies, real-time planar-reflection 3D games, analytical GLSL physics videos, editorial tactile Web Apps, and pixel-locked Zero-Drift Visual Editing. Use whenever the user asks to generate or visually edit an executable visual artifact with DAG, retrieve diffusion visual priors before coding, build a high-craft Three.js / WebGL2 / Canvas / SVG demo, or apply surgical zero-drift code edits to an existing visual program.
---

# Diffusion-Augmented Generation (DAG) · Visual Coding Skill (v2.0 Flagship Standard)

Generate **studio-grade, interactive, physically grounded visual programs**—never low-poly prototypes, muddy LDR 3D, flat digital posters, or bare canvases with floating dark pills—by pairing **Diffusion as Visual Dreamer** with **flagship procedural craft kits, multi-round visual sculpting, and automated 4-gate Chrome verification**.

Core principle:
1. **Dream First**: Retrieve 1–5 diffusion visual proposals $V_1 \dots V_N$ and select the single best anchor $V^*$ before writing scene geometry, shaders, or layout.
2. **Realize at Flagship Studio Craft (`25–45 KB` / `600–900` lines, NEVER toy stubs)**: Use the proven studio engineering patterns in [references/flagship-kits.md](references/flagship-kits.md) — **Float32 HDR softbox cyclorama**, **telephoto CAD lens & chamfered primitives**, **planar mirror water reflections + parametric `skin(u,v)`**, **cotton-paper multiply ink plates**, **analytical GLSL physics**, and **editorial full-viewport Web App layouts**.
3. **Sculpt Visually (`r0 → refined → sculpt`)**: Capture real headless Chrome renders, inspect `anchor_vs_render.png`, `motion_strip.png`, and `views_strip.png` with your own eyes, and execute at least 1–2 substantive visual sculpting rounds until the render rivals a museum CGI / Apple Design Award product!
4. **Edit Surgically (Zero-Drift)**: Expose top-level semantic parameters in `window.DAG_PARAMS` + `window.DAG_API`, strictly isolate locked background/hardware from editable regions (`Layer 0` vs `ctx.clip()` / material-parameterized `Layer 1`), and verify with `scripts/verify_edit.py` (`0.0%`–`<1%` drift).

---

## Workflow Map (4 Mandatory Stages)

| Stage | Goal | Tool / Script | Exit Gate |
| :--- | :--- | :--- | :--- |
| **1. Dream & Select** | Generate $N$ diffusion candidates (`N=3..5` flagship, `N=1` fast), pick Top-1 anchor $V^*$, extract palette, lighting, silhouette & locked/editable contract | `image-generator` subagent or `scripts/dream.py` | Saved `anchor.png` + design brief |
| **2. Realize (`r0`)** | Write self-contained runnable HTML using the matching **Flagship Craft Kit** from [references/flagship-kits.md](references/flagship-kits.md) + [references/modality-recipes.md](references/modality-recipes.md) | `write_file` | `r0.html` (`25–45 KB` flagship craft depth, `window.DAG_PARAMS` + `DAG_API`, `?clean=1` & `?still=1`) |
| **3. Verify & Sculpt (`r1..r3`)** | Run 4-gate Chrome audit (`0` errors, visual fidelity, Frame-0 motion, live interaction, 3D turnaround), inspect strips visually, sculpt geometry/lighting/UI | `scripts/inspect_render.py` + `read_file` | All 4 gates pass + passes v2.0 Anti-Toy visual rubric |
| **4. Visual Editing (Zero-Drift)** | Apply minimal `1–5` line semantic code diff to `window.DAG_PARAMS`; lock all untouched geometry/lighting/background via seeded PRNG & layer isolation | `edit_file` + `scripts/verify_edit.py` | `0` errors + crisp target change + `<1%` (ideally `0.00%`) border drift |

---

## Stage 1 — Dream & Select ($V^*$)

Read [references/modality-recipes.md](references/modality-recipes.md) for the exact prompt blueprint per modality.

1. **Choose Dreamer**:
   - **Inside Antigravity** (fastest, zero API keys): Spawn `image-generator` subagent(s) (`N=3..5` in parallel for flagship hero work; retry individually on transient 503).
   - **CLI / Headless / MiniMax H3**: Run `python3 scripts/dream.py --prompt "..." --modality <m> --n 5 --out <dir>/01_dreams`.
2. **Critique & Pick Top-1 $V^*$** via `read_file`:
   - Select the candidate with the strongest **uncropped silhouette**, **photographic lighting hierarchy**, **material contrast**, and **clean editable structure**.
   - **Explicitly note diffusion flaws to fix in code** (e.g., extra wings/fins, garbled dial numbers, impossible optical refraction, warped clock gears — code must make them *physically and geometrically true*!).
3. **Write a 6-Line Anchor Contract** before coding:
   - Exact **hex palette** (key lights, midtones, dark shadows, accents)
   - **Camera lens & framing** (`FOV 18–26°` telephoto for 3D CAD products; `FOV 46–55°` for 3D worlds; exact flat-lay or print proportions for 2D/Web)
   - **Lighting setup** (studio HDR softbox strips vs golden-hour directional sun + planar reflection vs dual-color darkroom rim)
   - **Hero anatomy** (which sub-assemblies need chamfered CAD parts, `skin(u,v)` curves, or micro-textures)
   - **Frame-0 motion** (what moves continuously and visibly from `t=0`)
   - **Locked vs Editable boundary** (what stays `0.00%` locked during Visual Editing)

---

## Stage 2 — Realize at Flagship Studio Standard

**Before writing a single line of code, read BOTH [references/flagship-kits.md](references/flagship-kits.md) AND the target section of [references/modality-recipes.md](references/modality-recipes.md).**

### Universal v2.0 Non-Negotiable Rules
1. **Zero Toy Primitives / Anti-Low-Poly Law**:
   - **3D Products / Mechanical Assemblies**: MUST use **Float32 HDR Studio Cyclorama** (`THREE.FloatType` `DataTexture` with `3.0–7.0×` softbox strips), **Telephoto `FOV 18–26°`**, **chamfered CAD helpers (`ring`, `disc`, `rounded`, `extrude` with bevels, spoked gears, 5-part screws/jewels, `MeshPhysicalMaterial` clearcoat, bump-mapped procedural wood/brushed metal)**, grounded contact AO shadows, plus **Exploded View + Part Raycast Inspector + `.obj` export**.
   - **Playable 3D Games / Worlds**: MUST use **real-time Planar Mirror Reflections (`WebGLRenderTarget` + mirror camera)** whenever water/glass/wet asphalt is present, **parametric `skin(u,v)` lofted surfaces** for hulls/wings/arches (NEVER `DodecahedronGeometry` rock blobs or flat `BoxGeometry` wings!), **`512×512`+ high-detail procedural masonry/plaster/wood textures**, **painterly multi-puff cloud sprites**, **`InstancedMesh` batching**, **`4096×4096` shadows**, and a **diegetic racing/flight HUD**.
   - **Poster / Print Design**: MUST present inside a **Tactile Print Studio Workbench** (organic **`deckle()` torn cotton paper** with `tooth[]` micro-grain & pulp fibers, **separate multiply-blended ink plates** modulated by paper tooth, registration crosshairs `+`, editorial gallery chrome with interactive ink-plate & registration controls + `Export PNG`), while keeping `?clean=1` full-bleed for anchor/edit inspection.
   - **Physics / Shader Videos**: MUST use **exact analytical SDFs (`sdRoundCone + smin`) or high-order physical integrators**, **HDR studio strip-box reflection IBL inside GLSL**, **bit-exact `uvec2` integer hashing**, and **ACES filmic tone mapping**.
   - **Interactive Web Apps**: MUST be a **full-viewport editorial product experience** (top brand header + tactile desk/hardware stage + illustrated interactive cards/controls + bottom playback/status transport dock + real **Web Audio** synthesis) — NEVER a lonely canvas floating in dark bars with one generic pill!
2. **Self-Contained & Offline-Safe**:
   - Include `<link rel="icon" href="data:,">` (zero favicon 404).
   - Bundle or locally copy `three.min.js` (never fragile external CDNs; zero external image URLs).
   - Seeded deterministic PRNG (`seed = (seed * 16807) % 2147483647`) for all procedural textures/terrain/stars so re-renders are 100% deterministic.
3. **Standard Automation & Zero-Drift Contract**:
   - Expose `window.DAG_PARAMS` at the top of `<script>` with clean semantic parameters.
   - Expose `window.DAG_API = { setParams(patch), setTime(sec), renderNow(), setCamera?(y,p,d) }`.
   - Support `?clean=1` (pure hero artwork/hardware view for clean anchor & drift comparison) and `?still=1` (deterministic frozen `t=0` frame for pixel-exact edit verification).

---

## Stage 3 — 4-Gate Automated Verification & Visual Sculpting Loop

Run the built-in Headless Chrome harness after EVERY round:

```bash
python3 scripts/inspect_render.py \
  --html <dir>/r0.html \
  --anchor <dir>/anchor.png \
  --out <dir>/r0_inspect \
  --query "?clean=1" --motion --interact [--views]
```

Then **ALWAYS visually inspect** `anchor_vs_render.png`, `motion_strip.png`, and (for 3D) `views_strip.png` using `read_file` against the strict **v2.0 Anti-Toy Rubric** in [references/self-critique-rubric.md](references/self-critique-rubric.md):

- **Gate 1 · Runtime (`runtime_ok`)**: `0` console errors, `0` uncaught exceptions, `0` 404s.
- **Gate 2 · Flagship Studio Visual Fidelity**: Does the render look like a **museum CGI render / Apple Design Award app / Risograph studio**, NOT a programmer's Three.js demo? Check specular highlights (HDR strip reflections?), bevels, water reflections, paper tooth, framing, and UI editorial polish.
- **Gate 3 · Living Motion (`motion_ok`)**: Non-trivial motion from Frame 0 (`mean_frame_delta_pct > 1%` for dynamic scenes) with coherent physics/ballistics.
- **Gate 4 · Tactile Interactivity (`interact_ok`)**: Pointer drags, clicks, sliders, keyboard, and Web Audio genuinely transform the visual/audio state.

Do **1–3 sculpting rounds (`r0 → r1 → r2/final`)** until all 4 gates AND the v2.0 visual bar are unmistakably met.

---

## Stage 4 — Zero-Drift Visual Editing

When editing an existing DAG artifact (or demonstrating editability):
1. Edit **ONLY** the target semantic parameter(s) in `window.DAG_PARAMS` (typically `1–4` lines) — never rewrite the file, never shift PRNG calls, never disturb Layer 0 static hardware/scenery.
2. Verify automatically with `scripts/verify_edit.py`:

```bash
python3 scripts/verify_edit.py \
  --before <dir>/final.html \
  --after <dir>/edit.html \
  --serve-root <dir> \
  --out <dir>/edit_verify \
  --query "?still=1&clean=1" --margin 0.14
```

3. Visually inspect `before_vs_after.png` and `patch.diff` via `read_file`. Confirm the target edit is crisp and dramatic while untouched border/background drift is **`0.00%`** (or `< 1%` for 3D reflections/bloom spill).
