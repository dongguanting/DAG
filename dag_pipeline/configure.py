#!/usr/bin/env python3
"""One-click interactive & CLI configuration wizard for the DAG open-source pipeline."""

from __future__ import annotations

import argparse
from getpass import getpass
import importlib.util
from pathlib import Path
import shutil
import sys

PIPELINE_DIR = Path(__file__).resolve().parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from config import PipelineConfig  # noqa: E402

ENV_PATH = PIPELINE_DIR / ".env"

PRESET_PROFILES = {
    "minimax-openai": {
        "desc": "MiniMax H3-Image (Dreamer) + OpenAI GPT-6.3 Astra / GPT-5 (Paper default)",
        "DREAMER_PROVIDER": "minimax",
        "MINIMAX_API_BASE": "https://api.minimax.cn",
        "MINIMAX_IMAGE_MODEL": "MiniMax-H3-Image",
        "MINIMAX_VIDEO_MODEL": "MiniMax-H3-Lite",
        "REALIZER_PROVIDER": "openai",
        "DAG_MODEL": "gpt-6.3-astra",
        "DAG_VISION_MODEL": "gpt-6.3-astra",
    },
    "openai-only": {
        "desc": "Single API key: OpenAI gpt-image-1 (Dreamer) + OpenAI GPT (Realizer)",
        "DREAMER_PROVIDER": "openai",
        "DREAMER_IMAGE_MODEL": "gpt-image-1",
        "REALIZER_PROVIDER": "openai",
        "DAG_MODEL": "gpt-6.3-astra",
        "DAG_VISION_MODEL": "gpt-6.3-astra",
    },
    "minimax-claude": {
        "desc": "MiniMax H3-Image (Dreamer) + Anthropic Claude (Realizer)",
        "DREAMER_PROVIDER": "minimax",
        "MINIMAX_API_BASE": "https://api.minimax.cn",
        "MINIMAX_IMAGE_MODEL": "MiniMax-H3-Image",
        "MINIMAX_VIDEO_MODEL": "MiniMax-H3-Lite",
        "REALIZER_PROVIDER": "anthropic",
        "ANTHROPIC_BASE_URL": "https://api.anthropic.com",
        "ANTHROPIC_MODEL": "claude-sonnet-4-5",
    },
    "custom": {
        "desc": "Custom OpenAI-compatible gateway (OpenRouter / DeepSeek / SiliconFlow / vLLM)",
        "DREAMER_PROVIDER": "openai-compat",
        "DREAMER_IMAGE_MODEL": "gpt-image-1",
        "REALIZER_PROVIDER": "openai",
        "DAG_MODEL": "gpt-6.3-astra",
        "DAG_VISION_MODEL": "gpt-6.3-astra",
    },
    "local": {
        "desc": "Bring-your-own local diffusion images (--dreamer-dir) + OpenAI/Claude Realizer",
        "DREAMER_PROVIDER": "local",
        "DREAMER_LOCAL_DIR": "./my_candidates",
        "REALIZER_PROVIDER": "openai",
        "DAG_MODEL": "gpt-6.3-astra",
        "DAG_VISION_MODEL": "gpt-6.3-astra",
    },
}


def _mask(secret: str) -> str:
    if not secret or secret.startswith("your_"):
        return "(not set)"
    if len(secret) <= 10:
        return "*" * len(secret)
    return f"{secret[:5]}...{secret[-4:]}"


def run_check(env_path: Path = ENV_PATH) -> int:
    """Inspect .env, API readiness (keys masked), Python dependencies, Playwright, and ffmpeg."""
    cfg = PipelineConfig.from_env(env_path if env_path.is_file() else None)
    print("=== DAG Pipeline Environment Check ===")
    print(f"Config file       : {env_path} ({'found' if env_path.is_file() else 'missing — run configure.py'})")
    print(f"Dreamer provider  : {cfg.dreamer_provider}")
    if cfg.dreamer_provider == "minimax":
        print(f"  MINIMAX_API_BASE: {cfg.minimax_api_base}")
        print(f"  MINIMAX_MODEL   : {cfg.minimax_image_model} (video: {cfg.minimax_video_model})")
        print(f"  MINIMAX_API_KEY : {_mask(cfg.minimax_api_key)}")
    elif cfg.dreamer_provider in ("openai", "openai-compat", "custom"):
        print(f"  DREAMER_BASE_URL: {cfg.dreamer_base_url or 'https://api.openai.com/v1 (default)'}")
        print(f"  DREAMER_MODEL   : {cfg.dreamer_image_model}")
        print(f"  DREAMER_API_KEY : {_mask(cfg.dreamer_api_key)}")
    elif cfg.dreamer_provider == "local":
        print(f"  DREAMER_LOCAL   : {cfg.dreamer_local_dir or '(pass --dreamer-dir)'}")

    print(f"Realizer provider : {cfg.realizer_provider}")
    if cfg.realizer_provider == "anthropic":
        print(f"  ANTHROPIC_BASE  : {cfg.anthropic_base_url}")
        print(f"  ANTHROPIC_MODEL : {cfg.anthropic_model}")
        print(f"  ANTHROPIC_KEY   : {_mask(cfg.anthropic_api_key)}")
    else:
        print(f"  OPENAI_BASE_URL : {cfg.openai_base_url or 'https://api.openai.com/v1 (default)'}")
        print(f"  DAG_MODEL       : {cfg.dag_model} (vision: {cfg.dag_vision_model})")
        print(f"  OPENAI_API_KEY  : {_mask(cfg.openai_api_key)}")

    print("\nDependencies:")
    missing = []
    for pkg in ("openai", "requests", "PIL", "playwright"):
        ok = importlib.util.find_spec(pkg) is not None
        print(f"  {pkg:<12}: {'OK' if ok else 'MISSING'}")
        if not ok:
            missing.append(pkg)
    print(f"  {'ffmpeg':<12}: {'OK (' + shutil.which('ffmpeg') + ')' if shutil.which('ffmpeg') else 'optional (needed only for --record-mp4)'}")
    if missing:
        print("\nInstall missing deps: pip install -r dag_pipeline/requirements.txt && playwright install chromium")
        return 1
    print("\nReady! Try an offline smoke test:")
    print("  python3 dag_pipeline/run_dag.py --preset rose --rounds 1 --dry-run")
    return 0


def _write_env(values: dict[str, str], out_path: Path) -> None:
    lines = [
        "# Generated by dag_pipeline/configure.py (never commit this file)",
        "",
    ]
    for key, val in values.items():
        if val != "":
            lines.append(f"{key}={val}")
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    try:
        out_path.chmod(0o600)
    except OSError:
        pass


def _ask(label: str, default: str = "", secret: bool = False) -> str:
    suffix = f" [{default}]" if default and not secret else (" [leave empty to skip]" if secret else "")
    prompt = f"  {label}{suffix}: "
    raw = getpass(prompt) if secret else input(prompt)
    val = raw.strip()
    return val if val else default


def interactive_wizard(out_path: Path) -> None:
    print("\n=== DAG Open-Source Pipeline · 1-Click API Configuration ===")
    keys = list(PRESET_PROFILES.keys())
    for i, name in enumerate(keys, start=1):
        print(f"  [{i}] {name:<15} — {PRESET_PROFILES[name]['desc']}")
    choice = input("\nSelect a provider preset [1]: ").strip() or "1"
    if choice.isdigit() and 1 <= int(choice) <= len(keys):
        preset = keys[int(choice) - 1]
    elif choice in PRESET_PROFILES:
        preset = choice
    else:
        preset = "minimax-openai"

    vals = {k: v for k, v in PRESET_PROFILES[preset].items() if k != "desc"}
    print(f"\nConfiguring `{preset}`:")

    if vals["DREAMER_PROVIDER"] == "minimax":
        vals["MINIMAX_API_BASE"] = _ask("MiniMax API base (cn: api.minimax.cn / global: api.minimax.io)", vals["MINIMAX_API_BASE"])
        vals["MINIMAX_IMAGE_MODEL"] = _ask("MiniMax Image model", vals["MINIMAX_IMAGE_MODEL"])
        vals["MINIMAX_API_KEY"] = _ask("MINIMAX_API_KEY", secret=True)
    elif vals["DREAMER_PROVIDER"] in ("openai", "openai-compat"):
        if preset == "custom":
            vals["DREAMER_BASE_URL"] = _ask("Dreamer OpenAI-compatible base URL", "https://api.openai.com/v1")
            vals["DREAMER_API_KEY"] = _ask("DREAMER_API_KEY (optional, defaults to OPENAI_API_KEY)", secret=True)
        vals["DREAMER_IMAGE_MODEL"] = _ask("Dreamer Image model", vals["DREAMER_IMAGE_MODEL"])
    elif vals["DREAMER_PROVIDER"] == "local":
        vals["DREAMER_LOCAL_DIR"] = _ask("Local diffusion images folder", vals["DREAMER_LOCAL_DIR"])

    if vals["REALIZER_PROVIDER"] == "anthropic":
        vals["ANTHROPIC_BASE_URL"] = _ask("Anthropic API base", vals["ANTHROPIC_BASE_URL"])
        vals["ANTHROPIC_MODEL"] = _ask("Anthropic model", vals["ANTHROPIC_MODEL"])
        vals["ANTHROPIC_API_KEY"] = _ask("ANTHROPIC_API_KEY", secret=True)
    else:
        if preset == "custom":
            vals["OPENAI_BASE_URL"] = _ask("Realizer OpenAI-compatible base URL", "https://api.openai.com/v1")
        else:
            custom_url = _ask("Optional OPENAI_BASE_URL (Enter for official OpenAI)", "")
            if custom_url:
                vals["OPENAI_BASE_URL"] = custom_url
        model = _ask("Visual Coding model (DAG_MODEL)", vals["DAG_MODEL"])
        vals["DAG_MODEL"] = model
        vals["DAG_VISION_MODEL"] = model
        vals["OPENAI_API_KEY"] = _ask("OPENAI_API_KEY", secret=True)

    _write_env(vals, out_path)
    print(f"\nSaved configuration to {out_path} (chmod 600).")
    run_check(out_path)


def main() -> None:
    parser = argparse.ArgumentParser(description="Configure MiniMax / OpenAI / Claude / Custom APIs for DAG.")
    parser.add_argument("--preset", choices=list(PRESET_PROFILES.keys()), default=None, help="Non-interactive provider preset.")
    parser.add_argument("--minimax-key", default="", help="MiniMax API key.")
    parser.add_argument("--minimax-base", default="", help="MiniMax API base (default: https://api.minimax.cn or https://api.minimax.io).")
    parser.add_argument("--minimax-model", default="", help="MiniMax image model (default: MiniMax-H3-Image).")
    parser.add_argument("--openai-key", default="", help="OpenAI or compatible API key.")
    parser.add_argument("--openai-base-url", default="", help="Custom OpenAI-compatible base URL.")
    parser.add_argument("--dreamer-key", default="", help="Separate Dreamer image API key (optional).")
    parser.add_argument("--dreamer-base-url", default="", help="Separate Dreamer image API base URL (optional).")
    parser.add_argument("--dreamer-model", default="", help="Dreamer image model (e.g. gpt-image-1).")
    parser.add_argument("--dreamer-dir", default="", help="Local diffusion image folder for --preset local.")
    parser.add_argument("--anthropic-key", default="", help="Anthropic API key (for --preset minimax-claude).")
    parser.add_argument("--model", default="", help="Override Realizer model (DAG_MODEL / ANTHROPIC_MODEL).")
    parser.add_argument("--out", type=Path, default=ENV_PATH, help="Target .env path (default: dag_pipeline/.env).")
    parser.add_argument("--check", action="store_true", help="Inspect current configuration and dependencies without editing.")
    args = parser.parse_args()

    if args.check:
        sys.exit(run_check(args.out))

    if args.preset is None:
        if sys.stdin.isatty():
            interactive_wizard(args.out)
            return
        args.preset = "minimax-openai"

    vals = {k: v for k, v in PRESET_PROFILES[args.preset].items() if k != "desc"}
    if args.minimax_key:
        vals["MINIMAX_API_KEY"] = args.minimax_key
    if args.minimax_base:
        vals["MINIMAX_API_BASE"] = args.minimax_base
    if args.minimax_model:
        vals["MINIMAX_IMAGE_MODEL"] = args.minimax_model
    if args.openai_key:
        vals["OPENAI_API_KEY"] = args.openai_key
    if args.openai_base_url:
        vals["OPENAI_BASE_URL"] = args.openai_base_url
    if args.dreamer_key:
        vals["DREAMER_API_KEY"] = args.dreamer_key
    if args.dreamer_base_url:
        vals["DREAMER_BASE_URL"] = args.dreamer_base_url
    if args.dreamer_model:
        vals["DREAMER_IMAGE_MODEL"] = args.dreamer_model
    if args.dreamer_dir:
        vals["DREAMER_LOCAL_DIR"] = args.dreamer_dir
    if args.anthropic_key:
        vals["ANTHROPIC_API_KEY"] = args.anthropic_key
    if args.model:
        if vals.get("REALIZER_PROVIDER") == "anthropic":
            vals["ANTHROPIC_MODEL"] = args.model
        else:
            vals["DAG_MODEL"] = args.model
            vals["DAG_VISION_MODEL"] = args.model

    _write_env(vals, args.out)
    print(f"Wrote `{args.preset}` configuration to {args.out}")
    run_check(args.out)


if __name__ == "__main__":
    main()
