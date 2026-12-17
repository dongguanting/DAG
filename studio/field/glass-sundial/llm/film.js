'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const ctx = $('#scene').getContext('2d', {alpha:false});
  const play = $('#play'), slider = $('#scrub'), picker = $('#color');
  const originalColor = picker.value;
  const PI = Math.PI, tau = PI*2, ivory = '#fffdf1';
  const lerp = (a,b,t) => a + (b-a)*t;
  function ease(t) {
    t = Math.max(0, Math.min(1,t));
    return t*t*(3-2*t);
  }
  function rgb(hex) {
    const n = parseInt(hex.slice(1),16);
    return [n>>16, (n>>8)&255, n&255];
  }
  function paint(a,alpha=1) {
    return 'rgba('+a.join(',')+','+alpha+')';
  }
  const mix = (a,b,t) => a.map((v,i)=>Math.round(lerp(v,b[i],t)));
  const tint = (a,t,opacity=1) => paint(mix(a,[255,253,244],t),opacity);
  const deep = (a,t,opacity=1) => paint(mix(a,[17,16,23],t),opacity);
  function stops(g,array) {
    for (const [at,color] of array) g.addColorStop(at,color);
    return g;
  }
  const line = (x,y,u,v,colors)=>stops(ctx.createLinearGradient(x,y,u,v),colors);
  function wash(x,y,w,h,colors,angle=0) {
    ctx.save();
    ctx.translate(x,y); ctx.rotate(angle); ctx.scale(w,h);
    ctx.fillStyle=stops(ctx.createRadialGradient(0,0,0,0,0,1),colors);
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  function pool(x,y,w,h,c,a,angle=0) {
    wash(x,y,w,h,[[0,paint(c,a)],[.48,paint(c,a*.5)],[1,paint(c,0)]],angle);
  }
  function fill(shape,col) {ctx.fillStyle=col;ctx.fill(shape);}
  function stroke(shape,col,width) {
    ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke(shape);
  }
  // Stable fine grain for the tabletop and ground glass.
  const noise = document.createElement('canvas');
  noise.width=noise.height=384;
  const nc = noise.getContext('2d'), data=nc.createImageData(384,384);
  let seed=831;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<data.data.length;i+=4){
    data.data[i]=data.data[i+1]=data.data[i+2]=random()<.5?0:255;
    data.data[i+3]=Math.round(random()*24);
  }
  nc.putImageData(data,0,0);
  const grain=ctx.createPattern(noise,'repeat');
  function set(sun) {
    ctx.fillStyle=line(0,0,0,736,[[0,'#c8c3b9'],[.23,'#e3dacf'],[.436,'#f4ebd9'],[.438,'#fdf6e6'],[.57,'#f2eadb'],[1,'#dfd9cc']]);
    ctx.fillRect(0,0,1280,736);
    pool(430,315,750,490,[255,253,239],.66);
    pool(650,590,610,315,[255,253,246],.85);
    pool(sun.x,sun.y,416,357,[255,189,104],.53);
    pool(sun.x,321,255,85,[255,250,189],.81);
    disc(sun.x,sun.y,93);
  }
  function disc(x,y,r) {
    pool(x,y,r*1.26,r*1.26,[255,92,22],.58);
    const shape=new Path2D();
    shape.arc(x,y,r,0,tau);
    fill(shape,line(x,y-r,x,y+r,[[0,'#e9351c'],[.43,'#ff5123'],[.81,'#ff7521'],[1,'#ffb330']]));
    stroke(shape,'#fff3a398',1.3);
  }
  function arch(w,h) {
    const p=new Path2D();
    p.moveTo(-w,0);p.lineTo(-w,w-h);p.arc(0,w-h,w,PI,tau);
    p.lineTo(w,0);p.closePath();return p;
  }
  function footprint(p,sun) {
    const dx=(p.x-sun.x)*.46;
    const angle=Math.atan2(145,dx);
    pool(p.x+dx*.5,p.y+67,Math.hypot(dx,145)*.8,p.w*.62,[71,60,54],.13,angle);
    pool(p.x+dx*.54,p.y+67,Math.hypot(dx,145)*.7,p.w*.5,p.c,.18,angle);
    pool(p.x,p.y+7,p.w*1.34,24,[76,51,27],.33,p.k);
    pool(p.x,p.y+5,p.w*1.18,12,p.c,.6,p.k);
    for (const side of [-1,1]) {
      const x=p.x+side*p.w, y=p.y+p.k*side*p.w;
      pool(x+dx*.33,y+45,Math.hypot(dx,145)*.54,7,p.c,.22,angle);
      pool(x+dx*.23,y+31,Math.hypot(dx,145)*.34,3,[255,254,209],.83,angle);
    }
  }
  function pane({x,y,w,h,k,c},sun) {
    ctx.save();
    ctx.transform(1,k,0,1,x,y);
    const path=arch(w,h);
    const d=k<0?-12:12;
    const rim=line(0,-h,0,3,[[0,tint(c,.61)],[.05,deep(c,.12)],[.28,tint(c,.27)],[.6,deep(c,.27)],[.94,tint(c,.33)],[1,deep(c,.6)]]);
    ctx.save();
    ctx.translate(d,-10);
    fill(path,tint(c,.48,.27));
    stroke(path,deep(c,.32,.77),1.65);
    ctx.restore();
    for (let i=10;i>=1;i--) {
      ctx.save();ctx.translate(d*i/10,-i);
      stroke(path,rim,1.7);
      ctx.restore();
    }
    ctx.save();
    ctx.clip(path);
    // Offset the image of the sun inside the glass.
    let u=sun.x-x;
    if (Math.abs(u)<w+121) {
      disc(u*.88,sun.y-y-u*k+13,88);
    }
    fill(path,line(-w,-h,w,0,[
      [0,tint(c,.45,.86)],[.16,paint(c,.67)],[.37,tint(c,.14,.53)],
      [.59,paint(c,.38)],[.81,paint(c,.65)],[1,deep(c,.18,.69)]
    ]));
    fill(path,line(-w,0,w,0,[
      [0,deep(c,.61,.79)],[.017,paint(c,.85)],[.046,tint(c,.72,.45)],
      [.11,paint(c,.18)],[.37,tint(c,.84,.08)],[.65,tint(c,.92,.28)],
      [.91,paint(c,.06)],[.951,tint(c,.46,.6)],[.99,deep(c,.42,.81)],[1,ivory]
    ]));
    fill(path,line(0,-h,0,0,[
      [0,ivory],[.016,tint(c,.33,.29)],[.41,paint(c,.02)],
      [.74,paint(c,.24)],[.917,deep(c,.09,.54)],[.951,tint(c,.58,.67)],
      [.965,deep(c,.18,.79)],[.991,deep(c,.52,.93)],[1,tint(c,.87)]
    ]));
    const flare=Math.max(-w*.77,Math.min(w*.77,u*.35));
    pool(flare,-h*.43,52,h*.66,[255,255,230],.2,.23);
    pool(flare,-12,w*.71,6,[255,255,219],.89);
    stroke(path,tint(c,.91,.49),13);
    stroke(path,paint(c,.9),8);
    stroke(path,'#fffee2cf',4.3);
    stroke(path,deep(c,.42,.8),2);
    ctx.globalAlpha=.81;fill(path,grain);
    ctx.restore();
    const inset=arch(w-7,h-7);
    stroke(inset,line(0,-h,0,0,[[0,'#ffffffed'],[.38,'#ffffff12'],[1,tint(c,.84,.65)]]),1.45);
    pool(-w*.66,-h+w*.25,19,2.4,[255,255,234],1,-.71);
    ctx.restore();
  }
  // Each projection is a paired lens. All six lobes share the same
  // centre once the three beams line up.
  const lobe=new Path2D();
  lobe.moveTo(-31,0);
  lobe.bezierCurveTo(52,-92,184,-111,224,-27);
  lobe.bezierCurveTo(265,64,101,111,-31,0);
  lobe.closePath();
  function projection(p,i,t) {
    const side=i-1, start=[287,635,976][i];
    const q=ease((t-[.55,.22,.84][i])/(4.25-[.55,.22,.84][i]));
    const arch=Math.sin(PI*q);
    const x=lerp(start,640,q)+arch*(i===1?-48:17);
    const y=lerp([542,605,537][i],565,q)+arch*(i===1?-62:22);
    const angle=PI/2-side*PI/3+(1-q)*[.52,.47,-.53][i];
    const c=p.c, scale=.65+.35*q;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,.56*scale);
    ctx.rotate(angle);
    pool(0,0,302,155,c,.34);
    for(let j=0;j<2;j++) {
      ctx.rotate(PI);
      ctx.globalCompositeOperation='multiply';
      fill(lobe,line(0,0,225,0,[
        [0,tint(c,.38,.57)],[.27,paint(c,.64)],[.65,paint(c,.83)],
        [.86,paint(c,.93)],[1,tint(c,.29,.94)]
      ]));
      ctx.globalCompositeOperation='source-over';
      stroke(lobe,paint(c,.31),11);
      stroke(lobe,tint(c,.73,.9),3);
      ctx.save();
      ctx.clip(lobe);
      pool(137,-30,109,37,[255,253,194],.38,-.15);
      for(const [factor,offset,width,alpha] of [[.94,6,4,.77],[.9,10,1.6,.94],[.8,29,6,.34]]) {
        ctx.save();ctx.translate(offset,-4);ctx.scale(factor,factor);
        stroke(lobe,tint(c,.93,alpha),width);
        ctx.restore();
      }
      pool(193,-44,41,5,[255,255,220],.93,.67);
      ctx.restore();
    }
    ctx.restore();
  }
  function draw(t) {
    const a=ease(t/4.25);
    const sun={x:222+831*a,y:233-133*Math.sin(a*PI)};
    const panes=[
      {x:399,y:402,w:111,h:259,k:.174,c:rgb('#ff9808')},
      {x:637,y:433,w:115,h:326,k:-.055,c:rgb(picker.value)},
      {x:872,y:401,w:111,h:263,k:-.182,c:rgb('#ee4677')}
    ];
    set(sun);
    for(const p of panes) footprint(p,sun);
    panes.forEach((p,i)=>projection(p,i,t));
    const heat=ease((t-3.1)/1.15);
    pool(640,565,107,58,[255,242,174],heat*.83);
    pool(640,565,53,29,[255,255,232],heat);
    pool(640,565,85,3,[255,255,240],heat*.99);
    for(const i of [0,2,1]) pane(panes[i],sun);
    ctx.globalAlpha=.3;
    ctx.fillStyle=grain;ctx.fillRect(0,0,1280,736);
    ctx.globalAlpha=1;
  }
  let time=0, playing=false, epoch=0, frame=0;
  function render(t){
    time=Math.min(5,Math.max(0,Number(t)||0));
    draw(time);
    slider.value=time;
    $('output').textContent=time.toFixed(2)+' / 5.00';
  }
  function toggle(on) {
    cancelAnimationFrame(frame);
    playing=on;
    play.setAttribute('aria-label',on?'Pause':time===5?'Replay':'Play');
    play.querySelector('path').setAttribute('d',on?'M4 3H8V17H4ZM12 3H16V17H12Z':'M5 2L18 10L5 18Z');
    if(on) {
      if(time===5) render(0);
      epoch=performance.now()-time*1000;
      frame=requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    render((now-epoch)/1000);
    if(time>=5) toggle(false);
    else frame=requestAnimationFrame(tick);
  }
  function seek(t) {render(t);toggle(false);}
  play.onclick=()=>toggle(!playing);
  slider.oninput=()=>seek(slider.value);
  picker.oninput=()=>render(time);
  $('#reset').onclick=()=>{picker.value=originalColor;seek(0);};
  window.film={
    seek, state:()=>({time,playing,color:picker.value}),
    clean:active=>document.body.classList.toggle('clean',!!active)
  };
  seek(0);
})();
