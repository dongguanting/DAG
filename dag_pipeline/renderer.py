"""Headless Playwright renderer, MP4 capture, and Visual Editing pixel-drift verifier."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import shutil
import subprocess
import tempfile

from PIL import Image, ImageDraw


@dataclass
class RenderReport:
    png_path: Path
    keyframe_paths: list[Path]
    mp4_path: Path | None
    console_errors: list[str]


def render_html(
    html_path: Path,
    out_png: Path,
    width: int = 1280,
    height: int = 720,
    capture_frames: int = 1,
    frame_interval_ms: int = 600,
    record_mp4: bool = False,
    dry_run: bool = False,
) -> RenderReport:
    """Open an HTML artifact in headless Chromium, collect console errors, and capture PNG/keyframes/MP4."""
    out_png.parent.mkdir(parents=True, exist_ok=True)
    if dry_run:
        im = Image.new("RGB", (width, height), (22, 24, 31))
        draw = ImageDraw.Draw(im)
        draw.rectangle((24, 24, width - 24, height - 24), outline=(58, 53, 46), width=10)
        text = html_path.read_text(encoding="utf-8", errors="ignore")
        tag = "petals=13" if "petals: 13" in text else ("sign=BUN" if '"BUN"' in text or "'BUN'" in text else "baseline")
        cx, cy = width // 2, height // 2
        draw.ellipse((cx - 210, cy - 210, cx + 210, cy + 210), fill=(11, 26, 36), outline=(43, 196, 217), width=6)
        draw.ellipse((cx - 50, cy - 50, cx + 50, cy + 50), fill=(242, 184, 75))
        draw.text((cx - 140, cy + 165), f"[DRY-RUN RENDER] {tag}", fill=(232, 228, 220))
        im.save(out_png, format="PNG")
        return RenderReport(png_path=out_png, keyframe_paths=[out_png], mp4_path=None, console_errors=[])

    from playwright.sync_api import sync_playwright

    errors: list[str] = []
    keyframes: list[Path] = []
    mp4_path: Path | None = None

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
        page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))
        page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)

        page.goto(html_path.resolve().as_uri(), wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(450)
        page.screenshot(path=str(out_png), type="png")
        keyframes.append(out_png)

        for k in range(1, max(1, capture_frames)):
            page.wait_for_timeout(frame_interval_ms)
            kf = out_png.with_name(f"{out_png.stem}_f{k:02d}.png")
            page.screenshot(path=str(kf), type="png")
            keyframes.append(kf)

        if record_mp4:
            mp4_path = _record_mp4(page, out_png.with_suffix(".mp4"), fps=24, duration_sec=4.0)

        browser.close()

    return RenderReport(png_path=out_png, keyframe_paths=keyframes, mp4_path=mp4_path, console_errors=errors)


def _record_mp4(page, out_mp4: Path, fps: int = 24, duration_sec: float = 4.0) -> Path | None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return None
    total = int(fps * duration_sec)
    step_ms = max(16, int(1000 / fps))
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for i in range(total):
            page.screenshot(path=str(tmp_dir / f"f_{i:04d}.png"), type="png")
            page.wait_for_timeout(step_ms)
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-framerate",
                str(fps),
                "-i",
                str(tmp_dir / "f_%04d.png"),
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-movflags",
                "+faststart",
                str(out_mp4),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    return out_mp4


def measure_border_drift(before_png: Path, after_png: Path, margin_ratio: float = 0.14) -> dict:
    """Measure pixel drift in the outer top/bottom/left/right border bands (Visual Editing gate)."""
    ib = Image.open(before_png).convert("RGB")
    ia = Image.open(after_png).convert("RGB")
    if ia.size != ib.size:
        ia = ia.resize(ib.size, Image.LANCZOS)
    w, h = ib.size
    pb, pa = ib.load(), ia.load()
    mx, my = int(w * margin_ratio), int(h * margin_ratio)

    total = exact_changed = gt4_changed = 0
    l1_sum = 0.0
    for y in range(h):
        in_y = y < my or y >= h - my
        for x in range(w):
            if in_y or x < mx or x >= w - mx:
                total += 1
                rb, gb, bb = pb[x, y]
                ra, ga, ba = pa[x, y]
                dr, dg, db = abs(rb - ra), abs(gb - ga), abs(bb - ba)
                diff = max(dr, dg, db)
                l1_sum += (dr + dg + db) / 3.0
                if diff > 0:
                    exact_changed += 1
                if diff > 4:
                    gt4_changed += 1
    return {
        "margin_ratio": margin_ratio,
        "border_pixels": total,
        "exact_changed_pixels": exact_changed,
        "exact_drift_pct": round(100.0 * exact_changed / max(1, total), 4),
        "gt4_drift_pct": round(100.0 * gt4_changed / max(1, total), 4),
        "mean_l1": round(l1_sum / max(1, total), 4),
    }


def compute_visual_metrics(anchor_png: Path, render_png: Path, sample_size: tuple[int, int] = (320, 180)) -> dict:
    """Compute normalized L1 difference (%) and luminance correlation against the Top-1 anchor."""
    import math

    ia = Image.open(anchor_png).convert("RGB").resize(sample_size, Image.LANCZOS)
    ib = Image.open(render_png).convert("RGB").resize(sample_size, Image.LANCZOS)
    pa, pb = list(ia.getdata()), list(ib.getdata())
    n = len(pa)
    l1_sum = 0.0
    changed = 0
    sa = sb = 0.0
    for (r1, g1, b1), (r2, g2, b2) in zip(pa, pb):
        l1_sum += (abs(r1 - r2) + abs(g1 - g2) + abs(b1 - b2)) / 3.0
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


def measure_motion_delta(keyframes: list[Path]) -> dict:
    """Verify vivid motion across multi-timestamp captures (Gate 2)."""
    if len(keyframes) < 2:
        return {"frame_deltas_pct": [], "mean_frame_delta_pct": 0.0}
    deltas = [compute_visual_metrics(keyframes[i], keyframes[i + 1])["changed_pct"] for i in range(len(keyframes) - 1)]
    return {"frame_deltas_pct": deltas, "mean_frame_delta_pct": round(sum(deltas) / len(deltas), 2)}


def save_side_by_side(left_png: Path, right_png: Path, out_png: Path, labels: tuple[str, str] = ("Before", "After")) -> Path:
    im_l = Image.open(left_png).convert("RGB")
    im_r = Image.open(right_png).convert("RGB")
    if im_r.size != im_l.size:
        im_r = im_r.resize(im_l.size, Image.LANCZOS)
    w, h = im_l.size
    gap = 16
    sheet = Image.new("RGB", (w * 2 + gap, h), (16, 16, 20))
    sheet.paste(im_l, (0, 0))
    sheet.paste(im_r, (w + gap, 0))
    draw = ImageDraw.Draw(sheet)
    draw.rectangle((14, 14, 180, 46), fill=(16, 16, 20))
    draw.text((24, 22), labels[0], fill=(255, 255, 255))
    draw.rectangle((w + gap + 14, 14, w + gap + 180, 46), fill=(185, 67, 34))
    draw.text((w + gap + 24, 22), labels[1], fill=(255, 255, 255))
    out_png.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_png, format="PNG")
    return out_png
