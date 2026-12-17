// Original procedural surface studies. Generated images never enter the program canvases.
const metal=(x,y,X,Y)=>lin(x,y,X,Y,'#3a1c10','#f7b969','#fff8bb','#975622','#4b240d','#f4b15b','#ffeaad','#8d5428');
function gem(x,y,r,col='#b71c09'){circle(x,y,r+3,metal(x-r,y-r,x+r,y+r));circle(x,y,r,rad(x-2,y-3,r*1.5,'#fff2cd',col,'#1b0602'));circle(x-r*.35,y-r*.4,r*.16,'#fff')}
function brass(x,y,w,h){box(x,y,w,h,metal(x,y,x+(w>h?0:w),y+(w>h?h:0)),min(5,w/4,h/4))}
function dark(s){box(0,0,W,H,rad(620,366,760,s,'#06060c'))}
function flakes(r,n,w,h,c){for(let i=0;i<n;i++)circle(w*r(),h*r(),r()*1.7,c)}
function traced(p,fill,o='#46240b',w=1.4){shape(p,fill);stroke(p,o,w)}
function flower(x,y,size,c='#ffe0a6',n=5){
 at(x,y,0,()=>{radial(n,()=>{oval(size*.61,0,size*.58,size*.36,lin(0,0,size,-3,'#9c5334',c));line(0,0,size*.93,0,.85,'#ffd885')});circle(0,0,size*.21,'#ffba38')})}
art[0]=s=>{
 let bg=cache('aisle',galleryStone); g.drawImage(bg,0,0);
 let rosette=cache('rose'+s.n,()=>at(360,360,0,()=>{
 const r=seed(101),n=s.n,trim=metal(-265,-172,212,243);
 circle(0,0,351,'#140c07');
 for(let [a,b] of [[346,6],[336,9],[324,3],[303,3],[297,3]])arc(0,0,a,b,trim);
 radial(132,j=>{gem(313,0,j%3?3:6,j%3?'#d77b1f':'#921609');line(328,0,333,0,1,'#ffcf89')});
 radial(n,()=>{
 g.scale(1,8/n);
 let leaf='M 43 0 C 98 -15 184 -94 241 -69 Q 284 -56 298 0 Q 284 56 241 69 C 184 94 98 15 43 0Z';
 stroke(leaf,'#2c1607',22);stroke(leaf,metal(0,-82,0,82),14);stroke(leaf,'#070d0d',7);
 shape(leaf,rad(192,-7,122,'#c1ffff','#32dadb','#00758f','#071432'));g.save();g.clip(new Path2D(leaf));
 for(let j=0;j<750;j++){let x=72+r()*240,y=r()*150-75;poly([x,y,x+r()*18,y-6,x+6,y+11],j%2?'#ffe5be22':'#03093424')}
 for(let d of [-1,1])at(0,0,0,()=>{g.scale(1,d);
 for(let i=0;i<7;i++)at(90+i*24,0,0,()=>{g.scale(.71,.4+.52*sin((i+.2)*PI/7));
 let q='M 0 0 Q 43 -11 58 -69 Q 29 -65 19 -40 Q 12 -6 0 0';traced(q,'#00ffe823','#132935',2);stroke('M 21 -17 Q 27 -45 43 -48','#312912',1.5);at(43,-47,0,()=>flower(0,0,4,'#ffd04a',4));arc(33,-29,8,1.4,'#2f2932')});
 arc(248,31,30,3,'#180f0a');arc(248,31,27,1,'#fef7cc');flower(249,32,15,'#55faeb',7)
 });
 line(63,0,292,0,2.5,'#1e1a13');for(let i=0;i<7;i++)gem(94+24*i,0,3,'#0096ac');
 flower(261,0,21,'#54efff',6);g.restore();
 });
 radial(n,()=>{let z=8/n;g.scale(1,z);
 for(let [x,R] of [[196,13],[253,32],[287,11]]){radial(4,()=>{},0);at(x,0,PI/4,()=>{radial(4,()=>{oval(R*.6,0,R*.58,R*.43,rad(R*.5,1,R,'#ff5438','#a3060a','#360408'));arc(R*.64,0,R*.43,1.3,'#e8b475');flower(R*.64,0,R*.31,'#ffd775',4)});gem(0,0,R*.19)})}
 for(let d of [-1,1])flower(280,d*56,12,'#f4b643')},-PI/2+PI/n);
 circle(0,0,72,'#501809');arc(0,0,71,8,trim);arc(0,0,61,3,trim);radial(8,()=>{gem(45,0,12);flower(47,0,8)});flower(0,0,31,'#fff5cb',8);gem(0,0,10,'#11bfd0');
 }),720,720);
 at(640,360,s.offset,()=>{g.drawImage(rosette,-360,-360)});
 g.globalCompositeOperation='screen';glow(543,266,203,'#03d3d937');glow(736,441,267,'#ff992018');
};
art[1]=s=>{
 let base=cache('flaps',()=>{let r=seed(9);box(0,0,W,H,lin(0,0,W,H,'#413b33','#151318','#2e2a24'));grain(r,W,H,54000,.7);
 for(let k=0;k<3;k++){box(35,86+k*180,1210,172,'#0b0806',8);line(47,259+k*180,1229,259+k*180,2,'#a78459')}
 for(let i=0;i<180;i++){let x=r()*W,y=r()*H;line(x,y,x+56*r(),y-12*r(),.7,'#eda5504f')}
 for(let x of [37,1242])for(let y of [38,683]){gem(x,y,14,'#38291d');at(x,y,r()*3,()=>line(-9,0,9,0,4,'#160e07'))}
 });g.drawImage(base,0,0);
 board(s,(x,y,i,j,c,p)=>{
 x=57+i*75+floor(i/6)*22;
 let a=cache('plate'+c+'-'+(i>=12),()=>{let r=seed(5+c.charCodeAt(0));box(0,0,70,156,lin(0,0,4,155,'#54514b','#262320','#181616','#312e2b'),6);
 box(2,2,66,74,lin(0,0,2,74,'#35312e','#191715'),4);
 at(35,81,0,()=>{g.scale(.84,1.22);label(c,0,34,103,i>=12?'#ffad2e':'#ffe7bf','center','Impact, DIN Condensed, sans-serif',500)});
 grain(r,70,156,900,1);
 line(1,79,69,79,5,'#050403');line(2,82,69,82,1,'#edddb853');
 for(let d of [0,64])brass(d,72,6,14)
 },71,158);
 if(p===1||p===0)g.drawImage(a,x,y);else{let z=abs(cos(p*PI));box(x,y,71,158,'#0a0807',5);
 if(p<.5){g.drawImage(a,0,79,71,79,x,y+79,71,79);g.drawImage(a,0,0,71,79,x,y+79*(1-z),71,79*z)}
 else{g.drawImage(a,0,0,71,79,x,y,71,79);g.drawImage(a,0,79,71,79,x,y+79,71,79*z)}
 box(x,y,71,158,'rgba(0,0,0,'+.48*(1-z)+')')}
 })
};
art[2]=s=>{
 g.drawImage(cache('watch',()=>{
 let r=seed(44);leatherSeat();
 at(640,360,0,()=>{
 for(let d of [-1,1])for(let j of [-1,1])at(0,0,0,()=>{g.scale(d,j);poly([124,254,162,386,222,386,185,220],metal(126,280,215,265))});
 brass(319,-50,66,100);for(let i=0;i<16;i++)line(327,-47+6*i,380,-47+6*i,2,'#351907');
 circle(0,0,334,metal(-268,-13,279,69));circle(0,0,320,'#190c05');arc(0,0,310,13,metal(-80,-294,30,288));arc(0,0,299,3,'#ffe0ae');
 radial(240,i=>{line(317,0,327,0,1.8,i%2?'#612406':'#ffe3b8')});
 circle(0,0,296,rad(-165,-112,491,'#254871','#10203b','#070f1e','#132747'));
 radial(184,k=>{
 let p=[],q=[];for(let i=15;i<293;i+=2){let a=.0008*i+.022*sin(.162*i);p.push(i*cos(a),i*sin(a));q.push(i*cos(a),i*sin(a)+.96)}poly(p,'#020a19aa',1.6);poly(q,'#8295ad69',.85)
 });
 for(let k=0;k<56;k++)arc(0,0,50+k*4.33,1,'#b4d4ff1a');
 radial(60,k=>{
 line(271,0,282,0,2,'#efcc8d');if(k%5)return;
 g.save();shadow(8,6,'#000');brass(211,-7,67,14);g.restore();poly([211,-6,218,0,277,-6],'#fffde0');line(213,4,276,4,2,'#7e4a1e')
 });
 line(-2,-277,-2,-218,1,'#fff2ce')
 })}),0,0);
 clockHands(s,(j,l,w)=>{
 g.save();shadow(10,7,'#000c');if(j===2){line(-57,0,l,0,4,'#ff3019');arc(-44,0,10,4,'#ff3019')}else{let c=metal(0,-w*.62,0,w*.63);poly([-28,0,19,-w*.72,l*.88,-w*.29,l,0,l*.88,w*.29,19,w*.72],c);poly([17,0,l,0,17,-w*.6],'#ffe596')}g.restore()
 });gem(640,360,16,'#a66320');gem(640,360,6,'#532808')
};
function berry(r){
 g.save();shadow(12,7,'#64041b91');let d='M-51 0 Q-47 -28 3 -40 Q48 -44 48 -1 Q46 46 5 41 Q-47 30 -51 0';shape(d,rad(-12,-21,79,'#ff8073','#ed1817','#9c0013','#530013'));g.restore();
 g.save();g.clip(new Path2D(d));for(let i=0;i<195;i++){let x=93*r()-48,y=80*r()-40;oval(x,y,3,2,'#ffb39123',r())}
 for(let j=-3;j<=3;j++)for(let i=-4;i<=4;i++){let x=i*11+5*(j%2),y=j*11+3*r();oval(x,y,3.3,2.1,'#8a0006b2',-x*.02);oval(x,y+1,1.8,.95,'#ffcc7e',-x*.02)}
 oval(-13,-23,19,7,'#fff5',-.23);oval(-7,-25,11,2,'#fff8',-.23);g.restore();at(42,0,0,()=>radial(7,()=>poly([-7,0,11,-7,27,0,11,5],lin(0,-6,18,5,'#29520f','#80ac27','#1c461c'))))
}
art[3]=s=>{
 g.drawImage(cache('china',()=>{let r=seed(9);box(0,0,W,H,lin(0,0,W,H,'#f7d6d4','#c88586'));grain(r,W,H,140000,2);
 at(640,360,0,()=>{g.save();shadow(27,19,'#70311d95');circle(0,0,345,'#fffbec');g.restore();
 arc(0,0,338,4,metal(-100,320,170,-310));circle(0,0,329,rad(20,69,390,'#eac5ba','#f6dcd1','#fff9ee'));
 radial(24,()=>{arc(317,42,46,1,'#bc8c57',-2,-.1);flower(317,0,12,'#ffb7b8');oval(312,18,3,9,'#ad985c',-.7)});
 arc(0,0,295,2,'#b38c58')})}),0,0);
 let part=cache('tart'+s.n,()=>at(26,158,0,()=>{
 let r=seed(4),a=PI/s.n;
 for(let j=9;j>=0;j--){at(j,0,0,()=>sector(0,260,a,['#fbbcc3','#fce5d4','#cb7e42','#ba6944'][min(3,floor(j*.43))],.019))}
 sector(0,260,a,rad(169,-77,238,'#fff7ea','#ffc8cf','#ff9ca3'),.016);
 g.save();g.clip();for(let i=0;i<2900;i++){let x=r()*270,y=r()*270-135;circle(x,y,r()*1.8,x>245?'#d02e444d':'#ffc7af77')}g.restore();
 for(let i=-2;i<=2;i++)at(235*cos(i*a*.37),235*sin(i*a*.37),i,()=>radial(10,()=>oval(10,0,16,7,lin(0,-6,20,5,'#fffaf1','#ffc2bb','#f58d94'),.48)));
 at(158,0,0,()=>{radial(20,()=>oval(28,0,34,12,lin(0,-11,0,12,'#ffe0ce','#fff9eb','#e68181'),.44));berry(r)})}),330,316);
 at(640,360,0,()=>radial(s.n,()=>{shadow(12,6,'#78251094');g.drawImage(part,s.gap-26,-158)}))
};
function embroidery(){
 let r=seed(145);box(0,0,798,540,'#a00919');for(let i=0;i<20;i++)box(40*i,0,40,540,lin(i*40,0,i*40+40,0,'#9d0613','#b21019','#910510'));
 circle(497,201,154,metal(337,129,652,247));for(let j=0;j<60;j++)arc(497,201,150-j*2,.7,'#ffebb28a');
 for(let d of [11,16,31]){g.strokeStyle='#f5bc64';g.lineWidth=2;g.strokeRect(d,d,798-2*d,540-2*d)}
 for(let x=18;x<800;x+=31){flower(x,23,6,'#ffd891',6);flower(x,516,6,'#ffd891',6)}
 for(let j=0;j<8;j++)at(60+99*j,480+41*sin(j),0,()=>{for(let k=0;k<8;k++)arc(0,0,64-k*5,1.5,'#fdbf69',PI,TAU)});
 for(let side of [1,-1])at(side===1?0:798,0,0,()=>{g.scale(side,1);stroke('M20 330 Q104 243 68 156 T143 39','#fcc274',3);for(let j=0;j<28;j++){let x=62+113*r(),y=42+215*r();flower(x,y,6+r()*14,j%3?'#ffdf9e':'#fff0e4');line(x,y,62,y+14,1,'#ffbb6a')}});
 for(let d of [-1,1])line(330,320,128,416+d*9,4,'#fbd786');
 at(365,293,-.41,()=>{for(let d of [-1,1])at(20,0,0,()=>{g.scale(1,d);for(let j=0;j<16;j++)at(0,0,-.57+j*.067,()=>{
 let D=182+58*sin(j*.17);g.scale(1,D/218);traced('M0 0 Q-139 -82 -103 -226 Q-66 -131 0 -94 Q41 -37 0 0',lin(-115,-40,4,-20,'#f6f6f5','#9b6c31','#ffe6ba'),'#714318',1.3);
 stroke('M -99 -219 Q-68 -94 12 -34','#ffd68c',1.7)
 });for(let j=0;j<10;j++)oval(-16+17*cos(j),-90+j*9,43,7,lin(-40,0,19,0,'#744421','#ffedb4'),.95)});
 oval(0,0,110,34,lin(0,-25,0,32,'#fff','#f4dab3','#a77b47'));for(let j=-2;j<=2;j++)oval(-107,5*j,67,8,'#240f0c',-.124*j);
 for(let [w,c] of [[27,'#52281c'],[23,'#fbeccc'],[10,'#342322']])stroke('M74 0 Q153 15 179 -14 Q196 -33 219 -33',c,w);
 oval(225,-35,27,16,'#fffce6');oval(226,-46,16,6,'#ed1417');circle(232,-39,5,'#110509');poly([245,-40,326,-30,245,-30],'#fff399')});
 grain(r,798,540,61000,1.28);for(let j=0;j<540;j+=2)line(0,j,798,j,1,'#42000029')
}
art[4]=s=>{
 g.drawImage(cache('rod',()=>{pavilion();brass(107,53,1066,19);for(let x of [159,1121]){gem(x,61,24);line(x,60,x,249,3,'#ffbf59');for(let i=-18;i<=18;i++)line(x+i*.23,240,x+i,407+11*sin(i),2,i%4?'#76000d':'#e12116');gem(x,231,15)}
 for(let x=241;x<=1040;x+=57)box(x-7,47,15,36,'#930d17',5)}),0,0);
 let silk=cache('silk',embroidery,798,540);
 fabricDraw(s,(i,j,a,b,c,d)=>{
 let ang=.46*i+.134*j+1.91*s.t+.7*sin(.52*j+.8*s.t);
 g.save();g.transform((b.x-a.x)/19,(b.y-a.y)/19,(d.x-a.x)/18,(d.y-a.y)/18,a.x,a.y);
 g.drawImage(silk,19*i,18*j,19,18,-.6,-.6,20.5,19.6);
 let u=.49*sin(ang)+.3*cos(ang*.41),v=.49*sin(ang+.46)+.3*cos((ang+.46)*.41);
 let shade=z=>z<=0?'rgba(31,0,4,'+-z+')':'rgba(255,214,151,'+pow(z,4)+')';
 box(-.53,-.62,20.3,19.4,lin(0,0,20,0,shade(u),shade(v)));g.restore()
 })
};
art[5]=s=>{
 dark('#003568');glow(598,503,491,'#188bfb9c');
 at(640,360,s.angle,()=>{
 let p=tiltWater(s);
 box(-456,-228,912,456,'#55c6ff12',13);
 g.save();poly(p,lin(0,-184,0,225,'#35eaff','#1788cd','#003a8d','#0098dc'));g.clip();
 for(let j=0;j<30;j++){let x=390*sin(81*j);poly([x,-250,x-22,-250,x+97,220,x+221,220],lin(0,-185,0,220,'#7cdfff0c','#1b44d321'))}
 let r=seed(46);
 for(let j=0;j<490;j++){
 let x=r()*874-437+6*sin(s.t+j),y=213-mod(427*r()+s.t*(12+r()*73),439),R=.5+pow(r(),4)*7;
 circle(x,y,R,rad(x,y,R,'#00277476','#378def44','#cffaffc2'));arc(x,y,R*.78,1.35,'#dcfdff',-2.8,-1.25)}
 for(let j=0;j<18;j++){let q=[];for(let i=2;i<p.length-2;i+=2)q.push(p[i],p[i+1]+1+j*1.49+sin(p[i]/19+s.t+j*.3)*j*.47);poly(q,j%3?'#00478f42':'#97ffff52',1+r()*4)}
 g.restore();
 poly(p.slice(2,-2),'#c8ffff',4);
 for(let k of [-1,1]){for(let a=0;a<2;a++){let x=k*(454-a*14),y=k*(225-a*13);line(x,-224,x,224,3,lin(0,-224,0,224,'#e2fdff','#0569cc','#d6ffff','#02a4f9'));
 line(-454,y,454,y,3,lin(-454,0,454,0,'#d4ffff','#13295e','#59cfff','#eefbff','#0075e1'))}
 box(k*435-8,-212,18,426,'#009eff47');glow(k*444,211,58,'#63faff80')}
 for(let i=0;i<7;i++)glow(-431+i*144,220,53,'#9cfaff73')
 })
};
art[6]=s=>{
 g.drawImage(cache('ice',()=>{
 let r=seed(71);direct[6]({rocks:[]});
 box(0,0,W,H,lin(0,0,W,H,'#102140ba','#a6bce555','#040f29ab'));
 for(let i=0;i<3200;i++){let x=W*r(),y=H*r(),d=TAU*r(),l=pow(r(),4)*221;
 line(x,y,x+cos(d)*l,y+sin(d)*l,r()*1.63,i%5?'#ffffff47':'#24467144')}
 for(let i=0;i<13;i++)arc(W*r(),H*r(),r()*829,r()*2,'#ffffff52');
 grain(r,W,H,87000,1.35);flakes(r,4600,W,H,'#ffffff7b');
 }),0,0);aim(s);
 for(let [x,y,,,i] of s.rocks){
 let puck=cache('puck'+i,()=>{let r=seed(7);g.save();shadow(16,20,'#0009');circle(77,75,48,'#090b13');g.restore();
 circle(77,73,47,rad(55,42,79,'#edf4fa','#7d899b','#272333','#0a0a0c'));
 for(let k=0;k<1600;k++){let a=TAU*r(),d=46*sqrt(r());circle(77+d*cos(a),73+d*sin(a),1.45*r(),k%2?'#fff5':'#04041966')}
 circle(77,70,36,rad(66,46,68,...i?['#fff8c6','#ffbf00','#a4490a']:['#ffb09c','#e40019','#65000e']));
 at(77,69,i?-.45:.38,()=>{shadow(5,5);box(-31,-8,62,16,i?'#884200':'#650412',8);box(-30,-13,60,12,lin(0,-13,0,-3,'white',i?'#ffe25a':'#fc4c43',i?'#c67717':'#910213'),6)});arc(77,70,31,3,'#fff9',3.4,4.5)
 },160,163);g.drawImage(puck,x-77,y-73)
 }
};
function ripples(){
 let c=document.createElement('canvas');c.width=1280;c.height=720;
 let gl=c.getContext('webgl2',{preserveDrawingBuffer:true});if(!gl)return direct[7];
 let program=gl.createProgram();function shader(kind,src){let q=gl.createShader(kind);gl.shaderSource(q,src);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));gl.attachShader(program,q)}
 shader(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}');
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform vec3 sources[7];uniform float time;uniform int count;out vec4 color;
 void main(){
 vec2 p=vec2(gl_FragCoord.x,720.-gl_FragCoord.y);
 vec2 n=vec2(0.0);float elevation=0.;
 for(int i=0;i<7;i++){if(i>=count)break;
 vec2 dr=(p-sources[i].xy)*vec2(1.,1.2);
 float r=length(dr)+.001,age=sources[i].z;
 float t=r*.151-age*.096+sin(.026*r-age*.01)*.74+.094*sin(dr.x*.026+dr.y*.031);
 float gate=i<2?1.:1.-smoothstep(age,age+46.,r);
 float v=gate*exp(-.0047*r)*smoothstep(0.,14.,r);
 n+=dr/r*(sin(t)+.21*sin(t*2.+1.3))*v;
 elevation+=cos(t)*v;}
 n+=vec2(sin(p.x*.009+p.y*.014+time*.7),sin(p.y*.032-time*.45))*.015;
 vec3 N=normalize(vec3(n*.65,1.)),V=normalize(vec3(.24,-.56,1.));
 vec3 R=reflect(-V,N);
 vec3 base=vec3(.008,.026,.039);
 float u=smoothstep(.385,.685,p.x/1280.+.20*R.x);
 vec3 tone=mix(vec3(.1,.88,.72),vec3(1.,.37,.084),u);
 float w=R.y+.27*R.x+.064*sin(11.*R.x);
 base+=tone*(.31*exp(-4.*abs(w-.17))+.54*exp(-31.*abs(w-.14))+.57*exp(-29.*abs(w-.79)));
 base+=vec3(.97,.97,.92)*(.99*exp(-128.*abs(w-.23))+.71*exp(-85.*abs(w-.84)));
 base+=tone*pow(max(.0,.5+.5*cos(27.*R.x)),11.)*.5*max(.0,R.y);
 base+=vec3(.52,.75,.79)*smoothstep(.18,.5,abs(elevation))*.065;
 base+=vec3(.91,.92,.95)*exp(-24.*abs(w-.83))*smoothstep(-.68,.74,R.x);
 base+=tone*.115*pow(max(.0,cos(21.*R.y+16.*R.x)),6.);
 base*=1.13-.26*distance(p/vec2(1280,720),vec2(.5));
  color=vec4(base,1.);}`);
 gl.linkProgram(program);gl.useProgram(program);let u=k=>gl.getUniformLocation(program,k);
 return s=>{let data=waves(s).slice(-7);gl.uniform1f(u('time'),s.t*s.speed);gl.uniform1i(u('count'),data.length);gl.uniform3fv(u('sources[0]'),data.flat());gl.drawArrays(gl.TRIANGLES,0,3);g.drawImage(c,0,0)}
}
let liquid;art[7]=s=>(liquid??=ripples())(s);
art[8]=s=>{
 g.drawImage(cache('grid',()=>{
 let r=seed(24);dark('#3b271c');for(let x of [0,W])for(let y of [0,H]){for(let k=0;k<7;k++)arc(x,y,137+21*k,k%2?3:8,metal(x-150,y+163,x+153,y-164))}
 box(116,39,1049,646,metal(182,0,970,613),35);box(126,50,1029,625,'#171418',28);
 for(let i=0;i<10;i++)for(let j=0;j<6;j++){let x=141+i*100,y=61+j*99;etched(x,y,98,97);for(let k=0;k<4;k++)line(x+12+4*k,y+87,x+15+4*k,y+82,.94,'#6b78844d')}
 grain(r,W,H,44800,1.13);for(let x of [132,1148])for(let y of [59,661])gem(x,y,11,'#793c19')
 }),0,0);
 let p=ray(s);
 for(let [x,y,c] of [[89,506,'#20efff'],[1190,308,s.win?'#2bff9d':'#ffab17']]){gem(x,y,46,'#17162d');gem(x,y,31,c);glow(x,y,92,c+'87')}
 for(let [i,j,k] of s.mirrors)at(190+i*100,110+j*99,k*PI/4,()=>{
 shadow(9,5,'#030413ce');brass(-58,-17,116,34);shadow(0,0,'#0000');
 poly([-49,-12,39,-12,55,0,39,12,-49,12,-57,-1],lin(0,-13,0,13,'#f9fff9','#58cee2','#155799','#bbebff'));
 line(-47,-7,43,1,3,'#eaffff')
 });
 g.lineJoin='round';g.globalCompositeOperation='lighter';for(let [w,c] of [[40,'#00dfff12'],[23,'#00dfff28'],[11,'#00eeff70'],[5,'#80ffff'],[2,'#fff']])poly(p,c,w);
 for(let j=2;j<p.length-2;j+=2)glow(p[j],p[j+1],65,'#11aaff99');
};
function velvet(){let r=seed(35);dark('#2e1732');for(let j=-180;j<1540;j+=176)poly([j,0,j+190,0,j-45,H,j-235,H],lin(j,0,j+171,55,'#090513','#24193e','#0e0a18','#231a39','#06020f'));grain(r,W,H,83000,1.2)}
art[9]=s=>{
 g.drawImage(cache('shelf',()=>{
 velvet();for(let x of [71,1209]){brass(x-13,190,26,436);for(let y of [203,254,538,569])brass(x-23,y,46,14);gem(x,185,27,'#b5601b')}
 for(let y of [292,578,607,648])brass(30,y,1220,17);
 for(let x of [170,409,640,873,1110])at(x,650,0,()=>{for(let j=-6;j<=6;j++)at(0,0,j*.186,()=>{poly([0,-3,-5,-58,5,-58],metal(-6,-3,6,-54))})});
 at(640,220,0,()=>{for(let j=-10;j<=10;j++)at(0,0,j*.128,()=>{let l=190-abs(j)*6;poly([-3,0,-12,-l,12,-l,3,0],'#443128');line(-12,-l,0,0,2,'#e9ba66');line(-12,-l,12,-l,3,'#f5d787')})})
 }),0,0);
 s.jars.forEach((a,i)=>at(200+i*220,s.pick===i?53:102,0,()=>{
 if(s.pick===i)glow(0,250,191,'#ffa734a8');
 let r=seed(i+2);box(-79,0,158,460,lin(-79,0,79,0,'#fffff5','#b8cbff22','#05061e9c','#eef5ff4a','#fff3bc'),49);
 g.save();box(-69,5,138,446,'#120818b2',48);g.clip();
 a.forEach((k,j)=>{let y=342-106*j,c=['','#10eb95','#ff1439','#ffaf08'][k];box(-71,y,142,110,lin(-71,y,68,y,'#13041b',c+'cc',c,'#341014'));
 for(let b=0;b<18;b++)arc(25*sin(j+b*.2),y+60,16+b*1.64,2,'#fff6c41f',b*.21,b*.21+2.86);
 for(let b=0;b<67;b++){let x=r()*125-63,Y=y+r()*101;circle(x,Y,r()*2,'#fff8');if(b%22===0)glow(x,Y,24,'#fff7')}
 oval(0,y,71,8,c);oval(0,y,65,6,'#27052573');line(-53,y+6,55,y+6,1,'#fff9')});
 g.restore();for(let x of [-63,-49,49,60]){box(x,17,x===-49?8:3,395,lin(0,17,0,421,'#fff6ae7d','#fff3','#ffffff9b'),3)}
 oval(0,5,84,18,metal(-81,0,75,0));oval(0,5,76,12,'#120916');oval(0,10,59,4,'#ffdaa73b');
 }));for(let k=0;k<2;k++)brass(62,297+k*10,1161,6)
};
function stone(x,y,a,j){g.save();shadow(13,11,'#130600b8');circle(x,y,36,rad(x-13,y-16,53,...a===1?['#494447','#161217','#040206','#000']:['#fffef0','#fff1d6','#f0c790','#9d603a']));g.restore();
 oval(x-13,y-17,11,6,a===1?'#eee9ff72':'#fffffff7',-.6);arc(x,y,33,1.2,'#ffe4beab',3.56,5.01);arc(x,y,32,1.5,'#ffcd9177',.74,1.54);
 if(j===s.last)arc(x,y,10,3,'#ff7657')
}
art[10]=s=>{
 g.drawImage(cache('maple',()=>{
 let r=seed(34);box(0,0,W,H,'#542a18');
 for(let y=0;y<720;y++){let x=r()*150;line(0,y,1280,y,1.2,y%2?'#17080b3a':'#b5621a4d')}
 for(let d of [-1,1])at(640+d*532,360+d*154,0,()=>{
 shadow(34,14,'#240701db');circle(0,0,157,'#3a1711');shadow(0,0,'#0000');
 for(let i=0;i<8;i++)arc(0,0,144+i*1.8,1.6,i%2?'#e69459':'#702f12');
 circle(0,0,142,'#190906');for(let i=0;i<10;i++)stone(87*sin(i*2.4),82*cos(i*2.4),d<0?1:2);stone(0,0,d<0?1:2);
 circle(d*92,97,137,rad(d*92-69,33,225,'#a85429','#301011','#6a240b'));arc(d*92,97,129,2,'#e2ad67');
 for(let j=0;j<15;j++)flower(d*65+r()*99-50,22+j*13,8+r()*14,'#ffd779')});
 for(let d of [-1,1])at(640+d*550,360-d*276,0,()=>{line(-139,91,141,-56,8,'#210e08');for(let j=0;j<8;j++)flower(-130+40*j,72-18*j+r()*44,13+r()*22,'#fff3db')});
 box(274,0,732,720,'#471b0c',9);box(281,2,718,716,lin(281,20,910,712,'#dc853d','#ffcc7b','#db8834','#edaf54'),9);
 for(let k=0;k<1150;k++){let x=291+r()*699,p=[];for(let y=2;y<718;y+=6)p.push(x+6*sin(y*.023+x*.2)+3*sin(x+y*.083),y);poly(p,k%3?'#7935071c':'#fff4b433',r()*2)}
 grain(r,W,H,60000,1.2);goban({stones:[]},'#552908',()=>{})
 }),0,0);
 s.stones.forEach((a,i)=>{if(a)stone(330+(i%9)*77.5,50+floor(i/9)*77.5,a,i)})
};
function floss(x,y,n,z=1){let bit=cache('stitch'+n,()=>{let c=thread[n];for(let d of [-1,1])at(16,16,PI/4*d,()=>{
 g.lineCap='round';line(-12,1,13,1,11,'#0009');line(-12,0,12,0,9,c);for(let i=0;i<8;i++)line(-12+i*3.4,3,-10+i*3.4,-3,1.4,'#290b2550');
 line(-10,-2,10,-2,2,'#fff8');line(-10,3,11,3,1,'#30031a85')})},32,32);
 g.drawImage(bit,x-16*z,y-16*z,32*z,32*z)
}
art[11]=s=>{
 g.drawImage(cache('cloth',()=>{let r=seed(211);box(0,0,W,H,'#060a18');
 for(let y=0;y<H;y+=6)for(let x=0;x<W;x+=6)oval(x+3,y+3,3.7,2.4,(x+y)%12?'#223050':'#182038',(x+y)%12?.57:-.57);grain(r,W,H,123000,1.1);
 for(let d of [-1,1])for(let j=0;j<54;j++){let x=640+d*(578+17*cos(j*.32)),y=26+j*12;floss(x,y,4,.5);if(j%9===0)at(x,y,0,()=>radial(6,()=>floss(16,0,2,.5)))}
 }),0,0);
 s.cells.forEach((n,k)=>{if(n)floss(112+(k%45)*24,24+floor(k/45)*24,n)})
};
