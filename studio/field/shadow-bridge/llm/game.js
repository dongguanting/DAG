'use strict';
const params = new URLSearchParams(location.search);
if (params.get('render') === '1') document.body.classList.add('render');
const scene = document.querySelector('#scene'), canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d'), message = document.querySelector('output');
const buttons = [...document.querySelectorAll('[data-code]')];
const keys = new Set(), touches = new Map();
const gapEnd = 935, floor = 500, blockTop = 346, edge = 518;
let x, y, speedY, status, travel, lampX, lampY, shadowEnd, time, stride;
function project() {
  lampX = 310 + 55 * travel;
  lampY = 163 + 129 * travel;
  // Intersect the ray through the block's upper right corner with the tabletop.
  shadowEnd = edge + (edge - lampX) * (floor - blockTop) / (blockTop - lampY);
}
function clearInput() {
  keys.clear(); touches.clear();
  buttons.forEach(b => b.classList.remove('on'));
}
function reset() {
  clearInput();
  x = 333; y = floor; speedY = travel = time = stride = 0;
  status = 'ready'; message.value = '';
  project(); draw(); scene.focus({preventScroll:true});
}
const pressed = code => Number(keys.has(code) || [...touches.values()].includes(code));
function tick(dt) {
  if (status === 'lost' || status === 'won') return;
  const aim = pressed('KeyD') - pressed('KeyA');
  const walk = pressed('ArrowRight') - pressed('ArrowLeft');
  if (aim || walk) status = 'playing';
  time += dt;
  travel = Math.max(0, Math.min(1, travel + aim * dt));
  project();
  const previousX = x;
  if (speedY === 0) {
    x = Math.max(196, x + walk * 250 * dt);
    stride = walk ? stride + dt * 17 : 0;
  }
  if (speedY || (shadowEnd < gapEnd && Math.max(previousX,x) > shadowEnd && Math.min(previousX,x) < gapEnd)) {
    speedY += 1700 * dt;
    y += speedY * dt;
    if (y > 810) {
      status = 'lost'; message.value = 'Fell through · Reset to retry';
    }
  } else if (x >= 1100) {
    x = 1100; stride = 0; status = 'won'; message.value = 'Delivered!';
  }
}
function step(ms) {
  for (let left = ms; left > 0; left -= 1000/120) tick(Math.min(left/1000,1/120));
  draw();
}
window.lab = {step, inspect:() => ({status,x,y,lampX,shadowEnd,gapEnd})};
window.addEventListener('keydown', e => {
  if (e.code === 'KeyR') return reset();
  if (buttons.some(b => e.code === b.dataset.code)) {
    e.preventDefault(); keys.add(e.code);
  }
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', clearInput);
scene.onpointerdown = () => scene.focus();
for (const b of buttons) {
  b.onpointerdown = e => {
    e.preventDefault(); scene.focus(); b.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,b.dataset.code); b.classList.add('on');
  };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => {
    touches.delete(e.pointerId); if (!pressed(b.dataset.code)) b.classList.remove('on');
  };
  b.oncontextmenu = e => e.preventDefault();
}
document.querySelector('#reset').onclick = reset;

// Scene primitives, all in tabletop coordinates.
const tau = Math.PI*2;
function tint(g,colors) {
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c)); return g;
}
const vertical = (a,b,...colors) => tint(ctx.createLinearGradient(0,a,0,b),colors);
const across = (a,b,...colors) => tint(ctx.createLinearGradient(a,0,b,0),colors);
function rect(c,x,y,w,h,r=0) {
  ctx.fillStyle=c;
  if (!r) ctx.fillRect(x,y,w,h);
  else {ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
}
function dot(c,x,y,r) {
  ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
}
function glow(c,x,y,r) {
  dot(tint(ctx.createRadialGradient(x,y,0,x,y,r),[c,c.slice(0,7)+'00']),x,y,r);
}
function path(c,...p) {
  ctx.beginPath();ctx.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2) ctx.lineTo(p[i],p[i+1]);
  ctx.closePath();ctx.fillStyle=c;ctx.fill();
}
function line(c,width,...p) {
  ctx.beginPath();ctx.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2) ctx.lineTo(p[i],p[i+1]);
  ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke();
}
let seed=723;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const motes = Array.from({length:165},()=>[rand()*1280,rand()*650,rand()*1.7]);
const bg = document.createElement('canvas');
bg.width=1280;bg.height=736;
function room(){
  rect(vertical(0,736,'#101031','#343775','#605caa','#141438'),0,0,1280,736);
  // A moonlit window behind the desk.
  rect('#17193f',617,-30,605,415,14);
  rect(vertical(0,353,'#212451','#505ea2','#a49cdf'),632,0,575,353);
  for(let i=0;i<105;i++)dot('#d9e2ff99',633+rand()*572,rand()*310,rand()*1.5);
  glow('#bfcfff55',990,119,148);
  dot('#d2e6ff',990,119,42);
  for(let layer=0;layer<2;layer++){
    for(let X=633;X<1175;){
      let w=25+rand()*46,h=25+rand()*110-layer*20;
      rect(layer?'#353c78':'#545d9b',X,353-h,w,h);
      for(let j=0;j<12;j++)rect('#ffdfac66',X+rand()*(w-4),355-h+rand()*(h-7),3,4);
      X+=w;
    }
  }
  for(let X of [780,1058])rect('#1b204b',X,0,16,355);
  rect('#1b204b',630,193,582,13);
  rect('#22234f',596,353,649,24,5);
  rect('#656bab',597,353,646,4);
  // Book spines on the far side of the table.
  for(let X=-25;X<580;X+=57){
    const Y=145+rand()*239;
    rect(rand()>.5?'#22244d':'#1c1d44',X,Y,54,500-Y,5);
    rect('#393966',X+2,Y+19,50,5);
    rect('#393966',X+2,Y+30,50,2);
  }
  rect(vertical(315,740,'#21204800','#212048bb','#0c0a25'),0,315,1280,425);
  for(let i=0;i<41000;i++)rect('#ededff0a',rand()*1280,rand()*736,1.5,1.5);
  bg.getContext('2d').drawImage(canvas,0,0);
}
function light(){
  const c=tint(ctx.createRadialGradient(lampX,lampY,0,lampX,lampY,735),
    ['#fffee9','#ffd363eb','#ff9a3766','#ff8c1b00']);
  path(c,lampX,lampY,1130,lampY+205-95*travel,1130,floor,shadowEnd,floor,edge,blockTop,415,blockTop,415,floor,185,floor);
  glow('#ffb13963',lampX,lampY,263);
}
function lamp(){
  const a=.81-.28*travel;
  const X=lampX-85*Math.cos(a), Y=lampY-85*Math.sin(a);
  // Elbow of two equal-length links.
  const dx=X-127,dy=Y-473,k=Math.sqrt(220**2/(dx*dx+dy*dy)-.25);
  const u=127+dx/2+dy*k,v=473+dy/2-dx*k;
  ctx.beginPath();ctx.moveTo(0,496);ctx.bezierCurveTo(150,444,u-73,v+41,u,v);
  ctx.strokeStyle='#101028';ctx.lineWidth=6;ctx.stroke();
  for(let [p,q,r,s] of [[127,473,u,v],[u,v,X,Y]]){
    const m=(s-q)/220,n=(p-r)/220;
    for(let d of [-10,10]){
      line('#12112b',12,p+d*m,q+d*n,r+d*m,s+d*n);
      line('#72719b',3,p+d*m+3,q+d*n-2,r+d*m+3,s+d*n-2);
    }
  }
  for(let [p,q] of [[127,473],[u,v],[X,Y]]){
    dot('#101029',p,q,23);dot('#565779',p,q,17);dot('#181935',p,q+2,15);
    dot('#ea8b45',p,q,7);dot('#ffdd88',p,q,4);
  }
  rect('#100f2b',38,482,179,18,8);rect('#bd542d',63,472,130,16,7);
  rect('#ffaf4c',66,472,124,4,3);
  ctx.save();ctx.translate(lampX,lampY);ctx.rotate(a);
  rect('#b44321',-113,-22,55,44,9);
  for(let i=0;i<3;i++)rect('#4f2430',-102+i*8,-19,4,14,2);
  glow('#ffcf61',0,0,104);dot('#ffffe1',-2,0,26);
  path(vertical(-65,65,'#ffe394','#ff9625','#dc4620','#75202a'),-87,-29,-5,-68,-5,68,-87,29);
  rect('#fff2a1',-10,-69,11,138,5);
  rect('#ec6120',-16,-69,8,138,4);
  ctx.restore();
}
function table(a,b){
  const w=b-a;
  rect(vertical(500,740,'#251329','#211932','#0d0c26'),a,500,w,240);
  rect(vertical(500,545,'#ed9253','#974137','#4e2332'),a,500,w,45);
  rect('#ffdd85',a,500,w,5);
  rect('#361728',a,535,w,4);
  rect('#0c0a20',a,546,w,13);
  rect('#542c3b',a+22,563,w-44,172,6);
  rect(vertical(570,730,'#120f28','#221833'),a+27,568,w-54,165,5);
  for(let i=0;i<5;i++)rect('#6f333960',a+15+i*6,512+i*4,w*.53-i*23,2,1);
  for(let X of [a+15,b-15]){
    dot('#32152b',X,521,6);dot('#e38c56',X,520,4);
  }
}
function door(){
  glow('#ffa0398c',1100,416,206);
  function arch(r,c){
    dot(c,1100,395,r);rect(c,1100-r,394,r*2,106);
  }
  arch(76,'#14112b');arch(69,'#af5437');arch(64,'#ffcb65');
  arch(58,'#5d2b31');arch(49,'#ffad33');
  arch(44,vertical(348,500,'#ffa434','#ffdc62','#ffffda'));
  for(let X of [1032,1168]){
    rect('#361731',X-14,474,28,26,3);rect('#ffa442',X-14,474,28,4);
    rect('#ef8645',X-14,393,28,7,2);
  }
  glow('#ffde5999',1100,475,110);
  path('#fffdd1',1100,372,1104,385,1115,390,1104,394,1100,409,1096,394,1085,390,1096,385);
  rect(across(935,1100,'#ffaf1f00','#fff8a6'),935,498,175,8);
}
function bridge(){
  const end=Math.min(shadowEnd,gapEnd),w=end-edge;
  rect('#08071a',edge,500,w,21);
  rect('#443873',edge,519,w,2);
  rect('#a099ea',edge,499,w,2);
  if(end<gapEnd) {
    glow('#ae97ff99',end,504,25);
    rect('#d0c6ff',end-3,499,3,20);
  } else {
    glow('#ffca4fbb',gapEnd,502,50);
    rect('#ffc869',edge,499,w,3);
  }
  rect('#100d24',415,346,103,154);
  rect(vertical(346,500,'#ffc765','#ac4729'),415,346,14,154);
  rect('#fff2a5',415,346,103,4);
  rect('#f69741',429,350,3,150);
  rect('#31213a',442,360,64,129,2);
  rect('#18122b',444,362,60,125);
}
function courier(){
  ctx.save();ctx.translate(x,y);
  glow('#ffca4188',0,-34,65);
  for(let i of [-1,1]){
    let s=i*Math.sin(stride);
    line('#13132b',10,i*6,-23,i*8+s*9,-6-Math.max(0,s*7));
    rect('#ffd342',i*8+s*9-6,-9-Math.max(0,s*7),15,9,4);
  }
  ctx.translate(0,-Math.abs(Math.sin(stride))*3);
  path('#ff4125',-9,-39,-58,-49,-47,-39,-56,-33,-12,-31);
  rect('#552436',-30,-38,22,22,4);rect('#ff9231',-29,-37,19,17,3);
  rect('#fff2af',-22,-37,5,17);
  rect('#ffbd20',-14,-42,30,25,8);
  rect('#fb3920',-16,-43,34,9,4);
  rect('#fffcd7',-19,-75,43,34,14);
  rect('#14142b',-6,-68,32,22,9);
  for(let X of [5,18])rect('#74fbff',X,-62,4,9,2);
  rect('#ff991c',-21,-62,11,15,5);
  line('#ff9023',10,-7,-31,-13,-24);dot('#fffac6',-14,-23,5);
  ctx.restore();
}
function draw(){
  ctx.drawImage(bg,0,0);
  light();table(-22,edge);table(gapEnd,1305);door();bridge();lamp();
  for(let [p,q,r] of motes)dot(p<800?'#ffe69999':'#b6c3fa77',p,q+7*Math.sin(time+p),r);
  courier();
  if(status==='won')for(let i=0;i<36;i++){
    const a=i*2.4,r=52+i*2;
    dot('#fffaae',1100+r*Math.cos(a),426+r*Math.sin(a),2+i%3);
  }
}
room();reset();
if(params.get('manual')!=='1'){
  let last=performance.now();
  function frame(now){
    step(Math.min(now-last,60)); last=now;requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
