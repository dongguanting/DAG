'use strict';

(() => {
  // Visual midpoint between the scoring button and the framing of the rink.
  const cx = 924, cy = 360, radius = 48;
  const sat = x => clamp(x, 0, 1);
  const smooth = x => {
    const t = sat(x);
    return t * t * (3 - 2 * t);
  };
  const bell = (x, y) => exp(-x * x - y * y);

  // Smooth random fields at several lengths, in sheet coordinates.
  function lattice(random) {
    const values = Float32Array.from({length: 65536}, () => 2 * random() - 1);
    return (x, y) => {
      const i = floor(x), j = floor(y), a = i & 255, b = (i + 1) & 255;
      const k = (j & 255) << 8, l = ((j + 1) & 255) << 8;
      const u = smooth(x - i), v = smooth(y - j);
      return mix(mix(values[k+a], values[k+b], u), mix(values[l+a], values[l+b], u), v);
    };
  }

  function edge(distance, width) {
    const u = distance / width;
    return .76*smooth(.5+u) + .24*smooth(.5+u*.2);
  }

  // Paint embedded in the ice, under a translucent, irregular surface.
  function ice() {
    const random = seed(691), noise = lattice(random);
    const pixels = g.createImageData(W,H), data = pixels.data;
    for (let y=0, k=0; y<H; y++) {
      for (let x=0; x<W; x++, k+=4) {
        const dx=x+.5-cx, dy=y+.5-cy;
        const fleck = noise(x/2.3,y/2.3), frost = noise(x/14,y/9), mist = noise(x/77,y/56);
        const d = sqrt(dx*dx+dy*dy*1.017) + .53*fleck + .3*frost;
        const blue = edge(294.8-d,2.2) - edge(203.1-d,2.4);
        const red = edge(112-d,2.4) - edge(37.5-d,3);
        const fill = bell((x-700)/710,(y-390)/575);
        const lamp = bell((x-1300)/455,(y-15)/367);
        const base = 45 + 155*fill + 105*lamp
          + 11*bell((x-705)/190,(y-118)/180)
          + 5*bell((x-171)/170,(y-550)/176)
          - 10*bell((x-145)/315,y/158)
          - 22*bell((x-1240)/457,(y-770)/224)
          - 6*bell((x-1260)/150,(y-295)/173);
        const green = 28 - base*.093;
        const sky = 38 - base*.086;
        const light = 17 - dy*.083 + dx*.012 + 17*bell((dy+2)/92,0)
          + 9*mist + 4*frost - 20*bell((dx+160)/104,(dy+181)/92)
          + 7*bell((dx-125)/159,(dy+224)/63);
        // A compressed surface is rougher in the two banks of swept ice.
        const scuffed = bell((abs(dy)-84)/60,0);
        const drift = noise((x+mist*8)/32, (y+.0038*x*frost+4*mist)/2.7);
        const facets = noise((x+5*mist)/3.6,(y+3*frost)/3.2);
        const cloud = mist*4 + frost*2.6 + fleck*4 + (3.8*facets+5.1*drift)*(scuffed+.26);
        const rough = .57*drift + .3*facets + .44*fleck;
        const chips = smooth((rough-.53)*2.1) * (scuffed+.18);
        const abrasion = chips*(14+28*blue+6*red) - 9*scuffed*smooth((-rough-.36)*2);
        const grain = (random()+random()+random()-1.5) * (6.7+scuffed*2.6+8*blue+5*red);
        const r=mix(mix(base,light,blue),190-dy*.07 + 4*mist,red);
        const b=mix(mix(base+sky,light+114,blue),81-dy*.12,red);
        const greenChannel=mix(mix(base+green,light+47,blue),76-dy*.12,red);
        const v = min(abs(dx),abs(dy)) + .46*fleck;
        const lineShadow = (.13*exp(-v*v/11)+.13*exp(-v*v/1.7))*(1+.4*frost+.42*fleck);
        const scatter = cloud + grain + abrasion - 12*exp(-((d-37)**2)/16) - 4*exp(-((d-295)**2)/67);
        data[k]   = r*(1-lineShadow) + scatter;
        data[k+1] = greenChannel*(1-lineShadow) + scatter;
        data[k+2] = b*(1-lineShadow) + scatter;
        data[k+3] = 255;
      }
    }
    g.putImageData(pixels,0,0);
    circle(cx,cy,3,'#527da492');
    scratches(random);
  }

  // Each score in the pebbled ice has a pale crushed lip and a darker groove.
  function scratches(random) {
    const signed = () => random() * 2 - 1;
    function score(x, y, angle, len, bend, width, alpha) {
      at(x, y, angle, () => {
        const groove = new Path2D();
        groove.moveTo(-len*.5,0);
        groove.quadraticCurveTo(0,bend,len*.5,0);
        g.globalAlpha=alpha;
        g.strokeStyle=lin(-len/2,0,len/2,0,'#172e4100','#21374951','#172e4100');
        g.lineWidth=width*1.15;
        g.stroke(groove);
        g.translate(.45,-.9);
        g.strokeStyle=lin(-len/2,0,len/2,0,'#eefaff00','#e9edfc8c','#ffffff','#ffffffa0','#e6eeff00');
        g.lineWidth=width;
        g.stroke(groove);
      });
    }
    for (let i=0; i<1750; i++) {
      const len=13+random()**4*330;
      score(random()*W,random()*H,signed()*(i%4? .52:PI/2),len,
        len*signed()*.19,.41+random()*.85,.044+random()**4*.29);
    }
    // The denser horizontal fans trace earlier stones running through the house.
    for (let i=0; i<66; i++) {
      const x=random()*W, y=cy+(i%2 ? 1 : -1)*(35+random()*102);
      const len=109+random()*380, angle=signed()*.23;
      const bend=len*signed()*.15;
      const p=random()*.15+.035;
      score(x,y,angle,len,bend,random()*5+2,p*.55);
      for(let j=0; j<8; j++) {
        score(x,y+signed()**3*12,angle+.018*signed(),len,bend+signed()*5,
          .54+random()**2*3,p*(.3+.7*random()));
      }
      // Fine broken ridges of ice dust, concentrated on short stretches.
      const mid=signed()*.27, ca=cos(angle), sa=sin(angle);
      for (let j=0; j<410; j++) {
        const t=mid+(signed()+signed())*.18;
        const u=t*len, v=(.5-2*t*t)*bend + (signed()+signed()+signed())*4.2;
        const px=x+u*ca-v*sa, py=y+u*sa+v*ca;
        const r=.31+1.01*random()**3;
        g.globalAlpha=p*(.46+2.3*random());
        oval(px-.51,py+.83,r*1.37,r*.89,'#25334395',angle);
        oval(px,py,r*1.2,r*.72,'#fff',angle);
      }
      g.globalAlpha=1;
    }
    // Long, isolated hairline cuts catch the key light at grazing angles.
    for (let i=0; i<75;i++) {
      const len=101+random()*267;
      score(random()*W, random()*H, signed()*1.6, len, signed()*.19*len,
        .62+random()*.7,.19+random()*.32);
    }
    for (let i=0;i<16500;i++) {
      const x=random()*W, y=random()*H, size=.29+.85*random()**6;
      g.globalAlpha=.04+random()**4*.55;
      circle(x-.63,y+.75,size*1.16,'#233f598f');
      circle(x,y,size,'#fdffff');
    }
    // Intermittent frost blooms around gouges, with a few larger icy flecks
    // at their leading edges. Keep the same relief on both paint and bare ice.
    for (let i=0; i<210; i++) {
      const onLane=i%3!==0;
      const x=random()*W, y=onLane?cy+signed()*130:random()*H;
      const angle=onLane?signed()*.4:random()*PI;
      const ca=cos(angle), sa=sin(angle), spread=5+random()*40;
      for(let j=0;j<88;j++) {
        const u=(signed()+signed())*spread, v=(signed()+signed())*(2.4+abs(u)*.08);
        const px=x+u*ca-v*sa, py=y+u*sa+v*ca;
        const size=.34+random()**4*1.37;
        g.globalAlpha=.055+random()**2*.28;
        oval(px-.8,py+.8,size*1.15,size*.68,'#1b324561',angle);
        oval(px,py,size,size*.65,'#fff',angle);
      }
    }
    g.globalAlpha=1;
  }

  // A local shadow plate is translated independently of the ice.
  function shade(angle) {
    const w=280, h=254;
    const pixels=g.createImageData(w,h), data=pixels.data;
    const ca=cos(angle), sa=sin(angle);
    for (let j=0,k=0;j<h;j++) {
      for (let i=0;i<w;i++,k+=4) {
        const x=i+.5-214, y=j+.5-70;
        const u=y*sa-x*ca, v=y*ca+x*sa;
        // Project the low, wide stone and the narrower raised grip separately.
        const reach=clamp(u,0,107);
        const blur=4.9+.075*reach;
        const body=1-smooth(.5+(hypot(u-reach,v)-45+reach*.059)/(2*blur));
        const grip=1-smooth(.5+(hypot(u-clamp(u,90,148),v+2)-21)/39);
        const occlusion=1-smooth((hypot(x+2.1,y-1.5)-40)/16);
        const alpha=1-(1-.91*occlusion)*(1-body*(.63-.0011*reach))*(1-grip*.49);
        data[k]=4; data[k+1]=15; data[k+2]=23; data[k+3]=255*alpha;
      }
    }
    g.putImageData(pixels,0,0);
  }

  function castShadow(x,y) {
    const t=sat(x/W);
    const cast=cache('curl.shadow',()=>shade(.56),280,254);
    at(x,y,-.2*(t-.3),()=>{
      g.globalAlpha=.64+.31*t;
      g.drawImage(cast,-214,-70);
    });
  }

  // Supersampled stone shoulder. The polished impact band reflects a narrow
  // strip of sky, while mica and quartz break up the highlight on the granite.
  function granite(random) {
    const img = g.createImageData(200,200), data = img.data;
    const noise = lattice(random);
    for (let j=0,k=0;j<200;j++) {
      for (let i=0;i<200;i++,k+=4) {
        const x=(i+.5)/2-50, y=(j+.5)/2-50, r=hypot(x,y);
        if (r>radius+.24 || r<32) continue;
        const key=(.795*x-.607*y)/r;
        const rim=r-45.3;
        const sun=smooth((key+.33)/1.33);
        const grazing=bell(rim/.91,(key-.83)/.32);
        const quartz=noise(x*1.7,y*1.7);
        const feldspar=noise(x*.67,y*.65);
        const crystal = .4*(random()-.5) + .43*quartz + .24*feldspar;
        const fleck = 43*crystal + 42*smooth((abs(crystal)-.18)/.31)*Math.sign(crystal);
        const polished = smooth((r-43.6)/1.5);
        const diffuse = (24+6*key+101*sun+17*sun**5) * (.66+.34*smooth((r-33)/6));
        const reflected = 63*grazing + (15+50*sun)*bell((rim-1.47)/.52,0)
          + 24*bell((rim-1.1)/.32,(key+.66)/.24) - (12+25*sun)*bell((rim+.85)/.41,0);
        const luma = diffuse + reflected + fleck*(1.02+.48*sun-.54*polished) + 6;
        const warmth = sun*(4+feldspar*7);
        data[k]=luma+warmth;
        data[k+1]=luma+1;
        data[k+2]=luma-warmth*.9;
        data[k+3]=255*sat((radius-r)*2+.5);
      }
    }
    g.putImageData(img,0,0);
    arc(0,0,47.45,.55,'#f3ede298',-1.46,.33);
    arc(0,0,46.78,.35,'#fff7edbc',-.97,.02);
    arc(0,0,46.33,.65,'#79798152',.89,2.77);
    // Inset steel retaining ring and a short lip shadow on the stone.
    circle(-1.7,1.4,37.7,rad(-1.7,1.4,37.7,'#04060aef','#06090bdd','#04040900'));
    arc(-.45,.4,35.4,2.5,'#0e10149c');
    arc(0,0,35.1,1.7,lin(-31,22,31,-22,'#313437','#151516','#a9a59e','#484949','#ddddcf','#fffffa'));
    arc(0,0,35.6,.47,'#fffad7cc',-1.33,.08);
    arc(0,0,34.18,.86,'#170e0bb8');
  }

  function enamel(team, angle, random) {
    const colors = team
      ? ['#fffdd9','#ffed3b','#ffde01','#f1c700','#c5a000','#927000']
      : ['#f85442','#dc1515','#b5060a','#910006','#680205','#330304'];
    const cap=rad(23,-20,65,...colors);
    circle(0,0,33.86,cap);
    // Reflection in the convex outer skirt and a thin return of light below.
    arc(0,0,32.45,2.75,lin(-30,13,26,-24,'#20080080','#4b1b0012','#ffefbf55','#fffad8a4'));
    arc(0,0,31.15,.52,'#fffaeb70',.81,2.5);
    arc(0,0,32.7,.86,'#fffdebeb',-1.29,-.03);
    arc(0,0,32.15,1.28,'#fffcf57b',-1.09,-.51);
    glow(25,-19,9,'#fffccbbe');
    oval(25,-19,1.4,3.48,'#fffeece0',.8);
    // A slight stipple in the moulding interrupts the reflected strip light.
    for (let i=0;i<1440;i++) {
      const a=TAU*random(), d=33*sqrt(random());
      circle(d*cos(a),d*sin(a),random()*.48,i%3?'#5516031b':'#fff7ce38');
    }
    for (let j=0;j<4;j++) {
      const a=angle+j*PI/2;
      const x=cos(a)*27.65, y=sin(a)*27.65;
      const q=.5+(x-y)/83;
      circle(x-.6,y+.61,3.32,'#250c0065');
      circle(x,y,3.1,lin(x-2,y+2,x+2,y-2,'#fff7cc','#675a44','#342d23'));
      circle(x,y,2.47,lin(x-1.2,y+1.7,x+1.4,y-1.7,'#504a49','#aba897','#eaebd8','#65655f'));
      circle(x,y,.98,'#49453b');
      circle(x+.73,y-.85,.63,'#ffffffef');
      circle(x,y,3.22,'rgba(34,23,12,'+(.47*(1-q))+')');
    }
  }

  function grip(team, angle) {
    const plastic=team
      ? ['#755004','#a37c00','#d5aa02','#f7d31e','#ffee69','#ffda00']
      : ['#350206','#620203','#a00406','#c7100c','#f53e36','#980204'];
    const stem='M 6 -12 Q 6 -18 1 -18.5 Q -3 -18.5 -3 -12 L -3 19';
    const shell='M 0.5 19 C 0 24 -7.4 24 -7.5 18.5 L -7.9 -11 Q -8.3 -23 1 -23.5 C 9 -24 12 -17 11 -12 C 10 -7 6 -6 2 -9 Z';
    const side=cos(angle)*.8-sin(angle)*.6;
    const front=sin(angle)*.8+cos(angle)*.6;
    g.save();
    g.beginPath();
    g.arc(0,0,33.5,0,TAU);
    g.clip();
    g.rotate(angle);
    g.lineCap='round';
    g.lineJoin='round';
    const tint = team?'#412400':'#160007';
    // The neck grazes its foot, then lifts clear. Project each end at its own height.
    for(let i=0; i<10; i++) {
      const t=i/9;
      g.globalAlpha=.093;
      const x=-side*(11+5*t), y=front*(11+5*t);
      stroke('M 6 -12 Q '+(2+x)+' '+(-18+y)+' '+(-3+x)+' '+(-12+y)
        +' L '+(-3+x*1.28)+' '+(19+y*1.28),tint,8+4*t);
    }
    g.globalAlpha=1;
    glow(4,-10,12,'#270d009e');
    oval(6,-11,5.9,6.4,rad(7,-13,8,plastic[3],plastic[2],plastic[0]));
    shape(shell,plastic[0]);
    stroke(stem,lin(-8,0,4,0,...plastic),8.6);
    // Knuckle, crease and a narrow softbox reflection along the grip.
    const joint=rad(1+side*3,-17.3-front*4,11,team?'#fff384':'#ff5753',plastic[3],plastic[1],'#0000');
    stroke('M -3 -8 Q -3.6 -19 1 -18.5 Q 6 -18.5 6 -12',joint,8.36);
    stroke('M 2 -10 Q 2 -15 5 -15',plastic[0],1.3);
    stroke('M -5.9 19 L -6 -11 Q -6 -19 -1 -21',plastic[1],1.26);
    stroke('M -3 19 L -3 -13',lin(-3,19,-3,-13,'#2a04005e','#f95b0005','#fc9e0600'),7);
    stroke('M -1.1 19 L -.93 -9 Q -.45 -16 1 -16.7',
      lin(0,20,0,-17,'#fff9a825','#fff2b78a','#ffffd829','#fffcda98'),.84+side*.56);
    stroke('M -4 -19.3 Q -1 -23 3.9 -21.1','#fff9a577',.78);
    glow(-.25,-15.85,5.2,'#fff9cb98');
    oval(-.25,-15.85,1.23,1.66,'#fffef4',.59);
    oval(3.5,-21.1,1.96,.55,'#fff8beac',.38);
    oval(-2.3,20,1.48,.61,'#fff1a46f',-.35);
    g.restore();
  }

  function stone(team,index) {
    const random = seed(index*109+906);
    g.scale(2,2);
    g.translate(50,50);
    granite(random);
    const angle=team ? (index===1?-.46:.58) : .02;
    enamel(team,angle,random);
    grip(team,angle);
  }

  // A new game owns a new rocks array. Keep the accumulated running-band
  // marks with that array and never write to a rock or the game state.
  const tracks = new WeakMap();

  function mark(ctx, previous, rock, random) {
    const [x,y,vx,vy] = rock;
    const dx=x-previous.x, dy=y-previous.y, len=hypot(dx,dy);
    if (len<.5) return;
    const speed=sat(hypot(vx,vy)/660);
    ctx.save();
    ctx.translate(previous.x,previous.y);
    ctx.rotate(atan2(dy,dx));
    // There is only a narrow ring of contact with the pebbled ice.
    ctx.fillStyle='#f2fbff';
    for (const sign of [-1,1]) {
      for (let n=0;n<4;n++) {
        ctx.globalAlpha=(.06+.17*speed)*(.73+.26*sin(previous.dist*.06+sign+n));
        ctx.fillRect(0,(19.5+1.41*n)*sign,len,n===2?1.26:.7);
      }
      ctx.globalAlpha=.019+.061*speed;
      ctx.fillRect(0,21*sign-3.6,len,7.2);
    }
    for(let i=0;i<len*2.6;i++) {
      const px=random()*len, py=(random()<.5?-1:1)*(21+7*(random()+random()-1));
      ctx.globalAlpha=(.18+.43*speed)*random();
      const size=.36+random()**2*1.02;
      ctx.fillRect(px,py,size*1.62,size);
    }
    ctx.restore();
    previous.dist+=len;
    previous.x=x;
    previous.y=y;
  }

  function trail(s) {
    let path = tracks.get(s.rocks);
    if (!path) {
      // A preset can be launched and advanced before its first paint.
      const origin = s.shot ? rink().rocks : s.rocks;
      path = {last:origin.map(([x,y]) => ({x,y,dist:0})), random:seed(607)};
      tracks.set(s.rocks,path);
    }
    if (!s.shot) return;
    if (!path.ctx) {
      const layer=document.createElement('canvas');
      layer.width=W;
      layer.height=H;
      path.ctx=layer.getContext('2d');
    }
    s.rocks.forEach((rock,i) => mark(path.ctx,path.last[i],rock,path.random));
    g.drawImage(path.ctx.canvas,0,0);
  }

  function guide(s) {
    if (!s.aim) return;
    const [x,y] = s.rocks[0], [tx,ty] = s.aim;
    // Match the launch limits in shooting(), including very short drags.
    const dx=clamp((tx-x)*1.1,160,1280)/1.1, dy=ty-y;
    const angle=atan2(dy,dx);
    let len=hypot(dx,dy);
    for(let i=1;i<s.rocks.length;i++) {
      const [X,Y]=s.rocks[i];
      const forward=(X-x)*cos(angle)+(Y-y)*sin(angle);
      const side=(X-x)*sin(angle)-(Y-y)*cos(angle);
      if (forward>0 && abs(side)<radius+7)
        len=min(len,forward-sqrt((radius+7)**2-side**2));
    }
    if (len<70) return;
    at(x,y,angle,() => {
      g.lineCap='round';
      g.lineJoin='round';
      g.setLineDash([8,10]);
      line(56,0,len-12,0,4,'#fffeefad');
      line(56,0,len-12,0,1.85,'#79202ce0');
      g.setLineDash([]);
      const head=[len-15,-7,len,0,len-15,7,len-11,0,len-15,-7];
      poly(head,'#fffdeaca',2.8);
      poly(head,'#922033');
    });
  }

  art[6] = s => {
    g.drawImage(cache('curl.ice',ice),0,0);
    trail(s);
    for (const [x,y] of s.rocks) castShadow(x,y);
    guide(s);
    s.rocks.forEach(([x,y,,,team],i) => {
      const body=cache('curl.stone.'+team+'.'+i,()=>stone(team,i),200,200);
      g.drawImage(body,x-50,y-50,100,100);
    });
  };
})();
