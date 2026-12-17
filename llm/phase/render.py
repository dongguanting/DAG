"""Render the actual offline player frame-by-frame, without UI chrome."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
from subprocess import PIPE, Popen
from time import perf_counter

import imageio_ffmpeg
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
HTML = ROOT / "index.html"
NOTES = ROOT / "notes.json"
FPS, DURATION, STILL = 60, 5, 213
WIDTH, HEIGHT = 1280, 720
VERSIONS = {"before": 9.81, "after": 3.71}


def log(**updates):
    metadata = json.loads(NOTES.read_text(encoding="utf8"))
    metadata.update(updates)
    NOTES.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n",
                     encoding="utf8")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def open_player(browser):
    page = browser.new_page(viewport=dict(width=WIDTH, height=HEIGHT), offline=True)
    page.goto(HTML.as_uri())
    assert page.evaluate("() => !!window.phase")
    return page


def capture(page, frame, g):
    encoded = page.evaluate("""([t,g])=>{
      phase.draw(t, g, true);
      return document.querySelector('canvas').toDataURL('image/png').split(',')[1];
    }""", [frame / FPS, g])
    return base64.b64decode(encoded)


def render(page, name, g, still_only):
    start = perf_counter()
    png = ROOT / f"{name}.png"
    if still_only:
        png.write_bytes(capture(page, STILL, g))
        return
    mp4 = ROOT / f"{name}.mp4"
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-y",
           "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "png", "-i", "-",
           "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "fast",
           "-crf", "14", "-movflags", "+faststart", str(mp4)]
    with Popen(cmd, stdin=PIPE) as encoder:
        for frame in range(DURATION * FPS):
            pixels = capture(page, frame, g)
            if frame == STILL:
                png.write_bytes(pixels)
            encoder.stdin.write(pixels)
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("ffmpeg could not encode " + mp4.name)
    elapsed = perf_counter() - start
    print(f"{mp4.name}: {elapsed:.3f} s", flush=True)
    return {"gravity_m_s2": g, "render_and_encode_s": round(elapsed, 3),
            "png_sha256": digest(png), "mp4_sha256": digest(mp4)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stills", action="store_true")
    parser.add_argument("--archive-first", action="store_true")
    args = parser.parse_args()
    if args.archive_first:
        if "first_revision" in json.loads(NOTES.read_text(encoding="utf8")):
            raise SystemExit("First revision is already preserved.")
        log(first_revision={"sha256": digest(HTML),
                            "index.html": HTML.read_text(encoding="utf8").splitlines(True)})
        return
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = open_player(browser)
        results = {k: render(page, k, g, args.stills) for k, g in VERSIONS.items()}
        if not args.stills:
            log(export={"html_sha256": digest(HTML), "chromium": browser.version,
                        "ffmpeg": imageio_ffmpeg.get_ffmpeg_version(),
                        "sample_times": "t = n/60 seconds; n = 0..299 (same for both)",
                        "still_frame_zero_based": STILL, "still_time_s": STILL / FPS,
                        "encoder": "libx264 CRF 14, yuv420p",
                        "edit_to_completed_second_export_s": results["after"]["render_and_encode_s"],
                        **results})
        browser.close()


if __name__ == "__main__":
    main()
