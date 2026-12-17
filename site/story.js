"use strict";
(()=>{
  const t=tasks.find(item=>item.id==="fold");
  const choice=t.proposals[t.choice.selected-1];
  const selected=`0${t.choice.selected}`;
  const print=(src,name)=>`<figure><img src="${src}" alt="${name}"><figcaption>${name}</figcaption></figure>`;
  const thinArrow='<span class="thinArrow" aria-hidden="true"></span>';
  const clip=`<video src="dag/fold/run.mp4" poster="dag/fold/cover.webp" muted playsinline loop aria-label="Interactive 3D turntable of Fold No. 7"></video>`;
  let softNoiseUrl=null;
  function getSoftNoiseUrl(){
    if(softNoiseUrl)return softNoiseUrl;
    const size=128, cv=document.createElement("canvas");cv.width=cv.height=size;
    const ctx=cv.getContext("2d"), id=ctx.createImageData(size,size), d=id.data;
    let s=133742;
    const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
    const bw=size/2, g=new Int16Array(bw*bw);
    for(let i=0;i<g.length;i++)g[i]=Math.round((rnd()+rnd()+rnd()-1.5)*92);
    for(let y=0,p=0;y<size;y++){
      const row=(y>>1)*bw;
      for(let x=0;x<size;x++,p+=4){
        const base=144+g[row+(x>>1)]+(rnd()-.5)*46;
        d[p]=Math.max(0,Math.min(255,Math.round(base+5)));
        d[p+1]=Math.max(0,Math.min(255,Math.round(base+1)));
        d[p+2]=Math.max(0,Math.min(255,Math.round(base-5)));
        d[p+3]=255;
      }
    }
    ctx.putImageData(id,0,0);
    return softNoiseUrl=cv.toDataURL("image/png");
  }
  const samples=(highlight,prefix="",compact=false)=>{
    const tile=compact?getSoftNoiseUrl():"";
    return `<div class="studyStrip">${t.proposals.map((path,i)=>{
      const num=`0${i+1}`;
      const isPicked=highlight&&path===choice;
      const label=isPicked?(compact?tr("SELECTED","已选中"):`${num} · ${tr("SELECTED","已选中")}`):prefix?`${prefix} ${num}`:num;
      const thumb=compact
        ?`<div class="ovThumb"><img src="${path}" alt="Fold No. 7 candidate ${i+1}"><canvas class="dnProxy" width="20" height="20" aria-hidden="true"></canvas><i class="ovNoise" aria-hidden="true" style="background-image:url(${tile});background-position:${(i*31)%128}px ${(i*47)%128}px"></i></div>`
        :`<img src="${path}" alt="Fold No. 7 candidate ${i+1}">`;
      return `<button data-study="${i+1}" class="${isPicked?"picked":""}" aria-label="${tr(`Inspect candidate ${i+1}`,`查看候选图 ${i+1}`)}">
         ${thumb}<span>${label}</span>
      </button>`;
    }).join("")}</div>`;
  };
  function paintDenoiseProxies(root){
    root.querySelectorAll(".ovThumb,.latent").forEach(box=>{
      const img=box.querySelector("img"), cv=box.querySelector(".dnProxy");
      if(!img||!cv)return;
      const paint=()=>{
        const ctx=cv.getContext("2d");
        if(img.complete&&img.naturalWidth>0){
          // Center-crop square/aspect match into tiny 20x20 proxy (GPU scales smoothly with zero blur filter!)
          const iw=img.naturalWidth, ih=img.naturalHeight;
          const ar=cv.width/cv.height;
          let sw=iw, sh=ih, sx=0, sy=0;
          if(iw/ih>ar){sw=ih*ar;sx=(iw-sw)/2;}else{sh=iw/ar;sy=(ih-sh)/2;}
          ctx.drawImage(img,sx,sy,sw,sh,0,0,cv.width,cv.height);
        }else{
          ctx.fillStyle="#cfc7bc";ctx.fillRect(0,0,cv.width,cv.height);
        }
      };
      paint();
      if(!img.complete)img.addEventListener("load",paint,{once:true});
    });
  }

  let transfers=[], steps=[];
  function buildContent(){
    const prior=print(choice,`H3-Image · ${tr("Candidate","候选")} ${selected}`);
    const play=`<button class="launch" data-case="fold" data-arm="dag">${tr("Explore 3D model","探索 3D 交互模型")}</button>`;

    /* Step 1 — Overview: faithful to Nano Banana Prior 01 (2-column asymmetric Swiss layout, 2 curved terracotta threads with H3-Image & GPT-6.3 tags) */
    const MM_DOT=`<svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.28 2c1.15 0 2.09.93 2.09 2.07v12.5a.74.74 0 001.49 0V9.1a2.06 2.06 0 014.14 0v6.56a.65.65 0 01-1.3 0V9.1a.76.76 0 00-1.53 0v7.47a2.04 2.04 0 01-4.1 0V4.07a.77.77 0 00-1.58 0v15.9a2.04 2.04 0 01-4.1 0V18a.65.65 0 011.3 0v1.93a.74.74 0 001.49 0V4.07c0-1.14.94-2.07 2.1-2.07zm-5.68 0c1.16 0 2.1.93 2.1 2.07v11.52a.65.65 0 01-1.3 0V4.07a.78.78 0 00-1.58 0v14.01a2.06 2.06 0 01-4.14 0V9.1a.76.76 0 00-1.53 0v3.8a2.06 2.06 0 01-4.15 0v-1.38a.65.65 0 011.3 0v1.38a.76.76 0 001.53 0V9.1a2.06 2.06 0 014.14 0v8.98a.76.76 0 001.53 0V4.07c0-1.14.94-2.07 2.1-2.07z"/></svg>`;
    const OAI_DOT=`<svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22.28 9.82a5.98 5.98 0 00-.52-4.91 6.05 6.05 0 00-6.51-2.9A6.06 6.06 0 004.98 4.18a5.98 5.98 0 00-4 2.9 6.05 6.05 0 00.74 7.1 5.98 5.98 0 00.51 4.91 6.05 6.05 0 006.52 2.9A5.98 5.98 0 0013.26 24a6.06 6.06 0 005.77-4.21 5.99 5.99 0 004-2.9 6.06 6.06 0 00-.75-7.07zM13.26 22.43a4.48 4.48 0 01-2.88-1.04l.14-.08 4.78-2.76a.8.8 0 00.39-.68v-6.74l2.02 1.17a.07.07 0 01.04.05v5.58a4.5 4.5 0 01-4.49 4.5zM3.6 18.3a4.47 4.47 0 01-.54-3.01l.14.08 4.79 2.76a.77.77 0 00.78 0l5.84-3.37v2.33a.08.08 0 01-.03.06l-4.84 2.8a4.5 4.5 0 01-6.14-1.65zM2.34 7.9a4.49 4.49 0 012.37-1.97v5.68a.77.77 0 00.39.68l5.81 3.35-2.02 1.17a.08.08 0 01-.07 0L4 14.02A4.5 4.5 0 012.34 7.9zm16.6 3.85l-5.83-3.39 2.02-1.16a.08.08 0 01.07 0l4.83 2.79a4.49 4.49 0 01-.68 8.11v-5.68a.79.79 0 00-.41-.67zm2.01-3.02l-.14-.09-4.78-2.78a.78.78 0 00-.78 0L9.41 9.23V6.9a.07.07 0 01.03-.06l4.83-2.79a4.5 4.5 0 016.68 4.66zM8.31 12.87L6.29 11.7a.08.08 0 01-.04-.06V6.08a4.5 4.5 0 017.38-3.46l-.14.08-4.78 2.76a.8.8 0 00-.4.68v6.73zm1.1-2.37L12 9l2.61 1.5v3L12 15l-2.6-1.5v-3z"/></svg>`;
    const overview=`<div class="flowSheet ovGrid">
      <svg class="flowWire" aria-hidden="true"></svg>
      <span class="wireBadge wireBadge1" aria-hidden="true">${MM_DOT}H3-Image</span>
      <span class="wireBadge wireBadge2" aria-hidden="true">${OAI_DOT}GPT-6.3</span>
      <div class="ovLeft">
        <div class="ovPrompt">
          <span class="ovEyebrow">${tr("Input prompt","输入提示词")}</span>
          <p class="ovQuote">${tr("“A sculptural pleated tabletop lamp with a glowing amber core.”","「一盏拥有褶皱雕塑灯罩与暖琥珀色发光内芯的台灯。」")}</p>
        </div>
        ${samples(true,"",true)}
      </div>
      <div class="ovRight">
        <span class="ovHud">${tr("PLEATS 60 · TWIST 6° · 3D WEBGL","褶皱 60 · 扭转 6° · 实时 3D")}</span>
        <button class="flowRun" data-case="fold" data-arm="dag" aria-label="${tr("Open interactive Fold No. 7 3D model","打开 Fold No. 7 交互式 3D 模型")}">
          ${clip}
          <span>${tr("INTERACTIVE 3D PREVIEW // CLICK TO ORBIT","实时 3D 模型 // 点击进入交互")}</span>
        </button>
      </div>
    </div>`;

    /* Step 2 — Dream: faithful to Nano Banana Prior 02 (left editorial title + 3 borderless denoising frames + hairline + 5 samples) */
    const dream=`<div class="dreamSheet">
      <div class="dreamTop">
        <div class="inputBrief">
          <b>${tr("Diffusion dreaming","扩散模型造梦")}</b>
          <h3>${tr("Latent<br>Denoising","潜在空间<br>去噪采样")}</h3>
          <p>${tr("Prompt: sculptural pleated lamp, warm amber core, studio daylight.","提示词：雕塑感褶皱灯罩，暖琥珀色内芯，自然棚拍光影。")}</p>
        </div>
        <div class="denoise">${[
          [tr("t = 1000 · Noise","t = 1000 · 噪声"),0],
          [tr("t = 350 · Denoise","t = 350 · 去噪"),1],
          [tr("t = 0 · Decode","t = 0 · 解码"),2]
        ].map(([label,k])=>`<figure><div class="latent"><img src="${choice}" alt=""><canvas class="dnProxy" width="22" height="20" aria-hidden="true"></canvas><i class="ovNoise" aria-hidden="true" style="background-image:url(${getSoftNoiseUrl()});background-position:${k*37}px ${k*29}px"></i></div><figcaption>${label}</figcaption></figure>`).join("")}</div>
      </div>
      <div class="dreamRule"></div>
      ${samples(false,tr("Sample","候选"))}
    </div>`;

    /* Step 3 — Select: uniform 5-sample strip + hairline + calm 2-column gallery spotlight */
    const selectStep=`<div class="selectionSheet">
      ${samples(true)}
      <div class="anchorPair">
        ${prior}
        <div class="stageNote">
          <b>${tr(`Top 1 · Candidate ${selected}`,`精选 Top 1 · 候选 ${selected}`)}</b>
          <p>${tr("Swept asymmetric pleats over a glowing ribbed core give the lamp a bold, sculptural silhouette for real-time 3D.","斜切不对称褶皱灯罩包裹暖光竖纹内芯，赋予台灯极具张力的参数化 3D 轮廓。")}</p>
        </div>
      </div>
    </div>`;

    /* Step 4 — Realize: faithful to Nano Banana Prior 03 (two-track Swiss comparison, hairline arrows, single LLM pill, borderless tinted code card) */
    function codeRow(augmented){
      const method=augmented?"dag":"llm";
      const code=augmented
        ?`pleats = 60; sweep = 1.0;\n<strong>rim = 1.01 + sweep * arc(q);</strong>\nrgb += glow * amberBounce;`
        :`pleats = 32; twist = 54°;\nshade(pleats, twist);\nexportOBJ('Fold-07.obj');`;
      return `<section class="codePath ${method}">
        <div class="codeTrackHead">
          <span>${augmented?tr("Visual-Anchor-Guided LLM coding (DAG)","视觉锚点引导的 LLM 编程（DAG）"):tr("Text-only LLM coding","纯文本 LLM 编程")}</span>
        </div>
        <div class="logicRow">
          <div class="logicInput">${augmented
            ?`<button data-study="${t.choice.selected}" aria-label="${tr("Inspect visual anchor","查看视觉锚点")}"><img src="${choice}" alt="Candidate ${selected}"></button>`
            :`<p>${tr("“sculptural pleated tabletop lamp”","「褶皱雕塑感台灯」")}</p>`}</div>
          ${thinArrow}
          <div class="logicPill">LLM</div>
          ${thinArrow}
          <pre class="snippet">${code}</pre>
          ${thinArrow}
          <button class="logicOutput" data-case="fold" data-arm="${method}" aria-label="${tr(`Inspect ${methods[method]} Fold No. 7`,`查看 ${window.I18N?window.I18N.method(method):methods[method]} 版 Fold No. 7`)}">
            ${augmented?clip:'<img src="llm/fold/cover.webp" alt="Text-only LLM 3D result">'}
          </button>
        </div>
      </section>`;
    }
    const realize=`<div class="codeSheet">${codeRow(false)}${codeRow(true)}</div>`;

    /* Step 5 — Run */
    const runStep=`<div class="runPair">
      ${prior}
      ${thinArrow}
      <figure class="runLive" data-case="fold" data-arm="dag">${clip}<figcaption>${tr("DAG · Live 3D orbit & parametric OBJ","DAG · 实时 3D 交互与参数化 OBJ 导出")}</figcaption></figure>
    </div>`;

    /* Step 6 — Compare */
    const compareStep=`<div class="gamePair">
      ${print(t.media.gad,tr("Code → Diffusion · Static render","代码 → 扩散 · 静态渲染图"))}
      <figure>${clip}<figcaption>${tr("Diffusion → Code · Interactive 3D model","扩散 → 代码 · 可交互 3D 模型")}</figcaption></figure>
      ${play}
    </div>`;

    /* Step 7 — Beyond: five more domains (Image, Game, Slides, Web, Video) */
    transfers=[
      ["rail",tr("Editable print","可编辑海报"),tr("The rings cast a warm glow across the clouds. Try changing the planet’s color.","行星光环将暖光洒向云海——点开即可实时调整星球配色。")],
      ["gum",tr("Playable game","可玩游戏"),tr("Receding rails give the candy factory depth. Jump, collect sweets and reach the gate.","延伸的轨道赋予糖果工厂空间纵深，点开即可跳跃闯关。")],
      ["canopy",tr("Editable slides","可编辑幻灯片"),tr("Layers of foliage become editable shapes in a three-slide field guide.","层叠叶片转化为三页野外指南中可单独编辑的矢量图形。")],
      ["ridge",tr("Interactive site","交互式网站"),tr("The mountain scene becomes a trail guide with selectable routes and distance units.","山脉景观摇身一变为可切换路线与里程单位的徒步指南网站。")],
      ["chase",tr("Sunset pursuit","追逐日落"),tr("The arches frame the road. Code adds a moving camera and two racing cars.","拱门框出了公路透视，代码进一步加入移动镜头与两辆竞速赛车。")]
    ].map(([id,label,note])=>({task:id==="chase"?{id,domain:"Video",...window.STUDIO[id]}:tasks.find(q=>q.id===id),label,note}));

    steps=[
      [tr("DAG","DAG"),tr("DAG: Diffusion-Augmented Generation","DAG：扩散增强的视觉编程范式"),overview,
        tr("Diffusion dreams five sculpted lamps. The LLM selects one and realizes it as a live parametric 3D object.","扩散模型先构想出五款雕塑台灯，LLM 选定其一，编写成可实时旋转与调参的 3D 模型。")],
      [tr("Dream","造梦"),tr("Dream: five candidates via diffusion","造梦：扩散模型采样五个视觉方案"),dream,
        tr("One prompt guides five studio studies. The denoising trajectory is schematic.","同一句提示词引导采样出五张构想草稿（去噪轨迹为示意图）。")],
      [tr("Select","筛选"),tr("Select: one image as a visual anchor","筛选：选定一张视觉锚点"),selectStep,
        tr("Only the prompt and the selected candidate go to the LLM Generator.","只将原始提示词与选中的候选图送入 LLM 生成器。")],
      [tr("Realize","落地"),tr("Realize: guide the code with an image","落地：以图引码，构建可执行程序"),realize,
        tr("Both programs generate a 3D lamp. The visual anchor supplies the swept asymmetric geometry and warm amber core.","两段代码都构建了 3D 台灯，但视觉锚点带来了斜切不对称褶皱轮廓与暖琥珀色内芯光影。")],
      [tr("Run","运行"),tr("Run: bring Fold No. 7 to life","运行：让 Fold No. 7 成为可交互 3D 实体"),runStep,
        tr("Orbit 360°, tune pleats, twist, sweep and glow in real time, and export the modified OBJ mesh.","支持 360° 自由旋转，实时调节褶皱数、扭转角与暖光强度，并直接导出 OBJ 网格。")],
      [tr("Compare","对比"),tr("Compare: a static render or a 3D object?","对比：静态图片，还是可交互 3D 模型？"),compareStep,
        tr("Both depict a pleated lamp. Only the coded model lets you orbit, sculpt parameters and export OBJ.","两者都呈现了褶皱台灯，但只有代码生成的版本支持旋转观察、实时调参与网格导出。")],
      [tr("Beyond","拓展"),tr("Beyond 3D: five more domains","拓展：不止 3D，覆盖六大视觉领域"),
        `<div class="beyond"><div class="sceneTabs" aria-label="${tr("Other domains","其他领域")}">${transfers.map(({task},i)=>
          `<button data-scene="${i}">${domName(task.domain)}</button>`).join("")}</div>
          <div id="scenePair"></div></div>`,""]
    ];
  }
  buildContent();

  $("stageArt").addEventListener("click",e=>{
    if(e.target.matches("video")&&!e.target.closest("button"))inspect("fold","dag");
    const study=e.target.closest("[data-study]");
    if(study)candidate(t,Number(study.dataset.study));
    const tab=e.target.closest("[data-scene]");
    if(tab){elapsed=starts[6]+Number(tab.dataset.scene)*sceneMs;playing=false;sync()}
  });
  const sceneMs=2400,starts=[0,5600,10400,13800,18600,22800,27000];
  const total=starts[6]+sceneMs*transfers.length;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const currentStep=()=>starts.filter(s=>s<=elapsed).length-1;
  const currentScene=()=>Math.min(transfers.length-1,Math.floor((elapsed-starts[6])/sceneMs));
  let scene=-1;
  function showTransfer(i){
    scene=i;
    const {task,label,note}=transfers[i];
    const n=task.pick||task.choice.selected;
    const output=task.id==="chase"
      ?`<video src="${task.outputs.dag}" poster="${task.covers.dag}" muted playsinline loop></video>`
      :task.id==="gum"
      ?`<video src="dag/gum/run.mp4" poster="dag/gum/cover.webp" muted playsinline loop></video>`
      :`<img src="${cover(task,'dag')}" alt="${html(task.title)}">`;
    $("scenePair").innerHTML=resolveMarkup(`${print(task.proposals[n-1],`H3-Image · ${tr("Candidate","候选")} 0${n}`)}
      <span class="beyondLink"><span class="beyondTag">${tr("Visual coding","视觉编程")}</span>${thinArrow}</span>
      <button ${task.id==="chase"?"data-studio":"data-case"}="${task.id}" data-arm="dag">${output}<span>${label}</span></button>`);
    toggleGroup($("stageArt").querySelector(".sceneTabs"),i);
    $("stageLine").textContent=note;
  }
  let elapsed=0,last=0,index=-1,playing=!reduced.matches,visible=false,frame=0;
  const clock=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,"0")).join(":");
  const buttons=steps.map(([name],i)=>{
    const btn=document.createElement("button");
    btn.innerHTML=`<span>${name}</span>`;
    btn.setAttribute("aria-label",`${i+1}. ${name}`);
    btn.onclick=()=>{elapsed=starts[i];playing=false;sync()};
    $("stageSteps").append(btn);
    return btn;
  });
  function updateStepButtons(){
    steps.forEach(([name],i)=>{
      buttons[i].innerHTML=`<span>${name}</span>`;
      buttons[i].setAttribute("aria-label",`${i+1}. ${name}`);
    });
    $("stageTime").textContent=`00:00 / ${clock(total)}`;
  }
  updateStepButtons();

  /* Two graceful curved terracotta threads matching Nano Banana Prior 01 */
  function drawFlowWire(){
    const sheet=$("stageArt").querySelector(".ovGrid");
    if(!sheet)return;
    const svg=sheet.querySelector(".flowWire");
    const quote=sheet.querySelector(".ovQuote");
    const picked=sheet.querySelector(".studyStrip .picked .ovThumb")||sheet.querySelector(".studyStrip .picked img");
    const strip=sheet.querySelector(".studyStrip");
    const preview=sheet.querySelector(".flowRun video");
    if(!svg||!quote||!picked||!strip||!preview){if(svg)svg.innerHTML="";return;}
    const sb=sheet.getBoundingClientRect();
    if(!sb.width||window.innerWidth<=700){svg.innerHTML="";return;}
    const qb=quote.getBoundingClientRect();
    const pb=picked.getBoundingClientRect();
    const stb=strip.getBoundingClientRect();
    const prb=preview.getBoundingClientRect();

    // Thread 1: graceful S-curve from under left side of prompt to top center of picked #02
    const x1=qb.left+30-sb.left;
    const y1=qb.bottom-sb.top+8;
    const x2=pb.left+pb.width/2-sb.left;
    const y2=pb.top-sb.top-5;
    const ym=(y1+y2)/2;
    const d1=`M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${(ym+10).toFixed(1)}, ${x2.toFixed(1)} ${(ym-10).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

    // Thread 2: graceful S-curve from right edge of candidate strip to left middle of 3D preview
    const sx1=stb.right-sb.left+6;
    const sy1=pb.top+pb.height/2-sb.top;
    const sx2=prb.left-sb.left-6;
    const sy2=prb.top+prb.height*0.5-sb.top;
    const mx=(sx1+sx2)/2;
    const d2=`M ${sx1.toFixed(1)} ${sy1.toFixed(1)} C ${mx.toFixed(1)} ${sy1.toFixed(1)}, ${mx.toFixed(1)} ${sy2.toFixed(1)}, ${sx2.toFixed(1)} ${sy2.toFixed(1)}`;

    svg.setAttribute("viewBox",`0 0 ${sb.width.toFixed(1)} ${sb.height.toFixed(1)}`);
    svg.innerHTML=`
      <path class="fwAccent fwThread1" d="${d1}"/>
      <circle class="fwAccentDot fwDot1" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2.3"/>
      <path class="fwAccent fwThread2" d="${d2}"/>
      <circle class="fwAccentDot fwDot2" cx="${sx2.toFixed(1)}" cy="${sy2.toFixed(1)}" r="2.3"/>`;
    svg.querySelectorAll("path.fwAccent").forEach(p=>{
      const l=Math.ceil(p.getTotalLength())+1;
      p.dataset.len=l;
      p.style.strokeDasharray=`${l}`;
    });
    const b1=sheet.querySelector(".wireBadge1"), b2=sheet.querySelector(".wireBadge2");
    if(b1){b1.style.left=`${((x1+x2)/2).toFixed(1)}px`;b1.style.top=`${ym.toFixed(1)}px`;}
    if(b2){b2.style.left=`${mx.toFixed(1)}px`;b2.style.top=`${((sy1+sy2)/2).toFixed(1)}px`;}
  }
  function setPathProg(el,p){
    if(!el)return;
    const l=Number(el.dataset.len)||1;
    el.style.strokeDashoffset=(l*(1-p)).toFixed(1);
    el.style.opacity=p<=0.01?"0":"";
  }
  function sync(){
    cancelAnimationFrame(frame);
    const current=currentStep();
    if(index!==current){
      index=current;
      const [stage,heading,art,line]=steps[index];
      const prefix=document.createElement("i");
      prefix.textContent=stage;
      $("stageTitle").replaceChildren(prefix,heading.slice(stage.length));
      $("stageArt").dataset.step=index;
      $("stageArt").innerHTML=resolveMarkup(art);
      scene=-1;
      $("stageLine").textContent=line;
      buttons.forEach((btn,i)=>btn.setAttribute("aria-pressed",i===index));
      if(index===0||index===1)paintDenoiseProxies($("stageArt"));
      if(index===0)requestAnimationFrame(()=>{drawFlowWire();tick()});
    }
    if(index===6&&currentScene()!==scene)showTransfer(currentScene());
    $("story").classList.toggle("running",visible&&playing);
    const film=$("stageArt").querySelector("video");
    if(film){
      if(visible&&playing)film.play().catch(()=>{});
      else film.pause();
    }
    $("playStory").textContent=playing?tr("Ⅱ  Pause","Ⅱ  暂停"):elapsed===total?tr("↺  Replay","↺  重播"):tr("▷  Play","▷  播放");
    last=performance.now();
    tick();
  }
  function tick(){
    if(visible&&playing){
      const now=performance.now();
      elapsed=Math.min(total,elapsed+(now-last));
      last=now;
      if(elapsed===total){playing=false;sync();return}
      if(currentStep()!==index||(index===6&&currentScene()!==scene)){sync();return}
      frame=requestAnimationFrame(tick);
    }
    if(index===0||index===1||index===3){
      const sheet=$("stageArt").firstElementChild;
      const time=elapsed-starts[index];
      const animate=!reduced.matches&&(time>0||playing);
      const progress=(start,duration)=>animate?Math.min(1,Math.max(0,(time-start)/duration)):1;
      if(index===0){
        const pPrompt=progress(0,450);
        const pT1=progress(320,760);
        const pPick=progress(2850,520);
        const pT2=progress(3250,820);
        const pRun=progress(3850,650);
        const prompt=sheet.querySelector(".ovPrompt");
        const right=sheet.querySelector(".ovRight");
        if(prompt)prompt.style.opacity=.2+.8*pPrompt;
        if(right){right.style.opacity=.14+.86*pRun;right.style.transform=`translateY(${(6*(1-pRun)).toFixed(1)}px)`;}
        const svg=sheet.querySelector(".flowWire");
        if(svg){
          setPathProg(svg.querySelector(".fwThread1"),pT1);
          const d1=svg.querySelector(".fwDot1");if(d1)d1.style.opacity=pT1>.9?((pT1-.9)/.1).toFixed(2):"0";
          setPathProg(svg.querySelector(".fwThread2"),pT2);
          const d2=svg.querySelector(".fwDot2");if(d2)d2.style.opacity=pT2>.9?((pT2-.9)/.1).toFixed(2):"0";
        }
        const b1=sheet.querySelector(".wireBadge1"), b2=sheet.querySelector(".wireBadge2");
        if(b1)b1.style.opacity=pT1>.25?Math.min(1,(pT1-.25)/.45).toFixed(2):"0";
        if(b2)b2.style.opacity=pT2>.25?Math.min(1,(pT2-.25)/.45).toFixed(2):"0";
        sheet.querySelectorAll(".studyStrip button").forEach((button,i)=>{
          const rv=progress(650+i*110,360);
          const dn=progress(980+i*170,1220);
          button.style.setProperty("--reveal",rv);
          button.style.setProperty("--denoise",dn);
          const isPicked=button.classList.contains("picked");
          if(animate){
            button.classList.toggle("pick-armed",isPicked&&pPick<.5);
            button.classList.toggle("pick-soft",!isPicked&&pPick>=.5);
          }else{
            button.classList.remove("pick-armed","pick-soft");
          }
        });
      }else if(index===1){
        sheet.style.setProperty("--clarity",progress(250,2200));
        sheet.querySelectorAll(".studyStrip button").forEach((button,i)=>{
          button.style.setProperty("--reveal",progress(1950+i*320,620));
        });
      }else{
        sheet.querySelectorAll(".dag .logicRow>*").forEach((node,i)=>{
          node.style.opacity=.12+.88*progress(300+i*440,680);
        });
      }
    }
    const text=`${clock(elapsed)} / ${clock(total)}`;
    if($("stageTime").textContent!==text)$("stageTime").textContent=text;
    buttons.forEach((btn,i)=>btn.style.setProperty("--filled",`${Math.max(0,Math.min(1,(elapsed-starts[i])/((starts[i+1]??total)-starts[i])))*100}%`));
  }
  if(typeof ResizeObserver!=="undefined")new ResizeObserver(()=>{if(index===0)requestAnimationFrame(()=>{drawFlowWire();tick()})}).observe($("stageArt"));
  window.addEventListener("resize",()=>{if(index===0)requestAnimationFrame(()=>{drawFlowWire();tick()})});
  $("playStory").onclick=()=>{
    if(elapsed===total)elapsed=0;
    playing=!playing;sync();
  };
  let onscreen=false;
  function visibility(){visible=onscreen&&!document.hidden&&!modal.open;sync()}
  new MutationObserver(visibility).observe(modal,{attributes:true,attributeFilter:["open"]});
  new IntersectionObserver(([entry])=>{
    onscreen=entry.intersectionRatio>=.32;visibility();
  },{threshold:[0,.32]}).observe($("story"));
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("dag:langchange",()=>{
    buildContent();
    updateStepButtons();
    index=-1;
    sync();
  });
  sync();
  $("copyBib").onclick=async()=>{
    const button=$("copyBib");
    try{
      await navigator.clipboard.writeText($("bib").textContent);
      button.textContent=tr("Copied","已复制");
    }catch{
      const range=document.createRange();
      range.selectNodeContents($("bib"));
      getSelection().removeAllRanges();getSelection().addRange(range);
      button.textContent=tr("Selected · copy manually","已选中 · 请手动复制");
    }
    setTimeout(()=>{button.textContent=tr("Copy BibTeX","复制 BibTeX")},2300);
  };
})();
