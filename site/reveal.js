"use strict";
/* Hover-to-reveal: hover either LLM-only or DAG in "What changes with a visual
   reference?" to slide out a live auto-scrolling syntax-highlighted drawer of
   its real verbatim source code beside the artifact. For the three replayable
   DAG posters (rail, koi, bloom), the real drawing functions also replay layer
   by layer on a canvas laid over the cover image.
   Everything is bundled in reveal-data.js: no fetch, no remote request, works
   from http://, GitHub Pages, file:// and the packed single-file copy. */
(() => {
const $ = id => document.getElementById(id);
const SOURCES = window.REVEAL_SOURCES || {};
const root = $("example");
const esc = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const STEP_MS = 760;
const HOLD_MS = 1500;

/* The poster programs whose real drawing functions can be replayed layer by
   layer. Line ranges point into the verbatim source in reveal-data.js. */
const PROGRAMS = {
  rail: {file:"dag/rail/index.html", engine:"rail", hint:"</> Hover · live code", steps:[
    {fn:"sky()", from:89, to:109},
    {fn:"rings(false) + atmosphere()", short:"rings(false) + atm()", from:110, to:160},
    {fn:"planet(tone)", from:161, to:178},
    {fn:"rings(true)", from:110, to:136},
    {fn:"clouds()", from:227, to:242},
    {fn:"bridge()", from:250, to:298},
    {fn:"train()", from:301, to:427},
    {fn:"lettering() + frame() + finish()", short:"lettering()", from:447, to:496}
  ]},
  koi: {file:"dag/koi/index.html", engine:"koi", hint:"</> Hover · live code", steps:[
    {fn:"sea()", from:108, to:134},
    {fn:"waves()", from:216, to:249},
    {fn:"render() · plate", from:503, to:507},
    {fn:"carp(true, ivory)", from:250, to:440},
    {fn:"carp(false, hue) + date()", short:"carp(false) + date()", from:250, to:440},
    {fn:"imprint() · press", from:489, to:499},
    {fn:"lettering() + title()", from:451, to:464}
  ]},
  bloom: {file:"dag/bloom/index.html", engine:"bloom", hint:"</> Hover · live code", steps:[
    {fn:"noiseField() + prepare()", from:410, to:430},
    {fn:"scores()", from:139, to:144},
    {fn:"flower()", from:145, to:335},
    {fn:"typeset()", from:399, to:406},
    {fn:"pull() · final press", short:"pull()", from:440, to:452}
  ]}
};

/* Explicit source mappings for featured Studio demos and non-HTML pilot cases. */
const DAG_SOURCES = {
  "monkey-king":"studio/field/monkey-king/sculpt/studio.js",
  "fan":"studio/dag-fan.html",
  "laguna-run":"studio/field/laguna-run/dag/game.js",
  "sunrooms":"studio/field/sunrooms/dag/model.js",
  "orrery-steps":"studio/field/orrery-steps/dag/game.js",
  "gum":"studio/bounce.html",
  "orbit":"dag/orbit/build.py", "press":"dag/press/build.py", "canopy":"dag/canopy/build.py",
  "tempo":"dag/tempo/build.py", "span":"dag/span/build.py"
};
const LLM_SOURCES = {
  "monkey-king":"studio/field/monkey-king/llm/model.js",
  "fan":"studio/player.html",
  "laguna-run":"studio/field/laguna-run/llm/race.js",
  "sunrooms":"studio/field/sunrooms/llm/app.js",
  "orrery-steps":"studio/field/orrery-steps/llm/game.js",
  "orbit":"llm/orbit/1.svg", "press":"llm/press/1.svg", "canopy":"llm/canopy/1.svg",
  "tempo":"llm/tempo/1.svg", "span":"llm/span/1.svg"
};
function sourceFor(id, arm){
  if(arm === "dag"){
    return (PROGRAMS[id] && PROGRAMS[id].file) || DAG_SOURCES[id] ||
      (SOURCES[`dag/${id}/index.html`] ? `dag/${id}/index.html` : "");
  }
  if(arm === "llm"){
    return LLM_SOURCES[id] ||
      (SOURCES[`llm/${id}/index.html`] ? `llm/${id}/index.html` : "");
  }
  return "";
}

/* ---------------------------------------------------------------- highlighting */
const KEYWORDS = /^(?:function|const|let|var|for|of|in|if|else|return|new|typeof|class|import|export|async|await|true|false|null|def|from|with|as|not|and|or|self|print|range|lambda)$/;
const TOKENS = /(\/\/.*$|'[^']*'|"[^"]*"|`[^`]*`|\b[A-Za-z_$][\w$]*\b|\b\d+(?:\.\d+)?\b)/g;
function highlight(line){
  let out = "", last = 0, m;
  TOKENS.lastIndex = 0;
  while((m = TOKENS.exec(line))){
    out += esc(line.slice(last, m.index));
    const text = m[0], cls = /^['"`]/.test(text) ? "str" : /^\d/.test(text) ? "num" :
      KEYWORDS.test(text) ? "kw" :
      (line.slice(m.index + text.length).match(/^\s*\(/) ? "fn" : "");
    out += cls ? `<span class="${cls}">${esc(text)}</span>` : esc(text);
    last = m.index + text.length;
  }
  return out + esc(line.slice(last));
}

/* ---------------------------------------------------------------- real engines */
function snap(canvas){
  const copy = document.createElement("canvas");
  copy.width = 896; copy.height = 1152;
  copy.getContext("2d").drawImage(canvas, 0, 0, 896, 1152);
  return copy;
}
function railBuilder(){
  const lines = SOURCES["dag/rail/index.html"].split("\n");
  const a = lines.findIndex(l => l.startsWith("const W=896"));
  const b = lines.findIndex(l => l.startsWith("const backdrop=layer()"));
  const c = lines.findIndex(l => l.startsWith("function finish("));
  const d = lines.findIndex(l => l.startsWith("let last="));
  if(a < 0 || b < 0 || c < 0 || d < 0)return [];
  const code = lines.slice(a, b).join("\n").replace("const W=896,H=1152,S=2", "const W=896,H=1152,S=1")
    + "\n" + lines.slice(c, d).join("\n")
    + "\nreturn {layer,use,sky,rings,atmosphere,planet,clouds,bridge,train,lettering,frame,finish,"
    + "bank,glow,rect,lin,getC:()=>c,setSeed:v=>{seed=v}};";
  let eng, work;
  const frame = () => snap(work);
  return [
    () => {eng = new Function("art", code)(document.createElement("canvas"));
           work = eng.layer(); eng.use(work); return null;},
    () => {eng.sky(); return frame();},
    () => {eng.rings(false); eng.atmosphere(); return frame();},
    () => {eng.planet("#ff9e54"); return frame();},
    () => {eng.rings(true); return frame();},
    () => {eng.clouds(); return frame();},
    () => {eng.bridge(); return frame();},
    () => {eng.train();
      const ctx = eng.getC();
      ctx.save(); ctx.clip(new Path2D("M420 564L896 539V1152H420Z"));
      eng.rect(420, 539, 476, 613, eng.lin(420, 0, 896, 0, "#ffbd8000", "#ffcea812", "#f9ab8339"));
      ctx.restore(); eng.glow(40, 672, 98, "#ffdb862f", 105);
      eng.setSeed(901);
      eng.bank(1270, 133,
        x => 1238 - 173*Math.exp(-(((x-68)/164)**2)) - 209*Math.exp(-(((x-846)/176)**2)) - 96*Math.exp(-(((x-510)/135)**2)),
        ["#08172b","#081830","#122f52","#30516e","#665c75","#b56763","#ffac62","#ffdb83"]);
      return frame();},
    () => {eng.frame(); eng.lettering("MIDNIGHT EXPRESS");
      const ctx = eng.getC();
      ctx.putImageData(eng.finish(ctx.getImageData(0, 0, 896, 1152)), 0, 0);
      return frame();}
  ];
}
function koiBuilder(){
  const lines = SOURCES["dag/koi/index.html"].split("\n");
  const code = lines.slice(51, 507).join("\n")
    .replace("const $=s=>document.getElementById(s)", 'const $=s=>s==="print"?art:inputs[s]')
    + "\nreturn {out,water,plate,type,sea,waves,carp,date,title,stock,imprint,"
    + "getG:()=>g,setG:v=>{g=v},getSeed:()=>seed,setSeed:v=>{seed=v}};";
  const art = document.createElement("canvas"); art.width = 1792; art.height = 2304;
  const inputs = {"title":{value:"COUNTERCURRENT"},"hue":{value:"#ef4125"},
                  "chip":{style:{}},"value":{}};
  let eng, seed0;
  return [
    () => {eng = new Function("art", "inputs", code)(art, inputs); return null;},
    () => {eng.stock(); seed0 = eng.getSeed(); return null;},
    () => {eng.setG(eng.water); eng.setSeed(seed0); eng.sea(); return snap(eng.water.canvas);},
    () => {eng.setSeed(seed0); eng.waves(); return snap(eng.water.canvas);},
    () => {eng.setG(eng.plate); eng.plate.drawImage(eng.water.canvas, 0, 0, 896, 1152);
           return snap(eng.plate.canvas);},
    () => {eng.setSeed(543); eng.carp(true, "#f9e8ba"); return snap(eng.plate.canvas);},
    () => {eng.carp(false, "#ef4125"); eng.date(); return snap(eng.plate.canvas);},
    () => {eng.imprint(eng.getG(), 1152); return snap(art);},
    () => {eng.title(); return snap(art);}
  ];
}
function bloomBuilder(){
  const lines = SOURCES["dag/bloom/index.html"].split("\n");
  const code = lines.slice(68, 452).join("\n")
    .replace("$=s=>document.querySelector(s)", '$=s=>s==="#print"?art:inputs[s]')
    .replace("scores();\nconst score=alpha();\nclear();\nflower();\nconst bloom=alpha();",
             "let score=new Uint8Array(N),bloom=new Uint8Array(N);")
    .replace("let ink='ochre',letter=typeset();", "let ink='ochre',letter=new Uint8Array(N);")
    .replace(/\nprepare\(\);\n/, "\n")
    + "\nreturn {alpha,clear,scores,flower,typeset,pull,prepare,"
    + "getScore:()=>score,setScore:v=>{score=v},getBloom:()=>bloom,setBloom:v=>{bloom=v},"
    + "getLetter:()=>letter,setLetter:v=>{letter=v},setInk:v=>{ink=v}};";
  const art = document.createElement("canvas"); art.width = 1792; art.height = 2304;
  const inputs = {"#title":{value:"NIGHT BLOOM"},"#date":{value:"21 JUN"}};
  let eng, blank, full;
  return [
    () => {eng = new Function("art", "inputs", code)(art, inputs);
           blank = new Uint8Array(1792*2304); return null;},
    () => {eng.scores(); eng.setScore(eng.alpha()); return null;},
    () => {eng.clear(); eng.flower(); eng.setBloom(eng.alpha()); return null;},
    () => {eng.prepare(); full = eng.getBloom(); eng.setBloom(blank); eng.setLetter(blank); return null;},
    () => {eng.pull(); return snap(art);},
    () => {eng.setBloom(eng.getScore()); eng.pull(); return snap(art);},
    () => {eng.setBloom(full); eng.pull(); return snap(art);},
    () => {eng.setLetter(eng.typeset()); eng.pull(); return snap(art);},
    () => {eng.pull(); return snap(art);}
  ];
}
const BUILDERS = {rail:railBuilder, koi:koiBuilder, bloom:bloomBuilder};

function makeReplay(id){
  const tasks = BUILDERS[id]();
  const frames = [];
  let done = 0;
  return {
    frames,
    get complete(){return done >= tasks.length;},
    one(){if(done >= tasks.length)return false;
          const frame = tasks[done++](); if(frame)frames.push(frame); return done < tasks.length;},
    ensure(n){while(frames.length <= n && done < tasks.length){
                const frame = tasks[done++](); if(frame)frames.push(frame);}}
  };
}

/* ---------------------------------------------------------------- interaction state */
let current = "";
let slots = [];        /* active arm slots for the currently shown example */
let active = null;     /* currently hovered slot */
let stepTimer = 0, warmTimer = 0, raf = 0, anim = null, activeEls = [], readLine = null;

const enabled = () => window.innerWidth > 760 &&
  matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;

const tr = (en, zh) => window.I18N ? window.I18N.t(en, zh) : en;
const armTag = arm => arm === "dag" ? "DAG" : tr("LLM-only", "纯 LLM");
const hintLabel = slot => slot.program
  ? tr(slot.program.hint, "</> 悬停 · 实时代码")
  : tr("</> Hover · view code", "</> 悬停 · 查看源码");

function clearHighlight(){
  for(const el of activeEls)el.classList.remove("is-active");
  activeEls = [];
  if(readLine){readLine.classList.remove("is-reading"); readLine = null;}
}
function stop(slot){
  if(slot && active && slot !== active)return;
  const prev = active;
  active = null;
  clearTimeout(stepTimer); cancelAnimationFrame(raf);
  stepTimer = raf = 0; anim = null;
  root.classList.remove("reveal-live");
  clearHighlight();
  if(prev){
    prev.card.classList.remove("reveal-active");
    if(prev.panel)prev.panel.classList.remove("is-visible");
    if(prev.hint){prev.hint.textContent = hintLabel(prev); prev.hint.classList.remove("is-live");}
    if(prev.progress)prev.progress.style.width = "0%";
  }
}

function buildPanel(slot){
  const {file, src, arm} = slot;
  const loc = src.split("\n").length - (src.endsWith("\n") ? 1 : 0);
  const assets = (src.match(/<img[\s>]|new Image\(/g) || []).length;
  const ext = file.endsWith(".py") ? " · Python" : file.endsWith(".svg") ? " · SVG" : file.endsWith(".js") ? " · JS" : "";
  const meta = `${loc} ${tr("LOC","行")} · ${assets ? assets + tr(" assets"," 素材") : tr("0 images","0 贴图")}${ext}`;
  const panel = document.createElement("aside");
  panel.className = "revealPanel";
  panel.dataset.arm = arm;
  panel.setAttribute("aria-hidden", "true");
  const shortFile = file.replace(/^studio\/field\//, "");
  panel.innerHTML = `<header class="revealHead"><span class="revealFile"><b title="${esc(file)}"><em class="revealArmTag">${esc(armTag(arm))}</em><span>${esc(shortFile)}</span></b><small>${esc(meta)}</small></span>
    <span class="revealChip"><i></i><b class="revealStep"></b><small class="revealRange"></small></span></header>
    <div class="revealBody"><pre class="revealCode"></pre></div>
    <div class="revealFoot"><span>◈ &nbsp; ${tr("real source · offline","真实源码 · 离线可读")}</span><span class="revealLoc"></span></div>`;
  root.appendChild(panel);
  slot.panel = panel;
  slot.body = panel.querySelector(".revealBody");
  slot.codeEl = panel.querySelector(".revealCode");
  slot.stepLabel = panel.querySelector(".revealStep");
  slot.rangeLabel = panel.querySelector(".revealRange");
  slot.locLabel = panel.querySelector(".revealLoc");
  const lines = src.split("\n");
  if(lines[lines.length-1] === "")lines.pop();
  slot.lines = lines;
  slot.codeEl.innerHTML = lines.map((text, i) =>
    `<span class="rl" data-n="${i+1}"><i>${i+1}</i><code>${highlight(text)}</code></span>`).join("");
  slot.lineEls = [...slot.codeEl.children];
  slot.lineH = slot.lineEls[0] ? slot.lineEls[0].getBoundingClientRect().height || 18 : 18;
  slot.locLabel.textContent = `L1 / ${loc}`;
}

function placePanel(slot){
  if(!slot || !slot.panel || !slot.card || !slot.media)return;
  const cr = slot.card.getBoundingClientRect(),
        mr = slot.media.getBoundingClientRect(),
        rr = root.getBoundingClientRect();
  if(!cr.width || !mr.width)return;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const gap = 14, margin = 14;
  const spaceRight = Math.floor(vw - cr.right - gap - margin);
  const spaceLeft = Math.floor(cr.left - gap - margin);
  let width, left, flipLeft = false;

  if(slot.arm === "llm"){
    /* Left card (LLM-only): open smoothly immediately to its right (cleanly filling the right slot). */
    width = clamp(Math.round(cr.width), 300, Math.min(392, Math.max(260, spaceRight)));
    left = Math.round(cr.right - rr.left + 16);
  }else if(spaceRight >= 260){
    /* Right card (DAG) on wide desktop (>=1380px): open immediately to the right in the open margin. */
    width = clamp(spaceRight, 260, 384);
    left = Math.round(cr.right - rr.left + gap);
  }else{
    /* Right card (DAG) on medium desktop (761-1379px): open neatly beside it on the left, zero viewport overflow. */
    width = clamp(Math.round(cr.width), 260, Math.min(384, Math.max(260, cr.left - rr.left + cr.width)));
    left = Math.round(cr.left - rr.left - width - 16);
    if(rr.left + left < margin) left = Math.round(margin - rr.left);
    flipLeft = true;
  }

  slot.panel.classList.toggle("is-left", flipLeft);
  slot.panel.style.width = width + "px";
  slot.panel.style.left = left + "px";
  slot.panel.style.top = Math.round(mr.top - rr.top) + "px";
  slot.panel.style.height = Math.round(Math.max(mr.height, slot.program ? 296 : 244)) + "px";
  if(slot.lineEls[0]){
    const h = slot.lineEls[0].getBoundingClientRect().height;
    if(h > 8)slot.lineH = h;
  }
}

function setStepUI(slot, name, range){
  slot.stepLabel.textContent = name;
  slot.rangeLabel.textContent = range;
}
function highlightBlock(slot, from, to){
  clearHighlight();
  for(let n = from; n <= Math.min(to, slot.lineEls.length); n++){
    const el = slot.lineEls[n-1]; if(el){el.classList.add("is-active"); activeEls.push(el);}
  }
}
function tick(now){
  raf = requestAnimationFrame(tick);
  const slot = active;
  if(!slot || !slot.body)return;
  if(anim){
    const p = clamp((now - anim.t0) / STEP_MS, 0, 1), settle = .38;
    slot.body.scrollTop = p < settle
      ? anim.from + (anim.start - anim.from) * (1 - Math.pow(1 - p/settle, 3))
      : anim.start + (anim.end - anim.start) * (p - settle) / (1 - settle);
    if(slot.progress)slot.progress.style.width = ((anim.step + p) / anim.total * 100).toFixed(2) + "%";
  }else{
    const dt = Math.min(64, now - (tick.last || now));
    tick.last = now;
    const max = slot.body.scrollHeight - slot.body.clientHeight;
    if(max > 0){
      let top = slot.body.scrollTop + (tick.dir || 1) * dt * .058;
      if(top >= max){top = max; tick.dir = -1;}
      if(top <= 0){top = 0; tick.dir = 1;}
      slot.body.scrollTop = top;
    }
    const n = clamp(Math.floor((slot.body.scrollTop + slot.body.clientHeight/2) / slot.lineH) + 1, 1, slot.lineEls.length);
    if(readLine !== slot.lineEls[n-1]){
      if(readLine)readLine.classList.remove("is-reading");
      readLine = slot.lineEls[n-1]; if(readLine)readLine.classList.add("is-reading");
    }
    setStepUI(slot, `${tr("Reading","浏览源码")} · L${n}`, tr("auto-scroll","自动滚动"));
  }
  const line = clamp(Math.floor(slot.body.scrollTop / slot.lineH) + 1, 1, slot.lines.length);
  const text = `L${line} / ${slot.lines.length}`;
  if(slot.locLabel.textContent !== text)slot.locLabel.textContent = text;
}
function startBrowse(slot){
  clearHighlight();
  tick.last = 0; tick.dir = 1;
  slot.body.scrollTop = 0;
  if(slot.hint){
    slot.hint.textContent = tr("</> Scrolling code", "</> 正在浏览源码");
    slot.hint.classList.add("is-live");
  }
  if(!raf)raf = requestAnimationFrame(tick);
}
function showStep(slot, i){
  if(active !== slot || !slot.program || !slot.replay)return;
  const steps = slot.program.steps, step = steps[i];
  try{slot.replay.ensure(i);}catch(e){slot.replay = null; slot.program = null;}
  const frame = slot.replay && slot.replay.frames[i];
  if(frame && slot.canvas){
    slot.canvas.width = frame.width; slot.canvas.height = frame.height;
    slot.canvas.getContext("2d").drawImage(frame, 0, 0);
  }
  slot.hint.textContent = `${String(i+1).padStart(2,"0")}/${String(steps.length).padStart(2,"0")} · ${step.short || step.fn}`;
  slot.hint.classList.add("is-live");
  setStepUI(slot, `${String(i+1).padStart(2,"0")}/${String(steps.length).padStart(2,"0")} · ${step.fn}`,
            `L${step.from}–L${step.to}`);
  highlightBlock(slot, step.from, step.to);
  const first = slot.lineEls[clamp(step.from, 1, slot.lineEls.length) - 1];
  const start = first ? Math.max(0, first.offsetTop - 10) : 0;
  const visible = Math.max(1, Math.floor(slot.body.clientHeight / slot.lineH));
  const span = Math.max(0, step.to - step.from + 1 - visible) * slot.lineH;
  anim = {t0:performance.now(), from:slot.body.scrollTop, start,
          end:start + Math.min(span, 26 * slot.lineH), step:i, total:steps.length};
  tick.last = 0;
  if(!raf)raf = requestAnimationFrame(tick);
  stepTimer = setTimeout(() => i + 1 < steps.length ? showStep(slot, i+1) :
    (stepTimer = setTimeout(() => {if(active === slot)showStep(slot, 0);}, HOLD_MS)), STEP_MS);
}
function start(slot){
  if(!enabled())return;
  if(active === slot)return;
  if(active)stop(active);
  active = slot;
  placePanel(slot);
  slot.card.classList.add("reveal-active");
  if(slot.program && slot.replay)root.classList.add("reveal-live");
  if(slot.panel)slot.panel.classList.add("is-visible");
  if(slot.program && slot.replay){
    tick.last = 0;
    stepTimer = setTimeout(() => {if(active === slot)showStep(slot, 0);}, 24);
  }else startBrowse(slot);
}
function warm(slot){
  const id = current;
  const next = () => {
    if(id !== current || !slot.replay)return;
    try{if(slot.replay.one())warmTimer = setTimeout(next, 28);}catch(e){slot.replay = null; slot.program = null;}
  };
  warmTimer = setTimeout(next, 420);
}

function attachArm(id, arm){
  const file = sourceFor(id, arm), src = SOURCES[file] || "";
  if(!src)return null;
  const card = root.querySelector(`.codePair [data-arm="${arm}"]`);
  const media = card && card.querySelector("img, video");
  if(!card || !media)return null;

  const slot = {
    id, arm, file, src, card, media,
    program: arm === "dag" ? (PROGRAMS[id] || null) : null,
    replay: null, stage: null, canvas: null, hint: null, progress: null,
    panel: null, body: null, codeEl: null, stepLabel: null, rangeLabel: null, locLabel: null,
    lines: [], lineEls: [], lineH: 18
  };

  const stage = document.createElement("span");
  stage.className = "revealStage";
  media.parentNode.insertBefore(stage, media);
  stage.appendChild(media);
  const hint = document.createElement("span");
  hint.className = "revealHint";
  hint.textContent = hintLabel(slot);
  stage.appendChild(hint);
  slot.stage = stage;
  slot.hint = hint;

  if(slot.program){
    const canvas = document.createElement("canvas");
    canvas.className = "revealCanvas";
    canvas.width = 896; canvas.height = 1152;
    stage.appendChild(canvas);
    const progress = document.createElement("span");
    progress.className = "revealProgress";
    stage.appendChild(progress);
    slot.canvas = canvas;
    slot.progress = progress;
    try{slot.replay = makeReplay(id);}catch(e){slot.replay = null;}
    if(!slot.replay){slot.program = null; hint.textContent = hintLabel(slot);}
  }
  buildPanel(slot);
  placePanel(slot);
  slot.onEnter = () => start(slot);
  slot.onLeave = () => stop(slot);
  slot.onClick = () => stop(slot);
  card.addEventListener("mouseenter", slot.onEnter);
  card.addEventListener("mouseleave", slot.onLeave);
  card.addEventListener("click", slot.onClick);
  if(slot.program && slot.replay)warm(slot);
  return slot;
}

function cleanupSlots(){
  for(const s of slots){
    if(s.card){
      s.card.removeEventListener("mouseenter", s.onEnter);
      s.card.removeEventListener("mouseleave", s.onLeave);
      s.card.removeEventListener("click", s.onClick);
    }
    if(s.stage && s.media && s.stage.parentNode){
      s.stage.parentNode.insertBefore(s.media, s.stage);
      s.stage.remove();
    }
  }
  root.querySelectorAll(".revealPanel").forEach(el => el.remove());
  slots = [];
}

function sync(id){
  stop();
  clearTimeout(warmTimer); warmTimer = 0;
  cleanupSlots();
  current = id;
  if(!enabled() || !id)return;
  for(const arm of ["llm", "dag"]){
    const slot = attachArm(id, arm);
    if(slot)slots.push(slot);
  }
}

window.addEventListener("resize", () => {
  if(!enabled()){stop(); cleanupSlots(); return;}
  if(!slots.length && current){sync(current); return;}
  for(const s of slots)placePanel(s);
});
window.REVEAL = {sync};
sync(root.dataset.demoId || $("exampleList").value);
})();
