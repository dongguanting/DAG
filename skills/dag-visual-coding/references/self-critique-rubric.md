# v2.0 Flagship Self-Critique & Anti-Toy Visual Rubric

After running `scripts/inspect_render.py`, open `anchor_vs_render.png`, `motion_strip.png`, and `views_strip.png` via `read_file` and ruthlessly audit every item below. **If ANY "Instant-Reject" defect is present, you MUST do another sculpting round (`r1 → r2 → sculpt`) before declaring done!**

---

## Instant-Reject ("Anti-Toy") Checklist

1. **Muddy / Plastic 3D Metals**: Does brass, steel, or chrome look flat yellow/gray without crisp bright white specular bands and deep dark contrast?
   - *Fix*: Replace LDR canvas envmap with **Kit A Float32 HDR Studio Cyclorama (`3.0–7.0×` strip softboxes)**, dial `metalness: 0.90–0.99`, `roughness: 0.09–0.28`, and use chamfered CAD bevels (`ring`, `disc`, `extrude`) so edges catch specular streaks!
2. **Low-Poly Blob / Minecraft Geometry**: Are arches/cliffs built from stacked `DodecahedronGeometry` balls or raw sharp `BoxGeometry` cubes? Are wings flat rectangular planks?
   - *Fix*: Replace with **Kit B parametric `skin(u,v)` lofted curves**, true stone arch spandrels + radial keystones/voussoirs, `512×512` ashlar masonry `CanvasTexture`s (45k speckles), and cambered airfoil wing profiles!
3. **Flat / Fake Water**: Does water look like synthetic green-blue plasma noise without reflecting the sky, arches, or vehicles above it?
   - *Fix*: Add **Kit B real-time `WebGLRenderTarget` Planar Mirror Reflection** + Fresnel (`pow(1 - dot(N,V), 4)`) + arch shadow darkening + tight specular solar glints (`pow(g, 160)*4`)!
4. **Flat Digital Poster / Bare Canvas + Dark Floating Pill**: Does a Poster look like flat digital polygons without paper tooth/ink texture, or does a Web App look like an isolated canvas with a generic dark translucent pill at the bottom?
   - *Fix*: For Posters, upgrade to **Kit C Tactile Print Studio** (deckled cotton paper `tooth[]` + pulp fibers + multiply-blended ink plates + gallery inspector workbench). For Web Apps, upgrade to **Kit E Editorial Product Room** (top brand bar + illustrated sleeve/tracklist companion + photorealistic deck + bottom transport bar + Web Audio)!
5. **Shader Stepping / Heightfield Tearing**: Do steep ferrofluid spikes or SDF surfaces show horizontal banding, black holes, or marching noise?
   - *Fix*: Replace heightfields with exact analytical `sdRoundCone + smin` SDFs, add **HDR studio softbox IBL inside GLSL**, `uvec2` integer hashing, and ACES filmic tone mapping!
6. **Framing & Composition Drift from Anchor $V^*$**: At `t = 1.5s` (when `preview.png` is captured), is the hero cropped, off-center, too tiny, or already past the camera?
   - *Fix*: Calibrate telephoto `FOV` (`18–26°` for 3D assemblies; `46–55°` for 3D worlds) and hero gate/object initial distance so both `t = 0s` and `t = 1.5s` match $V^*$'s iconic framing!
7. **Broken Motion / Dead Interaction / Console Errors**: Any `console.error`, 404 favicon, OS emoji fallback boxes on canvas textures, frozen Frame-0 animation, or unresponsive controls = automatic fail!

---

## Target Quantitative Benchmarks (v2.0)

| Check | Requirement | Flagship Ideal |
| :--- | :--- | :--- |
| Console / Page Errors | **0** (hard fail if `> 0`) | `0` |
| Code Craft Depth | Rich, self-contained modular code | `25–45 KB` (`600–900` lines) |
| Anchor Visual Alignment (`?clean=1`) | Recognizably same subject, lighting, palette & framing | `L1 < 18%` · strong `luma_corr` (`> 0.60` 3D/2D, `> 0.85` flat-lay) |
| Frame-0 Motion (`--motion`) | Visible continuous motion (`> 1%` delta for dynamic scenes) | Smooth 60 fps physical kinematics / waves / ballistics |
| Interactivity (`--interact`) | Measurable visual + tactile response | Orbit, explode/isolate, ink-plate drag, flight steer, knobs + Web Audio |
| Zero-Drift Visual Edit (`verify_edit.py`) | `1–4` line semantic diff, target changes crisply | `0.00%` exact drift (2D/Web) or `< 1.0%` border drift (3D/Shader) |
