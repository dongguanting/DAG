"use strict";
/* Offline EN / 中文 switcher. Defaults to English so all automated checks and
   fresh visitors see the exact canonical English copy; clicking #langToggle
   switches every static and dynamically rendered view instantaneously. */
(() => {
  const STORAGE_KEY = "dag-lang";
  let lang = "en";
  try {
    if (localStorage.getItem(STORAGE_KEY) === "zh") lang = "zh";
  } catch {}

  const DOMAINS_ZH = {
    Image: "图像",
    Video: "视频",
    Game: "游戏",
    "3D": "3D",
    Slides: "幻灯片",
    Web: "网页"
  };
  const METHODS_ZH = {
    dag: "DAG",
    llm: "纯 LLM",
    diffusion: "纯 Diffusion",
    gad: "GAD"
  };
  const ROUTES_ZH = {
    dag: "文本 → 扩散 → 代码",
    llm: "文本 → 代码",
    diffusion: "文本 → 扩散",
    gad: "文本 → 代码 → 扩散"
  };
  const HIGHLIGHTS_ZH = {
    rail: "留意桥梁下方：直接代码版堆叠的是层状色块，而 DAG 照亮了云层边缘，并把暖光顺势带上了列车。",
    koi: "直接代码版的画面中央略显空荡；DAG 用带铜金色边缘的鱼鳞与断裂的水花丝带，将视线引入深邃池心。",
    lens: "顺着蓝色镜片的光线望向对焦环上的棱纹——拖动模型，观察这些高光如何随视角流动。",
    canopy: "一枝树梢延展成层次分明的树冠；叶片间的透光自然衬出了林下阴影的纵深。",
    span: "直接生成的幻灯片偏扁平；内凹门廊与一道斜向阴影为 DAG 版本赋予了立体空间感。",
    planetary: "直接生成的模型在金属质感与阴影上更逼真；DAG 则通过分色与清晰标注区分各个零件。",
    gum: "DAG 为糖果工厂营造出深邃发光的背景层次；直接代码版的下一个落脚点则更容易一眼辨认。",
    glider: "直接代码版沿运河勾勒出清晰的飞行路线；DAG 把飞机与锯齿邮票边框拉得更紧凑。",
    bloom: "GAD 突出了柔和光晕；DAG 则以细腻的版画线条和可独立编辑的墨色图层见长。"
  };
  const REQUIREMENTS_ZH = {
    Image: ["可编辑海报", "静态图像"],
    Video: ["交互仿真视频", "静态视频"],
    Game: ["可玩游戏", "静态概念图"],
    "3D": ["交互 3D + OBJ", "静态渲染图"],
    Slides: ["可编辑 PPTX", "静态图像"],
    Web: ["交互式网页", "静态界面图"]
  };
  const ACTIONS_ZH = {
    Recolor: "局部改色",
    Relight: "重打光",
    Watch: "观看视频",
    Play: "试玩游戏",
    Explode: "爆炸拆解"
  };

  /* Static DOM translations: [selector, zhHTML, isHTML] */
  const STATIC_MAP = [
    [".opening h1", "<span>扩散模型<i>造梦</i>，</span> <span>LLM 生成器<i>落地</i></span>", true],
    [".opening .idea", "<strong>扩散增强生成（DAG）</strong>借助扩散模型生成的视觉草稿来启发代码化视觉创作。", true],
    [".opening .takeaway", "<b>TL;DR</b> 我们提出 <strong>DAG</strong>，从扩散模型的隐式视觉知识空间中检索创意。扩散模型负责「造梦」探索多种视觉方案，大语言模型则负责挑选最合适的灵感，并用可执行代码将其落地。", true],
    [".opening .bylineNote", "DAG 的最初构想诞生于 Leheng Sheng 家中。"],

    [".tocTitle", "目录"],
    ['#toc a[data-toc="story"]', "概览"],
    ['#toc a[data-toc="motivation"]', "背景与动机"],
    ['#toc a[data-toc="rationale"]', "方法"],
    ['#toc a[data-toc="instance"]', "视觉演示"],
    ['#toc a[data-toc="edits"]', "视觉编辑"],
    ['#toc a[data-toc="evidence"]', "结论"],
    ['#toc a[data-toc="cases"]', "作品画廊"],
    ['#toc a[data-toc="references"]', "参考文献"],
    ['#toc a[data-toc="cite"]', "引用"],

    [".bgVideoCap", '两段画面均完全由代码生成。左：<a href="https://www.anthropic.com/claude-fable-and-mythos-5-2">Claude Fable 5.2</a> 借助 Three.js 与 Blender 构建可漫游的 3D 太阳朋克城市（<a href="https://x.com/0xDeliriumm/status/2131426489035894954">@0xDeliriumm</a>）。右：<a href="https://openai.com/index/introducing-gpt-6-3-astra/">GPT-6.3 Astra</a> 通过代码驱动 Blender 渲染整段 3D 视频（<a href="https://x.com/mark_k/status/2131481054250934733">@mark_k</a>）。', true],

    [".motivation > .kicker", "背景与动机"],
    [".motivation h2", "将视觉<strong>想象</strong>与<strong>实现</strong>解耦", true],
    [".motivation .motiveLead", '多年来，扩散模型一直主导着视觉生成领域，但其输出仍局限于静态像素。随后，<a href="https://www.anthropic.com/claude-fable-and-mythos-5-2">Claude Fable 5.2</a>（2026 年 11 月 9 日；另见<a href="https://lehengthu.github.io/blog/2026/painting-by-code/">《Painting by Code》</a>）与 <a href="https://openai.com/index/introducing-gpt-6-3-astra/">GPT-6.3 Astra</a>（12 月 11 日）展示了前沿大语言模型直接用代码构建设计、动画、游戏、三维模型与物理仿真的能力。', true],
    [".motivation .motiveQuestion", '<span class="qaTag">问题：</span><strong>既然大语言模型能用代码构建视觉世界，扩散模型是否已经过时？</strong>', true],
    [".motivation .motiveTurn", '<span class="qaTag">回答：</span>我们并不这么认为——我们相信<strong>这两种范式恰好分别掌握了视觉创作中互补的两半</strong>。', true],
    [".complement article:nth-child(1) h3", "扩散模型作为造梦者"],
    [".complement article:nth-child(1) p", "扩散模型不再负责最终像素渲染，而是依托海量视觉分布<strong>低成本、快速</strong>探索多样方案，构想出丰富的构图、光影、材质与景深先验，弥补纯代码生成易流于千篇一律的短板。", true],
    [".complement article:nth-child(2) h3", "LLM 生成器作为实现者"],
    [".complement article:nth-child(2) p", "LLM 从候选中择优锚定并逆向解析空间结构，通过视觉编程将其重构为<strong>可编辑、可交互、遵循物理约束</strong>的程序；随着基座模型持续 scaling，其视觉建模上限正不断跃升。", true],
    [".motiveAsk", "<strong>核心动机：</strong>将视觉想象与实现解耦——让扩散模型构想视觉创意，让 LLM 用视觉代码将其变为现实。", true],

    [".routes .figurehead span", "<b>FIG. 01</b> &nbsp; 整体框架", true],
    [".routes .figureHint", "<span>← 左右滑动查看 →</span><span>点击放大框架图</span>", true],
    [".routes figcaption", '<a href="https://www.minimax.io/blog/minimax-h3-image">MiniMax H3-Image</a> 先提出五种视觉构想；<a href="https://openai.com/index/introducing-gpt-6-3-astra/">GPT-6.3 Astra High</a> 从中择优，编写代码并测试执行效果。', true],

    [".rationale > .kicker", "方法"],
    [".rationale h2", "扩散增强生成（DAG）"],
    [".rationale > p", '在 <a href="https://llm-grounded-diffusion.github.io/">LLM-grounded Diffusion</a>、<a href="https://research.nvidia.com/labs/adlr/DLSS5/">DLSS 5</a> 以及 <a href="https://github.com/Danzer1xxxxChan/Awesome-Code-World-Models">Code World Models</a> 等工作中，程序或 LLM 负责规划场景结构与布局，扩散模型负责最终像素渲染——我们将这一范式称为 <strong>GAD</strong>（Generation then Diffusion）。<strong>我们的 DAG 则将这一过程彻底反转。</strong>', true],
    [".dagPipe", '<div class="pipeRow pipeGad"><b>GAD（已有）</b><span>文本 → LLM → 结构 / 代码 → 扩散模型 → 静态像素</span></div><div class="pipeRow pipeDag"><b>DAG（本文）</b><span>文本 → 扩散模型 → 视觉先验 → LLM → 可执行代码</span></div>', true],
    [".formHead p", '<strong>核心灵感：</strong>受 <a href="https://arxiv.org/abs/2005.11401">RAG</a> 检索多样化文档以增强事实一致性的启发，DAG 将这一思想引入视觉创作——把扩散采样视作对潜在视觉知识空间的<em>隐式生成式检索</em>，组合生成全新的视觉先验，而非复刻已有样本。', true],
    [".eqGrid .eqCard:nth-child(1) .eqStep", "01 · 造梦采样"],
    [".eqGrid .eqCard:nth-child(1) small", "基于文本需求 <var>x</var> 采样 <var>N</var> 个视觉候选", true],
    [".eqGrid .eqCard:nth-child(2) .eqStep", "02 · 择优锚定"],
    [".eqGrid .eqCard:nth-child(2) small", "筛选最具潜力的 <var>K</var> 个视觉锚点", true],
    [".eqGrid .eqCard:nth-child(3) .eqStep", "03 · 视觉编程"],
    [".eqGrid .eqCard:nth-child(3) small", "结合提示词与锚点 <var>V</var><sup>*</sup> 编写代码", true],
    [".eqGrid .eqCard:nth-child(4) .eqStep", "04 · 执行落地"],
    [".eqGrid .eqCard:nth-child(4) small", "运行代码并交付可交互产物 <var>Y</var>", true],
    [".principleNote", "<strong>启发，而非复刻。</strong>DAG 的目标不是逐像素抄写扩散模型的图片，而是以其为视觉锚点，创造出更完整、可执行、可编辑的视觉作品。", true],

    ["#instance .kicker", "视觉演示"],
    ["#instanceTitle", "多一张参考图，结果有什么不同？"],
    [".instanceLead", "以下每个案例均在同一提示词下对比四种生成设定："],
    [".baselineGrid .baselineItem:nth-child(1) .baselineHead", "<b>纯 LLM</b><span>文本 → 代码</span>", true],
    [".baselineGrid .baselineItem:nth-child(1) p", "仅根据文本提示直接编写可执行代码，无视觉参考先验。"],
    [".baselineGrid .baselineItem:nth-child(2) .baselineHead", "<b>纯 Diffusion</b><span>文本 → 扩散</span>", true],
    [".baselineGrid .baselineItem:nth-child(2) p", "直接由文本生成静态图像或视频，结果不可执行、难以精准编辑。"],
    [".baselineGrid .baselineItem:nth-child(3) .baselineHead", "<b>GAD</b><span>文本 → 代码 → 扩散</span>", true],
    [".baselineGrid .baselineItem:nth-child(3) p", "先由 LLM 编写结构代码作为引导，再交由扩散模型渲染最终像素。"],
    [".baselineGrid .baselineItem:nth-child(4) .baselineHead", "<b>DAG <i>Ours</i></b><span>文本 → 扩散 → 代码</span>", true],
    [".baselineGrid .baselineItem:nth-child(4) p", "先由扩散模型构想多样视觉先验，再由 LLM 择优并以可执行代码落地。"],
    ["#instance .demoBandHead span", "精选对比场景"],
    ["#edits .demoBandHead span", "图像与视频编辑场景"],

    ["#edits > .kicker", "视觉编辑"],
    ["#edits .heading h2", "只改一处，<br><i>其余原封不动。</i>", true],

    ["#evidence > .kicker", "结论"],
    ["#evidence .heading h2", "DAG 能<i>做什么？</i>", true],
    ["#evidence .heading .summary", "扩散负责视觉灵感，代码负责交互与精确控制。"],
    ["#evidenceLeftTitle", "DAG 与各 Baseline 对比"],
    ["#evidenceRightTitle", "DAG 的核心优势"],
    ["#matrixSwitch button:nth-child(1)", "能力矩阵"],
    ["#matrixSwitch button:nth-child(2)", "输出交付形态"],
    ["#evidence .key span:nth-child(1)", "✓ 支持"],
    ["#evidence .key span:nth-child(2)", "✗ 不支持"],
    [".notesGrid article:nth-child(1) h4", "视觉质量"],
    [".notesGrid article:nth-child(1) p", "扩散先验提供远超纯文本编程的构图、光影、材质与景深灵感。"],
    [".notesGrid article:nth-child(2) h4", "跨场景泛化"],
    [".notesGrid article:nth-child(2) p", "单张静态图像先验即可迁移至海报、物理视频、游戏、3D/CAD、幻灯片与网页。"],
    [".notesGrid article:nth-child(3) h4", "探索效率"],
    [".notesGrid article:nth-child(3) p", "低成本快速联想 N 种视觉方案，把编程算力集中在精选的 Top K 锚点上。"],
    [".notesGrid article:nth-child(4) h4", "局部精准编辑"],
    [".notesGrid article:nth-child(4) p", "以代码收尾让非编辑区完全不受干扰，并支持 60 fps 实时调参而无需重绘像素。"],
    [".notesGrid article:nth-child(5) h4", "物理与几何精确性"],
    [".notesGrid article:nth-child(5) p", "精准计数、排版文字、光学折射与守恒定律均由代码严格求解，而非像素近似。"],
    [".evidenceOutlook", "<strong>小结：</strong>DAG 并非要取代扩散模型或代码大模型，而是将二者互补衔接。随着扩散模型的视觉想象力与大语言模型的视觉编程能力同步演进，DAG 的表现也将随之水涨船高，让视觉创作从静态像素真正迈向可交互、可编辑的程序世界。", true],

    [".galleryLink .galleryLabel", "作品画廊"],
    [".galleryBrowse", "浏览全部作品"],
    ["#cases .kicker", "交互式演示"],
    ["#cases .heading h2", "作品画廊"],
    ["#cases .heading .summary", "穿越城市赛道、转动 3D 人像，或亲手拆解一台涡轮发动机。点开任意演示即可自由切换四种方法。"],

    ["#refsTitle", "参考文献"],
    ["#cite .figurehead h3", "引用本文"],
    ["#cite .citeNote", "配套立场论文即将发布，欢迎先引用本交互式研究主页："],
    ["#copyBib", "复制 BibTeX"],
    ['#record .bar a[href^="https://github.com"]', "GitHub 源码"],
    ['#record .bar a[href="#top"]', "回到顶部 ↑"]
  ];

  const originals = new Map();
  function captureOriginals() {
    if (originals.size) return;
    for (const [sel, , isHtml] of STATIC_MAP) {
      const el = document.querySelector(sel);
      if (el) originals.set(sel, isHtml ? el.innerHTML : el.textContent);
    }
    const svgLink = document.querySelector(".routes .figurehead a");
    if (svgLink) originals.set(".routes .figurehead a", svgLink.textContent);
  }

  function applyStatic() {
    captureOriginals();
    const zh = lang === "zh";
    document.documentElement.lang = zh ? "zh-CN" : "en";
    document.documentElement.dataset.lang = lang;
    document.title = zh
      ? "扩散模型造梦，LLM 生成器落地 · DAG"
      : "Diffusion as Dreamer LLM Generator as Realizer";

    for (const [sel, zhVal, isHtml] of STATIC_MAP) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const val = zh ? zhVal : originals.get(sel);
      if (val === undefined) continue;
      if (isHtml) el.innerHTML = val;
      else el.textContent = val;
    }

    const svgLink = document.querySelector(".routes .figurehead a");
    if (svgLink) {
      const isFile = location.protocol === "file:" && !window.packedAsset;
      svgLink.textContent = zh
        ? (isFile ? "打开可编辑 SVG" : "可编辑 SVG ↓")
        : (isFile ? "Open editable SVG" : (originals.get(".routes .figurehead a") || "Editable SVG ↓"));
    }

    const btn = document.getElementById("langToggle");
    if (btn) {
      btn.setAttribute("aria-label", zh ? "Switch to English" : "切换为中文版");
      btn.querySelectorAll(".langOpt").forEach(opt => {
        opt.dataset.active = String(opt.dataset.lang === lang);
      });
    }
  }

  function setLang(next) {
    const target = next === "zh" ? "zh" : "en";
    if (target === lang && originals.size) return;
    lang = target;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {}
    applyStatic();
    window.dispatchEvent(new CustomEvent("dag:langchange", { detail: { lang } }));
  }

  window.I18N = {
    lang: () => lang,
    isZh: () => lang === "zh",
    t: (en, zh) => (lang === "zh" ? zh : en),
    domain: d => (lang === "zh" ? (DOMAINS_ZH[d] || d) : d),
    method: m => (lang === "zh" ? (METHODS_ZH[m] || m) : ({ dag: "DAG", llm: "LLM-only", diffusion: "Diffusion-only", gad: "GAD" }[m] || m)),
    route: m => (lang === "zh" ? (ROUTES_ZH[m] || m) : ({ dag: "Text → Diffusion → Code", llm: "Text → Code", diffusion: "Text → Diffusion", gad: "Text → Code → Diffusion" }[m] || m)),
    highlight: (id, fallback) => (lang === "zh" ? (HIGHLIGHTS_ZH[id] || fallback) : fallback),
    requirement: (domain, isCode, fallback) => (lang === "zh" ? (REQUIREMENTS_ZH[domain]?.[isCode ? 0 : 1] || fallback) : fallback),
    action: a => (lang === "zh" ? (ACTIONS_ZH[a] || a) : a),
    setLang,
    applyStatic
  };

  const toggle = document.getElementById("langToggle");
  if (toggle) {
    toggle.addEventListener("click", () => setLang(lang === "zh" ? "en" : "zh"));
  }
  applyStatic();
})();
