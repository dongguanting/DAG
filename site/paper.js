"use strict";
function candidate(t,n){
  const paths=slots(t), pick=t.choice;
  show(`${t.title} · ${tr("H3 Pool","H3 候选池")}`,`<div class="proof">
    <img src="${paths[n-1]}" alt="H3 proposal ${n}"><div>
    <div class="kicker">0${n} / 05 · ${pick&&pick.selected===n?tr("Selected study","选定参考图"):tr("Candidate","候选方案")}</div>
    <h3>${html(t.title)}</h3><p>${html(pick?pick.reasons[n-1]:t.brief)}</p>
    <div class="centerline">${paths.map((path,i)=>path?`<button aria-pressed="${i+1===n}" data-source="${t.id}" data-pick="${i+1}">0${i+1}</button>`:"").join("")}</div>
    <div class="links">${link(paths[n-1],tr("Open image","打开原图"))}</div>
    </div></div>`);
}
// Presentation order only: the underlying experiment records stay in protocol order.
const highlights={
  rail:"Look below the bridge. The direct print stacks bands of cloud. DAG lights their edges and carries that glow up to the train.",
  koi:"The direct print leaves the center open. In DAG, brass-edged scales and broken ribbons of foam draw the eye into a dark pool.",
  lens:"Follow the light from the blue glass to the ridges on the focus ring. Drag the model to see how those reflections move.",
  canopy:"One branch becomes a layered canopy. The light between the leaves shows how the understory falls into shade.",
  span:"The direct slide uses flat planes. A recessed doorway and a diagonal shadow give the DAG version depth.",
  planetary:"The direct model has more convincing metal and shadows. DAG separates parts with color and labels.",
  gum:"DAG gives the factory a deep, glowing backdrop. The direct game makes the next jump easier to spot.",
  glider:"The direct game frames a clear route down the canal. DAG brings the plane and the perforated stamp closer.",
  bloom:"GAD brings out the glow. DAG trades that glow for engraved lines and an independently editable ink layer."
};
const OPENAI_ICON=`<svg class="realizerSvg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5z"/></svg>`;
// Visual Demos. Keep the curated examples separate from the pilot records.
const featuredDemos = [
  {id:"monkey-king", label:["Wukong","孙悟空"],
    cue:["Compare the painted face from the front, then turn both models to see how the plumes curve behind the crown.",
         "从正面对比脸谱，再切到侧面，看双翎如何从戏冠向后弯曲。"],
    action:["Open 3D model","打开 3D 模型"]},
  {id:"fan", label:["Turbine","涡轮"],
    why:"错开的青铜色轮毂与分层外壳衬托出弯曲的银色叶片。",
    cue:["Rotate the rotor and pull the casing apart to see how the blades fit around the bronze hub.",
         "旋转转子、拉开外壳，看看叶片怎样围绕青铜色轮毂排列。"],
    action:["Explore in 3D","拆解模型"]},
  {id:"laguna-run", label:["Boat race","快艇赛"], motion:true,
    cue:["Steer under the stone bridge and watch the reflections break up in the wake.",
         "驾驶快艇穿过石桥，看看船尾的浪花怎样打碎水面倒影。"],
    action:["Race the boat","开始竞速"]},
  {id:"sunrooms", label:["Sunrooms","公寓"], motion:true,
    cue:["Drag the time slider and follow the window shadows across the furniture in each apartment.",
         "拖动时间轴，比较两户公寓里窗格的影子怎样扫过家具。"],
    action:["Change the light","调节日照"]},
  {id:"orrery-steps", label:["Puzzle","解谜"], motion:true,
    cue:["Turn the star wheel to line up the stairs and guide the courier to the observatory.",
         "转动星轮让楼梯对齐，带信使走到天文台。"],
    action:["Play the puzzle","开始解谜"]},
  {id:"glider", label:["Paper Post","纸鸢信使"],
    cue:["Fly the paper plane down the folded-paper canal and compare the golden-hour lighting and stamp border.",
         "驾驶纸飞机滑过折纸运河，对比金色夕阳光影与锯齿邮票构图。"]},
  {id:"signal", label:["Signal Room","信号室"],
    cue:["Play the dark browser synthesizer and compare the glowing oscilloscope waveform and tactile knobs.",
         "弹奏暗色浏览器合成器，对比发光示波器波形与实体旋钮质感。"]}
].map(item=>({...(tasks.find(t=>t.id===item.id)||galleryItems.find(t=>t.id===item.id)),...item}));
const featuredIds=new Set(featuredDemos.map(t=>t.id));
const pilotDemos=tasks.filter(t=>!featuredIds.has(t.id));
const examples=[...featuredDemos,...pilotDemos];
const picker=$("exampleList"), demoRoot=$("example"), demoTabs=$("demoTabs"), moreBtn=$("moreDemosBtn"), demoDrawer=$("demoDrawer");
const demoMotion=matchMedia("(prefers-reduced-motion: reduce)");
let compareArm="llm", demoSlide=1, demoAngle=0, demoVisible=false, demoPaused=demoMotion.matches;
let demoIndex=0;
const currentDemo=()=>examples[demoIndex];
const demoTitle=t=>studioTitle(t.id,t.title);
const demoData=t=>t.studio?window.STUDIO[t.id]:t;
const chosenImage=t=>t.studio?demoData(t).pick:t.choice.selected;
function setDrawerOpen(open){
  if(!demoDrawer||!moreBtn)return;
  demoDrawer.hidden=!open;
  moreBtn.setAttribute("aria-expanded",String(open));
  moreBtn.classList.toggle("is-open",open);
}
function fillPickerOptions(){
  const options=list=>list.map(t=>`<option value="${t.id}">${html(domName(t.domain))} · ${html(demoTitle(t))}</option>`).join("");
  picker.innerHTML=`<option disabled selected value="">${tr(`All ${examples.length} examples`,`全部 ${examples.length} 个案例`)}</option>
    <optgroup label="${tr("Featured","精选")}">${options(featuredDemos)}</optgroup>
    <optgroup label="${tr("Pilot studies","先导实验")}">${options(pilotDemos)}</optgroup>`;
  picker.setAttribute("aria-label",tr("Choose any example","选择任一案例"));
  demoTabs.setAttribute("aria-label",tr("Featured demos","精选演示"));
  demoTabs.innerHTML=featuredDemos.map(t=>{
    const thumb=t.studio?(window.packedAsset?demoData(t).covers.dag:`gallery-assets/thumbs/${t.id}-dag.webp`):cover(t,"dag");
    return `<button type="button" data-example="${t.id}"><span><img src="${asset(thumb)}" alt="" loading="lazy"></span>${tr(...t.label)}</button>`;
  }).join("");
  if(moreBtn){
    const txt=moreBtn.querySelector(".moreDemosText");
    if(txt)txt.textContent=tr("More demos","更多案例");
    moreBtn.setAttribute("aria-label",tr(`Browse all ${examples.length} demos`,`浏览全部 ${examples.length} 个案例`));
  }
  if(demoDrawer){
    const renderItems=list=>list.map(t=>`<button type="button" class="drawerItem" data-pick-demo="${t.id}" aria-pressed="${currentDemo()?.id===t.id}">
      <span class="drawerDom">${html(domName(t.domain))}</span><strong>${html(demoTitle(t))}</strong></button>`).join("");
    demoDrawer.setAttribute("aria-label",tr(`All ${examples.length} demos`,`全部 ${examples.length} 个案例`));
    demoDrawer.innerHTML=`<div class="drawerSection"><div class="drawerHead"><span>${tr("Featured","精选演示")}</span><small>${featuredDemos.length}</small></div>
      <div class="drawerGrid">${renderItems(featuredDemos)}</div></div>
      <div class="drawerSection"><div class="drawerHead"><span>${tr("Pilot studies","先导实验")}</span><small>${pilotDemos.length}</small></div>
      <div class="drawerGrid">${renderItems(pilotDemos)}</div></div>`;
  }
}
// Each strip contains three real renders. The two views share an angle.
const demoAngles=[["Front","正面"],["Side","侧面"],["Back","背面"]];
const pairedViews=t=>demoData(t).turnarounds?.[compareArm];
function demoPreview(t,arm){
  const data=demoData(t), coded=arm==="dag"||arm==="llm", ref=arm==="reference";
  const strip=pairedViews(t)&&data.turnarounds[arm];
  const title=ref?(strip?tr("Reference views","三视图参考"):tr("Selected image","选中参考图"))
    :methName(arm);
  const file=ref?data.proposals[chosenImage(t)-1]:t.studio?data.outputs[arm]:
    coded?(t.domain==="Slides"?`${arm}/${t.id}/${demoSlide}.svg`:cover(t,arm)):t.media[arm];
  const clip=coded&&t.motion&&!window.packedAsset?`gallery-assets/${t.id}-${arm}.mp4`:"";
  const film=clip||(isVideoPath(file)?file:"");
  const poster=(coded||film)&&data.covers?.[arm];
  const alt=html(demoTitle(t)+" · "+title);
  const visual=strip?`<img class="demoTriple" loading="lazy" src="${strip}" alt="${alt}">`:film?`<video muted playsinline loop preload="none" aria-label="${alt}" data-film="${film}"${poster?` poster="${poster}"`:""}></video>`:
    `<img loading="lazy" src="${poster||file}" alt="${alt}">`;
  const action=strip&&ref?'data-reference="views"':ref?`data-reference="${chosenImage(t)}"`:t.studio?`data-demo-open="${arm}"`:`data-case="${t.id}"`;
  const route=strip&&ref?tr(`From study 0${chosenImage(t)}`,`源自候选 0${chosenImage(t)}`)
    :ref?tr(`Study 0${chosenImage(t)} of 05`,`第 ${chosenImage(t)} 张，共 5 张`):routeName(arm);
  return `<div class="demoView">
    <div class="demoCaption"><strong>${title}</strong><span>${route}</span></div>
    <button class="demoArt" type="button" ${action} data-arm="${arm}" aria-label="${tr("Open","打开")} ${alt}">${visual}</button>
  </div>`;
}
function demoNotes(t){
  const d=demoData(t), chosen=chosenImage(t);
  const reason=t.studio?tr(d.reason,d.reasonZh||t.why||d.reason):t.choice.reasons[chosen-1];
  const proposals=d.proposals.map((src,i)=>`<button type="button" data-reference="${i+1}" class="${i+1===chosen?"winner":""}">
    <img data-candidate="${src}" alt="${tr("Candidate","候选图")} ${i+1}"><span>0${i+1}${i+1===chosen?tr(" · Pick"," · 选中"):""}</span></button>`).join("");
  return `<details class="demoNotes"><summary>${tr("Prompt and five candidates","提示词与 5 张候选图")}</summary>
    ${promptQuote(d.brief,"textPrompt")}
    <div class="picks">${proposals}</div>
    <p><b>${tr("Selected image","选中参考图")} 0${chosen}</b>　${html(reason)}</p>
    ${d.note?`<p>${html(tr(d.note,d.noteZh||d.note))}</p>`:""}
    <dl class="settings">${[
      ["llm","LLM Visual Coding","LLM 视觉编程"],
      ["diffusion","Diffusion Generation","扩散模型生成"],
      ["gad","LLM Generation Augmented Diffusion (GAD)","LLM 生成增强扩散（GAD）"],
      ["dag","Diffusion-Augmented LLM Generation (DAG, ours)","扩散增强 LLM 生成（DAG）"]
    ].map(([m,en,zh])=>`<div><dt>${tr(en,zh)}</dt><dd>${routeName(m)}</dd></div>`).join("")}</dl>
  </details>`;
}
// Stream only visible previews. A manual pause survives changing case or language.
function syncDemoPlayback(){
  const videos=[...demoRoot.querySelectorAll("video")], button=$("demoPlayback");
  button.hidden=!videos.length;
  button.textContent=demoPaused?tr("Play previews","播放预览"):tr("Pause previews","暂停预览");
  button.classList.toggle("paused",demoPaused);
  for(const v of videos){
    if(!demoVisible||document.hidden||modal.open){v.pause();continue}
    if(!v.hasAttribute("src")&&(!demoPaused||!v.poster)){
      v.preload=v.poster?"metadata":"auto";
      v.src=asset(v.dataset.film);
    }
    if(demoPaused){v.pause();continue}
    if(v.paused)v.play().catch(err=>{
      if(err.name==="NotAllowedError"&&v.isConnected){demoPaused=true;syncDemoPlayback()}
    });
  }
}
function example(index,keep=false){
  demoIndex=index;
  const t=currentDemo(), isFeatured=featuredIds.has(t.id);
  picker.value=isFeatured?"":t.id;
  if(!keep){demoSlide=1;demoAngle=0}
  demoRoot.querySelectorAll("video").forEach(v=>v.pause());
  [...demoTabs.children].forEach(b=>b.setAttribute("aria-pressed",b.dataset.example===t.id));
  demoTabs.style.setProperty("--active",index);
  demoTabs.classList.toggle("isPilot",!isFeatured);
  if(moreBtn)moreBtn.classList.toggle("is-active",!isFeatured);
  if(demoDrawer){
    demoDrawer.querySelectorAll("[data-pick-demo]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.pickDemo===t.id));
  }
  const d=demoData(t), opened=keep&&demoRoot.querySelector("details")?.open;
  const cue=t.cue?tr(...t.cue):window.I18N.highlight(t.id,highlights[t.id]||"");
  const action=t.studio?link(d.outputs.dag,tr(...t.action)):
    `<button data-case="${t.id}" data-arm="dag">${tr("Open DAG","打开 DAG")}</button>`;
  demoRoot.classList.toggle("portrait",t.domain==="Image");
  demoRoot.innerHTML=resolveMarkup(`
    <div class="demoBrief"><h3 aria-live="polite">${html(demoTitle(t))}</h3><div class="demoAction">${action}</div>
      ${cue?`<p>${html(cue)}</p>`:""}</div>
    <div class="demoBar">
      <span class="compareLabel">${tr("Compare DAG with","与 DAG 对比")}</span>
      <div class="demoMethods" role="group" aria-label="${tr("Compare DAG with","选择与 DAG 对比的结果")}">
        ${["llm","diffusion","gad","reference"].map(m=>`<button type="button" data-compare="${m}" aria-pressed="${m===compareArm}">${m==="reference"?tr("Reference","参考图"):methName(m)}</button>`).join("")}
      </div>
    </div>
    <div class="codePair">${demoPreview(t,compareArm)}${demoPreview(t,"dag")}</div>
    <div class="demoFoot">
    ${d.turnarounds?`<div class="demoAngles" role="group" aria-label="${tr("Model angle","模型视角")}">
      ${demoAngles.map((label,i)=>`<button type="button" data-angle="${i}">${tr(...label)}</button>`).join("")}
    </div>`:""}
    ${t.domain==="Slides"?`<div id="pairedSlides">${[1,2,3].map(n=>`<button type="button" data-pair="${n}" aria-pressed="${demoSlide===n}">${tr(`Slide ${n}`,`第 ${n} 页`)}</button>`).join("")}</div>`:""}
    ${demoNotes(t)}<button type="button" id="demoPlayback" hidden></button>
    </div>`);
  // Candidate images are only needed when the reader opens the study notes.
  const notes=demoRoot.querySelector("details");
  notes.ontoggle=()=>{
    if(!notes.open)return;
    notes.querySelectorAll("[data-candidate]").forEach(img=>{
      const path=img.dataset.candidate;
      if(!window.packedAsset&&path.startsWith("h3/")&&path.endsWith(".png"))
        img.srcset="web/"+path.slice(0,-4)+".webp";
      img.src=asset(path);
      delete img.dataset.candidate;
    });
  };
  if(opened)notes.open=true;
  demoRoot.dataset.demoId=t.id;
  syncDemoAngle(t);
  window.REVEAL?.sync(t.id);
  syncDemoPlayback();
}
function syncDemoAngle(t){
  const controls=demoRoot.querySelector(".demoAngles");
  if(!controls)return;
  controls.hidden=!pairedViews(t);
  demoRoot.style.setProperty("--angle",demoAngle*50+"%");
  toggleGroup(controls,demoAngle);
  demoRoot.querySelectorAll(".demoTriple").forEach(img=>{
    img.alt=img.closest("button").getAttribute("aria-label")+" · "+tr(...demoAngles[demoAngle]);
  });
}
picker.onchange=()=>example(examples.findIndex(t=>t.id===picker.value));
demoTabs.onclick=e=>{
  const b=e.target.closest("[data-example]");
  if(b){setDrawerOpen(false);example(featuredDemos.findIndex(t=>t.id===b.dataset.example));}
};
if(moreBtn)moreBtn.onclick=e=>{e.stopPropagation();setDrawerOpen(demoDrawer.hidden);};
if(demoDrawer)demoDrawer.onclick=e=>{
  const b=e.target.closest("[data-pick-demo]");
  if(!b)return;
  const idx=examples.findIndex(t=>t.id===b.dataset.pickDemo);
  setDrawerOpen(false);
  if(idx>=0)example(idx);
};
document.addEventListener("click",e=>{
  if(demoDrawer&&!demoDrawer.hidden&&!e.target.closest("#demoDrawer,#moreDemosBtn"))setDrawerOpen(false);
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&demoDrawer&&!demoDrawer.hidden){setDrawerOpen(false);moreBtn?.focus();}
});
demoRoot.addEventListener("click",e=>{
  const button=e.target.closest("button");
  if(!button)return;
  const {compare,pair,demoOpen,reference}=button.dataset,t=currentDemo();
  if(compare&&compare!==compareArm){
    const hadStrip=!!pairedViews(t);
    compareArm=compare;
    demoRoot.querySelectorAll("[data-compare]").forEach(el=>el.setAttribute("aria-pressed",el===button));
    demoRoot.querySelector(".demoView video")?.pause();
    demoRoot.querySelector(".demoView").outerHTML=resolveMarkup(demoPreview(t,compare));
    if(hadStrip!==!!pairedViews(t)){
      demoRoot.querySelector(".demoView:last-child").outerHTML=resolveMarkup(demoPreview(t,"dag"));
    }
    syncDemoAngle(t);
    window.REVEAL?.sync(t.id);
    syncDemoPlayback();
  }
  if(button.hasAttribute("data-angle")){
    demoAngle=Number(button.dataset.angle);
    syncDemoAngle(t);
  }
  if(button.id==="demoPlayback"){demoPaused=!demoPaused;syncDemoPlayback()}
  if(demoOpen)openStudio(t.id,demoOpen);
  if(reference){
    if(!t.studio)candidate(t,Number(reference));
    else if(reference==="views")show(demoTitle(t),`<img class="demoStill" src="${demoData(t).turnarounds.reference}" alt="${tr("Reference views","三视图参考")}">`);
    else show(demoTitle(t)+" · 0"+reference,`<img class="demoStill" src="${demoData(t).proposals[reference-1]}" alt="${html(demoTitle(t))}">`);
  }
  if(pair){
    demoSlide=Number(pair);
    toggleGroup($("pairedSlides"),demoSlide-1);
    for(const arm of ["llm","dag"]){
      const img=demoRoot.querySelector(`.codePair [data-arm="${arm}"] img`);
      if(img)img.src=asset(`${arm}/${t.id}/${pair}.svg`);
    }
  }
});
fillPickerOptions();
example(0);
new IntersectionObserver(([entry])=>{
  demoVisible=entry.isIntersecting;
  syncDemoPlayback();
}).observe(demoRoot);
document.addEventListener("visibilitychange",syncDemoPlayback);
new MutationObserver(syncDemoPlayback).observe(modal,{attributes:true,attributeFilter:["open"]});
demoMotion.addEventListener("change",()=>{demoPaused=demoMotion.matches;syncDemoPlayback()});

const filters=domains;
// Semantic program names + verbatim iconic source excerpts from the actual DAG programs
const HERO_CODE={
  pavo:["peacock_poster.svg",`<svg viewBox="0 0 896 1152">\n<radialGradient id="paper">\n<linearGradient id="foil">\n<linearGradient id="quill">\n<linearGradient id="frond">\n<radialGradient id="aura">`],
  skyline:["shenzhen_night.svg",`<svg viewBox="0 0 896 1152">\n<linearGradient id="sky">\n<linearGradient id="sun">\n<radialGradient id="halo">\n<linearGradient id="arch">\n<path id="bay" d="M0 720..."/>`],
  chase:["sunset_pursuit.html",`function road(t){\n  c.drawImage(ground,-20,Y);\n  c.save(); c.translate(X,Y);\n  for(let i=-1;i<26;i++){\n    const z=(i+1)/3-mod(t);\n  }`],
  fleet:["solar_squadron.html",`function wing(x,v,low){\n  const t=(x-46)/230;\n  return [x*s,-2-9*t+sin(v)];\n}\nconst span=[46,88,111,125];\nconst chord=[0,.036,.165];`],
  arena:["drone_arena.html",`function frame(now){\n  const dt=clamp(now-last);\n  const time=remaining(now);\n  if(mode==='keys'){\n    const left=pressed('KeyA');\n  }`],
  sprint:["neon_sprint.html",`function road(t){\n  box(0,Y,W,H-Y,vert(Y,H));\n  glow(X,Y,474,'#ffedb3cb');\n  for(let i=-1;i<=1;i++){\n    for(const o of [-.26,.26])\n  }`],
  run:["sky_runner.html",`function render(){\n  cam=player*.56;\n  vx=640-bank*58;\n  if(state==='ready'){\n    g.drawImage(readyScene,0);\n  } else scene();`],
  fan:["jet_turbine_3d.html",`function part(name,offset){\n  const p={name,offset,\n    vertices:[],indices:[]};\n  parts.push(p);\n  return p;\n}`],
  chip:["chip_package_3d.html",`function render(){\n  const w=canvas.clientWidth;\n  if(!w||!h)return;\n  canvas.width=Math.round(w);\n  gl.viewport(0,0,w,h);\n}`],
  rail:["midnight_express.html",`function planet(hex){\n  const base=parseInt(hex);\n  const scale=ramp(['#081834']);\n  const im=c.createImageData(D);\n  for(let i=0;i<D*D;i++){\n}`],
  koi:["koi_poster.html",`function sea(){\n  g.fillStyle=ink;\n  g.fillRect(0,0,W,H);\n  for(let j=0;j<36;j++){\n    quill(t=>tide(a,r,t));\n  }`],
  bloom:["night_bloom.html",`function flower(){\n  // Folded tip on far side\n  strip([\n    [411,162,408,159,405],\n    [427,175,423,166,426],\n    [447,192,445,173,448]`],
  lens:["camera_lens_3d.html",`function part(name,z0,z1,R){\n  const p={name,z0,z1,R,mat};\n  parts.push(p);\n}\nfunction mesh(p,m,recipe){\n  const a={v:[],f:[],vn:[]};`],
  planetary:["planetary_gear_3d.html",`function mesh(recordOnly){\n  const V=[],F=[],B=[];\n  const vertex=p=>V.push(p)-1;\n  function loop([r,z],n){\n    return Array.from({length:n});\n  }`],
  fold:["pleated_lamp_3d.html",`function sculpt(){\n  const count=value('pleats');\n  const twist=value('twist');\n  function point(x,y,z,u,v){\n    positions.push(x,y,z);\n  }`],
  gum:["candy_platformer.html",`function glow(x,y,r,color){\n  rect(x-r,y-r,r*2,r*2);\n}\nfunction sparkle(x,y,r){\n  c.lineCap='round';\n  cache(x,y,w,t,draw,1.6);`],
  glider:["paper_glider.html",`function save(x,y,a,s){\n  c.save(); c.translate(x,y);\n  c.rotate(a); c.scale(s,s);\n}\nfunction paper(w,h,paint){\n  const el=create('canvas');`],
  drift:["lantern_drift.html",`const H=589, speed=110;\nconst route=[380,349,307];\nconst rocks=buildRocks();\nfunction update(dt){\n  balloon.y+=vel*dt;\n}`],
  canopy:["forest_slides.py",`def draw(prs, n):\n  names=("The canopy",...)\n  p=Page(prs, CREAM, title)\n  sky(p, n)\n  (crown,middle,floor)[n](p)`],
  span:["architecture_slides.py",`from pptx import Presentation\nfrom pptx.dml.color import RGB\nfrom pptx.enum.shapes import *\ndef draw(prs, n):\n  slide=prs.slides.add_slide()`],
  orbit:["orbital_slides.py",`def draw(prs, n):\n  title=("An orbit is...",)\n  p=Page(prs, PAPER, title)\n  p.ink(592, 1400, (0, 0))\n  p.text(43, 76, title, 60)`],
  tempo:["rhythm_slides.py",`def draw(self, n):\n  title,claps,cue=LAYERS[n]\n  self.poly("Paper", paper)\n  self.poly("Second ink", c)\n  self.poly("Overprint", d)`],
  press:["print_slides.py",`def draw(prs, n):\n  p=Page(prs, (RED,PAPER)[n])\n  if n == 1:\n    p.path([(0,0),(329,0)],\n      BLUE, name="Diagonal")`],
  ridge:["trail_guide_web.html",`const field=Float32Array(N);\nfunction noise(x,y){\n  const i=Math.floor(x);\n  const j=Math.floor(y);\n  return lerp(field[k],a);\n}`],
  kiln:["ceramics_shop_web.html",`function surface(w,h,s=S){\n  const el=create('canvas');\n  const c=el.getContext('2d');\n  c.scale(s,s);\n  return {el,c};\n}`],
  signal:["audio_synth_web.html",`function buildSeries(){\n  const h=rich.value/100;\n  for(let n=1;n<N;n++){\n    const odd=n%2;\n    sum+=odd*Math.sin(n*x);\n  }`],
  tint:["color_system_web.html",`function luminance(hex){\n  const [r,g,b]=rgb(hex);\n  return .2126*r+.7152*g;\n}\nfunction contrast(a,b){\n  return (l1+.05)/(l2+.05);`],
  loop:["music_fest_web.html",`function icon(key){\n  return '<svg viewBox="0 0">';\n}\nconst repeat=(n,draw)=>\n  Array.from({length:n},draw);\n$('#asterisk').innerHTML=fn();`],
  synth:["tape_synth_te01.js",`function note(midi,dur,vel){\n  A.playSynthNote(midi,dur,vel);\n  st.strikes.set(midi,0.26);\n  st.pulse=Math.max(st.pulse,vel);\n}`],
  monument:["monument_sanctuary.js",`function animate(){\n  const a=ease(turn)*Math.PI/2;\n  bridge.rotation.y=a;\n  wheel.rotation.x=a*2;\n  nearRail.getPointAt(u,pad.position);\n}`],
  marble:["marble_music_box.js",`function advance(m,dt){\n  const gain=(prev.y-v.y)*9.81/1.4;\n  m.speed=clamp(sqrt(v2+2*gain));\n  if(crossBar(prev,v))note(i,back);\n}`],
  blackhole:["kerr_black_hole.glsl",`vec3 acc=-1.5*h2*p/pow(r,5.);\nv+=acc*ds; p+=v*ds;\nfloat doppler=1./(1.-beta*cosA);\ncol+=blackbody(T*doppler)*rho;`],
  dust:["dust_site_b_fps.js",`function fireWeapon(){\n  if(state.ammo<=0||state.reload>0)return;\n  state.recoil+=0.068;\n  spawnMuzzleFlash();\n  raycastHit(cam,enemies);\n}`],
  rainport:["rain_port_3d.js",`function composite(s){\n  r.render(scene,cam);\n  drawPuddleReflections(s);\n  drawZoneBeacon('A',s.pulse);\n}`],
  snowsummit:["snow_summit_3d.js",`function updateRelay(s,dt){\n  const d=hypot(s.x-bx,s.z-bz);\n  if(d<2.22&&keys.KeyE)\n    s.progress=min(1,s.progress+dt/.85);\n}`],
  rose:["rose_window_13.js",`function roseWindow(s){\n  const step=TAU/s.n;\n  for(let i=0;i<s.n;i++){\n    at(cx,cy,i*step+s.offset,\n      ()=>drawLancetPetal(step));\n  }\n}`],
  cake:["shortcake_slices.js",`function cake(s){\n  const a=TAU/s.n;\n  for(let i=0;i<s.n;i++){\n    drawWedge(i*a,a,s.gap);\n    placeStrawberry(i*a+a/2);\n  }\n}`],
  tank:["conserved_tank.js",`function tiltWater(s){\n  const target=880*425*s.fill;\n  for(let j=0;j<22;j++){\n    s.level=(top+bottom)*.5;\n    if(area<target)bottom=s.level;\n  }\n}`],
  brocade:["tearable_brocade.js",`function clothStep(s){\n  for(const [a,b,len] of s.links){\n    const d=(1-len/hypot(dx,dy))*.5;\n    if(!u.pin){u.x-=dx*d;u.y-=dy*d}\n  }\n}`],
  curling:["curling_physics.js",`function curl(s,dt){\n  a[c]+=a[c+2]*dt;\n  a[c+2]*=exp(-.73*dt);\n  if(len<96)resolveElastic(a,b);\n}`],
  ripples:["ripples_webgl2.glsl",`vec3 n=normalize(vec3(-gx,-gy,1.0));\nvec3 r=reflect(vec3(0,0,-1),n);\nfloat jade=smoothstep(.15,.85,r.y);\nfragColor=vec4(mix(copper,teal,jade),1.);`],
  stitch:["cross_stitch_562.js",`function stitch(s,x,y){\n  s.cells[i+45*j]=s.ink;\n  if(s.mirror)\n    s.cells[44-i+45*j]=s.ink;\n}`]
};
function tintHeroCode(src){
  const escSrc=html(src);
  return escSrc
    .replace(/('[^']*'|&quot;[^&]*&quot;)/g,'<span class="cs">$1</span>')
    .replace(/\b(function|const|let|for|if|else|return|from|import|def|of)\b/g,'<span class="ck">$1</span>')
    .replace(/\b(\d+(?:\.\d+)?)\b/g,'<span class="cn">$1</span>')
    .replace(/\b([A-Za-z_]\w*)(?=\()/g,'<span class="cf">$1</span>');
}
let heroCodePhase=false,heroHovering=false,heroXrayTimer=0;
function startHeroXrayCycle(){
  clearInterval(heroXrayTimer);
  const heroBg=$("heroBackdrop");
  if(!heroBg||window.matchMedia("(prefers-reduced-motion:reduce)").matches)return;
  heroXrayTimer=setInterval(()=>{
    if(heroHovering||document.hidden)return;
    heroCodePhase=!heroCodePhase;
    heroBg.classList.toggle("is-code",heroCodePhase);
  },4600);
}
function buildGalleryWall(){
  const host=$("galleryWall");
  if(!host)return;
  // Interleave the works across 6 domains so every viewport frame shows diverse modalities
  const byDom=new Map(filters.map(d=>[d,[]]));
  for(const item of galleryItems){
    if(item.id==="phase" || item.id==="reef")continue; // Keep both in the full gallery.
    byDom.get(item.domain).push({...item,attr:`data-${item.studio?"studio":"case"}="${item.id}"`,src:asset(item.cover)});
  }
  const mixed=[];
  let remaining=true;
  while(remaining){
    remaining=false;
    for(const d of filters){
      const bucket=byDom.get(d);
      if(bucket.length){mixed.push(bucket.shift());remaining=true;}
    }
  }
  const split=Math.ceil(mixed.length/2);
  const rows=[mixed.slice(0,split),mixed.slice(split)];
  const card=(item,dup)=>{
    const displayTitle=studioTitle(item.id,item.title);
    return `<button type="button" class="wallCard${item.portrait?" is-portrait":""}" ${item.attr}${dup?' tabindex="-1" aria-hidden="true"':""}>
    <span class="wallArt"><img decoding="async" src="${item.src}" alt=""><span class="wallTag" data-dom="${item.domain}">${domName(item.domain)}</span></span>
    <span class="wallMeta"><strong data-sid="${item.id}" data-en="${html(item.title)}">${html(displayTitle)}</strong></span>
  </button>`;
  };
  host.innerHTML=rows.map((items,r)=>
    `<div class="wallRow${r?" wallRow--rev":""}"><div class="wallTrack">${items.map(it=>card(it,false)).join("")}${items.map(it=>card(it,true)).join("")}</div></div>`
  ).join("");
  const heroBg=$("heroBackdrop");
  if(heroBg){
    const n=Math.ceil(mixed.length/3);
    const heroRows=[mixed.slice(0,n),mixed.slice(n,n*2),mixed.slice(n*2)];
    const tile=(it,idx,r)=>{
      const [file,code]=HERO_CODE[it.id]||[`${it.id}.html`,`// ${it.title}\nrender();`];
      const delay=((idx%5)*110+r*85);
      return `<button type="button" class="heroTile${it.portrait?" is-portrait":""}" ${it.attr} tabindex="-1" style="--d:${delay}ms">
        <span class="tileBar"><span class="tileDots"><i></i><i></i><i></i></span><span class="tileFile">${html(file)}</span><span class="tileKind">&lt;/&gt;</span></span>
        <span class="tileBody"><img class="tileImg" decoding="async" src="${it.src}" alt=""><pre class="tileCode">${tintHeroCode(code)}</pre><span class="tileCap">${html(it.title)}</span></span>
      </button>`;
    };
    const rowCls=[""," heroRow--mid"," heroRow--bot"];
    heroBg.innerHTML=heroRows.map((items,r)=>
      `<div class="heroRow${rowCls[r]}"><div class="heroTrack">${items.map((it,i)=>tile(it,i,r)).join("")}${items.map((it,i)=>tile(it,i,r)).join("")}</div></div>`
    ).join("");
    heroBg.addEventListener("mouseenter",()=>{heroHovering=true});
    heroBg.addEventListener("mouseleave",()=>{heroHovering=false});
    startHeroXrayCycle();
  }
}
function refreshGalleryWallLabels(){
  const host=$("galleryWall");
  if(host){
    host.querySelectorAll(".wallTag[data-dom]").forEach(el=>{el.textContent=domName(el.dataset.dom)});
    host.querySelectorAll(".wallMeta strong[data-sid]").forEach(el=>{
      const sid=el.dataset.sid;
      if(sid)el.textContent=studioTitle(sid,el.dataset.en);
    });
  }
  if(modal.open&&activeStudio)openStudio(activeStudio.id,activeStudio.arm,activeStudio.edited);
}
buildGalleryWall();

document.addEventListener("click",e=>{
  const b=e.target.closest("button");
  if(!b)return;
  if(b.dataset.studio)openStudio(b.dataset.studio);
  if(b.dataset.pick&&b.dataset.source)candidate(tasks.find(t=>t.id===b.dataset.source),+b.dataset.pick);
  if(b.dataset.case){
    const pair=b.closest("#example")?.querySelector("[data-pair][aria-pressed=true]");
    inspect(b.dataset.case,b.dataset.arm,Number(pair?.dataset.pair||1));
  }
});

/* 03 / Unified Visual Editing — single stage for Image/Physics/3D wipes, 2×4 synced video, and 60 fps live DAG */
const ink=$("ink"),quad=$("wipeQuad"),videoQuad=$("videoQuad"),reveal=$("reveal"),editTabs=$("editTabs"),editMode=$("editMode"),pointGroup=$("checkpoints"),sweep=$("sweep"),slowMo=$("slowMo"),editFlow=$("editFlow"),editPickLink=$("editPickLink");
const EDIT_ICON=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
const studioCases=window.STUDIO||{},ZOOM=3.6,editArms=["dag","llm","diffusion","gad"];
const LOUPE_ICON=`<svg class="loupeIcon" viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/></svg>`;

const editCases=[
  {
    id:"night-market", kind:"image", studioId:"night-market-drawers", ratio:"16/9", fit:"cover",
    tab:"Market BUN", tabZh:"夜市改字",
    beforeTag:"TEA", beforeTagZh:"TEA", afterTag:"BUN", afterTagZh:"BUN",
    paths:{
      dag:["studio/field/night-market-drawers/dag.webp","studio/field/night-market-drawers/dag-bun.webp"],
      llm:["studio/field/night-market-drawers/llm.webp","studio/field/night-market-drawers/llm-bun.webp"],
      diffusion:["studio/field/night-market-drawers/diffusion.webp","studio/field/night-market-drawers/diffusion-bun.webp"],
      gad:["studio/field/night-market-drawers/gad.webp","studio/field/night-market-drawers/gad-bun.webp"]
    },
    points:[
      {label:"Sign",zh:"招牌",at:{dag:[42,54],llm:[48,54],diffusion:[60,46],gad:[43,53]}},
      {label:"Lanterns",zh:"灯笼",at:{dag:[48,32],llm:[48,32],diffusion:[50,24],gad:[48,34]}},
      {label:"Stalls",zh:"摊位",at:{dag:[36,74],llm:[36,74],diffusion:[44,72],gad:[38,76]}}
    ],
    badge:m=>({
      dag:{ok:true,en:"✓ BUN · 0.2% drift",zh:"✓ BUN · 0.2% 漂移"},
      llm:{ok:true,en:"✓ BUN · 0.4% drift",zh:"✓ BUN · 0.4% 漂移"},
      diffusion:{ok:false,en:"✗ 12.5% band drift",zh:"✗ 12.5% 边缘漂移"},
      gad:{ok:false,en:"✗ 13.1% band drift",zh:"✗ 13.1% 边缘漂移"}
    }[m]),
    prompts:()=>promptBlock(tr("Edit instruction","编辑指令"),studioCases["night-market-drawers"]?.edit||"Change only the middle-drawer shop sign from TEA to BUN.")+
      promptBlock(tr("Outer band drift","上下边缘漂移"),tr(
        "Measured pixel drift (>4/255) outside middle drawer: DAG = 0.2%, LLM = 0.4%, Diffusion = 12.5%, GAD = 13.1%.",
        "中层抽屉外上下 18% 边缘漂移（>4/255）：DAG = 0.2%，LLM = 0.4%，Diffusion = 12.5%，GAD = 13.1%。"
      ))
  },
  {
    id:"prism", kind:"image", studioId:null, liveUrl:"studio/ext/app/prism_dag.html", ratio:"16/9", fit:"cover",
    tab:"Prism -14°", tabZh:"棱镜 -14°",
    beforeTag:"0° refract", beforeTagZh:"0° 色散", afterTag:"-14° TIR", afterTagZh:"-14° 分裂",
    paths:{
      dag:["studio/ext/media/dag-prism-ve-before.webp","studio/ext/media/dag-prism-ve-after.webp"],
      llm:["studio/ext/media/llm-prism-ve-before.webp","studio/ext/media/llm-prism-ve-after.webp"],
      diffusion:["studio/ext/media/diff-prism-ve-before.webp","studio/ext/media/diff-prism-ve-after.webp"],
      gad:["studio/ext/media/gad-prism-ve-before.webp","studio/ext/media/gad-prism-ve-after.webp"]
    },
    points:[
      {label:"TIR split",zh:"临界分裂",at:{dag:[58,52],llm:[58,52],diffusion:[58,52],gad:[58,52]}},
      {label:"Bottom beam",zh:"底面冷光",at:{dag:[54,78],llm:[54,78],diffusion:[54,78],gad:[54,78]}},
      {label:"Laser bench",zh:"激光孔板",at:{dag:[18,70],llm:[18,70],diffusion:[18,70],gad:[18,70]}}
    ],
    badge:m=>({
      dag:{ok:true,en:"✓ Warm → · Cool ↓ TIR",zh:"✓ 暖光右穿 · 青蓝全反射"},
      llm:{ok:true,en:"✓ Warm → · Cool ↓ TIR",zh:"✓ 精确分裂 · 平面光路"},
      diffusion:{ok:false,en:"✗ No TIR (0 px down)",zh:"✗ 漏掉全反射（0 像素）"},
      gad:{ok:false,en:"✗ White lines · 23% drift",zh:"✗ 无色散白线 · 23% 漂移"}
    }[m]),
    prompts:()=>promptBlock(tr("Physics edit instruction (identical for all 4 methods)","物理编辑指令（四方法一致，不剧透答案）"),tr(
      "Rotate ONLY the central equilateral SF10 flint-glass prism (n_red = 1.588, n_blue = 1.655) 14° CCW. Update the laser light path via Snell’s law & wavelength-dependent critical angle while keeping the laser housing, bolts, clamps, and M6 breadboard fixed.",
      "仅将中央等边 SF10 火石玻璃三棱镜（红光 n = 1.588，蓝光 n = 1.655）逆时针旋转 14°，按斯涅尔定律与波长临界角重算光路；激光器、螺丝、外圈夹具与 M6 孔板完全不动。"
    ))+
      promptBlock(tr("TIR beam & bench drift","全反射与孔板实测"),tr(
        "Bottom TIR beam (x∈[560,760], y∈[580,710]): DAG = 709 px (B/R 2.12), LLM = 189 px (B/R 1.76), Diffusion = 0 px (missed TIR), GAD = 281 px (B/R 1.19, monochrome white). Bench+laser drift (>8/255): DAG 0.05% WebP (0.00% raw), LLM 0.01%, Diffusion 1.20%, GAD 22.78%.",
        "底面全反射出射区：DAG = 709 亮像素（蓝红比 2.12），纯 LLM = 189 像素（蓝红比 1.76），纯 Diffusion = 0 像素（完全漏掉全内反射），真白膜 GAD = 281 像素（蓝红比 1.19，退化白线）。激光与孔板区漂移：DAG 0.05%（原画布 0.00%），纯 LLM 0.01%，纯 Diffusion 1.20%，GAD 22.78%。"
      ))+
      resolveMarkup(`<div class="rawLinks">${link("studio/ext/media/guide-prism-ve-before.webp",tr("GAD white-box (0°)","GAD 白膜（0°）"))}${link("studio/ext/media/guide-prism-ve-after.webp",tr("GAD white-box (-14°)","GAD 白膜（-14°）"))}${link("studio/ext/app/prism_llm.html?angle=-14",tr("LLM schematic","纯 LLM 光路"))}</div>`)
  },
  {
    id:"rose", kind:"image", studioId:"rose", ratio:"16/9", fit:"cover",
    tab:"Rose 8→13", tabZh:"玫瑰 8→13",
    beforeTag:"8 petals", beforeTagZh:"8 瓣", afterTag:"13 petals", afterTagZh:"13 瓣",
    paths:{
      dag:["studio/ext/media/dag-rose.webp","studio/ext/media/dag-rose-edit.webp"],
      llm:["studio/ext/media/llm-rose.webp","studio/ext/media/llm-rose-edit.webp"],
      diffusion:["studio/ext/media/diff-rose.webp","studio/ext/media/diff-rose-edit.webp"],
      gad:["studio/ext/media/gad-rose.webp","studio/ext/media/gad-rose-edit.webp"]
    },
    points:[
      {label:"Stone",zh:"石柱",at:{dag:[14,56],llm:[14,56],diffusion:[14,56],gad:[14,56]}},
      {label:"Arch",zh:"石拱",at:{dag:[50,12],llm:[50,12],diffusion:[50,12],gad:[50,12]}},
      {label:"Petals",zh:"瓣数",at:{dag:[65,30],llm:[65,30],diffusion:[65,30],gad:[65,30]}}
    ],
    badge:m=>({
      dag:{ok:true,en:"✓ 13 petals · 0% drift",zh:"✓ 13 瓣 · 零漂移"},
      llm:{ok:true,en:"✓ 13 petals · flat vector",zh:"✓ 13 瓣 · 平面矢量"},
      diffusion:{ok:false,en:"✗ 12 petals · 13% drift",zh:"✗ 12 瓣 · 13% 漂移"},
      gad:{ok:false,en:"✗ 12 petals · 56% drift",zh:"✗ 12 瓣 · 56% 漂移"}
    }[m]),
    prompts:()=>promptBlock(tr("Original brief","原始提示词"),studioCases.rose?.brief||"")+
      promptBlock(tr("Edit instruction","编辑指令"),studioCases.rose?.edit||"")+
      promptBlock(tr("Count & outer-stone drift","计数与石墙漂移"),tr(
        "Target 13 prime petals (27.69° each) + pixel drift (>4/255) outside circular aperture: DAG = 13 petals (locked), LLM = 13 petals (vector), Diffusion = 12 petals / 13.4% drift, GAD = 12 petals / 56.1% drift.",
        "目标质数 13 瓣（27.69°/瓣）+ 花窗外石墙漂移（>4/255）：DAG = 13 瓣（零漂移），LLM = 13 瓣（平面矢量），Diffusion = 12 瓣 / 13.4% 漂移，GAD = 12 瓣 / 56.1% 漂移。"
      ))
  },
  {
    id:"cake", kind:"image", studioId:"cake", ratio:"16/9", fit:"cover",
    tab:"Cake 6→9", tabZh:"蛋糕 6→9",
    beforeTag:"6 slices", beforeTagZh:"6 份", afterTag:"9 slices", afterTagZh:"9 份",
    paths:{
      dag:["studio/ext/media/dag-cake.webp","studio/ext/media/dag-cake-edit.webp"],
      llm:["studio/ext/media/llm-cake.webp","studio/ext/media/llm-cake-edit.webp"],
      diffusion:["studio/ext/media/diff-cake.webp","studio/ext/media/diff-cake-edit.webp"],
      gad:["studio/ext/media/gad-cake.webp","studio/ext/media/gad-cake-edit.webp"]
    },
    points:[
      {label:"Linen",zh:"桌布",at:{dag:[15,52],llm:[15,52],diffusion:[15,52],gad:[15,52]}},
      {label:"Plate",zh:"瓷盘",at:{dag:[73,50],llm:[73,50],diffusion:[73,50],gad:[73,50]}},
      {label:"Slices",zh:"切块",at:{dag:[50,28],llm:[50,28],diffusion:[50,28],gad:[50,28]}}
    ],
    badge:m=>({
      dag:{ok:true,en:"✓ 9 slices · 9 berries",zh:"✓ 9 块 · 9 颗草莓"},
      llm:{ok:true,en:"✓ 9 slices · flat vector",zh:"✓ 9 块 · 平面矢量"},
      diffusion:{ok:false,en:"✗ 10 slices · 23% drift",zh:"✗ 10 块 · 23% 漂移"},
      gad:{ok:false,en:"✗ 8 slices · 59% drift",zh:"✗ 8 块 · 59% 漂移"}
    }[m]),
    prompts:()=>promptBlock(tr("Original brief","原始提示词"),studioCases.cake?.brief||"")+
      promptBlock(tr("Edit instruction","编辑指令"),studioCases.cake?.edit||"")+
      promptBlock(tr("Slice & cloth drift","切块与桌布漂移"),tr(
        "Target 9 wedges & 9 strawberries + cloth drift (>4/255) outside plate: DAG = 9/9 (locked), LLM = 9/9 (vector), Diffusion = 10 slices / 22.9% drift, GAD = 8 slices / 58.5% drift.",
        "目标 9 块与 9 颗草莓 + 盘外桌布漂移（>4/255）：DAG = 9 块（零漂移），LLM = 9 块（矢量），Diffusion = 10 块 / 22.9% 漂移，GAD = 8 块 / 58.5% 漂移。"
      ))
  },
  {
    id:"blackhole", kind:"video", studioId:"blackhole", sepBefore:true,
    tab:"Black Hole", tabZh:"克尔黑洞",
    beforeTag:"6° eq", beforeTagZh:"6° 赤道", afterTag:"64° + stars", afterTagZh:"64° + 双星",
    duration:5.12,
    media:{
      dag:{before:"studio/ext/media/dag-ve-bh-before.mp4",after:"studio/ext/media/dag-ve-bh-after.mp4",p0:"studio/ext/media/dag-ve-bh-before.webp",p1:"studio/ext/media/dag-ve-bh-after.webp"},
      llm:{before:"studio/ext/media/llm-ve-bh-before.mp4",after:"studio/ext/media/llm-ve-bh-after.mp4",p0:"studio/ext/media/llm-ve-bh-before.webp",p1:"studio/ext/media/llm-ve-bh-after.webp"},
      diffusion:{before:"studio/ext/media/diff-ve-bh-before.mp4",after:"studio/ext/media/diff-ve-bh-after.mp4",p0:"studio/ext/media/diff-ve-bh-before.webp",p1:"studio/ext/media/diff-ve-bh-after.webp"},
      gad:{before:"studio/ext/media/gad-ve-bh-before.mp4",after:"studio/ext/media/gad-ve-bh-after.mp4",p0:"studio/ext/media/gad-ve-bh-before.webp",p1:"studio/ext/media/gad-ve-bh-after.webp"}
    },
    badge:m=>({
      dag:{ok:true,en:"✓ 6°→64° · Doppler",zh:"✓ 6°→64° · 多普勒光追"},
      llm:{ok:true,en:"◐ 6°→64° · flat orange",zh:"◐ 6°→64° · 单色橙黄"},
      diffusion:{ok:false,en:"✗ Stuck at 6°",zh:"✗ 卡在 6° 平视"},
      gad:{ok:false,en:"✗ Ring bleeds · cyan drift",zh:"✗ 白膜圆环渗入 · 偏色"}
    }[m]),
    prompts:()=>promptBlock(tr("Video edit instruction","视频编辑指令"),tr(
      "Elevate camera smoothly from equatorial 6° to polar 64°, boost Kerr spin to a = 0.998, and launch two glowing tidal stars plunging into the accretion disk.",
      "将相机从 6° 赤道平视平滑抬升至 64° 极轴俯瞰，自旋推至 a = 0.998，投入两颗发光潮汐恒星螺旋坠入吸积盘。"
    ))+
      resolveMarkup(`<div class="rawLinks">${link("studio/ext/media/guide-ve-bh-before.mp4",tr("GAD white-box (Before)","GAD 白膜（编辑前）"))}${link("studio/ext/media/guide-ve-bh-after.mp4",tr("GAD white-box (After)","GAD 白膜（编辑后）"))}</div>`)
  },
  {
    id:"brocade", kind:"video", studioId:"brocade", liveUrl:"studio/ext/app/work.html?i=4&m=dag",
    tab:"Brocade", tabZh:"风过锦帛",
    beforeTag:"Intact →", beforeTagZh:"完整 →", afterTag:"Sliced ←", afterTagZh:"剪开 ←",
    duration:5.12,
    media:{
      dag:{before:"studio/ext/media/dag-ve-brocade-before.mp4",after:"studio/ext/media/dag-ve-brocade-after.mp4",p0:"studio/ext/media/dag-ve-brocade-before.webp",p1:"studio/ext/media/dag-ve-brocade-after.webp"},
      llm:{before:"studio/ext/media/llm-ve-brocade-before.mp4",after:"studio/ext/media/llm-ve-brocade-after.mp4",p0:"studio/ext/media/llm-ve-brocade-before.webp",p1:"studio/ext/media/llm-ve-brocade-after.webp"},
      diffusion:{before:"studio/ext/media/diff-ve-brocade-before.mp4",after:"studio/ext/media/diff-ve-brocade-after.mp4",p0:"studio/ext/media/diff-ve-brocade-before.webp",p1:"studio/ext/media/diff-ve-brocade-after.webp"},
      gad:{before:"studio/ext/media/gad-ve-brocade-before.mp4",after:"studio/ext/media/gad-ve-brocade-after.mp4",p0:"studio/ext/media/gad-ve-brocade-before.webp",p1:"studio/ext/media/gad-ve-brocade-after.webp"}
    },
    badge:m=>({
      dag:{ok:true,en:"✓ Center slit · UV intact",zh:"✓ 中缝剪开 · 仙鹤不变"},
      llm:{ok:true,en:"◐ Cut ← · flat shapes",zh:"◐ 剪开逆风 · 平面色块"},
      diffusion:{ok:false,en:"✗ Wrong cut & wind →",zh:"✗ 错切撕飞（风向反）"},
      gad:{ok:false,en:"✗ Crane & hall drift",zh:"✗ 仙鹤消失 · 古刹漂移"}
    }[m]),
    prompts:()=>promptBlock(tr("Video edit instruction","视频编辑指令"),tr(
      "Slice a clean horizontal cut across the middle of the crimson crane brocade and reverse the breeze leftward while keeping crane embroidery and temple architecture UV-locked.",
      "沿垂挂红锦中段横向剪开清晰裂口并反转左风，露出古刹中庭，同时保持仙鹤刺绣与古刹结构不变。"
    ))+
      resolveMarkup(`<div class="rawLinks">${link("studio/ext/media/guide-ve-brocade-before.mp4",tr("GAD clay cloth (Before)","GAD 白膜（编辑前）"))}${link("studio/ext/media/guide-ve-brocade-after.mp4",tr("GAD clay cloth (After)","GAD 白膜（编辑后）"))}</div>`)
  },
  {
    id:"tank", kind:"video", studioId:"tank", liveUrl:"studio/ext/app/work.html?i=5&m=dag",
    tab:"Glass Tank", tabZh:"半箱海",
    beforeTag:"+18° / 50%", beforeTagZh:"+18° / 50%", afterTag:"-18° / 72%", afterTagZh:"-18° / 72%",
    duration:5.12,
    media:{
      dag:{before:"studio/ext/media/dag-ve-tank-before.mp4",after:"studio/ext/media/dag-ve-tank-after.mp4",p0:"studio/ext/media/dag-ve-tank-before.webp",p1:"studio/ext/media/dag-ve-tank-after.webp"},
      llm:{before:"studio/ext/media/llm-ve-tank-before.mp4",after:"studio/ext/media/llm-ve-tank-after.mp4",p0:"studio/ext/media/llm-ve-tank-before.webp",p1:"studio/ext/media/llm-ve-tank-after.webp"},
      diffusion:{before:"studio/ext/media/diff-ve-tank-before.mp4",after:"studio/ext/media/diff-ve-tank-after.mp4",p0:"studio/ext/media/diff-ve-tank-before.webp",p1:"studio/ext/media/diff-ve-tank-after.webp"},
      gad:{before:"studio/ext/media/gad-ve-tank-before.mp4",after:"studio/ext/media/gad-ve-tank-after.mp4",p0:"studio/ext/media/gad-ve-tank-before.webp",p1:"studio/ext/media/gad-ve-tank-after.webp"}
    },
    badge:m=>({
      dag:{ok:true,en:"✓ -18° · 72% conserved",zh:"✓ -18° · 72% 面积守恒"},
      llm:{ok:true,en:"◐ -18° · flat 2D box",zh:"◐ -18° 正确 · 平面 2D"},
      diffusion:{ok:false,en:"✗ Stuck +18° / 50%",zh:"✗ 仍 +18° / 50%（失效）"},
      gad:{ok:false,en:"✗ Guide dots bleed",zh:"✗ 白膜白点渗入 · 失反光"}
    }[m]),
    prompts:()=>promptBlock(tr("Video edit instruction","视频编辑指令"),tr(
      "Reverse the rectangular optical glass tank from +18° clockwise to -18° counter-clockwise and raise conserved turquoise water volume from 50% to 72%.",
      "将玻璃水箱由顺时针 +18° 反转为逆时针 -18°，并将守恒蓝色水量由 50% 提升至 72%，液面严格水平。"
    ))+
      resolveMarkup(`<div class="rawLinks">${link("studio/ext/media/guide-ve-tank-before.mp4",tr("GAD wireframe (Before)","GAD 白膜（编辑前）"))}${link("studio/ext/media/guide-ve-tank-after.mp4",tr("GAD wireframe (After)","GAD 白膜（编辑后）"))}</div>`)
  }
];

const liveSpecs={
  rose:{
    src:"studio/ext/app/work.html?i=0&m=dag",
    state:{n:13,rot:0},
    sliders:[
      {key:"n",label:"Petals (N)",labelZh:"花瓣数量 (N)",min:5,max:19,step:1,fmt:v=>`${v} (${(360/v).toFixed(1)}°)`},
      {key:"rot",label:"Rotation",labelZh:"旋转角",min:0,max:45,step:1,fmt:v=>`${v}°`}
    ],
    presets:[
      {label:"8",zh:"8 瓣",vals:{n:8,rot:0}},
      {label:"13",zh:"13 瓣",vals:{n:13,rot:0}},
      {label:"17",zh:"17 瓣",vals:{n:17,rot:10}}
    ],
    post:st=>({type:"set",n:st.n,offset:st.rot*Math.PI/180}),
    diff:st=>`// cathedral_rose.js\n<span class="diffDel">- petals = 8;  offset = 0°;</span>\n<span class="diffAdd">+ petals = ${st.n}; offset = ${st.rot}°;</span>`
  },
  cake:{
    src:"studio/ext/app/work.html?i=3&m=dag",
    state:{n:9,gap:13},
    sliders:[
      {key:"n",label:"Slices (N)",labelZh:"切块数 (N)",min:4,max:12,step:1,fmt:v=>`${v} (${(360/v).toFixed(1)}°)`},
      {key:"gap",label:"Gap",labelZh:"分离间隙",min:0,max:60,step:1,fmt:v=>`${v} px`}
    ],
    presets:[
      {label:"6",zh:"6 份",vals:{n:6,gap:13}},
      {label:"9",zh:"9 份",vals:{n:9,gap:13}},
      {label:"11 · Split",zh:"11 份拉开",vals:{n:11,gap:48}}
    ],
    post:st=>({type:"set",n:st.n,gap:st.gap}),
    diff:st=>`// shortcake.js\n<span class="diffDel">- slices = 6;  gap = 13px;</span>\n<span class="diffAdd">+ slices = ${st.n}; gap = ${st.gap}px;</span>`
  },
  prism:{
    src:"studio/ext/app/prism_dag.html?angle=-14&clean",
    state:{angle:-14},
    sliders:[
      {key:"angle",label:"Prism angle (α)",labelZh:"棱镜旋角 (α)",min:-36,max:12,step:0.5,fmt:v=>`${(+v).toFixed(1)}°`}
    ],
    presets:[
      {label:"0° Refract",zh:"0° 色散",vals:{angle:0}},
      {label:"-14° Split",zh:"-14° 分裂",vals:{angle:-14}},
      {label:"-30° TIR",zh:"-30° 全反射",vals:{angle:-30}}
    ],
    post:st=>({type:"set",angle:st.angle}),
    diff:st=>{
      const a=+st.angle;
      const note=a>-10.5?"refract 48 λ":a>-15.8?"warm → · cool ↓":"100% TIR ↓";
      return `// prism_optics.js (SF10)\n<span class="diffDel">- angle = 0.0°;   // rainbow</span>\n<span class="diffAdd">+ angle = ${a.toFixed(1)}°; // ${note}</span>`;
    }
  },
  "night-market":{
    src:"studio/field/night-market-drawers/dag/index.html",
    directOnly:true,
    directNote:"Orbit 3D cabinet, pull drawers, and edit sign text directly on canvas.",
    directNoteZh:"直接拖拽 3D 环视、推拉木抽屉并改写招牌文字。",
    state:{},sliders:[],presets:[],
    diff:()=>`// night_market_3d.js\n<span class="diffDel">- drawer[1].sign = "TEA";</span>\n<span class="diffAdd">+ drawer[1].sign = "BUN";</span>`
  },
  blackhole:{
    src:"studio/ext/app/showcase.html?i=18&m=dag",
    state:{spin:0.998,tilt:64},
    sliders:[
      {key:"spin",label:"Kerr spin (a)",labelZh:"自旋 (a)",min:0,max:0.998,step:0.002,fmt:v=>`${(+v).toFixed(3)}`},
      {key:"tilt",label:"Camera tilt",labelZh:"观测倾角",min:-68,max:68,step:1,fmt:v=>`${v}°`}
    ],
    presets:[
      {label:"6° Eq",zh:"6° 赤道",vals:{spin:0.75,tilt:6}},
      {label:"64° Polar",zh:"64° 极轴",vals:{spin:0.998,tilt:64}}
    ],
    actions:[{label:"✦ Launch star",zh:"✦ 发射恒星",msg:{type:"set",launch:true}}],
    post:st=>({type:"set",spin:st.spin,tilt:st.tilt*Math.PI/180}),
    diff:st=>`// kerr_geodesic.frag\n<span class="diffDel">- spin = 0.750; tilt = 6°;</span>\n<span class="diffAdd">+ spin = ${(+st.spin).toFixed(3)}; tilt = ${st.tilt}°;</span>`
  },
  brocade:{
    src:"studio/ext/app/work.html?i=4&m=dag",
    state:{wind:-1.65},
    sliders:[
      {key:"wind",label:"Wind",labelZh:"风向风速",min:-2.2,max:2.2,step:0.05,fmt:v=>`${(+v)>=0?"→":"←"} ${Math.abs(+v).toFixed(2)}`}
    ],
    presets:[
      {label:"→ +1.15",zh:"右吹 +1.15",vals:{wind:1.15}},
      {label:"← -1.65",zh:"左吹 -1.65",vals:{wind:-1.65}}
    ],
    actions:[
      {label:"✂ Slice",zh:"✂ 剪开",msg:{type:"go",i:0}},
      {label:"↺ Reset",zh:"↺ 复原",msg:{type:"go",i:-1}}
    ],
    post:st=>({type:"set",wind:st.wind}),
    diff:st=>`// tearable_brocade.js\n<span class="diffDel">- wind = +1.15 →; intact;</span>\n<span class="diffAdd">+ wind = ${(+st.wind).toFixed(2)} ${(+st.wind)>=0?"→":"←"};</span>`
  },
  tank:{
    src:"studio/ext/app/work.html?i=5&m=dag",
    state:{tilt:-18,fill:72},
    sliders:[
      {key:"tilt",label:"Tilt angle",labelZh:"水箱倾角",min:-21,max:21,step:1,fmt:v=>`${(+v)>0?"+":""}${v}°`},
      {key:"fill",label:"Volume",labelZh:"守恒水量",min:30,max:80,step:1,fmt:v=>`${v}%`}
    ],
    presets:[
      {label:"+18° / 50%",zh:"+18° / 50%",vals:{tilt:18,fill:50}},
      {label:"0° / 50%",zh:"0° 水平",vals:{tilt:0,fill:50}},
      {label:"-18° / 72%",zh:"-18° / 72%",vals:{tilt:-18,fill:72}}
    ],
    post:st=>({type:"set",angle:st.tilt*Math.PI/180,fill:st.fill/100}),
    diff:st=>`// conserved_tank.js\n<span class="diffDel">- tilt = +18°; fill = 50%;</span>\n<span class="diffAdd">+ tilt = ${(+st.tilt)>0?"+":""}${st.tilt}°; fill = ${st.fill}%;</span>`
  }
};

let activeEditIdx=0,activeEMode="compare",activePoint=0,dragging=null,sweeping=false,sweepFrame=0,sweepAt=0,sweepX=50,sweepDir=1;
let cells=[],wipes=[],loupes=[],loupeCanvas=null;
let motionRate=1,motionUserPaused=false,motionVideos=[],motionLoadGen=0;

function currentX(){return parseFloat(ink.style.getPropertyValue("--x"))||50}
function setX(x){
  x=Math.round(Math.max(0,Math.min(100,x))*10)/10;
  ink.style.setProperty("--x",`${x}%`);
  reveal.value=Math.round(x);
}
function drawLoupeRays(cell,u,v,vfW,vfH,wipe,loupe){
  const svg=cell.querySelector(".loupeRays");
  if(!svg||!wipe||!loupe)return;
  const W=wipe.clientWidth,H=wipe.clientHeight;
  const lx1=3,lx2=W-3,ly1=loupe.offsetTop+1;
  if(!W||!H||ly1<=0)return;
  const vx1=Math.max(1,Math.min(W-1,u/100*W-vfW/2));
  const vx2=Math.max(1,Math.min(W-1,u/100*W+vfW/2));
  const vy2=Math.max(1,Math.min(H,v/100*H+vfH/2));
  /* Intersection with the bottom edge of .wipe (y = H) so rays switch cleanly
     from high-contrast light-on-photo inside .wipe to dark/terracotta across the white paper gap. */
  const t=(ly1>vy2)?Math.min(1,Math.max(0,(H-vy2)/(ly1-vy2))):1;
  const mx1=vx1+(lx1-vx1)*t, mx2=vx2+(lx2-vx2)*t;
  const f=n=>n.toFixed(1);
  svg.setAttribute("viewBox",`0 0 ${W} ${ly1+4}`);
  svg.style.height=`${ly1+4}px`;
  svg.innerHTML=`<polygon class="rayCone" points="${f(vx1)},${f(vy2)} ${f(vx2)},${f(vy2)} ${f(lx2)},${f(ly1)} ${f(lx1)},${f(ly1)}"/>`+
    `<line class="rayCasing" x1="${f(vx1)}" y1="${f(vy2)}" x2="${f(mx1)}" y2="${f(H)}"/>`+
    `<line class="rayCasing" x1="${f(vx2)}" y1="${f(vy2)}" x2="${f(mx2)}" y2="${f(H)}"/>`+
    `<line class="rayLine" x1="${f(vx1)}" y1="${f(vy2)}" x2="${f(mx1)}" y2="${f(H)}"/>`+
    `<line class="rayLine" x1="${f(vx2)}" y1="${f(vy2)}" x2="${f(mx2)}" y2="${f(H)}"/>`+
    `<line class="rayGap" x1="${f(mx1)}" y1="${f(H)}" x2="${f(lx1)}" y2="${f(ly1)}"/>`+
    `<line class="rayGap" x1="${f(mx2)}" y1="${f(H)}" x2="${f(lx2)}" y2="${f(ly1)}"/>`+
    `<circle class="rayDot" cx="${f(vx1)}" cy="${f(vy2)}" r="2.2"/>`+
    `<circle class="rayDot" cx="${f(vx2)}" cy="${f(vy2)}" r="2.2"/>`;
}
let rayRaf=0;
function applyPoint(i,animate=false){
  const c=editCases[activeEditIdx];
  if(c.kind!=="image"||!loupes.length||!loupeCanvas)return;
  const spec=c.points[i]||c.points[0];
  if(!spec)return;
  const lw=loupes[0].clientWidth,lh=loupes[0].clientHeight;
  const cw=loupeCanvas.offsetWidth,ch=loupeCanvas.offsetHeight;
  if(!lw||!cw)return;
  const vfW=lw/ZOOM,vfH=lh/ZOOM;
  const umin=50/ZOOM,vmin=100*lh/(2*ch);
  ink.style.setProperty("--vf-w",`${vfW.toFixed(2)}px`);
  ink.style.setProperty("--vf-h",`${vfH.toFixed(2)}px`);
  const targets=[];
  for(let idx=0;idx<cells.length;idx++){
    const cell=cells[idx];
    const [rawU,rawV]=spec.at[cell.dataset.arm];
    const u=Math.max(umin,Math.min(100-umin,rawU));
    const v=Math.max(vmin,Math.min(100-vmin,rawV));
    const prevU=parseFloat(cell.style.getPropertyValue("--u"));
    const prevV=parseFloat(cell.style.getPropertyValue("--v"));
    cell.style.setProperty("--u",u.toFixed(2));
    cell.style.setProperty("--v",v.toFixed(2));
    cell.style.setProperty("--zoom-x",`${(lw/2-u/100*cw).toFixed(2)}px`);
    cell.style.setProperty("--zoom-y",`${(lh/2-v/100*ch).toFixed(2)}px`);
    targets.push({cell,wipe:wipes[idx],loupe:loupes[idx],
      u0:Number.isFinite(prevU)?prevU:u,v0:Number.isFinite(prevV)?prevV:v,u,v});
  }
  cancelAnimationFrame(rayRaf);
  if(animate&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    const t0=performance.now(),dur=240;
    const step=now=>{
      const p=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-p,3);
      for(const t of targets)drawLoupeRays(t.cell,t.u0+(t.u-t.u0)*e,t.v0+(t.v-t.v0)*e,vfW,vfH,t.wipe,t.loupe);
      if(p<1)rayRaf=requestAnimationFrame(step);
    };
    rayRaf=requestAnimationFrame(step);
  }else{
    for(const t of targets)drawLoupeRays(t.cell,t.u,t.v,vfW,vfH,t.wipe,t.loupe);
  }
}
function choosePoint(i){
  activePoint=i;
  [...pointGroup.querySelectorAll("[data-point]")].forEach((b,j)=>b.setAttribute("aria-pressed",j===i));
  applyPoint(i,true);
}
function stopSweep(){
  if(!sweeping)return;
  sweeping=false;cancelAnimationFrame(sweepFrame);
  sweep.setAttribute("aria-pressed","false");sweep.textContent="▷";
}
function sweepStep(now){
  if(!sweeping)return;
  if(sweepAt){
    sweepX+=(now-sweepAt)/3600*80*sweepDir;
    if(sweepX>90){sweepX=180-sweepX;sweepDir=-1}
    if(sweepX<10){sweepX=20-sweepX;sweepDir=1}
    setX(sweepX);
  }
  sweepAt=now;
  sweepFrame=requestAnimationFrame(sweepStep);
}
sweep.onclick=()=>{
  if(sweeping){stopSweep();return}
  sweeping=true;sweepX=currentX();sweepDir=1;sweepAt=0;
  sweep.setAttribute("aria-pressed","true");sweep.textContent="❚❚";
  sweepFrame=requestAnimationFrame(sweepStep);
};
reveal.oninput=e=>{stopSweep();setX(+e.target.value)};
const localX=(e,wipe)=>{const r=wipe.getBoundingClientRect();return (e.clientX-r.left)/r.width*100};

function updateTime(t){
  const maxD=Number($("seek").max)||5.12;
  const clamped=Math.max(0,Math.min(maxD,Number(t)||0));
  $("stamp").textContent=clamped.toFixed(2)+" s";
  $("seek").value=clamped;
}
function visibleMotionVideos(){
  const vm=activeEMode==="after"?"after":"both";
  return motionVideos.filter(v=>vm==="both"||v.dataset.phase===vm);
}
function syncPlayBtn(){
  const vis=visibleMotionVideos();
  const playing=vis.some(v=>!v.paused&&!v.ended);
  $("both").textContent=playing?tr("❚❚ Pause","❚❚ 暂停"):tr("▶ Play","▶ 播放");
}
function pauseAllVideos(userIntent=false){
  if(userIntent)motionUserPaused=true;
  motionVideos.forEach(v=>v.pause());
  syncPlayBtn();
}
function setAllTime(t){
  const maxD=Number($("seek").max)||5.12;
  const target=Math.max(0,Math.min(maxD,Number(t)||0));
  motionVideos.forEach(v=>{
    const apply=()=>{try{v.currentTime=Math.min(target,Math.max(0,(v.duration||maxD)-0.04));}catch{}};
    if(v.readyState>=1)apply();
    else v.addEventListener("loadedmetadata",apply,{once:true});
  });
  updateTime(target);
}
async function playAllVideos(fromUser=false){
  if(fromUser)motionUserPaused=false;
  if(editCases[activeEditIdx].kind!=="video"||activeEMode==="live")return;
  const vis=visibleMotionVideos();
  if(!vis.length)return;
  const master=vis[0];
  const t=master.readyState>=1?master.currentTime:0;
  motionVideos.forEach(v=>{
    v.playbackRate=motionRate;
    if(!vis.includes(v)){v.pause();return;}
    if(v!==master&&v.readyState>=1&&Math.abs(v.currentTime-t)>0.12){
      try{v.currentTime=Math.min(t,Math.max(0,(v.duration||5.12)-0.04));}catch{}
    }
  });
  try{
    await Promise.all(vis.map(v=>v.play().catch(()=>{})));
    syncPlayBtn();
  }catch{
    pauseAllVideos(false);
  }
}
$("seek").oninput=e=>{pauseAllVideos(true);setAllTime(+e.target.value);};
$("both").onclick=()=>{
  const vis=visibleMotionVideos();
  if(vis.some(v=>!v.paused))pauseAllVideos(true);
  else playAllVideos(true);
};
if(slowMo){
  slowMo.onclick=()=>{
    motionRate=motionRate===1?0.5:1;
    slowMo.textContent=motionRate===1?"1×":"0.5×";
    slowMo.setAttribute("aria-pressed",motionRate!==1);
    motionVideos.forEach(v=>{v.playbackRate=motionRate;});
  };
}

function createInlineLive(host){
  let activeKey=null,frame=null,hud=null,controls=null,diffCode=null,diffLabel=null,zeroBadge=null,lastReading="";
  function formatReading(raw){
    if(!raw)return "";
    if(window.I18N?.isZh()||!/[\u4e00-\u9fff]/.test(raw))return raw;
    return raw
      .replace(/个主瓣/g," petals").replace(/\/ 瓣/g,"/ petal")
      .replace(/块/g," slices").replace(/颗草莓/g," berries")
      .replace(/条连接/g," links").replace(/截面占比\s*/g,"Fill ")
      .replace(/倾角\s*/g,"Tilt ").replace(/自旋\s*/g,"Spin ")
      .replace(/在轨恒星\s*/g,"Stars ")
      .replace(/次碰撞/g," hits").replace(/红壶距心\s*/g,"Dist ")
      .replace(/个波源/g," ripples").replace(/秒针运行中/g,"Ticking")
      .replace(/\s*·\s*/g," · ").trim();
  }
  function buildDom(){
    if(frame)return;
    host.innerHTML=`<div class="liveEditGrid">
      <div class="liveStageCol">
        <div class="liveStageWrap"><iframe title="Live interactive DAG program" loading="lazy"></iframe><div class="liveHud"></div></div>
      </div>
      <aside class="liveInspector">
        <div class="liveControls"></div>
        <div class="liveDiffBox">
          <div class="liveDiffHead"><span class="lDiffLbl"></span><span class="liveZeroBadge"></span></div>
          <pre class="liveDiffCode"></pre>
        </div>
      </aside>
    </div>`;
    frame=host.querySelector("iframe");
    hud=host.querySelector(".liveHud");
    controls=host.querySelector(".liveControls");
    diffLabel=host.querySelector(".lDiffLbl");
    zeroBadge=host.querySelector(".liveZeroBadge");
    diffCode=host.querySelector(".liveDiffCode");
    frame.addEventListener("load",()=>setTimeout(pushState,120));
    window.addEventListener("message",e=>{
      if(frame&&e.source===frame.contentWindow&&e.data){
        if(e.data.ready)pushState();
        if(e.data.reading&&hud){lastReading=e.data.reading;hud.textContent=formatReading(lastReading);}
      }
    });
  }
  function pushState(){
    const c=liveSpecs[activeKey];
    if(!c||!c.post||!frame||!frame.contentWindow)return;
    try{frame.contentWindow.postMessage(c.post(c.state),"*");}catch{}
  }
  function updateInspector(){
    const c=liveSpecs[activeKey];
    if(!c||!diffCode)return;
    diffCode.innerHTML=c.diff(c.state);
    controls.querySelectorAll(".liveParam").forEach((wrap,idx)=>{
      const s=c.sliders[idx];
      if(!s)return;
      const inp=wrap.querySelector("input"),out=wrap.querySelector("output");
      if(inp)inp.value=c.state[s.key];
      if(out)out.textContent=s.fmt(c.state[s.key]);
    });
    controls.querySelectorAll("[data-preset]").forEach((btn,idx)=>{
      const p=c.presets[idx];
      const match=p&&Object.entries(p.vals).every(([k,v])=>Math.abs((+c.state[k])-(+v))<1e-3);
      btn.setAttribute("aria-pressed",!!match);
    });
  }
  function mount(key,reload=true){
    const c=liveSpecs[key];
    if(!c)return;
    buildDom();
    const changed=activeKey!==key;
    activeKey=key;
    diffLabel.textContent=tr("Code diff","参数 Diff");
    zeroBadge.textContent=tr("0 API · 60 fps","0 重绘 · 60 fps");
    if(reload||changed||!frame.getAttribute("src")){
      lastReading="";
      hud.textContent="";
      frame.src=asset(c.src);
    }else if(lastReading&&hud){
      hud.textContent=formatReading(lastReading);
    }
    if(c.directOnly){
      controls.innerHTML=`<p class="liveDirectNote">${tr(c.directNote,c.directNoteZh)}</p>`;
    }else{
      const slidersHtml=c.sliders.map(s=>`<div class="liveParam">
        <div class="liveParamHead"><label>${tr(s.label,s.labelZh)}</label><output>${s.fmt(c.state[s.key])}</output></div>
        <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${c.state[s.key]}" data-key="${s.key}">
      </div>`).join("");
      const acts=c.actions||[];
      const presetsHtml=(c.presets.length||acts.length)?`<div class="livePresets">${c.presets.map((p,i)=>`<button type="button" data-preset="${i}">${tr(p.label,p.zh)}</button>`).join("")}${acts.map((a,i)=>`<button type="button" class="liveActionBtn" data-act="${i}">${tr(a.label,a.zh)}</button>`).join("")}</div>`:"";
      controls.innerHTML=slidersHtml+presetsHtml;
      controls.querySelectorAll("input[type=range]").forEach(inp=>{
        inp.oninput=()=>{c.state[inp.dataset.key]=+inp.value;updateInspector();pushState();};
      });
      controls.querySelectorAll("[data-preset]").forEach((btn,i)=>{
        btn.onclick=()=>{Object.assign(c.state,c.presets[i].vals);updateInspector();pushState();};
      });
      controls.querySelectorAll("[data-act]").forEach((btn,i)=>{
        btn.onclick=()=>{try{frame.contentWindow.postMessage(acts[i].msg,"*");}catch{}};
      });
    }
    updateInspector();
  }
  return {mount,refreshCopy(){if(activeKey)mount(activeKey,false);}};
}

const editLiveEl=$("editLive"),editWorkbench=createInlineLive(editLiveEl);

function updateModeButtons(){
  const c=editCases[activeEditIdx],isVid=c.kind==="video";
  const btnCmp=editMode.querySelector('[data-emode="compare"]');
  const btnAft=editMode.querySelector('[data-emode="after"]');
  const btnLiv=editMode.querySelector('[data-emode="live"]');
  btnAft.hidden=!isVid;
  btnCmp.textContent=isVid?tr("2×4 Compare","2×4 同屏"):tr("4-Way Compare","四方法对比");
  btnAft.textContent=tr("1×4 After","仅编辑后");
  btnLiv.textContent=tr("✦ Live (60 fps)","✦ 实时交互 (60 fps)");
  [btnCmp,btnAft,btnLiv].forEach(b=>b.setAttribute("aria-pressed",b.dataset.emode===activeEMode));
}

function setEditMode(mode){
  const c=editCases[activeEditIdx];
  if(c.kind==="image"&&mode==="after")mode="compare";
  activeEMode=mode;
  ink.dataset.mode=mode==="live"?"live":"compare";
  if(c.kind==="video"){
    videoQuad.dataset.vmode=mode==="after"?"after":"both";
  }
  updateModeButtons();
  if(mode==="live"){
    stopSweep();
    pauseAllVideos(false);
    editLiveEl.hidden=false;
    editWorkbench.mount(c.id,true);
  }else{
    editLiveEl.hidden=true;
    if(c.kind==="image")requestAnimationFrame(()=>applyPoint(activePoint));
    else if(!motionUserPaused)playAllVideos(false);
  }
  const outLabel=$("editOutLabel");
  if(outLabel)outLabel.textContent=mode==="live"
    ?tr("Live interactive DAG","实时交互 DAG")
    :tr("Four-way comparison","四路编辑对照");
  requestAnimationFrame(()=>drawEditLink(false));
}
[...editMode.querySelectorAll("button")].forEach(b=>{b.onclick=()=>setEditMode(b.dataset.emode);});

function renderEditCase(idx,reloadMedia=true){
  activeEditIdx=idx;
  const c=editCases[idx],isVid=c.kind==="video";
  [...editTabs.querySelectorAll("button")].forEach((b,i)=>b.setAttribute("aria-pressed",i===idx));
  ink.dataset.kind=c.kind;
  if(!isVid&&activeEMode==="after")activeEMode="compare";
  ink.dataset.mode=activeEMode==="live"?"live":"compare";
  updateModeButtons();

  let linksHtml="";
  if(c.liveUrl)linksHtml+=link(c.liveUrl,tr("Full screen","全屏体验"));
  if(c.studioId)linksHtml+=`<button type="button" data-studio="${c.studioId}">${tr("Studio","详情弹窗")}</button>`;
  $("editLinks").innerHTML=resolveMarkup(linksHtml);

  renderEditFlow(c,false);
  if(!isVid){
    pauseAllVideos(false);
    videoQuad.hidden=true;
    $("motionTransport").hidden=true;
    quad.hidden=false;
    if(reloadMedia)activePoint=0;
    stopSweep();
    ink.style.setProperty("--ratio",c.ratio);
    ink.dataset.fit=c.fit;
    $("inkBeforeLabel").textContent=tr(c.beforeTag,c.beforeTagZh);
    $("inkAfterLabel").textContent=tr(c.afterTag,c.afterTagZh);
    if(reloadMedia){
      quad.innerHTML=resolveMarkup(editArms.map(m=>{
        const [before,after]=c.paths[m],ours=m==="dag",b=c.badge(m);
        return `<div class="wipeCell" data-arm="${m}"${ours?" data-ours":""}>
          <div class="wipe" data-arm="${m}">
            <img alt="${methods[m]} original" src="${before}" loading="lazy">
            <img class="after" alt="${methods[m]} edited" src="${after}" loading="lazy">
            <div class="handle"><span>↔</span></div>
            <div class="viewfinder" aria-hidden="true"></div>
          </div>
          <div class="loupeBridge" aria-hidden="true"></div>
          <div class="loupe" data-arm="${m}" aria-label="${methods[m]} magnified comparison">
            <div class="loupeLayer"><div class="loupeCanvas"><img alt="" src="${before}" loading="lazy"></div></div>
            <div class="loupeLayer loupeAfter"><div class="loupeCanvas"><img alt="" src="${after}" loading="lazy"></div></div>
            <div class="loupeSplit"></div>
            <span class="loupeZoom">${LOUPE_ICON}${ZOOM}×<b> ${tr("Zoom","放大")}</b></span>
          </div>
          <svg class="loupeRays" aria-hidden="true"></svg>
          <div class="wipeLabel"><b>${methName(m)}${ours?oursTag:""}</b>
            <small class="drift ${b.ok?"ok":"fail"}">${tr(b.en,b.zh)}</small></div>
        </div>`;
      }).join(""));
      cells=[...quad.querySelectorAll(".wipeCell")];
      wipes=[...quad.querySelectorAll(".wipe")];
      loupes=[...quad.querySelectorAll(".loupe")];
      loupeCanvas=quad.querySelector(".loupeCanvas");
      for(const wipe of wipes){
        wipe.addEventListener("pointerdown",e=>{dragging={id:e.pointerId,wipe};wipe.setPointerCapture(e.pointerId);stopSweep();setX(localX(e,wipe));});
        wipe.addEventListener("pointermove",e=>{if(dragging&&dragging.wipe===wipe&&e.pointerId===dragging.id){stopSweep();setX(localX(e,wipe));}});
        wipe.addEventListener("pointerup",e=>{if(dragging&&e.pointerId===dragging.id)dragging=null});
        wipe.addEventListener("pointercancel",()=>{dragging=null});
      }
      pointGroup.innerHTML=c.points.map((p,i)=>`<button type="button" data-point="${i}" aria-pressed="${i===0}">${tr(p.label,p.zh)}</button>`).join("");
      [...pointGroup.querySelectorAll("[data-point]")].forEach(b=>b.onclick=()=>choosePoint(+b.dataset.point));
      setX(50);
    }else{
      cells.forEach(cell=>{
        const m=cell.dataset.arm,ours=m==="dag",b=c.badge(m);
        cell.querySelector(".wipeLabel b").innerHTML=`${methName(m)}${ours?oursTag:""}`;
        const lz=cell.querySelector(".loupeZoom b");
        if(lz)lz.textContent=` ${tr("Zoom","放大")}`;
        const d=cell.querySelector(".drift");
        d.className=`drift ${b.ok?"ok":"fail"}`;
        d.textContent=tr(b.en,b.zh);
      });
      [...pointGroup.querySelectorAll("[data-point]")].forEach((b,i)=>{b.textContent=tr(c.points[i].label,c.points[i].zh)});
    }
    if(activeEMode==="live"){editLiveEl.hidden=false;editWorkbench.mount(c.id,reloadMedia);}
    else{editLiveEl.hidden=true;requestAnimationFrame(()=>applyPoint(activePoint));}
  }else{
    stopSweep();
    quad.hidden=true;
    videoQuad.hidden=false;
    $("motionTransport").hidden=false;
    $("seek").max=c.duration;
    videoQuad.dataset.vmode=activeEMode==="after"?"after":"both";
    if(reloadMedia){
      const gen=++motionLoadGen;
      pauseAllVideos(false);
      videoQuad.innerHTML=resolveMarkup(editArms.map(m=>{
        const pair=c.media[m],ours=m==="dag",b=c.badge(m);
        return `<div class="vCell" data-arm="${m}"${ours?" data-ours":""}>
          <div class="vSlot" data-phase="before">
            <video data-arm="${m}" data-phase="before" playsinline muted loop preload="auto" poster="${pair.p0}" src="${pair.before}"></video>
            <span class="vTag">${tr(c.beforeTag,c.beforeTagZh)}</span>
          </div>
          <div class="vSlot" data-phase="after">
            <video data-arm="${m}" data-phase="after" playsinline muted loop preload="auto" poster="${pair.p1}" src="${pair.after}"></video>
            <span class="vTag">${tr(c.afterTag,c.afterTagZh)}</span>
          </div>
          <div class="wipeLabel"><b>${methName(m)}${ours?oursTag:""}</b>
            <small class="drift ${b.ok?"ok":"fail"}">${tr(b.en,b.zh)}</small></div>
        </div>`;
      }).join(""));
      motionVideos=[...videoQuad.querySelectorAll("video")];
      motionVideos.forEach(v=>{
        v.playbackRate=motionRate;
        v.onclick=()=>{const vis=visibleMotionVideos();if(vis.some(x=>!x.paused))pauseAllVideos(true);else playAllVideos(true);};
      });
      const master=motionVideos[0];
      if(master){
        master.ontimeupdate=()=>{
          if(!master.paused){
            updateTime(master.currentTime);
            for(const v of visibleMotionVideos()){
              if(v!==master&&v.readyState>=1&&Math.abs(v.currentTime-master.currentTime)>0.16){
                try{v.currentTime=Math.min(master.currentTime,Math.max(0,(v.duration||c.duration)-0.04));}catch{}
              }
            }
          }
        };
        master.addEventListener("play",syncPlayBtn);
        master.addEventListener("pause",syncPlayBtn);
      }
      updateTime(0);
      Promise.all(motionVideos.map(v=>new Promise(res=>{
        if(v.readyState>=2)return res();
        const done=()=>{v.removeEventListener("loadeddata",done);v.removeEventListener("error",done);res();};
        v.addEventListener("loadeddata",done,{once:true});
        v.addEventListener("error",done,{once:true});
        setTimeout(done,2500);
      }))).then(()=>{
        if(gen!==motionLoadGen)return;
        if(!motionUserPaused&&activeEMode!=="live")playAllVideos(false);
      });
    }else{
      videoQuad.querySelectorAll(".vCell").forEach(cell=>{
        const m=cell.dataset.arm,ours=m==="dag",b=c.badge(m);
        cell.querySelector('[data-phase="before"] .vTag').textContent=tr(c.beforeTag,c.beforeTagZh);
        cell.querySelector('[data-phase="after"] .vTag').textContent=tr(c.afterTag,c.afterTagZh);
        cell.querySelector(".wipeLabel b").innerHTML=`${methName(m)}${ours?oursTag:""}`;
        const d=cell.querySelector(".drift");
        d.className=`drift ${b.ok?"ok":"fail"}`;
        d.textContent=tr(b.en,b.zh);
      });
    }
    if(activeEMode==="live"){editLiveEl.hidden=false;editWorkbench.mount(c.id,reloadMedia);}
    else editLiveEl.hidden=true;
    syncPlayBtn();
  }
  requestAnimationFrame(()=>syncEditLink(reloadMedia));
}

let editFlowTimer=0;
function editPromptSummary(c){
  return ({
    rose:[tr("8 → 13 petals","8 瓣 → 13 瓣"),tr("Keep cathedral stone fixed","保持石墙拱肋不变")],
    cake:[tr("6 → 9 slices","6 份 → 9 份"),tr("Keep linen & plate fixed","保持桌布与瓷盘不变")],
    prism:[tr("Rotate prism -14°","棱镜逆旋 -14°"),tr("Re-solve Snell + TIR","按斯涅尔定律重算全反射")],
    "night-market":[tr("Sign TEA → BUN","招牌 TEA → BUN"),tr("Keep lanterns & stalls fixed","保持灯笼与摊位不变")],
    blackhole:[tr("6° → 64° + 2 stars","6°→64° + 投入双星"),tr("Spin a = 0.998 Kerr","克尔自旋 a = 0.998")],
    brocade:[tr("Slice center · wind ←","中缝剪开 · 反转左风"),tr("Preserve crane & temple","保持仙鹤与古刹不变")],
    tank:[tr("+18° → -18° · 72% vol","倾角反转 · 72% 水量"),tr("Conserve fluid area","水体面积严格守恒")]
  })[c.id]||[tr(c.afterTag,c.afterTagZh),tr("Edit target only","仅改目标参数")];
}
function renderEditFlow(c,animate=false){
  if(!editFlow)return;
  const spec=liveSpecs[c.id];
  const beforeImg=c.kind==="image"?c.paths.dag[0]:c.media.dag.p0;
  const [pMain,pSub]=editPromptSummary(c);
  const diffHtml=spec?spec.diff(spec.state):"";
  const outLabel=$("editOutLabel");
  if(outLabel)outLabel.textContent=activeEMode==="live"
    ?tr("Live interactive DAG · adjust parameters directly","实时交互 DAG · 直接拖动参数实机重绘")
    :tr("Four-way comparison","四路编辑对照");
  editFlow.innerHTML=resolveMarkup(`
    <div class="legend dreamerLegend">
      <span class="legendLabel"><b>01</b> ${tr("Edit the code, keep the rest","只改代码参数，其余原封不动")}</span>
      <span class="dreamerMeta">
        <span class="dreamerStep">${tr("1-line patch","单行补丁")}</span>
        <button type="button" class="dreamerReplay" id="editFlowReplay" aria-label="${tr("Replay visual editing flow","重播视觉编辑流程")}">${tr("↻ Replay","↻ 重播")}</button>
      </span>
    </div>
    <div class="editFlowRow">
      <button type="button" class="editFlowBefore" id="editFlowBeforeBtn" title="${tr("Jump to Before state","查看编辑前状态")}">
        <img src="${beforeImg}" alt="${tr("Original DAG render","DAG 原始输出")}">
        <span>01 · ${tr(c.beforeTag,c.beforeTagZh)}</span>
      </button>
      <span class="editFlowArrow" aria-hidden="true">+</span>
      <div class="editPromptWrap" id="editPromptWrap">
        <button type="button" class="editPromptChip" id="editPromptBtn" aria-expanded="false" aria-controls="editPromptPopover" aria-label="${tr("Hover or click to inspect full prompt and metrics","悬停或点击查看完整提示词与实测指标")}">
          <span class="editPromptMark">${EDIT_ICON}</span>
          <div class="editPromptText">
            <strong>${html(pMain)}</strong>
            <small>${html(pSub)}</small>
          </div>
          <span class="editPromptCue" aria-hidden="true">${tr("Prompt","提示词")}</span>
        </button>
        <div class="editPromptPopover" id="editPromptPopover" role="region" aria-label="${tr("Full prompt, metrics and guides","完整提示词、指标与引导图")}">
          <div class="editPopoverHead">
            <span>${tr("Prompt & metrics","完整提示词与实测")}</span>
            <small>${html(tr(c.tab,c.tabZh))}</small>
          </div>
          <div class="editPopoverBody" id="editPrompts">${c.prompts()}</div>
        </div>
      </div>
      <span class="editFlowArrow" aria-hidden="true">→</span>
      <button type="button" class="editDiffCard" id="editDiffCard" title="${tr("Open live 60 fps parameter editor","打开 60 fps 实时参数编辑")}">
        <pre>${diffHtml}</pre>
        <span class="editDiffPill">${tr("01 · Patch","01 · 补丁")}</span>
        <span class="editDiffDrift">${tr("0% bg change","背景 0% 变动")}</span>
      </button>
    </div>
    <div class="editBridge" id="editBridge">
      <div class="realizerBadge" id="editRealizerBadge" aria-label="OpenAI GPT-6.3 Astra code editor">
        <span class="realizerMark">${OPENAI_ICON}</span>
        <div class="realizerBadgeText">
          <strong>GPT-6.3 Astra</strong>
          <small>${tr("OpenAI · Code Patch & Render","OpenAI · 代码编辑与实时重绘")}</small>
        </div>
      </div>
    </div>`);
  const beforeBtn=$("editFlowBeforeBtn");
  if(beforeBtn)beforeBtn.onclick=()=>{
    if(activeEMode==="live")setEditMode("compare");
    if(c.kind==="image"){stopSweep();setX(0);}else seekMotion(0);
  };
  const promptWrap=$("editPromptWrap"), promptBtn=$("editPromptBtn");
  if(promptWrap&&promptBtn){
    promptBtn.onclick=e=>{
      e.stopPropagation();
      const open=promptWrap.classList.toggle("is-open");
      promptBtn.setAttribute("aria-expanded",String(open));
    };
  }
  const diffBtn=$("editDiffCard");
  if(diffBtn)diffBtn.onclick=()=>setEditMode(activeEMode==="live"?"compare":"live");
  const repBtn=$("editFlowReplay");
  if(repBtn)repBtn.onclick=()=>runEditFlowChoreo();
  if(animate)runEditFlowChoreo();
}
function drawEditLink(prepareDraw=false){
  if(!editPickLink||!editFlow)return;
  const badge=$("editRealizerBadge"), bridge=$("editBridge"), win=$("editDiffCard");
  if(window.innerWidth<=600||!badge||!bridge||!win){
    editPickLink.innerHTML="";
    if(badge)badge.style.left="";
    return;
  }
  const target=activeEMode==="live"
    ?editLiveEl.querySelector(".liveStageWrap")
    :(editCases[activeEditIdx].kind==="image"?quad.querySelector('.wipeCell[data-arm="dag"]'):videoQuad.querySelector('.vCell[data-arm="dag"]'));
  if(!target){editPickLink.innerHTML="";return;}
  const rb=ink.getBoundingClientRect(), db=target.getBoundingClientRect(), wb=win.getBoundingClientRect(), brb=bridge.getBoundingClientRect();
  if(!rb.width||!db.width||!wb.width||!brb.width){editPickLink.innerHTML="";return;}
  const bb=badge.getBoundingClientRect(), bw=bb.width, bh=bb.height;
  const x1=wb.left+wb.width/2-rb.left;
  const y1=wb.bottom-rb.top+5;
  const x2=db.left+db.width/2-rb.left;
  const y2=db.top-rb.top-10;
  const yMid=brb.top+brb.height/2-rb.top;
  const cxRoot=Math.max(bw/2+8,Math.min(rb.width-bw/2-8,(x1+x2)/2));
  badge.style.left=`${(cxRoot-(brb.left-rb.left)).toFixed(1)}px`;
  let dIn, arrowIn, dOut, arrowOut;
  if(Math.abs(x1-x2)>=bw+44){
    const dir=x2<x1?-1:1;
    const ex=cxRoot-dir*(bw/2+5);
    const ox=cxRoot+dir*(bw/2+4);
    const r1=Math.max(0,Math.min(8,Math.abs(ex-x1)/2,yMid-y1-2));
    dIn=`M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x1.toFixed(1)} ${(yMid-r1).toFixed(1)} Q ${x1.toFixed(1)} ${yMid.toFixed(1)} ${(x1+dir*r1).toFixed(1)} ${yMid.toFixed(1)} L ${ex.toFixed(1)} ${yMid.toFixed(1)}`;
    arrowIn=`M ${(ex-dir*5.5).toFixed(1)} ${(yMid-4).toFixed(1)} L ${ex.toFixed(1)} ${yMid.toFixed(1)} L ${(ex-dir*5.5).toFixed(1)} ${(yMid+4).toFixed(1)}`;
    const r2=Math.max(0,Math.min(8,Math.abs(x2-ox)/2,y2-yMid-8));
    dOut=`M ${ox.toFixed(1)} ${yMid.toFixed(1)} L ${(x2-dir*r2).toFixed(1)} ${yMid.toFixed(1)} Q ${x2.toFixed(1)} ${yMid.toFixed(1)} ${x2.toFixed(1)} ${(yMid+r2).toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    arrowOut=`M ${(x2-4.5).toFixed(1)} ${(y2-5.5).toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} L ${(x2+4.5).toFixed(1)} ${(y2-5.5).toFixed(1)}`;
  }else{
    const ex=Math.max(cxRoot-bw/2+18,Math.min(cxRoot+bw/2-18,x1));
    const ey=yMid-bh/2-5;
    const ox=Math.max(cxRoot-bw/2+18,Math.min(cxRoot+bw/2-18,x2));
    const oy=yMid+bh/2+3;
    dIn=`M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    arrowIn=`M ${(ex-4.2).toFixed(1)} ${(ey-5).toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)} L ${(ex+4.2).toFixed(1)} ${(ey-5).toFixed(1)}`;
    dOut=`M ${ox.toFixed(1)} ${oy.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    arrowOut=`M ${(x2-4.5).toFixed(1)} ${(y2-5.5).toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} L ${(x2+4.5).toFixed(1)} ${(y2-5.5).toFixed(1)}`;
  }
  editPickLink.setAttribute("viewBox",`0 0 ${rb.width.toFixed(1)} ${rb.height.toFixed(1)}`);
  editPickLink.innerHTML=`<path class="pickStem pickStemIn" d="${dIn}"/><path class="pickArrow pickArrowIn" d="${arrowIn}"/><path class="pickStem pickStemOut" d="${dOut}"/><path class="pickArrow pickArrowOut" d="${arrowOut}"/><circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="3.2"/>`;
  if(prepareDraw&&!window.matchMedia("(prefers-reduced-motion:reduce)").matches){
    const sIn=editPickLink.querySelector(".pickStemIn"), sOut=editPickLink.querySelector(".pickStemOut");
    editPickLink.style.setProperty("--len-in",`${Math.ceil(sIn.getTotalLength())+2}px`);
    editPickLink.style.setProperty("--len-out",`${Math.ceil(sOut.getTotalLength())+2}px`);
    editPickLink.classList.add("is-armed");
    editPickLink.classList.remove("is-drawn");
  }else{
    editPickLink.classList.remove("is-armed","is-drawn");
  }
}
function runEditFlowChoreo(){
  clearTimeout(editFlowTimer);
  if(window.matchMedia("(prefers-reduced-motion:reduce)").matches){
    ink.classList.remove("is-eflow-armed","is-eflow-play");
    drawEditLink(false);return;
  }
  ink.classList.remove("is-eflow-play");
  ink.classList.add("is-eflow-armed");
  requestAnimationFrame(()=>{
    drawEditLink(true);
    void ink.offsetWidth;
    requestAnimationFrame(()=>{
      ink.classList.add("is-eflow-play");
      editPickLink.classList.add("is-drawn");
    });
  });
  editFlowTimer=setTimeout(()=>{
    ink.classList.remove("is-eflow-armed","is-eflow-play");
    editPickLink.classList.remove("is-armed","is-drawn");
  },1600);
}
function syncEditLink(animate=false){
  if(animate)runEditFlowChoreo();
  else drawEditLink(false);
}

function refreshEdits(){
  [...editTabs.querySelectorAll("button")].forEach((b,i)=>{
    const em=b.querySelector("em");
    if(em)em.textContent=tr(editCases[i].tab,editCases[i].tabZh);
    else b.textContent=tr(editCases[i].tab,editCases[i].tabZh);
  });
  renderEditCase(activeEditIdx,false);
  if(activeEMode==="live")editWorkbench.refreshCopy();
}

editTabs.innerHTML=resolveMarkup(editCases.map((c,i)=>{
  const thumb=c.kind==="image"?c.paths.dag[0]:c.media.dag.p0;
  return `${c.sepBefore?'<span class="editTabSep" aria-hidden="true"></span>':""}<button type="button" data-etab="${i}" aria-pressed="${i===0}"><span><img src="${thumb}" alt="" loading="lazy"></span><em>${tr(c.tab,c.tabZh)}</em></button>`;
}).join(""));
[...editTabs.querySelectorAll("button")].forEach((b,i)=>{b.onclick=()=>{motionUserPaused=false;renderEditCase(i,true);}});
window.addEventListener("resize",()=>requestAnimationFrame(()=>{applyPoint(activePoint);drawEditLink(false);}));
if(typeof ResizeObserver!=="undefined")new ResizeObserver(()=>requestAnimationFrame(()=>{applyPoint(activePoint);drawEditLink(false);})).observe(ink);
if(typeof IntersectionObserver!=="undefined"){
  new IntersectionObserver(entries=>{
    const vis=entries[0]?.isIntersecting;
    if(vis&&!motionUserPaused&&editCases[activeEditIdx].kind==="video"&&activeEMode!=="live")playAllVideos(false);
    else if(!vis)pauseAllVideos(false);
  },{threshold:0.15}).observe(ink);
}
document.addEventListener("click",e=>{
  const wrap=$("editPromptWrap");
  if(wrap&&wrap.classList.contains("is-open")&&!wrap.contains(e.target)){
    wrap.classList.remove("is-open");
    $("editPromptBtn")?.setAttribute("aria-expanded","false");
  }
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    const wrap=$("editPromptWrap");
    if(wrap&&wrap.classList.contains("is-open")){
      wrap.classList.remove("is-open");
      $("editPromptBtn")?.setAttribute("aria-expanded","false");
      $("editPromptBtn")?.focus();
    }
  }
});
renderEditCase(0,true);

let activeMatrixMode=0;
const CAPABILITY_TABLES=[
  {
    head:"01 · Generation & delivery", headZh:"01 · 视觉生成与交付",
    col:"Capability", colZh:"生成与交付能力",
    rows:[
      {en:"Diffusion-grade visuals",zh:"扩散级光影、材质与构图",dag:1,llm:0,diffusion:1,gad:1},
      {en:"Fast, low-cost ideation",zh:"低成本、快速视觉联想",dag:1,llm:0,diffusion:1,gad:0},
      {en:"Editable 2D & native slides",zh:"可编辑 2D 与原生 PPTX",dag:1,llm:1,diffusion:0,gad:0},
      {en:"3D, games, web & video",zh:"交互 3D、游戏、网页与视频",dag:1,llm:1,diffusion:0,gad:0}
    ]
  },
  {
    head:"02 · Visual editing", headZh:"02 · 视觉编辑能力",
    col:"Editing capability", colZh:"编辑能力",
    rows:[
      {en:"Background preservation",zh:"非编辑区域保持不变",dag:1,llm:1,diffusion:0,gad:0},
      {en:"Exact count, layout & text",zh:"精确计数、几何与文字编辑",dag:1,llm:1,diffusion:0,gad:0},
      {en:"Physics & 60 fps control",zh:"物理重算与 60 fps 实时调控",dag:1,llm:1,diffusion:0,gad:0},
      {en:"High fidelity after edit",zh:"编辑后保持高视觉质感",dag:1,llm:0,diffusion:0,gad:0}
    ]
  }
];
function matrixHeadCells(order,ours){
  return order.map(m=>`<th${ours(m)}>${methName(m)}${m==="dag"?oursTag:""}</th>`).join("");
}
function matrix(mode){
  activeMatrixMode=mode;
  toggleGroup($("matrixSwitch"),mode);
  const order=["dag","llm","diffusion","gad"];
  const ours=m=>m==="dag"?` data-ours`:"";
  const keyEl=$("matrixKey");
  if(keyEl)keyEl.hidden=Boolean(mode);
  if(mode){
    const body=domains.map(domain=>{
      const cells=order.map(m=>{
        const isCode=m==="dag"||m==="llm";
        const val=window.I18N?window.I18N.requirement(domain,isCode,requirements[domain][isCode?0:1]):requirements[domain][isCode?0:1];
        return `<td data-label="${methName(m)}"${ours(m)}>${val}</td>`;
      }).join("");
      return `<tr><th scope="row">${domName(domain)}</th>${cells}</tr>`;
    }).join("");
    $("matrix").innerHTML=`<table><colgroup><col style="width:13%"><col style="width:23%"><col style="width:23%"><col style="width:20.5%"><col style="width:20.5%"></colgroup><thead><tr><th>${tr("Domain","领域")}</th>${matrixHeadCells(order,ours)}</tr></thead><tbody>${body}</tbody></table>`;
    $("matrixnote").textContent=tr(
      "Native delivery contracts per domain. GAD keeps an upstream LLM code guide, but its final output is a diffusion-rendered raster or video.",
      "各领域的原生交付形态。GAD 虽保留了上游 LLM 代码引导，但最终输出仍是由扩散模型渲染的位图或视频。"
    );
    return;
  }
  const renderBlock=block=>{
    const body=block.rows.map(r=>{
      const cells=order.map(m=>{
        const ok=Boolean(r[m]);
        const cls=ok?"full":"unsupported";
        const sym=ok?"✓":"✗";
        const aria=ok?tr("Supported","支持"):tr("Unsupported","不支持");
        return `<td class="${cls} matrixMark" data-label="${methName(m)}"${ours(m)} aria-label="${aria}">${sym}</td>`;
      }).join("");
      return `<tr><th scope="row">${tr(r.en,r.zh)}</th>${cells}</tr>`;
    }).join("");
    return `<div class="matrixBlock">
      <div class="matrixBlockHead">${tr(block.head,block.headZh)}</div>
      <table class="capTable"><colgroup><col style="width:46%"><col style="width:14.5%"><col style="width:13%"><col style="width:16.5%"><col style="width:10%"></colgroup><thead><tr><th>${tr(block.col,block.colZh)}</th>${matrixHeadCells(order,ours)}</tr></thead><tbody>${body}</tbody></table>
    </div>`;
  };
  $("matrix").innerHTML=`<div class="matrixStack">${CAPABILITY_TABLES.map(renderBlock).join("")}</div>`;
  $("matrixnote").textContent=tr(
    "Pipelines ending in diffusion output static pixels and alter unedited regions; ending in code preserves both visual richness and exact control.",
    "以扩散模型结尾通常输出静态像素且编辑易波及背景；以代码结尾则兼得视觉质感与精确控制。"
  );
}
[...$("matrixSwitch").children].forEach((b,i)=>b.onclick=()=>matrix(i));
matrix(0);

(()=>{
  const btn=$("playBgVideos"), v1=$("bgFable"), v2=$("bgAstra");
  if(btn&&v1&&v2){
    const syncBtn=()=>{
      const playing=!v1.paused||!v2.paused;
      btn.setAttribute("aria-pressed",playing);
      btn.textContent=playing?tr("Ⅱ Pause both","Ⅱ 暂停播放"):tr("▶ Play both","▶ 同步播放");
    };
    btn.onclick=()=>{
      if(!v1.paused||!v2.paused){v1.pause();v2.pause();}
      else{v1.currentTime=0;v2.currentTime=0;v1.play().catch(()=>{});v2.play().catch(()=>{});}
      syncBtn();
    };
    v1.addEventListener("play",syncBtn);v1.addEventListener("pause",syncBtn);v1.addEventListener("ended",syncBtn);
    v2.addEventListener("play",syncBtn);v2.addEventListener("pause",syncBtn);v2.addEventListener("ended",syncBtn);
    window.addEventListener("dag:langchange",syncBtn);
    syncBtn();
  }
  const toc=$("toc");
  if(toc){
    const links=[...toc.querySelectorAll("a[data-toc]")];
    const pairs=links.map(a=>[a,$(a.dataset.toc)]).filter(([,el])=>el);
    const setActive=id=>links.forEach(a=>a.classList.toggle("is-active",a.dataset.toc===id));
    const syncTocByScroll=()=>{
      if(window.scrollY<120&&pairs.length){setActive(pairs[0][1].id);return;}
      const probe=window.innerHeight*0.28;
      let current=pairs[0]?.[1]?.id;
      for(const [,el] of pairs){
        if(el.getBoundingClientRect().top<=probe)current=el.id;
      }
      if(current)setActive(current);
    };
    if(typeof IntersectionObserver!=="undefined"){
      const vis=new Map();
      const obs=new IntersectionObserver(entries=>{
        entries.forEach(e=>vis.set(e.target.id,e.isIntersecting?e.boundingClientRect.top:null));
        if(window.scrollY<120&&pairs.length){setActive(pairs[0][1].id);return;}
        const active=pairs.find(([,el])=>vis.get(el.id)!=null);
        if(active)setActive(active[1].id);
      },{rootMargin:"-18% 0px -65% 0px",threshold:0});
      pairs.forEach(([,el])=>obs.observe(el));
    }
    window.addEventListener("scroll",syncTocByScroll,{passive:true});
    window.addEventListener("dag:langchange",()=>requestAnimationFrame(syncTocByScroll));
    links.forEach(a=>a.addEventListener("click",()=>setActive(a.dataset.toc)));
  }
})();

window.addEventListener("dag:langchange",()=>{
  fillPickerOptions();
  example(demoIndex,true);
  refreshEdits();
  matrix(activeMatrixMode);
  refreshGalleryWallLabels();
});
