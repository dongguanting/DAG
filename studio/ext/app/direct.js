const dyes=['','#0eddd1','#eb3c67','#ffad27'],thread=['','#16b8c3','#ff9450','#fc557f','#ffeaba'];
direct[0]=s=>{
 box(0,0,W,H,rad(640,360,690,'#2c6f84','#091733','#010815'));
 at(640,360,s.offset,()=>{
 for(let [r,w,c] of [[319,21,'#a7a283'],[301,7,'#f6c675'],[282,13,'#aa293d'],[259,6,'#f8ca72'],[83,8,'#bb9c55']])arc(0,0,r,w,c);
 radial(s.n,()=>{let a=PI/s.n;
 let path='M58 0 Q194 '+(-225*a)+' 255 0 Q194 '+(225*a)+' 58 0';
 shape(path,lin(65,0,255,0,'#0b58b8','#50fbff','#057998'));stroke(path,'#ead692',4);
 at(0,0,a,()=>{poly([117,0,218,-136*a,253,0,218,136*a],'#cd294e');circle(281,0,12,'#ffc359')})});
 circle(0,0,55,'#f3415a');radial(12,()=>poly([0,0,41,-8,56,0,41,8],'#ffd466'));circle(0,0,21,'#51e9e2')})
};
direct[1]=s=>{
 box(0,0,W,H,'#17191e');box(41,65,1198,588,'#07090e',18);
 board(s,(x,y,i,j,c,p)=>{box(x,y,69,154,lin(0,y,0,y+154,'#343945','#20242f'),5);
 at(x+34,y+80,0,()=>{g.scale(.83,max(.09,abs(2*p-1)));label(c,0,32,94,i>=12?'#ffbc50':'#e9eee9','center','monospace')});
 box(x,y+76,70,3,'#070910')
 })
};
direct[2]=s=>{
 box(0,0,W,H,lin(0,0,W,H,'#101729','#39516e','#060a12'));
 let col='#efbf74';circle(640,360,330,'#09111e');arc(640,360,314,21,col);circle(640,360,297,rad(540,231,470,'#265184','#0c1a32'));
 at(640,360,0,()=>radial(60,i=>line(i%5?263:226,0,281,0,i%5?2:12,col)));
 clockHands(s,(i,len,w)=>line(-31,0,len,0,w,i===2?'#fa393b':col));circle(640,360,16,col);circle(640,360,7,'#c34145')
};
direct[3]=s=>{
 box(0,0,W,H,'#f5bcc9');circle(640,360,343,'#fee');arc(640,360,317,4,'#db9b74');
 at(640,360,0,()=>radial(s.n,()=>at(s.gap,0,0,()=>{sector(0,268,PI/s.n,'#c1745b');sector(0,261,PI/s.n,'#fff4dc');arc(0,0,244,15,'#ffacae',-PI/s.n+.03,PI/s.n-.03);
 for(let k=-2;k<=2;k++)circle(211*cos(k*.11),211*sin(k*.11),16,'#fff');
 oval(159,0,43,31,rad(143,-12,48,'#ff6c70','#e01637','#9a0f34'));
 for(let i=0;i<12;i++)oval(135+i%4*14,-14+floor(i/4)*14,3,2,'#ffd386');
 for(let k of [-1,0,1])oval(195,k*11,19,7,'#2d9a4a',k*.46)
 })))
};
function fabricDraw(s,face){let set=new Set(s.links.map(([a,b])=>a*2000+b));for(let j=0;j<30;j++)for(let i=0;i<42;i++){
 let k=i+j*43,[a,b,c,d]=[k,k+1,k+44,k+43].map(k=>s.p[k]);if(!set.has(k*2000+k+1)||!set.has(k*2000+k+43)||!set.has((k+1)*2000+k+44)||!set.has((k+43)*2000+k+44))continue;
 face(i,j,a,b,c,d)
}}
direct[4]=s=>{
 box(0,0,W,H,rad(640,390,700,'#383241','#10101a'));box(183,57,920,18,'#ba9952',9);
 fabricDraw(s,(i,j,a,b,c,d)=>{let x=i-21,y=j-14;let gold=hypot(x,y)<9||i===1||i===40||j===28;
 poly([a.x,a.y,b.x,b.y,c.x,c.y,d.x,d.y],gold?'#e5b350':'hsl(350 74% '+(39+7*sin(i*.53+s.t*2))+'%)')});
 let o=s.p[14*43+21];if(Math.abs(o.y)<2000)at(o.x,o.y,0,()=>poly([-120,-50,-33,-23,0,0,62,-31,114,-22,49,-11,0,28,-48,-4],'#fff5db'))
};
direct[5]=s=>{
 box(0,0,W,H,rad(642,450,751,'#1d5986','#081531'));
 at(640,360,s.angle,()=>{box(-448,-220,896,440,'#3c84ad42',14);let p=tiltWater(s);poly(p,lin(0,-107,0,213,'#1ddfff','#095bca'));poly(p.slice(2,-2),'#aeffff',5);poly([-446,-218,-446,218,446,218,446,-218,-446,-218],'#d7fcff',8)})
};
function aim(s){if(s.aim){g.setLineDash([9,12]);line(210,370,...s.aim,6,'#192039');g.setLineDash([])}}
direct[6]=s=>{
 box(0,0,W,H,'#d6effa');for(let [r,c] of [[268,'#145ab7'],[199,'white'],[127,'#da2543'],[57,'white']])circle(913,360,r,c);
 line(0,360,W,360,2,'#547494');line(913,0,913,H,2,'#547494');line(340,0,340,H,5,'#c22f45');aim(s);
 for(let [x,y,,,a] of s.rocks){circle(x,y,48,rad(x-16,y-16,62,'#b6bec6','#404553'));circle(x,y,33,a?'#fdbe27':'#ef2337');box(x-29,y-6,58,12,'#272b31',5)}
};
function waves(s){return s.drops.map(([x,y,t])=>[x,y,((s.t-t)*s.speed*160)%810])}
direct[7]=s=>{
 box(0,0,W,H,lin(0,0,W,H,'#052b39','#1a726c','#162731'));for(let [x,y,r] of waves(s))for(let j=0;j<12;j++){let d=r+28*j;arc(x,y,d,6,'#082f3e90');arc(x,y,d+4,3,j%3?'#7af4e992':'#ffc780');arc(x,y,d+9,2,'#154256')}
};
direct[8]=s=>{
 box(0,0,W,H,'#0d1230');for(let j=0;j<6;j++)for(let i=0;i<10;i++)box(142+i*100,62+j*99,95,94,'#20294a',9);
 let p=ray(s);poly(p,'#2be9ff',7);circle(89,506,24,'#2df6ff');circle(1190,308,31,s.win?'#51ff80':'#ffbf3d');
 for(let [i,j,k] of s.mirrors)at(190+i*100,110+j*99,k*PI/4,()=>box(-56,-6,112,12,'#e5f4ff',5))
};
direct[9]=s=>{
 box(0,0,W,H,rad(640,350,760,'#413457','#120e27'));box(70,580,1140,25,'#aa793d',8);
 s.jars.forEach((a,i)=>at(200+i*220,s.pick===i?62:110,0,()=>{
 box(-78,0,156,460,'#bfd6f84a',45);a.forEach((c,k)=>box(-65,342-k*106,130,103,dyes[c],9));box(-87,0,174,22,'#d8ae73',9);box(-64,48,8,355,'#fffa',4)
 }))
};
function goban(s,c,fn){for(let i=0;i<9;i++){let x=i*77.5;line(330+x,50,330+x,670,2,c);line(330,50+x,950,50+x,2,c)}
 for(let x of [485,795])for(let y of [205,515])circle(x,y,6,c);circle(640,360,6,c);s.stones.forEach((a,i)=>{if(a)fn(330+(i%9)*77.5,50+floor(i/9)*77.5,a,i)})}
direct[10]=s=>{
 box(0,0,W,H,'#362624');box(280,0,720,720,'#dfae65');goban(s,'#7c5028',(x,y,a)=>circle(x,y,36,rad(x-14,y-15,54,...a===1?['#666','#070713']:['#fff','#cfd2cf'])))
};
direct[11]=s=>{
 box(0,0,W,H,'#172039');for(let i=0;i<46;i++)line(100+i*24,12,100+i*24,708,1,'#364262');for(let i=0;i<30;i++)line(100,12+i*24,1180,12+i*24,1,'#344363');
 s.cells.forEach((n,k)=>{if(!n)return;let x=112+(k%45)*24,y=24+floor(k/45)*24;for(let d of [-1,1])line(x-9,y-9*d,x+9,y+9*d,7,thread[n])})
};
