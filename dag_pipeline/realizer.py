"""Steps 2-4 (Select, Visual Coding, Refine) + Visual Editing via OpenAI-Compatible or Anthropic APIs."""

from __future__ import annotations

import base64
from dataclasses import dataclass
import json
from pathlib import Path
import re
from typing import Sequence

try:
    from .config import ModalitySpec, PipelineConfig, read_prompt
except ImportError:
    from config import ModalitySpec, PipelineConfig, read_prompt


def _image_bytes_and_mime(path: Path) -> tuple[str, str]:
    raw = path.read_bytes()
    ext = path.suffix.lower().lstrip(".")
    mime = {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp"}.get(ext, "image/png")
    return base64.b64encode(raw).decode("ascii"), mime


def _image_to_data_url(path: Path) -> str:
    b64, mime = _image_bytes_and_mime(path)
    return f"data:{mime};base64,{b64}"


def _extract_html(text: str) -> str:
    m = re.search(r"```(?:html)?\s*(<!doctype html[\s\S]*?</html>)\s*```", text, re.IGNORECASE)
    if m:
        return m.group(1).strip() + "\n"
    m = re.search(r"(<!doctype html[\s\S]*?</html>)", text, re.IGNORECASE)
    if m:
        return m.group(1).strip() + "\n"
    m = re.search(r"```(?:html)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if m:
        return m.group(1).strip() + "\n"
    return text.strip() + "\n"


def _extract_json(text: str) -> dict:
    m = re.search(r"```(?:json)?\s*(\{[\s\S]*?\})\s*```", text, re.IGNORECASE)
    blob = m.group(1) if m else text[text.find("{") : text.rfind("}") + 1]
    return json.loads(blob)


@dataclass
class SelectionResult:
    selected_index: int
    selected_image: Path
    reasons: list[str]
    art_breakdown: str


@dataclass
class RefineResult:
    round_index: int
    critique: str
    html: str


class BaseRealizer:
    """Shared DAG Select / Synthesize / Refine / Visual-Edit orchestration logic."""

    provider_name: str = "base"

    def __init__(self, model: str, vision_model: str, dry_run: bool = False) -> None:
        self.model = model
        self.vision_model = vision_model
        self.dry_run = dry_run

    def _complete(
        self,
        model: str,
        system_prompt: str,
        text_parts: Sequence[str],
        image_paths: Sequence[tuple[str, Path]] = (),
        temperature: float = 0.25,
    ) -> str:
        raise NotImplementedError

    def select_top1(self, brief: str, spec: ModalitySpec, candidate_images: Sequence[Path]) -> SelectionResult:
        """Step 2 (Select): Pick the Top-1 visual anchor V* from N proposals."""
        if self.dry_run:
            return SelectionResult(
                selected_index=1,
                selected_image=candidate_images[0],
                reasons=[f"Proposal #{i} evaluated cleanly (dry-run)." for i in range(1, len(candidate_images) + 1)],
                art_breakdown="Radial hero subject centered in 16:9 frame; directional rim lighting; clean editable parameters.",
            )

        sys_prompt = read_prompt("select.txt")
        intro = (
            f"Target modality: {spec.mode} ({spec.width}x{spec.height})\n"
            f"User brief: {brief}\n"
            f"Inspect all {len(candidate_images)} candidate images in order (1..{len(candidate_images)}) and return strict JSON."
        )
        reply = self._complete(
            self.vision_model,
            sys_prompt,
            [intro],
            [(f"Candidate #{i}:", p) for i, p in enumerate(candidate_images, start=1)],
            temperature=0.2,
        )
        parsed = _extract_json(reply)
        pick = max(1, min(len(candidate_images), int(parsed.get("selected", 1))))
        return SelectionResult(
            selected_index=pick,
            selected_image=candidate_images[pick - 1],
            reasons=[str(r) for r in parsed.get("reasons", [])],
            art_breakdown=str(parsed.get("art_breakdown", "")),
        )

    def synthesize_code(self, brief: str, spec: ModalitySpec, selection: SelectionResult) -> str:
        """Step 3 (Visual Coding): Generate executable HTML/Canvas/WebGL/Three.js guided by V*."""
        if self.dry_run:
            return self._mock_html(brief, spec, petals=8, round_num=0)

        sys_prompt = read_prompt(spec.realize_prompt_file)
        prompt = (
            f"User brief:\n{brief}\n\n"
            f"Modality: {spec.mode} (target canvas {spec.width}x{spec.height})\n\n"
            f"Visual anchor analysis:\n{selection.art_breakdown}\n\n"
            "Use the attached diffusion reference as visual inspiration for composition, color harmony, "
            "lighting, material craft and spatial depth. Deliver a single self-contained HTML file with "
            "clean top-level editable parameters (e.g., window.DAG_PARAMS) and zero external image assets."
        )
        reply = self._complete(self.model, sys_prompt, [prompt], [("Selected anchor V*:", selection.selected_image)], temperature=0.3)
        return _extract_html(reply)

    def refine_code(
        self,
        brief: str,
        spec: ModalitySpec,
        reference_image: Path,
        rendered_image: Path,
        current_html: str,
        round_index: int,
        console_errors: Sequence[str] = (),
    ) -> RefineResult:
        """Step 4 (Render-Inspect-Refine): Side-by-side critique vs V* and targeted code upgrade."""
        if self.dry_run:
            return RefineResult(
                round_index=round_index,
                critique=f"Round {round_index}: refined lighting gradient and specular contrast (dry-run).",
                html=self._mock_html(brief, spec, petals=8, round_num=round_index),
            )

        sys_prompt = read_prompt("refine.txt")
        err_block = "\n".join(console_errors) if console_errors else "None"
        prompt = (
            f"Refinement round #{round_index} for modality `{spec.mode}`.\n"
            f"User brief: {brief}\n"
            f"Browser console errors from previous render:\n{err_block}\n\n"
            "Image 1 is the selected diffusion visual anchor (target inspiration).\n"
            "Image 2 is the actual Playwright Chromium render of your current HTML program.\n\n"
            "First write 3-5 concrete visual/structural critique bullets, then return the full upgraded HTML "
            "inside a single ```html ... ``` fenced block.\n\n"
            f"Current HTML:\n```html\n{current_html}\n```"
        )
        reply = self._complete(
            self.model,
            sys_prompt,
            [prompt],
            [("Image 1 (Target anchor V*):", reference_image), ("Image 2 (Current render):", rendered_image)],
            temperature=0.25,
        )
        return RefineResult(round_index=round_index, critique=reply.split("```")[0].strip(), html=_extract_html(reply))

    def edit_code(self, current_html: str, instruction: str, before_image: Path | None = None) -> tuple[str, str]:
        """Visual Editing: Apply a minimal parametric/structural patch while locking unrelated layers."""
        if self.dry_run:
            return self._dry_run_edit(current_html, instruction)

        sys_prompt = read_prompt("edit.txt")
        prompt = (
            f"Edit instruction:\n{instruction}\n\n"
            "Modify ONLY the target parameter(s) or geometry requested. Keep all non-target background, "
            "lighting, camera, typography, and layout layers pixel-identical.\n"
            "Provide a 2-sentence summary of the minimal parameter change, followed by the full updated "
            "source inside ```html ... ```.\n\n"
            f"Current source:\n```html\n{current_html}\n```"
        )
        imgs = [("Current rendered image (Before):", before_image)] if before_image and before_image.is_file() else []
        reply = self._complete(self.model, sys_prompt, [prompt], imgs, temperature=0.15)
        return _extract_html(reply), reply.split("```")[0].strip()

    @staticmethod
    def _dry_run_edit(source: str, instruction: str) -> tuple[str, str]:
        low = instruction.lower()
        if "bun" in low and "TEA" in source:
            return source.replace("TEA", "BUN", 1), "Dry-run edit: replaced shop sign `TEA -> BUN` while locking outer cabinet."
        if ("-14" in low or "14 deg" in low) and "angle" in source:
            patched = re.sub(r"(angle\s*[:=]\s*)(?:0(?:\.0)?)", r"\g<1>-14.0", source, count=1)
            if patched == source:
                patched = re.sub(r"(: 0\))", ": -14)", source, count=1)
            return patched, "Dry-run edit: updated `prism.angle = 0.0 -> -14.0` while keeping bench & laser locked."
        patched = re.sub(r"petals:\s*8", "petals: 13", source)
        if patched != source:
            return patched, "Dry-run edit: updated `petals: 8 -> 13` while leaving outer stone border untouched."
        return source + "\n<!-- dry-run edit applied -->\n", f"Dry-run edit recorded for instruction: {instruction[:90]}"

    @staticmethod
    def _mock_html(brief: str, spec: ModalitySpec, petals: int = 8, round_num: int = 0) -> str:
        safe_title = re.sub(r"[<>\"']", "", brief[:64])
        return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>DAG Dry-Run ({spec.mode})</title>
<style>
html,body{{margin:0;height:100%;background:#111318;display:grid;place-items:center;overflow:hidden;font-family:system-ui}}
canvas{{width:100vw;height:100vh;object-fit:contain;display:block}}
</style>
</head>
<body>
<canvas id="c" width="{spec.width}" height="{spec.height}"></canvas>
<script>
window.DAG_PARAMS = {{ petals: {petals}, radius: 220, round: {round_num}, mode: "{spec.mode}" }};
const cv = document.getElementById("c"), ctx = cv.getContext("2d");
function draw(t = 0) {{
  const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
  ctx.fillStyle = "#16181f";
  ctx.fillRect(0, 0, W, H);
  // Locked outer border (guarantees 0 px drift during Visual Editing)
  ctx.strokeStyle = "#3a352e";
  ctx.lineWidth = 14;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  // Clipped inner parametric aperture
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, 248, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = "#0b1a24"; ctx.fillRect(cx - 250, cy - 250, 500, 500);
  const n = window.DAG_PARAMS.petals;
  for (let i = 0; i < n; i++) {{
    const a = (i / n) * Math.PI * 2 + (window.DAG_PARAMS.mode === "video" ? t * 0.0005 : 0);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.fillStyle = i % 2 ? "#2bc4d9" : "#1f94b0";
    ctx.beginPath(); ctx.moveTo(42, 0); ctx.quadraticCurveTo(130, -34, 224, 0);
    ctx.quadraticCurveTo(130, 34, 42, 0); ctx.fill();
    ctx.restore();
  }}
  ctx.fillStyle = "#f2b84b"; ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#e8e4dc"; ctx.font = "600 18px ui-monospace,monospace";
  ctx.fillText("DAG {spec.mode.upper()} · {safe_title} · petals=" + n, 44, H - 44);
  if (window.DAG_PARAMS.mode !== "image") requestAnimationFrame(draw);
}}
draw(0);
</script>
</body>
</html>
"""


class OpenAIRealizer(BaseRealizer):
    """OpenAI or any OpenAI-compatible Vision/Coding LLM (GPT-6.3 Astra, GPT-5, OpenRouter, DeepSeek, vLLM)."""

    provider_name = "openai"

    def __init__(
        self,
        api_key: str,
        base_url: str = "",
        model: str = "gpt-6.3-astra",
        vision_model: str | None = None,
        dry_run: bool = False,
    ) -> None:
        super().__init__(model=model, vision_model=vision_model or model, dry_run=dry_run)
        self.api_key = api_key
        self.base_url = base_url or None
        self._client = None
        if not self.dry_run:
            if not self.api_key:
                raise RuntimeError(
                    "OPENAI_API_KEY is required when REALIZER_PROVIDER=openai. "
                    "Run `bash dag_pipeline/setup.sh` or pass `--dry-run`."
                )
            from openai import OpenAI

            self._client = OpenAI(api_key=self.api_key, base_url=self.base_url)

    def _complete(
        self,
        model: str,
        system_prompt: str,
        text_parts: Sequence[str],
        image_paths: Sequence[tuple[str, Path]] = (),
        temperature: float = 0.25,
    ) -> str:
        assert self._client is not None
        content: list[dict] = [{"type": "text", "text": t} for t in text_parts]
        for label, img_path in image_paths:
            if label:
                content.append({"type": "text", "text": label})
            content.append({"type": "image_url", "image_url": {"url": _image_to_data_url(img_path), "detail": "high"}})
        resp = self._client.chat.completions.create(
            model=model,
            temperature=temperature,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": content},
            ],
        )
        return (resp.choices[0].message.content or "").strip()


class AnthropicRealizer(BaseRealizer):
    """Native Anthropic Messages API Realizer (Claude Vision/Coding, zero extra SDK required)."""

    provider_name = "anthropic"

    def __init__(
        self,
        api_key: str,
        base_url: str = "https://api.anthropic.com",
        model: str = "claude-sonnet-4-5",
        dry_run: bool = False,
    ) -> None:
        super().__init__(model=model, vision_model=model, dry_run=dry_run)
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        if not self.dry_run and not self.api_key:
            raise RuntimeError(
                "ANTHROPIC_API_KEY is required when REALIZER_PROVIDER=anthropic. "
                "Run `bash dag_pipeline/setup.sh` or pass `--dry-run`."
            )

    def _complete(
        self,
        model: str,
        system_prompt: str,
        text_parts: Sequence[str],
        image_paths: Sequence[tuple[str, Path]] = (),
        temperature: float = 0.25,
    ) -> str:
        import requests

        content: list[dict] = [{"type": "text", "text": t} for t in text_parts]
        for label, img_path in image_paths:
            if label:
                content.append({"type": "text", "text": label})
            b64, mime = _image_bytes_and_mime(img_path)
            content.append({"type": "image", "source": {"type": "base64", "media_type": mime, "data": b64}})

        resp = requests.post(
            f"{self.base_url}/v1/messages",
            headers={
                "x-api-key": self.api_key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": model,
                "max_tokens": 16384,
                "temperature": temperature,
                "system": system_prompt,
                "messages": [{"role": "user", "content": content}],
            },
            timeout=(15, 300),
        )
        resp.raise_for_status()
        blocks = resp.json().get("content") or []
        return "\n".join(b.get("text", "") for b in blocks if b.get("type") == "text").strip()


def create_realizer(
    cfg: PipelineConfig,
    provider_override: str | None = None,
    model_override: str | None = None,
    dry_run: bool = False,
) -> BaseRealizer:
    """Factory that constructs the configured Realizer backend."""
    provider = (provider_override or cfg.realizer_provider or "openai").lower()
    if provider == "anthropic":
        return AnthropicRealizer(
            api_key=cfg.anthropic_api_key,
            base_url=cfg.anthropic_base_url,
            model=model_override or cfg.anthropic_model,
            dry_run=dry_run,
        )
    if provider in ("openai", "openai-compat", "custom"):
        model = model_override or cfg.dag_model
        return OpenAIRealizer(
            api_key=cfg.openai_api_key,
            base_url=cfg.openai_base_url,
            model=model,
            vision_model=model_override or cfg.dag_vision_model,
            dry_run=dry_run,
        )
    raise ValueError(f"Unsupported REALIZER_PROVIDER={provider!r}. Choose from: openai, anthropic.")


# Backward-compatible alias
GPTRealizer = OpenAIRealizer
