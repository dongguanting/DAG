'use strict';

// T–16  /  portable tape synthesizer
(function () {
  const { cv, W, H, still } = window.DAGApp;
  const A = window.DAGAudio;
  let g = cv.getContext('2d');
  const PI = Math.PI, TAU = 2 * PI;
  const clamp = v => Math.max(0, Math.min(1, v));
  const two = n => String(n).padStart(2, '0');
  const WHITE_MIDI = [60, 62, 64, 65, 67, 69, 71, 72];
  const BLACK_SLOTS = [[0, 61], [1, 63], [3, 66], [4, 68], [5, 70]];
  const KEY_BIND = {
    KeyA:60, KeyW:61, KeyS:62, KeyE:63, KeyD:64, KeyF:65, KeyT:66,
    KeyG:67, KeyY:68, KeyH:69, KeyU:70, KeyJ:71, KeyK:72,
    Digit1:60, Digit2:62, Digit3:64, Digit4:65, Digit5:67, Digit6:69, Digit7:71, Digit8:72
  };
  const STEP_NOTES = [60, 63, 67, 70, 65, 68, 72, 70, 61, 64, 67, 71, 66, 69, 72, 63];
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const names = ['CUTOFF', 'FLUTTER', 'REVERB', 'TEMPO'];
  const ink = '#272a2a';
  const screens = [[124, 91, 307, 189], [452, 91, 376, 189], [849, 91, 307, 189]];
  const reels = [555, 725], reelY = 172;
  const knobs = names.map((name, i) => ({ name, x:174 + 108*i, y:356 }));
  const pads = STEP_NOTES.map((_, i) => ({
    i, x:588 + 72*(i%8), y:310 + 61*(i>>3), w:63, h:50
  }));
  const pitch = 128, ky = 447;
  const white = WHITE_MIDI.map((midi, i) => ({x:128 + pitch*i, y:ky, w:pitch, h:184, midi}));
  const black = BLACK_SLOTS.map(([slot, midi]) => ({
    x:128 + pitch*(slot+1) - 35, y:ky, w:70, h:110, midi
  }));

  // Draw fixed surfaces and reusable moving parts once, all at native pixel density.
  function layer(w, h, paint) {
    const surface = document.createElement('canvas');
    surface.width = w;
    surface.height = h;
    const prev = g;
    g = surface.getContext('2d');
    try { paint(); } finally { g = prev; }
    return surface;
  }
  function ramp(gradient, stops) {
    stops.forEach((s, i) => {
      if (Array.isArray(s)) gradient.addColorStop(s[0], s[1]);
      else gradient.addColorStop(i / (stops.length - 1), s);
    });
    return gradient;
  }
  const linear = (x, y, u, v, ...s) => ramp(g.createLinearGradient(x, y, u, v), s);
  const vertical = (y, h, ...s) => linear(0,y,0,y+h,...s);
  const horizontal = (x, w, ...s) => linear(x,0,x+w,0,...s);
  const radial = (x, y, r, ...s) => ramp(g.createRadialGradient(x,y,0,x,y,r), s);
  const steel = (x, y, angle=0) => ramp(g.createConicGradient(angle,x,y), [
    '#b8b9b5','#f7f6ef','#b7b7b2','#878b8e','#cbcaca','#fffffa','#b1b1ab','#797e80',
    '#b8b9b5','#eeeae2','#a7a8a5','#727579','#c0c2c2','#fffef9','#e0dfda','#898e90','#b8b9b5'
  ]);
  function fill(color) { g.fillStyle = color; g.fill(); }
  function outline(color, width=1) { g.strokeStyle=color; g.lineWidth=width; g.stroke(); }
  function box(x,y,w,h,color) { g.fillStyle=color; g.fillRect(x,y,w,h); }
  function rect(x, y, w, h, r, color, edge, width) {
    g.beginPath(); g.roundRect(x, y, w, h, r);
    if (color) fill(color);
    if (edge) outline(edge, width);
  }
  function circle(x, y, r, color, edge, width) {
    g.beginPath(); g.arc(x, y, r, 0, TAU);
    if (color) fill(color);
    if (edge) outline(edge, width);
  }
  function line(x,y,u,v,color,width=1) {
    g.beginPath(); g.moveTo(x,y); g.lineTo(u,v); outline(color,width);
  }
  function polygon(pts, color) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i=2; i<pts.length; i+=2) g.lineTo(pts[i],pts[i+1]);
    g.closePath(); fill(color);
  }
  function type(text, x, y, size, color=ink, weight=600, align='center', spacing=0, mono=false) {
    g.font = weight+' '+size+'px '+(mono ? 'Menlo, Consolas, monospace' : '"Helvetica Neue", Arial, sans-serif');
    g.textAlign=align;
    g.textBaseline='middle';
    g.letterSpacing=spacing+'px';
    g.fillStyle=color;
    g.fillText(text,x,y);
  }
  function print(text,x,y,size,spacing=1.3,align='center') {
    type(text,x,y+1,size,'rgba(255,255,255,.63)',700,align,spacing);
    type(text,x,y,size,ink,700,align,spacing);
  }
  function shadow(color,blur,x=0,y=0) {
    g.shadowColor=color; g.shadowBlur=blur; g.shadowOffsetX=x; g.shadowOffsetY=y;
  }
  function shadeOff() { shadow('transparent',0); }
  function halo(x, y, w, h, color) {
    g.save(); g.translate(x,y); g.scale(w,h);
    // Fade just the alpha. Mixing the emitter with transparent black muddies
    // light-colored surfaces along the outside of the pool of light.
    box(-1,-1,2,2,radial(0,0,1,color,color.slice(0,7)+'00'));
    g.restore();
  }
  // Fixed seed keeps the surface finish stationary, including in frame-stepped playback.
  let seed = 1801;
  function random() {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function grain(strength, brush=0) {
    // Clean flat vector UI finish (no photoreal metal grain).
  }

  // Clean flat dark-slate workspace backdrop.
  function desk() {
    box(0,0,W,H,vertical(0,H,'#222833','#1a1f28','#141820'));
  }

  function screw(x,y,angle) {
    circle(x,y+1,7.6,'#f8f6ef');
    circle(x,y,7.6,vertical(y-8,16,'#383a38','#878680','#dfded7'));
    circle(x,y,6.2,'#333637');
    circle(x,y+.3,5.65,steel(x,y,angle),'#4c5050',.6);
    circle(x,y+.3,4.8,'#b1b1aa88','#fffc',.4);
    g.save(); g.translate(x,y+.4); g.rotate(angle);
    g.beginPath();
    for (let i=0;i<12;i++) {
      const r=i%2 ? 1.95 : 3.25, a=i*PI/6;
      g.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    g.closePath(); outline('#faf7edb8',1.3); fill('#393b3a');
    circle(0,-.4,1.7,'#191c1b');
    g.restore();
  }

  function grille() {
    const hole = layer(10,10,()=>{
      circle(5,5.4,2.44,vertical(3,5,'#42433f','#acaca5','#fffef9'));
      circle(5,5,1.94,vertical(3,4,'#0c1011','#323535','#555553'));
      circle(5,4.5,1.52,'#1c1e1e');
    });
    for (let j=0; j<4; j++) {
      for (let i=0;i<47;i++) g.drawImage(hole,854 + i*6.25+(j%2)*3.125,52+j*5.6);
    }
  }

  function housing() {
    desk();
    // Clean matte web-app synthesizer body.
    shadow('rgba(0,0,0,0.38)',22,0,10);
    rect(82,38,1116,632,26,'#cfd5dd');
    shadeOff();
    rect(82,38,1116,632,26,vertical(38,632,'#dfe4ea','#d2d8e0','#c6cdd6'),'#8f98a4',2);
    rect(86,42,1108,624,22,null,'#eef2f688',1);
    for (const [sx,sy] of [[105,59],[1175,59],[105,641],[1175,641]]) {
      circle(sx,sy,6.2,'#9aa3ae','#6d7682',1.2);
      line(sx-3,sy-3,sx+3,sy+3,'#58606b',1.4);
    }

    // Screen-printed logotype and the small tape transport legend.
    for (let i=0;i<3;i++) {
      const x=124+i*10;
      polygon([x,76,x+8,55,x+15.8,55,x+7.8,76], '#e05a2b');
    }
    type('T–16',170,66,24,'#262c34',700,'left',-.6);
    line(240.5,57,240.5,75,'#9aa2ad');
    print('TAPE SYNTHESIZER',256,66,11.4,1.4,'left');
    for (const x of [459,476]) {
      circle(x,65,5.5,null,'#333a44',1.6); circle(x,65,1.6,'#333a44');
    }
    line(459,70.5,476,70.5,'#333a44',1.6);
    print('TAPE DECK',494,66,11.6,1.5,'left');
    line(597,65.5,737,65.5,'#a3abb6');
    print('PLAY',774,66,11,1.2,'left');
    for (let j=0; j<4; j++) {
      for (let i=0;i<47;i++) circle(859+i*6.25+(j%2)*3.125,56.5+j*5.6,1.6,'#545c67');
    }

    line(561.5,302,561.5,422,'#a4acb7');
    print('STEP SEQUENCER',588,296,10,1.3,'left');
    for (const [x,end] of [[726,866],[877,1155]]) line(x,296.5,end,296.5,'#a4acb7');
    // Keyboard bed.
    rect(120,439,1040,204,12,'#222730','#7e8794',1.5);
    rect(124,443,1032,196,9,'#181c23');
  }

  // Clean flat dark bezel for the three top panels.
  function bezel(x,y,w,h) {
    rect(x,y,w,h,12,'#2b313b','#8a93a0',1.5);
    rect(x+8,y+8,w-16,h-16,7,'#12161c');
  }
  function glass(x,y,w,h,curved) {
    g.save();
    x+=10; y+=10; w-=20; h-=20;
    rect(x,y,w,h,6,null,'#ffffff1c',1);
    g.restore();
  }


  // The magnetic pack lies below the flange. Its fine dark layers are visible
  // both through the windows and along the outside of the moving ribbon.
  function pack(x,r) {
    const y=reelY;
    circle(x,y,67,'#1d222a','#343c48',1.5);
    circle(x,y,r,'#3b2a22','#5d4336',1.2);
    circle(x,y,21,'#181c22');
  }
  function roller(x,y,r,rubber) {
    circle(x,y,r,rubber ? '#2c323c' : '#858e9b','#181c22',1);
    circle(x,y,.38*r,'#454e5b');
  }
  function tapeBay() {
    g.save();
    rect(462,101,356,169,6,'#1c2129');
    g.clip();
    rect(468,105,344,159,10,null,'#323946',1.5);
    rect(628,120,24,96,6,'#232933','#3b4452',1);
    polygon([636,130,645,135,636,140],'#aeb7c4');
    for (let i=0;i<9;i++) {
      const len = i%4 ? 6:12;
      line(640-len/2,154+i*5.5,640+len/2,154+i*5.5,'#677180');
    }
    rect(612,232,56,28,5,'#353d49','#556070',1);
    rect(622,237,36,16,3,'#232831');
    pack(555,58);
    pack(725,53);
    g.beginPath();
    g.moveTo(503,144); g.lineTo(478,196);
    g.quadraticCurveTo(474,203,482,209);
    g.lineTo(532,245); g.quadraticCurveTo(542,252,553,252);
    g.lineTo(727,252); g.quadraticCurveTo(738,252,748,245);
    g.lineTo(798,209); g.quadraticCurveTo(806,203,802,196);
    g.lineTo(773,147); outline('#8f5e42',2.6);
    for (const side of [-1,1]) {
      const px=d=>640+d*side;
      roller(px(155),201,7.5,false);
      roller(px(140),229,5.5,false);
      roller(px(88),241,11,true);
      roller(px(43),248,5,false);
    }
    g.restore();
  }

  // Rounded cutouts are subtracted from the metal in screen space. This
  // lets the flange turn under a fixed reflection without rotating the light.
  function windowPath(a) {
    g.save(); g.rotate(a);
    g.moveTo(26,-9);
    g.quadraticCurveTo(26,-14,31,-20);
    g.lineTo(35,-26);
    g.quadraticCurveTo(41,-34,47,-24);
    g.bezierCurveTo(55,-10,55,10,47,24);
    g.quadraticCurveTo(41,34,35,26);
    g.lineTo(31,20);
    g.quadraticCurveTo(26,14,26,9);
    g.quadraticCurveTo(28,0,26,-9);
    g.closePath(); g.restore();
  }
  function reelFinish() {
    circle(66,66,64,'#9da5b0','#555d69',1.6);
    circle(66,66,58,null,'#7c8490',1);
    circle(66,66,23,null,'#6c7480',1);
  }
  function reel(x,a) {
    g.save(); g.translate(x,reelY);
    g.save();
    g.beginPath(); g.arc(0,0,64,0,TAU);
    for (let i=0;i<3;i++) windowPath(a+i*TAU/3);
    g.clip('evenodd');
    g.drawImage(parts.flange,-66,-66);
    g.restore();
    g.beginPath();
    for (let i=0;i<3;i++) windowPath(a+i*TAU/3);
    outline('#4b535e',1.4);
    g.save(); g.rotate(a+PI/3);
    rect(32,-3,23,6,1,'#d45a2f');
    g.restore();
    circle(0,0,15.5,'#2a303a','#7f8896',1.2);
    circle(0,0,9.5,'#191d24');
    circle(0,0,5,'#87909c');
    g.restore();
  }

  // A 0 VU reference lies at 1 / 10^(3/20) of full-scale deflection.
  const mx=1002.5, my=259, spread=1.012;
  const deflect = v => (2*v-1)*spread;
  function meterFace() {
    g.save();
    rect(859,101,287,169,6,'#e8ecf1');
    g.clip();
    const red='#c73e2b', blackInk='#2a3038';
    g.translate(mx,my);
    const arc=(r,from,to,c,w)=>{
      g.beginPath(); g.arc(0,0,r,deflect(from)-PI/2,deflect(to)-PI/2); outline(c,w);
    };
    const tick=(v,r1,r2,c,w)=>{
      g.save(); g.rotate(deflect(v)); line(0,-r1,0,-r2,c,w); g.restore();
    };
    const label=(v,r,s,c,size,wt=600)=>{
      g.save(); g.rotate(deflect(v)); type(s,0,-r,size,c,wt); g.restore();
    };
    const zero=Math.pow(10,-3/20);
    arc(116,0,zero,blackInk,2.1);
    arc(117,zero,1,red,5.4);
    arc(101.5,0,zero,'#725938',.9);
    for (let i=0;i<=20;i++) {
      const p=zero*i/20;
      tick(p,101,i%4===0?94:98,blackInk,i%4===0?1.25:.75);
      if (!(i%4)) label(p,86,i*5,blackInk,9.4,500);
    }
    for (let i=-24;i<=6;i++) {
      const db=i/2;
      const v=Math.pow(10,(db-3)/20);
      tick(v,116,db%1 ? 121:126,db>=0?red:blackInk,db%1 ? 1:1.5);
    }
    for (const db of [-30,-20,-18,-16,-14]) tick(Math.pow(10,(db-3)/20),116,db===-20?126:121,blackInk,1.2);
    tick(0,115,126,blackInk,1.8);
    label(0,138,'∞',blackInk,13);
    for (const db of [-20,-10,-7,-5,-3,-2,-1,0,1,2,3]) {
      const v=Math.pow(10,(db-3)/20);
      tick(v,114,127,db>=0 ? red:blackInk,db===0?2.6:1.55);
      label(v,138,db < 0 ? '−'+(-db) : db===0?'0':'+'+db,db>=0?red:blackInk,
        db===0 ? 16 : db<0 && db>=-3 ? 11 : 12,700);
    }
    label(.785,86,'%',blackInk,9,500);
    type('VU',0,-53,24,blackInk,700,'center',1);
    type('dB',0,-33,10.5,blackInk,600,'center',.9);
    type('−',-105,-30,18,blackInk,700);
    type('+',105,-30,18,red,700);
    g.restore();
  }
  function needle() {
    g.save(); rect(859,101,287,169,6); g.clip();
    g.translate(mx,my);
    g.save();
    g.rotate(deflect(st.vu));
    shadow('#64380d8f',3,3,2.5);
    polygon([-2.8,6,-.78,-128,.78,-128,2.8,6],'#211c15');
    shadeOff();
    line(0,-103,0,-130,'#c63115',1.45);
    g.restore();
    shadow('#8a4b1caa',6,0,-2);
    rect(-61,-16,122,52,22,vertical(-16,24,'#514e41','#1f201e','#151614'),'#121310');
    shadeOff();
    line(-40,-14.5,40,-14.5,'#f7eeca4f');
    circle(0,3,14,'#1b1d1c','#060809');
    circle(0,3,10.6,steel(0,3),'#121211');
    circle(0,3,7.8,'#4c4b45');
    line(-4,6,4,0,'#1c1c1b',2.3);
    g.restore();
  }


  const mint='#7cffdc';
  function scopeFace() {
    rect(134,101,287,169,6,radial(260,175,178,'#113431','#081e20','#020a0c'));
    for (let i=0;i<=10;i++) {
      const x=147.5+i*26;
      line(x,136,x,233,i===5?'#38716a':'#20504e',.75);
      for (let j=0;j<4;j++) box(x-1,136+j*24,3,1,'#386963');
    }
    for (let i=0;i<=4;i++) line(147,136.5+i*24,408,136.5+i*24,i===2?'#45877a':'#225651',.8);
    for (let i=-25;i<=25;i++) {
      const h=i%5===0?3:1.6;
      line(277.5+i*5.2,184.5-h,277.5+i*5.2,184.5+h,'#54988c',.8);
      if (Math.abs(i)<=10) line(275.5,184.5+i*4.8,279.5,184.5+i*4.8,'#54988c',.85);
    }
    polygon([141,181,145,184.5,141,188],mint);
    polygon([414,181,410,184.5,414,188],mint);
    g.beginPath(); g.moveTo(148,120);
    g.bezierCurveTo(153,99,158,141,164,120);
    outline(mint,1.7);
    type('OSC',173,120,13,mint,700,'left',1.3,true);
    type('Hz',408,120,12,'#6fd2bb',500,'right',.2,true);
  }
  function scope() {
    const m=st.note, note=noteNames[m%12]+(Math.floor(m/12)-1);
    const freq=440*Math.pow(2,(m-69)/12);
    type(note,300,120,14,mint,600,'right',.45,true);
    type(freq.toFixed(1),384,120,14,mint,500,'right',.45,true);
    const data=st.wave;
    let peak=.014;
    for (const v of data) peak=Math.max(peak,Math.abs(v));
    // Automatic gain keeps the quiet analyser and the analytic signal readable.
    const active=st.playing || st.held.size || st.finger || st.strikes.size;
    const amp=(active||still ? 39 : 10) + 4*st.drive;
    const gain=amp/Math.max(peak,.032);
    g.save();
    g.lineJoin='round'; g.lineCap='round';
    g.beginPath();
    for (let i=0; i<data.length; i++) {
      const x=148+i*259/(data.length-1), y=184.5-data[i]*gain;
      if (!i) g.moveTo(x,y); else g.lineTo(x,y);
    }
    outline('#26d4a5',2.2);
    g.restore();
    if (st.playing) polygon([149,243,158,249,149,255],mint);
    else rect(149,244,9,9,1,mint);
    type(Math.round(bpm())+' BPM',168,249,12.5,mint,600,'left',.4,true);
    for (let i=0;i<20;i++) {
      const hot=i<Math.round(st.vu*20);
      box(251+i*8,245,5,8,hot ? (i>16?'#ff9063':i>13?'#d6ec84':'#55e8ba') : '#244b44');
    }
  }

  function knobAngle(value) { return (value*1.5-.75)*PI; }
  const caps = [
    ['#ff8b52','#fa612a','#df3b0e','#942813'],
    ['#f8cc70','#ecaa3b','#d48524','#96561b'],
    ['#93c4c1','#5fa8a7','#348787','#275457'],
    ['#606563','#414846','#272c2d','#151718']
  ];
  function dial(k,i) {
    const {x,y,name}=k;
    const cap=caps[i];
    g.save(); g.translate(x,y);
    for (let p=0;p<=30;p++) {
      const a=knobAngle(p/30), major=p%5===0;
      const r=major?48:45, c=p===15?'#be481b':major?'#383e46':'#757d88';
      const dx=Math.sin(a),dy=-Math.cos(a);
      line(dx*41,dy*41,dx*r,dy*r,c,major?1.8:1);
    }
    type('−',-22,39,13,'#505863',500);
    type('+',22,39,12,'#505863',500);
    circle(0,2,36,'#8d96a2');
    circle(0,0,35,'#4a525d','#2c313a',1.4);
    circle(0,-3,29,cap[1],'#2c313a',1.2);
    circle(0,-3,25,cap[0]);
    g.restore();
    print(name,x,y+61,12,1.4);
  }
  function pointerMark(k,i) {
    g.save(); g.translate(k.x,k.y-3);
    g.rotate(knobAngle(st.knobs[i]));
    rect(-1.8,-27,3.6,14,1.2,i===1?'#2f271e':'#ffffff');
    g.restore();
    if (i===st.dragKnob) {
      const val=i===3 ? Math.round(bpm()) : Math.round(100*st.knobs[i])+'%';
      rect(k.x-21,k.y-13,42,19,6,'#1a2029e6');
      type(val,k.x,k.y-3,12,'#f2f5f8',600,'center',0,true);
    }
  }

  function padSocket(p) {
    const {x,y,w,h}=p;
    rect(x,y,w,h,8,'#2b313b','#8a93a0',1);
  }
  function padSkin(mode,dip) {
    const fills=['#4a525e','#df683c','#e3a43b','#f4c95d'];
    const y=2+dip;
    rect(3,y,57,43-dip,6,fills[mode],'#282e38',1.2);
    rect(21,y+7,21,4,2,mode?'#fff8dc':'#2b3038');
  }
  function pad(p) {
    const {x,y,i}=p;
    const on=st.pads[i], pressed=st.button===i;
    const mode=on ? ((i>>2)%2 ? 2 : 1) : 0;
    const dt=((16+st.step-i)%16)+st.phase;
    const pulse=st.playing ? (dt<1 ? 1-.14*dt : .86*Math.exp(-5*(dt-1))) : 0;
    g.drawImage(parts.pad[mode][+pressed],x,y);
    if (pulse>.01) {
      g.save();
      g.globalAlpha=pulse*.85;
      g.drawImage(parts.pad[3][+pressed],x,y);
      rect(x+3,y+2,57,43,6,null,'#fff2b2',2);
      g.restore();
    }
    type(two(i+1),x+31.5,y+30+(pressed?2:0),13.5,on||pulse>.5?'#2a1c12':'#e8edf3',700,'center',.5);
  }


  const TRAVEL=6, STRIKE=.26;
  function whiteKey(down) {
    const dy=down?TRAVEL:0;
    rect(2,dy,124,180-dy,6,down?'#e8dec9':'#f2f4f7','#98a1ae',1.4);
    rect(52,dy+146,24,4,2,down?'#e57a2e':'#bcc3cd');
  }
  function blackKey(down) {
    g.translate(16,4);
    const dy=down?TRAVEL:0;
    rect(1,dy,68,106-dy*.5,5,down?'#464e5a':'#282e38','#11151b',1.2);
    rect(23,dy+76,24,3.5,1.8,down?'#eb8c34':'#47505e');
  }

  const parts={};
  function makeParts() {
    parts.base=layer(W,H,()=>{
      housing();
      screens.forEach(s=>bezel(...s));
      scopeFace(); tapeBay(); meterFace();
      knobs.forEach(dial); pads.forEach(padSocket);
      grain(4.7,1.25);
    });
    parts.glass=layer(1040,194,()=>{
      g.translate(-120,-89);
      screens.forEach((s,i)=>glass(...s,i===2));
    });
    parts.flange=layer(132,132,reelFinish);
    parts.pad=[0,1,2,3].map(m=>[0,3].map(d=>layer(63,50,()=>padSkin(m,d))));
    parts.white=[false,true].map(d=>layer(128,185,()=>whiteKey(d)));
    parts.black=[false,true].map(d=>layer(108,138,()=>blackKey(d)));
  }
  function depressed(m) {
    if (st.finger===m || st.strikes.has(m)) return true;
    for (const code of st.held) if (KEY_BIND[code]===m) return true;
    return false;
  }
  function keyboard() {
    g.save();
    rect(124,442,1032,199,9); g.clip();
    for (const k of white) {
      const down=depressed(k.midi);
      g.drawImage(parts.white[+down],k.x,k.y);
    }
    for (const k of black) {
      const down=depressed(k.midi);
      g.drawImage(parts.black[+down],k.x-16,k.y-4);
    }
    line(125,443.5,1155,443.5,'#11151b',2);
    g.restore();
  }
  function draw() {
    g.drawImage(parts.base,0,0);
    scope();
    reel(reels[0],st.reelAngle+.33);
    reel(reels[1],st.reelAngle*59/54+1.26);
    needle();
    g.drawImage(parts.glass,120,89);
    circle(757,65.5,6.3,'#fdfcf3');
    circle(757,65,6,vertical(59,12,'#4c4944','#aaa99f'));
    if (st.playing) shadow('#ff5614',9);
    circle(757,65,4.6,radial(756,64,5,st.playing?'#fff6ad':'#9c6555',
      st.playing?'#ff8830':'#773325',st.playing?'#ff4211':'#402d26'),'#442e24',.75);
    shadeOff();
    knobs.forEach(pointerMark);
    pads.forEach(pad);
    keyboard();
  }

  const st = {};
  const bpm = () => 78 + st.knobs[3]*86;
  const demoTimers = [];
  function sendParams() {
    const [cutoff,flutter,reverb,tempo]=st.knobs;
    A.setParams({cutoff,flutter,reverb,tempo});
  }
  function clear() {
    st.dragKnob=-1;
    st.finger=null;
    st.sliding=false;
    st.button=-1;
    st.held.clear();
    if (cv.style) cv.style.cursor='default';
  }
  function reset() {
    demoTimers.splice(0).forEach(id=>clearTimeout(id));
    Object.assign(st,{
      t:0, playing:!still, autoKnob:!still, step:0, phase:0, reelAngle:0,
      vu:still ? .814 : .72, velocity:0, drive:0, note:60, showcase:still,
      knobs:[.65,.25,.38,.48],
      pads:still ? [1,0,1,0, 1,0,0,1, 0,1,0,1, 1,0,1,0]
                 : [1,1,1,0, 1,1,1,1, 1,1,1,1, 1,0,1,1],
      held:new Set(), strikes:new Map()
    });
    clear();
    sendParams();
    if (st.playing) triggerStep(0);
    st.wave=A.sampleWave(0,.65);
  }
  function strike(midi,duration,velocity,drive=1,sound=true) {
    st.showcase=false;
    st.note=midi;
    st.strikes.set(midi,STRIKE);
    st.drive=Math.max(st.drive,drive);
    if (sound) A.playSynthNote(midi,duration,velocity);
  }
  function triggerStep(s) {
    const beat=s%4;
    // AudioContext time can be frozen until the first gesture. Don't queue
    // a whole song at one timestamp while the visual transport is running.
    const sound=A.ctx?.state!=='suspended';
    if (sound) A.playDrum(['kick','hat','snare','hat'][beat]);
    const hit=[1,.40,.78,.32][beat];
    st.drive=Math.max(st.drive,hit);
    if (st.pads[s]) strike(STEP_NOTES[s],.36,.78,Math.min(1,hit+.18+.1*Math.sin(s*2)),sound);
  }
  function step(dt) {
    if (st.showcase || !(dt>0)) return;
    st.t+=dt;
    for (const [m,left] of st.strikes) {
      if (left<=dt) st.strikes.delete(m);
      else st.strikes.set(m,left-dt);
    }
    st.drive*=Math.exp(-6.6*dt);
    if (st.playing && st.autoKnob && st.dragKnob<0) st.knobs[0]=.65+Math.sin(st.t*1.15)*.28;
    sendParams();
    if (st.playing) {
      st.reelAngle=(st.reelAngle+dt*(4.7+st.knobs[3]*4.8))%(TAU*54);
      st.phase+=dt*bpm()/15;
      while (st.phase>=1) {
        st.phase-=1;
        st.step=(st.step+1)%16;
        triggerStep(st.step);
      }
    }
    const active=st.playing || st.held.size || st.finger || st.strikes.size;
    st.wave=A.sampleWave(st.t,active ? .65 : .12);
    // Short substeps keep the underdamped galvanometer stable on slow frames.
    const bias=st.playing ? .10 : st.held.size || st.finger ? .20 : 0;
    const target=clamp(.012+Math.min(.23,A.level*.34)+st.drive*.78+bias);
    const n=Math.ceil(dt*120), h=dt/n;
    for (let i=0;i<n;i++) {
      st.velocity+=((target-st.vu)*850-33*st.velocity)*h;
      st.vu=clamp(st.vu+st.velocity*h);
    }
  }

  function keyboardHit(x,y) {
    if (x<128 || x>=1152 || y<ky || y>ky+184) return null;
    for (const k of black) if (x>=k.x && x<k.x+k.w && y<ky+k.h) return k.midi;
    return white[Math.floor((x-128)/pitch)].midi;
  }
  function hitTest(x,y) {
    for (const [i,k] of knobs.entries())
      if (Math.hypot(x-k.x,y-k.y+3)<=43) return {type:'knob',i};
    for (const p of pads)
      if (x>=p.x && x<=p.x+p.w && y>=p.y && y<=p.y+p.h) return {type:'pad',i:p.i};
    const midi=keyboardHit(x,y);
    if (midi) return {type:'key',midi};
    if (x>=744 && x<=827 && y>=50 && y<=80) return {type:'play'};
    return null;
  }
  function slide(midi) {
    if (st.finger===midi) return;
    st.finger=midi;
    if (midi) strike(midi,.55,.8);
  }
  function pointer(k,x,y) {
    const hit=hitTest(x,y);
    if (k==='down') {
      if (!hit) return;
      if (hit.type==='knob') {
        st.dragKnob=hit.i;
        st.dragY=y;
        st.dragStart=st.knobs[hit.i];
      } else if (hit.type==='pad') {
        st.button=hit.i;
        st.pads[hit.i]=1-st.pads[hit.i];
        strike(STEP_NOTES[hit.i],.25,.55);
      } else if (hit.type==='key') {
        st.sliding=true;
        slide(hit.midi);
      } else if (hit.type==='play') action(0);
    } else if (k==='move') {
      if (st.dragKnob>=0) {
        st.autoKnob=false;
        st.knobs[st.dragKnob]=clamp(st.dragStart+(st.dragY-y)/140);
        sendParams();
      } else if (st.sliding) slide(keyboardHit(x,y));
    } else if (k==='up') {
      st.dragKnob=st.button=-1;
      st.sliding=false;
      st.finger=null;
    }
    if (cv.style) cv.style.cursor=st.dragKnob>=0 || hit?.type==='knob' ? 'ns-resize' : hit?'pointer':'default';
  }
  function key(code,down) {
    const m=KEY_BIND[code];
    if (!m) return;
    if (down && !st.held.has(code)) {
      st.held.add(code);
      strike(m,.52,.8);
    } else if (!down) st.held.delete(code);
  }
  function action(i) {
    if (i===-1) reset();
    else if (i===0) {
      st.showcase=false;
      st.playing=!st.playing;
      if (st.playing) { st.phase=0; triggerStep(st.step); }
    } else if (i===1) {
      demoTimers.splice(0).forEach(id=>clearTimeout(id));
      [60,64,67,71,72].forEach((m,j)=>{
        demoTimers.push(setTimeout(()=>strike(m,.65,.7),j*90));
      });
    }
  }
  function tour() {
    st.showcase=false;
    st.playing=true;
    st.phase=st.step=0;
    triggerStep(0);
  }
  function reading() {
    return (st.playing ? `播放中 · 步 ${st.step + 1}/16` : '待机 · 点琴键或按 A-K 弹奏') + `  ·  ${Math.round(bpm())} BPM  ·  滤波 ${Math.round(st.knobs[0] * 100)}%`;
  }
  function init() {
    if (cv.style) cv.style.touchAction='none';
    makeParts();
    if (!still && !A.muted) A.ensure?.();
    reset();
  }
  window.DAGApp.mount({ init, step, draw, pointer, key, action, tour, clear, reading });
})();
