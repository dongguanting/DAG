#!/usr/bin/env python3
"""4-Gate Headless Browser Inspector for the `dag-visual-coding` Skill.

Supports BOTH Python Playwright and automatic Node Playwright fallback (with system Chrome),
running all 4 DAG verification gates:
  1. Runtime & Visual Alignment (0 console/page errors, anchor_vs_render.png, L1 + RGB correlation)
  2. Vivid Motion Gate (--motion: t=0s, 1.5s, 3.0s, 4.5s strip + inter-frame pixel delta %)
  3. 3D Multi-View Gate (--views: hero / front / side / back strip via ?view= or orbit drag)
  4. Real Interaction Gate (--interact: simulated canvas drag + control click delta %)
"""

from __future__ import annotations

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import importlib.util
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import threading

from PIL import Image, ImageDraw


def _find_chrome() -> str | None:
    candidates = [
        os.environ.get("CHROME_PATH", ""),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        shutil.which("google-chrome") or "",
        shutil.which("chromium") or "",
        shutil.which("chromium-browser") or "",
    ]
    for c in candidates:
        if c and Path(c).is_file():
            return c
    return None


def _find_node_playwright() -> tuple[str, str] | None:
    node_candidates = [
        os.environ.get("PLAYWRIGHT_NODE", ""),
        shutil.which("node") or "",
        str(Path.home() / ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"),
    ]
    mod_candidates = [
        os.environ.get("NODE_PATH", ""),
        str(Path.home() / ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"),
    ]
    node = next((n for n in node_candidates if n and Path(n).is_file()), None)
    if not node:
        return None
    for m in mod_candidates:
        if m and (Path(m) / "playwright").exists():
            return node, m
    return None


def _start_static_server(root: Path) -> tuple[ThreadingHTTPServer, int]:
    class QuietHandler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(root), **kwargs)

        def log_message(self, fmt, *args):
            pass

    srv = ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, port


def _capture_with_python_playwright(url: str, out_dir: Path, width: int, height: int, motion: bool, views: bool, interact: bool) -> dict:
    from playwright.sync_api import sync_playwright

    errors: list[str] = []
    meta: dict = {"files": {}}
    with sync_playwright() as p:
        launch_kw = {"headless": True, "args": ["--use-gl=angle", "--enable-webgl"]}
        chrome = _find_chrome()
        if chrome:
            launch_kw["executable_path"] = chrome
        browser = p.chromium.launch(**launch_kw)
        page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
        page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))
        page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)

        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(600)
        preview = out_dir / "preview.png"
        page.screenshot(path=str(preview), type="png")
        meta["files"]["preview"] = str(preview)
        meta["has_dag_params"] = bool(page.evaluate("() => Boolean(window.DAG_PARAMS)"))

        if motion:
            mfiles = []
            for idx, delay in enumerate((0, 1500, 1500, 1500)):
                if delay:
                    page.wait_for_timeout(delay)
                fp = out_dir / f"motion_f{idx}.png"
                page.screenshot(path=str(fp), type="png")
                mfiles.append(str(fp))
            meta["files"]["motion_frames"] = mfiles

        if views:
            vfiles = []
            for vname, dx in (("hero", 0), ("front", 0), ("side", 190), ("back", 380)):
                fp = out_dir / f"view_{vname}.png"
                used_api = page.evaluate("(v) => { if (window.DAG_API && window.DAG_API.setView) { window.DAG_API.setView(v); return true; } return false; }", vname)
                if not used_api and dx:
                    page.mouse.move(width * 0.5, height * 0.5)
                    page.mouse.down()
                    page.mouse.move(width * 0.5 + dx, height * 0.5, steps=12)
                    page.mouse.up()
                page.wait_for_timeout(350)
                page.screenshot(path=str(fp), type="png")
                vfiles.append(str(fp))
            meta["files"]["view_frames"] = vfiles

        if interact:
            ib = out_dir / "interact_before.png"
            ia = out_dir / "interact_after.png"
            page.screenshot(path=str(ib), type="png")
            page.mouse.move(width * 0.52, height * 0.5)
            page.mouse.down()
            page.mouse.move(width * 0.72, height * 0.38, steps=10)
            page.mouse.up()
            page.mouse.click(width * 0.5, height * 0.5)
            page.wait_for_timeout(450)
            page.screenshot(path=str(ia), type="png")
            meta["files"]["interact_before"] = str(ib)
            meta["files"]["interact_after"] = str(ia)

        browser.close()
    meta["console_errors"] = errors
    return meta


def _capture_with_node_playwright(node: str, node_path: str, url: str, out_dir: Path, width: int, height: int, motion: bool, views: bool, interact: bool) -> dict:
    chrome = _find_chrome()
    script = r"""
const { chromium } = require('playwright');
const cfg = JSON.parse(process.argv[2]);
(async () => {
  const launchOpts = { headless: true, args: ['--use-gl=angle', '--enable-webgl'] };
  if (cfg.chrome) launchOpts.executablePath = cfg.chrome;
  const browser = await chromium.launch(launchOpts);
  const page = await browser.newPage({ viewport: { width: cfg.width, height: cfg.height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });

  await page.goto(cfg.url, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(650);
  const files = {};
  const preview = cfg.outDir + '/preview.png';
  await page.screenshot({ path: preview, type: 'png' });
  files.preview = preview;
  const hasDagParams = await page.evaluate(() => Boolean(window.DAG_PARAMS));

  if (cfg.motion) {
    files.motion_frames = [];
    const delays = [0, 1500, 1500, 1500];
    for (let i = 0; i < delays.length; i++) {
      if (delays[i]) await page.waitForTimeout(delays[i]);
      const fp = `${cfg.outDir}/motion_f${i}.png`;
      await page.screenshot({ path: fp, type: 'png' });
      files.motion_frames.push(fp);
    }
  }

  if (cfg.views) {
    files.view_frames = [];
    const specs = [['hero', 0], ['front', 0], ['side', 190], ['back', 380]];
    for (const [vname, dx] of specs) {
      const usedApi = await page.evaluate((v) => {
        if (window.DAG_API && window.DAG_API.setView) { window.DAG_API.setView(v); return true; }
        return false;
      }, vname);
      if (!usedApi && dx) {
        await page.mouse.move(cfg.width * 0.5, cfg.height * 0.5);
        await page.mouse.down();
        await page.mouse.move(cfg.width * 0.5 + dx, cfg.height * 0.5, { steps: 12 });
        await page.mouse.up();
      }
      await page.waitForTimeout(350);
      const fp = `${cfg.outDir}/view_${vname}.png`;
      await page.screenshot({ path: fp, type: 'png' });
      files.view_frames.push(fp);
    }
  }

  if (cfg.interact) {
    const ib = cfg.outDir + '/interact_before.png';
    const ia = cfg.outDir + '/interact_after.png';
    await page.screenshot({ path: ib, type: 'png' });
    await page.mouse.move(cfg.width * 0.52, cfg.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(cfg.width * 0.72, cfg.height * 0.38, { steps: 10 });
    await page.mouse.up();
    await page.mouse.click(cfg.width * 0.5, cfg.height * 0.5);
    await page.waitForTimeout(450);
    await page.screenshot({ path: ia, type: 'png' });
    files.interact_before = ib;
    files.interact_after = ia;
  }

  await browser.close();
  console.log(JSON.stringify({ files, console_errors: errors, has_dag_params: hasDagParams }));
})().catch(e => { console.error(e); process.exit(1); });
"""
    env = dict(os.environ, NODE_PATH=node_path)
    cfg = json.dumps({"url": url, "outDir": str(out_dir), "width": width, "height": height, "motion": motion, "views": views, "interact": interact, "chrome": chrome})
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as tf:
        tf.write(script)
        js_path = Path(tf.name)
    try:
        proc = subprocess.run([node, str(js_path), cfg], env=env, capture_output=True, text=True, check=True)
    finally:
        js_path.unlink(missing_ok=True)
    lines = [ln for ln in proc.stdout.splitlines() if ln.strip().startswith("{")]
    return json.loads(lines[-1])


def _image_delta_metrics(path_a: Path, path_b: Path, sample_size: tuple[int, int] = (320, 180)) -> dict:
    ia = Image.open(path_a).convert("RGB").resize(sample_size, Image.LANCZOS)
    ib = Image.open(path_b).convert("RGB").resize(sample_size, Image.LANCZOS)
    pa, pb = list(ia.getdata()), list(ib.getdata())
    n = len(pa)
    l1_sum = 0.0
    changed = 0
    sa = sb = 0.0
    for (r1, g1, b1), (r2, g2, b2) in zip(pa, pb):
        d = (abs(r1 - r2) + abs(g1 - g2) + abs(b1 - b2)) / 3.0
        l1_sum += d
        if max(abs(r1 - r2), abs(g1 - g2), abs(b1 - b2)) > 6:
            changed += 1
        sa += (r1 + g1 + b1) / 3.0
        sb += (r2 + g2 + b2) / 3.0
    ma, mb = sa / n, sb / n
    cov = va = vb = 0.0
    for (r1, g1, b1), (r2, g2, b2) in zip(pa, pb):
        xa = (r1 + g1 + b1) / 3.0 - ma
        xb = (r2 + g2 + b2) / 3.0 - mb
        cov += xa * xb
        va += xa * xa
        vb += xb * xb
    corr = cov / math.sqrt(va * vb) if va > 1e-6 and vb > 1e-6 else 0.0
    return {
        "l1_pct": round(100.0 * (l1_sum / n) / 255.0, 2),
        "changed_pct": round(100.0 * changed / n, 2),
        "luma_corr": round(corr, 3),
    }


def _save_side_by_side(left: Path, right: Path, out: Path, labels: tuple[str, str]) -> Path:
    im_l = Image.open(left).convert("RGB")
    im_r = Image.open(right).convert("RGB")
    w, h = im_r.size
    im_l = im_l.resize((w, h), Image.LANCZOS)
    gap = 16
    sheet = Image.new("RGB", (w * 2 + gap, h), (16, 16, 20))
    sheet.paste(im_l, (0, 0))
    sheet.paste(im_r, (w + gap, 0))
    draw = ImageDraw.Draw(sheet)
    draw.rectangle((14, 14, 210, 46), fill=(16, 16, 20))
    draw.text((24, 22), labels[0], fill=(255, 255, 255))
    draw.rectangle((w + gap + 14, 14, w + gap + 210, 46), fill=(185, 67, 34))
    draw.text((w + gap + 24, 22), labels[1], fill=(255, 255, 255))
    sheet.save(out, format="PNG")
    return out


def _save_grid_2x2(paths: list[Path], labels: list[str], out: Path) -> Path:
    imgs = [Image.open(p).convert("RGB").resize((640, 360), Image.LANCZOS) for p in paths[:4]]
    gap = 10
    sheet = Image.new("RGB", (640 * 2 + gap, 360 * 2 + gap), (16, 16, 20))
    draw = ImageDraw.Draw(sheet)
    coords = [(0, 0), (650, 0), (0, 370), (650, 370)]
    for im, lbl, (x, y) in zip(imgs, labels, coords):
        sheet.paste(im, (x, y))
        draw.rectangle((x + 10, y + 10, x + 150, y + 36), fill=(16, 16, 20))
        draw.text((x + 18, y + 17), lbl, fill=(255, 255, 255))
    sheet.save(out, format="PNG")
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description="Run 4-Gate DAG visual, motion, multi-view & interaction inspection.")
    parser.add_argument("--html", type=Path, required=True, help="Target HTML artifact to inspect.")
    parser.add_argument("--anchor", type=Path, default=None, help="Selected Top-1 diffusion anchor PNG for side-by-side comparison.")
    parser.add_argument("--out", type=Path, required=True, help="Output folder for strips and report.json.")
    parser.add_argument("--serve-root", type=Path, default=None, help="HTTP root directory (defaults to HTML parent).")
    parser.add_argument("--query", default="", help="Optional URL query string (e.g. '?clean=1').")
    parser.add_argument("--width", type=int, default=1280)
    parser.add_argument("--height", type=int, default=720)
    parser.add_argument("--motion", action="store_true", help="Gate 2: capture 4 timestamps (0..4.5s) and verify motion delta.")
    parser.add_argument("--views", action="store_true", help="Gate 3: capture 4 camera angles (hero/front/side/back).")
    parser.add_argument("--interact", action="store_true", help="Gate 4: simulate drag/click and verify visual response.")
    args = parser.parse_args()

    html_abs = args.html.resolve()
    root = (args.serve_root or html_abs.parent).resolve()
    rel = html_abs.relative_to(root).as_posix()
    args.out.mkdir(parents=True, exist_ok=True)

    srv, port = _start_static_server(root)
    url = f"http://127.0.0.1:{port}/{rel}{args.query}"
    try:
        if importlib.util.find_spec("playwright") is not None:
            raw = _capture_with_python_playwright(url, args.out, args.width, args.height, args.motion, args.views, args.interact)
        else:
            npw = _find_node_playwright()
            if not npw:
                raise RuntimeError("Neither Python playwright nor Node playwright was found. Run `pip install playwright && playwright install chromium`.")
            raw = _capture_with_node_playwright(npw[0], npw[1], url, args.out, args.width, args.height, args.motion, args.views, args.interact)
    finally:
        srv.shutdown()

    preview = Path(raw["files"]["preview"])
    report: dict = {
        "html": str(html_abs),
        "console_errors": raw["console_errors"],
        "has_dag_params": raw["has_dag_params"],
        "gates": {
            "runtime_ok": len(raw["console_errors"]) == 0,
            "dag_params_ok": bool(raw["has_dag_params"]),
        },
        "outputs": {"preview": str(preview)},
    }

    if args.anchor and args.anchor.is_file():
        comp = _save_side_by_side(args.anchor, preview, args.out / "anchor_vs_render.png", ("Diffusion Anchor V*", "DAG Code Render"))
        report["visual_vs_anchor"] = _image_delta_metrics(args.anchor, preview)
        report["outputs"]["anchor_vs_render"] = str(comp)

    if args.motion and raw["files"].get("motion_frames"):
        mpaths = [Path(p) for p in raw["files"]["motion_frames"]]
        deltas = [_image_delta_metrics(mpaths[i], mpaths[i + 1])["changed_pct"] for i in range(len(mpaths) - 1)]
        mean_delta = round(sum(deltas) / max(1, len(deltas)), 2)
        strip = _save_grid_2x2(mpaths, ["t = 0.0 s", "t = 1.5 s", "t = 3.0 s", "t = 4.5 s"], args.out / "motion_strip.png")
        report["motion"] = {"frame_deltas_pct": deltas, "mean_frame_delta_pct": mean_delta}
        report["gates"]["motion_ok"] = mean_delta >= 0.8
        report["outputs"]["motion_strip"] = str(strip)

    if args.views and raw["files"].get("view_frames"):
        vpaths = [Path(p) for p in raw["files"]["view_frames"]]
        strip = _save_grid_2x2(vpaths, ["Hero", "Front", "Side", "Back"], args.out / "views_strip.png")
        report["outputs"]["views_strip"] = str(strip)

    if args.interact and raw["files"].get("interact_before"):
        ib, ia = Path(raw["files"]["interact_before"]), Path(raw["files"]["interact_after"])
        im = _image_delta_metrics(ib, ia)
        sheet = _save_side_by_side(ib, ia, args.out / "interact_before_after.png", ("Before Interaction", "After Drag / Click"))
        report["interaction"] = im
        report["gates"]["interact_ok"] = im["changed_pct"] >= 0.5
        report["outputs"]["interact_before_after"] = str(sheet)

    rep_path = args.out / "report.json"
    rep_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
