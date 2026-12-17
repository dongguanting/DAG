#!/usr/bin/env python3
"""Track A CLI — Generate executable Visual Demos (Image / Video / 3D Game / Web) with DAG."""

from __future__ import annotations

import argparse
from pathlib import Path
import sys

PIPELINE_DIR = Path(__file__).resolve().parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from config import DEMO_PRESETS, MODALITIES  # noqa: E402
from pipeline import DAGPipeline  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Run the open-source DAG Visual Demo pipeline (Text -> Dream -> Select -> Code -> Review)."
    )
    parser.add_argument("--preset", choices=sorted(DEMO_PRESETS.keys()), default=None, help="Run a built-in flagship Visual Demo preset.")
    parser.add_argument("--prompt", default=None, help="Custom natural-language visual brief.")
    parser.add_argument("--mode", choices=sorted(MODALITIES.keys()), default=None, help="Target modality (image / video / game3d / web).")
    parser.add_argument("--dreamer", choices=["minimax", "openai", "openai-compat", "local"], default=None, help="Override DREAMER_PROVIDER from .env.")
    parser.add_argument("--dreamer-dir", type=Path, default=None, help="Use a local folder of candidate images instead of calling a diffusion API.")
    parser.add_argument("--realizer", choices=["openai", "anthropic"], default=None, help="Override REALIZER_PROVIDER from .env.")
    parser.add_argument("--model", default=None, help="Override coding/vision model name.")
    parser.add_argument("--n", type=int, default=5, help="Number of diffusion visual proposals (default: 5).")
    parser.add_argument("--rounds", type=int, default=2, help="Render, inspect and update the code after generation. Number of rounds (default: 2).")
    parser.add_argument("--out", type=Path, default=None, help="Output directory (defaults to dag_pipeline/outputs/<timestamp>_<slug>).")
    parser.add_argument("--record-mp4", action="store_true", help="Record a 4s H.264 MP4 preview (requires ffmpeg).")
    parser.add_argument("--dry-run", action="store_true", help="Offline smoke test with zero API calls.")
    parser.add_argument("--list-presets", action="store_true", help="List built-in Visual Demo presets and exit.")
    args = parser.parse_args()

    if args.list_presets:
        for name, item in DEMO_PRESETS.items():
            print(f"  {name:<10} [{item['mode']:<6}] {item['title']}")
        return

    if args.preset:
        preset = DEMO_PRESETS[args.preset]
        prompt = args.prompt or preset["prompt"]
        mode = args.mode or preset["mode"]
    elif args.prompt:
        prompt = args.prompt
        mode = args.mode or "image"
    else:
        parser.error("Provide either --prompt '...' or --preset <name> (see --list-presets).")

    dag = DAGPipeline.from_env(
        dreamer_provider=args.dreamer,
        dreamer_dir=args.dreamer_dir,
        realizer_provider=args.realizer,
        model=args.model,
        dry_run=args.dry_run,
    )
    res = dag.generate(
        prompt=prompt,
        mode=mode,
        n=args.n,
        rounds=args.rounds,
        out_dir=args.out,
        record_mp4=args.record_mp4,
    )
    print(f"\nDone! Executable artifact : {res.final_html}")
    print(f"Anchor vs DAG comparison  : {res.comparison_png}")
    print(f"Complete trajectory trace : {res.trace_json}")


if __name__ == "__main__":
    main()
