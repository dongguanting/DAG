"use strict";

(() => {
  const categories = {
    Game:["Games","游戏"], "3D":["3D models","3D 模型"], Web:["Web","网页"],
    Video:["Videos","视频"], Image:["Images","图像"], Slides:["Slides","幻灯片"]
  };
  const first = ["blue-hour-records","column-wheel","lumen-arcade",
    "sunrooms","leaf-portrait","laguna-run","princeton-portrait","crema-lab","monkey-king",
    "monument","synth","rainport","orrery-steps","blackhole","marble","dust","reef","brocade",
    "modular-keyboard","deepsea-observatory","chase"];
  const projects = new Map(galleryItems.map(item => [item.id,item]));
  const order = [...new Set([...first,...projects.keys()])].filter(id => projects.has(id));
  const search = $("query"), screening = $("screening"), film = screening.querySelector("video");
  let category = "", mode = "dag", results = [], shareTimer;
  const arrow = '<svg width="21" height="21" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 16 16 4M5 4h11v11"/></svg>';
  const label = (id,en,zh) => {$(id).textContent=tr(en,zh)};
  const nameOf = p => studioTitle(p.id,p.title);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const features = [
    ["orrery-steps","Turn the bridges. Align the stairs. Solve three puzzles above the clouds.","转动铜桥，借视角连起断阶。穿过三道谜题，登上云端天文台。"],
    ["column-wheel","Start the chronograph and separate its layers to see the gears at work.","启动计时，逐层拆开表壳，观察齿轮如何传动。"],
    ["laguna-run","Steer through the canals and hit the gates to charge your next boost.","穿过水城拱桥，沿着浮门中心加速冲刺。"],
    ["reef","Follow a school of fish through a sunlit reef. Compare four takes on the same scene.","跟随鱼群游入光影交错的珊瑚礁，对比同一场景的四种呈现。"]
  ];
  const stage = $("featured"), backdrop = stage.querySelector(".heroFilm"), reel = $("heroVideo");
  const reelCards = new Map(), playing = new Set();
  let slide=0, timer, heroVisible=false, paused=reduced.matches||!!navigator.connection?.saveData;
  const blocked = ()=>paused || document.hidden || modal.open || screening.open;

  function updateFeature(){
    const [id,en,zh]=features[slide], p=projects.get(id), name=nameOf(p);
    stage.dataset.project=id;
    label("heroTitle",name,name);
    label("genre",domName(p.domain),domName(p.domain));
    label("introText",en,zh);
    label("launch",p.domain==="Game"?"Play game":"Explore",p.domain==="Game"?"试玩游戏":"打开作品");
    $("launch").hash=id;
    $("showFilm").querySelector("span").textContent=tr("Preview","看实机");
    const src="gallery-assets/"+id+"-feature";
    screening.setAttribute("aria-label",name);
    film.setAttribute("aria-label",name);
    const movie=slide ? src+".mp4":"gallery-assets/orrery.mp4";
    if(film.getAttribute("src")!==movie) film.src=movie;
    if(reel.dataset.src!==src+".mp4"){
      reel.classList.remove("ready");
      reel.dataset.src=src+".mp4";
      reel.pause();
      backdrop.querySelector("source").srcset=slide?src+".webp":"gallery-assets/sun-gate-sm.webp";
      backdrop.querySelector("img").src=slide?src+".webp":"gallery-assets/sun-gate.webp";
    }
    for(const [i,btn] of [...$("featureSteps").children].entries()){
      btn.setAttribute("aria-pressed",i===slide);
      btn.setAttribute("aria-label",nameOf(projects.get(features[i][0])));
    }
    syncMotion();
  }
  function advance(step){
    slide=(slide+step+features.length)%features.length;
    updateFeature();
  }
  features.forEach((_,i)=>{
    const button=document.createElement("button");
    button.onclick=()=>advance(i-slide);
    $("featureSteps").append(button);
  });
  function tryPlaying(v){
    if(v.paused)v.play().catch(()=>v.classList.remove("ready"));
  }
  reel.onplaying=()=>reel.classList.add("ready");
  function syncMotion(){
    clearTimeout(timer);
    const stop=blocked();
    const title=paused?tr("Play previews","播放预览"):tr("Pause previews","暂停预览");
    for(const btn of document.querySelectorAll("[data-motion]")){
      btn.setAttribute("aria-label",title);
      btn.title=title;
      btn.textContent=paused?"▶":"Ⅱ";
    }
    if(heroVisible&&!stop){
      if(reel.getAttribute("src")!==reel.dataset.src) reel.src=reel.dataset.src;
      tryPlaying(reel);
      timer=setTimeout(()=>advance(1),7200);
    }else reel.pause();
    syncTiles();
  }
  for(const btn of document.querySelectorAll("[data-motion]")) btn.onclick=()=>{
    paused=!paused;
    syncMotion();
  };
  let startX;
  backdrop.addEventListener("touchstart",e=>startX=e.touches[0].clientX,{passive:true});
  backdrop.addEventListener("touchend",e=>{
    const dx=e.changedTouches[0].clientX-startX;
    if(Math.abs(dx)>50)advance(dx<0?1:-1);
  });
  reduced.onchange=()=>{paused=reduced.matches;syncMotion()};
  new IntersectionObserver(([entry])=>{
    heroVisible=entry.intersectionRatio>=.18;syncMotion();
  },{threshold:[0,.18]}).observe(stage);
  document.addEventListener("visibilitychange",syncMotion);
  const dialogState=new MutationObserver(syncMotion);
  for(const dialog of [screening,modal]) dialogState.observe(dialog,{attributes:true,attributeFilter:["open"]});

  // Keep a small decoder budget even when a whole row scrolls into view.
  function syncTiles(){
    const targets=blocked()?[]:[...reelCards].sort((a,b)=>b[1]-a[1]).slice(0,innerWidth<=700?1:3).map(([v])=>v);
    for(const v of playing) if(!targets.includes(v)){v.pause();playing.delete(v)}
    for(const v of targets){
      if(!v.src){
        v.onplaying=()=>v.classList.add("ready");
        v.src=v.dataset.src;
      }
      playing.add(v);
      tryPlaying(v);
    }
  }
  const inView=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(e.intersectionRatio>=.32 && e.target.isConnected)reelCards.set(e.target,e.intersectionRatio);
      else reelCards.delete(e.target);
    }
    syncTiles();
  },{threshold:[0,.32,.6,.9]});
  function watchTiles(){
    for(const v of $("projectGrid").querySelectorAll("video")){
      inView.observe(v);
      const card=v.closest(".galleryTile")||v.parentElement;
      card.onpointerenter=()=>{if(reelCards.has(v)){reelCards.set(v,2);syncTiles()}};
      card.onpointerleave=()=>{if(reelCards.has(v))reelCards.set(v,1)};
    }
  }

  const clips = {
    dag: new Set("blackhole blue-hour-records brocade chase column-wheel crema-lab deepsea-observatory drift fleet glass-sundial glider gray-harbor-beacon gum laguna-run lens lumen-arcade marble modular-keyboard monument orrery-steps paper-boat-fold phase planetary rainport reef run shadow-bridge snowsummit sprint sunrooms tank transparent-capsule-machine windcut-circuit zero-gravity-breakfast".split(" ")),
    llm: new Set("blackhole blue-hour-records brocade chase column-wheel crema-lab fleet glass-sundial gray-harbor-beacon gum laguna-run lumen-arcade orrery-steps paper-boat-fold phase reef shadow-bridge sunrooms tank transparent-capsule-machine windcut-circuit zero-gravity-breakfast".split(" "))
  };
  function tile(p) {
    const name = html(nameOf(p));
    const key=p.id+"-"+mode;
    const revision=mode==="dag" && p.studio && STUDIO[p.id].turnarounds ? "?v=1216-contour" : "";
    const src="gallery-assets/thumbs/"+key+".webp"+revision;
    const preview=clips[mode].has(p.id)?`<video data-src="gallery-assets/${key}.mp4" aria-hidden="true" playsinline muted loop preload="none"></video>`:"";
    const style = p.portrait ? " portrait" : p.domain==="Slides" ? " deck" : "";
    return `<a id="${p.id}" href="#${p.id}" class="galleryTile${style}" data-open aria-haspopup="dialog">
      <span class="tileMedia"><img src="${html(src)}" loading="lazy" decoding="async" width="640" height="360" alt="">${preview}</span>
      <span class="tileLine"><span><small>${html(domName(p.domain))}</small><strong>${name}</strong></span></span></a>`;
  }

  function filter() {
    const tokens = search.value.toLowerCase().trim().split(/\s+/);
    results = order.filter(id => {
      const p = projects.get(id);
      if (category && category !== p.domain) return false;
      const text = [p.title,titleZh(id),id,p.domain,p.studio?STUDIO[id].brief:tasks.find(t=>t.id===id).brief,...categories[p.domain]].join(" ").toLowerCase();
      return tokens.every(word=>text.includes(word));
    });
    $("categoryMenu").value=category;
    for (const b of $("categories").children) b.setAttribute("aria-pressed",b.dataset.category===category);
    inView.disconnect();
    reelCards.clear();
    syncTiles();
    $("projectGrid").innerHTML = results.map(id=>tile(projects.get(id))).join("");
    watchTiles();
    $("resultCount").textContent = String(results.length);
    $("noResults").hidden = results.length > 0;
  }

  function render() {
    document.title = tr("Gallery","作品画廊")+" · DAG";
    const metaDesc=document.querySelector('meta[name="description"]');
    if(metaDesc)metaDesc.content=tr("Explore DAG games, 3D models, websites, videos, posters and slide decks. Try the programs and compare four ways to create each project.","探索 DAG 作品画廊：交互式游戏、3D 模型、网页、视频、海报与幻灯片，对比四种生成范式。");
    const ogTitle=document.querySelector('meta[property="og:title"]');
    if(ogTitle)ogTitle.content=tr("DAG Gallery","DAG 作品画廊");
    label("wordmark","Gallery","画廊");
    label("skip","Skip to projects","跳到作品列表");
    updateFeature();
    screening.querySelector("button").setAttribute("aria-label",tr("Close preview","关闭预览"));
    label("jump",`Browse ${order.length} projects`,`浏览全部 ${order.length} 件作品`);
    label("indexLink","Projects","作品");
    label("processLink","Process","创作过程");
    label("homeLink","Read Blog","返回博客");
    label("toTop","Back to top ↑","回到顶部 ↑");
    label("worksTitle","Project gallery","作品画廊");
    $("resultCount").setAttribute("aria-label",tr("Number of projects","作品数量"));
    for(const btn of document.querySelectorAll("[data-mode]")){
      btn.textContent = methName(btn.dataset.mode);
      btn.title = tr("Show covers from ","展示封面 · ")+btn.textContent;
    }
    document.querySelector(".previewModes").setAttribute("aria-label",tr("Cover comparison","封面版本对比"));
    search.placeholder = tr("Search","搜索作品");
    search.setAttribute("aria-label", search.placeholder);
    $("categories").setAttribute("aria-label",tr("Filter by category","按分类筛选"));
    $("categories").innerHTML = `<button data-category="">${tr("All","全部")}</button>`+
      Object.entries(categories).map(([key,labels])=>`<button data-category="${key}">${tr(...labels)}</button>`).join("");
    $("categoryMenu").setAttribute("aria-label",$("categories").getAttribute("aria-label"));
    $("categoryMenu").replaceChildren(...Array.from($("categories").children, b=>new Option(b.textContent,b.dataset.category)));
    $("noResults").querySelector("p").textContent = tr("No projects match your search.","没有找到匹配的作品。");
    $("noResults").querySelector("button").textContent = tr("Clear filters","清除筛选");
    modal.querySelector(".close").setAttribute("aria-label",tr("Close dialog","关闭作品"));
    for (const [id,en,zh] of [["prevCase","Previous project","上一件作品"],["nextCase","Next project","下一件作品"]]){
      $(id).setAttribute("aria-label",tr(en,zh));
      $(id).title=tr(en,zh);
    }
    label("processTitle","Inside Sunrooms","昼夜公寓的创作过程");
    label("compareLink","Compare results","对比四路结果");
    renderChapters();
    filter();
  }
  function revealResults() {
    // Keep the first match in reach even when filtering a deeply scrolled grid.
    if ($("works").getBoundingClientRect().top < -8) $("works").scrollIntoView({behavior:"instant"});
  }
  $("categoryMenu").onchange=e=>{
    category=e.target.value;
    filter();
    revealResults();
  };
  document.querySelector(".previewModes").addEventListener("focusin", e=>{
    if (!e.target.matches(":focus-visible")) return;
    const r=e.target.getBoundingClientRect();
    if (r.top<80 || r.bottom>innerHeight-12) e.target.scrollIntoView({block:"center",behavior:"instant"});
  });
  $("categories").onclick = e => {
    const btn=e.target.closest("button");
    if (!btn) return;
    category=btn.dataset.category;
    filter();
    revealResults();
    btn.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});
  };
  for (const btn of document.querySelectorAll("[data-mode]")) btn.onclick=()=>{
    mode=btn.dataset.mode;
    for (const b of btn.parentElement.children) b.setAttribute("aria-pressed",b===btn);
    filter();
  };
  const previewModesEl=document.querySelector(".previewModes"), catalogTopEl=document.querySelector(".catalogTop"), worksEl=$("works");
  function syncFloatingMode(){
    if(!previewModesEl||!catalogTopEl||!worksEl)return;
    const topRect=catalogTopEl.getBoundingClientRect(), worksRect=worksEl.getBoundingClientRect();
    const shouldFloat=topRect.bottom<0 && worksRect.bottom>180;
    previewModesEl.classList.toggle("is-floating",shouldFloat);
  }
  window.addEventListener("scroll",syncFloatingMode,{passive:true});
  window.addEventListener("resize",syncFloatingMode,{passive:true});
  syncFloatingMode();
  search.oninput = ()=>{filter();revealResults()};
  $("noResults").querySelector("button").onclick=()=>{
    category=""; search.value=""; filter(); search.focus();
  };
  document.addEventListener("keydown",e=>{
    if (modal.open||screening.open||e.altKey||e.ctrlKey||e.metaKey||e.target===search) return;
    if (e.key==="/"){
      e.preventDefault();
      $("works").scrollIntoView({behavior:"instant"});
      search.focus({preventScroll:true});
      search.select();
    }
  });
  $("showFilm").onclick=()=>{
    screening.showModal();
    film.currentTime=0;
    film.play().catch(()=>{film.controls=true});
  };
  screening.querySelector("button").onclick=()=>screening.close();
  screening.onclick=e=>{if(e.target===screening)screening.close()};
  screening.onclose=()=>film.pause();

  // Fragment links also work in the offline copy, without a server or a router.
  const current=()=>location.hash.slice(1);
  const listings=()=>results.includes(current()) ? results : order;
  function route() {
    const p = projects.get(current());
    if (!p) {
      if(modal.open) dismiss();
      return;
    }
    const arm=history.state?.arm || "dag";
    if(p.studio) openStudio(p.id,arm);
    else inspect(p.id,arm);
    clearTimeout(shareTimer);
    label("shareCase","Copy link","复制链接");
    $("prevCase").hidden=$("nextCase").hidden=listings().length<2;
  }
  document.querySelector("main").addEventListener("click",e=>{
    const a=e.target.closest("[data-open]");
    if (!a||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
    e.preventDefault();
    history.pushState({fromGrid:true,arm:a.classList.contains("galleryTile")?mode:"dag"},"",a.hash);
    route();
  });
  function adjacent(step) {
    const ids=listings(), index=ids.indexOf(current());
    const id=ids[(index+step+ids.length)%ids.length];
    history.replaceState(history.state,"","#"+id);
    route();
  }
  $("prevCase").onclick=()=>adjacent(-1);
  $("nextCase").onclick=()=>adjacent(1);
  $("shareCase").onclick=async()=>{
    try {
      await navigator.clipboard.writeText(location.href);
      label("shareCase","Copied","已复制");
      clearTimeout(shareTimer);
      shareTimer=setTimeout(()=>label("shareCase","Copy link","复制链接"),1600);
    } catch {
      window.prompt(tr("Project link","作品链接"),location.href);
    }
  };
  modal.addEventListener("close",()=>{
    if(!modal.open && projects.has(current())){
      if(history.state?.fromGrid) history.back();
      else history.replaceState(null,"",location.href.split("#")[0]);
    }
  });

  // Three real stages of one study, with manual controls at every width.
  const process=$("process");
  let selected=-1, manualY=null;
  function chapter(i) {
    if(i===selected) return;
    selected=i;
    [...$("chapters").children].forEach((el,j)=>el.setAttribute("aria-pressed",i===j));
    [...$("processView").children].forEach((el,j)=>{
      el.classList.toggle("visible",i===j);
      el.setAttribute("aria-hidden",i!==j);
    });
  }
  function renderChapters() {
    const d=STUDIO.sunrooms;
    const stages=[
      [tr("Start with a brief","从文字出发"),tr("The first program uses only the description of two apartments and the path of the sun.","先只给两套户型和太阳轨迹的文字说明，写出第一版程序。"),d.covers.llm],
      [tr("Choose one of five images","从五张图中选一张"),tr("In the fifth study, shadows cross the rugs and table from two window walls.","第五张候选图里，两面窗户的影子落在地毯和餐桌上。"),d.proposals[d.pick-1]],
      [tr("Build the rooms in 3D","用代码重建房间"),tr("The second program uses that view as a reference. Drag the clock to move the shadows across the floor.","新程序借鉴了这张图的空间布局。拖动时间轴，观察窗影如何扫过地板。"),d.covers.dag]
    ];
    $("chapters").innerHTML=stages.map(([head,body],i)=>`<button class="chapterBtn" aria-controls="processView"><span class="stepNum">0${i+1}</span><b>${head}</b><span>${body}</span></button>`).join("");
    $("processView").innerHTML=stages.map(([head,,src])=>`<img src="${src}" alt="${html(head)}" loading="lazy">`).join("");
    selected=-1;chapter(0);
    [...$("chapters").children].forEach((btn,i)=>btn.onclick=()=>{manualY=scrollY;chapter(i)});
  }
  function trackChapter(){
    const extra=process.offsetHeight-innerHeight;
    if (extra<innerHeight*.9 || (manualY!==null&&Math.abs(scrollY-manualY)<100)) return;
    manualY=null;
    const y=-process.getBoundingClientRect().top;
    if(y>=0 && y<=extra)chapter(Math.min(2,Math.floor(y/extra*3)));
  }
  window.addEventListener("hashchange",route);
  window.addEventListener("dag:langchange",render);
  window.addEventListener("scroll",trackChapter,{passive:true});
  render();route();
})();
