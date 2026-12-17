"use strict";
// Shared by the research article and the standalone gallery.
const $ = id => document.getElementById(id);
const {tasks} = window.PILOT;
const methods = {dag:"DAG",llm:"LLM-only",diffusion:"Diffusion-only",gad:"GAD"};
const domains = [...new Set(tasks.map(t=>t.domain))];
const html = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const num = n => n.toLocaleString("en-US");
const modal = $("inspector");
const galleryMode = document.body.classList.contains("galleryPage");
const preferred = t => t.results.dag ? "dag" : "llm";
const cover = (t,m) => `${m}/${t.id}/${t.domain==="Slides"&&m==="dag"?"1.svg":"cover.webp"}`;
const asset = path => {
  if (window.packedAsset) return window.packedAsset(path);
  // Keep the standalone model, its cover and its three views on the same revision.
  const sculpt = /\/sculpt(?:\/index\.html|(?:-views)?\.webp)$/.test(path);
  return sculpt ? path+"?v=1216-contour" : path;
};
const resolveMarkup = content => content.replace(/(src|href|poster)="([^"]+)"/g,(_,attr,path)=>{
  if(path.startsWith("https://"))return _;
  const webp=!window.packedAsset && attr==="src" && /^h3\/.+\.png$/.test(path);
  return `${attr}="${asset(path)}"${webp?` srcset="web/${path.slice(0,-4)}.webp"`:""}`;
});
const tr = (en, zh) => window.I18N ? window.I18N.t(en, zh) : en;
const domName = d => window.I18N ? window.I18N.domain(d) : d;
const methName = m => window.I18N ? window.I18N.method(m) : methods[m];
const routeName = m => window.I18N ? window.I18N.route(m) : routes[m];
const link = (path,label) => `<a href="${path}" ${path.endsWith(".pptx")?`download="${path.split("/")[1]}.pptx"`:""} target="_blank" rel="noopener">${label}</a>`;
const promptQuote = (value,context) => `<blockquote class="promptQuote ${context}"><b>${tr("Prompt","提示词")}</b><p>${html(value)}</p></blockquote>`;

function show(title,content){
  $("caseTitle").textContent=title;
  if(!modal.open) modal.showModal();
  // Unify modal layout order across both article and gallery: tabs -> methodLine -> stage -> pages -> notes.
  const inner=$("inside");
  const template=document.createElement("template");
  template.innerHTML=resolveMarkup(content);
  const root=template.content.querySelector(".studioCase")||template.content;
  const tabs=root.querySelector(".tabs,.quartet");
  const preview=root.querySelector(".present");
  const notes=root.querySelector(".methodLine");
  const pages=root.querySelector("#pages");
  if(tabs&&preview){
    if(galleryMode)tabs.className="methodStrip";
    root.prepend(tabs,...[notes,preview,pages].filter(Boolean));
  }
  root.querySelectorAll(".picks img").forEach(img=>img.loading="lazy");
  inner.replaceChildren(template.content);
  modal.scrollTop=0;
  const frame=$("inside").querySelector("iframe");
  if(frame)frame.onload=()=>{if(modal.open&&frame.isConnected)frame.focus({preventScroll:true})};
}
function toggleGroup(container,index){
  [...container.querySelectorAll("button")].forEach((b,i)=>b.setAttribute("aria-pressed",i===index));
}
function dismiss(){
  activeStudio=null;
  $("inside").replaceChildren();
  modal.close();
}
modal.querySelector(".close").onclick=dismiss;
modal.addEventListener("cancel",e=>{e.preventDefault();dismiss()});
modal.addEventListener("click",e=>{if(e.target===modal)dismiss()});

const slots = t => Array.from({length:5},(_,i)=>t.proposals.find((path,j)=>{
  const match=path.match(/\/0?([1-5])\.[^.]+$/);
  return (match?+match[1]:j+1)===i+1;
}));
function pool(t,interactive){
  return `<div class="picks">${slots(t).map((path,i)=>{
    const n=i+1, selected=t.choice?.selected===n;
    if(!path)return `<span class="awaiting">0${n}</span>`;
    const content=`<img alt="H3 proposal ${n}" src="${path}"><span>0${n}${selected?tr(" · Pick"," · 选中"):""}</span>`;
    const cls=selected?"winner":"";
    return interactive?`<button data-pick="${n}" class="${cls}">${content}</button>`:
      `<a href="${path}" class="${cls}" target="_blank" rel="noopener">${content}</a>`;
  }).join("")}</div>`;
}
function decision(t){
  if(!t.choice)return `<div class="decision"><b>${tr("Selection pending","待筛选")}</b><p>${tr("Waiting for all five candidates.","等待全部五张候选图生成。")}</p></div>`;
  const n=t.choice.selected;
  return `<div class="decision"><b>${tr(`Study 0${n}`,`候选 0${n}`)}</b><p>${html(t.choice.reasons[n-1].replace(/^Selected:\s*/i,""))}</p></div>`;
}

const routes={
  llm:"Text → Code",
  dag:"Text → Diffusion → Code",
  diffusion:"Text → Diffusion",
  gad:"Text → Code → Diffusion"
};
function promptBlock(label,value){
  return `<p><b>${html(label)}</b><br>${html(value)}</p>`;
}
function evidence(t,m){
  const record=t.prompts.filter(r=>r.group===m);
  const instructions=t.round==="follow-up"?PILOT.followup:PILOT.instructions;
  let body=m==="llm"?promptBlock("Coding instruction",instructions.llm_brief):"";
  for(const [i,r] of record.entries()){
    body+=promptBlock(m==="dag"?`Study 0${i+1}`:m==="gad"?"Render-guided prompt":"Generation prompt",r.prompt);
  }
  if(m==="dag")body+=promptBlock("Selection",instructions.judge_brief)+promptBlock("Visual coding",instructions.realizer_brief);
  const review=t.reviews?.[m];
  return `<details class="log"><summary>${tr("Prompts and test notes","提示词与测试记录")}</summary>${body}
    ${promptBlock(tr("Requested output","目标交付"),t.target)}
    ${review?`<p class="review">${html(review)}</p>`:""}</details>`;
}
const oursTag = ` <em class="oursTag">OURS</em>`;

const studio=[
  ...Object.entries(window.STUDIO).filter(([,d])=>d.field).map(([id,d])=>[id,d.domain,d.title]),
  ["synth","Web","TE-01 Tape Synth","Play"],
  ["monument","Game","Monument Sanctuary","Play"],
  ["marble","3D","Marble Music Box","Orbit"],
  ["blackhole","3D","Kerr Black Hole","Fly"],
  ["dust","Game","Dust Site B","Play"],
  ["rainport","Game","Rain Port","Play"],
  ["snowsummit","Game","Snow Summit","Play"],
  ["rose","Image","Thirteen-Petal Rose","Edit"],
  ["cake","Image","Three More Guests","Slice"],
  ["tank","Web","Half-Tank Sea","Tilt"],
  ["brocade","Web","Wind Over Brocade","Cut"],
  ["curling","Game","Ice Drop","Throw"],
  ["ripples","Web","After Two Drops","Drop"],
  ["stitch","Web","One Stitch, Two Wings","Stitch"],
  ["pavo","Image","Pavo","Recolor"],
  ["skyline","Image","Shenzhen after dark","Relight"],
  ["chase","Video","Sunset pursuit","Watch"],
  ["reef","Video","Under the reef","Watch"],
  ["fleet","Video","Solar squadron","Watch"],
  ["arena","Game","Drone arena","Play"],
  ["sprint","Game","Neon sprint","Play"],
  ["run","Game","Sky runner","Play"],
  ["fan","3D","Aircraft turbine","Explode"],
  ["chip","3D","Chip package","Explode"]
];
const studioArms=["dag","llm","diffusion","gad"];
const isHtmlPath=p=>/\.html(?:[?#]|$)/.test(p||"");
const isVideoPath=p=>/\.mp4(?:[?#]|$)/.test(p||"");
const isSvgPath=p=>/\.svg(?:[?#]|$)/.test(p||"");
// Earlier records predate the bilingual Studio manifest.
const legacyTitlesZh={
  chase:"日落追逐",reef:"珊瑚礁下",fleet:"太阳舰队",arena:"无人机竞技场",sprint:"霓虹冲刺",
  run:"飞越天际",fan:"航空涡轮",chip:"芯片封装",skyline:"深圳夜色",pavo:"孔雀开屏",
  bloom:"夜绽",phase:"错相摆阵",drift:"灯笼漂流",fold:"折光灯七号",orbit:"轨道笔记",
  press:"第二种油墨",canopy:"森林层次",tempo:"反拍",span:"光之室",tint:"颜料索引",
  signal:"信号室",ridge:"山脊线",kiln:"窑中器物",loop:"循环音乐节",koi:"逆流",
  rail:"午夜快车",planetary:"行星齿轮箱",lens:"八号镜头",gum:"泡泡糖弹跳",glider:"纸飞机邮递"
};
const titleZh=id=>window.STUDIO[id]?.titleZh||legacyTitlesZh[id];
const studioTitle=(id,enTitle)=>{
  const d=window.STUDIO?.[id];
  const title=tr(enTitle,titleZh(id)||enTitle);
  return d&&!d.outputs.dag?title+tr(" · Preview"," · 预览版"):title;
};
let activeStudio=null;
function viewSheets(data,arm,title){
  if(!data.turnarounds || !["dag","llm"].includes(arm))return "";
  const full=(path,heading,caption)=>`<figure>
    <figcaption><strong>${heading}</strong> ${link(path,tr("Full size","查看原图"))}</figcaption>
    <a href="${path}" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="${path}" alt="${html(title)} · ${heading}"></a>
    <p>${caption}</p></figure>`;
  const own=full(data.turnarounds[arm],methName(arm)+tr(" · Model views"," · 模型三视图"),
    tr("Front, left-facing profile and back, rendered from the same mesh.","正面、朝左侧面、背面，均由同一套三维网格渲染。"));
  const ref=arm==="dag"?full(data.turnarounds.reference,tr("MiniMax · Reference views","MiniMax · 三视图参考"),
    tr("Generated from candidate 0","由候选图 0")+data.pick+tr(". Details can vary between angles."," 生成。不同视角的细节可能有差异。")):"";
  return `<div class="viewSheets" tabindex="-1">${own}${ref}</div>`;
}

function openStudio(id,arm="dag",edited=false){
  const data=window.STUDIO[id];
  if(!data.outputs[arm])arm="llm";
  activeStudio={id,arm,edited};
  const [,domain,enTitle]=studio.find(row=>row[0]===id);
  const title=studioTitle(id,enTitle);
  const film=domain==="Video", print=domain==="Image", portrait=print&&!data.landscape, coded=arm==="dag"||arm==="llm";
  const files=edited?data.edits:data.outputs;
  const controls=studioArms.filter(m=>files[m]).map(m=>
    `<button data-view="${m}" aria-pressed="${arm===m}"${m==="dag"?` data-ours`:""}>${methName(m)}${m==="dag"&&!data.turnarounds?oursTag:""}</button>`
  ).join("");
  const file=files[arm];
  const defaultTip=domain==="3D"?tr("Drag to rotate · Adjust separation · Concept model, not engineering data.","拖动旋转 · 调节拆解间距 · 概念模型，非工程公差数据。"):
    id==="arena"?tr("Click a target or press Space · R restarts.","点击目标或按空格键 · 按 R 重新开始。"):tr("Hold ← → or drag to steer · R restarts.","长按 ← → 或拖动控制方向 · 按 R 重新开始。");
  const tip=data.controls?tr(data.controls,data.controlsZh||data.controls):defaultTip;
  const program=isHtmlPath(file), vidFile=isVideoPath(file), svgFile=isSvgPath(file);
  const stagePoster=(edited&&data.editCovers?.[arm])||data.covers?.[arm]||data.proposals?.[0]||data.guide;
  const output=program?`<iframe title="${html(title)} · ${methName(arm)}"></iframe>`:media(file,stagePoster);
  const caption=vidFile?(arm==="gad"&&data.gadMeta?tr(data.gadMeta,data.gadMetaZh||data.gadMeta):`${coded?tr("Code render","代码渲染"):"H3-Lite"} · ${arm==="llm"&&!data.field?"10":"5"} s`):
    program?tip:edited&&coded&&data.field?tr("Code render","代码渲染"):svgFile?tr("Editable SVG","可编辑 SVG"):tr("H3-Image · Static image","H3-Image · 静态图片");
  const proposal=data.proposals.map((src,i)=>`<a target="_blank" rel="noopener" href="${src}" class="${i+1===data.pick?"winner":""}">
    <img src="${src}" alt="Candidate ${i+1}"><span>0${i+1}${i+1===data.pick?tr(" · Pick"," · 选中"):""}</span></a>`).join("");
  const dreamerHead=data.proposals.length>1
    ?tr("Diffusion as Dreamer · 5 candidates","扩散模型造梦 · 5 张候选图")
    :tr("Diffusion as Dreamer · Top-1 anchor","扩散模型造梦 · Top-1 参考图");
  const reasonText=tr(data.reason,data.reasonZh||data.reason);
  const protocolCopy=data.field&&!data.outputs.dag
    ?tr("GAD uses the text-only program render. The visual coding result is pending.","GAD 以纯文本程序的渲染为引导，DAG 程序尚待完成。")
    :data.ext||data.note
    ?(data.note?tr(data.note,data.noteZh||data.note):tr("GAD starts from the baseline render. Diffusion generates visual anchors and baselines; the LLM realizes an interactive program with identical rules and physics.","GAD 从基线渲染图出发；扩散模型提供视觉锚点与基线对照；LLM 基于参考图编写交互式程序并保持相同规则与物理约束。"))
    :tr("GAD starts from the baseline render. H3 generates both media outputs and five stills. The LLM chooses a still to guide a new program. These follow-ups are illustrative, not blinded trials.","GAD 从基线渲染图出发；H3 同时生成媒体输出与五张静态候选图；LLM 挑选其中一张来引导编写新程序。这些拓展案例为示意展示，而非盲测。");
  const sheets=viewSheets(data,arm,title);
  const editCopy=data.edit?tr(data.edit,data.editZh||data.edit):"";
  show(title,`<div class="studioCase ${portrait?"portrait":domain==="Game"?"landscapeGame":""}">
    ${data.edits?`<div class="centerline"><button data-state="before" aria-pressed="${!edited}">${tr("Original","原图")}</button>
      <button data-state="after" aria-pressed="${edited}">${tr("Edited","编辑后")}</button></div><p>${html(editCopy)}</p>`:""}
    ${!data.outputs.dag?`<p>${tr("Preview · DAG in progress","预览版 · DAG 制作中")}</p>`:""}
    <div class="comparison quartet">${controls}</div>
    <p class="methodLine">${sheets?`<button id="seeViews">${tr("Three views ↓","三视图 ↓")}</button>`:""}${routeName(arm)} · ${caption}</p>
    <div class="present${svgFile?' present--light':''}">${output}</div>
    <div class="links">${program?`<button id="studioFull">${tr("Full screen","全屏打开")}</button>`:link(file,tr("Open result","打开结果"))}
      ${data.programs?.[arm]?link(data.programs[arm],tr("Open program","独立打开程序")):
        film&&coded?link(arm==="llm"?"studio/player.html":`studio/dag-${id}.html`,tr("Program","查看程序")):""}
        ${data.pdf?.[arm]?link(data.pdf[arm],tr("Sample PDF","示例 PDF")):""}
      ${data.slowFold?.[arm]?link(data.slowFold[arm],tr("Slow fold","慢折版本")):""}
      ${link(data.guide,isVideoPath(data.guide)?tr("GAD input video","GAD 白模输入视频"):tr("GAD input frame","GAD 输入参考帧"))}</div>
    ${sheets}
    <h4>${dreamerHead}</h4><div class="picks">${proposal}</div>
    ${data.pick?`<p>${tr("Pick","选中")} 0${data.pick} · ${html(reasonText)}</p>`:""}
    <details><summary>${tr("Prompt and protocol","提示词与实验协议")}</summary>${promptQuote(data.brief,"briefBox")}<p>${html(protocolCopy)}</p>
    ${(id==="pavo"||id==="skyline")?`<p>${tr("Inspired by the ","灵感来自 ")}<a href="${id==="pavo"?"https://x.com/R2Cdev_/status/2122763544194330627":"https://x.com/PokeBenchTV/status/2131612562659672448"}">${enTitle} ${tr("challenge","挑战")}</a>${tr(". We change the SVG colors directly and ask H3-Image to edit each raster original.","。我们直接修改 SVG 颜色参数，并让 H3-Image 分别编辑每张位图原稿。")}</p>`:""}</details>
    </div>`);
  const body=$("inside");
  if(sheets)$("seeViews").onclick=()=>{
    const views=body.querySelector(".viewSheets");
    views.focus({preventScroll:true});
    views.scrollIntoView({block:"start",behavior:"instant"});
  };
  body.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>openStudio(id,b.dataset.view,edited));
  body.querySelectorAll("[data-state]").forEach(b=>b.onclick=()=>openStudio(id,arm,b.dataset.state==="after"));
  if(program){
    const frame=body.querySelector("iframe");
    frame.src=asset(file)+(file==="studio/player.html"&&arm==="llm"?"#"+id:"");
    $("studioFull").onclick=()=>{frame.requestFullscreen?.();frame.focus()};
  }
  if(film&&arm==="llm"&&!data.field){
    const source=body.querySelector(".links a:nth-child(2)");
    source.href+="#"+id;
  }
}
const galleryOrder=["planetary","lens","gum","glider","drift","rail","koi","bloom","phase","fold",
                    "canopy","span","orbit","tempo","press","ridge","kiln","signal","tint","loop"];
// Shared metadata keeps covers, categories and project IDs identical on both pages.
const galleryItems=[
  ...studio.map(([id,domain,title])=>{
    const d=window.STUDIO[id];
    return {id,domain,title,studio:true,portrait:domain==="Image"&&!d.landscape,cover:d.covers.dag||d.covers.llm};
  }),
  ...[...tasks].sort((a,b)=>galleryOrder.indexOf(a.id)-galleryOrder.indexOf(b.id))
    .map(t=>({id:t.id,domain:t.domain,title:t.title,portrait:t.domain==="Image",cover:cover(t,preferred(t))}))
];

const requirements={
  Image:["Editable poster","Static image"],Video:["Interactive simulation","Static video"],
  Game:["Playable game","Concept still"],"3D":["Interactive 3D + OBJ","Static render"],
  Slides:["Editable PPTX","Static image"],Web:["Interactive web app","Static mockup"]
};

function program(t,method,page){
  const root=`${method}/${t.id}`;
  const live=root==="dag/gum"?"studio/bounce.html":`${root}/index.html`;
  const deck=t.domain==="Slides";
  const hint={gum:tr("Hold ← / → or A / D to move. The bubble jumps automatically.","按住 ← / → 或 A / D 左右移动，泡泡会自动跳跃。"),glider:tr("Use the arrow keys or drag to steer.","使用方向键或拖动控制方向。"),drift:tr("Hold ↑ or Space to rise. Release to descend.","按住 ↑ 或空格键上升，松开下降。")}[t.id];
  return `${hint?`<p class="controlsHint">${hint}</p>`:""}<div class="present${deck?" present--light":""}">${deck?`<img id="slide" src="${root}/${page}.svg" alt="Slide ${page}">`:
    `<iframe src="${live}" allow="autoplay; fullscreen" title="${html(t.title)}"></iframe>`}</div>
    ${deck?`<div class="centerline" id="pages">${[1,2,3].map(i=>`<button data-slide="${i}" aria-pressed="${i===page}">${tr(`Slide ${i}`,`第 ${i} 页`)}</button>`).join("")}</div>`:""}
    <div class="links">${link(deck?`${root}/slides.pptx`:live,deck?tr("Download native PPTX ↓","下载原生 PPTX ↓"):tr("Open full screen","全屏打开"))}
    ${root==="dag/gum"?link(`${root}/index.html`,tr("Original pilot build","先导实验原版")):""}
    ${link(`${root}/notes.json`,tr("Run notes","运行日志"))}
    ${t.id==="phase"?link(`${root}/before.mp4`,tr("H.264 film","H.264 视频")):""}
    ${t.id==="bloom"?link(`${root}/before.png`,tr("Full poster","完整海报")):""}</div>`;
}
function media(path,poster=""){
  const still=poster?` poster="${poster}"`:"";
  return path.endsWith("mp4")?`<video controls playsinline autoplay loop muted controlsList="nodownload noplaybackrate nopictureinpicture"${still} src="${path}"></video>`:`<img src="${path}" alt="Method output">`;
}
function inspect(id,method,page=1){
  const t=tasks.find(q=>q.id===id);
  method??=preferred(t);
  const tabs=Object.keys(methods).map(m=>
    `<button data-method="${m}" aria-pressed="${m===method}"${m==="dag"?` data-ours`:""}>${methName(m)}${m==="dag"?oursTag:""}</button>`).join("");
  let body="";
  if(method==="llm"||method==="dag"){
    body+=program(t,method,page);
  }else if(t.media[method]){
    body+=`<div class="present${t.media[method].endsWith('.svg')?' present--light':''}">${media(t.media[method],t.proposals[t.choice.selected-1])}</div>`;
    if(method==="diffusion"&&t.media.edits)body+=`<div class="links">${link(t.media.edits,tr("Open Diffusion edit","打开扩散编辑图"))}</div>`;
  }
  if(method==="dag"&&t.proposals.length){
    body+=`<div class="selection ${t.domain==="Image"?"portrait":""}">${pool(t,false)}${decision(t)}
      <details><summary>${tr("All five candidate rationales","全部五张候选图评语")}</summary><ol>${t.choice.reasons.map(r=>`<li>${html(r)}</li>`).join("")}</ol></details></div>`;
  }
  body+=evidence(t,method);
  const isCode=["llm","dag"].includes(method);
  const output=window.I18N?window.I18N.requirement(t.domain,isCode,requirements[t.domain][isCode?0:1]):requirements[t.domain][isCode?0:1];
  show(studioTitle(id,t.title),`<div class="tabs" aria-label="${tr("Methods","方法切换")}">${tabs}</div>
    <div class="methodLine">${routeName(method)} &nbsp;·&nbsp; ${output}</div>
    ${t.domain==="Game"?`<details><summary>${tr("Prompt","提示词")}</summary>${promptQuote(t.brief,"briefBox")}</details>`:promptQuote(t.brief,"briefBox")}${body}`);
  $("inside").querySelectorAll("[data-method]").forEach(b=>b.onclick=()=>inspect(id,b.dataset.method,page));
  $("inside").querySelectorAll("[data-slide]").forEach(b=>b.onclick=()=>{
    page=Number(b.dataset.slide);
    $("slide").src=asset(`${method}/${id}/${page}.svg`);$("slide").alt=`Slide ${page}`;
    toggleGroup($("pages"),page-1);
  });
}
