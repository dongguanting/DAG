// The rose is built in a 1344 × 756 elevation. Local x points away from the boss.
(() => {
  // This standalone canvas page has no site icon.
  if (!document.querySelector('link[rel="icon"]')) {
    const icon = document.createElement('link');
    icon.rel = 'icon';
    icon.href = 'data:,';
    document.head.append(icon);
  }
  const width = 1344, height = 756, cx = 672, cy = 380.5;
  function reflect(fn) {
    for (const sign of [1, -1]) {
      g.save();
      g.scale(1, sign);
      fn(sign);
      g.restore();
    }
  }
  function profile(path, layers) {
    for (const [w, color] of layers) stroke(path, color, w);
  }
  function rings(layers) {
    for (const [r, w, c] of layers) arc(0, 0, r, w, c);
  }
  function clip(path, fn) {
    g.save();
    g.clip(new Path2D(path));
    fn();
    g.restore();
  }
  function stoneTone(light, alpha=1) {
    return 'rgba('+[light*1.14, light*.97, light*.77, alpha].join(',')+')';
  }
  // A shaft is drawn upright in its own inclined coordinate system.
  function shaft(x, y, foot, radius, lean, light, course, capital=true) {
    at(x,y,0,()=>{
      g.transform(1,0,lean,1,0,0);
      const h=foot-y, r=radius;
      const barrel=lin(-r,0,r,0,...[.23,.53,.62,.88,1.07,1.1,.82,.48,.2].map(l=>stoneTone(light*l)));
      box(-r,0,r*2,h,barrel);
      for (let t=course*.48;t<h;t+=course) {
        const p='M'+(-r)+' '+t+' q'+r+' '+(.15*r)+' '+2*r+' 0';
        at(0,1.3,0,()=>stroke(p,'#f4d8b921',.9));
        stroke(p,'#04020085',1.45);
      }
      box(-r,0,r*2,h,lin(0,0,0,h,'#04020279','#170a0208','#00000000','#0c080240'));
      g.scale(r/12,r/12);
      function lip(u,w,height) {
        box(-w,u,w*2,height,lin(0,u,0,u+height,stoneTone(light*1.34),stoneTone(light*.84),stoneTone(light*.24),'#0b0906'));
        box(-w,u,w*2,height,lin(-w,0,w,0,'#060401b0','#0c090538','#fff7bb10','#0906028c'));
      }
      if(capital) {
        shape('M-12 0 C-10 -18 -21 -17 -20 -34 H20 C21 -17 10 -18 12 0Z',lin(-18,0,18,0,'#130f0b',stoneTone(light*.78),'#100d09'));
        for(let i=-2;i<=2;i++) at(i*4.9,-3,i*.155,()=>{
          const p='M0 0 Q2 -9 -3 -14 C-12 -22 3 -29 4 -20 C1 -23 -2 -19 3 -16 Q6 -12 0 0';
          shape(p,lin(-5,0,4,1,'#100c08',stoneTone(light),stoneTone(light*.27),'#090804'));
          stroke(p,stoneTone(light*1.25,.54),.65);
          stroke('M0 -2 Q4 -12 -3 -18 Q-7 -22 0 -23','#0a0805',1);
        });
        for (const [t,w,h] of [[-40,22,5],[-35,21,5],[-30,18,4],[-6,13,2],[-4,14,4],[0,12,1.6]]) lip(t,w,h);
      }
      if(foot<height) {
        const b=h*12/r;
        lip(b-10,13,4);lip(b-6,14,6);lip(b,16,6);
      }
    });
  }
  function bay(x,y,w,rise,foot,light) {
    at(x,y,0,()=>{
      const p='M'+(-w)+' '+(foot-y)+' L'+(-w)+' '+rise+' Q'+(-w)+' '+(.32*rise)+' 0 0 Q'+w+' '+(.4*rise)+' '+w+' '+(rise*1.15)+' L'+w+' '+(foot-y);
      const shade=lin(-w,0,w,0,'#130f0b','#080705','#0f0d09','#0a0806','#2c2116');
      shape(p,shade);
      profile(p,[[16,stoneTone(light*.49)],[13,stoneTone(light*1.14)],[10,stoneTone(light*.67)],
        [8,stoneTone(light*.94)],[5,'#160f09'],[3,stoneTone(light*.88)],[1.4,'#13100c']]);
      at(2,10,0,()=>stroke(p,'#060502b3',2));
    });
  }
  function gallery(left) {
    const light=left ? .93 : .82;
    shape('M0 0 H204 Q222 229 208 375 L180 766 H0 Z',lin(0,0,212,0,'#171410','#30261c','#181510','#382d22','#0b0906'));
    // Recess in the upper storey and its tall leaded light.
    shape('M76 221 Q94 40 122 -10 H171 Q216 170 180 331Z',lin(96,0,192,0,'#161410','#0a0906','#30281d','#0b0805'));
    const pane='M120 182 L127 102 L135 81 L143 102 L144 208Z';
    shape(pane,lin(119,140,145,140,'#584932',left?'#839eae':'#f4dbb9',left?'#b8cace':'#fffeef','#756442'));
    clip(pane,()=>{
      for(let i=0;i<8;i++)line(117,82+i*16,143,107+i*16,1.8,'#231e17');
      for(let i=0;i<4;i++)line(126+i*5,80,119+i*6,204,1.1,'#211911');
    });
    stroke(pane,'#110e0b',2);
    shaft(157,135,335,8,-.027,left?52:86,46);
    shaft(142,99,308,3.5,.015,39,40,false);
    profile('M116 183 L144 207',[[13,'#100d09'],[9,'#554735'],[5,'#281d14'],[1.75,'#a49071']]);
    line(163,132,160,302,2.3,left?'#98846674':'#ffe7bd8d');
    line(144,190,142,278,1.1,left?'#f9e6cd41':'#feeaca91');
    shape('M118 190 L141 207 L140 247 L128 240Z','#1c1811');
    profile('M122 250 Q121 219 130 218 Q140 223 140 263',[[6,'#241d16'],[3,'#4f4230'],[1,'#100e0b']]);
    for(let j=0;j<6;j++){
      const x=43+j*14;
      const rib='M'+x+' 179 Q'+(x+8)+' 72 '+(x+42)+' -16';
      profile(rib,[[20,'#0a0805'],[15,'#251d15'],[10,'#362c20'],[7,'#211b14'],[2,'#100c08']]);
      at(5,0,0,()=>stroke(rib,'#65544077',1.3));
    }
    // Triforium receding towards the end wall.
    shape('M0 155 L214 363 V767 H0Z',lin(0,0,190,0,'#201913','#544738','#6a5c49','#42372a'));
    const cornice='M-8 139 L198 355';
    profile(cornice,[[21,'#130e09'],[16,'#31291e'],[10,'#4b4134'],[7,'#221e17'],[4,'#534535']]);
    at(0,-8,0,()=>stroke(cornice,left?'#c2ad8c':'#736049',1.6));
    bay(169,393,11,65,685,59*light);
    bay(138,352,14,78,669,72*light);
    bay(105,304,16,85,645,91*light);
    shaft(181,485,677,6,-.019,56*light,52);
    shaft(153,467,655,7,-.026,73*light,59);
    shaft(128,443,635,8,-.037,73*light,62);
    shaft(105,407,615,10,-.04,81*light,64);
    shape('M0 551 L201 687 V770 H0Z',lin(67,0,188,0,'#211c15',left?'#7c6a50':'#4e4437','#322a1f'));
    for (let i=0;i<4;i++)line(60,610+41*i,200,709+41*i,1,'#15120da9');
    bay(111,716,22,51,820,74*light);
    profile('M44 580 L199 686',[[18,'#160f09'],[14,'#493b2e'],[10,'#30271c'],[4,'#5f503f']]);
    line(44,573,198,679,3,left?'#a99374':'#65503c');
    shaft(75,249,808,22,-.048,66*light,78);
    shaft(96,255,615,5,-.036,56*light,76,false);
    shaft(43,242,811,9,-.057,43*light,88);
    bay(7,207,25,107,559,48);
    bay(4,420,15,85,554,42);
    profile('M-5 540 L66 599',[[25,'#110e0a'],[20,'#3a3026'],[13,'#1c1712'],[6,'#4e4438']]);
    shaft(31,372,810,15,-.053,51*light,73);
    shaft(3,371,810,8,-.051,49*light,71);
    // Clustered responds below the vault.
    box(194,376,76,389,lin(194,0,270,0,'#120f0b','#332a20','#17120c'));
    for(const [x,y,r,l] of [[201,411,10,42],[221,418,11,50],[239,432,11,46],[257,415,11,44]]) {
      shaft(x,y,804,r,-.015,l*light,57);
    }
    // Narrow joints catch a glancing ray from the window.
    for(const [x,y,end,l,alpha] of [[91,263,699,19,.44],[44,379,757,20,.17],[163,467,650,6,.21],[229,418,757,6,.24],[248,431,755,5,.14]]) {
      line(x,y,x-l,end,1.3,stoneTone(145,alpha));
      line(x+2,y,x+2-l,end,2.6,'#100d0b75');
    }
    const sill='M187 364 L278 376';
    profile(sill,[[13,'#14110c'],[10,'#40372a'],[6,'#211b12'],[3,'#4d4030']]);
    box(0,0,278,420,lin(0,0,0,420,'#05030163','#09060530','#09070400'));
    if(!left)box(0,270,198,510,lin(0,270,0,646,'#08060402','#08060438'));
  }
  // The vault is pointed. Each side springs from its own centre, beyond
  // the vertical axis. Radial beds cut across the rolled mouldings.
  function voussoirs(r0,r1,start,end,count,amount) {
    const rand=seed(int(3253*r1));
    for(let i=0;i<count;i++) {
      const a=start+(end-start)*i/count, b=start+(end-start)*(i+1)/count;
      at(0,0,a,()=>{
        at(0,0,(b-a)/2,()=>sector(r0,r1,(b-a)/2,rand()<.42?'#f9e3c609':'#0803011a',0));
        const drift=rand()*2-1;
        line(r0,0,r1,drift,1.35,'rgba(5,3,1,'+amount+')');
        line(r0,1.32,r1,drift+1.32,.85,'rgba(237,199,162,'+amount*.23+')');
      });
    }
  }
  function vault(left) {
    shape('M181 -8 L386 -8 Q215 165 215 383 L203 354 Z',lin(181,100,311,75,'#191611','#0b0906','#221b11','#130f0b','#0c0905'));
    at(736,403,0,()=>{
      g.scale(1,1.17);
      function roll(r,w,intensity) {
        const c=g.createRadialGradient(0,0,r-w/2,0,0,r+w/2);
        [13,17,28,43,55,45,32,24,17,13,10].forEach((l,i)=>c.addColorStop(i/10,stoneTone(l*intensity)));
        arc(0,0,r,w,c,PI+.04,PI+.97);
      }
      arc(0,0,502,93,lin(-524,0,-430,-272,'#211911','#140e0b','#251e15'),PI+.04,PI+.97);
      roll(464,14,1.06);
      roll(477,12,.79);
      roll(488,10,1.16);
      roll(500,19,1);
      roll(516,8,1.27);
      roll(531,23,.79);
      roll(543,7,.97);
      voussoirs(454,490,PI+.043,PI+1,13,.43);
      voussoirs(490,546,PI+.043,PI+1,11,.48);
      arc(0,0,487,1.3,'#aa95697a',PI+.04,PI+.96);
      arc(0,0,514,1.5,'#dbc0934f',PI+.04,PI+.96);
    });
    const haze=lin(229,370,332,-11,'#0000','#160f070b','#0b090647');
    shape('M195 361 Q204 136 315 -5 H453 Q292 137 280 374Z',haze);
    if(!left)glow(323,100,208,'#ffc9891b');
  }
  function surround() {
    g.scale(1,.986);
    const edge=g.createRadialGradient(0,0,317,0,0,405);
    const levels=[[317,19],[324,29],[328,54],[331,35],[334,23],[337,41],[339,63],
      [342,43],[346,21],[348,33],[350,47],[354,43],[356,27],[359,17],[361,34],
      [364,47],[367,39],[369,22],[371,19],[374,26],[379,31],[392,34],[405,28]];
    for(const [r,v] of levels)edge.addColorStop((r-317)/88,stoneTone(v));
    // The upper courses of the reveal continue up into the vault.
    for (const [r,w,t] of [[399,14,37],[385,13,31],[376,7,48]]) {
      arc(0,0,r,w+5,'#0c0a07',PI,TAU);
      arc(0,0,r,w,stoneTone(t),PI,TAU);
      arc(0,0,r-w*.28,2,stoneTone(t*1.6),PI,TAU);
      arc(0,0,r+w*.31,3,stoneTone(t*.65),PI,TAU);
    }
    voussoirs(373,405,PI,TAU,22,.57);
    circle(0,0,374,edge);
    arc(0,0,373,2.1,'#140e09ba');
    arc(0,0,368,1.3,'#80694e52');
    arc(0,0,344,1.2,'#100f0c76');
    const glowEdge=lin(-296,290,197,-338,'#efd89914','#32200d17','#100b0558');
    arc(0,0,352,43,glowEdge);
    voussoirs(330,347,-PI,PI,48,.54);
    voussoirs(347,373,-PI,PI,55,.61);
    arc(0,0,339,1.5,lin(-18,385,90,-213,'#f0d3a856','#be8a5660','#796e5d0a'));
    arc(0,0,352,5,'#2f271f9d',0,PI);
    arc(0,0,365,2,'#0906047f',PI,TAU);
    // Softer arch shadow at the base of the reveal.
    arc(0,0,379,17,lin(-327,87,316,25,'#0f0a0534','#140f0a05','#0d080642'));
    arc(0,0,352,44,lin(0,-362,0,361,'#0c080569','#0e090642','#0e0b0525','#130f0b26'));
    arc(0,0,352,3.8,'#130f0b98');
    arc(0,0,335.5,2,'#654f35a0');
  }
  function daylight() {
    g.globalCompositeOperation='screen';
    // A broken shaft of raking light grazes the projecting sill.
    clip('M89 644 L155 677 L124 736 L111 714 L90 745 L83 756Z',()=>{
      box(74,623,92,145,lin(87,663,147,681,'#ffffe806','#fffcdc84','#fff3b336','#ffe9b887','#ffd98507','#fff0'));
      line(111,666,96,738,4,'#ffe8ac63');
      line(137,671,110,735,4,'#ffd99837');
      glow(119,692,39,'#ffcc8542');
      line(123,668,114,708,2.8,'#fff1c077');
    });
    line(97,616,160,658,1.9,'#fff6d9cd');
    line(88,606,126,632,1.8,'#fffee698');
    line(94,605,146,640,2.7,'#fff6d9ca');
    line(92,633,88,710,2.1,'#ffebafa6');
    line(105,489,101,608,1.7,'#ffe6a88b');
    line(131,467,125,624,1.7,'#ffe0a961');
    line(89,399,78,664,1.7,'#fad8a193');
    line(173,414,152,392,1.3,'#ffedc471');
    glow(111,678,74,'#ffdd973d');
    line(89,642,86,710,1.6,'#fff8dcbe');
    line(98,620,166,665,1.2,'#ffe9ba91');
    line(79,693,75,754,1,'#ffeab967');
    glow(96,609,39,'#ffe5b636');
    glow(128,411,108,'#ffd69d12');
    glow(117,499,96,'#f0c8890a');
    glow(121,229,92,'#efd7ae1c');
  }
  function cathedral() {
    box(0, 0, width, height, lin(0, 0, 0, height, '#2e251c', '#292017', '#30261b'));
    const random = seed(2602);
    for (let y = -5; y < height; y += 36) {
      for (let x = -random()*78; x < width;) {
        const w = 62 + 40*random();
        box(x, y, w, 36, random()>.4 ? '#ffe1bc04' : '#06040214');
        line(x, y, x+w, y, 1.6, '#09060068');
        line(x, y, x, y+36, 1.4, '#09060078');
        x += w;
      }
    }
    box(0,0,width,290,lin(0,0,0,290,'#09060073','#0f0b042b','#1c160900'));
    glow(921,51,221,'#dda4700d');
    glow(387,623,237,'#f3ce9e1a');
    glow(287,611,74,'#10090493');
    glow(307,604,51,'#1009056c');
    glow(1060,521,150,'#130b0871');
    at(cx,cy,0,surround);
    for (const side of [1,-1]) at(side===1?0:width,0,0,()=>{
      g.scale(side,1);
      vault(side===1);
      at(side===1?-4:-1.5,0,0,()=>gallery(side===1));
      if(side===1)daylight();
      else {
        glow(134,162,87,'#ffdfa437');
        glow(150,272,180,'#f3c58813');
      }
    });
    // Light from the clerestory lifts the shadows on the stone facing it.
    glow(1215,142,101,'#ffdfad19');
    glow(130,143,76,'#98b4c212');
    glow(120,150,107,'#bfd8e409');
    glow(907,88,305,'#dca5750b');
    box(0,0,width,height,rad(672,397,768,'#0000','#0000','#08060303','#0403002c'));
  }

  // The shoulder meets the centre light at a cusp. The stem sides follow
  // the two boundaries of a sector after the tangential scale is applied.
  const lance = 'M56 0 H78 L196 -48.7 C224 -60.5 252.5 -42 241 -17 C257 -36 292 -27.2 305 0 C292 27.2 257 36 241 17 C252.5 42 224 60.5 196 48.7 L78 0 Z';
  const mantle = 'M66 0 L187 -68 C206 -77 242 -80 260 -63 C291 -58 312 -35 328 0 C312 35 291 58 260 63 C242 80 206 77 187 68Z';
  const shard = 'M244 69 Q253 58 255 47 Q267 49 281 47 Q265 63 244 69Z';
  function ribs(angle) {
    const facing=sin(angle);
    const block=lin(61,0,330,0,'#2b221b','#55493b','#42372b','#342c22','#292219','#382f26');
    const bevel=lin(0,-81,0,81,'#625440','#342920','#170f0c','#201711','#453a2d','#6d5d47');
    shape(mantle,block);
    profile(mantle,[[17,'#19130ea6'],[14,'#74624d96'],[12,'#44392d'],[8,bevel],[4,'#251e17'],[1.5,'#695a47']]);
    profile(lance,[[51,'#1d18128c'],[48,'#645440'],[46,block],[40,'#231d16'],[38,'#72614d'],[36,'#4c4031'],[33,'#221b13']]);
    reflect(sign=>{
      // Incised ogee running along the inside of each voussoir.
      const p='M73 23 L190 72 Q237 91 265 55 Q304 42 325 0';
      profile(p,[[5.6,'#160f0bd9'],[2.7,sign*facing>0?'#695848':'#463a2c'],[1,'#997f5f99']]);
    });
  }

  // Glaziers' dark cames follow a central branch and paired, lobed leaves.
  // All veins share the sector transform, including the little inset panes.
  function foliage() {
    const ink='#091c23';
    clip(lance,()=>{
      reflect(()=>{
        const leaf=(path,tint='#d9fffa77')=>{
          shape(path,tint);
          stroke(path,ink,1.14);
        };
        leaf('M106 0 Q123 0 125 13 Q122 6 115 10 Q119 5 106 0Z');
        leaf('M155 32 Q164 16 179 15 Q174 9 182 0 C160 5 157 15 155 32Z');
        leaf('M201 1 Q199 10 191 18 Q201 26 201 32 Q201 21 213 16 Q202 11 201 1Z');
        leaf('M229 0 Q253 5 254 16 Q250 10 245 15 Q245 9 238 12 Q240 7 229 0Z');
        leaf('M247 0 Q283 5 279 26 Q276 29 268 28 Q270 16 260 10Z','#b1eee959');
        stroke('M85 1 Q123 3 124 19 M115 0 Q152 5 155 32 C156 11 176 3 202 0',ink,1.46);
        stroke('M155 32 Q175 17 190 24 Q195 27 201 31 L228 47',ink,1.24);
        stroke('M166 0 Q191 3 201 31 Q181 29 182 44 M204 0 Q224 4 240 18',ink,1.34);
        stroke('M217 0 C240 1 246 22 246 24 M244 0 Q269 4 268 25 Q267 14 255 17',ink,1.4);
        stroke('M110 4 Q118 0 118 8 M168 18 Q159 19 163 24 M272 17 Q274 7 266 9 M249 14 Q243 20 244 11',ink,.81);
      });
    });
    line(69,0,321,0,2.5,'#0a1720');
    for(const r of [122,160,204]) {
      const half=Math.asin((.41*(r-76)+14.4)/r);
      if(r>190)arc(0,0,r,4,'#0c1214',-half,half);
      else reflect(()=>arc(0,0,r,1.47,'#241f1ce3',half-.15,half));
    }
  }
  function flower(angle, index) {
    const sun=(1-sin(angle))/2;
    const glass=lin(79,0,305,0,'#33c8e6',sun>.65?'#67d9f0':'#35c5dd',
      sun>.72?'#98e6fc':sun<.26?'#37c2d0':'#6bdbe7',sun>.8?'#68d0eb':'#43c7dc');
    const ivory=lin(93,0,312,0,'#fff3c7','#fff3c5','#c2af83','#d0b882','#eddaab');
    const ruby=lin(60,0,312,0,'#7c000d','#da101d','#920517','#cf0a18','#8c000d','#db111e');
    profile(lance,[[36,'#241a14'],[32.2,ivory],[23.5,'#48321e'],[20.6,ruby],[8,'#482417'],[6.4,ivory]]);
    reflect(()=>{
      // Individual curved border panes end at a pale stone fillet.
      const rim='M211 52 C230 52 245 37 240 17 Q250 30 272 26';
      profile(rim,[[3,'#f3dfb5'],[1,'#775436']]);
      shape('M230 52 Q253 36 244 24 Q261 39 277 31 L278 40 Q264 46 254 39 Q246 55 235 59Z',lin(245,32,248,58,'#372d1f','#706045','#c6aa77'));
      stroke('M230 52 Q252 38 241 18 Q255 35 277 28','#eed9a3',2.6);
      stroke('M243 23 Q247 43 236 49 M243 23 Q255 38 272 33','#3e2c17',1.2);
      stroke('M226 47 L233 61 M258 26 L255 41 M287 19 L295 30','#341e14',1.45);
    });
    shape(lance,glass);
    // Short-range transmission is strongest in the body of each light.
    clip(lance,()=>{
      glow(206,0,60,sun>.7?'#bdfaff4b':'#5be9f226');
      stroke(lance,'#113d4822',4.2);
    });
    airSeeds(seed(1103+index*3917));
    reflect(()=>{
      shape(shard,lin(260,45,268,62,'#750008','#fc2835','#bb000c'));
      profile(shard,[[2.8,'#1b100c'],[1,'#391e0f']]);
    });
    stroke(lance,'#251c13',1.9);
    foliage();
  }
  // Border foliage. Each scroll consists of three lobes on an engraved stem.
  function acanthus(x,y,a,length,span) {
    at(x,y,a,()=>{
      g.scale(length/26,span/12);
      const p='M0 0 Q7 -1 11 -5 C17 -10 20 -4 14 -3 C21 -7 25 -4 26 0 Q22 5 15 2 C21 4 17 9 12 6 Q8 1 0 0 Z';
      const gold=lin(0,-6,0,6,'#7e411d','#ffed9a','#be862d','#ffe278','#995f25');
      stroke(p,'#320f09',2.5);
      shape(p,gold);
      stroke(p,'#ffe493',.75);
      stroke('M1 0 Q13 -1 23 0 M9 0 L15 4 M12 0 L17 -4','#79431f',.84);
    });
  }
  function corner(breadth) {
    g.scale(1,breadth);
    const chord=318.2-6.4*breadth*breadth;
    const p='M249 0 Q286 -13 '+chord+' -63 Q'+(637-chord)+' 0 '+chord+' 63 Q286 13 249 0Z';
    profile(p,[[16,'#18130f'],[12,'#4d3f31'],[9,'#221a11'],[7,'#0e0b09'],[4.6,'#e4bc7e']]);
    shape(p,lin(254,0,320,0,'#50020c','#810715','#50010a','#97030c'));
    stroke(p,'#331a0e',1.25);
    clip(p,()=>{
      reflect(()=>{
        const vine='M244 0 C274 -1 292 14 294 24 C296 36 281 31 287 24 M288 14 Q308 29 313 64 M294 20 C312 25 318 3 305 5 C298 6 302 16 308 11';
        profile(vine,[[4.7,'#2d130b'],[2.9,'#ae7337'],[1.5,'#ffe08a']]);
        acanthus(263,2,.46,21,8);
        acanthus(285,12,.32,20,10);
        acanthus(293,20,.87,21,10);
        acanthus(306,34,1.18,21,7);
        acanthus(298,22,-.44,20,10);
        stroke('M281 6 Q300 4 295 12 M306 51 L314 49 M303 39 L317 34 M313 17 L319 19','#291713',1.5);
        circle(307,10,2.3,'#fac96c');
        circle(308,10,1,'#fdf5d2');
      });
      acanthus(272,0,0,25,11);
      acanthus(300,0,0,19,9);
    });
  }
  // The moulded spoke and its collar run along the actual sector boundary.
  function spoke(breadth, angle) {
    g.scale(1,breadth);
    const side=cos(angle)<0?1:-1;
    const fillet=lin(0,-side*14,0,side*14,'#241d15','#504031','#695848','#41372c','#3b3227','#483e31','#241e18','#6e5e49','#221c15');
    const path='M44 -12.3 H207 Q227 -11 248 0 Q227 11 207 12.3 H44Z';
    shape(path,fillet);
    stroke(path,'#241c15',1.7);
    reflect(sign=>{
      line(69,10.4,206,10.4,1.5,'#362620');
      line(69,12.2,206,12.2,1.7,sign===side?'#9d8664':'#675444');
      line(69,13.3,184,13.3,.75,'#ffe4b276');
    });
    for(const x of [72,121,159,207]) {
      line(x,-16,x,16,1.2,'#100d0aaa');
      line(x+1.1,-13,x+1.1,13,.95,'#eec68d58');
    }
    for(const x of [67,207]) {
      const cap='M-7 -12 L-4 -17 H3 L6 -14 L8 0 L6 14 L3 17 H-4 L-7 12Z';
      at(x,0,0,()=>{
        shape(cap,lin(-7,0,7,0,'#251e17','#71614d','#372b21','#53483c','#84705c','#31291e'));
        stroke(cap,'#18130f',1.4);
        for(let y of [-11,-6,6,11]) {
          oval(0,y,4,2.2,'#211912');
          arc(0,y,2,1,'#9e8868',PI*.8,TAU);
        }
      });
    }
  }
  function boss(n,offset) {
    const shadow=lin(-28,-47,32,58,'#241b14','#4a3c30','#635141','#30281f','#62503d');
    circle(0,0,68.5,'#201b16');
    rings([[67,3,'#211913'],[64,3,shadow],[61,3,'#30251d'],[56,9,shadow],[51,2,'#2a211a'],
        [49,2,'#826d57'],[47,2,'#594937'],[44,4,'#251e15'],[42,1,'#b89b68'],
        [40,2.5,'#231710'],[36,6,'#f9d695'],[32,3,'#401f09']]);
    for(let j=0;j<n;j++)at(0,0,offset-PI/2+j*TAU/n,()=>{
      line(33,0,40,0,1.7,'#372311');
      line(50,0,64,0,1.5,'#281d1780');
      line(51,1.4,64,1.4,.8,'#b6996f6b');
      arc(0,0,61.5,1.35,'#98836799',0,TAU/n*.85);
    });
    circle(0,0,31,rad(0,-3,36,'#fffde0','#fff9c5','#ffe391','#ffba40','#dc810a'));
    glow(0,0,79,'#ffb94227');
  }
  function rose(n, offset) {
    const step=TAU/n, breadth=Math.tan(step/2)/Math.tan(PI/8);
    at(cx,cy,0,()=>{
      g.translate(0,.65);
      g.scale(1.001,.984);
      circle(0,0,336,'#241f19');
      rings([[328,6,'#362d23'],[325,2,'#574733'],[322,3,'#17140f']]);
      g.lineJoin='round';
      function petals(draw) {
        for(let i=0;i<n;i++){
          const a=offset-PI/2+i*step;
          at(0,0,a,()=>{
            // The slight foreshortening varies from sill to crown.
            g.scale(1+.014*sin(a)+.003*sin(2*a)**2-.0015*cos(a),breadth*(1.002+.002*sin(a)));
            draw(a,i);
          });
        }
      }
      petals(ribs);
      petals(flower);
      for(let i=0;i<n;i++) {
        const a=offset-PI/2+(i+.5)*step;
        at(0,0,a,()=>{
          g.scale(1+.011*sin(a),1);
          spoke(breadth,a);
          corner(.94*sin(step/2)/sin(PI/8));
        });
      }
      boss(n, offset);
    });
  }
  // Value noise in elevation coordinates. Widely separated scales represent
  // the veining, sandy inclusions and fine pores in the same block of stone.
  const randomField=seed(693247);
  const lattice=Float32Array.from({length:65536},()=>randomField()-.5);
  function noise(x,y) {
    const i=floor(x), j=floor(y), x0=i&255, x1=(i+1)&255;
    const y0=(j&255)<<8, y1=((j+1)&255)<<8;
    let u=x-i, t=y-j;
    u=u*u*(3-2*u); t=t*t*(3-2*t);
    const a=lattice[x0+y0], b=lattice[x0+y1];
    return a+(lattice[x1+y0]-a)*u+(b-a+(lattice[x1+y1]-b-lattice[x1+y0]+a)*u)*t;
  }
  // Work only on the rasterized vector drawing. Refraction displaces the
  // light inside the glazing more than it displaces the edge of the stone.
  function finish(source,w,h,originX,originY,n=0,offset=0) {
    const windowPane=n>0;
    const small=document.createElement('canvas');
    small.width=w;
    small.height=h;
    const ctx=small.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(source,0,0,w,h);
    const directLight=ctx.getImageData(0,0,w,h).data;
    // Scatter incident light before adding the fine bubbles and pores.
    ctx.save();
    ctx.filter='blur('+(windowPane ? 2.65 : 2.55)*w*2/source.width+'px)';
    ctx.globalAlpha=windowPane ? .54 : .485;
    ctx.drawImage(source,0,0,w,h);
    ctx.restore();
    const pixels=ctx.getImageData(0,0,w,h), d=pixels.data;
    const src=d.slice();
    const px=source.width/(2*w), py=source.height/(2*h);
    const random=seed(windowPane?9630:2568);
    // A wider light field determines how much of the dark masonry is
    // illuminated by the neighbouring glass, independently of surface grain.
    const diffuse=plate(w,h,()=>{
      g.filter='blur('+9.8/px+'px)';
      g.drawImage(small,0,0);
    }).getContext('2d').getImageData(0,0,w,h).data;
    for(let row=0,k=0;row<h;row++) {
      const y=originY+row*py;
      for(let col=0;col<w;col++,k+=4) {
        const x=originX+col*px;
        const coarse=noise(x*.017,y*.021), vein=noise(x*.061+coarse,y*.056);
        const grain=noise(x*.18+vein,y*.215+coarse), sand=noise(x*.65,y*.57);
        const fine=random()+random()-1;
        const j=clamp(row+int((.38*grain+.55*sand+.37*fine)/py),0,h-1);
        const i=clamp(col+int((.31*vein+.65*sand+.43*(random()-.5))/px),0,w-1);
        const idx=(j*w+i)*4;
        let r=src[idx], green=src[idx+1], b=src[idx+2];
        const brightness=(r+green+b)/3;
        const radius2=(x-cx)**2+(y-cy)**2;
        const rim=clamp((radius2-211*211)/36200,0,1);
        // Resolve the illuminated reveal in the same moving coordinate
        // system as the tracery. The relief is deeper in the spandrels.
        const phase=windowPane ? (atan2((y-cy)/.984,x-cx)+PI/2-offset)*n : 0;
        const oblique=windowPane ? (1-cos(phase))*.5 : 0;
        const shoulder=clamp((radius2-176*176)/13500,0,1);
        const recess=rim*clamp((oblique-.45)/.3,0,1);
        const crown=clamp((radius2-235*235)/15000,0,1);
        const spokeShade=windowPane ? (1-shoulder)*clamp((oblique-.58)/.37,0,1) : 0;
        const blue=windowPane && b>green*.98 && b>r+41;
        const warm=windowPane && r>103 && green<r*.84;
        const chalk=1+coarse*.17+vein*.13+grain*.08;
        const dust=3*grain+6*sand+9*fine;
        if(blue) {
          const waves=noise(x*.095+vein*.6,y*.12+grain*.34);
          const glints=noise(x*.34+waves,y*.38);
          const sparkle=glints*16+fine*14+sand*13+grain*6;
          const luster=waves*26+vein*26+coarse*21;
          r+=sparkle+1.3*luster;
          green+=sparkle+.48*luster;
          b+=sparkle*.85+.32*luster;
        } else if (warm || (windowPane && brightness>130)) {
          const glitter=17*vein+23*grain+31*sand+21*fine;
          r+=glitter*.78; green+=glitter; b+=glitter*.9;
        } else {
          const exposed=clamp(brightness/37,.39,1.65);
          const shade=chalk+grain*.11;
          const bump=dust*exposed;
          r=r*shade+bump;
          green=green*shade+bump;
          b=b*shade+bump*.97;
        }
        // Modulate direct light by material. Lead remains dark and thin,
        // while bright limestone picks up a little of its surroundings.
        let scatter=0, lift=0, light=1;
        if (windowPane) {
          if (radius2>69*69) {
            if (blue) {
              scatter=.265+.09*rim;
              light=1.121-.081*shoulder-.078*rim;
              r-=rim*10+4;
            } else if (warm && green<r*.6) {
              scatter=.162+.132*rim+.39*recess;
              light=1.002-.14*rim;
            } else if (brightness>100) {
              scatter=.265+.1*rim+.38*recess;
              light=.941-.106*rim;
            } else {
              scatter=.235+.06*rim+.355*recess-.07*spokeShade;
              light=.988-.137*rim;
              lift=1.7;
            }
          }
        } else {
          const side=clamp((abs(x-cx)-373)/55,0,1);
          const lamp=clamp((brightness-52)/85,0,1);
          scatter=(.525+.074*side)*(1-lamp);
          lift=1.78+side*(-.62+1.32*clamp((411-y)/210,0,1));
          const jamb=clamp(1-abs(abs(x-cx)-541)/36,0,1)*clamp((231-y)/56,0,1);
          light=.984-side*clamp((brightness-40)/53,0,1)*.081+.32*lamp*jamb;
        }
        const dLight=light*(1-scatter);
        // Preserve the etched outlines in the penumbra. Only very local
        // differences contribute so the halo has no hard outer contour.
        const etch=windowPane ? .115+.18*spokeShade+.095*crown-.06*recess : .18;
        const relief=clamp((directLight[idx+1]-src[idx+1])*etch,-12,10);
        // Gold leaf and ruby are coloured by the transmitted light even
        // in the deep reveals. Separate that colour from the diffuse value.
        const gilding=recess*clamp((r-b-24)/82,0,1);
        const glint=gilding*clamp((directLight[idx+1]-105)/75,0,1);
        d[k]=r*dLight+diffuse[k]*scatter+lift+relief+gilding*2+glint*10;
        d[k+1]=green*dLight+diffuse[k+1]*scatter+lift*.9+relief+1.1+glint*14-gilding*3;
        d[k+2]=b*dLight+diffuse[k+2]*scatter+lift*.76+relief*.89-.72-gilding*9;
      }
    }
    ctx.putImageData(pixels,0,0);
    // Light grazing the relief has much less contrast across a single
    // moulding than across the entire aperture. Keep its fine chisel marks.
    if(!windowPane) {
      const air=plate(w,h,()=>{
        g.filter='blur('+5.1/px+'px)';
        g.drawImage(small,0,0);
      }).getContext('2d').getImageData(0,0,w,h).data;
      for(let row=0,k=0;row<h;row++){
        for(let col=0;col<w;col++,k+=4) {
          const x=col*px, side=clamp((abs(x-cx)-363)/87,0,1);
          const light=clamp((air[k+1]-45)/52,0,1);
          const fill=(.275+.15*side)*(1-.71*light);
          const highlights=clamp((directLight[k+1]-src[k+1])*.24,-5,6);
          for(let c=0;c<3;c++) {
            d[k+c]=mix(d[k+c],air[k+c],fill)+highlights+(c===2 ? .2 : -.35);
          }
        }
      }
      ctx.putImageData(pixels,0,0);
    }
    if(windowPane) {
      ctx.save();
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha=.031;
      ctx.filter='blur('+10/px+'px)';
      ctx.drawImage(small,0,0);
      ctx.restore();
    }
    return small;
  }
  function airSeeds(random) {
    clip(lance,()=>{
      for(let i=0;i<1600;i++){
        const x=79+random()*224, y=random()*106-53;
        const r=.18+pow(random(),5)*1.16;
        oval(x,y,r,r*.79,i%3?'#fffbd443':'#02283748',.33);
        if(r>.72) {
          arc(x,y,r,.39,'#154b6190',.4,3.2);
          arc(x,y,r*.8,.49,'#f6fffbab',3.37,5.7);
        }
      }
      for(let j=0;j<25;j++){
        const x=88+random()*200, y=random()*106-53;
        const p='M'+x+' '+y+' q'+(11+random()*19)+' -8 27 -1';
        stroke(p,'#f6ffff24',random()+.3);
      }
    });
  }
  function illuminate() {
    g.globalCompositeOperation='screen';
    glow(619,206,240,'#fff5ce06');
    glow(467,492,214,'#ffe6b30a');
    glow(682,368,135,'#fff4d812');
    glow(785,613,165,'#ffdca806');
    g.globalCompositeOperation='source-over';
  }
  // Supersample the geometry, then cache both finished layers separately.
  // Only the inner disc needs rebuilding when the user turns the wheel.
  let background, wheel, lastN, lastAngle;
  const pad=343;
  art[0] = s => {
    const scale=v.width/width;
    if(!background || background.width!==v.width) {
      const wall=plate(2*width,2*height,()=>{
        g.scale(2,2);
        cathedral();
      });
      background=finish(wall,v.width,v.height,0,0);
      wheel=null;
    }
    if(!wheel || lastN!==s.n || lastAngle!==s.offset) {
      const layer=plate(4*pad,4*pad,()=>{
        g.scale(2,2);
        g.translate(pad-cx,pad-cy);
        g.beginPath();
        g.ellipse(cx,cy,331,326,0,0,TAU);
        g.clip();
        rose(s.n,s.offset);
        illuminate();
      });
      const size=int(2*pad*scale);
      wheel=finish(layer,size,size,cx-pad,cy-pad,s.n,s.offset);
      lastN=s.n;
      lastAngle=s.offset;
    }
    g.imageSmoothingQuality='high';
    g.drawImage(background,0,0,W,H);
    // Clip *after* scattering too, so turning the glazing cannot illuminate
    // or resample even the first stone course outside the aperture.
    g.save();
    g.scale(W/width,H/height);
    g.beginPath();
    g.ellipse(cx,cy,329,325,0,0,TAU);
    g.clip();
    g.drawImage(wheel,cx-pad,cy-pad,2*pad,2*pad);
    g.restore();
  };
})();
