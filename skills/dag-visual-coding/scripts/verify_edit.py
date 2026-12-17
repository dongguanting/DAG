#!/usr/bin/env python3
"""Zero-Drift Visual Editing verifier for the `dag-visual-coding` Skill.

Renders before/after HTML artifacts in headless Chromium, generates `patch.diff` and
`before_vs_after.png`, and measures exact outer-border pixel drift to enforce 0% background drift.
"""

from __future__ import annotations

import argparse
import difflib
import json
from pathlib import Path
import sys

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from inspect_render import _capture_with_node_playwright, _capture_with_python_playwright, _find_node_playwright, _save_side_by_side, _start_static_server  # noqa: E402
import importlib.util  # noqa: E402
from PIL import Image  # noqa: E402


def measure_border_drift(before_png: Path, after_png: Path, margin_ratio: float = 0.14) -> dict:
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


def _render_single(html_path: Path, out_dir: Path, root: Path, query: str, width: int, height: int) -> tuple[Path, list[str]]:
    rel = html_path.resolve().relative_to(root.resolve()).as_posix()
    srv, port = _start_static_server(root)
    url = f"http://127.0.0.1:{port}/{rel}{query}"
    try:
        if importlib.util.find_spec("playwright") is not None:
            res = _capture_with_python_playwright(url, out_dir, width, height, False, False, False)
        else:
            npw = _find_node_playwright()
            if not npw:
                raise RuntimeError("Playwright not found.")
            res = _capture_with_node_playwright(npw[0], npw[1], url, out_dir, width, height, False, False, False)
    finally:
        srv.shutdown()
    return Path(res["files"]["preview"]), res["console_errors"]


def main() -> None:
    parser = argparse.ArgumentParser(description="Verify a DAG Zero-Drift Visual Edit (diff + before/after + border drift).")
    parser.add_argument("--before", type=Path, required=True, help="Original DAG HTML file.")
    parser.add_argument("--after", type=Path, required=True, help="Edited DAG HTML file.")
    parser.add_argument("--out", type=Path, required=True, help="Output folder.")
    parser.add_argument("--serve-root", type=Path, default=None)
    parser.add_argument("--query", default="?still=1", help="Deterministic URL query (default: ?still=1).")
    parser.add_argument("--width", type=int, default=1280)
    parser.add_argument("--height", type=int, default=720)
    parser.add_argument("--margin", type=float, default=0.14)
    args = parser.parse_args()

    args.out.mkdir(parents=True, exist_ok=True)
    root = (args.serve_root or Path(args.before.resolve().parent)).resolve()
    d_b, d_a = args.out / "_before", args.out / "_after"
    d_b.mkdir(exist_ok=True)
    d_a.mkdir(exist_ok=True)

    pb, err_b = _render_single(args.before, d_b, root, args.query, args.width, args.height)
    pa, err_a = _render_single(args.after, d_a, root, args.query, args.width, args.height)

    before_png = args.out / "before.png"
    after_png = args.out / "after.png"
    before_png.write_bytes(pb.read_bytes())
    after_png.write_bytes(pa.read_bytes())

    diff_text = "".join(
        difflib.unified_diff(
            args.before.read_text(encoding="utf-8").splitlines(keepends=True),
            args.after.read_text(encoding="utf-8").splitlines(keepends=True),
            fromfile=args.before.name,
            tofile=args.after.name,
            n=2,
        )
    )
    (args.out / "patch.diff").write_text(diff_text, encoding="utf-8")
    drift = measure_border_drift(before_png, after_png, margin_ratio=args.margin)
    comp = _save_side_by_side(before_png, after_png, args.out / "before_vs_after.png", ("Before Edit", "After Edit"))

    report = {
        "before": str(args.before.resolve()),
        "after": str(args.after.resolve()),
        "before_console_errors": err_b,
        "after_console_errors": err_a,
        "border_drift": drift,
        "patch_diff_lines": len(diff_text.splitlines()),
        "outputs": {
            "before_png": str(before_png),
            "after_png": str(after_png),
            "before_vs_after": str(comp),
            "patch_diff": str(args.out / "patch.diff"),
        },
    }
    (args.out / "edit_report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
