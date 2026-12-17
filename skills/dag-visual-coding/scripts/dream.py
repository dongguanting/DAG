#!/usr/bin/env python3
"""Standalone Dreamer CLI for the `dag-visual-coding` Skill.

Samples N=5 diverse visual anchors (MiniMax H3, OpenAI / OpenAI-compatible Images, or Local Dir)
and optionally generates a 3-view orthographic turnaround sheet for 3D modeling.
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import os
from pathlib import Path
from typing import Sequence

from PIL import Image

ART_DIRECTIONS: tuple[str, ...] = (
    "Architectural realism with dramatic directional daylight, crisp shadows, and tactile surface grain.",
    "Editorial studio lighting with high-contrast focal silhouette and refined complementary accents.",
    "Atmospheric depth with receding foreground-to-background planes and warm/cool light interplay.",
    "Precision craft close-up emphasizing material micro-detail, symmetry, and optical reflections.",
    "Stylized cinematic keyframe with bold color harmony, clear spatial hierarchy, and iconic framing.",
)

FRAMING_CUES: dict[str, str] = {
    "image": "Show the finished hero composition edge to edge, no device frame, border or UI chrome.",
    "video": "Freeze one dramatic cinematic peak frame of the motion. No player chrome, captions or borders.",
    "3d": "Show one fully visible hero 3D model or mechanical assembly in studio lighting, no modeling UI or gizmos.",
    "game3d": "Show one crisp in-play 3D viewport with clear spatial depth and architectural landmarks; no device bezel.",
    "web": "Show one complete desktop viewport of the tactile interactive interface; no browser frame.",
}


def load_env(env_path: Path | None = None) -> None:
    candidates = [p for p in (env_path, Path.cwd() / ".env", Path.cwd() / "dag_pipeline" / ".env") if p]
    for path in candidates:
        if path.is_file():
            for raw in path.read_text(encoding="utf-8").splitlines():
                line = raw.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.split(" #", 1)[0].strip().strip('"').strip("'"))


def _normalize_png(raw: bytes) -> bytes:
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    return buf.getvalue()


def _minimax_post(url: str, api_key: str, payload: dict) -> bytes:
    import requests

    resp = requests.post(
        url,
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        json=payload,
        timeout=(15, 120),
    )
    resp.raise_for_status()
    data = resp.json()
    base_resp = data.get("base_resp") or {}
    if isinstance(base_resp.get("status_code"), int) and base_resp["status_code"] != 0:
        raise RuntimeError(f"MiniMax API error {base_resp['status_code']}: {base_resp.get('status_msg', '')}")
    pd = data.get("data")
    if isinstance(pd, dict) and pd.get("image_base64"):
        return _normalize_png(base64.b64decode(pd["image_base64"][0]))
    if isinstance(pd, list) and pd:
        item = pd[0]
        if "b64_json" in item:
            return _normalize_png(base64.b64decode(item["b64_json"]))
        if "url" in item:
            dl = requests.get(item["url"], timeout=(15, 90))
            dl.raise_for_status()
            return _normalize_png(dl.content)
    raise RuntimeError(f"Unexpected MiniMax response keys: {list(data.keys())}")


def _generate_one(provider: str, prompt: str, size: str = "1280x736") -> bytes:
    if provider == "minimax":
        key = os.environ.get("MINIMAX_API_KEY", "").strip()
        if not key:
            raise RuntimeError("MINIMAX_API_KEY is not set.")
        base = os.environ.get("MINIMAX_API_BASE", "https://api.minimax.cn").rstrip("/")
        model = os.environ.get("MINIMAX_IMAGE_MODEL", "MiniMax-H3-Image")
        if model.lower().startswith("image-"):
            gid = os.environ.get("MINIMAX_GROUP_ID", "").strip()
            url = f"{base}/v1/image_generation" + (f"?GroupId={gid}" if gid else "")
            return _minimax_post(url, key, {"model": model, "prompt": prompt, "aspect_ratio": "16:9", "response_format": "base64", "n": 1})
        return _minimax_post(
            f"{base}/v1/images/generations",
            key,
            {"model": model, "prompt": prompt, "size": size, "n": 1, "output_format": "png", "response_format": "b64_json", "disable_prompt_enhanced": True},
        )
    if provider in ("openai", "openai-compat"):
        import requests
        from openai import OpenAI

        key = os.environ.get("DREAMER_API_KEY") or os.environ.get("OPENAI_API_KEY", "")
        if not key:
            raise RuntimeError("DREAMER_API_KEY or OPENAI_API_KEY is not set.")
        base = os.environ.get("DREAMER_BASE_URL") or os.environ.get("OPENAI_BASE_URL") or None
        model = os.environ.get("DREAMER_IMAGE_MODEL", "gpt-image-1")
        client = OpenAI(api_key=key, base_url=base)
        kwargs: dict = {"model": model, "prompt": prompt, "size": "1536x1024" if "gpt-image" in model else "1792x1024", "n": 1}
        if "gpt-image" not in model:
            kwargs["response_format"] = "b64_json"
        item = client.images.generate(**kwargs).data[0]
        if getattr(item, "b64_json", None):
            return _normalize_png(base64.b64decode(item.b64_json))
        dl = requests.get(item.url, timeout=(15, 90))
        dl.raise_for_status()
        return _normalize_png(dl.content)
    raise ValueError(f"Unsupported provider: {provider}")


def generate_turnaround(anchor_png: Path, out_png: Path, provider: str = "minimax") -> Path:
    """Generate a Front / Side / Back orthographic 3-view sheet anchored to a Top-1 3D visual study."""
    prompt = (
        "Create a clean 3-view orthographic character/object turnaround sheet (Front view on left, "
        "90-degree Side profile in center, Back view on right) of the EXACT same subject, materials, "
        "proportions, and palette as the reference image. Neutral studio backdrop, aligned baseline height, "
        "no text labels, no watermarks, crisp lighting."
    )
    out_png.parent.mkdir(parents=True, exist_ok=True)
    if provider == "minimax":
        key = os.environ.get("MINIMAX_API_KEY", "").strip()
        if not key:
            raise RuntimeError("MINIMAX_API_KEY is required for --turnaround.")
        base = os.environ.get("MINIMAX_API_BASE", "https://api.minimax.cn").rstrip("/")
        model = os.environ.get("MINIMAX_IMAGE_MODEL", "MiniMax-H3-Image")
        b64 = base64.b64encode(anchor_png.read_bytes()).decode("ascii")
        raw = _minimax_post(
            f"{base}/v1/images/edits",
            key,
            {
                "model": model,
                "prompt": prompt,
                "size": "1280x736",
                "n": 1,
                "output_format": "png",
                "response_format": "b64_json",
                "images": [{"image_url": f"data:image/png;base64,{b64}"}],
            },
        )
        out_png.write_bytes(raw)
        return out_png
    raise RuntimeError("Turnaround edit currently uses MiniMax H3 /v1/images/edits (or your agent's native image-edit tool).")


def main() -> None:
    load_env()
    parser = argparse.ArgumentParser(description="Sample N diverse visual anchors or a 3-view turnaround for DAG.")
    parser.add_argument("--prompt", default="", help="Visual brief.")
    parser.add_argument("--mode", choices=list(FRAMING_CUES.keys()), default="image")
    parser.add_argument("--provider", choices=["minimax", "openai", "openai-compat", "local"], default=os.environ.get("DREAMER_PROVIDER", "minimax"))
    parser.add_argument("--dreamer-dir", type=Path, default=None, help="Copy local diffusion images instead of calling API.")
    parser.add_argument("--turnaround", type=Path, default=None, help="Anchor PNG to expand into a Front/Side/Back 3-view sheet.")
    parser.add_argument("--n", type=int, default=5)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()

    if args.turnaround:
        out_png = args.out if args.out.suffix.lower() == ".png" else (args.out / "turnaround.png")
        res = generate_turnaround(args.turnaround, out_png, provider=args.provider)
        print(f"Saved 3-view turnaround sheet: {res}")
        return

    args.out.mkdir(parents=True, exist_ok=True)
    manifest: list[dict] = []
    if args.dreamer_dir or args.provider == "local":
        src_dir = args.dreamer_dir or Path(os.environ.get("DREAMER_LOCAL_DIR", "./candidates"))
        files = sorted(p for p in src_dir.iterdir() if p.is_file() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"})[: args.n]
        if not files:
            raise RuntimeError(f"No candidate images found in {src_dir}")
        for idx, src in enumerate(files, start=1):
            dst = args.out / f"{idx:02d}.png"
            dst.write_bytes(_normalize_png(src.read_bytes()))
            manifest.append({"index": idx, "source": src.name, "image": dst.name})
    else:
        if not args.prompt:
            parser.error("--prompt is required unless --dreamer-dir or --turnaround is passed.")
        cue = FRAMING_CUES[args.mode]
        for idx in range(1, args.n + 1):
            direction = ART_DIRECTIONS[(idx - 1) % len(ART_DIRECTIONS)]
            full_prompt = f"{args.prompt.strip()}\n{cue}\nArt direction #{idx}: {direction} The brief takes priority over styling. Deliver a single static image."
            dst = args.out / f"{idx:02d}.png"
            dst.write_bytes(_generate_one(args.provider, full_prompt))
            manifest.append({"index": idx, "direction": direction, "prompt": full_prompt, "image": dst.name})
            print(f"[{idx}/{args.n}] Saved {dst}")

    (args.out / "manifest.json").write_text(json.dumps({"provider": args.provider, "proposals": manifest}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Manifest written: {args.out / 'manifest.json'}")


if __name__ == "__main__":
    main()
