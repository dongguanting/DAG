// 再来三位 · window light on linen. All distances below are in 1344 × 756 space.
(() => {
  'use strict';
  const {PI, sin, cos, hypot, atan2, sqrt, exp, min, max, abs, floor, ceil} = Math;
  const turn = 2 * PI, cx = 672, cy = 376.5;
  const sat = a => min(1, max(0, a));
  function smooth(t) {
    const u=sat(t);
    return u*u*(3-2*u);
  }
  const bell = t => exp(-t*t);
  const random = n => () => (n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 4294967296;
  const rng = random(918074);
  const field = Float32Array.from({length: 65536}, () => rng()*2-1);
  function noise(x, y) {
    const i = floor(x), j = floor(y), u = smooth(x-i), v = smooth(y-j);
    const a = (i+Math.imul(j,317))&65535;
    return (field[a]*(1-u)+field[(a+1)&65535]*u)*(1-v)
         + (field[(a+317)&65535]*(1-u)+field[(a+318)&65535]*u)*v;
  }

  function canvas(w,h) {
    const c = document.createElement('canvas');
    c.width = ceil(w); c.height = ceil(h);
    return c;
  }
  function paint(c, fn) {
    const ctx = c.getContext('2d'), {width:w, height:h} = c;
    const im = ctx.createImageData(w,h), data = im.data;
    for (let j=0, p=0; j<h; j++) {
      for (let i=0; i<w; i++, p+=4) fn(i+.5, j+.5, data, p);
    }
    ctx.putImageData(im,0,0);
    return ctx;
  }

  // An oblique window lights the two sides of the cloth at different angles.
  // Broad creases, buckling of the threads and individual slubs use separate scales.
  function linen(x,y,grain) {
    const buckle = noise(x/66,y/83)*8 + noise(x/29,y/33)*3 + noise(x/10,y/7);
    const t = y + .72*buckle + 9*noise(x/158,y/80);
    const s = x + .4*buckle + .027*y;
    const warp = s*.392 + .13*noise(x/13,y/11) + .06*noise(x/3,y/4);
    const weft = (y-.021*x)*.419 + .36*noise(x/53,y/57)+.13*noise(x/9,y/13);
    const yarn = 5.5*noise(s*.77,y/26)+6.3*noise(x/35,weft*1.8)
      + 4.3*sin(turn*warp) + 4.4*cos(turn*weft)+6.5*sin(PI*warp)*sin(PI*weft);
    const crinkle = 7*noise(s/53,t/25) + 6*noise(s/21,t/12)
      + 4*noise(s/8,t/5)+3*noise(s/4,t/2)+3*noise(s/16,t/67);
    const folds = 9*noise(s/124,t/80) + 8*noise(s/79,t/51)
      + 7*noise((s+.98*t)/24,(t-s)/88) + 5*noise((s+.91*t)/8,t/59)
      + 4*noise((s+.48*t)/6,(t-s)/45) + 4*noise(s/51,(t+.05*s)/7);
    const crease = (d,w) => 10*bell((d-w)/w)-13*bell((d+w*.33)/w);
    const diagonal = s + t*.8 - 365;
    const pleats = crease(t-.04*s-414,18)*bell((s-69)/297)
      + crease(diagonal,12)*bell((x-229)/157)
      + crease(diagonal-50,7)*bell((x-225)/139)
      + crease(s+t*.59-198,21)*bell((x-67)/152)
      + crease(t-.06*x-357,20)*bell((x-93)/240)
      + crease(t+.05*x-500,18)*bell((x-106)/217)
      + crease(t+.6*s-977,20)*bell((x-1125)/174)
      + crease(t+.45*s-794,17)*bell((x-324)/163)
      + crease(t-.2*s-544,10)*bell((x-130)/205);
    const high = 42*(1-smooth((t-.58*x-100)/288));
    const falloff = 41*smooth((x-781-.61*t)/310);
    const illum = 157+high-falloff + 5*bell((x-318)/190)
      - 18*bell((t-.09*x-335)/43)*bell(x/185) - 11*bell((t-478)/39)*bell(x/230)
      - 24*smooth((x-920)/280)*smooth((t-318)/239)
      - 11*bell((x-863)/236)*bell(t/137)
      + 23*bell((t-.1*x-372)/52)*bell(x/325)
      + 14*bell((t-555)/105)*bell((x-290)/150)
      + 36*bell((t-.24*x-245)/120)*smooth((x-976)/330)
      - 10*bell((t-192)/42)*bell((x-237)/160);
    return illum + folds + pleats + crinkle + yarn*1.12 + grain*10;
  }

  function table(scale) {
    const c = canvas(1344*scale, 756*scale), rand = random(630);
    paint(c, (i,j,d,p) => {
      const x=i/scale, y=j/scale, u=x-671.4, v=y-379.5, r=sqrt(u*u+v*v);
      const grain=rand()+rand()+rand()-1.5;
      let R,G,B;
      if (r>345.6) {
        const shade = smooth((384-hypot(u-25,v-47))/54);
        const pool = smooth((390-hypot(u-76,v-109))/130);
        const horizon = smooth((u*.79+v*.65+34)/146);
        const occlusion = bell((r-345)/14)*horizon;
        const drop = 42*shade*horizon + 41*pool*horizon + 13*occlusion
          + 35*bell((x-951)/192)*smooth((y-478)/223)
          + 19*bell((x-1036-.12*v)/126)*smooth((y-332)/304)
          + 22*bell((u-347)/34)*bell((v+33)/98);
        const value=linen(x,y,grain);
        const tone= value-drop + (154-value)*drop*.002;
        const rose= 8*smooth((value-160)/57);
        R=tone+23-rose*.7; G=tone-7+rose*.3; B=tone-16+rose*.4;
      } else {
        const light = (-.71*u-.704*v)/344;
        const raised = 22*bell((r-343)/2.8) - 9*bell((r-338)/3.8)
          + 16*bell((r-332)/2)-17*bell((r-328.4)/1.8) + 7*bell((r-325)/2);
        const base = 234-5*light + noise(x/42,y/42)*2
          - (16+16*light)*bell((r-322)/27) - 24*smooth((r-329)/17)
          + 16*bell((r-339)/8)*sat(light+.35) + raised*(1+light*.38)
          - 13*bell(u/105)*bell((v+311)/34)
          + 27*bell((r-344)/1.7)*light + 12*bell((r-290)/19)*sat(light+.38);
        const bounce = 28*bell((u-316)/49)*bell((v+15)/99);
        const t=base + grain*3 + noise(x/3,y/3)*1.3 + bounce;
        R=t+9; G=t-2; B=t-9;
      }
      d[p]=R; d[p+1]=G; d[p+2]=B; d[p+3]=255;
    });
    return c;
  }
  // Surface textures are evaluated in the frame of the slice, light stays in world space.
  const res=1.7;
  // Curved flutes from a star nozzle. The inner turn overlaps the one below it.
  function cream(ctx, x, y, size, k) {
    const c=canvas(154*res,154*res), rand=random(8712+k);
    const lobes=11+(k%3);
    paint(c,(i,j,d,p)=>{
      const u=(i/res-77), v=(j/res-77)*1.025;
      const r=hypot(u,v), a=atan2(v,u), wobble=noise(u/23+k,v/29);
      const spiral=r+1.9*wobble+sin(a*3+k)*1.3;
      const seam=spiral-51+2.6*sin(a+k);
      const phase=lobes*a/turn + k*.37 + .0155*(spiral-60) + .037*wobble;
      const wave=phase-floor(phase);
      const edge=65.4+2.14*sin(turn*wave-.6) - .65*cos(2*turn*wave+.27);
      if (spiral>edge) return;
      const q=(-.74*u-.67*v)/max(1,r);
      const fold=wave<.16 ? smooth(wave/.16) : 1-smooth((wave-.16)/.84);
      const fine=rand()+rand()-1;
      const cross=sin(a-.79);
      const bevel = 12*bell((edge-spiral-1.5)/1.3)-13*bell((edge-spiral)/1.1);
      const height=18*bell((seam+2)/2.3)-19*bell((seam-2.7)/3.4);
      const rim=bell((wave-.14)/.045);
      const light=205 + q*33 + (fold-.5)*(83+15*cross)
        + 20*rim+bevel+height + 5*fine + wobble*4 + 5*noise(u/5,v/5);
      const warmth=1-smooth((light-164)/99);
      d[p]=light+22;d[p+1]=light+11-6*warmth;d[p+2]=light-7-16*warmth;
      d[p+3]=255*sat((edge-spiral)*1.3);
    });
    ctx.save();
    ctx.translate(x,y); ctx.scale(size,size);
    ctx.shadowColor='rgba(94,32,10,.36)'; ctx.shadowBlur=24*res*size;
    ctx.shadowOffsetX=15*res*size; ctx.shadowOffsetY=19*res*size;
    ctx.drawImage(c,-77,-77,154,154);
    ctx.shadowColor='rgba(112,44,12,.43)'; ctx.shadowBlur=8*res*size;
    ctx.shadowOffsetX=4*res*size; ctx.shadowOffsetY=6*res*size;
    ctx.drawImage(c,-77,-77,154,154);
    ctx.restore();
  }

  // Individually curved sepals. Draw the two halves around a bent midrib.
  function leaves(ctx,k,a) {
    const rand=random(12932+k*332);
    ctx.save();
    ctx.translate(53+rand()*3,(rand()-.5)*7);
    for (const l of [-3,3,-2,2,0,-1,1]) {
      const side=l<0?-1:1, m=abs(l);
      const angle=l*[0,.85,.707,.628][m]+rand()*.32-.16;
      const L=[20,28,43,32][m]*(.80+.36*rand());
      const half=[5,6.3,5.1,6.3][m]*(.76+.36*rand());
      const bend=side*(rand()-.6)*L*.71, t0=rand();
      const rib=t=>bend*t*(1-t)*4 + 2*sin(PI*t)*sin(4*t+t0);
      const width=t=>half*max(0,sin(PI*t))**.93*(.79+.27*t)*(1+.072*sin(42*t));
      const sun=sat(.5-.48*cos(angle+a-.81)+.19*(rand()-.5));
      ctx.save();ctx.rotate(angle);
      const leaf=new Path2D();
      for(let i=0;i<=42;i++){
        const t=i/42;
        leaf.lineTo(L*t,rib(t)-width(t));
      }
      for(let i=42;i>=0;i--){
        const t=i/42;
        leaf.lineTo(L*t,rib(t)+width(t));
      }
      leaf.closePath();
      const shade=ctx.createLinearGradient(0,0,L,0);
      const light=49*sun+rand()*17+33*sat(-cos(a)-.17)-10*sat(sin(a));
      shade.addColorStop(0,'#35410d');
      shade.addColorStop(.35,`rgb(${53+light},${62+light},${14+light*.4})`);
      shade.addColorStop(.82,`rgb(${28+light},${44+light},${4+light*.3})`);
      shade.addColorStop(1,'#232809');
      ctx.fillStyle=shade;
      ctx.save();
      ctx.shadowColor='rgba(63,32,4,.55)';ctx.shadowBlur=3.2*res;
      ctx.shadowOffsetX=1.6*res;ctx.shadowOffsetY=2.8*res;ctx.fill(leaf);
      ctx.restore();ctx.clip(leaf);
      ctx.beginPath();
      for(let i=0;i<=32;i++)ctx.lineTo(i/32*L,rib(i/32));
      ctx.lineWidth=.58;ctx.strokeStyle='rgba(223,210,93,.45)';ctx.stroke();
      ctx.lineTo(L,22);ctx.lineTo(0,22);ctx.closePath();
      ctx.fillStyle=sin(angle+a-.8)>0?'#c8cc4b42':'#18200352';ctx.fill();
      for (let i=1;i<8;i++) {
        const t=i/10;
        for (const dir of [-1,1]){
          ctx.beginPath();ctx.moveTo(t*L,rib(t));
          ctx.quadraticCurveTo(L*(t+.08),rib(t+.08),L*(t+.16),rib(t+.16)+dir*width(t+.16));
          ctx.strokeStyle='rgba(224,220,137,.23)';ctx.lineWidth=.4;ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Lay seeds out in latitude rings on a tapered fruit. Each indentation
  // contributes a slope, a small occluded area and a kernel to the skin.
  function seedRelief(w,h,rand) {
    const dx=new Float32Array(w*h), dy=new Float32Array(w*h);
    const pocket=new Float32Array(w*h), pip=new Float32Array(w*h);
    for(let row=-8;row<=8;row++){
      const theta=row*.166, n=max(3,Math.round(16*cos(theta)*(1+.22*sin(theta))));
      const step=PI/n, offset=(row&1)*.5+rand()*.26;
      for(let col=0;col<=n;col++) {
        const f=theta+(rand()-.5)*.052, u=sin(f);
        const l=(col+offset+rand()*.29)*step-PI/2;
        if(abs(l)>1.47) continue;
        const v=sin(l)*cos(f);
        const x=65+u*56, y=55+43*v*(1+.44*u);
        const b=(rand()*.23+.86), rx=3.8*b*(1-.57*u*u);
        const ry=b*3.42*(1-.7*sin(l)**2)*(1+.23*u);
        const lean=.18*(rand()-.5)+sin(l)*(.32*cos(f)-.68*(1+.44*u)*sin(f));
        const gold=rand()*.6+.34;
        for(let j=floor((y-6)*res);j<(y+6)*res;j++) {
          for(let i=floor((x-6)*res);i<(x+6)*res;i++) {
            const t=(i+.5)/res-x, m=t/rx, q=((j+.5)/res-y-t*lean)/ry;
            const z=m*m+q*q;
            if(z>2.7)continue;
            const idx=j*w+i;
            const slope=(1.89*exp(-2.53*z)-.16*exp(-4*(z-1.08)**2));
            dx[idx]-=m*slope;dy[idx]-=q*slope;
            pocket[idx]+=exp(-3.9*z);
            pip[idx]=gold*exp(-6.8*(m-.06)**2-22*q*q);
          }
        }
      }
    }
    return {dx,dy,pocket,pip};
  }

  function berry(ctx,x,y,a,size,k) {
    const c=canvas(130*res,110*res), rand=random(312+81*k);
    const ca=cos(a), sa=sin(a);
    const {dx,dy,pocket,pip}=seedRelief(c.width,c.height,rand);
    paint(c,(i,j,d,p)=>{
      const X=i/res-65,Y=j/res-55,index=p>>2;
      const u=(X+.86*noise(X/17+k,Y/12))/56;
      const v=(Y+1.2*noise(X/21,Y/16+k))/(43*(1+.44*u));
      const sq=1-u*u-v*v;
      if(sq<=0)return;
      const h=sqrt(sq), q=.92+.25*u;
      const m=.84*(u*q-.25*sq-.44*v*v*q/(1+.44*u));
      const b=v*q/(1+.44*u);
      const nx=m+h*(dx[index]+.055*noise(X*.65,Y*.48)+.05*noise(X/7,Y/9));
      const ny=b+h*(dy[index]+.05*noise(X*.48,Y*.73)+.06*noise(X/9,Y/7));
      const inv=1/sqrt(h*h+nx*nx+ny*ny);
      const wx=(ca*nx-sa*ny)*inv, wy=(sa*nx+ca*ny)*inv, wz=h*inv;
      const diffuse=sat((-.54*(ca*m-sa*b)-.64*(sa*m+ca*b)+.54*h)/hypot(m,b,h));
      const sun=sat(-.54*wx-.64*wy+.54*wz);
      const wax=bell((wx+.31)/.255)*bell((wy+.37)/.228);
      const spec=165*wax*wax+58*wax+46*bell((wx+.65)/.14)*bell((wy+.23)/.3);
      const back= (1-wz)**3;
      const juice=noise(X/8,Y/8)*7+noise(X/2.2,Y/2)*6+rand()*8;
      const collar=smooth((u-.36)/.59+noise(X/12,Y/10)*.1);
      const dark=pocket[index], seed=pip[index];
      const sunlight=.67*diffuse+.33*sun;
      const bevel=bell((dark-.22)/.141)*(32+46*sun+21*sat(-wx-wy));
      const reflection=bell((wx+.86)/.12)*bell((wy+.12)/.52)*24;
      const rim=19*(1-h)**2 + 8*sat(ca*.75+sa*.48);
      const glow=16*back+juice+bevel+rim+reflection+4*sunlight;
      d[p]=105+98*sunlight+55*collar-92*dark+spec*.64+151*seed+glow;
      d[p+1]=3+23*sunlight**2+90*collar-10*dark+spec+101*seed+glow*.59;
      d[p+2]=9+11*sunlight+32*collar-8*dark+spec+52*seed+glow*.51;
      d[p+3]=sat(sq*35)*255;
    });
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.rotate(a);
    ctx.save();ctx.shadowOffsetX=7*res*size;ctx.shadowOffsetY=10*res*size;
    ctx.shadowBlur=10*res*size;ctx.shadowColor='rgba(101,41,7,.67)';
    ctx.drawImage(c,-65,-55,130,110);ctx.restore();
    leaves(ctx,k,a);
    ctx.restore();
  }

  // Rounded intersection of the cut and the outside of the cake.
  function softMin(a,b,size) {
    const h=max(0,1-abs(a-b)/size);
    return min(a,b)-size*h*h*.25;
  }

  function gold(ctx,x,y,r,rand) {
    ctx.save();ctx.translate(x,y);ctx.rotate(rand()*turn);
    const foil=new Path2D();
    for(let i=0;i<36;i++){
      const a=i*turn/36, m=r*(.66+.20*sin(a*3)+rand()*.4);
      foil.lineTo(m*cos(a),m*sin(a)*.79);
    }
    foil.closePath();
    ctx.fillStyle='#d6ac64';
    ctx.shadowColor='rgba(137,80,20,.58)';ctx.shadowBlur=2;ctx.shadowOffsetY=1.1;
    ctx.fill(foil);
    ctx.shadowColor='transparent';
    ctx.save();ctx.clip(foil);
    const colors=['#956221','#d6ac60','#fff9be','#ba8e3a','#fffef0','#e7ba66'];
    for(let i=0;i<r*r*1.42;i++){
      ctx.fillStyle=colors[floor(rand()*6)];
      const u=r*(rand()*2-1),v=r*(rand()*2-1);
      ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+rand()*2,v+rand()*3);
      ctx.lineTo(u-2*rand(),v+rand()*2);ctx.fill();
    }
    ctx.restore();
    for(let i=0;i<r*1.5;i++){
      ctx.fillStyle=colors[floor(rand()*6)];
      const t=rand()*turn, l=r*(.86+rand()*.73);
      ctx.fillRect(l*cos(t),l*sin(t),.4+rand(),.4+rand());
    }
    ctx.restore();
  }

  function gild(ctx,n,k,ca,sa,rand) {
    const spots=[
      [[49,-86,7],[41,-242,7]], [[224,-92,5],[76,15,1.5]],
      [[49,81,10],[49,244,1.5]], [[-46,87,3],[-30,228,6]],
      [[-88,-2,6],[-197,98,2]], [[-190,-151,6],[-41,-246,3]]
    ];
    if(n===6) {
      for(const [x,y,r] of spots[k])gold(ctx,x-ca*13,y-sa*13,r,rand);
    } else {
      const u=71+28*rand(),v=19*(rand()-.5);
      gold(ctx,u*ca-v*sa,u*sa+v*ca,3+4*rand(),rand);
      gold(ctx,237*ca+58*sa,237*sa-58*ca,2.8,rand);
    }
    for(let j=0;j<6;j++){
      const u=62+186*rand(),v=u*(rand()-.5)*(n===6?.85:.53);
      gold(ctx,u*ca-v*sa,u*sa+v*ca,.45+rand()*.88,rand);
    }
  }

  function wedge(n,k) {
    const half=PI/n;
    // Six wedges start at a cut. With nine, the first fruit points north.
    const a=-PI/2 + (k + (n===6 ? .5 : 0))*turn/n;
    const ca=cos(a),sa=sin(a), side=half-.013, radius=269;
    const rand=random(192+k*931);
    const bounds=[0,0,0,0];
    for(let m=-16;m<=16;m++){
      const X=radius*cos(a+half*m/16), Y=radius*sin(a+half*m/16);
      bounds[0]=min(bounds[0],X); bounds[1]=min(bounds[1],Y);
      bounds[2]=max(bounds[2],X); bounds[3]=max(bounds[3],Y);
    }
    const left=floor(bounds[0])-18, top=floor(bounds[1])-18;
    const c=canvas((ceil(bounds[2])-left+26)*res,(ceil(bounds[3])-top+26)*res);
    const A=sin(side), C=cos(side);
    const scale=n===6 ? 1 : .855, ride=n===6?184:194;
    const X=ca*ride,Y=sa*ride;
    const ctx=paint(c,(i,j,d,p)=>{
      const x=left+i/res, y=top+j/res, u=ca*x+sa*y, v=ca*y-sa*x;
      const r=sqrt(x*x+y*y);
      if (r>radius+12 || u*A-abs(v)*C < -12) return;
      const light=(-.67*x-.74*y)/radius;
      const fuzz=rand()+rand()-1;
      const grain=noise(x*1.22,y*1.15), fine=noise(x/3,y/3);
      const rough=noise(x/23,y/24);
      const ripples=2.4*rough+1.36*noise(x/13,y/9)+.43*fine;
      const rim=radius-r+ripples;
      const drift=1.15*smooth((r-90)/132);
      const cut=u*A-abs(v)*C+.38+.69*rough+.24*fine+drift;
      const along=softMin(cut,u*.58,8);
      const edge=softMin(along,rim,11);
      const depth=3.1-2.7*light+noise(x/6,y/5);
      const breadDepth=(n===6?7.6:5.55)+.011*r;
      const sponge=softMin(cut+breadDepth+.65*fine+.41*grain,u+14+fine,9);
      if(sponge<0 || rim< -depth || u< -12)return;
      const sign=v>0?1:-1;
      const cutLight=.67*(ca*A+sa*C*sign)+.74*(sa*A-ca*C*sign);
      const bevel=along<rim?cutLight:light;
      let R,G,B;
      if(edge<0){
        const bread=grain*.36+fine*.21+fuzz*.42+.14*noise(x/5,y/7);
        if(rim<along || edge> -1.6+grain*.65+fine*.8){
          const t=22*light + 9*bevel + edge*3 + 8*rough + 12*bread;
          R=203+t; G=141+t; B=127+t;
        }else{
          const rise=1+edge/(5.86+.004*r-1.17*cutLight)+bread*.64;
          const toast=sat(rise), crumb=sat(bread+.08);
          const backlight=smooth((r-163)/100)*smooth((light-.16)/.61);
          R=55+177*toast+28*crumb+backlight*73;
          G=22+133*toast+39*crumb+backlight*49;
          B=6+79*toast+39*crumb+backlight*29;
        }
      } else {
        // Spatula tracks are shallow arcs. A narrow bright side and a broader
        // shadow trail each track, with the glaze pooling near the rim.
        const spread=noise(x/68+k*31,y/59);
        const mark=hypot(x-33*sa,y+33*ca)-105-13*sin(k*34)+rough*3;
        const stroke=(bell((mark+.5)/2.1)*8-9*bell((mark-3)/6))*
          smooth((spread+.42)*2);
        const sweep=rim-13-rough*4-spread*5;
        const gleam=bell(sweep/4)*12-9*bell((sweep-5)/6);
        const rounded=bell((edge-3.4)/5.25);
        const rolled=bell(edge/2.7);
        const sheen=sat(.62+bevel+rough*.66+spread*.3);
        const spec=(9+24*bevel)*rounded-rolled*(23-9*bevel)
          + 21*bell((edge-2-.53*fine)/1.06)*sheen
          + 7*bell((mark-1)/1.4)*sat(spread);
        const shadow=38*sat(-light)*smooth((r-161)/99);
        const dr=((x-X)-32*scale)/scale, ds=((y-Y)-48*scale)/scale;
        const cast=smooth((88-sqrt(dr*dr+ds*ds-.39*dr*ds))/35);
        const t=4*light+7*spread+rough*3+2.9*fuzz+fine*1.6+stroke*1.8+spec
          +gleam*sat(.79+spread)-shadow-43*cast;
        R=246+t;G=207+t-9*cast;B=195+t-10*cast;
      }
      d[p]=R; d[p+1]=G; d[p+2]=B; d[p+3]=255;
    });
    ctx.scale(res,res);ctx.translate(-left,-top);
    ctx.globalCompositeOperation='source-atop';
    gild(ctx,n,k,ca,sa,rand);
    const lift=n===6?[.99,1.02,1.02,1.01,1.02,1.01][k]:1;
    cream(ctx,X+ca*3-1,Y+sa*2,scale*lift,k);
    const offset=n===6?[1,-2,-3,2,1,0][k]:0;
    const shift=n===6?[-5,-4,-9,-8,-5,-5][k]:-3;
    const tilt=n===6?[.058,.015,-.03,-.01,.038,-.045][k]:(rand()-.5)*.102;
    berry(ctx,X+ca*shift-sa*offset,Y+sa*shift+ca*offset,a+tilt,scale,k);
    return {c,ca,sa,left,top,
      tall:silhouette(ca,sa,half,59,73,.24),
      base:silhouette(ca,sa,side,5,9,.69)};
  }

  // The shadow on the china is the silhouette swept along the light ray.
  // Union all slices in one fill so adjacent shadows cannot leave black spokes.
  function silhouette(ca,sa,half,dx,dy,near) {
    const points=[];
    for(let j=-18;j<=18;j++){
      const a=half*j/18, x=271*cos(a), y=271*sin(a);
      points.push([ca*x-sa*y,sa*x+ca*y]);
    }
    points.push([0,0]);
    const far=points.map(([x,y])=>[x+dx,y+dy]);
    for(const p of points){p[0]+=dx*near;p[1]+=dy*near;}
    points.push(...far);
    points.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
    function chain(pts){
      const hull=[];
      for(const p of pts){
        while(hull.length>=2){
          const a=hull[hull.length-2], b=hull[hull.length-1];
          if ((b[0]-a[0])*(p[1]-a[1])>(p[0]-a[0])*(b[1]-a[1])) break;
          hull.pop();
        }
        hull.push(p);
      }
      hull.pop();
      return hull;
    }
    const path=new Path2D();
    for(const [x,y] of chain(points).concat(chain(points.reverse()))) path.lineTo(x,y);
    path.closePath();
    return path;
  }

  const shadows=canvas(468,468), shade=shadows.getContext('2d');
  function cast(ctx,pieces,gap) {
    const tall=new Path2D(),base=new Path2D();
    for(const piece of pieces) {
      const m=new DOMMatrix().translate(piece.ca*gap,piece.sa*gap);
      tall.addPath(piece.tall,m);
      base.addPath(piece.base,m);
    }
    shade.clearRect(0,0,468,468);
    shade.save();
    shade.translate(232,232);
    shade.scale(.5,.5);
    shade.filter='blur(2.2px)';
    shade.fillStyle='rgba(66,40,25,.40)';
    shade.fill(tall);
    shade.filter='blur(10px)';
    shade.fillStyle='rgba(57,31,15,.38)';
    shade.fill(tall);
    shade.filter='blur(3px)';
    shade.fillStyle='rgba(73,31,13,.42)';
    shade.fill(base);
    shade.filter='none';
    // Outside the rim the cloth receives a softer penumbra.
    shade.globalCompositeOperation='destination-in';
    const falloff=shade.createRadialGradient(0,3,0,0,3,427);
    falloff.addColorStop(0,'#000');
    falloff.addColorStop(.79,'#000');
    falloff.addColorStop(.82,'rgba(0,0,0,.17)');
    falloff.addColorStop(1,'transparent');
    shade.fillStyle=falloff;
    shade.fillRect(-464,-464,936,936);
    shade.restore();
    ctx.drawImage(shadows,-464,-464,936,936);
  }

  const cakes=new Map(), moving=new WeakMap();
  function distance(s) {
    // The gap button changes only the destination. Restart the host's frame
    // counter on demand and keep the current radius on a mid-flight reversal.
    if((typeof still!=='undefined' && still) || !Number.isFinite(s.t)) return s.gap;
    let q=moving.get(s);
    if(!q) {
      q={start:s.gap,end:s.gap,value:s.gap,time:s.t};
      moving.set(s,q);
    }
    if(q.end!==s.gap) {
      q.start=q.value; q.end=s.gap; q.time=s.t; s.age=0;
    }
    const t=(s.t-q.time)/.52;
    q.value=t>=1 ? q.end : q.start+(q.end-q.start)*smooth(t);
    return q.value;
  }

  // Composite at native resolution. Reuse the last frame once the movement
  // has settled, even if the host keeps requesting frames.
  let stage, background, previousN, previousGap;
  art[3] = s => {
    const n=s.n, gap=distance(s)*(1344/1280);
    const {width,height}=g.canvas;
    const scale=width/1344;
    if(!stage || stage.canvas.width!==width || stage.canvas.height!==height) {
      stage=canvas(width,height).getContext('2d');
      background=table(scale);
      previousN=undefined;
    }
    if(n!==previousN || gap!==previousGap) {
      if(!cakes.has(n)) cakes.set(n,Array.from({length:n},(_,k)=>wedge(n,k)));
      const pieces=cakes.get(n);
      stage.save();
      stage.drawImage(background,0,0);
      stage.scale(scale,scale);
      stage.translate(cx,cy);
      cast(stage,pieces,gap);
      for(const {c,ca,sa,left,top} of pieces) {
        stage.drawImage(c,left+ca*gap,top+sa*gap,c.width/res,c.height/res);
      }
      stage.restore();
      previousN=n;
      previousGap=gap;
    }
    g.drawImage(stage.canvas,0,0,1280,720);
  };
})();
