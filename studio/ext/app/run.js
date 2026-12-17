function measure(){
 switch(id){
 case 0:return s.n+' 个主瓣  ·  '+(360/s.n).toFixed(2)+'° / 瓣';
 case 1:return '08:40　'+(s.altered?'KYOTO':'OSAKA')+'　B07';
 case 2:return s.tick?'秒针运行中':s.altered?'04:40:15':'10:10:30';
 case 3:return s.n+' 块  ·  '+s.n+' 颗草莓';
 case 4:return s.links.length+' / '+s.original+' 条连接';
 case 5:return '截面占比 '+(100*s.area/(880*425)).toFixed(2)+'%  ·  '+int(s.angle*180/PI)+'°';
 case 6:return s.hits+' 次碰撞  ·  红壶距心 '+int(hypot(s.rocks[0][0]-913,s.rocks[0][1]-360))+' px';
 case 7:return s.drops.length+' 个波源';
 case 8:return s.bends+' 次转向  ·  '+(s.win?'已点亮':'未接通');
 case 9:return s.moves+' 步  ·  '+s.jars.flat().length+' 层  ·  '+(s.jars.every(a=>!a.length||a.length===4&&new Set(a).size===1)?'已分离':'待分离');
 case 10:return (s.turn===1?'黑':'白')+'方落子  ·  已提 '+s.taken+' 子';
 case 11:return (s.mirror?'镜像':'单侧')+'  ·  '+['拆线','青','橙','粉','白'][s.ink]+'  ·  '+s.cells.filter(Boolean).length+' 针'
 }}
if(!still&&id!==1){v.width=1920;v.height=1080}
function render(){g.resetTransform();g.save();g.scale(v.width/W,v.height/H);(dag?art:direct)[id](s);g.restore();dirty=false;let m=measure();if(m!==window.reading){window.reading=m;parent.postMessage({reading:m,id,dag},'*')}}
function frame(dt){if(!hold){s._time=(s._time||0)+dt;while(s._time>=1/60){s._time-=1/60;advance(1/60)}}if(dirty||(!hold&&(id>=4&&id<=7||s.age<1||s.tick)))render()}
onmessage=e=>{if(e.source!==parent)return;let d=e.data;if(d.type==='go')action(d.i);if(d.type==='set'){dirty=true;if(d.n!==undefined){s.n=Math.max(3,Math.min(24,Math.round(+d.n)));s.altered=id===0?s.n!==8:s.n!==6;}if(d.offset!==undefined)s.offset=+d.offset;if(d.gap!==undefined){s.gap=+d.gap;s.age=0;}if(d.angle!==undefined&&id===5){s.angle=clamp(+d.angle,-.38,.38);s.swell=18;}if(d.fill!==undefined&&id===5){s.fill=clamp(+d.fill,.25,.82);s.swell=18;}if(d.wind!==undefined&&id===4){s.wind=+d.wind;}render();}if(d.type==='pause')hold=d.value;if(d.type==='mouse')pointer(d.k,d.x,d.y);if(d.type==='frame')frame(d.dt);if(d.type==='save'){let a=document.createElement('a');a.download='sample-'+(id+1)+'.png';a.href=v.toDataURL();a.click()}}
function animate(t){frame(min(.05,(t-(window.last||t))/1000));window.last=t;requestAnimationFrame(animate)}
if(Q.has('after')){action();s.age=2}
render();window.ready=true;parent.postMessage({ready:true,id,dag},'*');if(!still&&!Q.has('sync'))requestAnimationFrame(animate);
