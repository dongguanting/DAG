"""Run offline from this directory: python3 -B checks.py [--stills]."""
import argparse
import base64
import hashlib
import io
import json
import math
from pathlib import Path
import shutil
import subprocess

import imageio_ffmpeg
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent
GRAVITIES = (9.81, 3.71)
FPS, DURATION = 30, 5
POSTER = 3.55
VIEW = {"width": 1280, "height": 720}
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def snapshot(page, t):
    uri = page.evaluate("""t => {
      phaseApp.seek(t);
      return document.querySelector('canvas').toDataURL('image/png');
    }""", t)
    return base64.b64decode(uri.split(",", 1)[1])


def film(page, name):
    target = ROOT / f"{name}.mp4"
    cmd = [FFMPEG, "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS),
           "-vcodec", "png", "-i", "-", "-an", "-vf", "scale=out_color_matrix=bt709:out_range=tv",
           "-colorspace", "bt709", "-color_range", "tv", "-c:v", "libx264", "-preset", "veryfast",
           "-crf", "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(target)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        for frame in range(FPS * DURATION):
            proc.stdin.write(snapshot(page, frame / FPS))
        proc.stdin.close()
        assert proc.wait() == 0
    probe = subprocess.run([FFMPEG, "-hide_banner", "-i", str(target), "-progress", "pipe:1",
                            "-f", "null", "-"], check=True, capture_output=True, text=True)
    assert all(term in probe.stderr for term in (
        "Duration: 00:00:05.00", "Video: h264", "yuv420p", "1280x720", "30 fps")), probe.stderr
    assert "frame=150\n" in probe.stdout
    data = target.read_bytes()
    assert 0 < data.index(b"moov") < data.index(b"mdat")
    return {"decoded_frames": 150, "size": [1280, 720], "fps": FPS, "seconds": 5.0,
            "encoding": "H.264 yuv420p", "faststart": True, "bytes": len(data)}


def controls(page):
    for w, h in [(360, 740), (640, 360), (1280, 720)]:
        page.set_viewport_size({"width": w, "height": h})
        assert page.evaluate("""() => [...document.querySelectorAll('input,button')].every(el=>{
            const {x,y,width,height}=el.getBoundingClientRect();
            return x>=0 && y>=0 && x+width<=innerWidth+.5 && y+height<=innerHeight+.5
                   && width>=32 && height>=24;
        })""")
        page.locator("#time").press("Home")
        page.locator("#play").click()
        page.wait_for_function("phaseApp.getState().t > .04")
        page.locator("#play").click()
        assert not page.evaluate("phaseApp.getState().playing")
        page.locator("#time").press("End")
        page.locator("[data-g='3.71']").click()
        assert page.evaluate("phaseApp.getState().g===3.71 && phaseApp.getState().t===5")
        page.locator("[data-g='9.81']").click()
        assert page.evaluate("phaseApp.getState().g===9.81 && phaseApp.getState().t===5")


def physics(page):
    times = [0, .125, .5, 1, 1.9, 2.36, 3.55, 4.625, 5]
    lengths = None
    distance_errors, angle_errors, periods = [], [], []
    for g in GRAVITIES:
        page.evaluate("g => phaseApp.setGravity(g)", g)
        for t in times:
            state = page.evaluate("t => { phaseApp.seek(t); return phaseApp.getState() }", t)
            assert state["t"] == t and state["g"] == g and not state["playing"]
            row = state["pendulums"]
            assert len(row) == 12
            current = [p["L"] for p in row]
            if lengths is None:
                lengths = current
                assert min(lengths) > 0 and np.all(np.diff(lengths) > 0)
            assert current == lengths
            for p in row:
                dx, dy, dz = (p["bob"][a] - p["pivot"][a] for a in "xyz")
                distance_errors.append(abs(math.hypot(dx, dy, dz) - p["L"]))
                expected = .222 * math.cos(math.sqrt(g / p["L"]) * t)
                angle_errors.append(abs(math.atan2(dz, dy) - expected))
                assert p["screen"]["pivotY"] < 0
        # Measure periods from interpolated descending zero crossings of the
        # simulated depth, independent of any reported angular velocity.
        crossings = page.evaluate("""() => {
          const roots=Array.from({length:12},()=>[]);
          let prev=phaseApp.stateAt(0).pendulums;
          for(let m=1;m<=5000;m++){
            const row=phaseApp.stateAt(m/1000).pendulums;
            row.forEach(({bob:{z}},k)=>{
              const a=prev[k].bob.z;
              if(a>0 && z<=0)roots[k].push((m-1+a/(a-z))/1000);
            });
            prev=row;
          }
          return roots;
        }""")
        assert all(len(r) > 1 for r in crossings)
        measured = np.array([np.mean(np.diff(r)) for r in crossings])
        assert np.max(abs(measured - 2 * math.pi * np.sqrt(np.array(lengths) / g))) < 1e-7
        periods.append(measured)
    ratios = periods[1] / periods[0]
    target = math.sqrt(GRAVITIES[0] / GRAVITIES[1])
    assert max(distance_errors) < 1e-12 and max(angle_errors) < 1e-12
    assert max(abs(ratios - target)) < 1e-7
    return {"sample_times_s": times, "gravity_m_s2": GRAVITIES, "distance_checks": len(distance_errors),
            "max_distance_error_m": max(distance_errors), "max_angle_error_rad": max(angle_errors),
            "lengths_m": lengths, "measured_periods_s": {str(g): row.tolist()
            for g, row in zip(GRAVITIES, periods)}, "period_measurement": "1 ms depth samples, descending zero crossings, linear interpolation",
            "expected_period_ratio": target, "measured_period_ratio_range": [min(ratios), max(ratios)]}


def latency(page):
    samples = page.evaluate("""async () => {
      phaseApp.seek(3.55);
      const ctx=document.querySelector('canvas').getContext('2d'),samples=[];
      for(let i=0;i<35;i++){
        await new Promise(requestAnimationFrame);
        const begin=performance.now();
        phaseApp.setGravity(i%2?9.81:3.71);
        ctx.getImageData(183,505,1,1);
        samples.push(performance.now()-begin);
        if(phaseApp.getState().t!==3.55)throw Error('Gravity changed time');
      }
      return samples.slice(4)
    }""")
    return {"gravity_redraw_median_ms": round(float(np.median(samples)), 3),
            "timing": "31 alternating edits at 3.55 s after four warmups; performance.now through synchronous canvas pixel readback, excluding display refresh."}


def record(html, checks):
    revision = hashlib.sha256(html.encode()).hexdigest()[:12]
    notes = {
        "title": "Out of Phase", "revision": revision,
        "interaction": "The opening poster is at 3.55 s. First Play starts at release unless scrubbed. Seek pauses; gravity edits do not reset time. window.phaseApp exposes play, pause, seek, setGravity, getState and stateAt.",
        "revision_history": [
            "First preview: validated the stepped suspension, optics and both gravity settings. Inspection showed doubled floor reflections and excessive bloom.",
            "Second preview: replaced stacked reflections with one nonlinearly stretched and blurred mirror image and reduced bloom.",
            "Final: varied reflected flags, dimmed floor streaks for higher spheres, and made the first Play show all five seconds."
        ],
        "decomposition": {
            "composition": "A straight-on row of equally spaced spheres hangs in the lower third, wires entering from beyond the upper edge. The selected still shows 16 bobs; the brief controls the count (12). The end margins and bob diameter stay close to the reference, so gaps widen.",
            "light": "A diffuse, cool silver-violet source fills the upper left, a thin dusk-blue pool sits near the wall/floor transition, and the right edge falls into near black. studio() layers continuous horizontal light gradients with fixed fine grain.",
            "materials": "silver() evaluates reflection vectors on procedural sphere normals against softboxes, flags, a narrow warm horizon and side cards. Small metal ferrules terminate fine threads. scatter() mirrors and stretches the lobes down the satin floor, softening and attenuating them with height.",
            "relations": "The long-lens view looks along the swing plane at an 18 degree downward angle. Depth motion reads as a vertical wave; there is no sideways drift, pan or zoom. The faint floor image follows each projected sphere."
        },
        "still_cannot_specify": "One exposure cannot determine lengths, pivot heights, gravity, direction, initial phase, amplitude, time scale, lens or exact studio geometry. These are design choices, not estimates of uniquely recoverable properties.",
        "physics": "SI coordinates, +y down, z along the swing. Equal initial angle 0.222 rad, zero initial speed, theta_k=0.222*cos(sqrt(g/L_k)*t). For k=0..11, f_k=(6.57-2.02*k/11)/3.55 Hz, L_k=9.81/(2*pi*f_k)^2. A stepped overhead rig keeps the rest line almost level. Equally spaced frequencies yield 2.02 phase cycles across the row at 3.55 s on Earth. Edits recompute from release at the same time, keeping lengths fixed.",
        "limitations": [
            "Linearized, undamped independent point pendulums; no drag, bob inertia or support coupling.",
            "Orthographic projection foreshortens distances; checks measure full 3D world coordinates, not visible wire lengths.",
            "Reflected studio lighting is cached per sphere; the satin blur is an approximation, not a path-traced floor.",
            "The five-second clip ends without looping. Canvas frames are transferred losslessly as PNG before chroma subsampling and H.264 compression."
        ],
        "checks": checks,
    }
    (ROOT / "notes.json").write_text(json.dumps(notes, indent=2, allow_nan=False) + "\n")
    archive = ROOT / "revisions" / revision
    archive.mkdir(parents=True, exist_ok=True)
    for name in ("index.html", "checks.py", "notes.json", "cover.webp", "edited.webp"):
        shutil.copyfile(ROOT / name, archive / name)


def run(stills):
    html = (ROOT / "index.html").read_text()
    errors, requests = [], []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport=VIEW, offline=True)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("request", lambda req: requests.append(req.url))
        page.set_content(html)
        assert not errors, errors
        controls(page)
        checks = {"chromium": browser.version, "controls_tested": ["360x740", "640x360", "1280x720"],
                  **physics(page), **latency(page), "poster_time_s": POSTER, "films": {}}
        frames = []
        for g, name, preview in zip(GRAVITIES, ("before", "after"), ("cover", "edited")):
            page.evaluate("g=>phaseApp.setGravity(g)", g)
            data = snapshot(page, POSTER)
            (ROOT / f"{name}.png").write_bytes(data)
            image = Image.open(io.BytesIO(data)).convert("RGB")
            assert image.size == (1280, 720)
            image.save(ROOT / f"{preview}.webp", quality=95)
            frames.append(np.asarray(image, dtype=np.int16))
            if not stills:
                checks["films"][name] = film(page, name)
        delta = np.abs(frames[0] - frames[1])
        checks["changed_pixels_over_12_levels"] = int((delta.max(axis=2) > 12).sum())
        assert checks["changed_pixels_over_12_levels"] > 10000
        page.evaluate("phaseApp.setGravity(9.81)")
        assert np.array_equal(np.asarray(Image.open(io.BytesIO(snapshot(page, POSTER))).convert("RGB")), frames[0])
        checks["earth_restored_pixel_identical"] = True
        browser.close()
    assert not errors and not requests, (errors, requests)
    checks.update(page_errors=len(errors), network_requests=len(requests))
    record(html, checks)
    print(json.dumps({k: v for k, v in checks.items() if k not in ("lengths_m", "measured_periods_s")}, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--stills", action="store_true", help="Inspect a revision without encoding films.")
    run(parser.parse_args().stills)
