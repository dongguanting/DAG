'use strict';
const chalk=material(0xe4d0b2,.91),ivory=material(0xf0dfc3,.82),crease=material(0xbca585,.89);
const shade=material(0x9e876c,.93),deep=material(0x695745,.9),weave=material(0xcabb9f,.96);
const sides=[-1,1],pinch=t=>max(.0001,sin(pi*t))**.6;
group('Plinth');
base(material(0x6d6054,.72),1.545,.083,.897);
base(crease,1.513,.115,.87,.083);
base(chalk,1.45,.08,.84,.198);

group('Jacket');
const torso=[[.25,1.383,.78],[.446,1.633,.873],[.758,1.971,.958],[.961,2.045,.921],[1.146,1.997,.895],[1.372,1.774,.842],[1.556,1.255,.782],[1.778,.762,.63],[1.936,.581,.537]];
function tailor(a,y,d=0){
  let h=abs(sin(a)),fold=.016*sin(a*17+3*y)+.021*sin(11*a+sin(y*6))+.007*sin(29*a+cos(y*8));
  let r=fold*(.5+h/2)*min(1,(1.937-y)*3.8)+d;
  let collar=limit((y-1.42)/.51)**1.75;
  return [(sample(torso,y,1)+r)*sin(a),y-.325*collar*max(0,cos(a))**2,(sample(torso,y,2)+r)*cos(a)-.118];
}
spin(weave,torso,([x,y],a)=>tailor(a,y),190,64);
for(let s of sides){
  // Folded wide lapels with a pair of angled notches.
  let sections=[[.27,.09,.199,.01],[.788,.22,.545,.032],[1.04,.292,.63,.052],[1.18,.355,.535,.041],[1.203,.362,.529,.031],[1.26,.39,.807,.062],[1.435,.467,.811,.087],[1.62,.604,.92,.105],[1.813,1,1.482,.074],[1.924,1.55,1.893,-.01]];
  function lapel(t,v){
    let y=.27+1.654*v,a=mix(sample(sections,y,1),sample(sections,y,2),t);
    let d=.034+sample(sections,y,3)+.048*sin(pi*t)-.057*t**12;
    return tailor(s*a,y,d);
  }
  grid(chalk,24,130,lapel,false);
  for(let x of [0,.982])stroke(chalk,points(64,t=>lapel(x,t)),t=>.019*pinch(t),116);
  stroke(crease,points(20,v=>tailor(s*(1.06+.23*v),.56+.838*v,.003)),t=>.019*pinch(t));
  stroke(weave,points(20,v=>tailor(s*(1.09+.23*v),.57+.838*v,.009)),t=>.025*pinch(t));
}
grid(crease,126,58,(u,v)=>{
  let a=mix(-1.14,1.14,u),edge=.376+.864*v;
  let y=.265+(1.062+.413*(1-cos(a)))*v;
  return tailor(a*edge*.79,y,.01+.009*sin(a*100));
},false);
function neckline(a,v,extra=0){
  const y=1.691-.283*cos(a)+.248*v;
  const r=.04+.034*sin(pi*v)+.014*cos(a*94)+extra;
  const p=tailor(a,y,r);
  return [p[0]*(1-.06*v),p[1],p[2]];
}
grid(chalk,314,22,(u,v)=>neckline((u-.5)*1.23,v),false);
for(let v of [0,1])stroke(chalk,points(64,t=>neckline((t-.5)*1.23,v,.007)),.019,112,12);
spin(chalk,[[1.537,.558,.576,-.052],[1.728,.573,.563,-.077],[1.882,.571,.51,-.097]],([x,y,z],a)=>[x,y-.266*cos(a),z]);
group('Head');
spin(chalk,[[1.355,.63,.617,-.085],[1.629,.563,.506,-.053],[1.877,.537,.465,-.093],[2.247,.52,.496,-.116],[2.677,.597,.592,-.129]],([x,y,z],a)=>[x,y,z+.036*gaussian(x,.21)*gaussian(y-1.82,.16)*max(0,cos(a))]);
for(let s of sides){
  lock(chalk,[[s*.523,2.548,.033,.01],[s*.419,2.111,.152,.083,.04],[s*.293,1.862,.26,.076,.052],[s*.178,1.49,.47,.013,.012]]);
}
const skull=[[1.787,.005,.005,.49],[1.85,.217,.291,.445],[1.936,.347,.489,.313],[2.086,.517,.63,.192],[2.275,.663,.741,.106],[2.547,.778,.824,.059],[2.794,.866,.895,.022],[2.99,.911,.911,.014],[3.176,.897,.928,.007],[3.37,.94,.947,.008],[3.64,.945,.967,-.019],[3.886,.946,.937,-.05],[4.147,.852,.818,-.086],[4.372,.655,.663,-.086],[4.518,.438,.417,-.086],[4.604,.003,.003,-.086]];
function relief(x,y){
  let a=abs(x),s=Math.sign(x);
  const g=(u,v,w,h)=>gaussian(a-u,w)*gaussian(y-v,h);
  let d=.082*g(.53,2.856,.257,.222)-.062*g(.618,2.567,.196,.217)
        +.074*g(.32,2.708,.133,.182)-.112*g(.375,3.104+.014*s,.252,.158)
        +.105*g(.315,3.269-.096*(a-.37),.325,.121)
        -.032*g(.79,3.312,.178,.183)+.055*g(.068,3.319,.067,.154)
        +.11*g(.197,2.414,.284,.217)+.095*g(.02,2.074,.244,.123)
        -.026*g(0,2.184,.215,.057)+.05*g(.048,2.287,.206,.058);
  // Nose bridge, bulb and alar wings.
  d+=.216*g(.012,3.013,.123,.273)+.198*g(.007,2.82,.147,.222)
    +.227*g(.016,2.706,.143,.133)+.146*g(.176,2.652,.087,.103)
    +.075*g(.054,2.626,.066,.074)-.046*g(.11,2.598,.061,.04)
    -.024*g(.259,2.656,.046,.084);
  const fold=.267+.59*(2.675-y)+.035*sin(9*(2.69-y));
  d+=-.042*g(fold,2.455,.026,.227)+.049*g(fold+.056,2.462,.064,.211)
    +.019*g(.604,2.263,.115,.158)-.027*g(.363,2.264,.04,.067);
  const eyeAxis=3.139+.018*s;
  d+=.051*g(.389,eyeAxis-.157,.232,.077)
    -.024*g(.401,eyeAxis-.235+1.49*(a-.383)**2,.21,.021)
    -.017*g(.394,eyeAxis+.13-.76*(a-.35)**2,.213,.019);
  for(let j=0;j<4;j++){
    let h=3.453+.108*j+.164*a*a+.012*cos(11*x+1.6*j)+.006*sin(21*x+j);
    d+=(.006*gaussian(y-h-.025,.023)-.008*gaussian(y-h,.016))*gaussian(a,.581);
  }
  for(let j=0;j<3;j++)d-=.012*g(.668,3.102-.05*j+(a-.583)*(.36-.29*j),.11,.01);
  d-=.016*g(.082+.136*(y-3.32),3.413,.014,.104);
  d+=.012*g(.312,2.291,.126,.033)-.016*g(.376,2.29,.04,.064);
  return d;
}
function faceZ(x,y){
  let c=sqrt(max(0,1-(x/sample(skull,y,1))**2));
  return sample(skull,y,3)+sample(skull,y,2)*c+c*relief(x,y);
}
const surface=(x,y,d=0)=>[x,y,faceZ(x,y)+d];
spin(chalk,skull,([x,y,z],a)=>[x,y,z+max(0,cos(a))*relief(x,y)],384,286);
for(let s of sides){
  let p=surface(s*.135,2.632,.004);
  oval(p,[.061,.024,.029],deep,[.324,-s*.355,s*.212]);
  stroke(chalk,points(12,t=>surface(s*(.061+.156*t),2.627+.035*sin(pi*t)+.013*t,.011)),t=>.019*pinch(t));
  stroke(crease,points(25,t=>{
    let y=2.67-.51*t,x=.267+.59*(2.675-y)+.035*sin(9*(2.69-y));
    return surface(s*x,y,.006);
  }),t=>.007*pinch(t),48);
  // Folded helix, antihelix, concha and lobe.
  let ear=(x,y,z)=>[s*(.853+x+.14*(y-2.811)),y,.003+z-.1*x];
  oval(ear(.082,2.826,.004),[.203,.393,.125],chalk,[.052,0,-s*.196]);
  oval(ear(.115,2.854,.101),[.127,.295,.046],crease,[.034,0,-s*.196]);
  oval(ear(.061,2.782,.153),[.053,.087,.022],shade);
  let path=[[.059,2.592,.128],[.175,2.64,.128],[.255,2.94,.102],[.202,3.151,.079],[.049,3.168,.06],[.014,2.981,.132],[.114,2.892,.15]];
  stroke(chalk,path.map(v=>ear(...v)),t=>.046*pinch(t)**.47,48,12);
  stroke(chalk,[[.058,2.602,.144],[.164,2.788,.145],[.146,2.915,.157],[.067,3.054,.125]].map(p=>ear(...p)),t=>.036*pinch(t));
  oval(ear(.041,2.733,.154),[.047,.075,.035],chalk);
  oval(ear(.067,2.542,.082),[.093,.108,.076],chalk);
}
stroke(deep,points(32,t=>surface((t-.5)*.697,2.286+.056*(2*t-1)**2-.019*t+.007*sin(pi*3*t),.008)),t=>.013*pinch(t),48);
lock(chalk,points(16,t=>[...surface((t-.5)*.543,2.248+.032*(2*t-1)**2-.016*t,.004),.036*pinch(t),.032*pinch(t)]));

group('Eyes and eyebrows');
for(let s of sides){
  let eyeY=3.082+.015*s;
  function lids(t){
    let x=.157+.389*t,open=sin(pi*t)**.76;
    return [x,eyeY+.011*t+(.067-.008*s)*open+.009*sin(2*pi*t),eyeY+.011*t-.049*open];
  }
  function globe(x,y,d=0){
    return surface(x*s,y,.009+.08*gaussian(x-.348,.166)*gaussian(y-eyeY,.104)+d);
  }
  grid(ivory,54,20,(u,v)=>{
    let [x,a,b]=lids(u);return globe(x,mix(b,a,v));
  },false);
  for(let i of [1,2]){
    grid(chalk,65,16,(u,v)=>{
      let l=lids(u),y=l[i],x=l[0],r=i===1?.109:-.104;
      let z=globe(x,y)[2],h=y+r*v*pinch(u);
      return [x*s,h,mix(z+.012,faceZ(x*s,h)-.004,v)+.03*sin(pi*v)*pinch(u)];
    },false);
    stroke(i===1?shade:crease,points(20,t=>{
      let l=lids(t);return globe(l[0],l[i],.013);
    }),t=>.01*pinch(t));
  }
  function disc(r,d,m,off=0,h=0){
    grid(m,48,10,(u,v)=>{
      let x=.337+s*off+v*r*sin(tau*u),y=eyeY+.006+h+v*r*cos(tau*u);
      let [,upper,lower]=lids(limit((x-.157)/.389));
      return globe(x,max(lower,min(upper,y)),d+.008*(1-v*v));
    });
  }
  disc(.078,.003,shade);
  disc(.062,.009,shade);
  disc(.035,.019,deep);
  disc(.012,.03,ivory,-.014,.022);
  for(let j=0;j<13;j++){
    let b=random(),r=random();
    let path=points(11,t=>{
      let x=.088+.594*t+.03*r;
      let y=3.186+.085*sin(pi*t*.98)+.085*b+.03*t+.024*s+.014*sin(t*8+j);
      return [...surface(s*x,y,.019*pinch(t)+.015*r),.025*pinch(t),.025*pinch(t)];
    });
    lock(j%4?ivory:chalk,path,[0,0,1],26,9);
  }
}

group('Moustache');
for(let s of sides){
  let path=[[s*.016,2.535,1.087,.059,.045],[s*.138,2.474,1.063,.132,.089],[s*.318,2.424,.926,.116,.077],[s*.446,2.325,.749,.073,.052],[s*.506,2.217,.728,.003,.002]];
  lock(chalk,path,[0,0,1],30,32,undefined,.04);
  for(let j=0;j<48;j++){
    let u=j/47,r=random(),offset=.015*sin(62*u);
    let x0=.008+.19*u,x1=.031+.526*u;
    let y0=2.59-.017*u,y1=2.307+.034*sin(pi*u)-.154*u**2+.046*(r-.5);
    let knots=points(7,t=>{
      let x=mix(x0,x1,t)+.027*sin(pi*t)+offset;
      let y=mix(y0,y1,t)+.039*sin(pi*t);
      let z=faceZ(s*x,y)+.045+.138*sin(t*pi*.9)+.024*r;
      return [s*x,y,z,.021*pinch(t),.023*pinch(t)];
    });
    lock(j%6===0?chalk:ivory,knots,[0,0,1],16,8);
  }
}

group('Hair');
const hair=material(0xf1e1ca,.83);
function curl(path,w,n=3){
  lock(hair,path.map(([x,y,z,r])=>[x,y,z,w*r,w*r*.74]),[0,0,1],31,28,undefined,.066);
  for(let j=0;j<n;j++){
    let dx=random()-.5,dy=random()-.5,dz=random()-.5;
    let knots=path.map(([x,y,z,r],i)=>{
      let q=i/(path.length-1);
      return [x+dx*w*1.88+.032*sin(i+j),y+dy*w*1.65+.021*cos(i*2+j),z+dz*w*1.64+.028*sin(j-i),.014*pinch(q),.021*pinch(q)];
    });
    lock(ivory,knots,[0,0,1],25,8);
  }
}
// Nape and the crown under the windswept locks.
for(let j=0;j<32;j++){
  let a=mix(1.25,tau-1.25,j/31),f=cos(a),s=sin(a),r=random();
  curl([[.47*s,4.337,.48*f-.15,.27],[.828*s,4.071,.875*f-.154,.85],
    [.947*s,3.558,1.028*f-.12,1],[.931*s,3.088,1.05*f-.128,.95],
    [.858*s,2.795,.936*f-.116,.78],[.837*s,2.491,.805*f-.081,.55],
    [.827*s,2.173+.294*r,.718*f-.123,.01]],.144,1);
}
for(let s of sides){
  for(let j=0;j<19;j++){
    let u=j/18,r=random(),x0=.571+.219*u,z0=.577-.86*u;
    let y0=4.096-.49*u+.26*(r-.5);
    let q=1.213+.338*r+.037*s;
    let end=3.841-.933*u+.406*(random()-.5);
    let path=[[s*x0,y0,z0,.047],[s*(x0+.152),y0+.124,z0-.038,.78],
      [s*(.974+.089*r),y0+.145-.137*u,z0-.097,1],
      [s*(1.18+.121*r),end+.06+.135*sin(j),z0-.14,.77],
      [s*(q-.06),end-.032,z0-.283,.383],[s*q,end+.114*sin(j*2.1),z0-.405,.002]];
    curl(path,.08+.049*r,4);
  }
  for(let j=0;j<12;j++){
    let u=j/11,r=random(),y=3.094+.651*u;
    curl([[s*.814,y+.166,.348,.12],[s*.927,y+.236,.389,.74],
      [s*1.012,y+.217,.263,1],[s*(1.123+.174*r),y+.109,.17,.63],
      [s*(1.263+.076*r),y-.024,.023,.02]],.09,3);
  }
  for(let j=0;j<9;j++){
    let v=j/8,r=random();
    curl([[s*.799,2.972,-.381,.23],[s*1.007,2.932,-.308,.92],
      [s*(1.061+.114*r),2.673+.195*v,-.32,.927],[s*(1.168+.083*r),2.455+.282*v,-.368,.623],
      [s*(1.164+.141*r),2.418+.279*v+.091*sin(j),-.489,.001]],.078,3);
  }
  for(let j=0;j<6;j++){
    let r=random();
    curl([[s*.85,3.826,.291,.06],[s*.97,3.684,.345,.88],[s*.944,3.456,.278,1],[s*(.945+.063*r),3.234,.17,.66],[s*.864,3.068+.135*r,.173,.01]],.077,2);
  }
}
// Fine receding waves across the top, with a high, irregular part.
for(let j=0;j<19;j++){
  let u=j/18,r=random(),z=.354-u*.677,y=4.43+.133*sin(u*pi);
  curl([[-.751,y-.403,z,.017],[-.523,y-.086,z-.083,.69],
    [-.264,y+.104+.135*r,z,.79],[.032,y+.078+.137*r,z+.049,.92],
    [.342,y+.07+.087*sin(j),z+.018,.78],[.691,y-.086,z-.067,.44],
    [.962,y-.119+.14*sin(j),z-.202,.004]],.048+.028*r,3);
}
// Stray fine tufts lap over the temples and break the crown silhouette.
for(let s of sides){
  for(let j=0;j<18;j++){
    let u=j/17,n=random(),r=random();
    let x=.576+.273*u;
    let y=4.13-.418*u+.06*n;
    let ends=surface(s*(x-.12),y-.048-.149*r,.013);
    let path=[[...ends,.001],[...surface(s*(x-.047),y+.013,.025),.011],
      [s*x,y+.103,.543-.188*u,.022],[s*(x+.228),y+.219*r+.061,.467-.119*u,.029],
      [s*(x+.444),y+.266*n,.305,.022],[s*(x+.565),y+.109*n-.09,.198,.009],
      [s*(x+.578+.136*n),y-.078+.164*r,.051,.001]];
    lock(ivory,path,[0,0,1],36,8);
  }
}
for(let j=0;j<28;j++){
  let t=j/27,n=random(),r=random(),z=.523-.552*t;
  lock(hair,[[-.741,4.061+.168*n,z-.008,.001],[-.51,4.38+.206*r,z,.022],
    [-.314,4.549+.24*n,z+.007,.022],[.069,4.579+.25*r,z+.039,.016],
    [.442,4.46+.197*n,z-.061,.014],[.779,4.36+.214*n,z-.095,.001]],[0,0,1],37,8);
}
for(let p of [parts.Hair,parts.Moustache,parts['Eyes and eyebrows']]){
  for(let m of p.children)if(m.geometry.attributes.position.count<700)m.castShadow=false;
}
exhibit({angle:21,pitch:2,mid:'#564f48',edge:'#171718',ambient:.94});
