// Independent, deterministic material fields in object coordinates.
const oldArt=art.slice();
const table=Float32Array.from({length:65536},seed(815));
function noise2(x,y){
 let i=floor(x),j=floor(y),u=x-i,v=y-j;
 u=u*u*(3-2*u);v=v*v*(3-2*v);
 let p=(a,b)=>table[(a&255)|((b&255)<<8)];
 return mix(mix(p(i,j),p(i+1,j),u),mix(p(i,j+1),p(i+1,j+1),u),v)
}
function fract(x,y){return .52*noise2(x,y)+.26*noise2(2*x,2*y)+.126*noise2(4*x,4*y)+.065*noise2(8*x,8*y)+.029*noise2(16*x,16*y)}
function field(w,h,fn){
 let a=g.createImageData(w,h),d=a.data;
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++){let c=fn(x,y);d[k++]=c[0];d[k++]=c[1];d[k++]=c[2];d[k++]=c[3]??255}g.putImageData(a,0,0)
}
function glint(x,y,w,r=0){at(x,y,r,()=>{g.globalCompositeOperation='lighter';glow(0,0,w*.56,'#ffce7d78');for(let d of [0,PI/2])at(0,0,d,()=>{oval(0,0,w,1.08,lin(-w,0,w,0,'#fff0','#ffe3a4ba','#fff0'));poly([-3*w/4,0,-2,-1,0,-w*.5,1,-1,w*.75,0,2,2,0,w*.5,-2,2],'#fff5cb98')})})}
function cast(x,y,r,c){g.save();g.globalCompositeOperation='screen';glow(x,y,r,c);g.restore()}
function edge(a=.5){let q=g.createRadialGradient(645,345,112,640,339,763);q.addColorStop(0,'#0000');q.addColorStop(.59,'rgba(4,6,12,'+a*.125+')');q.addColorStop(1,'rgba(4,6,12,'+a+')');box(0,0,W,H,q)}
function motif(x,y,w,h){at(x,y,0,()=>{g.scale(w/140,h/100);for(let k of [-1,1])at(0,0,0,()=>{g.scale(k,1);let p='M0 97 C63 71 53 3 7 8 C-9 35 36 63 34 26 C53 53 4 60 0 97Z';traced(p,metal(10,7,39,80),'#211106',1.5);stroke('M21 68 Q65 68 63 14 Q97 63 27 78','#cc9b52',3)})})}
function galleryStone(){
 // R3 Gothic Cathedral Limestone Masonry & Recessed Pointed Arches (eliminates flat vertical stripes & salt-and-pepper noise!)
 field(W,H,(x,y)=>{
  const dx=(x-640)/640,dy=(y-360)/360,dist=hypot(dx*1.4,dy);
  const blockX=floor((x+(floor(y/38)%2)*36)/72),blockY=floor(y/38);
  const seam=(abs((x+(blockY%2)*36)%72)<2||abs(y%38)<2)?1:0;
  const n=fract(x*.018,y*.022),m=fract(x*.07,y*.07);
  const glowFall=exp(-dist*1.35);
  const tint=sin(blockX*7.3+blockY*13.1)*5;
  const base=(18+36*glowFall+24*n+8*m+tint)*(seam?.62:1);
  return [clamp(base*1.12,0,255),clamp(base*.96,0,255),clamp(base*.78,0,255)];
 });
 // Shadowed side cathedral nave triforium arches + warm clerestory edge lighting
 for(let d of [-1,1])at(640,360,0,()=>{
  g.scale(d,1);
  // Outer sweeping Gothic vault rib molding surrounding the rose window
  for(let k=0;k<4;k++){
   const R=368+k*24;
   arc(0,0,R,14-k*2,lin(-260,-320,280,280,'#17110d','#5e4a38','#2c2017','#786047','#120d0a'));
  }
  // Recessed cathedral side nave wall & arched bays
  for(let bay=0;bay<2;bay++){
   const bx=438+bay*104;
   // Upper & lower pointed Gothic triforium arches
   for(const [ay,ah,aw] of [[-210,175,74],[35,235,78]]){
    const archPath='M '+(bx-aw/2)+' '+(ay+ah)+' L '+(bx-aw/2)+' '+(ay+38)+' Q '+bx+' '+(ay-22)+' '+(bx+aw/2)+' '+(ay+38)+' L '+(bx+aw/2)+' '+(ay+ah)+' Z';
    shape(archPath,lin(bx-aw/2,ay,bx+aw/2,ay+ah,'#080605','#1a140f','#0c0907'));
    stroke(archPath,lin(bx-aw/2,ay,bx+aw/2,ay,'#7a634b','#2d2219','#5e4b38'),6);
    // Warm sunlit limestone bounce inside window jamb
    if(bay===1&&ay<0){
     const winPath='M '+(bx-22)+' '+(ay+ah-22)+' L '+(bx-22)+' '+(ay+54)+' Q '+bx+' '+(ay+14)+' '+(bx+22)+' '+(ay+54)+' L '+(bx+22)+' '+(ay+ah-22)+' Z';
     shape(winPath,lin(bx,ay+20,bx,ay+ah,'#dce8f5aa','#9bb0c455','#3a342c33'));
     for(let j=1;j<5;j++)line(bx-20,ay+55+j*24,bx+20,ay+55+j*24,1.5,'#1d1814');
    }
   }
   // Carved limestone colonnette shafts between bays
   box(bx-awOff(bay),-360,26,720,lin(bx-awOff(bay),0,bx-awOff(bay)+26,0,'#110d0a','#66523e','#36291e','#0f0b08'));
  }
  // Horizontal carved stone stringcourse cornice
  box(360,-22,290,20,lin(360,-22,360,-2,'#7c644b','#3b2d20','#140f0b'));
  line(360,-21,640,-21,1.5,'#c9ab8466');
 });
 function awOff(b){return b===0?54:56}
 // Deep carved circular stone oculus surround right around rose window
 at(640,360,0,()=>{
  circle(0,0,364,'#0d0a08');
  for(let [R,w] of [[362,7],[351,12],[339,7]])arc(0,0,R,w,lin(-240,-260,260,260,'#15100c','#846a50','#2c2017','#967a5c','#16100c'));
 });
}
art[0]=s=>{
 oldArt[0](s);
 g.save();g.globalCompositeOperation='screen';
 // Dramatic volumetric Gothic cathedral god rays streaming through turquoise & amber glass
 for(let j=-5;j<=5;j++){
  const sx=640+j*46,sy=360-abs(j)*18;
  const ex=sx+j*68-95,ey=H+40;
  poly([sx-16,sy,sx+16,sy,ex+44,ey,ex-44,ey],lin(sx,sy,ex,ey,j%2?'#44dcff00':'#ffd38a00',j%2?'#48d8f814':'#ffc87414','#00000000'));
 }
 at(640,360,s.offset,()=>radial(s.n,()=>{glow(222,0,78,'#3ad6f248');glow(274,0,32,'#eefeff70');glow(118,0,40,'#4688e058')}));
 g.restore();cast(606,316,175,'#38dce51c');cast(640,360,92,'#ffaa3e45');
 at(640,360,s.offset,()=>{radial(s.n,()=>{
  let w=PI/s.n*.93;
  for(let k of [-1,1])at(0,0,k*w,()=>{line(85,0,221,0,.86,'#fff3a388');gem(145,0,4,'#be2e17');gem(180,0,3,'#edba5a')})})});
 glint(640,360,44,.2);edge(.58);
};
art[1]=s=>{
 oldArt[1](s);
 for(let j=0;j<3;j++){
 let y=101+180*j;
 for(let i=0;i<15;i++){
 let x=57+i*75+floor(i/6)*22;
 box(x+2,y+2,66,77,lin(x,y,x,y+78,'#18181bb9','#13344600','#f7ffff07','#140a040b'),3);
 box(x+1,y+81,68,77,lin(x,y+80,x,y+157,'#09081038','#ffffff08','#1c171a33','#03030598'),3);
 for(let u of [x+1,x+64]){box(u,y+72,5,15,lin(u,0,u+5,0,'#121015','#a7a6a2','#695e55','#090608'),2);line(u,y+79,u+5,y+79,1,'#070708')}
 line(x+3,y+1,x+64,y+1,1,'#a6b5b967');line(x+3,y+154,x+65,y+154,2,'#1e1b19')
 }
 }
 for(let k of [-1,1]){
 let y=k===-1?51:664;
 box(187,y,914,2,'#08090a');line(186,y+3,1101,y+3,1,'#99938d5c');
 for(let i=0;i<19;i++)box(563+i*9,y-7,5,17,'#070708',1)
 }
 for(let side of [-1,1])at(640,360,0,()=>{g.scale(side,1);for(let x of [-141,389,410]){box(x+49,-274,6,525,'#08080551');line(x+55,-269,x+55,245,.9,'#fffbef23')}});
 cast(225,92,445,'#6992b21d');edge(.62)
};
function leatherSeat(){
 let r=seed(218);field(W,H,(x,y)=>{
 let f=x+.26*y,n=fract(f/42,y/60),u=.5+.5*sin(f*.068+2*n);
 let c=3+12*n+8*u+7*r()+7*sin(.006*y+.37*sin(.17*x));return [c*.6,c*1.14,c*1.52]});
 for(let k of [-1,1])at(640,360,0,()=>{g.scale(k,1);for(let i=0;i<2;i++){let x=181+i*262;poly([x,-360,x+243,-360,x+78,360,x-165,360],lin(x,0,x+120,26,'#06162981','#6198b822','#091d3a61'));
 for(let j=0;j<63;j++){let y=j*12-360;line(x+8-82-.23*y,y,x+6-82-.23*y,y+7,2,'#e4bb7e8c')}}});
 box(450,0,380,H,lin(450,0,830,0,'#0c0c0f','#6a4532','#221919','#71412d','#1c1817'));
 for(let k=0;k<38;k++)box(449+k*10,0,5,H,k%2?'#130c0887':'#b4663c36');
}
art[2]=s=>{
 oldArt[2](s);
 at(640,360,0,()=>{
 let bezel=g.createConicGradient(.43,0,0);
 ['#523620','#ffde91','#9c5420','#fff7da','#60371b','#331b0e','#ebb262','#ffffea','#a55a18','#542d13','#eac783','#523620'].forEach((a,i)=>bezel.addColorStop(i/11,a));
 arc(0,0,336,13,bezel);arc(0,0,326,2,'#221408');arc(0,0,298,4,bezel);
 g.save();circle(0,0,294,'#03142c16');g.clip();
 poly([-390,-160,-92,-345,122,-325,-312,158],lin(-211,-232,33,25,'#b3edff44','#7bc8eb10','#0000'));
 poly([-100,310,301,-144,364,-41,112,327],lin(182,29,294,158,'#bed8e800','#c2edff19','#6895b612'));g.restore();
 for(let k of [-1,1])at(0,0,0,()=>{g.scale(k,1);
 for(let j=0;j<4;j++){let x=144+5*j;line(x,303,x+15,360,1,'#71330e6b');line(x,-303,x+15,-360,1,'#71330e6b')}
 });
 for(let k=0;k<60;k++){let a=k*PI/30;if(k%5===0)continue;at(0,0,a,()=>line(260,0,266,0,1.68,'#9a805494'))}
 arc(0,0,286,1.3,'#bfeaff87',3.42,4.85);glint(-214,-256,45,-.18);glint(265,202,23,.17)
 });edge(.61)
};
// Patisserie. Relief is derived from the fruit skin and the recessed seeds.
function berrySkin(index){
 let r=seed(880+index),points=[];for(let i=0;i<10;i++){
 let u=-.87+i*.178,gap=.226;for(let j=-5;j<=5;j++){let v=(j+(i%2)*.5)*gap+.112*(r()-.5)+.023*sin(j);
 if(u*u+v*v<.962)points.push([u+.079*(r()-.5),v])}}
 let tex=cache('fruit'+index,()=>{
 field(150,134,(x,y)=>{
 let u=(x-74)/(55+1.45*sin(y*.17+index)),v=(y-67)/((41+1.68*sin(x*.12+index))*(1+.34*u)),z=1-u*u-v*v;if(z<=0)return [0,0,0,0];
 let h=sqrt(z),q=fract(x/9,y/9),lam=clamp((-.34*u-.62*v+.68*h)+.22*(q-.5),0,1);
 let rim=pow(1-h,1.87),blush=pow(lam,16)*.54*r(),c=q*16+r()*8;
 return [109+118*lam+c+44*rim,1+15*lam+c*.55+192*blush,10+10*lam+c*.42+142*blush,clamp(z*8000,0,255)]
 });
 for(let [u,v] of points){
 let x=74+u*55,y=67+v*41*(1+.326*u);at(x,y,-u*v,()=>{
 g.scale(.75+.19*r(),1-.49*v*v);oval(0,0,3.2,4.1,rad(-.45,-.6,4,'#3f0407eb','#8e0004aa','#ffbf6760'));
 oval(0,.7,1.05,1.93,lin(0,-1,0,3,'#fffeb3','#eea145','#72050d'));arc(0,.34,2.8,.64,'#ffb6abbd',.7,2.32)
 })}
 for(let i=0;i<7;i++)at(116,67,-1.66+.56*i,()=>{
 let L=21+r()*20;
 let shapeLeaf='M -6 1 Q 4 -11 '+L+' -5 Q '+(L*.6)+' 7 -6 1';
 traced(shapeLeaf,lin(0,-6,1,6,'#233408','#90af3f','#2d5607'),'#34430d',.9);line(-2,.2,L,-5,.8,'#c8c677')
 })
 },150,134);
 g.save();shadow(9,7,'#6110009e');g.drawImage(tex,-74,-67);g.restore()
}
function linen(){
 let r=seed(81);
 field(W,H,(x,y)=>{let c=x+y*.31+13*sin(y*.016),v=fract(x/194,y/135),f=sin(.026*c+1.2*sin(x/40+y/76)+v*4),n=(v-.5)*44+14*f+6*sin(c*.22)+8*sin(x*2.36+.38*cos(y*2))+5*cos(2.34*y)+5*r();return [234+n,194+n,183+n]});
 at(640,360,0,()=>{
 g.save();shadow(36,18,'#701e1696');circle(0,0,347,'#fff3e2');g.restore();
 circle(0,0,347,lin(-309,-115,334,265,'#fffcf8','#f5eedf','#e6c4b4'));
 arc(0,0,344,4,'#fffefa');arc(0,0,335,1.5,metal(-130,-320,257,262));
 circle(0,0,321,rad(29,29,359,'#fff8ee','#fff8f1','#fff8ee','#e4ccc3','#fff4e9'));
 arc(0,0,300,2,'#d7ac7b8a');radial(60,j=>{oval(322,0,6,2,'#b586476e',.45);if(!(j%5))gem(330,0,1.7,'#dc8c46')})
 });
}
function piping(x,y,len,R){
 at(x,y,0,()=>{
 for(let j=0;j<len;j++)at(0,0,j*TAU/len,()=>{
 let tip='M-7 3 C 3 -6 24 -27 '+R+' -10 C '+(R+8)+' 20 21 26 -7 3';
 shape(tip,lin(R,-16,R-12,20,'#e7ac96','#ffeadb','#fffff6','#fce8db','#d6816d'));
 stroke('M 7 2 Q 29 -15 '+R+' -9','#f9f4df',1.1)
 })})
}
art[3]=s=>{
 g.drawImage(cache('table',linen),0,0);
 at(640,360,0,()=>radial(s.n,j=>{
 let part=cache('bake'+s.n+'-'+j,()=>{
 at(20,149,0,()=>{
 let r=seed(41+j),a=PI/s.n;
 for(let y=11;y>=0;y--)at(y,0,0,()=>sector(0,264,a,['#ecb6a1','#fff4dd','#db8c54','#ffdfaa','#b35631'][floor(y*.38)],.007));
 sector(0,264,a,lin(7,-98,264,80,'#ffaeb0','#ffdcd3','#ffbcc0','#fa9ca6'),.011);
 g.save();g.clip();for(let i=0;i<3800;i++){let x=275*r(),y=r()*272-136;circle(x,y,.36+r()*1.85,x>246?'#a54c3739':i%3?'#fffbdb29':'#bc523a15')}
 for(let i=0;i<12;i++){let x=35+r()*196,y=(r()-.5)*.4*x;poly([x,y,x+r()*7,y-2,x+4,y+3],metal(x,y,x+3,y+3))}
 for(let d of [-1,1])line(0,0,278*cos(a-.013),d*278*sin(a-.013),4,d>0?'#a45a4036':'#fff8e9a0');
 arc(0,0,259,5,'#fffada65',-a,a);g.restore();
 g.save();g.scale(1,.86);piping(168,0,13,65);g.restore();
 at(163+r()*6,r()*3,.34*r()-.17,()=>berrySkin(j));
 })},329,298);
 g.save();shadow(14,9,'#72301982');g.drawImage(part,s.gap-20,-149);g.restore()
 }));edge(.32)
};
function pavilion(){
 // R3 Warm shadowed temple interior without harsh white-dot grain noise
 let r=seed(744);dark('#54341e');
 for(let k of [-1,1])at(640,0,0,()=>{
 g.scale(k,1);box(247,96,331,463,lin(0,110,0,540,'#3b2316','#8d613e','#d2a978','#54412e'));
 for(let j=0;j<5;j++){
 let x=351+j*46;
 box(x,104,4,434,'#25110b');for(let m=0;m<8;m++)box(340,101+m*59,236,3,'#2a150e')
 }
 for(let j=0;j<4;j++){
 let x=274+j*95,w=17+7*j;
 box(x,0,w,720,lin(x,120,x+w,120,'#0e0a08','#492715','#1e0e09','#080607'));
 for(let u of [124,141,502,524,542])brass(x-4,u,w+8,6)
 }
 for(let j=0;j<5;j++)box(256,102+8*j,370,8,j%2?'#331a10':'#160b07');
 for(let j=0;j<8;j++){let y=562+20*j;box(0,y,660,19,lin(0,y,487,y,'#100a08','#4d301e','#170a08'));line(0,y,659,y,1,'#996d4666')}
 for(let j=0;j<16;j++)box(281+j*21,459,8,113,'#22110b');
 box(252,446,395,16,'#22100b');brass(250,443,370,3);
 for(let j=0;j<4;j++)poly([414+j*41,560,442+j*41,560,678+j*57,720,581+j*73,720],'#ffe8a614');
 box(0,0,640,720,lin(381,20,656,20,'#140708b8','#14070540','#0b0503c8'))
 });
}
art[4]=s=>{
 // R3 Smooth physical cloth-fold satin shading (zero blocky grid artifacts!)
 g.drawImage(cache('rod_r3',()=>{pavilion();brass(107,53,1066,19);for(let x of [159,1121]){gem(x,61,24);line(x,60,x,249,3,'#ffbf59');for(let i=-18;i<=18;i++)line(x+i*.23,240,x+i,407+11*sin(i),2,i%4?'#76000d':'#e12116');gem(x,231,15)}
 for(let x=241;x<=1040;x+=57)box(x-7,47,15,36,'#930d17',5)}),0,0);
 let silk=cache('silk_r3',()=>{
  embroidery();
  // Soft satin brocade weave overlay (smooth micro sheen instead of noisy dots)
  for(let j=0;j<540;j+=3)line(0,j,798,j,.8,'rgba(255,210,145,.04)');
 },798,540);
 fabricDraw(s,(i,j,a,b,c,d)=>{
  g.save();g.transform((b.x-a.x)/19,(b.y-a.y)/19,(d.x-a.x)/18,(d.y-a.y)/18,a.x,a.y);
  g.drawImage(silk,19*i,18*j,19,18,-.75,-.75,20.8,19.8);
  // Continuous physical fold slope from actual vertex stretching + smooth cloth wave
  const waveA=sin(i*.32+j*.09+s.t*1.65)*.55+cos(i*.18-j*.12+s.t*.9)*.35;
  const waveB=sin((i+1)*.32+j*.09+s.t*1.65)*.55+cos((i+1)*.18-j*.12+s.t*.9)*.35;
  const tilt=((b.y-a.y)-(d.x-a.x))*.016;
  const shade=z=>{const v=clamp(z+tilt,-.65,.65);return v<0?'rgba(24,2,5,'+(-v*.48)+')':'rgba(255,222,168,'+(pow(v,2.2)*.34)+')'};
  box(-.7,-.7,20.6,19.6,lin(0,0,20,0,shade(waveA),shade(waveB)));
  g.restore();
 });
 g.save();for(let j=0;j<42;j++){let a=s.p[1290+j],b=s.p[1291+j];if(hypot(a.x-b.x,a.y-b.y)<27){
  line(a.x,a.y,b.x,b.y,2.1,'#e8a86ac8');
  for(let i=0;i<4;i++){let t=i*.25,x=mix(a.x,b.x,t),y=mix(a.y,b.y,t);let v=sin(3*s.t+x*.019);line(x,y,x+6*v,y+11+5*cos(j),.9,'#8e1919b8')}
 }}g.restore();
 // Dramatic temple shafts of light crossing the silk
 g.save();g.globalCompositeOperation='screen';
 poly([120,0,340,0,690,H,420,H],lin(200,0,540,H,'#ffdf9e00','#ffd18816','#ffbd6600'));
 g.restore();
 cast(240,390,260,'#ffab412c');cast(1041,371,190,'#ffbf7126');
 edge(.52);
};
function studio(){
 field(W,H,(x,y)=>{let a=.44+fract(x*.006,y*.009)*.9,light=exp(-(((x-585)/467)**2+((y-421)/329)**2))*a;
 return [3+light*2,7+light*38,14+light*73]});
 for(let j=0;j<170;j++){let r=sin(4.241*j);let y=608+j*.67;line(65+44*r,y,1160-40*r,y,.7,j%5?'#06477533':'#8ceaff23')}
}
art[5]=s=>{
 // R3 Optical Glass Tank with Beer-Lambert Depth Absorption & Smooth Caustic Refraction Floor
 g.drawImage(cache('studio',studio),0,0);
 at(640,360,s.angle,()=>{
 let p=tiltWater(s);
 g.save();shadow(32,20,'#010514c8');box(-456,-228,912,456,'#3a7da61a',10);g.restore();
 // Rear chamfered glass walls with crisp Fresnel sheen
 for(let d of [-1,1]){let x=d*440;poly([x,-216,x-30*d,-190,x-30*d,194,x,216],lin(x,0,x-d*34,0,'#b8ffff3c','#042e482c','#d8f6ff24'));line(x-30*d,-189,x-30*d,194,1.6,'#9ed4ea66')}
 for(let y of [-191,194])line(-410,y,410,y,1.5,'#4a8eb588');
 g.save();poly(p,lin(0,-130,0,220,'#3cd4f7','#0d7bc2','#043c7a','#02214e','#044d86'));g.clip();
 // Volumetric downward refracted caustic light shafts following live wave surface slope!
 g.save();g.globalCompositeOperation='screen';
 for(let k=4;k<p.length-6;k+=16){
  const x=p[k],y=p[k+1],slope=(p[k+3]-p[k-1])*.28;
  const botX=x-slope*135+sin(x*.02+s.t)*14;
  const focus=clamp(1.25-abs(slope)*2.5,.2,1);
  poly([x-10,y,x+10,y,botX+28,216,botX-28,216],lin(x,y,botX,216,'#8ef6ff00','rgba(92,226,255,'+(.09*focus)+')','rgba(175,250,255,'+(.22*focus)+')'));
  oval(botX,206,42*focus,11,'rgba(155,248,255,'+(.22*focus)+')');
 }
 g.restore();
 // Glowing caustics shimmer pool across glass floor (replaces repetitive sine wireframes!)
 box(-440,180,880,40,lin(0,180,0,220,'#0000','rgba(44,195,248,.22)','rgba(145,245,255,.42)'));
 let r=seed(67);
 for(let j=0;j<420;j++){
  let x=r()*874-437+5*sin(s.t+j),y=212-mod(435*r()+s.t*(18+r()*46),437),R=.45+pow(r(),6)*6.5;
  circle(x,y,R,rad(x-R*.25,y-R*.2,R,'#04265a78','#0778c882','#c6fbffc8'));
  arc(x,y,R*.78,.8,'#f4ffff',-2.9,-1.35);
  if(R>3.2)circle(x-.28*R,y-.28*R,.18*R,'#ffffffdd');
 }
 g.restore();
 // 3D water surface plane + bright optical meniscus band
 let edgePts=p.slice(2,-2);
 let back=[];for(let i=0;i<edgePts.length;i+=2){let x=edgePts[i],y=edgePts[i+1];back.push(x*.986,y-13+4.2*sin(.042*x+s.t)+2.6*cos(x*.013+s.t))}
 let surf=edgePts.slice();for(let k=back.length-2;k>=0;k-=2)surf.push(back[k],back[k+1]);
 poly(surf,lin(-440,0,440,0,'#0872a8cc','#8ef8ffcc','#196a98cc','#a8ffffcc','#095b85cc'));
 poly(back,'#94ebffbb',1.4);
 poly(edgePts,'#ecffff',3.1);
 // Polished thick optical glass edges with sharp Fresnel highlights
 for(let d of [-1,1]){
  let x=d*450,y=d*222;
  box(x-8,-225,16,450,lin(x-8,0,x+8,0,'#01213d','#bfe6fa','#0d588844','#ebfbff','#01324c'),2);
  box(-455,y-6,910,12,lin(0,y-6,0,y+6,'#f2ffff','#165878','#a2d4e470','#01263a','#98e4f6'),2);
  glint(x,219,28,.19);
 }
 poly([-422,-206,-348,-206,-404,212,-422,212],'#b4ebff12');
 poly([218,-206,252,-206,76,212,28,212],'#d4fbff0c');
 });
 cast(617,642,275,'#09a4d63e');edge(.44);
};
art[6]=s=>{
 oldArt[6]({...s,rocks:[]});
 g.save();g.globalCompositeOperation='multiply';for(let [x,y] of s.rocks){
 at(x,y,2.66,()=>{for(let j=0;j<18;j++){let t=j/18;oval(8*j,0,55+12*t,45+11*t,'rgba(1,19,49,'+.11*(1-t)+')')};oval(0,0,59,54,rad(0,0,59,'#000b','#0009','#0000'))})
 }g.restore();
 for(let [x,y,vx,vy,a] of s.rocks){
 let f=clamp(hypot(vx,vy)/650,0,1);
 if(f>0){let angle=atan2(vy,vx);at(x,y,angle,()=>{for(let k=0;k<14;k++)line(-21,-27+4*k,-20-136*f*(1+.35*sin(k*33)),-27+4*k,2,'#e2f6ff51')})}
 let o=cache('disc'+a,()=>{oldArt[6]({rocks:[[76,76,0,0,a]]})},157,157);
 g.save();g.beginPath();g.arc(x,y,47,0,TAU);g.clip();g.drawImage(o,x-76,y-76);g.restore();
 at(x,y,a?-.45:.38,()=>{line(-24,-11,24,-11,1.8,'#fffafa90');glint(21,-8,9,.27)});arc(x,y,44,2,'#d2eeffb7',-1.93,.15);arc(x,y,42,1,'#283344a3',-2.02,.15)
 }edge(.52)
};
art[8]=s=>{
 oldArt[8](s);let p=ray(s);g.save();g.globalCompositeOperation='lighter';
 for(let j=2;j<p.length-2;j+=2){let x=p[j],y=p[j+1];glint(x,y,38,.29);glow(x,y,81,'#127dff47')}
 g.restore();
 for(let j=2;j<p.length;j+=2){
 let a=p[j-2],b=p[j-1],x=p[j],y=p[j+1];
 for(let k=0;k<9;k++){let t=.094*k+.11;circle(mix(a,x,t),mix(b,y,t),k%3===0?3.8:1.3,'#e0ffffb5')}
 }
 for(let [i,j,m] of s.mirrors)at(190+i*100,110+j*99,m*PI/4,()=>{for(let t of [-1,1]){
 box(52*t-4,-14,8,28,metal(0,-15,0,15),1);circle(52*t,1,3.4,'#3f2712');line(52*t-2,3,52*t+2,-1,1.6,'#bc9e61')
 }});
 for(let x of [89,1190])at(x,x===89?506:308,0,()=>{for(let j=0;j<12;j++)arc(0,0,58,3,j*PI/6,j*PI/6+.38,'#dab270')});
 edge(.41)
};
art[9]=s=>{
 // R3 Art Deco Alchemy Rack & Luminous Translucent Potion Glass (replaces noisy velvet & fingerprint swirls!)
 g.drawImage(cache('shelf_r3',()=>{
  dark('#1a1026');
  // Smooth velvet drapery folds (zero salt-and-pepper noise!)
  for(let j=-160;j<1500;j+=158)poly([j,0,j+165,0,j-40,H,j-205,H],lin(j,0,j+150,48,'#090512','#1e1435','#110b22','#24193c','#07030e'));
  for(let x of [71,1209]){brass(x-13,190,26,436);for(let y of [203,254,538,569])brass(x-23,y,46,14);gem(x,185,27,'#b5601b')}
  for(let y of [292,578,607,648])brass(30,y,1220,17);
  for(let x of [170,409,640,873,1110])at(x,650,0,()=>{for(let j=-6;j<=6;j++)at(0,0,j*.186,()=>{poly([0,-3,-5,-58,5,-58],metal(-6,-3,6,-54))})});
  at(640,220,0,()=>{for(let j=-10;j<=10;j++)at(0,0,j*.128,()=>{let l=190-abs(j)*6;poly([-3,0,-12,-l,12,-l,3,0],'#2e211b');line(-12,-l,0,0,1.8,'#e9ba66');line(-12,-l,12,-l,2.6,'#f5d787')})});
 }),0,0);
 const dyes=['','#15e89a','#f02246','#ffba18'],deep=['','#05523b','#64081a','#7d4502'],hi=['','#8affd2','#ff8fa0','#ffe88c'];
 s.jars.forEach((a,i)=>at(200+220*i,i===s.pick?53:102,0,()=>{
  if(s.pick===i)glow(0,250,195,'#ffa734a8');
  let r=seed(i*17+5);
  // Thick refractive glass body outer silhouette
  box(-78,0,156,460,lin(-78,0,78,0,'#fff5d866','#9bb8e81e','#06071888','#d8ecff32','#ffeec066'),49);
  g.save();box(-68,6,136,445,'#0b0714a6',47);g.clip();
  a.forEach((k,j)=>{
   const y=342-106*j;
   // Smooth cylindrical Beer-Lambert translucent glow (no artificial spiral lines!)
   box(-70,y,140,109,lin(-70,y,70,y,deep[k],dyes[k],hi[k],dyes[k],deep[k]));
   box(-70,y,140,109,lin(0,y,0,y+109,'rgba(255,255,255,.16)','rgba(0,0,0,0)','rgba(0,0,0,.32)'));
   glow(-12,y+52,58,hi[k]+'44');
   // Fine suspended luminous micro-bubbles
   for(let b=0;b<28;b++){
    const bx=r()*112-56,by=y+12+r()*86,br=.7+pow(r(),3)*2.8;
    circle(bx,by,br,'rgba(255,252,240,.55)');
    if(br>2)arc(bx,by,br*.85,.7,'#ffffff',-2.6,-1.1);
   }
   // Crisp curved 3D liquid meniscus surface
   oval(0,y+1,69,8.5,lin(-66,0,66,0,deep[k],hi[k],dyes[k],deep[k]));
   g.save();g.scale(1,.12);arc(0,(y+1)/.12,67,4.5,'#fffee2cc',.12,2.95);g.restore();
  });
  g.restore();
  // Crisp glass tube vertical specular reflections & calibration tick marks
  for(let [gx,gw,op] of [[-62,5,.38],[-48,9,.16],[49,4,.22],[61,3,.42]]){
   box(gx,18,gw,396,lin(0,18,0,414,'rgba(255,248,225,'+op+')','rgba(220,238,255,'+(op*.35)+')','rgba(255,244,210,'+op+')'),3);
  }
  for(let d of [-1,1]){
   const x=68*d;
   line(x,18,x,394,1.8,lin(0,18,0,394,'#ffefd6','#ffffff55','#c8d6eb66','#fff2cf'));
   for(let j=0;j<10;j++){const y=66+j*32;line(x*.78,y,x*.78-d*(j%3===0?14:7),y,1.3,'#fff6dc88')}
  }
  for(let j=0;j<4;j++)if(j>=a.length)oval(0,402-106*j,56,4.5,'#b8c2e010');
  oval(0,5,83,17,metal(-81,0,75,0));oval(0,5,75,11,'#0d0714');oval(0,9,58,3.5,'#ffdfa848');
  glint(-62,3,16,.1);cast(0,355,126,a.length?dyes[a[0]]+'2c':'#ffbf700c');
 }));
 for(let k=0;k<2;k++)brass(62,297+k*10,1161,6);
 edge(.42);
};
art[10]=s=>{
 // R3 Authentic Kaya Wood Goban & Polished Rosewood Tabletop (no flat vector daisies or harsh noise!)
 g.drawImage(cache('maple_r3',()=>{
  let r=seed(34);
  // Deep lacquered dark walnut tabletop with subtle organic wood grain
  field(W,H,(x,y)=>{
   const wv=fract(x*.004,y*.045),n=fract(x*.015,y*.14);
   const v=28+28*sin(y*.055+wv*7)+18*n;
   return [clamp(v*1.45,14,98),clamp(v*.76,8,56),clamp(v*.48,5,38)];
  });
  // Soft atmospheric shadows & lacquered Go stone bowls (Goke)
  for(let d of [-1,1])at(640+d*532,360+d*154,0,()=>{
   shadow(32,14,'#140400dc');circle(0,0,156,'#2d110b');shadow(0,0,'#0000');
   for(let i=0;i<7;i++)arc(0,0,144+i*1.9,1.5,i%2?'#c97d48':'#5c240d');
   circle(0,0,141,'#140705');
   for(let i=0;i<10;i++)stone(86*sin(i*2.4),81*cos(i*2.4),d<0?1:2);stone(0,0,d<0?1:2);
   circle(d*92,97,136,rad(d*92-62,36,220,'#8d421e','#2b0e0b','#521c08'));
   arc(d*92,97,128,1.8,'#d7a25e88');
  });
  // Kaya wood 9x9 Go board with golden vertical grain & bevel edge
  g.save();shadow(36,18,'#0a0300d8');box(274,0,732,720,'#3b1509',9);g.restore();
  box(281,2,718,716,lin(281,20,910,712,'#d9873d','#f8c673','#d68432','#e6a94f'),9);
  for(let k=0;k<950;k++){let x=291+r()*699,p=[];for(let y=2;y<718;y+=8)p.push(x+5*sin(y*.021+x*.18)+2.5*sin(x+y*.07),y);poly(p,k%3?'#75320618':'#fff3b82b',r()*1.8)}
  goban({stones:[]},'#3f1d06',()=>{});
 }),0,0);
 tatami();
 let r=seed(5671);
 s.stones.forEach((a,i)=>{
  if(!a)return;
  const x=330+(i%9)*77.5,y=50+floor(i/9)*77.5;
  stone(x,y,a,i);
  g.save();circle(x,y,34,'#0000');g.clip();
  at(x-9,y-15,-.62,()=>{for(let j=-1;j<=1;j++)for(let k=0;k<2;k++)box(7*j-5,6*k-5,5.8,4.6,a===1?'#eaf5ff3c':'#ffffff8c',1)});
  if(a===2)for(let j=0;j<13;j++)arc(x-53,y-66,60+r()*46,.9,'#c272201c',.1,1.7);
  g.restore();
 });
 edge(.52);
};
art[11]=s=>{
 oldArt[11]({...s,cells:[]});
 s.cells.forEach((n,k)=>{if(n){let x=112+(k%45)*24,y=24+floor(k/45)*24;filament(x,y,n);
 if(n===4)glow(x,y,11,'#fff9c126')}});
 g.drawImage(cache('warp',()=>{let r=seed(2107);for(let j=0;j<215;j++)line(0,3.4*j,W,3.4*j,r()*.52,'#fff1');
 for(let j=0;j<610;j++)line(j*2.27,0,j*2.27,H,.5,'#1112');
 for(let x of [67,1213])for(let j=0;j<26;j++)at(x+13*cos(j*2.3),25+26*j,PI*.32,()=>{oval(0,0,13,2.1,'#402612');oval(0,0,12,1,metal(-8,-2,7,2))});
 box(0,0,W,H,lin(0,0,W,345,'#12142c65','#fff9be07','#23124330','#9fa3fe1b','#0c0c2561'))
 }),0,0);edge(.74)
};
// Light paths through the tank. Sample the same moving water line as the area solver.
function tankLight(s,p){
 g.save();poly(p,'#001b3930');g.clip();
 let r=seed(662);
 for(let j=0;j<38;j++){
 let q=[],t=s.t*.67;
 for(let x=-439;x<=441;x+=4){
 let w=.62*x+14*j;
 let y=201-j*1.27+9*sin(1.19*j+w*.037-t)+8*cos(.31*j+.072*x+t)+4*cos(.153*x+t+j*.14);
 q.push(x,y)
 }
 poly(q,j%10===0?'#a8efff62':'#209ef035',1.5)
 }
 let pp=[];
 for(let k=2;k<p.length-4;k+=2){
 let x=p[k],y=p[k+1],a=(p[k+3]-y)*.5;
 let eff=x-119*(a-s.slope)+14*cos(x*.027+s.t);
 pp.push(eff);
 if(k%4===0){
 let f=clamp(1.8-abs(eff-pp.at(-2)),.1,1);
 g.globalAlpha=f*.116;poly([x,y,x+5,y,eff+7,216,eff-2,216],lin(x,y,eff,216,'#c5ffff00','#abecff57','#89efffd6'))
 }
 }
 g.globalAlpha=1;
 for(let j=0;j<4;j++)for(let n=0;n<49;n++){
 let y=210-mod(s.t*(42+r()*29)+r()*361,403),x=[-298,-241,149,348][j]+sin(y*.066+s.t+j)*6+(r()-.5)*(83-y*.27),R=.6+pow(r(),3)*2.8;
 arc(x,y,R,.86,'#defcffe5',-2.8,-.64);arc(x,y,R,.68,'#80deffc8',.61,1.72)
 }
 g.restore()
}
function aurora(x,y,s,theta,thickness){
 at(x,y,theta,()=>{
 let r=seed(90);
 for(let n=0;n<24;n++){
 let a=r()*TAU,rad=r()*s;circle(cos(a)*rad,sin(a)*rad,r()*thickness,'#f2f6ff83')
 }
 })
}
function etched(x,y,w,h){
 box(x,y,w,h,lin(x,y,x+w,y+h,'#705238','#1f2a38','#080f16'),6);
 box(x+1.7,y+1.7,w-3.4,h-3.4,lin(x,y,x+w,y+h,'#232c32','#172030','#0c1725'),5);
 for(let [X,Y] of [[x+9,y+9],[x+w-9,y+h-9]]){
 circle(X,Y,3.1,'#080816');circle(X,Y,2.4,metal(X-2,Y-2,X+2,Y+2));line(X-1,Y+1,X+1,Y-1,1,'#322119')
 }
}
function tatami(){
 let r=seed(902);
 for(let j=0;j<480;j++){
 let q=57+2.46*j,x=sin(j)*35;line(q+x,6,q+93+7*sin(j),718,.7,'#1b0b0729')
 }
 for(let k=0;k<4;k++){let x=68+265*k;let gradient=lin(x,0,x+143,-77,'#19090200','#160b0962','#3915075c','#230c0300');poly([x-41,-120,x+168,-120,x+602,810,x+396,810],gradient)}
}
function filament(x,y,n,z=1){
 let patch=cache('filament'+n,()=>{
 let r=seed(415*n),c=['','#0fb4ae','#f2a444','#ea4a81','#f3d5a3'][n];
 g.scale(2,2);
 for(let d of [-1,1])at(16,16,d*PI/4,()=>{
 g.lineCap='round';line(-13,1,12,1,10,'#020515c9');line(-12,0,12,0,7.85,c);
 for(let k=-3;k<=3;k++){
 let path=[];for(let j=0;j<32;j++)path.push(-12+j*.77,k+sin(.56*j+.67*k)*.85);
 poly(path,k<0?'#fff3d445':'#3415235c',.83)
 }
 for(let j=0;j<11;j++)line(-12+j*2.25,3.18,-10+j*2.25,-3.04,.65,j%2?'#14071354':'#ffecbf5c');
 line(-8,-2.6,9,-2.79,.83,'#fffff992');
 for(let j=0;j<9;j++){let u=r()*20-11;line(u,-3,u+3,-r()*6,.31,'#f5eadc89')}
 })
 },64,64);g.drawImage(patch,x-16*z,y-16*z,32*z,32*z)
}
