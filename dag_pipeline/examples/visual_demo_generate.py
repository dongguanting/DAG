#!/usr/bin/env python3
"""Example 1 — Visual Demo Generation via the Python `DAGPipeline` SDK.

Generates an executable Image, Physics Video, Playable 3D Game, or Interactive Web App
from a single prompt using your configured Dreamer (MiniMax H3 / OpenAI / Local) and
Realizer (GPT-6.3 Astra / OpenAI-compatible / Anthropic Claude).

Usage:
  # Offline smoke test (zero API cost):
  python3 dag_pipeline/examples/visual_demo_generate.py --preset rose --dry-run

  # Live generation (uses dag_pipeline/.env configured via `bash dag_pipeline/setup.sh`):
  python3 dag_pipeline/examples/visual_demo_generate.py --preset blackhole --rounds 3 --record-mp4
  python3 dag_pipeline/examples/visual_demo_generate.py --preset monument --rounds 3
  python3 dag_pipeline/examples/visual_demo_generate.py --preset synth --rounds 2
"""

from __future__ import annotations

import argparse
from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from dag_pipeline import DAGPipeline, DEMO_PRESETS  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate a DAG Visual Demo using the Python SDK.")
    parser.add_argument("--preset", choices=sorted(DEMO_PRESETS.keys()), default="rose")
    parser.add_argument("--dreamer", choices=["minimax", "openai", "openai-compat", "local"], default=None)
    parser.add_argument("--realizer", choices=["openai", "anthropic"], default=None)
    parser.add_argument("--n", type=int, default=5, help="Number of Dreamer proposals.")
    parser.add_argument("--rounds", type=int, default=2, help="Playwright visual critique rounds.")
    parser.add_argument("--record-mp4", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    preset = DEMO_PRESETS[args.preset]
    print(f"Running Visual Demo preset `{args.preset}` ({preset['mode']}): {preset['title']}")

    dag = DAGPipeline.from_env(
        dreamer_provider=args.dreamer,
        realizer_provider=args.realizer,
        dry_run=args.dry_run,
    )
    res = dag.generate(
        prompt=preset["prompt"],
        mode=preset["mode"],
        n=args.n,
        rounds=args.rounds,
        record_mp4=args.record_mp4,
    )
    print(f"\n[OK] Final interactive HTML : {res.final_html}")
    print(f"[OK] Anchor vs DAG sheet    : {res.comparison_png}")
    print(f"[OK] Console errors         : {len(res.console_errors)}")


if __name__ == "__main__":
    main()
