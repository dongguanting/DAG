// 半箱海 — optical study in a rotating glass cell
(() => {
  'use strict';
  const width=1344, height=756, wall=388, ceiling=144, bed=604;
  const depth=bed-ceiling, sx=wall/440, sy=depth/425, mid=(bed+ceiling)/2;
  const sides=[-1,1];
  // Suppress the preview's default site-icon request when running standalone.
  if (!document.querySelector('link[rel=icon]')) {
    const link=document.createElement('link');
    link.rel='icon'; link.href='data:,'; document.head.appendChild(link);
  }

  function light(x,y,rx,ry,color,angle=0) {
    g.save(); g.translate(x,y); g.rotate(angle); g.scale(rx,ry);
    box(-1,-1,2,2,rad(0,0,1,color,color.slice(0,7)+"00"));
    g.restore();
  }
  function stops(x,y,X,Y,pairs) {
    const paint=g.createLinearGradient(x,y,X,Y);
    for(let i=0;i<pairs.length;i+=2) paint.addColorStop(pairs[i],pairs[i+1]);
    return paint;
  }
  function studio() {
    const r=seed(5821), frame=g.createImageData(width,height), d=frame.data;
    for(let y=0,k=0;y<height;y++) {
      const table=1/(1+exp((564-y)*.136)), row=(r()-.5)*table;
      for(let x=-672;x<672;x++,k+=4) {
        const a=exp(-((x/434)**2+((y-288)/356)**2));
        const b=exp(-((x/725)**2+((y-565)/221)**2));
        const c=table*exp(-((x/670)**2+((y-628)/110)**2));
        const f=table*exp(-((x/505)**2+((y-754)/106)**2));
        const noise=(r()+r()+r()-1.5)*(2.8+table)+row;
        d[k]=1+10*a+1*b+5*c+31*f+noise;
        d[k+1]=3+38*a+23*b+45*c+30*f+noise;
        d[k+2]=7+59*a+41*b+60*c+38*f+noise;
        d[k+3]=255;
      }
    }
    g.putImageData(frame,0,0);
  }
  function table(s,contact,foot) {
    const lean=abs(sin(s.angle));
    light(0,contact-28,642,87,'#000111ec');
    light(foot*.4,contact+8,593,44,'#000207f2');
    for(const side of sides) light(422*side,contact-13,214,50,'#00030cee',side*.15);
    g.save(); g.globalCompositeOperation='lighter';
    light(foot*.36,contact+6,470-lean*399,26,'#0e7b9d50');
    light(foot*(.48+lean*.87),contact+1.5,442-lean*623,4,'#368da96b');
    light(foot*(.42+lean*1.6),contact+3,154,14,'#71c6ee34');
    g.save(); g.translate(foot*.55,contact+3);
    g.scale(1-lean*1.6,1); g.globalAlpha=.14; g.filter='blur(3px)';
    g.drawImage(filaments,-388,-3,776,28);
    g.restore();
    light(foot*.5,contact+10,465-lean*588,11,'#05799a25');
    light(25*sin(s.t*2),contact+58,456,36,'#296d9419');
    g.restore();
  }

  // Project the solved polygon into the photographed elevation. The shear
  // compensates for the unequal x/y scales so tan(angle) still cancels out.
  // Oblique tank modes add depth to the 2D travelling wave. Both the front
  // and the middle slice displace exactly the volume specified by the solver.
  function section(s) {
    const p=tiltWater(s), x=[], y=[], rim=[], back=[], t=s.t;
    for(let i=2;i<p.length-2;i+=2) {
      const u=p[i], X=u*sx, q=PI*X/wall;
      // Recover only the saturated tips before applying the camera shear.
      const h=abs(p[i+1])<212.5 ? p[i+1] : s.level+s.slope*u+s.swell*sin(.022*u+3*t);
      const transverse=1.22*sin(1.5*q-.07+1.74*t)-1.16*sin(3*q-.32+2.37*t)
        +.13*sin(2*q-t)-.15*sin(q+t)-.235*sin(4*q+1.9*t)
        +.104*sin(5*q+.73-2*t)-.09*cos(4*q+2.53*t);
      x.push(X);
      // Include the meniscus before conserving area, even at large tilt.
      const wetting=7.8*exp(-(wall-abs(X))*.19);
      const surfaceMode=transverse-.22*sin(q+1.9*t);
      y.push(mid+sy*h+(sx-sy)*s.slope*u+s.swell*surfaceMode-wetting);
    }
    // A trapezoidal integral is exact for the piecewise-linear outline.
    const n=y.length-1;
    let lo=-bed,hi=bed;
    for(let pass=0;pass<26;pass++) {
      let d=(lo+hi)*.5, water=0;
      for(let i=0;i<=n;i++)
        water+=(bed-clamp(y[i]+d,ceiling,bed))*((i===0||i===n) ? .5 : 1);
      if(water>depth*s.fill*n) lo=d;
      else hi=d;
    }
    for(let i=0;i<=n;i++) {
      const X=x[i], edge=wall-abs(X);
      const front=y[i]=clamp(y[i]+(lo+hi)*.5,ceiling,bed);
      const meniscus=7*exp(-edge*.25);
      const q=PI*X/wall;
      const rear=mid-(s.fill-.5)*depth-22+s.slope*X
        +s.swell*(-1.3*sin(.5*q+1.1*t)+.59*cos(.028*X+1.6*t)
        -.26*cos(.052*X+.3+2.5*t)+.14*sin(.078*X+1.8*t)+.45*sin(q-1.65*t));
      const perspective=.43+.57*(1-exp(-edge/24));
      const separation=clamp(front-rear,7,56)*perspective;
      rim.push(X,front);
      back.push(X,max(ceiling,front-separation-meniscus-7*exp(-(((abs(X)-325)/9)**2))));
    }
    return {x,y,rim,back};
  }

  function air() {
    box(-403,132,806,528,'#1d527007');
    light(5,305,340,181,'#8e655d11');
    light(0,185,351,67,'#426ba108');
    for(const a of sides) {
      poly([a*389,133,a*325,167,a*325,604,a*389,650],
        lin(a*325,0,a*389,0,'#b9f7ff21','#42729322','#31719a38'));
      line(a*389,133,a*325,167,1.7,'#8ff8ff57');
      line(a*389,167,a*325,167,1.7,'#b9d8ec68');
      box(a*325-8,166,16,438,lin(a*325-8,0,a*325+8,0,'#65bde900','#a9d4f34f','#7fbeef00'));
      line(a*325,167,a*325,603,1.6,'#d9f3ff60');
      line(a*320.5,167,a*320.5,603,1.1,'#80c8fd32');
      line(a*330,167,a*330,603,1.1,'#50739b44');
      line(a*327,168,a*326,604,2,'#b5d9ff28');
      light(a*329,169,19,5,'#8db9df57',-a*.3);
      light(a*366,193,41,3,'#80b8e316');
      light(a*370,198,22,82,'#0920353d');
      light(a*277,290,7,124,'#70a9dd13');
    }
    const silver=lin(-325,0,325,0,'#539cbe74','#85c8e685','#d7e8ffb0','#6fa5c662','#539cbe7d');
    line(-325,167.5,325,167.5,2.3,silver);
    light(0,193,380,5,'#8ec6f711');
    light(-5,167,213,1.8,'#f2ffffbc');
    light(0,168,383,14,'#70adea13');
  }

  const random=seed(583), lattice=Float32Array.from({length:65536},()=>random()-.5);
  function noise(x,y) {
    const i=floor(x), j=floor(y);
    const l=i&255, r=(i+1)&255, a=(j&255)<<8, b=((j+1)&255)<<8;
    x-=i; y-=j;
    x*=x*(3-2*x); y*=y*(3-2*y);
    return mix(mix(lattice[a+l],lattice[a+r],x),mix(lattice[b+l],lattice[b+r],x),y);
  }
  // Rasterize only the moving surface strip. Warped gradients of short
  // capillary waves reflect alternating studio softboxes and dark flags.
  const filmScale=1.5, film=plate(2*wall*filmScale,depth*filmScale,()=>{}), surface=film.getContext('2d');
  const pixels=surface.createImageData(film.width,film.height);
  function reflections(s,water) {
    const {rim,back}=water, t=s.t, d=pixels.data, stride=film.width;
    d.fill(0);
    const ripple=.14+.86*min(s.swell/16,1.5);
    for(let i=0;i<stride;i++) {
      const x=(i+.5)/filmScale-wall;
      const u=(x+wall)/(2*sx), k=floor(u), f=u-k;
      const front=mix(rim[k*2+1],rim[k*2+3],f);
      const rear=mix(back[k*2+1],back[k*2+3],f);
      const dz=max(.1,front-rear);
      const slope=(rim[2*k+3]-rim[2*k+1])/(2*sx)-s.slope;
      const sun=.2+.8*cos(.009*x-.43)*cos(.012*x+.13);
      const crest=sin(x*.017+t*1.4);
      // Light coming through a crest creates a second, inverted band
      // below the air interface, strongest at the standing-wave antinode.
      const fold=max(0,-sin(1.5*PI*x/wall-.07+1.74*t))**2;
      const echo=min(1,((wall-abs(x))/120)**2)*min(s.swell,18)*(fold*2.17+.12);
      const y0=max(0,floor((rear-ceiling)*filmScale));
      const y1=min(film.height-1,int((front-ceiling)*filmScale));
      for(let j=y0;j<=y1;j++) {
        const z=clamp((ceiling+(j+.5)/filmScale-rear)/dz,0,1);
        const a=noise(.018*x+.52*t,5*z-t);
        const b=noise(.064*x-t,11*z+a*2+t);
        const c=noise(.18*x+.71*t,25*z+a*3+b*3);
        const capillary=noise(.34*x+2*t,58*z+a*4+c*2.9);
        const v=z+ripple*(.33*a+.205*b+.092*c+.037*capillary);
        const normal=sin(11*v+.024*x+1.15*t)+.58*sin(18*v-.034*x-t)
          +.26*sin(.061*x+39*v+3*t)+slope*1.65;
        const glint=max(0,normal-.61+.32*capillary);
        const sky=max(0,.46+normal*.36+v*.39);
        const shine=min(1.38,pow(glint,3)*(.4+max(0,sun))*(1+1.25*b));
        const strip=1/(1+((normal-.74)*9)**2);
        const caustic=.6/(1+((v-.25+.15*crest)*44)**2);
        const fresnel=.46/(1+((v-.89)*24)**2)+.46/(1+((v-.12)*39)**2);
        const beam=clamp(shine+fresnel+.11*sun+.18*c+.12*capillary+
          .44*strip*(.54+sun)+caustic*.55,0,1.6);
        const density=sky*(.45+.45*z+.24*crest);
        const i4=(j*stride+i)*4;
        d[i4]=3+15*density+148*beam;
        d[i4+1]=33+76*density+173*beam+42*z;
        d[i4+2]=59+93*density+180*beam+48*z;
        d[i4+3]=231+24*z;
      }
      const y2=min(film.height-1,y1+int(echo*filmScale));
      for(let j=y1+1;j<=y2;j++) {
        const z=(j-y1)/(y2-y1);
        const a=noise(.034*x+t,5*z-t);
        const b=noise(.11*x-.6*t,12*z+a*3);
        const v=z+.28*a+.145*b;
        const n=cos(19*v+.027*x+t)+.47*cos(.056*x-12*v+1.7*t)+b;
        const l=1/(1+((v-.86)*28)**2)+1/(1+((v-.14)*26)**2)+max(0,n-1)*1.4;
        const i4=(j*stride+i)*4;
        d[i4]=6+102*l;
        d[i4+1]=99+123*l+33*n;
        d[i4+2]=141+129*l+32*n;
        d[i4+3]=min(230,(148+86*l)*min(1,(1-z)*12)*min(1,echo/10));
      }
    }
    surface.putImageData(pixels,0,0);
    g.drawImage(film,-wall,ceiling,wall*2,bed-ceiling);
    const rearLight=lin(-wall,0,wall,0,'#9bd7ff8b','#4d7f9945','#e7f6ffd9','#7bb7ff63','#ccf4ffae');
    const frontLight=lin(-wall,0,wall,0,'#81eaffbf','#a4eaff8b','#eafafffb','#ace7feca','#86d5ee91');
    poly(back,'#c6eeff21',5);
    poly(back,rearLight,1.6);
    // Keep the moving softbox highlights inside the projected water plane.
    g.save();
    g.beginPath();
    for(let i=0;i<back.length;i+=2) g.lineTo(back[i],back[i+1]);
    for(let i=rim.length-2;i>=0;i-=2) g.lineTo(rim[i],rim[i+1]);
    g.closePath(); g.clip();
    const center=2*int((wall+28+24*sin(t))/(2*sx));
    for(let i=center-100;i<=center+100;i+=10) {
      const tangent=atan2(back[i+5]-back[i-3],8*sx);
      g.globalAlpha=1-abs(center-i)/105;
      light(back[i],back[i+1]+2,24,5,'#e9f7ff7d',tangent);
    }
    g.globalAlpha=1;
    for(const a of sides) {
      const k=1+2*int((wall+325*a)/(2*sx));
      const edgeX=back[k-1];
      light(edgeX,back[k]+3,17,5,'#f6faff9d',-a*.23);
      light(edgeX+10*a,back[k]+15,32,4,'#75dfff7b',-a*.12);
    }
    g.restore();
    poly(rim,'#138fc27e',5);
    poly(rim,'#5dd6eead',2.6);
    poly(rim,frontLight,1.12);
    // Short highlights see different parts of the softbox as the wave rolls.
    const r=seed(489);
    for(let i=0;i<233;i++) {
      const j=2*(1+floor(438*r())), x=rim[j];
      const phase=TAU*r(), z=r(), thickness=rim[j+1]-back[j+1];
      const y=mix(back[j+1],rim[j+1],z);
      const lens=r()**4, f=abs(cos(phase+1.85*t));
      const tangent=atan2(mix(back[j+3]-back[j-1],rim[j+3]-rim[j-1],z),4*sx);
      g.globalAlpha=.14+.85*f*f;
      light(x,y,1.5+10*lens,.6+r()*1.2,'#e5faffd1',tangent);
      if(thickness>13 && lens>.45) {
        oval(x,y,1+2.2*lens,.64,'#d4fbffce',tangent);
        if(lens>.67) arc(x,y,1.1+lens,.69,'#ebffffae',.8,2.9);
      }
    }
    g.globalAlpha=1;
  }

  // Gas pockets expand as the hydrostatic pressure drops. The bright
  // crescent and the inverted reflection are drawn in bubble coordinates.
  const motes=(()=>{
    const r=seed(128405), gaussian=()=>r()+r()+r()+r()-2;
    return Array.from({length:4900},(_,i)=>{
      const right=i<1650, left=i<3220&&!right;
      const x=right ? 125+gaussian()*104 : left ? -101+gaussian()*127 : (r()-.5)*774;
      const phase=TAU*r(), dist=r()*depth, radius=(right ? .48 : .28)+r()**6*(right ? 2.88 : 1.14);
      return {x,dist,phase,radius,rise:9+radius*16+r()*15,
        strength:(.23+.77*r())*(right ? 1 : left ? .72 : .52),aspect:.46+.58*r()};
    });
  })();
  const bubble=plate(48,48,()=>{
    circle(24,24,19,rad(23,23,20,'#02264410','#00346173','#65c7eb4c','#c5f6ffaf'));
    arc(24,24,17,4.3,'#00192a64',.24,3.12);
    arc(24,24,17,3.5,'#bcf9ffe3',.77,2.52);
    arc(24,24,18,3.3,'#e6ffffef',-2.94,-.91);
    oval(18,13,7.7,3.9,'#ffffffef',-.28);
    oval(32,18,3.4,6.4,'#a2edff87',-.62);
    oval(25,30,7.7,2.3,'#8bdcffd9',.12);
    circle(31,36,2.4,'#fff');
  });
  function bubbles(s,water) {
    const drift=-Math.tan(s.angle), t=s.t;
    g.save();
    for(const b of motes) {
      const rise=mod(b.dist+t*b.rise,depth);
      const y=bed-rise, x=b.x+rise*drift+6*sin(b.phase+t*1.8+rise*.026);
      if(abs(x)>=wall) continue;
      const submerged=y-water.y[int((x+wall)/(2*sx))];
      if(submerged<0) continue;
      const light=clamp(1.22-submerged/350,.24,1);
      const expansion=b.radius>2.4 && b.phase<1.45 ? 1.41 : 1;
      const size=b.radius*light*expansion;
      g.globalAlpha=b.strength*(.39+.61*light);
      if(size<.75) {
        const diam=.38+1.42*size;
        box(x,y,diam,diam,'#bbf3ff');
      } else {
        const r=(1.37+.38*clamp(size-1.8,0,1))*size;
        const h=b.aspect*1.24*size;
        g.drawImage(bubble,x-r,y-h,2*r,2*h);
        if(size>2.5) {
          oval(x-.15*r,y-.46*h,r*.48,.48,'#f2fffff2');
          oval(x+.27*r,y+.5*h,r*.28,.33,'#c9fdffcb');
        }
      }
    }
    g.restore();
  }

  // A defocused caustic network on the rear pane. Advect the focal
  // points with the local wave slope and warp the projected light paths.
  const haze=plate(int(2*wall/3),int(depth/3),()=>{}), hazeCtx=haze.getContext('2d');
  const hazePixels=hazeCtx.createImageData(haze.width,haze.height);
  function scattering(s,water) {
    const t=s.t, r=seed(578), d=hazePixels.data, cells=[];
    for(let j=0;j<4;j++) for(let i=0;i<6;i++) {
      const x=68*i+29+(r()-.5)*39;
      const k=clamp(int(x/sx),6,434);
      const slope=(water.y[k+6]-water.y[k-6])/(24*sx)-s.slope;
      cells.push([x+slope*23+9*sin(4*i+t+j),63*j+24+(r()-.5)*43+7*cos(t+i+3*j)]);
    }
    const gain=.32+.68*min(s.swell/16,1);
    for(let row=0,index=0;row<haze.height;row++) for(let col=0;col<haze.width;col++,index+=4) {
      const i=col*1.5, j=row*1.5;
      const x=i+7*sin(.05*j+.018*i+t*.48)+2*cos(.13*j+.09*i-t*.6);
      const y=j+9*sin(.038*i+.021*j-t*.42)+1.8*cos(.113*i-.02*j+t*.67);
      let first=1e5, second=1e5;
      for(const p of cells) {
        const a=(x-p[0])**2+(y-p[1])**2;
        if(a<first) {second=first; first=a}
        else if(a<second) second=a;
      }
      const gap=sqrt(second)-sqrt(first);
      const focus=clamp(.42+.71*noise(.026*i+t*.15,.04*j)+.24*sin(.057*i+t*.6),.1,1);
      const intensity=gain*focus*(.74/(1+.097*gap*gap)+.26/(1+.019*gap*gap));
      d[index]=2*intensity; d[index+1]=18*intensity; d[index+2]=24*intensity; d[index+3]=255;
    }
    hazeCtx.putImageData(hazePixels,0,0);
    g.drawImage(haze,-wall,ceiling,wall*2,depth);
  }

  function volume(s,water) {
    const {x,y}=water;
    g.save(); g.globalCompositeOperation='lighter';
    scattering(s,water);
    // A cylindrical pool of light directly below each focusing ridge.
    for(let k=10;k<x.length-10;k+=5) {
      const slope=(y[k+8]-y[k-8])/(32*sx);
      const refracted=slope*.38+sin(s.angle)*.75;
      const density=.14+.86*exp(-(((x[k]+36)/154)**2));
      const a=clamp(.15+(y[k+8]+y[k-8]-2*y[k])*.75,.06,1);
      g.globalAlpha=density*(.18+a*.6);
      light(x[k]-refracted*29,y[k]+26,14,93,'#05779b54',refracted);
    }
    g.globalAlpha=1;
    const i=int((wall-88+46*sin(s.t))/(2*sx));
    const cx=x[i], cy=y[i];
    light(cx,cy+57,24,81,'#0087b055',.09+.19*sin(s.t));
    light(cx-5,cy+64,34,64,'#017cac25',.12);
    // Extend the focused column into two soft sheets of scattered light.
    for(const a of sides) {
      const angle=.52+.10*a+a*.16*sin(s.t);
      const start=cy+min(99,.4*(bed-cy));
      const strength=.34+.66*min(1,s.swell/14);
      // Soft, broken arcs where the divergent rays touch the rear pane.
      for(let j=0;j<17;j++) {
        const u=j/16, d=154*u;
        const x=cx-6+a*d*cos(angle), y=start+d*sin(angle)+5*sin(u*4.4+s.t*a);
        g.globalAlpha=strength*(1-.8*u)*(.73+.27*cos(j*1.6+s.t));
        light(x,y,27,6+7*u,'#087cb621',a*(angle+.14*cos(u*4.4+s.t*a)));
      }
    }
    g.globalAlpha=1;
    light(cx+60,cy+47,175,116,'#0c90a926');
    g.restore();
  }

  function sea(s,water) {
    const {rim}=water;
    g.save();
    poly([-wall,bed,...rim,wall,bed],stops(0,mid-(s.fill-.5)*depth,0,bed,[
      0,'#03324e',.25,'#043c60',.60,'#034673',.81,'#025789',.93,'#046da5',1,'#1290c2'
    ]));
    g.clip();
    g.globalCompositeOperation='lighter';
    light(-24,412,258,186,'#06659239');
    light(0,559,296,147,'#00629249');
    light(2,584,393,45,'#0376941b');
    for(const a of sides) {
      light(365*a,537,101,115,'#0377b651');
      const x=a*335;
      box(x-8,ceiling,16,bed-ceiling,lin(x-8,0,x+8,0,'#9ce9ff00','#84c4e830','#4cc0f700'));
      line(x,ceiling,x,bed,1.6,'#a1dffc46');
      line(x-4*a,ceiling,x-4*a,bed,1,'#77dcff38');
      light(x,531,12,136,'#0a77a724');
      light(365*a,421,39,138,'#0f78a218');
      line(x+6*a,ceiling,x+6*a,bed,2,'#93dcff21');
      line(x+2*a,ceiling,x+2*a,bed,2,'#c1e8fa2a');
      light(284*a,488,7,114,'#92dcff0c');
    }
    light(0,565,459,5,'#399eca34');
    line(-290,565,290,565,1.8,lin(-290,0,290,0,'#84ceff09','#a1f0ff26','#84ceff09'));
    volume(s,water);
    g.globalCompositeOperation='source-over';
    bubbles(s,water);
    g.restore();
    reflections(s,water);
  }

  // Interference of two refracted wave families in a shallow viewing angle.
  // The same illumination falls through the slab onto the studio floor.
  const filaments=plate(776,64,()=>{});
  const caustic=filaments.getContext('2d'), causticFrame=caustic.createImageData(776,64);
  function focus(s,water) {
    const time=s.t, strength=.27+.74*min(1,s.swell/16);
    const d=causticFrame.data;
    for(let i=0;i<776;i++) {
      const j=clamp(int(i/(2*sx)),2,water.y.length-3);
      const slope=(water.y[j+2]-water.y[j-2])/(8*sx);
      const x=i-wall, u=x*.022+(slope-s.slope)*.97;
      const a=sin(u+time*.83), b=sin(1.66*u-time), c=sin(.64*u+time*.7);
      const lamp=exp(-(((x-34*sin(1.6*time))/95)**2));
      for(let k=0;k<64;k++) {
        const v=k*.144;
        const z=v+.48*b+.28*sin(u*1.3+v+.62*time);
        const h=sin(1.2*z+a)+.6*cos(2*u-.53*v+time)+.18*b+.1*sin(5*z+u);
        const m=sin(u+.66*sin(.7*v+2*c))+.6*cos(1.2*z-.84*time);
        const rays=.49/(1+550*h*h)+.23/(1+180*m*m)+.07/(1+6*h*h);
        const l=(.26+lamp*.45)*strength*rays + lamp*(.06+.035*c+.09/(1+3*m*m));
        const index=(k*776+i)*4;
        d[index]=184*l; d[index+1]=241*l; d[index+2]=250*l; d[index+3]=255;
      }
    }
    caustic.putImageData(causticFrame,0,0);
  }

  function bottom(s) {
    box(-wall,598,wall*2,54,stops(0,598,0,652,[
      0,'#8bdfff52',.043,'#84d6f4',.10,'#83ccea',.174,'#3296ba',.24,'#2b87ac',
      .32,'#056391',.74,'#02537e',.92,'#024666',1,'#6acdeb'
    ]));
    for(const a of sides) {
      poly([a*335,604,a*388,604,a*388,650], '#47c3f398');
      line(335*a,604,388*a,650,8,'#9ce4fa62');
      line(335*a,604,388*a,650,2,'#d7faffac');
      light(a*363,614,61,32,'#86dff89e');
      light(a*370,626,33,13,'#89d6ef65');
      light(a*372,639,39,13,'#7bd6f988');
      line(336*a,607,349*a,646,4,'#91d4ea33');
      line(337*a,603,337*a,649,2,'#91d4ea49');
      light(a*335,606,28,18,'#c8f1ffd5');
      line(331*a,601,380*a,650,3,'#b8f6ff73');
      line(a*363,603,a*363,649,7,'#91d4ea31');
      light(a*339,624,12,55,'#b5eaff51');
    }
    light(0,626,242,31,'#078ad999');
    g.save(); g.globalCompositeOperation='lighter';
    g.drawImage(filaments,-388,607,776,42);
    g.globalAlpha=.19;
    g.drawImage(filaments,-238,615,483,37);
    g.globalAlpha=1;
    const random=seed(495);
    for(let i=0;i<1300;i++) {
      const x=(random()-.5)*767, y=610+random()*38;
      const len=random()**11*12;
      box(x,y,len+.5,.32+random()*.35,i%3?'#75d8ff30':'#defdff63');
    }
    g.restore();
    light(0,604,247,12,'#e7fdff92');
    light(0,603,175,2.6,'#ffffffde');
    // Secondary, dimmer bubble images reflected by the polished floor.
    g.save();
    for(const b of motes) {
      const h=mod(b.dist+s.t*b.rise,depth);
      if(h>120) continue;
      const x=b.x-h*Math.tan(s.angle)+6*sin(b.phase+1.8*s.t+h*.026);
      g.globalAlpha=.4*b.strength*(1-h/160);
      const y=646-.21*h;
      box(x,y,min(2,b.radius+.35),1,'#d4faff');
    }
    g.restore();
    for(const y of [599,603,606,610,613,649])
      line(-wall,y,wall,y,1.5,lin(-wall,0,wall,0,'#aceaff96','#aff5ff30','#d5f5ffd0','#aff5ff30','#aceaff96'));
    light(27*sin(1.6*s.t),636,110,4,'#c2f4ff81',.123*sin(s.t+1));
    light(34*cos(1.4*s.t),642,88,2.5,'#8ddcff6d',.05*cos(s.t));
    light(30*cos(1.8*s.t),617,182,4,'#95f1ff71',-.034*cos(s.t));
  }

  // Fine, stationary striae in the cast side glass and sensor grain. This
  // layer is generated once so the speckle does not flicker with the water.
  function grainLayer() {
    const r=seed(33970), frame=g.createImageData(810,540), d=frame.data;
    for(let y=0,k=0;y<540;y++) for(let x=-405;x<405;x++,k+=4) {
      const bevel=abs(x)>387||y>519;
      const grain=(r()+r()+r()-1.5)*(bevel ? 17 : 5);
      const waves=bevel ? 12*noise(x*.4+y*.04,y*.062)+13*noise(.1*x,.24*y+.058*x)
        : 2*noise(x*.04,y*.06);
      const a=grain+waves;
      if(a>0) {d[k]=114;d[k+1]=222;d[k+2]=248}
      d[k+3]=abs(a)*(a>0 ? .84 : 2.4);
    }
    g.putImageData(frame,0,0);
  }

  function glass(water) {
    const storm=seed(37995);
    const rim=lin(-401,0,401,0,'#4abed75f','#4d90b787','#c1e5ffd0','#4384ac7d','#94eaff6b');
    line(-401,132,401,132,3,rim);
    line(-397,132,397,132,.75,'#c7e9ff3f');
    line(-397,133.5,397,133.5,1,'#0d456192');
    for(const x of [-319,-180,-128,43,181,322]) light(x,132,13,1.5,'#cbfcffa3');
    for(const a of sides) {
      box(a*wall,132,16*a,534,stops(a*388,0,a*404,0,[
        0,'#5fb1d78a',.10,'#60d7fba1',.22,'#084363ea',.37,'#074764da',
        .76,'#144d66df',.88,'#348eaf79',1,'#43cbe345'
      ]));
      line(a*389,132,a*389,665,1.38,'#70c8e39e');
      line(a*392,132,a*392,665,1,'#699aca3c');
      line(a*403.5,134,a*403.5,663,1,'#64c8e445');
      line(a*388,132,a*388,649,3,lin(0,132,0,649,'#0b37495c','#7ed9ff43','#97f2ffc0'));
      light(a*397,375,6,271,'#52cce521');
      light(a*398,505,6,158,'#011d30b4');
      light(a*397,250,7,92,'#63ebfb20');
      const level=water.y[a<0?0:water.y.length-1];
      light(a*395,level,13,14,'#3eacdb7f');
      line(391*a,level+4,401*a,level,1.3,'#66d2ed5e');
      for(let j=0;j<94;j++) {
        const y=j<36?134+storm()*64:612+storm()*53;
        const alpha=storm()*.38;
        g.globalAlpha=alpha;
        const x=389+storm()*11;
        line(x*a,y,403*a,y-2-storm()*6,.35+storm(),j%3?'#9beffd':'#031d30');
      }
      g.globalAlpha=1;
      light(a*386,590,8,144,'#a1f8ff59');
      line(a*388,612,a*404,613,2,'#508da56d');
    }
    box(-388,649,776,18,stops(0,649,0,667,[
      0,'#a3e5fded',.18,'#6ccce5e3',.28,'#104b64dd',.67,'#1a5971f5',
      .79,'#89e4f3bd',1,'#1d5266c8'
    ]));
    for(let y of [650,653,662,666,669]) line(-388,y,388,y,1.2,rim);
    for(const a of sides) {
      line(a*388,648,a*388,666,2,'#cffbffb9');
      for(let j=0;j<17;j++) {
        const u=386-44*storm();
        line(a*u,652,a*(u+11*storm()),664,1+4*storm(),j%2?'#89eeff41':'#00304841');
      }
      light(a*338,658,9,13,'#beffff52',-a*.18);
      light(a*233,659,111,6,'#80e4ff24');
      light(a*395,642,9,23,'#6feaff31');
    }
    light(0,658,192,11,'#36cbee83');
    light(0,662,86,6,'#a4ffff8b');
    line(-385,666,385,666,1.45,'#66c5f07b');
    g.beginPath(); g.roundRect(-404,131,808,535,3);
    g.strokeStyle='#82edff34'; g.lineWidth=1; g.stroke();
  }

  art[5]=s=>{
    const water=section(s), turn=sin(s.angle), span=abs(turn)*404+267.5*cos(s.angle);
    const zoom=min(1,351/span), cy=min(398.5,731-zoom*span);
    const foot=404*Math.tanh(12*turn)*cos(s.angle)-267.5*turn;
    g.save();
    g.scale(W/width,H/height);
    g.drawImage(cache('ocean-studio',studio,width,height),0,0);
    g.translate(672,0);
    focus(s,water);
    table(s,cy+zoom*span,foot*zoom);
    g.translate(0,cy); g.rotate(s.angle); g.scale(zoom,zoom); g.translate(0,-398.5);
    g.lineJoin=g.lineCap='round';
    g.beginPath(); g.roundRect(-405,130,810,540,4); g.clip();
    air();
    g.save(); g.beginPath(); g.rect(-wall,ceiling,2*wall,651-ceiling); g.clip();
    sea(s,water);
    bottom(s);
    g.restore();
    glass(water);
    g.drawImage(cache('ocean-grain',grainLayer,810,540),-405,130);
    g.restore();
  };
})();
