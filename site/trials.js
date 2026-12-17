"use strict";
(()=>{
  const tr=(en,zh)=>window.I18N?window.I18N.t(en,zh):en;
  const zoom=(label,path)=>{
    const svg=document.querySelector(".routes a[download]");
    const editable=svg?`<a href="${svg.getAttribute("href")}"${svg.hasAttribute("download")?` download="${svg.getAttribute("download")}"`:""} target="_blank" rel="noopener">${tr("Editable SVG ↓","可编辑 SVG ↓")}</a>`:"";
    show(label,`<div class="present present--light"><img src="${path}" alt="${html(label)}"></div>
      <div class="kicker">${tr("FIG. 01 &nbsp; / &nbsp; Overall framework","FIG. 01 &nbsp; / &nbsp; 整体框架")}</div>
      <p class="modalCaption">${tr("MiniMax H3-Image proposes five ideas. GPT-6.3 Astra High selects one, writes code and tests the result. Drag to explore the full framework, or download the native editable SVG.","MiniMax H3-Image 先提出五种视觉构想；GPT-6.3 Astra High 从中择优，编写代码并测试执行效果。可拖动浏览完整框架，或下载原生可编辑 SVG。")}</p>
      <div class="links">${link(path,tr("Open full size","打开原图"))}${editable}</div>`);
  };
  const plate=$("heroFigure").querySelector("img");
  // Chromium ignores download for a different file: URL. Keep the article open.
  if(location.protocol==="file:"&&!window.packedAsset){
    const svg=document.querySelector(".routes a[download]");
    if(svg){
      svg.removeAttribute("download");
      svg.target="_blank";
      svg.rel="noopener";
      svg.textContent=tr("Open editable SVG","打开可编辑 SVG");
    }
  }
  $("heroFigure").onclick=()=>zoom(tr("DAG · native editable SVG","DAG · 原生可编辑 SVG"),plate.dataset.embedSrc||plate.getAttribute("src"));
})();
