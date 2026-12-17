<h1 align="center">
  扩散模型造梦，大语言模型落笔
</h1>

<p align="center">
  <b>Diffusion-Augmented Generation (DAG)</b> —— 以扩散视觉先验启发可执行视觉编程
</p>

<p align="center">
  <a href="https://dongguanting.github.io/DAG/"><img src="https://img.shields.io/badge/Project_Page-交互式论文主页-C2410C?style=for-the-badge&logo=githubpages&logoColor=white" alt="交互式论文主页"></a>
  <a href="https://dongguanting.github.io/DAG/gallery.html"><img src="https://img.shields.io/badge/Gallery-68_个交互案例-0E9B9B?style=for-the-badge&logo=googlechrome&logoColor=white" alt="交互画廊"></a>
  <img src="https://img.shields.io/badge/Position_Paper-即将发布-64748B?style=for-the-badge&logo=arxiv&logoColor=white" alt="立场论文即将发布">
  <a href="DAG.bib"><img src="https://img.shields.io/badge/Cite-BibTeX-475569?style=for-the-badge" alt="BibTeX"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>简体中文</b>
</p>

<p align="center">
  <a href="https://dongguanting.github.io/">董冠霆 (Guanting Dong)</a> ·
  <a href="https://lehengthu.github.io/">盛乐恒 (Leheng Sheng)</a> ·
  <a href="https://scholar.google.com/citations?user=br7-IGkAAAAJ&hl=en">周炜 (Wei Zhou)</a> ·
  <a href="https://yuyanghu.top/">扈煜阳 (Yuyang Hu)</a>
</p>

> **TL;DR：** 与其让扩散模型输出静态像素，**DAG** 让扩散模型低成本、快速联想多样视觉方案，再由大语言模型精选视觉锚点，落地为**可编辑、可交互、符合精确物理与几何规律的可执行代码**。

<p align="center">
  <img src="figure/dag/framework.svg" alt="Diffusion-Augmented Generation (DAG) 框架图" width="100%">
</p>

---

## 核心思路

既有融合范式（**GAD**）先由代码定义结构，再交由扩散模型渲染静态像素。**DAG 将这一顺序彻底反转：**

```text
GAD（既有范式）：文本 ──▶ LLM ──▶ 结构 / 代码 ──▶ 扩散模型 ──▶ 静态像素
DAG（本文方法）：文本 ──▶ 扩散模型 ──▶ 视觉先验 ──▶ LLM ──▶ 可执行代码
```

- **扩散模型造梦（Dreamer）：** 低成本、快速联想多样构图与光影先验——受 [RAG](https://arxiv.org/abs/2005.11401) 概念启发，将扩散采样视作潜在视觉知识空间中的*隐式生成式检索*。
- **大语言模型落笔（Realizer）：** 从选定视觉锚点解析几何、材质与逻辑结构，重构为原生可执行作品，而非逐像素临摹。
- **零漂移视觉编辑：** 以代码作为管线终点，编辑仅修改对应参数，非编辑区域保持 `0%` 漂移，同时支持精确计数、文字修改与 60 fps 物理调控。

---

## 作品展示

<p align="center">
  <a href="https://dongguanting.github.io/DAG/gallery.html">
    <img src="figure/atlas.jpg" alt="DAG 跨 6 大视觉领域的 68 个交互作品" width="100%">
  </a>
</p>

<p align="center">
  <b>68 个可交互项目 · 覆盖 6 大领域</b> — 3D / CAD (18) · 可玩游戏 (17) · 交互网页 (14) · 物理视频 (7) · 可编辑 2D (7) · 原生幻灯片 (5)
</p>

**[论文主页](https://dongguanting.github.io/DAG/#instance)** 与 **[交互画廊](https://dongguanting.github.io/DAG/gallery.html)** 均支持同提示词四路对比（**纯 LLM**、**纯 Diffusion**、**GAD**、**DAG**），并提供悬停滚动源码浏览与 60 fps 实时参数编辑。

---

## 仓库结构

```text
DAG/
├── index.html          # 交互式论文主页（GitHub Pages 入口）
├── gallery.html        # 68 个作品的交互式画廊
├── DAG.bib             # BibTeX 引用文件
├── dag_pipeline/       # 开源 DAG 生成与零漂移视觉编辑流水线（MiniMax / OpenAI / Claude）
├── skills/             # 开源 Agent Skill（`skills/dag-visual-coding/`，支持 Claude Code / Codex / Cursor / Antigravity）
├── site/               # 前端样式、交互脚本、双语翻译与离线源码包
├── studio/             # 48 个 Studio 交互演示与实时视觉编辑应用
├── dag/  llm/  h3/     # 20 组先导对比（DAG 代码、纯 LLM 代码与扩散候选图）
├── figure/             # 框架图、开源代码流程图与补充图示
├── web/  gallery-assets/  # 页面展示素材、缩略图、背景视频与作者头像
└── scripts/            # 离线校验、审计与打包脚本
```

---

## 本地运行

### 1. 本地浏览交互主页与 68 个演示

纯静态站点，无需构建、无需外链字体、无需 API Key，在仓库根目录启动本地服务即可浏览：

```sh
git clone https://github.com/dongguanting/DAG.git
cd DAG
python3 -m http.server 8700 --bind 127.0.0.1
```

随后访问 `http://127.0.0.1:8700/`（主页）或 `http://127.0.0.1:8700/gallery.html`（画廊）。

### 2. 运行开源 DAG 代码流程（`dag_pipeline/`）

<p align="center">
  <img src="figure/dag/pipeline_flow_zh.svg" alt="DAG 开源全流程架构图：Visual Demo 生成与零漂移视觉编辑" width="100%">
</p>

```sh
# 1. 一键安装依赖并配置 API（支持 MiniMax H3 / OpenAI / Claude / 自定义网关 / 本地目录）
bash dag_pipeline/setup.sh

# 2. 生成 Visual Demo（支持 image / video / game3d / web；加 --dry-run 可零费用离线测试）
python3 dag_pipeline/run_dag.py --preset rose

# 3. 执行零漂移 Visual Editing（输出 edited.html、patch.diff 与前后对比图）
python3 dag_pipeline/edit_dag.py --preset market-bun
```

完整配置预设见 [`dag_pipeline/README.md`](dag_pipeline/README.md)，Python SDK 示例见 [`visual_demo_generate.py`](dag_pipeline/examples/visual_demo_generate.py) 与 [`visual_edit_run.py`](dag_pipeline/examples/visual_edit_run.py)；也可直接安装旗舰 Agent Skill [`skills/dag-visual-coding/`](skills/dag-visual-coding/SKILL.md) 到 Claude Code / Codex / Cursor / Antigravity 使用。

<details>
<summary><b>离线校验说明</b></summary>

- 离线校验与打包工具位于 `scripts/` 目录（需 Python 3.9+ 及 `numpy`、`pillow`、`playwright`、`python-pptx`、`imageio-ffmpeg`、`requests`）。
- 仓库默认不包含私有 API 账本；静态站点运行期间不会触发任何付费调用。

</details>

---

## 引用

*配套立场论文（Position Paper）即将发布。* 欢迎先引用本交互式研究主页：

```bibtex
@misc{dong2026dag,
  title  = {{Diffusion as Dreamer LLM Generator as Realizer}},
  author = {Dong, Guanting and Sheng, Leheng and Zhou, Wei and Hu, Yuyang},
  year   = {2026},
  howpublished = {\url{https://dongguanting.github.io/DAG/}},
  url    = {https://dongguanting.github.io/DAG/}
}
```
