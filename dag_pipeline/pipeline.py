"""High-level Python API (`DAGPipeline`) for Visual Demo generation and Visual Editing."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
import difflib
import json
from pathlib import Path
import re
import shutil

try:
    from .config import DEFAULT_OUT_DIR, EDIT_PRESETS, MODALITIES, REPO_ROOT, PipelineConfig
    from .dreamer import BaseDreamer, create_dreamer
    from .realizer import BaseRealizer, create_realizer
    from .renderer import compute_visual_metrics, measure_border_drift, measure_motion_delta, render_html, save_side_by_side
except ImportError:
    from config import DEFAULT_OUT_DIR, EDIT_PRESETS, MODALITIES, REPO_ROOT, PipelineConfig
    from dreamer import BaseDreamer, create_dreamer
    from realizer import BaseRealizer, create_realizer
    from renderer import compute_visual_metrics, measure_border_drift, measure_motion_delta, render_html, save_side_by_side


def _slugify(text: str) -> str:
    clean = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return clean[:36] or "dag-run"


def _bundle_market_scripts(html: str, folder: Path) -> str:
    """Keep the cabinet runnable outside the repo without sending Three.js to the model."""
    for name in ("../../vendor/three.min.js", "market.js"):
        code = (folder / name).read_text(encoding="utf-8")
        if name.endswith("three.min.js"):
            license_text = (folder / "../../vendor/THREE-LICENSE.txt").read_text(encoding="utf-8")
            code = f"/*{license_text}*/\n{code}"
        script = "<script>" + code.replace("</script", "<\\/script") + "</script>"
        for quote in ('"', "'"):
            html = html.replace(f"<script src={quote}{name}{quote}></script>", script)
    return html


@dataclass
class GenerationResult:
    run_dir: Path
    final_html: Path
    preview_png: Path
    comparison_png: Path
    anchor_png: Path
    trace_json: Path
    mp4_path: Path | None
    console_errors: list[str]


@dataclass
class EditResult:
    out_dir: Path
    edited_html: Path
    patch_diff: Path
    before_png: Path
    after_png: Path
    comparison_png: Path
    report_json: Path
    border_drift: dict
    summary: str


class DAGPipeline:
    """Composable Python interface for both DAG generation and Zero-Drift Visual Editing.

    Example:
        >>> from dag_pipeline import DAGPipeline
        >>> dag = DAGPipeline.from_env()
        >>> gen = dag.generate("Gothic rose window with 8 turquoise petals", mode="image")
        >>> ed = dag.edit(gen.final_html, "Change 8 petals into 13 prime petals; lock outer stone.")
    """

    def __init__(
        self,
        config: PipelineConfig | None = None,
        dreamer: BaseDreamer | None = None,
        realizer: BaseRealizer | None = None,
        dry_run: bool = False,
    ) -> None:
        self.config = config or PipelineConfig.from_env()
        self.dry_run = dry_run
        self._dreamer = dreamer
        self._realizer = realizer

    @classmethod
    def from_env(
        cls,
        env_path: Path | None = None,
        dreamer_provider: str | None = None,
        dreamer_dir: Path | None = None,
        realizer_provider: str | None = None,
        model: str | None = None,
        dry_run: bool = False,
    ) -> "DAGPipeline":
        cfg = PipelineConfig.from_env(env_path)
        dreamer = create_dreamer(cfg, provider_override=dreamer_provider, local_dir_override=dreamer_dir, dry_run=dry_run)
        realizer = create_realizer(cfg, provider_override=realizer_provider, model_override=model, dry_run=dry_run)
        return cls(config=cfg, dreamer=dreamer, realizer=realizer, dry_run=dry_run)

    @property
    def dreamer(self) -> BaseDreamer:
        if self._dreamer is None:
            self._dreamer = create_dreamer(self.config, dry_run=self.dry_run)
        return self._dreamer

    @property
    def realizer(self) -> BaseRealizer:
        if self._realizer is None:
            self._realizer = create_realizer(self.config, dry_run=self.dry_run)
        return self._realizer

    def generate(
        self,
        prompt: str,
        mode: str = "image",
        n: int = 5,
        rounds: int = 2,
        out_dir: Path | None = None,
        record_mp4: bool = False,
        verbose: bool = True,
    ) -> GenerationResult:
        """Track A: Text -> Dream (N) -> Select Top-1 V* -> Visual Coding -> Render-Review loop."""
        if mode not in MODALITIES:
            raise ValueError(f"Unknown mode={mode!r}. Expected one of: {', '.join(sorted(MODALITIES))}")
        spec = MODALITIES[mode]
        run_id = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{mode}_{_slugify(prompt)}"
        run_dir = Path(out_dir) if out_dir else (DEFAULT_OUT_DIR / run_id)
        d_dreams, d_select, d_rounds, d_final = (
            run_dir / "01_dreams",
            run_dir / "02_selected",
            run_dir / "03_rounds",
            run_dir / "04_final",
        )
        for d in (d_dreams, d_select, d_rounds, d_final):
            d.mkdir(parents=True, exist_ok=True)

        if verbose:
            print(f"[1/4 Dream] ({self.dreamer.provider_name}) Sampling N={n} visual proposals for `{mode}`...")
        proposals = self.dreamer.dream(prompt, spec, d_dreams, n=n)

        if verbose:
            print(f"[2/4 Select] ({self.realizer.provider_name}:{self.realizer.vision_model}) Selecting Top-1 anchor V*...")
        selection = self.realizer.select_top1(prompt, spec, [p.image_path for p in proposals])
        anchor_copy = d_select / "anchor.png"
        shutil.copy2(selection.selected_image, anchor_copy)
        (d_select / "selection.json").write_text(
            json.dumps(
                {
                    "selected_index": selection.selected_index,
                    "source_proposal": selection.selected_image.name,
                    "reasons": selection.reasons,
                    "art_breakdown": selection.art_breakdown,
                },
                indent=2,
                ensure_ascii=False,
            )
            + "\n",
            encoding="utf-8",
        )

        if verbose:
            print(f"[3/4 Code] ({self.realizer.provider_name}:{self.realizer.model}) Synthesizing Round 0 program...")
        html = self.realizer.synthesize_code(prompt, spec, selection)
        r0_html, r0_png = d_rounds / "r0.html", d_rounds / "r0.png"
        r0_html.write_text(html, encoding="utf-8")
        report = render_html(r0_html, r0_png, spec.width, spec.height, capture_frames=1, dry_run=self.dry_run)
        r0_metrics = compute_visual_metrics(anchor_copy, r0_png)
        round_logs = [
            {
                "round": 0,
                "html": str(r0_html.relative_to(run_dir)),
                "render": str(r0_png.relative_to(run_dir)),
                "console_errors": report.console_errors,
                "visual_vs_anchor": r0_metrics,
                "critique": "Initial draft synthesized from Top-1 visual anchor.",
            }
        ]

        for r in range(1, rounds + 1):
            if verbose:
                print(f"[4/4 Review] Visual check and code update {r}/{rounds}...")
            res = self.realizer.refine_code(
                brief=prompt,
                spec=spec,
                reference_image=anchor_copy,
                rendered_image=report.png_path,
                current_html=html,
                round_index=r,
                console_errors=report.console_errors,
            )
            html = res.html
            rk_html, rk_png = d_rounds / f"r{r}.html", d_rounds / f"r{r}.png"
            rk_html.write_text(html, encoding="utf-8")
            report = render_html(rk_html, rk_png, spec.width, spec.height, capture_frames=1, dry_run=self.dry_run)
            round_logs.append(
                {
                    "round": r,
                    "html": str(rk_html.relative_to(run_dir)),
                    "render": str(rk_png.relative_to(run_dir)),
                    "console_errors": report.console_errors,
                    "visual_vs_anchor": compute_visual_metrics(anchor_copy, rk_png),
                    "critique": res.critique,
                }
            )

        final_html, final_png = d_final / "index.html", d_final / "preview.png"
        final_html.write_text(html, encoding="utf-8")
        final_report = render_html(
            final_html,
            final_png,
            spec.width,
            spec.height,
            capture_frames=spec.capture_frames,
            record_mp4=record_mp4,
            dry_run=self.dry_run,
        )
        compare_png = save_side_by_side(anchor_copy, final_png, d_final / "anchor_vs_dag.png", ("Dream Top-1 V*", "DAG Render"))
        final_visual = compute_visual_metrics(anchor_copy, final_png)
        final_motion = measure_motion_delta(final_report.keyframe_paths)

        trace_path = run_dir / "trace.json"
        trace_path.write_text(
            json.dumps(
                {
                    "mode": spec.mode,
                    "prompt": prompt,
                    "dreamer_provider": self.dreamer.provider_name,
                    "realizer_provider": self.realizer.provider_name,
                    "realizer_model": self.realizer.model,
                    "dry_run": self.dry_run,
                    "n_proposals": len(proposals),
                    "selected_index": selection.selected_index,
                    "rounds": round_logs,
                    "final": {
                        "html": str(final_html.relative_to(run_dir)),
                        "preview": str(final_png.relative_to(run_dir)),
                        "comparison": str(compare_png.relative_to(run_dir)),
                        "keyframes": [str(k.relative_to(run_dir)) for k in final_report.keyframe_paths],
                        "mp4": str(final_report.mp4_path.relative_to(run_dir)) if final_report.mp4_path else None,
                        "visual_vs_anchor": final_visual,
                        "motion": final_motion,
                        "console_errors": final_report.console_errors,
                    },
                },
                indent=2,
                ensure_ascii=False,
            )
            + "\n",
            encoding="utf-8",
        )
        return GenerationResult(
            run_dir=run_dir,
            final_html=final_html,
            preview_png=final_png,
            comparison_png=compare_png,
            anchor_png=anchor_copy,
            trace_json=trace_path,
            mp4_path=final_report.mp4_path,
            console_errors=final_report.console_errors,
        )

    def edit(
        self,
        input_html: Path,
        instruction: str,
        out_dir: Path | None = None,
        width: int = 1280,
        height: int = 720,
        margin_ratio: float = 0.14,
        record_mp4: bool = False,
        verbose: bool = True,
    ) -> EditResult:
        """Track B: Existing DAG Code C + Edit Instruction -> Minimal Patch + Pixel-Drift Gate."""
        src_path = Path(input_html)
        if not src_path.is_file():
            raise FileNotFoundError(f"Input DAG artifact not found: {src_path}")

        target_dir = Path(out_dir) if out_dir else (DEFAULT_OUT_DIR / f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_edit_{_slugify(instruction)}")
        target_dir.mkdir(parents=True, exist_ok=True)

        before_source = src_path.read_text(encoding="utf-8")
        is_html = src_path.suffix.lower() in (".html", ".htm")
        before_png = target_dir / "before.png"
        after_path = target_dir / f"edited{src_path.suffix}"
        after_png = target_dir / "after.png"

        if verbose:
            print("[1/3 Baseline] Capturing pre-edit baseline render...")
        before_rep = render_html(src_path, before_png, width, height, dry_run=(self.dry_run or not is_html))

        if verbose:
            print(f"[2/3 Patch] ({self.realizer.provider_name}:{self.realizer.model}) Generating minimal code patch...")
        after_source, summary = self.realizer.edit_code(before_source, instruction, before_image=before_png if is_html else None)
        # Preserve the small model-generated diff separately from bundled dependencies.
        output = after_source
        if src_path.resolve() == (REPO_ROOT / EDIT_PRESETS["market-bun"]["input"]).resolve():
            output = _bundle_market_scripts(after_source, src_path.parent)
        after_path.write_text(output, encoding="utf-8")

        diff_text = "".join(
            difflib.unified_diff(
                before_source.splitlines(keepends=True),
                after_source.splitlines(keepends=True),
                fromfile=src_path.name,
                tofile=after_path.name,
                n=2,
            )
        )
        diff_path = target_dir / "patch.diff"
        diff_path.write_text(diff_text, encoding="utf-8")

        if verbose:
            print("[3/3 Verify] Rendering post-edit artifact & measuring outer-border pixel drift...")
        after_rep = render_html(after_path, after_png, width, height, record_mp4=record_mp4, dry_run=(self.dry_run or not is_html))
        drift = measure_border_drift(before_png, after_png, margin_ratio=margin_ratio)
        compare_png = save_side_by_side(before_png, after_png, target_dir / "before_vs_after.png", ("Original", "Edited"))

        report_path = target_dir / "edit_report.json"
        report_path.write_text(
            json.dumps(
                {
                    "input": str(src_path),
                    "instruction": instruction,
                    "summary": summary,
                    "realizer_provider": self.realizer.provider_name,
                    "realizer_model": self.realizer.model,
                    "before_console_errors": before_rep.console_errors,
                    "after_console_errors": after_rep.console_errors,
                    "border_drift": drift,
                    "files": {
                        "edited": after_path.name,
                        "patch_diff": diff_path.name,
                        "before_png": before_png.name,
                        "after_png": after_png.name,
                        "comparison_png": compare_png.name,
                    },
                },
                indent=2,
                ensure_ascii=False,
            )
            + "\n",
            encoding="utf-8",
        )
        return EditResult(
            out_dir=target_dir,
            edited_html=after_path,
            patch_diff=diff_path,
            before_png=before_png,
            after_png=after_png,
            comparison_png=compare_png,
            report_json=report_path,
            border_drift=drift,
            summary=summary,
        )
