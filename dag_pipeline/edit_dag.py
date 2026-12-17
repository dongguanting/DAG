#!/usr/bin/env python3
"""Track B CLI — Zero-Drift Visual Editing on any DAG HTML/JS program."""

from __future__ import annotations

import argparse
from pathlib import Path
import sys

PIPELINE_DIR = Path(__file__).resolve().parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from config import EDIT_PRESETS, REPO_ROOT  # noqa: E402
from pipeline import DAGPipeline  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Apply a targeted Visual Edit to an existing DAG program and verify non-edited pixel drift."
    )
    parser.add_argument("--preset", choices=sorted(EDIT_PRESETS.keys()), default=None, help="Run a built-in Visual Editing preset against this repo's demos.")
    parser.add_argument("--input", type=Path, default=None, help="Path to an existing DAG HTML/JS file (before edit).")
    parser.add_argument("--instruction", default=None, help="Natural-language edit instruction.")
    parser.add_argument("--out", type=Path, default=None, help="Output folder for edited code, patch.diff, renders & drift report.")
    parser.add_argument("--realizer", choices=["openai", "anthropic"], default=None, help="Override REALIZER_PROVIDER from .env.")
    parser.add_argument("--model", default=None, help="Override coding/vision model name.")
    parser.add_argument("--width", type=int, default=1280)
    parser.add_argument("--height", type=int, default=720)
    parser.add_argument("--margin", type=float, default=0.14, help="Outer border ratio checked for unintended drift (default: 0.14).")
    parser.add_argument("--record-mp4", action="store_true", help="Record post-edit 4s MP4 preview (requires ffmpeg).")
    parser.add_argument("--dry-run", action="store_true", help="Offline smoke test with zero API calls.")
    parser.add_argument("--list-presets", action="store_true", help="List built-in Visual Editing presets and exit.")
    args = parser.parse_args()

    if args.list_presets:
        for name, item in EDIT_PRESETS.items():
            print(f"  {name:<14} {item['title']}  ({item['input']})")
        return

    if args.preset:
        preset = EDIT_PRESETS[args.preset]
        input_path = args.input or (REPO_ROOT / preset["input"])
        instruction = args.instruction or preset["instruction"]
    elif args.input and args.instruction:
        input_path = args.input
        instruction = args.instruction
    else:
        parser.error("Provide --preset <name> OR both --input <file> and --instruction '...' (see --list-presets).")

    dag = DAGPipeline.from_env(realizer_provider=args.realizer, model=args.model, dry_run=args.dry_run)
    res = dag.edit(
        input_html=input_path,
        instruction=instruction,
        out_dir=args.out,
        width=args.width,
        height=args.height,
        margin_ratio=args.margin,
        record_mp4=args.record_mp4,
    )
    print(f"\nEdit complete! Outer border drift: {res.border_drift['exact_drift_pct']}% (mean L1: {res.border_drift['mean_l1']})")
    print(f"Edited code      : {res.edited_html}")
    print(f"Unified diff     : {res.patch_diff}")
    print(f"Before vs After  : {res.comparison_png}")


if __name__ == "__main__":
    main()
