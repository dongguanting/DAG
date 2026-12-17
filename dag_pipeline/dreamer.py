"""Step 1 (Dream): Pluggable Dreamer backends (MiniMax H3, OpenAI / Compatible, or Local Directory)."""

from __future__ import annotations

import base64
from dataclasses import dataclass
import io
import json
from pathlib import Path
import time
from typing import Sequence

from PIL import Image, ImageDraw

try:
    from .config import ART_DIRECTIONS, ModalitySpec, PipelineConfig
except ImportError:
    from config import ART_DIRECTIONS, ModalitySpec, PipelineConfig


@dataclass
class DreamProposal:
    index: int
    direction: str
    prompt: str
    image_path: Path


class BaseDreamer:
    """Common interface for any diffusion / visual-prior Dreamer backend."""

    provider_name: str = "base"

    def __init__(self, dry_run: bool = False) -> None:
        self.dry_run = dry_run

    def dream(
        self,
        brief: str,
        spec: ModalitySpec,
        out_dir: Path,
        n: int = 5,
        directions: Sequence[str] = ART_DIRECTIONS,
    ) -> list[DreamProposal]:
        out_dir.mkdir(parents=True, exist_ok=True)
        proposals: list[DreamProposal] = []
        for idx in range(1, n + 1):
            direction = directions[(idx - 1) % len(directions)]
            full_prompt = (
                f"{brief.strip()}\n"
                f"{spec.framing_cue}\n"
                f"Art direction #{idx}: {direction} The brief takes priority over styling. Deliver a single static image."
            )
            img_path = out_dir / f"{idx:02d}.png"
            if self.dry_run:
                self._write_mock_proposal(img_path, spec.width, spec.height, idx, brief, direction)
            else:
                raw_png = self._generate_single(full_prompt, spec, idx)
                img_path.write_bytes(raw_png)
            proposals.append(DreamProposal(index=idx, direction=direction, prompt=full_prompt, image_path=img_path))

        manifest = {
            "provider": self.provider_name,
            "dry_run": self.dry_run,
            "proposals": [
                {"index": p.index, "direction": p.direction, "prompt": p.prompt, "image": p.image_path.name}
                for p in proposals
            ],
        }
        (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        return proposals

    def _generate_single(self, prompt: str, spec: ModalitySpec, index: int) -> bytes:
        raise NotImplementedError

    @staticmethod
    def _normalize_png(raw: bytes) -> bytes:
        im = Image.open(io.BytesIO(raw)).convert("RGB")
        buf = io.BytesIO()
        im.save(buf, format="PNG")
        return buf.getvalue()

    @staticmethod
    def _write_mock_proposal(path: Path, w: int, h: int, idx: int, brief: str, direction: str) -> None:
        palettes = [
            ((18, 36, 48), (44, 188, 212), (242, 191, 92)),
            ((34, 24, 38), (224, 118, 92), (245, 224, 178)),
            ((16, 26, 24), (82, 194, 152), (235, 214, 146)),
            ((24, 28, 42), (108, 158, 232), (246, 178, 102)),
            ((38, 26, 22), (218, 152, 74), (112, 206, 216)),
        ]
        bg, fg, accent = palettes[(idx - 1) % len(palettes)]
        im = Image.new("RGB", (w, h), bg)
        draw = ImageDraw.Draw(im)
        cx, cy = w // 2, h // 2
        r = min(w, h) // 3
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=fg, outline=accent, width=6)
        draw.ellipse((cx - r // 3, cy - r // 3, cx + r // 3, cy + r // 3), fill=accent)
        draw.text((36, 28), f"[DRY-RUN DREAM PROPOSAL #{idx:02d}]", fill=(245, 245, 245))
        draw.text((36, 56), brief[:100], fill=(220, 226, 232))
        draw.text((36, 82), direction[:110], fill=accent)
        im.save(path, format="PNG")


class MiniMaxDreamer(BaseDreamer):
    """MiniMax H3-Image (and optional H3-Image edit / H3-Lite video) Dreamer client.

    Works with both `https://api.minimax.cn` and `https://api.minimax.io`, supporting both the
    H3 OpenAI-style `/v1/images/generations` route and MiniMax `image-01` `/v1/image_generation`.
    """

    provider_name = "minimax"

    def __init__(
        self,
        api_key: str,
        api_base: str = "https://api.minimax.cn",
        image_model: str = "MiniMax-H3-Image",
        video_model: str = "MiniMax-H3-Lite",
        group_id: str = "",
        dry_run: bool = False,
    ) -> None:
        super().__init__(dry_run=dry_run)
        self.api_key = api_key
        self.api_base = api_base.rstrip("/")
        self.image_model = image_model
        self.video_model = video_model
        self.group_id = group_id
        if not self.dry_run and not self.api_key:
            raise RuntimeError(
                "MINIMAX_API_KEY is required when DREAMER_PROVIDER=minimax. "
                "Run `bash dag_pipeline/setup.sh` or pass `--dry-run`."
            )

    def _headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}

    def _generate_single(self, prompt: str, spec: ModalitySpec, index: int) -> bytes:
        if self.image_model.lower().startswith("image-"):
            # Official MiniMax image-01 endpoint
            payload = {
                "model": self.image_model,
                "prompt": prompt,
                "aspect_ratio": "16:9",
                "response_format": "base64",
                "n": 1,
            }
            url = f"{self.api_base}/v1/image_generation"
            if self.group_id:
                url = f"{url}?GroupId={self.group_id}"
            return self._post_image(url, payload)

        # MiniMax H3-Image endpoint (used across the DAG paper)
        payload = {
            "model": self.image_model,
            "prompt": prompt,
            "size": spec.image_size,
            "n": 1,
            "output_format": "png",
            "response_format": "b64_json",
            "disable_prompt_enhanced": True,
        }
        return self._post_image(f"{self.api_base}/v1/images/generations", payload)

    def edit_image(self, source_png: Path, instruction: str, out_png: Path, size: str = "1280x736") -> Path:
        """Call MiniMax H3-Image `/v1/images/edits` (used for 3-view 3D turnarounds or raster edits)."""
        out_png.parent.mkdir(parents=True, exist_ok=True)
        if self.dry_run:
            Image.open(source_png).convert("RGB").save(out_png, format="PNG")
            return out_png
        b64 = base64.b64encode(source_png.read_bytes()).decode("ascii")
        payload = {
            "model": self.image_model,
            "prompt": instruction,
            "size": size,
            "n": 1,
            "output_format": "png",
            "response_format": "b64_json",
            "images": [{"image_url": f"data:image/png;base64,{b64}"}],
        }
        out_png.write_bytes(self._post_image(f"{self.api_base}/v1/images/edits", payload))
        return out_png

    def generate_turnaround(self, anchor_png: Path, out_png: Path) -> Path:
        """Expand a Top-1 3D visual anchor into a Front / Side / Back orthographic turnaround sheet."""
        instruction = (
            "Create a clean 3-view orthographic turnaround sheet (Front view left, 90-degree Side profile "
            "center, Back view right) of the EXACT same 3D subject, materials, proportions, and palette as "
            "the reference image. Neutral studio backdrop, aligned baseline, crisp lighting, no text labels."
        )
        return self.edit_image(anchor_png, instruction, out_png)

    def generate_video_baseline(
        self,
        prompt: str,
        out_mp4: Path,
        first_frame: Path | None = None,
        duration: int = 5,
        resolution: str = "480P",
    ) -> Path:
        """Optional helper to generate a MiniMax-H3-Lite video baseline (or GAD clip from first_frame)."""
        if self.dry_run:
            raise RuntimeError("Video baseline generation requires a live MINIMAX_API_KEY (disabled in --dry-run).")
        import requests

        content: list[dict] = [{"type": "text", "text": prompt}]
        if first_frame is not None:
            b64 = base64.b64encode(first_frame.read_bytes()).decode("ascii")
            content.append({"type": "image_url", "image_url": {"url": f"data:image/png;base64,{b64}"}, "role": "first_frame"})
        body = {
            "model": self.video_model,
            "resolution": resolution,
            "duration": duration,
            "ratio": "adaptive" if first_frame else "16:9",
            "generate_audio": False,
            "content": content,
        }
        res = requests.post(f"{self.api_base}/v2/video_generation", headers=self._headers(), json=body, timeout=(15, 60))
        res.raise_for_status()
        task_id = res.json().get("task_id")
        if not task_id:
            raise RuntimeError(f"Missing task_id in MiniMax video response: {res.json()}")

        for _ in range(120):
            time.sleep(10)
            q = requests.get(f"{self.api_base}/v2/query/video_generation/{task_id}", headers=self._headers(), timeout=(15, 60))
            q.raise_for_status()
            info = q.json()
            status = (info.get("status") or "").lower()
            if status in ("success", "succeeded", "completed"):
                video_url = info.get("video_url") or (info.get("file") or {}).get("download_url")
                if not video_url:
                    raise RuntimeError(f"Video succeeded but missing download URL: {info}")
                dl = requests.get(video_url, timeout=(15, 180))
                dl.raise_for_status()
                out_mp4.parent.mkdir(parents=True, exist_ok=True)
                out_mp4.write_bytes(dl.content)
                return out_mp4
            if status in ("fail", "failed", "error"):
                raise RuntimeError(f"MiniMax video task {task_id} failed: {info}")
        raise TimeoutError(f"Timed out waiting for MiniMax video task {task_id}")

    def _post_image(self, url: str, payload: dict) -> bytes:
        import requests

        resp = requests.post(url, headers=self._headers(), json=payload, timeout=(15, 120))
        resp.raise_for_status()
        data = resp.json()
        base_resp = data.get("base_resp") or {}
        if isinstance(base_resp.get("status_code"), int) and base_resp["status_code"] != 0:
            raise RuntimeError(f"MiniMax API error {base_resp['status_code']}: {base_resp.get('status_msg', '')}")

        # Supports both `/v1/images/generations` (`data: [{b64_json|url}]`) and `image-01` (`data: {image_base64: [...]}`)
        payload_data = data.get("data")
        if isinstance(payload_data, dict) and payload_data.get("image_base64"):
            return self._normalize_png(base64.b64decode(payload_data["image_base64"][0]))
        if isinstance(payload_data, list) and payload_data:
            item = payload_data[0]
            if "b64_json" in item:
                return self._normalize_png(base64.b64decode(item["b64_json"]))
            if "url" in item:
                dl = requests.get(item["url"], timeout=(15, 90))
                dl.raise_for_status()
                return self._normalize_png(dl.content)
        raise RuntimeError(f"Unexpected MiniMax response keys: {list(data.keys())}")


class OpenAIImageDreamer(BaseDreamer):
    """OpenAI or OpenAI-compatible Images API Dreamer (e.g. `gpt-image-1`, `dall-e-3`, FLUX gateways)."""

    provider_name = "openai"

    def __init__(
        self,
        api_key: str,
        base_url: str = "",
        image_model: str = "gpt-image-1",
        dry_run: bool = False,
    ) -> None:
        super().__init__(dry_run=dry_run)
        self.api_key = api_key
        self.base_url = base_url or None
        self.image_model = image_model
        self._client = None
        if not self.dry_run:
            if not self.api_key:
                raise RuntimeError(
                    "DREAMER_API_KEY (or OPENAI_API_KEY) is required when DREAMER_PROVIDER=openai. "
                    "Run `bash dag_pipeline/setup.sh` or pass `--dry-run`."
                )
            from openai import OpenAI

            self._client = OpenAI(api_key=self.api_key, base_url=self.base_url)

    def _generate_single(self, prompt: str, spec: ModalitySpec, index: int) -> bytes:
        assert self._client is not None
        import requests

        size = "1536x1024" if "gpt-image" in self.image_model else "1792x1024"
        kwargs: dict = {"model": self.image_model, "prompt": prompt, "size": size, "n": 1}
        if "gpt-image" not in self.image_model:
            kwargs["response_format"] = "b64_json"
        resp = self._client.images.generate(**kwargs)
        item = resp.data[0]
        if getattr(item, "b64_json", None):
            return self._normalize_png(base64.b64decode(item.b64_json))
        if getattr(item, "url", None):
            dl = requests.get(item.url, timeout=(15, 90))
            dl.raise_for_status()
            return self._normalize_png(dl.content)
        raise RuntimeError("OpenAI image generation returned neither b64_json nor url.")


class LocalDirDreamer(BaseDreamer):
    """Bring-Your-Own-Images Dreamer: load local diffusion candidates (ComfyUI / diffusers / Midjourney)."""

    provider_name = "local"

    def __init__(self, source_dir: Path, dry_run: bool = False) -> None:
        super().__init__(dry_run=dry_run)
        self.source_dir = Path(source_dir)

    def dream(
        self,
        brief: str,
        spec: ModalitySpec,
        out_dir: Path,
        n: int = 5,
        directions: Sequence[str] = ART_DIRECTIONS,
    ) -> list[DreamProposal]:
        out_dir.mkdir(parents=True, exist_ok=True)
        if self.dry_run and not self.source_dir.is_dir():
            return super().dream(brief, spec, out_dir, n=n, directions=directions)
        if not self.source_dir.is_dir():
            raise FileNotFoundError(f"DREAMER_LOCAL_DIR does not exist: {self.source_dir}")
        exts = {".png", ".jpg", ".jpeg", ".webp"}
        files = sorted(p for p in self.source_dir.iterdir() if p.is_file() and p.suffix.lower() in exts)[:n]
        if not files:
            raise RuntimeError(f"No PNG/JPG/WebP candidate images found in {self.source_dir}")
        proposals: list[DreamProposal] = []
        for idx, src in enumerate(files, start=1):
            dst = out_dir / f"{idx:02d}.png"
            dst.write_bytes(self._normalize_png(src.read_bytes()))
            proposals.append(DreamProposal(index=idx, direction=f"Local image: {src.name}", prompt=brief, image_path=dst))
        manifest = {
            "provider": self.provider_name,
            "source_dir": str(self.source_dir),
            "proposals": [{"index": p.index, "source": p.direction, "image": p.image_path.name} for p in proposals],
        }
        (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        return proposals


def create_dreamer(
    cfg: PipelineConfig,
    provider_override: str | None = None,
    local_dir_override: Path | None = None,
    dry_run: bool = False,
) -> BaseDreamer:
    """Factory that constructs the configured Dreamer backend."""
    provider = (provider_override or cfg.dreamer_provider or "minimax").lower()
    if local_dir_override is not None:
        return LocalDirDreamer(local_dir_override, dry_run=dry_run)
    if provider == "local":
        return LocalDirDreamer(Path(cfg.dreamer_local_dir or "./candidates"), dry_run=dry_run)
    if provider in ("openai", "openai-compat", "custom"):
        return OpenAIImageDreamer(
            api_key=cfg.dreamer_api_key,
            base_url=cfg.dreamer_base_url,
            image_model=cfg.dreamer_image_model,
            dry_run=dry_run,
        )
    if provider == "minimax":
        return MiniMaxDreamer(
            api_key=cfg.minimax_api_key,
            api_base=cfg.minimax_api_base,
            image_model=cfg.minimax_image_model,
            video_model=cfg.minimax_video_model,
            group_id=cfg.minimax_group_id,
            dry_run=dry_run,
        )
    raise ValueError(f"Unsupported DREAMER_PROVIDER={provider!r}. Choose from: minimax, openai, openai-compat, local.")


# Backward-compatible alias
MiniMaxH3Dreamer = MiniMaxDreamer
