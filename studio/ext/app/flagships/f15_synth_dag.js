'use strict';
// Portable tape synthesizer. Geometry and picking share the same panel units.
(function () {
  const { cv, W, H } = window.DAGApp;
  const A = window.DAGAudio;
  const width = 1344, height = 756, scale = W / width;
  const pi = Math.PI, tau = pi * 2;
  const clamp = v => Math.min(1, Math.max(0, v));
  const whites = [60, 62, 64, 65, 67, 69, 71, 72];
  const black = [[302, 61], [425.5, 63], [669.5, 66], [793, 68], [916, 70]];
  const notes = [60, 63, 67, 70, 65, 68, 72, 70, 61, 64, 67, 71, 66, 69, 72, 63];
  const bindings = {};
  [...'AWSEDFTGYHUJK'].forEach((k, i) => bindings['Key' + k] = 60 + i);
  whites.forEach((m, i) => bindings['Digit' + (i + 1)] = m);
  const centers = [208.4, 318, 427.6, 537.2];
  const names = ['cutoff', 'flutter', 'reverb', 'tempo'];
  const defaults = [0.65, 0.25, 0.38, 0.48];
  const lit = [0, 2, 6, 7, 9, 11, 12];
  const liveLit = [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15];
  const pads = Array.from({length: 16}, (_, i) => ({
    x: 673.05 + 66.25 * (i % 8), y: i < 8 ? 363 : 426.9,
    coral: i === 2 || i === 6 || i === 11
  }));
  const st = {};
  const bpm = () => 78 + 86 * st.knobs[3];
  function setParams() {
    A.setParams(Object.fromEntries(names.map((name, i) => [name, st.knobs[i]])));
  }
  function reset() {
    const liveStart = !window.DAGApp.still;
    Object.assign(st, {
      t: 0, playing: liveStart, autoKnob: liveStart, step: 0, fraction: 0, knobs: defaults.slice(),
      pads: pads.map((_, i) => (liveStart ? liveLit : lit).includes(i)), drag: -1, pressed: -1, slide: false,
      held: new Map(),
      arp: [], strikes: new Map(), vu: .73, velocity: 0, pulse: 0, motor: liveStart ? 1 : 0,
      reel: 0, live: liveStart ? 1 : 0, release: 0, wave: null, peak: .16
    });
    setParams();
    if (liveStart) {
      st.strikes.set(notes[0], .28);
      st.pulse = .88;
    }
  }

  // Keep the grain buffer, shadows and compositing on the same raster backend.
  // This also avoids frame stalls on software GL with many small blurred paths.
  const context = c => c.getContext('2d', { willReadFrequently: true });
  let g = context(cv);
  function surface(w, h, density, paint) {
    const c = document.createElement('canvas');
    c.width = Math.round(w * density);
    c.height = Math.round(h * density);
    const prev = g;
    g = context(c);
    g.scale(density, density);
    paint();
    g = prev;
    return c;
  }
  function colors(gradient, stops) {
    stops.forEach((s, i) => {
      if (typeof s === 'string') gradient.addColorStop(i / (stops.length - 1), s);
      else gradient.addColorStop(s[0], s[1]);
    });
    return gradient;
  }
  const lin = (x,y,u,v,...stops) => colors(g.createLinearGradient(x,y,u,v), stops);
  const vert = (y,v,...stops) => lin(0,y,0,v,...stops);
  const rad = (x,y,r,...stops) => colors(g.createRadialGradient(x,y,0,x,y,r), stops);
  const metal = (x,y,angle,...stops) => colors(g.createConicGradient(angle,x,y), stops);
  function fill(color) {
    g.fillStyle = color;
    g.fill();
  }
  function stroke(color, w = 1) {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.stroke();
  }
  function box(x,y,w,h,r,c) {
    g.beginPath();
    g.roundRect(x,y,w,h,r);
    if (c) fill(c);
  }
  function disc(x,y,r,c) {
    g.beginPath();
    g.arc(x,y,r,0,tau);
    if (c) fill(c);
  }
  function line(x,y,u,v,c,w) {
    g.beginPath();
    g.moveTo(x,y);
    g.lineTo(u,v);
    stroke(c,w);
  }
  function shadow(x, y, blur, color) {
    const m = g.getTransform();
    const d = Math.hypot(m.a, m.b);
    g.shadowOffsetX = x * d;
    g.shadowOffsetY = y * d;
    g.shadowBlur = blur * d;
    g.shadowColor = color;
  }
  function clean() { g.shadowColor = 'transparent'; }
  function halo(x,y,rx,ry,...stops) {
    g.save();
    g.translate(x,y);
    g.scale(rx,ry);
    disc(0,0,1,rad(0,0,1,...stops));
    g.restore();
  }

  let seed = 7581;
  function rnd() {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  function grain(w,h,amplitude) {
    const data = g.createImageData(w,h);
    const p = data.data;
    for (let i=0; i<p.length; i+=4) {
      const v = rnd() + rnd() - 1;
      p[i] = p[i+1] = p[i+2] = v > 0 ? 255 : 0;
      p[i+3] = Math.abs(v) * amplitude;
    }
    g.putImageData(data,0,0);
  }
  function stone() {
    const field = Float32Array.from({length: 65536}, () => rnd() * 2 - 1);
    function noise(x,y) {
      const u = Math.floor(x), v = Math.floor(y);
      const i = (u + v * 271) & 65535;
      let a = x-u, b = y-v;
      a *= a*(3-2*a);
      b *= b*(3-2*b);
      return (field[i]*(1-a) + field[(i+1)&65535]*a)*(1-b)
        + (field[(i+271)&65535]*(1-a) + field[(i+272)&65535]*a)*b;
    }
    function ramp(x) {
      const t = clamp(x);
      return t*t*(3-2*t);
    }
    // A broad upper-left light casts a softer shadow as the edge recedes.
    function penumbra(x,y) {
      const dx = Math.max(x-1226,0), dy = Math.max(y-673,0);
      const across = dx/61, down = dy/52;
      const dist = Math.hypot(across,down);
      const density = 125 - 27*ramp((x-1100)/120);
      const left = ramp((x-149)/(57+dy*1.42));
      const top = ramp((y-116)/(55+dx*1.85));
      return density * left * top * Math.exp(-Math.pow(dist,1.28));
    }
    const data = g.createImageData(width,height);
    const p = data.data;
    for (let y=0,i=0; y<height; ++y) {
      for (let x=0; x<width; ++x,i+=4) {
        const dx = (x-230)/1180, dy = (y-50)/690;
        const shade = Math.min(1.27, Math.hypot(dx,dy));
        const fine = noise(x*.34,y*.34);
        const f = noise(x/13 + fine*.16,y/11);
        const cloud = noise(x/38 + f*.22,y/42+fine*.09);
        const fold = noise(x/23+.26*f+.1*fine,y/16+.4*cloud+.15*f);
        const vein = Math.max(0,1-16*Math.abs(fold+.15*f+.15)) * Math.max(0,cloud-.15);
        const crystal = noise(.72*x,.64*y);
        const n = (rnd()+rnd()+rnd()-1.5)*6.2 + 3.1*f + 4.1*cloud + 3*fine
          + 5*noise(x/95,y/125) - 30*vein + 9*fold*fold*cloud
          - 32*Math.max(0,f+crystal*.6-.84) + 34*Math.max(0,crystal+fold*.7-1);
        const direct = 221.5 - shade*26 - 10*ramp((x-1100)/185)
          + 15*ramp((x-800)/490)*ramp((y-160)/417)
          + 3*ramp((y-407)/164)*(1-ramp(x/180)) + 4*ramp((x-680)/335)*(1-ramp(y/145))
          - 11*ramp((x-1010)/206)*ramp((y-625)/99)
          + 6*ramp((y-370)/120)*(1-ramp((y-550)/170))*(1-ramp(x/350));
        const l = direct + n - penumbra(x,y);
        p[i] = l;
        p[i+1] = l - 4 - shade*3.6;
        p[i+2] = l - 12 - shade*5.7;
        p[i+3] = 255;
      }
    }
    g.putImageData(data,0,0);
    for (let i=0; i<10000; i++) {
      const x = rnd()*width, y = rnd()*height;
      const r = .25 + 1.8*rnd()**5;
      g.beginPath();
      g.ellipse(x,y,r,r*(.26+.65*rnd()),rnd()*pi,0,tau);
      fill(rnd() < .5 ? '#4a342438' : penumbra(x,y)>35 ? '#d0c2ae2c' : '#fffcee52');
    }
    // Pitted aggregates lit from the upper left.
    for (let i=0; i<2900; i++) {
      const x=rnd()*width, y=rnd()*height;
      const d=.45+2.9*rnd()**4;
      const shadowed = penumbra(x,y)>40;
      g.save();
      g.translate(x,y);
      g.rotate((rnd()-.5)*pi);
      g.scale(d,d*(.35+.52*rnd()));
      g.beginPath();
      for(let j=0;j<10;j++) {
        const a=j*tau/10, r=.43+rnd()*.83;
        g.lineTo(r*Math.cos(a),r*Math.sin(a));
      }
      g.closePath();
      fill(lin(0,-1,.15,1,'#422e1c69','#58472e19',shadowed?'#a6947c44':'#fffef2a3'));
      g.restore();
    }
    for (let i=0; i<470; i++) {
      let x = rnd()*width, y = rnd()*height;
      const a = rnd()*pi;
      const length = 5+rnd()*19;
      const pigment = rnd() < .45 ? '#432e1b22' : penumbra(x,y)>35 ? '#fff9e611' : '#fff9e63c';
      for (let j=0; j<length; j++) {
        x += Math.cos(a)+rnd()*1.8-.9;
        y += Math.sin(a)+rnd()*1.8-.9;
        disc(x,y,rnd()*1.3,pigment);
      }
    }
  }

  function screw(x,y,r,rot) {
    g.save();
    g.translate(x,y);
    g.scale(r/8.5,r/8.5);
    disc(0,.65,9.3,'#fff9e6a8');
    disc(0,0,8.8,vert(-9,9,'#3d352b','#857968','#aea697'));
    disc(.35,.5,7.8,'#473d31');
    disc(.7,1,7.25,metal(0,0,rot,'#9d9182','#62594e','#bfb6a8','#ded7ca','#978b7c','#797268','#9d9182'));
    stroke('#e7ddca99',.45);
    g.rotate(rot);
    g.beginPath();
    for(let j=0; j<48; j++) {
      const a = j*tau/48, d = 3.2 + .53*Math.cos(6*a);
      g.lineTo(d*Math.cos(a),d*Math.sin(a));
    }
    g.closePath();
    stroke('#f3efde9e',1);
    fill(vert(-3,3,'#201b17','#493f35','#7a7062'));
    g.restore();
  }

  function housing() {
    shadow(1,2,3,'#281b1275');
    box(130,97,1083,568,13,'#524940');
    clean();
    box(129,94,1086,572.5,13,vert(94,666,'#d7d4cc','#958a78','#8a8275'));
    box(129,93.5,1084.4,570.5,12.8,lin(177,105,1160,665,
      '#efeeea',[.29,'#e4e3de'],[.63,'#d4d2ca'],'#c3beb2'));
    stroke(vert(94,664,'#fffef997','#fffdf534','#4a3c2e42'),1.15);
    g.save();
    g.clip();
    box(129,93,1086,572,13,vert(94,665,'#fffcf407',[.48,'#50463006'],[.8,'#5b513809'],'#47392524'));
    halo(215,605,700,435,'#3c31220e','#4b392503','#4b392500');
    halo(1200,611,357,203,'#fff8e614','#fffaec00');
    line(132,95,1210,95,'#fffefa52',1.25);
    line(130,103,130,655,'#fffff960',1.1);
    line(1212,108,1212,650,'#fffff432',1.5);
    g.restore();
    screw(151.2,116.1,8.35,.23);
    screw(1191.8,116,8.4,2.4);
    screw(151.5,643.3,8.5,1.9);
    screw(1191.8,643.4,8.5,2.7);
  }

  function bezel(x,y,w,h,r) {
    box(x-1.4,y-1.3,w+3,h+3.4,r+1.7,vert(y,y+h,'#fffcf390','#fffcee53','#fffdf6cd'));
    box(x,y,w,h,r,lin(x,y,x+12,y+h,'#73695b','#2c2820','#1b1916'));
    box(x+1.7,y+1.6,w-3.3,h-3.5,r-1.7,'#161612');
    stroke(vert(y,y+h,'#090905','#342e26','#5c554a'),.9);
  }

  function scope() {
    bezel(177.8,123.6,393.5,186,12);
    box(180,126,389,181,10.6,'#101010');
    box(197.5,143,355.7,149.5,2,lin(220,146,495,292,'#2d2d2c','#1c1c1a','#191a19'));
    for (let i=0; i<=40; i++) {
      const x=209.9+i*8.28, l=i%10===0 ? 10.5 : (i%5===0 ? 7.5 : 5.2);
      line(x,146.5,x,146.5+l,'#d1aa759f',.93);
      line(x,288.5,x,288.5-l,'#d1aa759f',.93);
    }
    for(let i=-4; i<=4; i++) {
      const y=217.5 + i*12.8, l=i%4===0 ? 10 : 6;
      line(201.4,y,201.4+l,y,'#c9a679a3',.9);
      line(549,y,549-l,y,'#c9a679a3',.9);
    }
    line(201.5,217.5,549,217.5,'#d9aa6ab0',.9);
    g.save();
    box(180.3,126.2,388.5,180.5,10);
    g.clip();
    box(180,126,389,181,0,lin(204,125,410,310,
      '#c7c7d167',[.49,'#a6a8b340'],[.521,'#9b9eaa40'],[.545,'#94969e00'],'#ffffff00'));
    box(180,126,389,181,0,vert(126,140,'#00000018','#00000000'));
    box(180,126,389,181,0,lin(178,193,218,192,'#100e0d3d','#100e0d00'));
    g.restore();
  }

  function waveform() {
    const wave = st.wave;
    g.beginPath();
    for (let i=0;i<=334;i++) {
      const u=i/334;
      const rest = Math.sin(tau * ((i + .82) / 74.69)) * 38.78;
      let v=rest;
      if (wave && st.live > 0) {
        const index=u*(wave.length-1), j=Math.floor(index);
        const sample=wave[j] + (wave[Math.min(j+1,wave.length-1)]-wave[j])*(index-j);
        v += st.live * (59*Math.tanh(sample*.88/st.peak)-rest);
      }
      g.lineTo(208+i,217.38-v);
    }
    shadow(0,0,9,'#ffb54885');
    stroke('#f5ae5531',3.1);
    shadow(0,0,3.6,'#ffbc6459');
    stroke('#ffda9d',1.91);
    clean();
  }

  function meter() {
    bezel(977.6,159.5,186.8,99.9,6.2);
    g.save();
    g.clip();
    box(981,162.2,180,95,4,vert(162,257,'#161611','#23221c','#211d19'));
    stroke('#635e51',1);
    box(984.8,166.4,172.6,86.9,2.4,vert(165,253,'#1e1f19','#312f28','#2c2925'));
    stroke('#ffffff28',.9);
    halo(1070,256,84,46,'#ffa34768','#eb833124','#b2531300');
    g.save();
    g.translate(1071.3,327.9);
    function arc(radius,a,b,c,w) {
      g.beginPath();
      g.arc(0,0,radius,a-pi/2,b-pi/2);
      stroke(c,w);
    }
    arc(127.65,-.481,.233,'#bca98c',4.05);
    arc(127.65,.233,.487,'#dbab76',4.05);
    arc(122.55,-.486,.493,'#bb9e78',1);
    const ticks = [-.476,-.333,-.248,-.184,-.115,-.037,.017,.082,.138,.242,.333,.481];
    ticks.forEach((a,j) => {
      const major = [0,1,3,5,10,11].includes(j);
      const d=130.45, end=d+(major ? 12.9 : 5.6);
      line(d*Math.sin(a),-d*Math.cos(a),end*Math.sin(a*1.04),-end*Math.cos(a),
        j>8 ? '#e89b5a' : '#c5af8f',major ? 1.32 : 1);
    });
    arc(78.8,-.28,.23,'#c3894a',1);
    arc(74.3,-.31,.22,'#ffb459',1.2);
    g.restore();
    box(981,162,180,94.5,4,lin(981,178,1161,166,
      '#0b070340',[.23,'#100e0c00'],[.85,'#e6d4c000'],'#ffffff32'));
    g.restore();
  }
  function needle() {
    const a = (st.vu-.5)*1.395;
    const x=1075.85,y=254.7;
    shadow(1,1,3,'#1b110bbd');
    line(x,y,x+72*Math.sin(a),y-72*Math.cos(a),'#543018',3.1);
    shadow(0,0,3,'#ff8d3355');
    line(x,y,x+72*Math.sin(a),y-72*Math.cos(a),'#ffbe7d',1.62);
    clean();
  }

  const spools = [705.8,843.8];
  function roller(x,y,r) {
    shadow(2,3,4,'#100b07cf');
    disc(x,y,r,'#241e17');
    clean();
    disc(x-1,y-1,r-.85,metal(x-1,y-1,.05,'#5e584d','#b6b3aa','#827c71','#473f34','#c0bdb6','#88847a','#5e584d'));
    disc(x-.9,y-.8,r*.4,'#5d554b');
    stroke('#dad7cc85',.7);
    disc(x-1,y-.9,r*.33,metal(x-1,y-.9,.4,'#23211f','#c2b7ae','#625c55','#ece8da','#23211f'));
    disc(x-1.3,y-1.6,r*.165,'#463c31');
  }
  function tape() {
    bezel(604.4,123.7,341,187.5,11.6);
    box(607.6,127.2,334.5,181,9,vert(127,309,'#83796e','#948b80','#8b8176'));
    g.save();
    g.clip();
    box(607,127,337,182,0,vert(127,309,'#0d0906ef',[.211,'#20170e06'],[.73,'#1f190f32'],'#221d176c'));
    box(607,127,337,182,0,lin(607,210,943,210,'#080604d1',[.085,'#1a130c0d'],[.54,'#1d140d00'],[.975,'#16130d22'],'#110e0746'));
    halo(628,149,40,32,'#100c0794','#100c0700');
    halo(934,143,36,34,'#100c076c','#100c0700');
    box(613.4,133.2,322.8,168,6);
    stroke('#0d09045e',2.4);
    box(689,169.7,170,69,12,vert(170,239,'#37352f','#373632','#3b3933'));
    stroke('#e5dfd259',.7);
    halo(775,230,65,40,'#21130832','#21130800');
    halo(668,271,60,48,'#e3dacc3e','#dfd6c900');
    halo(905,237,33,74,'#170d0845','#170d0800');
    halo(784,245,46,24,'#e4ddcd4d','#e4ddcd00');
    disc(775,253,7,'#564f46');
    screw(775,253.4,6.5,2.1);
    disc(775,253.4,6.9,'#31261e72');
    // Brown oxide ribbon wraps the reels and passes around the two idlers.
    shadow(2,1,2,'#1c10099e');
    g.beginPath();
    g.moveTo(651,188);
    g.lineTo(625.5,263);
    g.quadraticCurveTo(622,276,635,281);
    g.lineTo(702,300);
    g.lineTo(848,300);
    g.lineTo(914,280);
    g.quadraticCurveTo(927,276,924,263);
    g.lineTo(898,187);
    stroke('#34231b',1.65);
    clean();
    roller(639.3,268.2,14.1);
    roller(910.8,268.2,14.1);
    // Shield, pressure pads, and the two ranks of capstans behind the head.
    shadow(2,2.6,5,'#1d140bab');
    box(721,275,108,24,6,vert(275,299,'#1b140e','#312821','#453a31'));
    clean();
    box(736,269,78,39,3,vert(269,308,'#211a14','#34291f','#4c3f36','#736055'));
    for(const x of [703,848]) {
      roller(x,295.4,10.9);
      disc(x,295.4,11,'#4e291b7d');
      disc(x-1,295.4,6.4);
      stroke('#bb8c6a6e',1);
    }
    for(const x of [732,819]) {
      shadow(3,4,5,'#160d09bd');
      box(x-9,276,19,26,4,lin(x-9,273,x+9,274,'#4e463c','#16120f','#25211c'));
      clean();
      line(x-9,285,x+8,274,'#ae9c83a6',1.8);
      disc(x,291.9,8.3,'#191713');
      stroke('#a3937f',.9);
      disc(x,292,6.3,'#090806');
    }
    box(740,265,70,19,3,vert(265,284,'#181512','#766b5e','#211f1c','#625c53'));
    for(const x of [744,807]) box(x,266,3,16,1,'#c8bcaa66');
    for (const x of [756,794]) {
      box(x-4,269,8,15,1,vert(269,284,'#2c251d','#757164','#1e1b15','#4e4339'));
      line(x-3,272,x+3,272,'#c3baa474',.7);
    }
    box(766,268,18,40,3,lin(766,280,784,280,'#27211a','#362e27','#1d1914'));
    box(767,277,15,18,3,vert(277,295,'#19130f','#3c3831','#1a140f'));
    line(767,301,783,301,'#72665d55',2);
    line(705,296,845,296,'#2d1e1580',.95);
    halo(803,302,112,35,'#291d127d','#26190f00');
    g.beginPath();
    g.moveTo(666.7,310);
    g.lineTo(679.8,269.4);
    g.quadraticCurveTo(681,267,685,267);
    g.lineTo(866.5,267);
    g.quadraticCurveTo(870,267,871,270);
    g.lineTo(882.4,310);
    fill(vert(267,310,'#b4ac9d15','#3c30283c','#af897933'));
    stroke('#241c15ad',3.2);
    stroke('#9d978845',1);
    box(606,281,337,28,0,vert(281,309,'#160d0600','#160d0614','#160d0652'));
    for(const x of [622.4,928]) for(const y of [141.3,294.6]) {
      disc(x,y,14.2,'#1c1915a9');
      disc(x,y,10.6,'#37302a');
      screw(x,y,6.85,x+y);
      disc(x,y,12.6,y>260 ? '#120e0b66' : '#21181035');
      disc(x-2.5,y-3.3,1.4,'#fff2dd77');
    }
    for (const x of spools) {
      const r = x < 775 ? 61 : 57;
      shadow(5,8,11,'#160d08d6');
      disc(x,202.7,r,'#281911');
      clean();
      for(let k=0;k<6;k++) {
        disc(x,202.7,r-k*.8);
        stroke(k%2 ? '#50392e' : '#332019',.75);
      }
    }
    g.restore();
  }
  function cutout(a) {
    g.save();
    g.rotate(a);
    g.beginPath();
    g.moveTo(-10.8,23.4);
    g.quadraticCurveTo(0,26.2,10.8,23.4);
    g.quadraticCurveTo(14,23,13.3,26.4);
    g.lineTo(10.8,44.9);
    g.quadraticCurveTo(10.4,47,8.2,47.3);
    g.quadraticCurveTo(0,48.4,-8.2,47.3);
    g.quadraticCurveTo(-10.4,47,-10.8,44.9);
    g.lineTo(-13.3,26.4);
    g.quadraticCurveTo(-14,23,-10.8,23.4);
    g.closePath();
    g.restore();
  }
  function reel(x,angle) {
    g.save();
    g.translate(x,202.8);
    shadow(2,3,4,'#120d09aa');
    const left = x < 775;
    const polish = left
      ? ['#756f68','#757168','#78736a','#b3b1ad','#d0cfcc','#bbb9b3','#756f68']
      : ['#6f6a63','#726e67','#77736b','#a5a39f','#c8c7c3','#a39f97','#6f6a63'];
    disc(0,0,55.4,metal(0,0,left ? -1.37 : -1.47,...polish,...polish.slice(1)));
    clean();
    stroke('#e5e4de69',.9);
    for(let i=20; i<55; i+=.92) {
      disc(0,0,i);
      stroke(i%2<1 ? '#fff6ec11' : '#34282012',.5);
    }
    for (let j=0;j<3;j++) {
      cutout(angle + j*tau/3);
      stroke('#fffdf182',1.84);
      fill(lin(-37,-32,16,-14,'#4a4037','#2a1f17','#241911'));
      stroke('#2a221b',1);
      g.save();
      g.clip();
      halo(0,49,24,25,'#bba18a49','#92634500');
      disc(0,0,27);
      stroke('#120b0677',4.1);
      for (let r=26;r<48;r+=2.1) {
        disc(0,0,r);
        stroke('#d4baa51d',.56);
      }
      g.restore();
    }
    disc(0,0,19.65,vert(-19,19,'#393630','#89877e','#e9e8da'));
    disc(0,0,17.4,'#211f1b');
    stroke('#58564e',.9);
    disc(0,0,14,'#34332f');
    disc(0,0,11.8,'#171815');
    g.rotate(angle+.19);
    for (let j=0; j<6; j++) {
      g.rotate(tau/6);
      box(-2.2,-16.4,4.4,4.6,.9,vert(-16,-12,'#373531','#a19e94'));
      line(-1.5,-12.5,1.3,-12.5,'#dedbc9aa',.68);
    }
    disc(0,0,5.8,rad(-1,-2,7,'#a8a69c','#56534a','#141512'));
    disc(-1.5,-2,1.35,'#cdc9b8');
    g.restore();
  }
  function glass() {
    g.save();
    box(607,126,335.6,182.5,8.7,lin(660,138,784,298,
      '#fffdfa19',[.48,'#fffaf409'],[.53,'#e9e1d800'],'#fff6f205'));
    stroke(vert(126,308,'#ede4d339','#4c453c4f','#fcf9ea54'),1.2);
    g.clip();
    box(608,127,333,180,8,vert(127,307,'#e2d9c50e',[.15,'#fffdf300'],[.8,'#f4ead900'],'#fff7ff0b'));
    line(621,130,924,130,'#ffecd33a',.68);
    line(618,304.2,930,304.2,'#ffeccf25',.8);
    box(611,128,328,178,8);
    stroke('#261d174f',1.3);
    g.restore();
  }

  const dialColors = [
    ['#dd7744','#d66f3d','#d46c3b','#cf652e','#852f15','#542514'],
    ['#df753e','#d36b38','#ce6230','#c55929','#822d16','#522215'],
    ['#d1c6b6','#c1b5a4','#bdb3a1','#ad9f88','#817563','#574d3f'],
    ['#565b60','#4b4f52','#4b4f52','#3a3e43','#2b2d30','#141513']
  ];
  function knob(x,i) {
    const c = dialColors[i];
    // The barrel reveals less of its right side towards the optical axis.
    const side = 9.8-i*2.1;
    x -= .65;
    const cast = x+side*.64;
    halo(cast+31,432,68,56,'#4a37244f','#44342220','#35281600');
    shadow(19.2,20,14,i<2 ? '#472b1c8f' : '#493a2586');
    disc(cast,397,26.2,c[5]);
    shadow(14,13,6.2,i<2 ? '#44271885' : '#35281873');
    disc(cast,397,25.5,c[5]);
    shadow(3.4,4.5,4.5,'#2e190c70');
    disc(x+side,397.1,28.65,c[5]);
    clean();
    const rim = vert(365,427,c[3],c[4],c[5]);
    for(let j=10;j>=0;j--) disc(x+side*j/10,395+j*.25,28.95,rim);
    for(let a=-pi/2;a<pi/2+.31;a+=.076) {
      const u=x+28.8*Math.cos(a), v=395+28.8*Math.sin(a);
      line(u,v,u+side,v+2.5,'#230f0b60',.95);
      line(u,v+.86,u+side,v+3.36,'#ffe5bf2f',.65);
    }
    disc(x,395,29.1,vert(365,424,c[0],c[3],c[4]));
    stroke(vert(365,424,'#fff7ef9b','#fff4e21c','#1c0d0890'),.8);
    disc(x,395,27.85,lin(x-16,365,x+17,421,c[0],c[1],c[1],c[2]));
    stroke(vert(366,423,'#4e3c3029','#fff5e033'),.7);
    for(let j=0;j<98;j++) {
      const a = j*tau/98;
      line(x+28.1*Math.cos(a),395+28.1*Math.sin(a),
           x+29.4*Math.cos(a),395+29.4*Math.sin(a),'#38201a3f',.66);
    }
    disc(x,395,27.5,rad(x,396,28,'#ffffff04','#1c0e0700','#240e040d'));
    g.beginPath();
    g.arc(x,395,27.7,pi*1.05,pi*1.56);
    stroke('#fff8eb6b',.8);
  }
  function indicator(x,i) {
    const d = st.knobs[i] - defaults[i];
    g.save();
    g.translate(x,394.25);
    g.rotate(2.36*d / (d < 0 ? defaults[i] : 1-defaults[i]));
    box(-1.57,-25.1,3.14,21.4,.55,i===3 ? '#fff9efbe' : '#fff9efd8');
    g.restore();
  }
  function pad(p,on,current,pressed) {
    g.save();
    g.translate(p.x,p.y);
    const warm = !p.coral;
    const light = current || on;
    const tint = warm ? '#ffb765' : '#ff785f';
    shadow(2.6,3.35,5.3,'#4629126b');
    box(-26.9,-26.06,53.8,51.96,7.55,'#35291e');
    clean();
    if (light) {
      shadow(0,0,12,warm ? '#ffd6a3bf' : '#ffab8ba0');
      fill(warm ? '#915737' : '#993f30');
      clean();
    }
    if(current) {
      shadow(0,0,18,'#ff9438');
      stroke('#fff7d0',3.0);
      clean();
    }
    if(pressed || current) g.translate(0,pressed ? 1.8 : 1.1);
    box(-25.05,-24.1,50.1,48.25,6.02,vert(-24,24,
      light ? '#fff1df' : '#e7e4dc', light ? (warm ? '#f4dcc6' : '#fbc8b5') : '#d1cabc',
      light ? (warm ? '#edc39e' : '#e79e85') : '#c7bbab'));
    box(-23.7,-22.64,47.45,45.55,5.25,light ?
      rad(0,2,32,...(current ? ['#ffffff','#ffe394','#ff7e29'] :
        warm ? ['#fff1cd','#fce1bd','#eed3be'] : ['#ffcea6','#fcc0a8','#efb1a5'])) :
      lin(-15,-22,14,24,'#dbd6cb','#d2cbbf','#cdc3b4'));
    stroke(vert(-22,22,'#fffdf131','#fffaf10d','#71573c0f'),.9);
    if(current) {
      g.globalAlpha = .96-.35*st.fraction;
      box(-14,16.5,28,3.6,1.6,'#ffffff');
    }
    g.restore();
  }

  function keybed() {
    box(177.3,478,987.7,186.1, [9,9,0,0], vert(478,664,'#cac7ba','#f1eee3','#eee9de'));
    box(178.7,479.3,984.9,185.1,[7.8,7.8,0,0],
      lin(179,0,1164,0,'#645b4b',[.008,'#dad6cd'],[.99,'#b7b2a7'],'#817565'));
    box(179.5,640,983.2,23.8,0,vert(640,663,'#342d22',[.24,'#251f1940'],[.68,'#1712070a'],'#17120700'));
    box(181.2,479.75,981.6,164.95, [6,6,1,1], vert(480,644,'#1b170f','#2e271d','#282118'));
  }
  function whiteKey(i,active) {
    const x=183.65+122.32*i, w=119.16;
    g.save();
    if(active) {
      box(x,483.5,w,158,3.85,'#19140e');
      g.translate(0,7.5);
    }
    shadow(1.8,active?1:2,active?1.5:3.1,'#1f160cc7');
    box(x,483.5,w,158,3.85,'#a79e90');
    clean();
    box(x,483.55,w,157.3,4.25,vert(483,641,'#faf8f0',[.025,'#e2dfd3'],[.965,'#e5e2d9'],'#bfb8ac'));
    box(x+.62,484.9,w-1.35,154.1,3.45,lin(180,0,1160,0,'#e8e4dd','#e5e1d7','#e1ddd2'));
    box(x+.3,484.4,w-.6,156.1,3.75,lin(x,493,x+w,493,
      '#fffbed4f',[.025,'#fffefa00'],[.965,'#76695000'],'#62513724'));
    if (active) {
      shadow(0,0,16,'#ff8c2e88');
      box(x+1.5,485,w-3,154,3.8,vert(485,638,'#ffcf7a75','#ff9d3ba6','#ff6f1fd6'));
      clean();
      box(x+2.2,485.8,w-4.4,152.2,3.4);
      stroke('#fff4cc',2.2);
      box(x+w/2-22,598,44,4.5,2.2,'#fff7d9');
    }
    g.fillStyle = active ? '#fff8e8' : '#9d8e79';
    g.font = '300 20px "Helvetica Neue", sans-serif';
    g.textAlign = 'center';
    g.fillText(i+1,x+w/2-.35,628.55);
    g.restore();
  }
  function blackKey(x,active) {
    g.save();
    if(active) g.translate(0,6.5);
    const shift = (x-940)*.005;
    const center = x + shift;
    const level = Math.round(61 + (302-x)*.031);
    const top = 'rgb(' + level + ',' + level + ',' + (level-1) + ')';
    shadow(5,active?2:4,active?5:11,'#2d221829');
    box(x-26,479.1,52.1,97.55,3.9,'#060604');
    clean();
    box(x-24.2,482.1,48.4,91.7,3.4,lin(x-24,490,x+24,490,
      '#151612',[.11,'#41403b'],[.3,'#191916'],[.79,'#2b2a26'],'#080906'));
    box(center-18.75,552,37.7,21,2.2,vert(554,573,'#11110f','#383833','#2d2d29','#21211e'));
    // Light catches the facets running from the shoulder to the playing face.
    const bevel = vert(479,553,'#10110f',[.1,'#484841'],[.17,'#262722'],'#191915');
    for (const side of [-1,1]) {
      g.beginPath();
      g.moveTo(x+side*23.5,482);
      g.lineTo(center+side*16,489);
      g.lineTo(center+side*17,561);
      g.lineTo(x+side*23.5,573);
      g.closePath();
      fill(bevel);
      line(x+side*23,483,center+side*17,490,'#928d7e52',1);
    }
    box(center-18.7,485.6,37.4,78.8,1.95,'#10110f');
    box(center-17.6,486.5,35.2,75,1.75,vert(486,562,
      '#242521',[.046,'#686966'],[.067,top],[.86,top],'#282926'));
    stroke(vert(487,561,'#8c8b845b','#1c1c1a42'),.8);
    line(center-16.2,489.6,center+16.2,489.6,'#eeeae124',.72);
    if (active) {
      shadow(0,0,14,'#ff8a2e');
      box(center-17.6,486.5,35.2,75,2,vert(487,562,'#ffbe69d4','#ff6f1ee6'));
      clean();
      box(center-17.2,487,34.4,74,1.8);
      stroke('#ffe7b3',1.8);
    }
    g.restore();
  }
  function isDown(midi) {
    if(st.strikes.has(midi)) return true;
    for(const m of st.held.values()) if(m===midi) return true;
    return false;
  }
  function piano() {
    whites.forEach((m,i) => whiteKey(i,isDown(m)));
    black.forEach(([x,m]) => blackKey(x,isDown(m)));
  }
  let base, finish;
  function init() {
    reset();
    const desk = surface(width,height,1,stone);
    const panel = surface(width,height,2,() => {
      g.drawImage(desk,0,0);
      housing();
      scope();
      tape();
      meter();
      centers.forEach(knob);
      keybed();
    });
    base = surface(W,H,1,() => {
      g.imageSmoothingQuality = 'high';
      g.drawImage(panel,0,0,W,H);
    });
    finish = surface(W,H,1,() => grain(W,H,6.7));
  }
  function draw() {
    g.drawImage(base,0,0);
    g.save();
    g.scale(scale,H/height);
    waveform();
    reel(spools[0], st.reel);
    reel(spools[1], st.reel*1.07);
    glass();
    needle();
    centers.forEach(indicator);
    pads.forEach((p,i) => pad(p,st.pads[i],st.playing && st.step===i,st.pressed===i));
    piano();
    g.restore();
    g.drawImage(finish,0,0);
  }

  function note(midi,duration,velocity) {
    A.playSynthNote(midi,duration,velocity);
    st.pulse = Math.max(st.pulse,velocity);
    st.strikes.set(midi, .26);
    st.release = Math.max(st.release,duration+.14);
  }
  function trigger() {
    const i = st.step;
    A.playDrum(['kick','hat','snare','hat'][i%4]);
    st.pulse = i%2 ? .42 : .88;
    if(st.pads[i]) note(notes[i],.36,.78);
  }
  function step(dt) {
    st.t += dt;
    for(const [m,left] of st.strikes) {
      if(left<=dt) st.strikes.delete(m);
      else st.strikes.set(m,left-dt);
    }
    while(st.arp.length && st.arp[0].time <= st.t) note(st.arp.shift().midi,.65,.75);
    if(st.playing) {
      if(st.autoKnob && st.drag<0) {
        st.knobs[0] = clamp(0.62 + Math.sin(st.t * 1.15) * 0.28);
        st.knobs[1] = clamp(0.28 + Math.sin(st.t * 0.72 + 1.2) * 0.22);
        setParams();
      }
      st.fraction += dt*bpm()/15;
      while(st.fraction>=1) {
        st.fraction--;
        st.step=(st.step+1)%16;
        trigger();
      }
    }
    st.release = Math.max(0,st.release-dt);
    const active = st.playing || st.release>0 || st.held.size>0;
    st.motor += ((active?1:0)-st.motor)*(1-Math.exp(-dt*9));
    st.reel += dt*(3.6+3.2*st.knobs[3])*st.motor;
    st.live += ((active?1:0)-st.live)*(1-Math.exp(-dt*(active?25:6)));
    // Slow peak decay keeps quieter notes legible without flattening transients.
    if (active || st.live > .001) {
      st.wave = A.sampleWave(st.t,st.playing ? .55 + st.pulse * .38 : st.held.size ? .65 : st.release*.45);
      st.peak = Math.max(.042,st.peak*Math.exp(-dt*4.5));
      for (const value of st.wave) st.peak = Math.max(st.peak,Math.abs(value));
    } else {
      st.live = 0;
      st.wave = null;
    }
    const swing = Math.min(.98, .12 + A.level*.65 + st.pulse*.88);
    const target = .73 + st.live*(swing - .73);
    for(let t=0; t<dt; t+=1/120) {
      const h=Math.min(1/120,dt-t);
      st.velocity += ((target-st.vu)*540 - 22*st.velocity)*h;
      st.vu = clamp(st.vu+st.velocity*h);
    }
    st.pulse *= Math.exp(-dt*6.2);
  }

  function pickKey(x,y) {
    if (x<181 || x>1162 || y<482 || y>645) return;
    if (y<577) for(const [cx,midi] of black) if(Math.abs(x-cx)<26) return midi;
    return whites[Math.min(7,Math.floor((x-181)/122.6))];
  }
  function playKey(id,m) {
    if(st.held.get(id)===m) return;
    if(m) {
      st.held.set(id,m);
      note(m,.55,.8);
    } else st.held.delete(id);
  }
  function clear() {
    st.held.clear();
    st.strikes.clear();
    st.drag = st.pressed = -1;
    st.slide = false;
  }
  function pointer(k,px,py) {
    const x=px/scale, y=py*height/H;
    if(k==='up' || k==='cancel') {
      st.drag = st.pressed = -1;
      st.slide = false;
      st.held.delete('finger');
    } else if(k==='move') {
      if(st.drag>=0) {
        st.knobs[st.drag] = clamp(st.from+(st.start-y)/140);
        setParams();
      } else if(st.slide) playKey('finger',pickKey(x,y));
    } else if(k==='down') {
      st.drag=centers.findIndex(cx=>Math.hypot(cx+3-x,395-y)<=36);
      if(st.drag>=0) {
        st.autoKnob=false;
        st.from=st.knobs[st.drag];
        st.start=y;
        return;
      }
      const i=pads.findIndex(p=>Math.abs(p.x-x)<27 && Math.abs(p.y-y)<26.5);
      if(i>=0) {
        st.pressed=i;
        st.pads[i]=!st.pads[i];
        note(notes[i],.25,.55);
        return;
      }
      const midi=pickKey(x,y);
      if(midi) {
        st.slide=true;
        playKey('finger',midi);
      }
    }
  }
  function key(code,down) {
    const midi = bindings[code];
    if(midi) playKey(code,down ? midi : null);
  }
  function action(i) {
    if(i===-1) {
      reset();
    } else if(i===0) {
      st.playing=!st.playing;
      if(st.playing) {
        st.fraction=0;
        trigger();
      }
    } else if(i===1) {
      note(60,.65,.7);
      st.arp=[64,67,71,72].map((midi,i)=>({midi,time:st.t+.09*(i+1)}));
    }
  }
  function tour() {
    st.playing=true;
    st.fraction=st.step=0;
    trigger();
  }
  function reading() {
    const status = st.playing ? '播放中 · 步 '+(st.step+1)+'/16' : '待机 · 点琴键或按 A-K 弹奏';
    const i = st.drag<0 ? 0 : st.drag;
    return status+'  ·  '+Math.round(bpm())+' BPM  ·  '+['滤波','抖动','混响','速度'][i]+' '+Math.round(st.knobs[i]*100)+'%';
  }
  window.DAGApp.mount({ init, step, draw, pointer, key, action, tour, clear, reading });
})();
