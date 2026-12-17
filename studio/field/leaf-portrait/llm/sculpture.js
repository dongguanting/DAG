'use strict';
const skin=material(0xffbe89,.65),shadowSkin=0xc47957,ink=0x191623;
const sunGold=material(0xffc21a,.42),paleGold=material(0xffda41,.42),gold=material(0xe79708,.49);
const navy=material(0x1a2033,.84),charcoal=material(0x212229,.8),tangerine=material(0xf6680d,.65);
const steel=material(0xabbac7,.33,.54),darkSteel=material(0x455569,.45,.36);
const sides=[-1,1],taper=t=>sin(pi*t)**.6;
group('Plinth');
base(material(0x121526,.35,.32),1.64,.14,1);
base(steel,1.59,.036,.966,.14);
base(navy,1.54,.12,.93,.176);
base(tangerine,1.48,.032,.9,.296);

group('Jacket');
const shoulders=[[.32,1.42,.83],[.56,1.66,.92],[.94,1.84,.89],[1.17,1.81,.82],[1.34,1.64,.77],[1.55,1.11,.68],[1.68,.74,.53],[1.8,.39,.42]];
const jacket=(a,y,d=0)=>[(sample(shoulders,y,1)+d)*sin(a),y,(sample(shoulders,y,2)+d)*cos(a)];
spin(tangerine,shoulders);
for(let s of sides){
  grid(charcoal,52,40,(u,v)=>{
    let y=.32+1.48*v;
    return jacket(s*mix(.28+(.92-v)*.22,pi,u),y,.014);
  },false);
  grid(tangerine,44,20,(u,v)=>{
    let a=mix(.82,2.18,u),top=1.18-.16*sin(pi*u);
    return jacket(s*a,mix(.32,top,v),.028);
  },false);
  for(let a of [.82,2.18])stroke(charcoal,points(12,v=>jacket(s*a,.32+v*.85,.036)),.018);
  stroke(0x292730,points(24,t=>jacket(s*(.482-.22*t),.32+1.48*t,.019)),.021);
  stroke(0x343440,points(20,t=>jacket(s*mix(.86,2.12,t),1.2-.16*sin(pi*t),.022)),.021);
  stroke(0x0e131e,points(16,v=>jacket(s*.067,.32+v*1.38,.02)),.045);
}
spin(charcoal,[[1.38,.79,.685],[1.51,.856,.76],[1.59,.844,.747],[1.97,.862,.746],[2.05,.83,.72],[2.1,.73,.62]],([x,y,z],a)=>{
  let f=1+.013*cos(a*88)*Math.min(1,(y-1.38)*8);
  return [x*f,y+.088*(1-cos(a)),z*f];
},528,30);
spin(0x0f1421,[[2.04,.803,.688],[2.09,.80,.67],[2.12,.73,.61],[2.13,.59,.54]],([x,y,z],a)=>[x,y+.088*(1-cos(a)),z]);
for(let i=0;i<32;i++){
  let y=.35+.052*i;
  oval([i%2?.016:-.016,y,y<1.47?sample(shoulders,y,2)+.039:.813-.11*(y-1.47)],[.05,.024,.026],steel,[],12);
}
oval([0,1.89,.819],[.076,.11,.055],steel);
stroke(steel,[[0,1.92,.86],[.068,1.88,.898],[.061,1.7,.932],[0,1.67,.944],[-.061,1.7,.932],[-.068,1.88,.898],[0,1.92,.86]],.019);
function spiral(x,y,z,r,surface,col,w){
  let path=points(54,t=>{
    let a=-3.5*pi*t;
    return surface(x+r*t*sin(a),y+r*t*cos(a),z);
  });
  stroke(col,path,w,78,10);
}
// Uzumaki crest on the back, with matching miniature shoulder badge.
oval([0,1,-.874],[.345,.345,.049],0xc02a29);
spiral(0,1,-.929,.246,(x,y,z)=>[x,y,z],ink,.027);
let badge=(x,y,d)=>jacket(-.83+x/1.64,y,d);
grid(0xc32a2d,64,12,(u,v)=>badge(.202*v*sin(tau*u),.933+.202*v*cos(tau*u),.058),true);
spiral(0,.933,.068,.15,badge,ink,.016);

group('Face');
spin(skin,[[1.72,.58,.5],[2.01,.52,.45],[2.53,.64,.56]]);
let skull=[[1.975,.002,.002,.52],[2.029,.225,.32,.482],[2.185,.462,.57,.32],[2.45,.754,.768,.156],[2.68,.895,.879,.067],[2.98,.952,.929,.014],[3.34,.977,.94,0],[3.82,.957,.902,0],[4.097,.829,.80,0],[4.35,.54,.53,0],[4.49,.001,.001,0]];
function relief(x,y){
  const g=(u,v,a,b)=>gaussian(abs(x)-u,a)*gaussian(y-v,b);
  return .114*g(0,2.658,.124,.109)+.078*g(0,2.815,.107,.257)+.042*g(0,3.025,.132,.19)
    +.067*g(.48,2.76,.274,.173)-.047*g(.425,3.017,.245,.154)
    +.042*g(.38,3.223,.291,.092)+.045*g(0,2.408,.303,.099)
    +.029*g(0,2.332,.204,.051)+.049*g(0,2.158,.199,.098);
}
function faceZ(x,y){
  let c=sqrt(max(0,1-(x/sample(skull,y,1))**2));
  return sample(skull,y,3)+sample(skull,y,2)*c+relief(x,y)*c;
}
spin(skin,skull,([x,y,z],a)=>[x,y,z+max(0,cos(a))*relief(x,y)],192,184);
const onFace=(x,y,d=.012)=>[x,y,faceZ(x,y)+d];
const line=(m,r,fn)=>stroke(m,points(14,fn),r,30,9);
for(let s of sides){
  oval([s*.93,2.828,.019],[.204,.342,.171],skin,[.1,0,-s*.23]);
  oval([s*.965,2.852,.141],[.124,.225,.046],shadowSkin,[.1,0,-s*.23]);
  line(skin,t=>.041*taper(t),t=>[s*(.96+.076*sin(pi*t)),2.705+.306*t,.194]);
  oval([s*.916,2.772,.183],[.063,.074,.048],skin);
  line(shadowSkin,t=>.014*taper(t),t=>onFace(s*(.053+.054*t),2.597+.009*sin(t*pi)));
  for(let j=0;j<3;j++){
    line(0x402729,t=>(.009+.01*t)*taper(t)**.8,t=>{
      let x=.322-.037*j+t*(.535-.031*j);
      return onFace(s*x,2.756-.113*j+(.117-j*.102)*t+.01*sin(pi*t),.006);
    });
  }
}
line(0x672e28,t=>.015*taper(t)**.6,t=>onFace(.585*t-.294,2.384+.052*(2*t-1)**2+.018*t+.009*sin(3*pi*t),.007));
line(0xdb8b67,t=>.009*taper(t),t=>onFace(.184*t-.092,2.322+.009*(2*t-1)**2,.008));

group('Eyes and brows');
for(let s of sides){
  function lids(t){
    let q=sin(pi*t)**.68;
    return [mix(.146,.708,t),2.956+.097*t+.119*q,2.956+.097*t-.128*q];
  }
  function gaze(x,y,d=.014){
    let z=.061*gaussian(x-.422,.207)*gaussian(y-3.004,.176);
    return onFace(s*x,y,d+z);
  }
  grid(0xfff9f1,52,20,(u,v)=>{
    let [x,top,bottom]=lids(u);
    return gaze(x,mix(bottom,top,v));
  },false);
  function disc(m,rx,ry,h,offX=0,offY=0){
    grid(m,56,10,(u,v)=>gaze(.415+offX+rx*sin(tau*u)*v,3.005+offY+ry*cos(tau*u)*v,h+.013*(1-v*v)),true);
  }
  disc(ink,.129,.128,.024);
  disc(material(0x0677ca,.27),.107,.11,.031);
  disc(0x1abdfb,.094,.071,.043,0,-.029);
  disc(0x0b1c40,.052,.076,.055,0,.008);
  disc(0xffffff,.028,.025,.073,s*-.048,.053);
  disc(0xefffff,.011,.011,.075,s*.06,-.054);
  for(let i=1;i<3;i++)line(ink,t=>(i===1?.026:.011)*taper(t)**.48,t=>{
    let l=lids(t);return gaze(l[0],l[i],.042);
  });
  line(0x9f6043,t=>.009*taper(t),t=>{let l=lids(t);return onFace(s*l[0],l[1]+.047,.016)});
  line(0xa16324,t=>.044*taper(t),t=>onFace(s*(.113+.612*t),3.147+.226*t+.034*sin(pi*t)));
  line(gold,t=>.037*taper(t),t=>onFace(s*(.116+.614*t),3.157+.226*t+.035*sin(pi*t),.03));
}
group('Hair');
oval([0,3.752,-.104],[1.032,.847,.976],gold,[],56);
// Three offset rings, each with different root angles and swept tips.
function pointLock(start,middle,end,r,a,m){
  let v=V(...middle),w=V(...end);
  let crest=v.clone().lerp(w,.56);
  crest.x-=.066*Math.sign(v.x);
  crest.z+=.037;
  let mid=crest.clone().lerp(w,.51);
  mid.y+=.027;
  mid.x-=.029*Math.sign(v.x);
  const knots=[[...start,.08,.072],[...middle,r,.81*r],[...crest.toArray(),r*.63,r*.46],[...mid.toArray(),r*.29,r*.2],[...end,.001,.001]];
  lock(m,knots,a,28,22,undefined,.018);
}
for(let row=0;row<3;row++){
  let count=[12,15,18][row];
  for(let j=0;j<count;j++){
    let a=tau*(j+.39*row)/count,f=cos(a),x=sin(a),jitter=()=>random()-.5;
    let length=[.83,1.25,1.42][row]+.27*jitter();
    let high=[4.94,4.628,4.074][row]+.34*jitter()+.15*f;
    let b=a+.28*jitter()+.128;
    let r=[.313,.31,.266][row];
    let y=[4.264,4.027,3.683][row]+.067*f+.147*max(0,f);
    let rootR=[.436,.787,.928][row];
    pointLock([x*rootR*.52,y-.24,f*rootR*.52-.119],[rootR*x,y,rootR*f-.106],
      [length*sin(b),high+.11*max(0,f),length*cos(b)-.221-.122*max(0,f)],r,[x,.32,f],j%3===0?paleGold:sunGold);
  }
}
for(let j=0;j<13;j++){
  let a=(j/12-.5)*3.46;
  let x=sin(a),z=cos(a),b=a+.13*sin(j*8.2)-.074;
  let span=1.166+.148*cos(j*7.88);
  pointLock([.73*x,3.814,.73*z-.131],[.944*x,4.009,.948*z-.071],
    [span*sin(b),4.473+.209*sin(1.953*j)+.113*z,span*cos(b)-.127],.164,[x,.37,z],j%3?paleGold:sunGold);
}
for(let j=0;j<17;j++){
  let a=mix(1.155,tau-1.155,j/16),x=sin(a),z=cos(a);
  let y=2.572+.42*abs(x)+random()*.21;
  pointLock([.67*x,3.607,.67*z-.11],[.905*x,3.28,.904*z-.074],[1.095*x,y,1.12*z-.112],.224,[x,0,z],j%3?gold:sunGold);
}
for(let s of sides){
  pointLock([s*.75,3.61,.315],[s*.903,3.278,.34],[s*.863,2.988,.435],.113,[s,0,.2],sunGold);
  pointLock([s*.58,4.105,.416],[s*.951,3.986,.282],[s*1.456,3.826,.178],.179,[0,0,1],sunGold);
}
group('Forehead protector');
const band=(a,y,r=0)=>[(1.06+r)*sin(a),y+.046*(1-cos(a)),(1.052+r)*cos(a)-.008];
grid(navy,140,42,(u,v)=>band(tau*u,3.357+.64*v,.018*sin(pi*v)+.008*cos(8*pi*v+2*sin(tau*u))),true);
for(let y of [3.363,3.981])stroke(navy,points(60,t=>band(t*tau,y,.004)),.018,128);
function plate(x,y,d=.083){return band(x/1.12,3.669+y,d)}
for(let [m,r] of [[darkSteel,.067],[steel,.089]]){
  grid(m,92,40,(u,v)=>{
    let y=(v-.5)*.487,corner=max(0,abs(y)-.174);
    let x=(2*u-1)*(.73+sqrt(max(0,.07**2-corner**2)));
    return plate(x,y,r-.022*(abs(2*u-1)**32+abs(2*v-1)**22));
  },false);
}
for(let s of sides)for(let y of [-.152,0,.152]){
  let x=s*.694;
  oval(plate(x,y,.093),[.044,.044,.018],darkSteel,[0,x/1.12,0]);
  oval(plate(x,y,.105),[.032,.032,.017],steel,[0,x/1.12,0]);
}
let mark=0x192739;
const etch=path=>stroke(mark,path.map(([x,y])=>plate(x,y,.094)),.017,max(22,path.length*2),10);
etch([[.011,.004],[.009,-.026],[-.025,-.044],[-.066,-.042],[-.097,-.014],
  [-.1,.035],[-.072,.084],[-.026,.107],[.031,.107],[.087,.076],[.119,.026],
  [.118,-.037],[.079,-.095],[.013,-.127],[-.079,-.133],[-.229,-.133],[-.157,-.024],[-.084,.067]]);
etch([[.09,.069],[.132,.116],[.178,.142],[.23,.155]]);
oval([0,3.652,-1.095],[.227,.203,.186],navy);
for(let s of sides)lock(navy,[[0,3.65,-1.105,.075,.08],[s*.225,3.452,-1.175,.116,.042],[s*.418,3.062,-1.232,.123,.034],[s*.406,2.612,-1.162,.138,.026],[s*.584,2.182+.21*s,-1.037,.079,.024],[s*.669,2.095+.21*s,-1.038,.001,.001]]);
for(let p of [parts['Eyes and brows'],parts.Face,parts['Forehead protector']]){
  p.children.forEach(m=>{if(m.geometry.attributes.position.count<900)m.castShadow=false;});
}
exhibit({angle:12,pitch:3,mid:'#536377',edge:'#111928'});
