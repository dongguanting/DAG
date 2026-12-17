'use strict';
let g=document.getElementById('v').getContext('2d',{willReadFrequently:new URLSearchParams(location.search).get('i')==='6'});
const Q=new URLSearchParams(location.search),id=Number(Q.get('i')),dag=Q.get('m')==='dag',still=Q.has('still'),$=s=>document.getElementById(s),v=$('v'),W=1280,H=720,{sin,cos,sqrt,pow,abs,floor,max,min,PI,atan2,hypot,exp}=Math,TAU=2*PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,f)=>a+(b-a)*f,mod=(a,b)=>((a%b)+b)%b,seed=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
function grad(a,...colors){colors.forEach((x,i)=>a.addColorStop(i/(colors.length-1),x));return a}
const lin=(x,y,X,Y,...cs)=>grad(g.createLinearGradient(x,y,X,Y),...cs),rad=(x,y,r,...cs)=>grad(g.createRadialGradient(x,y,0,x,y,r),...cs);
function box(x,y,w,h,c,r=0){g.fillStyle=c;if(!r)g.fillRect(x,y,w,h);else{g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}}
function oval(x,y,w,h,c,a=0){g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fillStyle=c;g.fill()}
function poly(p,c,stroke=0){g.beginPath();for(let j=0;j<p.length;j+=2)if(!j)g.moveTo(p[j],p[j+1]);else g.lineTo(p[j],p[j+1]);if(stroke){g.strokeStyle=c;g.lineWidth=stroke;g.stroke()}else{g.fillStyle=c;g.fill()}}
function line(x,y,X,Y,w,c){poly([x,y,X,Y],c,w)}
function arc(x,y,r,w,c,start=0,end=TAU){g.strokeStyle=c;g.beginPath();g.arc(x,y,r,start,end);g.lineWidth=w;g.stroke()}
function label(s,x,y,n,c='#fff',align='left',font='Arial',weight=700){g.fillStyle=c;g.font=weight+' '+n+'px '+font;g.textAlign=align;g.fillText(s,x,y)}
function at(x,y,a,f){g.save();g.translate(x,y);g.rotate(a);f();g.restore()}
function glow(x,y,r,c){oval(x,y,r,r,rad(x,y,r,c,'#00000000'))}
function glowLine(a,b,x,y,w,c){g.save();g.shadowColor=c;g.shadowBlur=w*3;line(a,b,x,y,w,c);g.restore()}
// Material plates and backgrounds are drawn from primitives, never sampled from the generated board.
function plate(w,h,fn){let can=document.createElement('canvas');can.width=w;can.height=h;let saved=g;g=can.getContext('2d');fn();g=saved;return can}
function grain(r,w,h,count,scale=1){for(let i=0;i<count;i++)box(r()*w,r()*h,r()*scale+.4,r()*scale+.4,i%2?'#fff3':'#130d0c2e')}
const direct=[],art=[],defs=[],memo=new Map(),int=Math.round;
function cache(k,fn,w=W,h=H){if(!memo.has(k))memo.set(k,plate(w,h,fn));return memo.get(k)}
function circle(x,y,r,c){oval(x,y,r,r,c)}
function sector(r1,r2,a,col,b=.014){g.beginPath();g.arc(0,0,r2,-a+b,a-b);if(r1)g.arc(0,0,r1,a-b,-a+b,true);else g.lineTo(0,0);g.closePath();g.fillStyle=col;g.fill()}
function radial(n,f,offset=-PI/2){for(let i=0;i<n;i++)at(0,0,offset+i*TAU/n,()=>f(i))}
function shadow(blur=12,y=4,color='#0008'){g.shadowBlur=blur;g.shadowOffsetY=y;g.shadowColor=color}
function stroke(p,c,w){g.lineWidth=w;g.strokeStyle=c;g.stroke(new Path2D(p))}
function shape(p,c){g.fillStyle=c;g.fill(new Path2D(p))}
function clockHands(s,draw){let [h,m,sec]=s.altered?[4,40,15]:[10,10,30];if(s.tick){let d=s.t;sec+=d;m+=floor(sec/60);h+=floor(m/60);m%=60;sec%=60}
 ;[(h+m/60)*PI/6,m*PI/30,sec*PI/30].forEach((a,j)=>at(640,360,a-PI/2,()=>draw(j,[157,225,246][j],[17,11,3][j])))}
function stagger(s){return (s.altered?1:0)+(s.altered?-1:1)*max(0,1-s.age*1.6)**2}
const schedule=['07:15 SEOUL A12','08:40 OSAKA B07','09:05 PARIS C21'];
function board(s,fn){schedule.forEach((row,j)=>[...row].forEach((c,i)=>{let next=j===1&&i>=6&&i<=10?'KYOTO'[i-6]:c;let p=c===next?1:clamp((s.age-.092*(i-6))/.31,0,1);
 fn(77+i*75+floor(i/6)*31,101+j*180,i,j,(s.altered?p>=.5:p<.5)?next:c,p)}))}
const clothW=42,clothH=30;
function fabric(){
 let p=[],links=[];for(let j=0;j<=clothH;j++)for(let i=0;i<=clothW;i++){
 let x=241+i*19,y=74+j*18,k=p.length;p.push({x,y,X:x,Y:y,pin:j===0&&i%3===0});if(i)links.push([k-1,k,19]);if(j)links.push([k-43,k,18])}
 return {p,links,original:links.length,wind:1,drag:null}
}
function cut(s,x,y){let {p}=s;s.links=s.links.filter(([a,b])=>hypot((p[a].x+p[b].x)*.5-x,(p[a].y+p[b].y)*.5-y)>25)}
function clothStep(s){
 let {p,links,t}=s;p.forEach((o,k)=>{if(o.pin)return;let x=o.x,y=o.y;o.x+=(x-o.X)*.977+s.wind*(.204+.24*sin(t*4+k%43*.24+y*.01));o.y+=(y-o.Y)*.979+.47+.128*cos(t*3+x/54);o.X=x;o.Y=y});
 for(let i=0;i<7;i++)for(let [a,b,len] of links){let u=p[a],w=p[b],x=u.x-w.x,y=u.y-w.y,d=(1-len/(sqrt(x*x+y*y)||1))*.5;
 if(!u.pin){u.x-=x*d;u.y-=y*d}if(!w.pin){w.x+=x*d;w.y+=y*d}}
}
function tiltWater(s){
 const f=x=>s.level+s.slope*x+s.swell*sin(x*.022+s.t*3),target=880*425*s.fill;
 let top=-590,bottom=590;for(let j=0;j<22;j++){s.level=(top+bottom)*.5;let area=0;for(let x=-439;x<440;x+=2)area+=2*clamp(212.5-f(x),0,425);if(area<target)bottom=s.level;else top=s.level;s.area=area}
 let p=[-440,212.5];for(let x=-440;x<=440;x+=2)p.push(x,clamp(f(x),-212.5,212.5));p.push(440,212.5);return p
}
function rink(){return {rocks:[[210,370,0,0,0],[876,318,0,0,1],[1030,442,0,0,1]],aim:null,shot:false,hits:0}}
function shooting(s,x,y){if(s.shot)return;let o=s.rocks[0];o[2]=clamp((x-o[0])*1.1,160,1280);o[3]=(y-o[1])*1.1;s.shot=true;s.aim=null}
function curl(s,d){for(let i=0;i<3;i++){let a=s.rocks[i];for(let c=0;c<2;c++){a[c]+=a[c+2]*d;a[c+2]*=exp(-.73*d);if(a[c]<48||a[c]>(c?672:1232)){a[c]=clamp(a[c],48,c?672:1232);a[c+2]*=-.66}}
 for(let j=i+1;j<3;j++){let b=s.rocks[j],x=b[0]-a[0],y=b[1]-a[1],len=hypot(x,y)||1;if(len>=96)continue;x/=len;y/=len;let z=((a[2]-b[2])*x+(a[3]-b[3])*y)*.97;if(z>0){s.hits++;a[2]-=z*x;a[3]-=z*y;b[2]+=z*x;b[3]+=z*y}
 for(let k of [0,1]){a[k]-=(96-len)*.5*(k?y:x);b[k]+=(96-len)*.5*(k?y:x)}
 }}}
function ray(s){let x=-1,y=4,dx=1,dy=0,p=[89,505],b=0;for(let n=0;n<100;n++){x+=dx;y+=dy;
 if(x===10||x<0||y<0||y>5){s.win=x===10&&y===2;p.push(clamp(190+x*100,90,1190),110+y*99);break}
 let m=s.mirrors.find(a=>x===a[0]&&y===a[1]);if(m){p.push(190+x*100,110+y*99);[dx,dy]=[dy*m[2],dx*m[2]];b++}}
 s.bends=b;return p}
function pour(s,i){if(i<0||i>=5)return;let a=s.jars[s.pick],b=s.jars[i];if(!a){if(b.length)s.pick=i;return}
 if(b!==a&&b.length<4&&(!b.length||b.at(-1)===a.at(-1))){s.history.push(s.jars.map(x=>x.slice()));let c=a.at(-1);while(a.at(-1)===c&&b.length<4)b.push(a.pop());s.moves++}s.pick=-1}
function goMove(s,n){
 if(s.stones[n]||n<0||n>80)return;
 const near=i=>[i%9?i-1:-1,i%9<8?i+1:-1,i-9,i+9].filter(j=>j>=0&&j<81),before=s.stones.slice();
 function group(k){let v=new Set([k]),lib=new Set();for(let a of v)for(let j of near(a)){if(s.stones[j]===s.stones[k])v.add(j);else if(!s.stones[j])lib.add(j)}return lib.size?[]:[...v]}
 s.stones[n]=s.turn;let gone=[];for(let j of near(n))if(s.stones[j]===3-s.turn){for(let k of group(j)){s.stones[k]=0;gone.push(k)}}
 if(group(n).length||s.previous===s.stones.join('')){s.stones=before;return}
 s.previous=before.join('');s.taken+=gone.length;s.turn=3-s.turn;s.last=n
}
function loom(){let cells=[];for(let j=0;j<29;j++)for(let i=0;i<45;i++){
 let x=abs(i-22),y=j-14,a=atan2(y,x),r=hypot(x,y);let edge=14-5*sin(a*2)+2*cos(a*4);
 cells.push(x===0&&abs(y)<10?4:y< -7&&x===-y-7?4:r<edge&&x>0&&abs(y)<12?(r>edge-1.6?2:abs(sin(a*6))<.17?4:r<6?3:1+floor(r*.27+cos(a*7))%3):0)
 }return {cells,ink:3,mirror:true}}
function stitch(s,x,y){let i=floor((x-100)/24),j=floor((y-12)/24);if(i<0||i>=45||j<0||j>=29)return;s.cells[i+45*j]=s.ink;if(s.mirror)s.cells[44-i+45*j]=s.ink}
const presets=[
 ()=>({n:8,offset:0}),()=>({}),()=>({tick:false}),()=>({n:6,gap:13}),fabric,
 ()=>({angle:0,slope:.06,w:.02,fill:.5,swell:16}),rink,()=>({drops:[[465,340,-.6],[810,385,-.71]],speed:1}),
 ()=>({mirrors:[[1,4,-1],[1,1,-1],[4,1,1],[4,5,1],[7,5,-1],[7,2,1],[2,3,1],[5,3,-1],[8,0,-1]],win:false}),
 ()=>({jars:[[1,1,2,2],[2,2,3,3],[3,3,1,1],[],[]],pick:-1,moves:0,history:[]}),
 ()=>{let stones=Array(81).fill(0);for(let i of [22,30,32,39,41,57,60,61,16,64])stones[i]=1;for(let i of [31,40,23,24,47,48,51,69,12])stones[i]=2;return {stones,turn:1,taken:0,last:-1}},loom];
function make(){let s=Object.assign({t:0,age:2,altered:false},presets[id]());if(id===4)for(let j=0;j<26;j++)clothStep(s);return s}
let s=id<12?make():null,hold=false,dirty=true;
function advance(dt){s.t+=dt;s.age+=dt;
 if(id===4)clothStep(s);
 if(id===5){s.w+=((-Math.tan(s.angle)-s.slope)*38-3.6*s.w)*dt;s.slope+=s.w*dt;s.swell*=exp(-dt*.6)}
 if(id===6)curl(s,dt);
}
function action(i=0){dirty=true;
 if(i===-1){s=make();hold=false;return}
 if(id<4&&!i){if(id===2){s.tick=false;s.t=0}if(id===0)s.offset=0;s.altered=!s.altered;s.age=0;s.n=id===0?s.altered?13:8:s.altered?9:6;return}
 switch(id){
 case 0:s.offset+=PI/s.n;break;
 case 1:s.age=0;break;
 case 2:s.tick=!s.tick;break;
 case 3:s.gap=s.gap>20?13:55;break;
 case 4:if(i)s.wind*=-1;else for(let x=395;x<847;x+=8)cut(s,x,300);break;
 case 5:if(!i)s.angle=s.angle>=0?-.32:.32;else s.fill=s.fill===.5?.7:.5;s.swell=24;break;
 case 6:if(s.shot)s=make();shooting(s,1130,i?487:296);break;
 case 7:if(!i)s.drops.push([640,315,s.t]);else s.speed=s.speed===1?.3:1;break;
 case 8:if(i)s.mirrors[2][2]*=-1;else s.mirrors[5][2]*=-1;break;
 case 9:if(i&&s.history.length){s.jars=s.history.pop();s.moves--;s.pick=-1}else if(!i){s=make();for(let [a,b] of [[0,3],[2,0],[1,2],[3,1]]){pour(s,a);pour(s,b)}}break;
 case 10:if(i)s.turn=3-s.turn;else goMove(s,49);break;
 case 11:if(!i)s.mirror=!s.mirror;else s.ink=(s.ink+1)%5;break;
 }}
let down=false;
function pointer(k,x,y){dirty=true;if(k==='down'){down=true;
 if(id<4)action(0);
 if(id===6&&!s.shot)s.aim=[x,y];
 if(id===7){s.drops.push([x,y,s.t]);s.drops=s.drops.slice(-7)}
 if(id===8){let a=s.mirrors.find(([u,w])=>hypot(190+u*100-x,110+w*99-y)<58);if(a)a[2]*=-1}
 if(id===9)pour(s,int((x-200)/220));
 if(id===10){let u=int((x-330)/77.5),w=int((y-50)/77.5);if(u>=0&&u<9&&w>=0&&w<9)goMove(s,u+w*9)}
 }
 if(!down)return;
 if(id===4)cut(s,x,y);
 if(id===5)s.angle=clamp((x-640)*.0008,-.365,.365);
 if(id===6&&s.aim)s.aim=[x,y];
 if(id===11)stitch(s,x,y);
 if(k==='up'){down=false;if(id===6)shooting(s,x,y)}
}
