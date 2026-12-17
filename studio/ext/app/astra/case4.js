// 风过锦帛 · A painted courtyard and an embroidered silk atlas.
// All design dimensions are in a 1344 by 756 elevation of the pavilion.
(() => {
  'use strict';
  // The standalone preview has no site icon.
  if(!document.querySelector('link[rel=icon]')){
    const icon=document.createElement('link');
    icon.rel='icon'; icon.href='data:,';
    document.head.appendChild(icon);
  }
  const width=1344, height=756, left=414, top=159, span=516, drop=510;
  const scale=width/W, stride=clothW+1;
  const warm=s.p.map(({x,y})=>({x,y}));
  const nodes=warm.map((_,k)=>({
    u:k%stride/clothW, v:floor(k/stride)/clothH, x:0, y:0, light:1
  }));

  // Lattice noise shared by the wood fibres, limewash and worn paving.
  const rng=seed(82913);
  const lattice=Float32Array.from({length:65536},()=>rng()-.5);
  function noise(x,y){
    const i=floor(x),j=floor(y),r=(j&255)<<8,s=((j+1)&255)<<8;
    const a=i&255,b=(i+1)&255;
    x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
    return mix(mix(lattice[r+a],lattice[r+b],x),mix(lattice[s+a],lattice[s+b],x),y);
  }
  function patina(){
    const frame=g.getImageData(0,0,width,height),d=frame.data;
    for(let y=0,k=0;y<height;y++)for(let x=0;x<width;x++,k+=4){
      const pillar=abs(x-151)<35 || abs(x-1196)<35 ||
        y<608&&(abs(x-301)<23 || abs(x-1044)<23) ||
        y<573&&(abs(x-380)<17 || abs(x-964)<17);
      const timber=y<111&&x>155&&x<1189 || y<322&&!pillar;
      let a=x,b=y,grain=0;
      const speck=(rng()+rng()+rng()-1.5);
      if(pillar&&y>106&&y<677||timber){
        if(timber){a=y;b=x}
        a+=3*noise(a*.045,b*.032)+6*noise(a*.027,b*.007);
        grain=19*noise(a*.34,b*.038)+16*noise(a*.12,b*.016)
          +18*noise(a*.8,b*.09)+5*sin(3*a+.019*b)+10*speck;
      }else if(y>=548){
        const depth=1-(y-548)/290;
        a*=depth;b*=depth*.5;
        grain=13*noise(a*.062,b*.32)+11*noise(a*.34,b*.76)+10*speck;
      }else{
        grain=19*noise(x*.033,y*.033)+10*noise(x*.079,y*.079)+
          8*noise(x*.29,y*.29)+6*speck;
      }
      const amount=grain*min(1.49,.15+d[k]*.011)+speck*2;
      d[k]+=amount; d[k+1]+=amount*.92; d[k+2]+=amount*.84;
    }
    g.putImageData(frame,0,0);
  }

  function timber(x,y,length,h,angle,light){
    at(x,y,angle,()=>{
      box(0,0,length,h,lin(0,0,0,h,'#100c09',light,'#160f0a','#24170f'));
      line(0,h-1,length,h-1,1.3,'#ca8a5034');
      for(let k=0;k<length*.3;k++){
        const u=rng()*length,f=rng()*h;
        line(u,f,min(length,u+10+rng()*83),f+rng()-.5,.3+rng(),k%2?'#02010149':'#d497580d');
      }
    });
  }
  function rearHall(){
    box(0,0,width,height,'#0d0a08');
    box(0,170,width,409,lin(0,305,0,558,'#201d1a','#3c3531','#4e4a44','#282724'));
    for(let x of [216,390,772,1096]){
      box(x,318,158,224,lin(0,313,0,541,'#282421','#423f39','#55524e','#423e39'));
      for(let k=0;k<540;k++){
        let u=x+160*rng(),y=545-rng()**3*218;
        oval(u,y,rng()**3*6+.3,rng()*3,k%7?'#100b0630':'#ad998a20');
      }
    }
    for(let x of [0,1121]){
      box(x,260,223,294,lin(x,0,x+222,0,'#101012','#1c1918','#11100e'));
      box(x,362,223,167,lin(0,362,0,528,'#0c0c0b','#2d2a25','#1d1b19'));
      for(let j=0;j<5;j++)box(x+18+46*j,288,15,263,'#100f0c');
    }
    timber(0,292,width,31,0,'#241c18');
    box(0,281,width,13,'#0d0c0b');
    for(let x=0;x<width;x+=21)box(x,276,13,14,'#30241a');
    for(let x of [207,340,445,896,1000,1122]){
      box(x,300,21,247,lin(x,0,x+21,0,'#0b0a08','#241912','#0a0908'));
      box(x-3,538,26,12,'#25221d',4);
    }
    // A recessed pair of carved doors behind the hanging.
    box(475,312,399,241,'#0e0d0a');
    for(let x=485;x<873;x+=65){
      box(x,321,60,220,'#271d17');
      box(x+4,329,52,119,'#100f0e');
      for(let i=1;i<6;i++)box(x+10*i,329,3,120,'#302822');
      for(let y=334;y<450;y+=13)box(x+4,y,53,2,'#312621');
      box(x+5,454,50,80,'#1b1612');
      box(x+8,457,44,74,'#211b16');
    }
    box(445,547,458,7,'#4c4239');
    box(443,554,460,8,'#241e18');
    for(let x of [347,913]){
      box(x,453,46,98,'#231d19');box(x,459,46,28,'#151413');
      box(x-2,451,50,5,'#0a0807');
      for(let k=0;k<5;k++)box(x+4+6*k,462,3,22,'#241910');
    }
  }
  function sideTiles(right){
    const tint=right?'#8c9eb1':'#b4b1ab';
    // Sky slivers and the rolled drip tiles at the edge of the side halls.
    poly([0,73,267,173,262,237,0,160],lin(0,94,0,238,'#fafefb','#cfd4ce','#9bada6'));
    for(let k=0;k<145;k++)circle(rng()*100,105+rng()*57,rng()*4,'#6a80394c');
    for(let j=0;j<=28;j++){
      const x=j*9.1-8,y=166+.56*x-.0012*x*x;
      poly([x,y-3,x+11,y-3,x+13,y+26,x+1,y+23],'#2d2a2b');
      line(x+3,y+1,x+4,y+23,6,'#73655b');
      circle(x+4,y+22,3,'#897e70');
      const h=right?-30:-36;
      line(x,y,x+24,y+h,11,'#555760');
      line(x-2,y-3,x+24,y+h,6,tint);
      line(x-3,y-6,x+24,y+h-2,1.45,'#ede9da7a');
      for(let k=0;k<3;k++)line(x+k*7-3,y-10*k-4,x+k*7+6,y-10*k,1,'#2125337a');
      circle(x,y,5,'#33353c');
      arc(x,y,4.3,.9,'#d6d1bc97',.2,2.9);
    }
    for(let y of [114,122,130]) stroke('M0 '+y+' Q115 '+(y+87)+' 239 220',right?'#75869b':'#bdb3a7',5);
    timber(0,193,248,19,.32,'#231e18');
    poly([0,201,110,238,111,260,0,221],'#0d101562');
    for(let j=0;j<9;j++){
      const x=j*12, y=175+x*.54;
      poly([x,y,x+9,y+3,x+8,y+11,x,y+7],'#17181dd6');
      line(x,y+15,x+7,y+18,1.4,'#9c9285a8');
    }
    glow(111,236,173,right?'#a8cafa2a':'#94b4ea20');
  }
  function roof(){
    for(const side of [1,-1])at(side===1?0:width,0,0,()=>{
      g.scale(side,1);
      sideTiles(side<0);
      poly([0,0,673,0,673,260,321,260,0,107],'#0a0907');
      for(let i=0;i<25;i++){
        const x=i*17,y=109+i*9-i*i*.129;
        timber(x-7,y-5,268,11-i*.235,-.46,'#1a140d');
        box(x-4,y-3,10,7,'#201610',2);
      }
      for(let i=0;i<15;i++)timber(114+31*i,61,174,6,-.43,'#271810');
      box(111,0,562,224,lin(0,0,0,224,'#0302015d','#03020157','#0302012f'));
      for(const [x,y,k] of [[355,161,.52],[282,124,.72],[135,46,1]]){
        at(x,y,0,()=>{
          g.scale(k,k);
          timber(-42,13,243,33,.51,'#25180f');
          timber(-31,72,185,13,.51,'#382819');
          timber(-12,107,130,16,.52,'#231913');
          for(let n=0;n<4;n++){
            const w=88-12*n;
            box(-w/2,25+15*n,w,15,lin(-w/2,0,w/2,0,'#20140e','#160f09','#090705'),3);
          }
        });
      }
      timber(-45,-19,246,40,.58,'#39281d');
      timber(-35,19,191,11,.58,'#362317');
      timber(157,0,120,25,.73,'#1c150f');
      timber(435,-12,126,31,1.18,'#2c1b10');
    });
    box(241,99,867,153,lin(0,128,0,254,'#080604b9','#08060418'));
    timber(334,152,680,23,0,'#130f0c');
    timber(294,179,758,19,0,'#261811');
    timber(370,212,606,14,0,'#21150f');
    timber(178,42,987,61,0,'#4a3324');
    glow(697,70,166,'#d88f5323');
    box(177,59,984,36,lin(0,59,0,95,'#0d090536','#0a050064','#0000'));
    timber(218,91,910,11,0,'#5c3b22');
    line(242,99,1104,99,4,'#a7582442');
    line(244,101,1100,101,1,'#e0a96763');
    for(let x of [401,550,794,944]){
      circle(x,67,2.6,'#050302a9');
      arc(x,67,3,.65,'#c9996570',0,PI);
    }
    box(169,35,999,70,lin(169,0,1168,0,'#050504e6','#10090269','#0000','#090603c6'));
    for(const side of [1,-1])at(side===1?0:width,0,0,()=>{
      g.scale(side,1);
      const bracket='M164 64 L178 53 L187 67 L299 84 L294 103 Q244 99 246 116 L233 117 Q227 146 174 149Z';
      shape(bracket,lin(171,89,293,114,'#120e0a','#1b110b','#342115'));
      stroke('M178 148 Q225 146 233 117 L246 116 Q246 99 294 103','#64422a88',2);
      timber(129,-10,120,48,1.57,'#190f0b');
      for(let j=0;j<4;j++)box(108+j*7,78+15*j,49,17,'#160f09',5);
      timber(401,-15,61,25,1.51,'#23170f');
    });
  }
  function floorStones(){
    box(0,548,width,211,lin(0,550,0,756,'#282724','#736d69','#6c645c'));
    // Sunlight from the right runs over the stone flags and catches the west base.
    box(0,575,width,188,lin(0,575,0,752,'#7b776f0b','#82787084','#9c908b8d'));
    poly([447,550,776,551,1221,756,47,756],lin(0,567,0,756,'#605447','#dcc09c','#aa8c79'));
    box(0,548,width,210,lin(0,554,0,741,'#1413125c','#26201a00','#29211a3d'));
    box(830,555,520,207,lin(847,600,1158,759,'#635f5800','#776e63a1','#90898180'));
    glow(1130,655,144,'#dbcdb34d');
    glow(1144,643,139,'#d2c2a125');
    glow(1336,681,142,'#acc4dd45');
    glow(302,623,65,'#ffc48f25');
    poly([300,622,344,622,637,656,542,653],'#f5d3ad66');
    const rows=[550,559,571,584,602,624,649,679,717,762];
    for(let r=0;r<rows.length-1;r++){
      let y=rows[r],h=rows[r+1]-y;
      const atDepth=(x,v)=>672+(x-672)*(v-395)/355;
      let x=-1110+rng()*95;
      while(x<2480){
        let w=110+rng()*92;
        const a=atDepth(x,y),b=atDepth(x+w,y),c=atDepth(x+w,y+h),d=atDepth(x,y+h);
        const points=[a+1,y,b-1,y-.4,b,y+1,c-.6,y+h-1,c-2,y+h,d+1,y+h];
        poly(points,rng()<.4?'#fff5de0f':'#1d181311');
        poly([a,y,mix(a,d,.55)+rng()-.5,y+h*.55,d,y+h,d+6,y+h-1,c,y+h],'#100e0b9d',.4+rng()*.9);
        line(d+4,y+h+1,c,y+h+1,.8,'#fff5d050');
        const fissure=noise(a*.06,y*.04);
        if(fissure>.07){
          poly([a+6,y,a+10,y+3,a+19,y+2,a+21,y],'#271f1755');
          line(a+11,y+3,a+19,y+2,.81,'#fcdbb858');
        }
        if(fissure<0)line(c-14,y+h-.67,c,y+h-.3,1.3,'#241a1134');
        for(let j=0;j<27;j++){
          let l=rng(),u=rng()*h,t=mix(a,b,l);
          oval(t,u+y,.4+2.5*rng(),.22+rng()*.6,j%5?'#180f072f':'#ffefcc46');
        }
        x+=w;
      }
    }
    for(const side of [1,-1])at(side>0?0:width,0,0,()=>{
      g.scale(side,1);
      poly([0,552,301,550,0,653],'#1b1b19');
      poly([0,551,306,550,0,600],'#383833');
      for(let k=0;k<7;k++){
        const x=k*41;
        line(x,600-.166*x,x,648-.33*x,1.25,'#080705');
        line(x,600-.166*x,x-66,559,1,'#171612');
      }
      for(let k=0;k<2;k++)line(0,601+k*23,286,555+k*2,1.3,'#a6947740');
      poly([0,643,256,573,180,602,0,683],'#0e101276');
      poly([0,643,286,573,0,731],'#2020234d');
    });
    poly([0,625,220,645,347,683,272,707,575,737,815,756,0,756],lin(0,647,0,756,'#251c151d','#281f1862'));
    poly([201,704,536,730,395,738,181,710],'#fad29d78');
    poly([184,668,339,688,394,714,164,696],'#1e1812a5');
    poly([693,718,1108,670,1079,659,808,698],'#5a4a3a28');
    glow(18,698,124,'#77777261');glow(1328,709,126,'#8e8983ae');
    poly([0,595,336,630,631,650,597,658,0,618],'#1e120b87');
    poly([1007,621,1069,619,1206,635,1080,633],'#1e130b8f');
    poly([1198,692,1344,696,1344,713,1196,708],'#21181387');
  }
  function column(x,y,r,base,light){
    const foot=y-r*.88;
    const sunlit=x===151;
    if(sunlit)r=32;
    oval(x-6,y-1,1.77*r,.31*r,'#04030270');
    oval(x,y-1,1.43*r,.224*r,'#0c0907ac');
    const stone=lin(x-1.4*r,0,x+1.4*r,0,'#221f1c','#4b4238',base,base,'#362e28');
    box(x-1.4*r,y-r*.91,2.8*r,r,stone,r*.46);
    oval(x,y-.15*r,1.31*r,.28*r,stone);
    oval(x,y-.76*r,r*1.32,r*.29,base);
    oval(x,y-.81*r,r*1.15,r*.24,'#25191280');
    for(let j=0;j<r*32;j++){
      let u=(rng()-.5)*2.57*r,w=(rng()*.74-.8)*r;
      circle(x+u,y+w,.16+rng()*1.1,j%4?'#160f072b':'#ffe8ba35');
    }
    oval(x,y+1,1.32*r,.105*r,'#0e090730');
    g.save();
    g.translate(x,y-.8*r);g.scale(1,.24);
    arc(0,0,r*1.28,3,'#f5dec142',.1,PI-.1);
    g.restore();
    const shaft=new Path2D();
    shaft.moveTo(x-r,108);shaft.lineTo(x+r,108);shaft.lineTo(x+r,foot);
    shaft.ellipse(x,foot,r,r*.18,0,0,PI);shaft.closePath();
    g.save();g.clip(shaft);
    box(x-r,90,2*r,y,lin(x-r,0,x+r,0,'#14100d','#30211a','#25150d',light,'#2b1b14'));
    box(x-r,91,2*r,y,lin(0,127,0,y,'#060502da','#0403014b','#0b070222','#11100e21'));
    if(x>911 && x<1240){
      const t=x>1100?143:239;
      const u=x>1100 ? -.13 : -.63;
      const p=[x+u*r,t+43,x+r,t,x+r,t+276,x+u*r,t+319];
      poly(p,lin(x+u*r,0,x+r,0,'#ffe2c00b','#ffca918c','#ffcb95ba','#fdc98d62'));
      box(x-r,110,2*r,y,lin(x-r,0,x+r,0,'#1e100922','#ffdeaf00','#efb68422'));
      box(x-r,t+163,2*r,264,lin(0,t+185,0,t+412,'#34181000','#38261a66','#24191100'));
      glow(x+r*.66,t+132,r*1.09,'#ffe0c47d');
      glow(x+r*.9,t+288,r*2.4,'#ffdeb638');
      for(let j=0;j<18;j++){
        const t0=noise(j*3,4)*r;
        line(x+.55*r+t0,t+60+j*11,x+.55*r+t0-1.5,t+135+j*12,1.06,'#2c1a0e37');
      }
    }
    if(sunlit){
      glow(x+r*1.34,foot+12,133,'#ffce9aca');
      box(x-r,180,2*r,y-180,lin(0,203,0,y,'#170d0700','#eeb88111','#efbd861f'));
    }
    for(let j=0;j<8*r;j++){
      const u=x-r+2*r*rng(),h=140+(y-155)*rng(),a=rng()**3;
      const k=rng()>.5?1:-1;
      stroke('M'+u+' '+h+' q'+(k*a*4)+' '+(a*40)+' '+k+' '+(a*150+18),j%3?'#0b04043d':'#f8b87820',rng()*1.4+.2);
    }
    g.restore();
    if(x===151)glow(x+1.22*r,y,73,'#ffdbad9c');
  }
  function hanger(){
    box(356,128,631,18,lin(0,128,0,146,'#44403a','#0b0c11','#454244','#141215','#08070a','#161315'),6);
    line(366,134,977,134,1.45,lin(366,0,977,0,'#0a0703','#4c5260','#b7c0c7','#d3bb8e'));
    box(356,127,632,20,lin(356,0,987,0,'#04030392','#04040871','#0000','#1b120c33'),5);
    for(let x of [357,985])oval(x,137,2.4,8.4,lin(x-2,0,x+2,0,'#171514','#916e51','#100e0c'));
    for(let x of [401,942]){
      for(let i=-2;i<=2;i+=4){
        line(x+i,0,x+i,125,2.05,'#601411');
        line(x+i+.7,0,x+i+.7,125,.65,'#b93a30');
      }
      for(let j=-3;j<=3;j+=3){
        const wrap='M'+(x+j-3)+' 147 q-5 -26 2 -26 q10 -1 5 25';
        stroke(wrap,'#49120e',3);stroke(wrap,'#b0281d',1.6);
        for(let k=0;k<9;k++)line(x+j+.2,122+k*2.6,x+j+2.55,123+k*2.6,.68,'#ff774a8f');
      }
    }
    for(let x of [428,552,672,792,916]){
      const p='M'+(x-14)+' 168 l-1 -33 q0 -7 3 -7 h24 q3 0 2 8 l1 32 Z';
      shape(p,lin(0,127,0,163,'#610c10','#b62a2b','#780910','#5c0308','#800911'));
      shape(p,lin(x-14,0,x+14,0,'#fff1','#38000311','#14000142','#ffd8a443'));
      stroke(p,'#bd463060',.9);
      for(let j=0;j<14;j++)line(x-13+2*j,131,x-13+2*j,163,.6,'#ffb89815');
      if(x===916)shape(p,lin(899,139,924,150,'#ff663495','#ffb97533','#0000'));
    }
  }
  function court(){
    rearHall();
    floorStones();
    for(let x of [72,1272])column(x,569,16,'#46433c','#251e1a');
    for(let x of [379,965])column(x,582,17,'#776556','#3a291f');
    for(let x of [300,1044])column(x,624,23,'#867562','#4a3225');
    box(1,194,width-1,364,lin(0,242,0,538,'#04050850','#03030444','#0606060b'));
    glow(1102,310,178,'#bcd7fd30');glow(231,291,156,'#9abafa1b');
    glow(961,356,144,'#f0c4a43e');
    glow(1032,330,119,'#d4dae52e');
    glow(47,315,117,'#a1bdd81b');
    glow(351,427,102,'#c5bbad13');
    roof();
    for(let x of [151,1196])column(x,705,35,x===151?'#b59d80':'#766b5f','#553626');
    glow(1304,204,160,'#96b5ed21');
    glow(1276,342,136,'#b8d4ff16');
    glow(1197,452,94,'#ebc5a210');
    glow(115,216,101,'#adceff0d');
    // Dark wooden caps connect the main balcony beam with the round posts.
    for(let x of [151,1196]){
      const p='M'+(x-41)+' 90 h82 v36 l-8 8 v10 q-31 11 -66 0 v-9 l-8 -11Z';
      shape(p,lin(x-40,100,x+39,132,'#1d150f','#0b0906','#170e09'));
      stroke('M'+(x-32)+' 144 q31 10 64 0','#4b352220',2.4);
      glow(x,127,76,'#06040346');
    }
    patina();
    hanger();
  }

  // A pinion is a curved tapered ribbon. Its shaft, edge and angled
  // barbs follow the same arc, including on the black secondary feathers.
  function feather(x,y,tx,ty,w,bend,black=false,round=false){
    at(x,y,atan2(ty-y,tx-x),()=>{
      const l=hypot(tx-x,ty-y), tip=round ? .96:1.12;
      const p='M0 0 Q'+l*.57+' '+(2*bend-w*1.12)+' '+l*(round ? .8:.67)+' '+(bend*.78-w*.41)+
        ' Q'+l*tip+' '+(bend*.30-w*(round ? .45:.004))+' '+l+' 0'+
        ' Q'+l*tip+' '+(bend*.28+w*(round ? .48:.002))+' '+l*.75+' '+(bend*.78+w*.45)+
        ' Q'+l*.47+' '+(2*bend+w*1.05)+' 0 0Z';
      const fill=black?lin(0,0,l,0,'#675344','#151616','#332a23','#0f0e0e')
        :lin(0,0,l,0,'#c0a98b','#e8d9c3','#f8efdf','#e3d6c3');
      shape(p,fill);
      g.save();g.clip(new Path2D(p));
      box(0,bend-w,l*1.1,2*w,black?
        lin(0,bend-w*.6,0,bend+w*.7,'#e2bb863f','#33252020','#05040673'):
        lin(0,bend-w*.6,0,bend+w*.72,'#fffdf794','#fff9e535','#75523647'));
      for(let t=.09;t<1;t+=1.5/l){
        let h=4*t*(1-t)*bend;
        for(let d of [-1,1])line(t*l,h,t*l+w*.76,h+d*w*.8+4*(1-2*t)*bend*w*.76/l,.3,black?'#baa57a72':'#98765154');
      }
      g.restore();
      stroke(p,black?'#ebce99':'#926b42',black ? .86:.64);
      stroke('M0 0 Q'+l*.54+' '+(2*bend)+' '+l+' 0',black?'#af8961a8':'#fff8e4d8',.65);
    });
  }
  function crane(){
    const ink='#1a1716',silk='#f8eddb',outline='#88603d';
    g.save();g.translate(0,-4.8);g.lineCap='round';g.lineJoin='round';
    // Bronze-edged legs and the three fine toes of each extended foot.
    for(let [x,y,kx,ky,fx,fy] of [[736,430,773,453,807,482],[726,437,756,463,795,497]]){
      let limb='M'+x+' '+y+' L'+kx+' '+ky+' Q'+(fx-9)+' '+fy+' '+fx+' '+fy;
      stroke(limb,'#dabc8b',4.8);stroke(limb,ink,3.2);stroke(limb,'#70604a',.85);
      circle(kx,ky,2.3,ink);circle(kx-1,ky-.6,.6,'#c4a377');
      for(let j=-1;j<2;j++){
        const toe='M'+(fx-4)+' '+(fy-3)+' q'+(11+j*3)+' '+(5+6*j)+' '+(20+j*4)+' '+(4+j*6);
        stroke(toe,'#e1bc83',2.75);stroke(toe,'#201b16',1.55);
      }
    }
    const tail=[[722,465],[735,468],[742,465],[760,460],[771,448],[778,441],[781,430],[776,421],[775,409]];
    tail.forEach(([x,y],i)=>feather(700+i*.8,403,x,y,17-i*.58,-7,true));
    // Far wing.
    shape('M653 398 Q687 376 691 339 Q695 326 735 302 L746 348 L746 403Z','#c3a584');
    const high=[[779,244],[795,251],[804,268],[806,285],[803,301],[796,317],[786,329],[778,338],[767,346],[757,353]];
    for(let i=9;i>=0;i--)feather(700+i*.9,332+i*2.5,...high[i],16,11-i*.78);
    for(let j=0;j<8;j++)feather(704-j*.6,342+j*3.9,757-j*j*.215,357+j*6.3,11,-2,true,true);
    for(let j=0;j<12;j++)feather(690-j*.25,337+j*4,740-j*1.45,299+j*8.65,12,3,false,true);
    shape('M667 383 C699 368 676 335 716 315 C701 343 722 377 700 390Z',
      lin(680,346,708,352,'#d8b998','#fffbed','#d8c1a5'));
    for(let j=0;j<10;j++)feather(688-j*.65,345+j*4.8,715-j*.63,318+j*6.6,9,2,false,true);

    // Back, breast, throat and bill form one continuous embroidered contour.
    const body='M710 387 C722 393 761 418 751 429 Q746 434 737 430 Q736 439 724 436 L695 425 '+
      'C664 416 629 414 619 380 C611 363 627 347 603 335 Q597 331 600 323 Q602 313 614 315 '+
      'C642 321 622 356 635 371 C647 388 676 368 710 387Z';
    shape(body,lin(643,365,699,432,'#b2957a','#faf3e7','#ede1d2','#d3b99b','#f9eee0'));
    stroke(body,outline,1.2);
    const neck='M601 323 C613 325 608 330 622 331 C632 343 616 371 648 380 Q655 384 668 381 '+
      'C641 389 627 385 621 376 C615 364 625 346 611 339 C604 335 599 333 601 323Z';
    shape(neck,ink);
    stroke('M624 340 C629 354 617 375 641 380','#897662',.7);
    stroke('M621 380 Q628 394 648 397','#fff9ee',1.3);
    shape('M604 319 Q610 312 621 319 L625 324 Q615 321 614 324Z','#ad261b');
    stroke('M607 318 Q611 315 619 319','#ff7541',1.2);
    const beak='M558 309 Q576 312 601 320 L600 331 Q581 320 558 309Z';
    shape(beak,lin(580,314,577,321,'#eac27d','#9e7136','#432918'));stroke(beak,'#4e301d',.85);
    line(559,309,600,326,.8,'#322515');
    circle(605,325,3.3,'#af905f');circle(605,325,2.3,'#110e0c');circle(605.5,324.2,.9,silk);
    for(let j=0;j<5;j++){
      for(let i=0;i<7;i++){
        let x=670+8.5*i-2.6*j,y=382+4.9*j+i*i*.48;
        if(y>414)continue;
        feather(x,y,x+14-j,y+7,8,-1,false,true);
      }
    }
    for(let j=0;j<5;j++)feather(698-j*2,393+j*4,751-6*j,427+2.4*j,13,-2,false,true);

    // Near wing. Overlap the long primaries with two rows of scalloped coverts.
    const low=[[510,474],[515,494],[533,507],[557,513],[576,510],[596,505],[613,499],[624,492],[635,488],[643,478]];
    for(let j=0;j<10;j++)feather(591+j*4.1,429+j*.38,...low[j],17,-11+j*.6);
    for(let j=0;j<10;j++){
      const t=j/9;
      feather(633+52*t,425-t*17,654+62*t,468-35*t*t,13,5,true,true);
    }
    for(let j=0;j<16;j++){
      const t=j/15;
      feather(616+t*70,417-17*t,568+128*t,448+8*sin(t*PI)-30*t*t,12,-2,false,true);
    }
    const leading='M587 433 C617 400 641 414 658 399 Q674 387 690 404 C659 424 625 413 587 433Z';
    shape(leading,lin(628,404,631,426,'#be9d78','#fffbee','#e5d4c3'));
    stroke(leading,outline,.71);
    for(let j=0;j<15;j++){
      const t=j/14;
      feather(616+t*69,414-14*t,594+t*83,432-23*t**1.65,8.6,1,false,true);
    }
    stroke('M590 430 C616 406 637 413 665 398','#fffcf4',1.6);
    g.restore();
  }
  // Couched gold thread: a dark bed, spun centre and a narrow glint.
  function gilt(path,w=1.3,core='#ca934f'){
    stroke(path,'#54250d',w+1.48);
    stroke(path,core,w+.43);
    stroke(path,'#ffe2a3',w*.38);
  }
  function brocadeEdge(){
    g.lineJoin='miter';g.lineCap='square';
    for(let [d,w] of [[1,.8],[4,.55],[7.6,1.4],[10.2,.75],[24,.85],[26,1.1]]){
      const x=left+d,y=top+d,X=left+span-d,Y=top+drop-d;
      const p='M'+x+' '+y+' H'+X+' V'+Y+' H'+x+' Z';
      if(d<5)stroke(p,'#e1794e70',w);
      else gilt(p,w,'#c38a4b');
    }
    for(let j=0;j<4;j++){
      const x=left+([0,1,1,0][j])*span, y=top+([0,0,1,1][j])*drop;
      at(x,y,j*PI*.5,()=>{
        const count=35,step=((j%2?drop:span)-20)/count;
        g.translate(10,10);
        g.scale(step/14,.96);
        // Interlocked rectangular scrolls, with a separate return thread.
        for(let n=0;n<count;n++){
          const q='M'+(14*n)+' 0 v13 h11.6 v-10.6 h-9 v7.7 h6 v-4.9 h-3 v2';
          stroke(q,'#521f0e',2.33);
          stroke(q,'#ddab69',1.2);
          stroke(q,'#fff2b98c',.45);
        }
      });
    }
  }

  function cloud(x,y,sx,sy,flourish){
    at(x,y,0,()=>{
      g.scale(sx,sy);g.lineCap='round';g.lineJoin='round';
      const body='M-45 -4 C-45 -12 -38 -15 -31 -13 Q-29 -21 -20 -20 Q-16 -30 -6 -29 '+
       'C2 -34 12 -30 14 -24 Q25 -26 29 -17 Q42 -16 41 -5 C55 -4 56 10 46 13 '+
       'Q42 22 32 20 Q26 29 15 25 Q6 23 6 15 C4 9 -4 9 -6 15 Q-7 22 -17 21 '+
       'Q-24 28 -33 20 Q-46 22 -46 13 C-60 14 -61 -4 -45 -4Z';
      const gold=lin(-42,16,35,-26,'#80522b','#c18b45','#956031','#cf9548','#a76a32');
      const strip=lin(-60,0,92,0,'#9c622f','#c7964d','#956126','#dfb261','#925429');
      const tail='M29 6 C52 14 55 -1 66 3 C77 5 80 13 104 8 C89 20 78 12 69 12 Q58 12 50 18 Q36 25 26 17Z';
      const drift='M-17 17 C-36 22 -1 29 -12 38 Q-17 43 -37 38 C-61 36 -54 49 -82 43 '+
        'C-65 56 -57 45 -42 46 Q-31 46 -29 50 Q-24 60 -8 54 C-17 53 -21 49 -14 47 '+
        'C10 44 2 32 -3 30 Q-10 28 -6 16Z';
      const ribbon=p=>{shape(p,strip);stroke(p,'#f6c97f',1.15)};
      if(flourish&1)ribbon(tail);
      if(flourish&2)ribbon(drift);
      if(flourish&4)ribbon('M-38 4 C-58 2 -67 17 -96 7 C-81 24 -60 9 -52 15 Q-39 21 -29 16Z');
      shape(body,gold);
      stroke(body,'#61290c',2.7);
      stroke(body,'#eccc8c',1.1);
      function scroll(cx,cy,r,t,d){
        const a=t;
        let q='';
        for(let j=0;j<=46;j++){
          const f=j/46,h=r*(1-f*.92),z=a+f*d*TAU*1.49;
          const u=cx+cos(z)*h,v=cy+sin(z)*h*.88;
          q+=(j?'L':'M')+u+' '+v;
        }
        stroke(q,'#71350e95',4.6);
        stroke(q,'#f2c984',2.55);
        stroke(q,'#704015',1.22);
      }
      scroll(-31,6,16,.26,1);
      scroll(-12,-9,17,.4,-1);
      scroll(11,-8,15,2.3,1);
      scroll(29,10,17,2.4,-1);
      stroke('M-50 4 Q-49 -4 -40 1 M-22 17 Q-16 19 -16 12 Q-14 2 0 3 Q11 2 15 15','#ebbc76',1.5);
      if(flourish&1)stroke('M44 13 C57 12 59 3 69 8 Q86 14 96 11','#edd09a',.82);
    });
  }
  function clouds(){
    cloud(548,243,.96,1.012,7);
    cloud(737,216,1.11,.94,1);
    cloud(841,254,.34,.41,1);
    cloud(663,294,.36,.44,1);
    cloud(472,365,.877,1.15,0);
    cloud(522,379,.72,.73,0);
    const trail='M499 390 C509 399 480 409 499 421 C522 433 531 403 550 415 Q568 424 585 413 C559 419 556 401 535 408 C518 414 512 419 504 412 C499 405 527 397 513 390Z';
    shape(trail,'#bc8139');stroke(trail,'#f6cb7b',1.4);
    at(878,347,-.45,()=>cloud(0,0,-.89,1.27,0));
    at(827,370,-.30,()=>cloud(0,0,-.73,.7,0));
    const tail='M848 374 Q836 389 853 391 C867 392 864 410 846 407 Q826 406 824 414 Q832 425 818 429 Q796 429 790 438 Q791 429 808 424 C828 420 794 409 830 403 Q855 401 844 397 Q825 391 836 375Z';
    shape(tail,'#ce9a4e');stroke(tail,'#f9d587',1.31);
    cloud(898,448,-.8,.92,1);
    cloud(711,513,.704,.84,0);
    gilt('M733 517 C745 538 758 506 774 516 Q784 521 794 517',4);
  }

  function surf(x,y,sx,sy){
    at(x,y,0,()=>{
      g.scale(sx,sy);
      const crest='M57 3 Q25 -10 25 -31 Q25 -57 44 -52 C56 -50 54 -36 47 -39 Q51 -44 43 -46 '+
        'C32 -47 31 -25 44 -31 Q40 -34 45 -36 C55 -33 43 -21 38 -25 Q41 -12 66 -1Z';
      const peak='M0 5 C18 -12 -15 -48 13 -67 Q22 -76 30 -71 '+
        'Q35 -82 47 -80 C66 -82 70 -66 61 -68 Q61 -77 49 -73 Q57 -65 51 -61 '+
        'Q50 -70 41 -67 Q35 -62 45 -60 C54 -60 61 -44 51 -46 Q55 -52 46 -53 Q27 -51 32 -33 Q37 -13 63 -1Z';
      for(let p of [peak,crest]){
        shape(p,lin(12,-75,20,-1,'#e3b368','#965b24','#bd823e','#8a4f22'));
        stroke(p,'#edc982',1.36);
      }
      for(let j=0;j<10;j++){
        let u=12+j*5;
        const q='M'+u+' 5 C'+(u-24)+' -23 '+(j*3-8)+' '+(-67+1.5*j)+' '+(21+2.5*j)+' '+(-68+j*1.6);
        stroke(q,'#6b341a',2.4);
        stroke(q,'#f0bd73',1.15);
      }
      for(let [a,b,r] of [[18,-59,8],[33,-64,7],[47,-54,6],[13,-43,11],[39,-30,6]]){
        arc(a,b,r,2,'#a87036',.2,5.76);
        arc(a,b,r,1.2,'#ffdf97',.3,5.96);circle(a,b,r*.42,'#9c5e28');
      }
    });
  }
  function breakers(){
    g.lineJoin='round';g.lineCap='round';
    surf(429,596,1.16,1.1);
    surf(518,608,.81,.75);
    surf(705,612,-1.31,1.012);
    surf(825,609,-.83,.76);
    surf(906,596,-1.06,1.09);
    for(let j=0;j<52;j++){
      let a=442+rng()*458,b=548+rng()*55;
      if(a<530||a>819)b-=40*rng();
      let r=.85+1.85*rng();
      circle(a,b,r,'#e7af5d');arc(a,b,r*.59,.62,'#fff1bc');
    }
    function swell(center,y,w,h){
      for(let j=0;j<10;j++){
        const sy=y+j*4.65,dy=h+j*.26;
        const p='M'+(center-w)+' '+(sy+dy)+' C'+(center-w*.51)+' '+(sy+dy)+' '+(center-w*.42)+' '+sy+' '+center+' '+sy+
          ' S'+(center+w*.53)+' '+(sy+dy)+' '+(center+w)+' '+(sy+dy);
        shape(p+' V660 H'+(center-w)+' Z','#781213');
        gilt(p,j===0?3.6:1.12,j===0?'#eac283':'#c58c44');
      }
    }
    for(let j=0;j<5;j++)swell(503+111*j,581+j%3*2,58,28);
    for(let j=0;j<5;j++)swell(449+111*j,599+(j%4?8:0),57,27);
    for(let x of [513,831])at(x,615,0,()=>{
      g.scale(x>660?1:-1,1);
      gilt('M-32 9 Q-10 20 1 8 C16 -7 -4 -19 -7 -5 Q-8 0 0 1',3.3);
      gilt('M-17 8 Q-2 14 5 3 Q13 -15 -7 -13',1.3);
    });
  }
  // Build a relief of the woven surface at rest. Each crease has a shadow
  // and a narrower satin reflection that curves around the point of tension.
  function finishSilk(){
    const field=new Float32Array(span*drop);
    const bell=t=>exp(-t*t);
    function fold(x,y,X,Y,w,bow,depth){
      const len=hypot(X-x,Y-y),ux=(X-x)/len,uy=(Y-y)/len;
      const pad=w*3+abs(bow);
      for(let j=max(top,floor(min(y,Y)-pad));j<min(top+drop,max(y,Y)+pad);j++){
        for(let i=max(left,floor(min(x,X)-pad));i<min(left+span,max(x,X)+pad);i++){
          const t=((i-x)*ux+(j-y)*uy)/len;
          if(t<=0||t>=1)continue;
          const r=sin(PI*t),offset=ux*(j-y)-uy*(i-x);
          const f=(offset-bow*r-2.8*noise(i*.031,j*.043)-1.2*noise(i*.11,j*.14))/(w*(.33+.67*r));
          field[(j-top)*span+i-left]+=depth*r**.6*(1.32*bell((f-.82)*1.26)-bell((f+.55)*.8));
        }
      }
    }
    // Long folds drawn from the loops and the central fold of the bolt.
    for(const crease of [
      [426,166,538,294,9,19,-38],[426,183,510,218,6,6,25],
      [449,203,544,451,17,2,-43],[459,251,525,374,9,-6,-38],
      [434,368,482,540,12,-1,-94],[443,378,528,584,17,12,55],
      [487,266,569,490,13,9,43],[516,277,584,389,10,5,52],
      [539,164,636,323,14,7,-30],[552,177,616,230,6,6,38],
      [559,278,599,441,14,12,66],[578,305,638,413,10,5,-54],
      [664,176,677,636,4,1.4,44],[666,191,675,616,1.9,1.7,43],
      [705,198,740,373,14,-10,-23],[728,191,777,313,9,-1,43],
      [789,169,732,297,10,8,25],[920,158,789,292,10,-19,71],
      [909,178,834,253,6,-5,-47],[908,176,841,354,18,-15,50],
      [896,224,862,376,6,6,40],[898,307,813,543,14,2,-64],
      [858,354,781,506,8,-9,38],[888,404,853,581,9,6,47],
      [544,396,608,606,18,7,-42],[520,435,557,621,9,-3,36],
      [603,430,642,598,11,1,20],[635,493,660,623,9,-5,24],
      [560,319,639,417,6,16,48],[600,353,681,394,4,21,-55],
      [538,436,656,526,9,25,50],[635,453,756,475,3.2,5,47],
      [607,467,717,534,4,1,29],[727,386,815,396,3.2,-2,-52],
      [541,473,603,578,7,1,-53],[562,476,633,597,7.5,10,65],
      [475,294,609,370,6,17,33],[577,316,641,352,5,-1,-48],
      [867,198,747,321,7.2,-8,47],[828,246,751,317,2.6,-5,31]
    ])fold(...crease);
    const r=seed(1572);
    for(let n=0;n<98;n++){
      const x=443+r()*454, y=187+r()*404;
      const dx=x>674?-1:1, len=25+88*r();
      fold(x,y,x+dx*len,y+len*(r()-.28),2+r()*5,(r()-.5)*17,(r()-.46)*56);
    }
    // Short transverse puckers form where the bias of the cloth changes.
    for(let j=0;j<119;j++){
      const x=465+399*r(),y=189+406*r(),l=18+35*r();
      fold(x,y,x+l,y+(.5-r())*l,1.4+2.8*r(),r()*14-7,(r()-.5)*49);
    }
    const img=g.getImageData(0,0,tw,th),d=img.data;
    for(let j=0;j<drop;j++)for(let i=0;i<span;i++){
      const x=i+left,y=j+top,edge=min(i,j,span-i,drop-j);
      const n=noise(.017*x,.025*y),z=noise(.055*x,.07*y);
      const high=noise(.074*x,.31*y+z);
      const band=y+.614*x-710+19*n;
      const sun=(.47*bell((band+4)/62)+.63*bell((band-4)/25))*(1-.72*bell((x-508)/50));
      const pool=bell((x-848)/65)*bell((y-363)/59)+.51*bell((x-758)/96)*bell((y-480)/74);
      const edgeLight=bell((x-916)/56)*bell((y-347)/206);
      const shine=sun+pool+.43*edgeLight+.43*bell((x-830)/59)*bell((y-219)/64)
        +.46*bell((x-582)/37)*bell((y-393)/82);
      const ripple=field[j*span+i]+22*n+15*z+(sun*73+15)*high;
      const value=112+shine*91+24*bell((y-330)/161)+ripple
        -25*bell((x-506)/66)*bell((y-318)/127)+12*bell((x-785)/81)*bell((y-524)/87);
      const seam=clamp((edge-23)/9,0,1);
      const red=mix(92+ripple*.25+shine*21+31*edgeLight,value,seam);
      const glint=.68+.12*(y-top)/drop+.33*edgeLight+.16*bell((x-436)/28)*bell((y-538)/88);
      const shineRed=max(0,red-160);
      // Reflectance differs between vermilion satin, raised gold and ivory silk.
      for(let row=0;row<2;row++)for(let col=0;col<2;col++){
        const k=((2*j+row)*tw+2*i+col)*4,R=d[k],G=d[k+1],B=d[k+2];
        const thread=d[k+3]/255;
        const white=clamp((B-92)/76,0,1);
        const fibre=(r()+r()-1)*(.6+.6*thread)+.23*sin(2.24*(2*i+col)+.77*(2*j+row));
        const goldLight=(.86+.43*shine+.0026*ripple+.25*fibre)*mix(glint,1,seam);
        const L=mix(goldLight,.954+.044*shine+.0008*ripple+.065*fibre,white);
        const base=mix(.8,1,seam),weave=fibre*12;
        d[k+3]=255;
        d[k]=mix(red+weave,R*L,thread);
        d[k+1]=mix((19+.18*(red-122)+.44*shineRed)*base+weave*.55,G*L,thread);
        d[k+2]=mix((21+.125*(red-122)+.27*shineRed)*base+weave*.49,B*L,thread);
      }
    }
    g.putImageData(img,0,0);
  }

  function silk(){
    // Keep the embroidery on clear silk so even black thread retains coverage.
    brocadeEdge();
    g.save();
    g.beginPath();g.rect(left+26,top+26,span-52,drop-52);g.clip();
    g.translate(0,-4);
    clouds();
    breakers();
    g.restore();
    crane();
    finishSilk();
  }

  // The solver has already settled the fabric under gravity. Average only
  // along unbroken threads, so a loose flap can't tilt its former neighbor.
  function project(state){
    for(let k=0;k<nodes.length;k++){
      const a=nodes[k],p=state.p[k];
      a.dx=p.x-warm[k].x;
      a.dy=p.y-warm[k].y;
      a.sumX=a.dx*1.5;
      a.sumY=a.dy*1.5;
      a.weight=1.5;
      a.tilt=0;
    }
    for(const [i,j,length] of state.links){
      const a=nodes[i],b=nodes[j];
      a.sumX+=b.dx;a.sumY+=b.dy;a.weight++;
      b.sumX+=a.dx;b.sumY+=a.dy;b.weight++;
      const slope=(j===i+1?b.dy-a.dy:b.dx-a.dx)/length;
      a.tilt+=slope;b.tilt+=slope;
    }
    for(let k=0;k<nodes.length;k++){
      const a=nodes[k],{u,v}=a;
      const dx=state.p[k].pin?0:a.sumX/a.weight;
      const dy=state.p[k].pin?0:a.sumY/a.weight;
      const cross=sin(u*PI);
      a.x=left+span*u+(u-.5)*(8*v**5-6*sin(v*PI))+.46*dx;
      a.y=top+drop*v+(4+2*v)*cross+.56*dy+.88*sin(u*PI*8)*(1-v)**3;
      const shear=clamp(a.tilt*.5,-1.1,1.1);
      const angle=state.t*2.1+.013*dx;
      a.light=clamp(1-.22*shear+.17*abs(shear)*sin(37*u+6*v-angle)
        +.066*sin(31*u+5*v-angle)+.049*cos(46*u-8*v+angle),.56,1.39);
    }
  }
  // Measure a swept blade against the projected links, even for sparse events.
  // The horizontal cut button continues to use base.js in solver coordinates.
  if(dag && id===4){
    pointer=(kind,x,y)=>{
      if(kind!=='down'&&!s.drag)return;
      project(s);
      dirty=true;
      x*=scale;y*=scale;
      const start=kind==='down'?{x,y}:s.drag;
      const dx=x-start.x,dy=y-start.y,d2=dx*dx+dy*dy || 1;
      s.links=s.links.filter(([i,j])=>{
        const a=nodes[i],b=nodes[j];
        const px=(a.x+b.x)*.5-start.x,py=(a.y+b.y)*.5-start.y;
        const f=clamp((px*dx+py*dy)/d2,0,1);
        return (px-f*dx)**2+(py-f*dy)**2>13**2;
      });
      s.drag=kind==='up'?null:{x,y};
    };
    for(const event of ['down','move','up','cancel']){
      v.addEventListener('pointer'+event,e=>{
        if(event==='down')v.setPointerCapture(e.pointerId);
        const bounds=v.getBoundingClientRect();
        if(event==='move' && !s.drag)return;
        pointer(event==='cancel'?'up':event,(e.clientX-bounds.left)*W/bounds.width,(e.clientY-bounds.top)*H/bounds.height);
        if(parent===window && (still||Q.has('sync')) && window.ready)render();
      });
    }
  }

  // Scan convert neighboring faces with a common half-open fill convention.
  // This avoids the translucent seams of separately clipped Canvas triangles.
  const tw=span*2,th=drop*2;
  let pigment,layer,pixels;
  function triangle(a,b,c){
    if(b.y<a.y){let t=a;a=b;b=t}
    if(c.y<a.y){let t=c;c=a;a=t}
    if(c.y<b.y){let t=c;c=b;b=t}
    const ax=b.x-a.x,ay=b.y-a.y,bx=c.x-a.x,by=c.y-a.y;
    const det=ax*by-bx*ay;
    if(abs(det)<.001)return;
    const ux=((b.u-a.u)*by-(c.u-a.u)*ay)*tw/det;
    const uy=((c.u-a.u)*ax-(b.u-a.u)*bx)*tw/det;
    const vx=((b.v-a.v)*by-(c.v-a.v)*ay)*th/det;
    const vy=((c.v-a.v)*ax-(b.v-a.v)*bx)*th/det;
    const lx=((b.light-a.light)*by-(c.light-a.light)*ay)/det;
    const ly=((c.light-a.light)*ax-(b.light-a.light)*bx)/det;
    const data=pixels.data;
    for(let y=max(0,Math.ceil(a.y-.5));y<min(height,c.y-.5);y++){
      const dy=y+.5-a.y;
      let x0=a.x+bx*dy/by,x1=dy<ay?a.x+ax*dy/ay:b.x+(bx-ax)*(dy-ay)/(by-ay);
      if(x1<x0){let t=x0;x0=x1;x1=t}
      let x=max(0,Math.ceil(x0-.5)),end=min(width,x1-.5),dx=x+.5-a.x;
      let u=a.u*tw+ux*dx+uy*dy,f=a.v*th+vx*dx+vy*dy,L=a.light+lx*dx+ly*dy;
      let i=(y*width+x)*4;
      for(;x<end;x++,i+=4,u+=ux,f+=vx,L+=lx){
        // Bilinear atlas lookup prevents the metallic stitching from
        // sparkling as the solver carries it through fractional pixels.
        const tx=clamp(u-.5,0,tw-1.001),ty=clamp(f-.5,0,th-1.001);
        const ix=tx|0,iy=ty|0,j=(ix+tw*iy)*4,h=j+tw*4;
        const rx=tx-ix,ry=ty-iy;
        const A=(1-rx)*(1-ry)*L,B=rx*(1-ry)*L,C=(1-rx)*ry*L,D=rx*ry*L;
        for(let ch=0;ch<3;ch++)
          data[i+ch]=pigment[j+ch]*A+pigment[j+4+ch]*B+pigment[h+ch]*C+pigment[h+4+ch]*D;
        data[i+3]=255;
      }
    }
  }
  const intact=new Uint8Array(nodes.length);
  function hem(a,b,k){
    if(a.y>height+30 || a.x< -30 || a.x>width+30)return;
    const dx=b.x-a.x,dy=b.y-a.y;
    line(a.x,a.y,b.x,b.y,1.3,'#480505b5');
    line(a.x,a.y,b.x,b.y,.56,'#f9b577aa');
    for(let i=1;i<7;i++){
      const t=(i+.32*sin(48*k+i))/7;
      const x=a.x+dx*t,y=a.y+dy*t,r=.14+.11*cos(k*7+i*2);
      line(x,y,x+r*dy+sin(k+i),y-r*dx+1,.6,i%4?'#821117b5':'#fbd99c99');
    }
  }
  function tornEdges(){
    for(let j=0;j<clothH;j++)for(let i=0;i<clothW;i++){
      const k=j*stride+i;
      if(!intact[k])continue;
      const a=nodes[k],b=nodes[k+1],c=nodes[k+stride+1],d=nodes[k+stride];
      if(j&&!intact[k-stride])hem(a,b,k);
      if(i<clothW-1&&!intact[k+1])hem(b,c,k);
      if(j<clothH-1&&!intact[k+stride])hem(c,d,k);
      if(i&&!intact[k-1])hem(d,a,k);
    }
  }
  function shadowOnPaving(silhouette){
    g.save();
    g.beginPath();g.rect(196,590,940,height-590);g.clip();
    g.fillStyle=lin(193,675,740,709,'#1e170c51','#170e09bf','#211511af');
    // The courtyard floor recedes toward the back wall.
    g.transform(.85,.034,.43,.073,-268,647);
    g.fill(silhouette);
    g.restore();
  }

  art[4]=s=>{
    g.scale(1/scale,1/scale);
    g.drawImage(cache('silk.court',court,width,height),0,0);
    if(!pigment){
      const texture=plate(tw,th,()=>{g.scale(2,2);g.translate(-left,-top);silk()});
      pigment=texture.getContext('2d').getImageData(0,0,tw,th).data;
      layer=plate(width,height,()=>{}).getContext('2d');
      pixels=layer.createImageData(width,height);
    }
    project(s);
    pixels.data.fill(0);
    intact.fill(0);
    const silhouette=new Path2D();
    fabricDraw(s,(i,j)=>{
      const k=j*stride+i,a=nodes[k],b=nodes[k+1],c=nodes[k+stride+1],d=nodes[k+stride];
      intact[k]=1;
      silhouette.moveTo(a.x,a.y);silhouette.lineTo(b.x,b.y);
      silhouette.lineTo(c.x,c.y);silhouette.lineTo(d.x,d.y);silhouette.closePath();
      triangle(a,b,d);
      triangle(d,b,c);
    });
    shadowOnPaving(silhouette);
    layer.putImageData(pixels,0,0);
    g.drawImage(layer.canvas,0,0);
    if(s.links.length<s.original)tornEdges();
  };
})();
