'use strict';
const scene=document.querySelector('#scene'),canvas=scene.querySelector('canvas');
let c=canvas.getContext('2d');
const params=new URLSearchParams(location.search);
scene.classList.toggle('render',params.get('render')==='1');
const floor=460, gapEnd=838, edge=445, topY=366;
let status,x,y,vy,arm,facing,phase,time;
const keys=new Set(),touches=new Map();
const buttons=[...document.querySelectorAll('[data-code]')];
const held=k=>keys.has(k)||[...touches.values()].includes(k);
function release(){keys.clear();touches.clear();highlight()}
function highlight(){buttons.forEach(b=>b.classList.toggle('active',held(b.dataset.code)))}
function reset(){
  release();status='ready';x=311;y=floor;vy=arm=phase=time=0;facing=1;
  draw();
}
function geometry(){
  const lampX=195+47*arm,lampY=213+116*arm;
  // Intersect the ray grazing the far top corner with the walking plane.
  const shadowEnd=edge+(edge-lampX)*(floor-topY)/(topY-lampY);
  return {lampX,lampY,shadowEnd,gapEnd};
}
function tick(dt){
  if(status==='lost'||status==='won')return;
  const walk=held('ArrowRight')-held('ArrowLeft'),lamp=held('KeyD')-held('KeyA');
  if(walk||lamp)status='playing';
  if(status==='ready')return;
  time+=dt;
  arm=Math.max(0,Math.min(1,arm+lamp*dt*1.25));
  const {shadowEnd}=geometry();
  if(walk&&vy===0){
    facing=walk;x=Math.max(285,x+walk*257*dt);phase+=dt*14;
  }
  if(vy||x>shadowEnd&&x<gapEnd){
    vy+=1500*dt;y+=vy*dt;
    if(y>900)status='lost';
  }else{
    // The courier vaults the low block automatically.
    const rise=Math.min((x-322)/48,(497-x)/50,1);
    y=floor-94*Math.sin(Math.max(0,rise)*Math.PI/2);
    if(x>=1128)status='won';
  }
}
function step(ms){
  for(let left=ms;left>0;left-=1000/120)tick(Math.min(left/1000,1/120));
  draw();
}
window.lab={step,inspect:()=>({status,x,y,...geometry()})};
buttons.forEach(b=>{
  b.onpointerdown=e=>{e.preventDefault();scene.focus();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.code);highlight()};
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{touches.delete(e.pointerId);highlight()};
});
document.querySelector('#reset').onclick=()=>{reset();scene.focus()};
onkeydown=e=>{
  if(e.code==='KeyR'){reset();return}
  if(buttons.some(b=>b.dataset.code===e.code)){
    e.preventDefault();if(!e.repeat)keys.add(e.code);highlight();
  }
};
onkeyup=e=>{keys.delete(e.code);highlight()};
onblur=release;
scene.onpointerdown=e=>{if(e.target===canvas)scene.focus()};

function stops(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
const grad=(a,b,d,e,...colors)=>stops(c.createLinearGradient(a,b,d,e),colors);
const horiz=(a,b,...colors)=>grad(a,0,b,0,...colors);
const vert=(a,b,...colors)=>grad(0,a,0,b,...colors);
function path(d,color,w=0){
  const p=new Path2D(d);
  if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke(p)}
  else{c.fillStyle=color;c.fill(p)}
  return p;
}
function oval(a,b,r,s,col,angle=0){
  c.beginPath();c.ellipse(a,b,r,s,angle,0,Math.PI*2);c.fillStyle=col;c.fill()
}
function glow(a,b,r,s,...colors){
  c.save();c.translate(a,b);c.scale(r,s);
  oval(0,0,1,1,stops(c.createRadialGradient(0,0,0,0,0,1),colors));c.restore()
}
function rect(a,b,w,h,col){c.fillStyle=col;c.fillRect(a,b,w,h)}
function layer(){
  const el=document.createElement('canvas');el.width=1280;el.height=736;return el
}
const background=layer(),texture=layer();
let seed=721;
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
function plaster(){
  c=texture.getContext('2d');
  for(const scale of [64,27,12,5,2,1]){
    const small=layer();small.width=Math.ceil(1280/scale);small.height=Math.ceil(736/scale);
    const ctx=small.getContext('2d'),img=ctx.createImageData(small.width,small.height);
    for(let i=0;i<img.data.length;i+=4){
      const tone=random()*255;
      img.data.set([tone,tone,tone,255],i);
    }
    ctx.putImageData(img,0,0);c.globalAlpha=scale===64?1:.27;c.drawImage(small,0,0,1280,736)
  }
  for(let i=0;i<3600;i++){
    const a=random()*1280,b=random()*736,r=random()**4*6;
    oval(a,b+1,r,.6,'#ffffff',-.52);oval(a,b,r,.8,'#111111',-.52)
  }
}
function grain(alpha){
  c.save();c.globalCompositeOperation='overlay';c.globalAlpha=alpha;c.drawImage(texture,0,0);c.restore()
}
function set(){
  plaster();c=background.getContext('2d');
  rect(0,0,1280,736,vert(0,736,'#181838','#212044','#0c0d29'));
  glow(390,213,595,460,'#48436466','#29244300');grain(.09);
  c.save();
  const rock='M0 0H188L199 423H492L462 736H0ZM1280 0H1080L1069 423H816L842 736H1280Z';
  c.clip(new Path2D(rock));
  rect(0,0,1280,736,horiz(0,1280,'#201c35','#45364a','#1a182d','#181629','#5b4142','#b78364'));
  path('M58 0H188L199 423L65 509Z',horiz(58,199,'#34263a','#554151','#34293c'));
  path('M1080 0H1255L1249 508L1069 423Z',horiz(1069,1255,'#835d53','#ca9771','#94695a'));
  path('M58 509L199 423H492L427 509Z',vert(423,509,'#513d48','#987263','#564657'));
  path('M816 423H1069L1249 508H872Z',vert(423,508,'#775652','#ab7e65','#82615c'));
  path('M427 509L492 423V736H422Z',horiz(426,492,'#211a32','#0d0b21'));
  path('M816 423L872 508V736H816Z',horiz(816,872,'#78504b','#cc9872'));
  path('M0 510L427 508L424 736H0ZM872 508H1280V736H868Z',vert(509,736,'#31263c','#17152d','#100f21'));
  path('M58 509H427L492 423M817 424L872 508H1249','#ffdfaf55',2);
  glow(1120,415,330,195,'#ffd38499','#ff994400');
  path('M1090 433L878 508H1129L1190 468Z',grad(1138,448,994,511,'#fff5b8','#fabb6366'));
  // Layered plaster arch, deep jamb and recessed luminous threshold.
  path('M1092 436L1096 185C1097 57 1202 82 1207 196L1203 482Z','#492c34');
  path('M1087 434L1090 181C1094 70 1197 86 1199 195L1195 478L1176 471L1178 193C1174 116 1116 122 1114 187L1110 444Z',horiz(1087,1199,'#f0c487','#ffdf9f','#c48657','#faca86'));
  path('M1109 444L1113 187C1114 118 1177 117 1179 193L1176 471Z',horiz(1109,1179,'#84512e','#ffab4b','#ffed97'));
  path('M1127 450L1130 192C1130 139 1178 132 1179 193L1176 471Z',vert(155,472,'#ffb544','#ffde72','#fffaca'));
  grain(.26);c.restore();
  glow(1150,331,159,279,'#fff7aa70','#ff992600');
  glow(1154,453,132,42,'#fffcbdbe','#ffbc4100');
  c=canvas.getContext('2d');c.lineCap='round';c.lineJoin='round';
}
const copper=['#431925','#aa4830','#ffbc78','#b95734','#71292b','#371727'];
function lamp(a,b){
  glow(149,457,115,16,'#100921','#13092000');
  oval(148,455,65,11,horiz(83,213,...copper));
  path('M84 454Q96 443 130 439L133 424H161L166 439Q200 445 212 454Q147 465 84 454',horiz(84,212,...copper));
  oval(147,425,17,5,'#ffa764');
  const px=77-20*arm,py=268+16*arm;
  const angle=Math.atan2(428-b,422-a);
  const hx=a-60*Math.cos(angle),hy=b-60*Math.sin(angle);
  function rod(x1,y1,x2,y2){
    c.save();c.translate(x1,y1);c.rotate(Math.atan2(y2-y1,x2-x1));
    rect(0,-8,Math.hypot(x2-x1,y2-y1),16,vert(-8,8,...copper));c.restore()
  }
  rod(147,425,px,py);rod(px,py,hx,hy);
  oval(px,py,22,21,grad(px-13,py-17,px+8,py+16,...copper));
  oval(px,py,8,8,vert(py-8,py+8,'#fff1b3','#a74f2d','#5d2522'));
  c.save();c.translate(a,b);c.rotate(angle);
  path('M-58 -17H-87Q-98 0 -87 17H-58Z',vert(-17,17,...copper));
  path('M0 -56Q-57 -53 -65 -17L-65 17Q-57 53 0 56Z',vert(-57,57,'#763231','#d7744c','#ffbc85','#c86c53','#863331','#51192a','#af4c28'));
  oval(0,0,15,56,'#743022');oval(1,0,13,54,'#fff7bb');oval(4,0,11,45,'#fffff1');c.restore();
  glow(a,b,110,110,'#fff8ac78','#ffa64000')
}
function light(a,b,end){
  c.save();c.clip(new Path2D('M58 509L199 423H492L427 509Z'));
  oval(412,464,182,69,horiz(230,492,'#e9aa64','#fff8c4','#ffca6e'),.09);grain(.14);c.restore();
  c.save();c.globalCompositeOperation='lighter';
  path('M'+(a+26)+' '+(b-45)+'L459 365L432 506L230 458L'+(a-24)+' '+(b+41)+'Z',grad(a,b,436,467,'#ffb55038','#ffb54e19','#ffdc7704'));
  c.restore();
  path('M410 447L'+(end+8)+' 447L'+(end-8)+' 473H410Z','#050412');
  path('M411 448H'+(end+7),'#787093',1.6);
  if(end<gapEnd)path('M'+(end+7)+' 448l-15 24','#998eca',2);
  glow(398,471,77,10,'#1f0f18b5','#12082000');
  c.save();c.clip(new Path2D('M363 472L361 379L378 364H458L456 450L439 473Z'));
  rect(360,364,100,110,grad(361,390,443,470,'#ba8057','#846053','#503844'));
  path('M361 379L378 364H458L439 381Z','#fff0ae');
  path('M439 381L458 364V453L439 475Z',horiz(439,458,'#34243a','#19172c'));
  path('M364 473L362 380L438 381','#ffd98b',3);grain(.29);c.restore()
}
function courier(){
  const walking=(held('ArrowLeft')||held('ArrowRight'))&&status==='playing';
  const stride=vy?0.6:walking?Math.sin(phase):.32;
  if(!vy)glow(x,y,49,7,'#140c22dd','#140c2200');
  c.save();c.translate(x,y-(walking?Math.abs(stride)*4:0));c.scale(facing,1);
  if(vy)c.rotate(.31);
  const white=vert(-102,-49,'#fffdf4','#fff2bf','#eca458');
  for(const sign of [-1,1]){
    c.save();c.translate(0,-54);c.rotate(sign*stride*.65);
    path('M-10 -4L-9 42L8 42L12 7Z',horiz(-11,11,'#141533','#384687','#1c2243'));
    path('M-10 40H7Q26 44 20 54H-10Z','#181323');
    path('M-9 51H19','#df8750',3);c.restore();
  }
  path('M-14 -100Q-28 -83 -21 -54Q0 -48 19 -55L17 -93Z',white);
  path('M-21 -55Q-4 -51 18 -56','#b85422',5);
  path('M-16 -96L16 -59','#904428',6);
  path('M-22 -88L-39 -86L-37 -54L-18 -52Z',vert(-88,-52,'#fed056','#f37b16','#c44013'));
  path('M-38 -84L-22 -84L-23 -71L-38 -73Z','#ffb22c');
  path('M-31 -73h3','#fff3af',5);
  path('M-14 -108L-46 -99L-36 -95L-43 -88L-12 -99Z','#ed4422');
  oval(-1,-119,24,26,vert(-145,-96,'#d55b29','#ffbc65','#ffdc8c'));
  oval(18,-116,8,6,'#ffd081');
  oval(12,-121,3,5,'#251633');
  path('M9 -109q5 3 10 -1','#843623',2);
  path('M-25 -129L-19 -109L-10 -106L-8 -121L1 -128Z','#773429');
  oval(-10,-115,6,7,'#ffbf69');
  path('M-27 -126Q-28 -156 -4 -156Q19 -157 23 -132L34 -130Q38 -123 -29 -123Z',horiz(-29,29,'#777bb3','#fff','#fffdea','#f3ca87'));
  path('M-28 -127Q-3 -125 31 -129','#fffde8',4);
  path('M-20 -103Q-2 -96 14 -100','#ff5824',9);
  c.save();c.translate(-12,-87);c.rotate(vy?2.3:stride*.85);
  path('M0 0L-9 15L3 24','#a96247',19);
  path('M0 -1L-9 14L3 23',white,16);
  oval(6,24,8,8,'#ffa648');c.restore();
  c.restore()
}
function draw(){
  const {lampX,lampY,shadowEnd}=geometry();
  c.drawImage(background,0,0);
  light(lampX,lampY,shadowEnd);lamp(lampX,lampY);
  for(let i=0;i<50;i++){
    const u=(i*.618+time*.014)%1,v=(i*.387+time*.04)%1;
    oval(lampX+u*207,lampY+(443-lampY)*(.33*u+.67*v),i%3*.57,i%3*.57,'#fff1b36e');
  }
  courier();
  if(status==='won')glow(1145,386,172,206,'#fffec1af','#ffca3600');
  const label=status==='won'?'Delivered!':status==='lost'?'Fell into the gap · Reset to retry':'';
  const out=scene.querySelector('output');if(out.textContent!==label)out.textContent=label;
}
set();reset();
let last=performance.now();
function animate(now){
  step(Math.min(60,now-last));last=now;requestAnimationFrame(animate);
}
if(params.get('manual')!=='1')requestAnimationFrame(animate);
