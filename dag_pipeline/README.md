# DAG Open-Source Pipeline (`dag_pipeline/`)

<p align="center">
  <img src="../figure/dag/pipeline_flow.svg" alt="DAG Open-Source Pipeline Architecture" width="100%">
</p>

## Quick Start (3 Commands)

```bash
# 1. Install dependencies & configure APIs interactively (MiniMax / OpenAI / Claude / Custom / Local)
bash dag_pipeline/setup.sh

# 2. Generate an executable Visual Demo (add --dry-run for zero-cost offline test)
python3 dag_pipeline/run_dag.py --preset rose

# 3. Apply a Zero-Drift Visual Edit (outputs edited.html, patch.diff & before_vs_after.png)
python3 dag_pipeline/edit_dag.py --preset market-bun
```

## Python SDK

```python
from dag_pipeline import DAGPipeline

dag = DAGPipeline.from_env()  # Reads dag_pipeline/.env
gen = dag.generate("Gothic rose window with 8 turquoise lancet petals", mode="image", n=5, rounds=3)
res = dag.edit(gen.final_html, "Change 8 petals to 13 prime petals (27.69 deg each); keep stonework locked.")
print(res.edited_html, res.border_drift)  # {'exact_drift_pct': 0.0, ...}
```

Runnable scripts: [`examples/visual_demo_generate.py`](examples/visual_demo_generate.py) · [`examples/visual_edit_run.py`](examples/visual_edit_run.py) · [`examples/recipes/`](examples/recipes/).

<details>
<summary><b>API provider presets & non-interactive configuration</b></summary>

```bash
# Paper default: MiniMax H3-Image + OpenAI GPT-6.3 Astra
python3 dag_pipeline/configure.py --preset minimax-openai --minimax-key "$MINIMAX_API_KEY" --openai-key "$OPENAI_API_KEY"

# Single-key OpenAI: gpt-image-1 + GPT
python3 dag_pipeline/configure.py --preset openai-only --openai-key "$OPENAI_API_KEY"

# MiniMax H3-Image + Anthropic Claude
python3 dag_pipeline/configure.py --preset minimax-claude --minimax-key "$MINIMAX_API_KEY" --anthropic-key "$ANTHROPIC_API_KEY"

# Custom OpenAI-compatible gateway (OpenRouter / DeepSeek / SiliconFlow / local vLLM)
python3 dag_pipeline/configure.py --preset custom --openai-base-url "https://openrouter.ai/api/v1" --openai-key "$API_KEY" --model "openai/gpt-5"

# Local diffusion folder (ComfyUI / FLUX / SDXL) + any LLM API
python3 dag_pipeline/configure.py --preset local --dreamer-dir ./my_candidates --openai-key "$OPENAI_API_KEY"

# Verify active config & dependencies (keys are masked)
python3 dag_pipeline/configure.py --check
```

</details>

<details>
<summary><b>All Demo & Visual Editing presets</b></summary>

- **Visual Demos (`run_dag.py --preset <name>`)**: `rose` (Image), `prism` (Image), `blackhole` (Video, add `--record-mp4`), `monument` (3D Game), `market` (Web), `synth` (Web) — or pass `--mode image|video|game3d|web --prompt "..."`.
- **Visual Edits (`edit_dag.py --preset <name>`)**: `market-bun` (`TEA → BUN`), `prism-tir` (`0° → -14° TIR`), `rose-13` (`8 → 13 petals`), `blackhole-64` (`6° → 64° + 2 stars`) — or pass `--input <html_file> --instruction "..."`.

</details>

## Layout

| Path | Role |
|---|---|
| `setup.sh` / `configure.py` | 1-click installer & API wizard (`minimax-openai`, `openai-only`, `minimax-claude`, `custom`, `local`, `--check`) |
| `pipeline.py` | High-level `DAGPipeline` Python SDK (`generate()` & `edit()`) |
| `dreamer.py` | Dreamer backends: MiniMax H3 (CN/Global), OpenAI / Compatible Images, Local Directory |
| `realizer.py` | Realizer backends: OpenAI-compatible & native Anthropic Claude |
| `renderer.py` | Playwright Chromium renderer, MP4 exporter, console-error gate & pixel-drift verifier |
| `run_dag.py` / `edit_dag.py` | Visual Demo Generation & Visual Editing CLIs |
| `prompts/` · `examples/` | Modular prompt templates, runnable SDK examples & flagship recipes |
