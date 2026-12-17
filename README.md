<h1 align="center">
  Diffusion as <i>Dreamer</i>, LLM Generator as <i>Realizer</i>
</h1>

<p align="center">
  <b>Diffusion-Augmented Generation (DAG)</b> uses diffusion visual priors to inspire executable visual coding.
</p>

<p align="center">
  <a href="https://dongguanting.github.io/DAG/"><img src="https://img.shields.io/badge/Project_Page-Interactive_Article-C2410C?style=for-the-badge&logo=githubpages&logoColor=white" alt="Project Page"></a>
  <a href="https://dongguanting.github.io/DAG/gallery.html"><img src="https://img.shields.io/badge/Gallery-68_Live_Demos-0E9B9B?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Gallery"></a>
  <img src="https://img.shields.io/badge/Position_Paper-Coming_Soon-64748B?style=for-the-badge&logo=arxiv&logoColor=white" alt="Position Paper Coming Soon">
  <a href="DAG.bib"><img src="https://img.shields.io/badge/Cite-BibTeX-475569?style=for-the-badge" alt="BibTeX"></a>
</p>

<p align="center">
  <b>English</b> · <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://dongguanting.github.io/">Guanting Dong</a> ·
  <a href="https://lehengthu.github.io/">Leheng Sheng</a> ·
  <a href="https://scholar.google.com/citations?user=br7-IGkAAAAJ&hl=en">Wei Zhou</a> ·
  <a href="https://yuyanghu.top/">Yuyang Hu</a>
</p>

> **TL;DR:** Instead of letting diffusion render static pixels, **DAG** uses diffusion to dream diverse visual priors fast and cheaply, then lets an LLM select an anchor and realize it in **editable, interactive, physically grounded code**.

<p align="center">
  <img src="figure/dag/framework.svg" alt="Diffusion-Augmented Generation (DAG) framework" width="100%">
</p>

---

## Overview

Prior hybrid pipelines (**GAD**, *Generation then Diffusion*) let an LLM draft layout while diffusion renders the final static pixels. **DAG reverses this order:**

```text
GAD (Prior):  Text ──▶ LLM ──▶ Structure / Code ──▶ Diffusion ──▶ Static Pixels
DAG (Ours):   Text ──▶ Diffusion ──▶ Visual Priors ──▶ LLM ──▶ Executable Code
```

- **Diffusion as Dreamer:** Fast, low-cost visual ideation—treating diffusion sampling as *implicit generative retrieval* from a latent visual knowledge space (conceptually inspired by [RAG](https://arxiv.org/abs/2005.11401)).
- **LLM as Realizer:** Infers geometry, lighting, and logic from the selected visual anchor and builds a native executable artifact rather than tracing pixels.
- **Zero-Drift Visual Editing:** Because code sits at the end of the pipeline, editing changes a semantic parameter while preserving unedited regions (`0%` background drift across count, angle, typography, and 60 fps physics edits).

---

## Showcase

<p align="center">
  <a href="https://dongguanting.github.io/DAG/gallery.html">
    <img src="figure/atlas.jpg" alt="68 interactive DAG artifacts across 6 visual domains" width="100%">
  </a>
</p>

<p align="center">
  <b>68 live demos across 6 domains</b> — 3D / CAD (18) · Playable Games (17) · Interactive Web (14) · Physics Videos (7) · Editable 2D (7) · Native Slides (5)
</p>

Every case on the **[Project Page](https://dongguanting.github.io/DAG/#instance)** and **[Gallery](https://dongguanting.github.io/DAG/gallery.html)** compares four routes from the same prompt (**LLM-only**, **Diffusion-only**, **GAD**, and **DAG**), with hover-to-browse source code and live 60 fps parameter editing.

---

## Repository Layout

```text
DAG/
├── index.html          # Main interactive research article (GitHub Pages entry)
├── gallery.html        # 68-demo interactive gallery
├── DAG.bib             # BibTeX entry
├── dag_pipeline/       # Open-source DAG generation & Visual Editing pipeline (MiniMax / OpenAI / Claude)
├── skills/             # Agent Skill (`skills/dag-visual-coding/`) for Claude Code / Codex / Cursor / Antigravity
├── site/               # Frontend styles, scripts, i18n, and bundled source code
├── studio/             # 48 interactive Studio demos & live visual editing apps
├── dag/  llm/  h3/     # 20 pilot studies (DAG code, LLM-only code, diffusion pools)
├── figure/             # Framework diagram, pipeline flowchart & figure supplements
├── web/  gallery-assets/  # Display media, thumbnails, hero clips & author portraits
└── scripts/            # Offline verification, audit & packaging scripts
```

---

## Run Locally

### 1. Browse the Interactive Site & 68 Demos

No build step, CDN, or API key required—serve the repository root locally:

```sh
git clone https://github.com/dongguanting/DAG.git
cd DAG
python3 -m http.server 8700 --bind 127.0.0.1
```

Open `http://127.0.0.1:8700/` (article) or `http://127.0.0.1:8700/gallery.html` (gallery).

### 2. Run the Open-Source DAG Pipeline (`dag_pipeline/`)

<p align="center">
  <img src="figure/dag/pipeline_flow.svg" alt="DAG Open-Source Pipeline Architecture — Visual Demo Generation and Zero-Drift Visual Editing" width="100%">
</p>

```sh
# 1. One-click install & API setup (MiniMax H3 / OpenAI / Claude / Custom / Local)
bash dag_pipeline/setup.sh

# 2. Generate a Visual Demo (image / video / game3d / web; add --dry-run to test offline)
python3 dag_pipeline/run_dag.py --preset rose

# 3. Run Zero-Drift Visual Editing (outputs edited.html, patch.diff & before_vs_after.png)
python3 dag_pipeline/edit_dag.py --preset market-bun
```

See [`dag_pipeline/README.md`](dag_pipeline/README.md) for all providers & presets, runnable SDK examples ([`visual_demo_generate.py`](dag_pipeline/examples/visual_demo_generate.py) · [`visual_edit_run.py`](dag_pipeline/examples/visual_edit_run.py)), or install our flagship Agent Skill [`skills/dag-visual-coding/`](skills/dag-visual-coding/SKILL.md) directly into Claude Code / Codex / Cursor / Antigravity.

<details>
<summary><b>Verification notes</b></summary>

- Offline verification and packaging utilities live under `scripts/` (requires Python 3.9+ with `numpy`, `pillow`, `playwright`, `python-pptx`, `imageio-ffmpeg`, `requests`).
- Raw private API ledgers are omitted by design; the static site never initiates paid calls.

</details>

---

## Citation

*Position paper coming soon.* If you find DAG useful, please cite:

```bibtex
@misc{dong2026dag,
  title  = {{Diffusion as Dreamer LLM Generator as Realizer}},
  author = {Dong, Guanting and Sheng, Leheng and Zhou, Wei and Hu, Yuyang},
  year   = {2026},
  howpublished = {\url{https://dongguanting.github.io/DAG/}},
  url    = {https://dongguanting.github.io/DAG/}
}
```
