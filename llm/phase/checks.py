"""Offline acceptance tests. Fixed samples and a virtual clock; latency is informational."""
import base64
import hashlib
import io
import json
import math
import statistics

from PIL import Image, ImageChops, ImageStat
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

from render import (DURATION, FPS, HEIGHT, HTML, NOTES, ROOT, STILL, VERSIONS,
                    WIDTH, capture, digest, log, open_player)


def physics(page, g):
    # Measure time between two upward crossings of actual signed displacement,
    # without consulting the renderer's angle or frequency fields.
    measurements = page.evaluate("""g=>{
      const sample=t=>phase.sample(t,g), init=sample(0);
      const cross=init.map(()=>[]);
      const signed=p=>p.center[2]-p.pivot[2];
      let previous=init, error=0, clearance=Infinity, margin=Infinity;
      for(let n=0;n<=1000;n++){
        const t=n/200, a=sample(t);
        for(let i=0;i<a.length;i++){
          const p=a[i], q=init[i];
          if(a.length!==12 || p.length!==q.length || p.pivot.some((v,j)=>v!==q.pivot[j]))
            throw Error("pivot geometry changed");
          error=Math.max(error,Math.abs(p.length-Math.hypot(...p.center.map((v,j)=>v-p.pivot[j]))));
          margin=Math.min(margin,p.sx-p.r,p.sy-p.r,1600-p.sx-p.r,900-p.sy-p.r);
          for(let j=0;j<i;j++)clearance=Math.min(clearance,
            Math.hypot(...p.center.map((v,k)=>v-a[j].center[k]))-.0306);
          if(signed(previous[i])<0 && signed(p)>=0){
            let lo=(n-1)/200,hi=t;
            for(let k=0;k<36;k++){
              const mid=(lo+hi)/2;
              if(signed(sample(mid)[i])<0)lo=mid;else hi=mid;
            }
            cross[i].push((lo+hi)/2);
          }
        }
        previous=a;
      }
      return {cross,error,clearance,margin};
    }""", g)
    assert measurements["error"] < 1e-12
    assert measurements["clearance"] > 0 and measurements["margin"] > 0
    periods, errors = [], []
    for i, roots in enumerate(measurements["cross"]):
        assert len(roots) >= 2
        expected = math.sqrt(9.81 / g) / (.91 + .24 * i / 11)
        intervals = [b - a for a, b in zip(roots, roots[1:])]
        errors.extend(abs(period - expected) for period in intervals)
        periods.append(round(statistics.mean(intervals), 10))
    assert len(periods) == 12 and max(errors) < 1e-10
    return {"g_m_s2": g, "samples_per_bob": 1001,
            "max_pivot_distance_error_m": measurements["error"],
            "minimum_surface_clearance_m": measurements["clearance"],
            "minimum_edge_margin_in_1600x900_units": measurements["margin"],
            "period_probe": "Successive upward crossings of world z minus pivot z, 36 bisections",
            "measured_periods_s": periods, "max_period_error_s": max(errors)}


def mae(a, b):
    return statistics.mean(ImageStat.Stat(ImageChops.difference(a, b)).mean)


def decoded(blob):
    return Image.open(io.BytesIO(blob)).convert("RGB")


def test_edits(page):
    timestamp = STILL / FPS
    page.locator("#seek").fill(str(timestamp))
    assert page.evaluate("phase.state") == {"g": 9.81, "time": timestamp, "playing": False}
    samples, images = [], {}
    for name in ("before", "after") * 5:
        result = page.evaluate("""g=>{
          const field=document.querySelector('#gravity');
          const c=document.querySelector('canvas'),ctx=c.getContext('2d');
          const start=performance.now();
          field.value=g;
          field.dispatchEvent(new Event('input',{bubbles:true}));
          field.dispatchEvent(new Event('change',{bubbles:true}));
          ctx.getImageData(0,0,c.width,c.height);
          return [phase.state,performance.now()-start,document.querySelector('output').value];
        }""", VERSIONS[name])
        assert result[0] == {"g": VERSIONS[name], "time": timestamp, "playing": False}
        assert result[2] == f"{VERSIONS[name]} m/s²"
        if name == "after":
            samples.append(result[1])
        if name not in images:
            blob = page.evaluate("document.querySelector('canvas').toDataURL().split(',')[1]")
            images[name] = decoded(base64.b64decode(blob))
            with Image.open(ROOT / f"{name}.png") as reference:
                assert mae(images[name], reference.convert("RGB")) < 1
    changed = mae(images["before"], images["after"])
    assert changed > 2
    page.locator("#reset").click()
    assert page.evaluate("phase.state") == {"g": 9.81, "time": 0, "playing": False}
    return {"fixed_time_s": timestamp, "reset_passed": True,
            "mean_absolute_RGB_delta_0_255": round(changed, 3),
            "timing": "Chromium performance.now: gravity input + change through full canvas readback, excluding display compositor",
            "earth_to_mars_edit_ms": [round(n, 3) for n in samples],
            "median_edit_render_ms": round(statistics.median(samples), 3)}


def playback(page):
    # Only this test page uses fake timestamps. The player still schedules its
    # own callbacks and handles its normal play, pause, edit and replay events.
    states = page.evaluate("""()=>{
      let now=100,serial=0;
      const queue=new Map(),states=[];
      performance.now=()=>now;
      window.requestAnimationFrame=fn=>{queue.set(++serial,fn);return serial};
      window.cancelAnimationFrame=id=>queue.delete(id);
      const toggle=()=>document.querySelector('#play').click();
      function advance(dt){
        now+=dt;const frames=[...queue.values()];queue.clear();
        frames.forEach(fn=>fn(now));states.push(phase.state);
      }
      toggle();advance(1250);toggle();advance(250);toggle();advance(3750);
      toggle();advance(500);
      const field=document.querySelector('#gravity');field.value=3.71;
      field.dispatchEvent(new Event('input'));advance(500);
      return states;
    }""")
    assert [(s["time"], s["playing"]) for s in states] == [
        (1.25, True), (1.25, False), (5, False), (.5, True), (.5, False)]
    assert states[-1]["g"] == 3.71
    return "play, pause, resume, stop at 5 s, replay and edit while playing passed"


def layouts(page):
    tested = []
    for width, height in [(1280, 736), (1280, 720), (390, 844), (844, 390), (320, 180)]:
        page.set_viewport_size(dict(width=width, height=height))
        assert page.evaluate("""()=>{
          const c=document.querySelector('canvas').getBoundingClientRect();
          return Math.abs(c.width/c.height-16/9)<.001 &&
            [...document.querySelectorAll('button,input,canvas')].every(el=>{
              const r=el.getBoundingClientRect();
              return r.left>=0 && r.top>=0 && r.right<=innerWidth+.1 &&
                r.bottom<=innerHeight+.1 && r.width>20 && r.height>20;
            });
        }""")
        tested.append(f"{width}x{height}")
    return tested


def video(page, name, g):
    path = ROOT / f"{name}.mp4"
    with Image.open(path.with_suffix(".png")) as still:
        assert still.size == (WIDTH, HEIGHT)
    stream = imageio_ffmpeg.read_frames(str(path))
    meta = next(stream)
    assert meta["codec"] == "h264" and meta["size"] == (WIDTH, HEIGHT)
    assert meta["fps"] == FPS and meta["duration"] == DURATION
    probes = {0, 120, STILL, FPS * DURATION - 1}
    frame_errors = {}
    for n, raw in enumerate(stream):
        if n in probes:
            frame = Image.frombytes("RGB", (WIDTH, HEIGHT), raw)
            fresh = decoded(capture(page, n, g))
            frame_errors[n] = round(mae(frame, fresh), 3)
    assert n + 1 == FPS * DURATION and probes == frame_errors.keys()
    assert max(frame_errors.values()) < 4
    return dict(codec=meta["codec"], pixels=meta["size"], fps=meta["fps"],
                seconds=meta["duration"], decoded_frames=n + 1,
                mean_absolute_RGB_error_vs_browser=frame_errors)


def main():
    notes = json.loads(NOTES.read_text(encoding="utf8"))
    first = notes["first_revision"]
    assert hashlib.sha256("".join(first["index.html"]).encode()).hexdigest() == first["sha256"]
    assert notes["export"]["html_sha256"] == digest(HTML)
    for name in VERSIONS:
        for ext in ("mp4", "png"):
            assert digest(ROOT / f"{name}.{ext}") == notes["export"][name][f"{ext}_sha256"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = open_player(browser)
        results = {"physics": [physics(page, g) for g in VERSIONS.values()],
                   "edits": test_edits(page),
                   "video": {k: video(page, k, g) for k, g in VERSIONS.items()},
                   "viewports": layouts(page), "playback": playback(open_player(browser))}
        browser.close()
    log(checks=results,
        review="Inspected initial desktop, phone and close-up frames. Preserved source as first_revision (concatenate index.html lines to restore). Refined light cards, added cold edge reflections, deepened brass shadows, improved the phone layout and inspected both revised 3.55 s frames.")
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
