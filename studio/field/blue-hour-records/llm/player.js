'use strict';
const $=id=>document.getElementById(id);
const storageKey='blue-hour-saved-v1';
let saved=[];
try{saved=JSON.parse(localStorage.getItem(storageKey)||'[]').filter(i=>records[i])}catch{}
let album,track,progress,volume,playing,loaded,shelf,drag,angle,animation;
let audio,master,bus,noise,start,nextNote;
const patterns=[
 [0,4,7,11,9,7,4,2,0,2,4,7,6,4,2,-1],
 [7,9,11,12,11,7,4,2,4,0,2,4,7,4,2,0],
 [0,3,4,7,10,12,15,12,10,7,4,3,0,-2,0,4],
 [9,7,4,2,0,4,9,11,12,9,7,4,2,4,7,2],
 [2,6,9,7,4,6,2,-1,2,4,7,11,9,6,4,2],
 [0,3,7,10,12,10,7,5,3,0,-2,0,3,5,7,10]
];
const rhythms=['x.xx.x.x','x..x..x.','x.x.xx.x','x..xx.x.','xx.x.x.x','x.xx.xxx'];
const changes=[
 [[0,4,7,11],[-3,0,4,7],[2,5,9,12],[-5,-1,2,5]],
 [[2,5,9,12],[-5,-1,2,5],[0,4,7,11],[0,4,9,11]],
 [[0,4,7,10],[5,9,12,15],[0,4,7,10],[-5,-1,2,5]]
];
function beat(){return 60/(records[album][3]+[0,-12,10][track])}
function lengthFor(i){return 60/(records[album][3]+[0,-12,10][i])*(28+i*4)*4}
function duration(){return lengthFor(track)}
function initAudio(){
 if(!audio){
  audio=new AudioContext();
  master=audio.createGain();
  master.gain.value=volume/100;
  const limiter=audio.createDynamicsCompressor();master.connect(limiter).connect(audio.destination);
  noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=random()*2-1
 }
 audio.resume()
}
function voice(midi,t,length,gain,timbre='sine',attack=.008){
 const source=audio.createOscillator(),amp=audio.createGain();
 source.type=timbre;source.frequency.value=440*Math.pow(2,(midi-69)/12);
 amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(gain,t+attack);
 amp.gain.exponentialRampToValueAtTime(.0001,t+length);
 source.connect(amp).connect(bus);source.start(t);source.stop(t+length+.01)
}
function brush(t,cutoff,level,len){
 const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 source.buffer=noise;filter.type='highpass';filter.frequency.value=cutoff;
 gain.gain.setValueAtTime(level,t);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
 source.connect(filter).connect(gain).connect(bus);source.start(t,random()*.3,len)
}
function note(i,t){
 const bar=Math.floor(i/8),step=i%8,b=beat(),key=48+records[album][4]+[0,5,-2][track];
 const chord=changes[(track+(album===2||album===5?2:0))%3][bar%4];
 if(step%2===0){
  const bass=key-12+chord[step/2];
  voice(bass,t,b*1.45,.26,'triangle');voice(bass+12,t,.16,.06);
  brush(t,6900,step%4?.056:.034,.28)
 }
 if(step===3||step===7)brush(t,7200,.039,.11);
 if(step===2||step===6)brush(t,1650,.037,.17);
 if(step===0||step===5||step===3&&bar%2){
  for(const n of chord){
   voice(key+n,t,b*2.65,.061);
   voice(key+n+12,t,b*.75,.017);
   voice(key+n+19,t,.16,.008)
  }
 }
 const pattern=patterns[album],index=(i+track*3+Math.floor(bar/4)*2)%16;
 if(rhythms[album][(step+track)%8]==='x'&&!(bar%4===3&&step>4)){
  const pitch=key+12+pattern[index]+(bar%8===6?-12:0);
  voice(pitch,t,b*1.38,.089,album%2?'sine':'triangle',.044);
  voice(pitch+12,t,b*.9,.02,'sine',.048)
 }
}
function schedule(){
 if(!playing)return;
 while(nextNote<8*4*(28+track*4)){
  const offset=(nextNote*.5+(nextNote%2)*(album===3?0:.136))*beat();
  const when=start+offset;
  if(when>audio.currentTime+.18)break;
  if(when>=audio.currentTime-.01)note(nextNote,Math.max(audio.currentTime,when));
  nextNote++
 }
}
setInterval(schedule,48);
function silence(){
 if(bus){bus.gain.setTargetAtTime(0,audio.currentTime,.009);bus=null}
 playing=false
}
function run(){
 initAudio();silence();
 bus=audio.createGain();bus.connect(master);
 playing=true;
 start=audio.currentTime-progress+.035;nextNote=Math.max(0,Math.floor(progress*2/beat()));
 schedule();refresh()
}
function toggle(){
 if(playing){silence();refresh();return}
 initAudio();
 if(!loaded||animation){loadDisc(true,true);return}
 run()
}
function setTrack(n,play=true){
 silence();track=(n+3)%3;progress=0;
 if(play)toggle();else refresh()
}
function seek(t){
 const was=playing;
 silence();progress=Math.max(0,Math.min(t,duration()-.01));
 if(was)run();else refresh()
}
function format(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function range(input){input.style.setProperty('--fill',input.value*100/input.max+'%')}
function refresh(){
 const r=records[album];
 document.body.classList.toggle('playing',playing);
 $('play').setAttribute('aria-label',playing?'Pause':'Play');
 $('play').querySelector('path').setAttribute('d',playing?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 3 21 12 6 21Z');
 $('catalog').textContent='BH–00'+(album+1)+'  /  STEREO';
 document.querySelector('h2').textContent=r[0];$('artist').textContent=r[1];
 $('seek').max=duration();$('duration').textContent=format(duration());
 $('load').textContent=loaded?'Sleeve vinyl':'Slide out →';
 $('like').classList.toggle('active',saved.includes(album));
 $('like').setAttribute('aria-pressed',saved.includes(album));
 $('count').textContent=saved.length;$('saved').classList.toggle('active',shelf);
 $('saved').setAttribute('aria-pressed',shelf);
 $('tracks').innerHTML='';
 r[5].forEach((name,i)=>{
  const btn=document.createElement('button');
  btn.innerHTML='<span>'+(i===track&&playing?'▶':'0'+(i+1))+'</span>'+name+'<span>'+format(lengthFor(i))+'</span>';
  btn.classList.toggle('active',track===i);btn.onclick=()=>setTrack(i);
  $('tracks').append(btn)
 });
 update()
}
function update(){
 $('seek').value=progress;range($('seek'));$('elapsed').textContent=format(progress);
 const fraction=(track+progress/duration())/3;
 const radius=33-20*fraction;
 const rotation=56.7-Math.acos((2611+2025-radius*radius)/(2*51.1*45))*180/Math.PI;
 $('arm').style.transform='rotate('+(loaded&&(playing||progress>0||drag)?rotation:0)+'deg)';
 $('label').style.transform='rotate('+angle+'deg)'
}
let previous=0;
function frame(now){
 if(playing){
  progress=Math.max(0,audio.currentTime-start);angle=(angle+(now-previous)*.2)%360;
  if(progress>=duration())setTrack(track+1);else update()
 }
 previous=now;requestAnimationFrame(frame)
}
function loadDisc(want,play=false){
 if(animation)animation.cancel();
 silence();
 if(!want)progress=0;
 loaded=want;
 const disc=$('disc'),dest=disc.getBoundingClientRect(),source=$('sleeve').getBoundingClientRect();
 const dx=source.left+source.width/2-dest.left-dest.width/2;
 const dy=source.top+source.height/2-dest.top-dest.height/2;
 const frames=[{transform:'translate('+dx+'px,'+dy+'px) scale(.88)',opacity:.1},{transform:'translate('+dx*.55+'px,'+dy*.65+'px)',opacity:1},{transform:'translate(0,0)',opacity:1}];
 disc.style.visibility='visible';
 animation=disc.animate(want?frames:frames.reverse(),{duration:680,easing:'ease-in-out'});
 animation.onfinish=()=>{
  animation=null;disc.style.visibility=loaded?'visible':'hidden';
  if(play)run();else refresh()
 };
 refresh()
}
function collection(){return shelf?saved:records.map((_,i)=>i)}
function crate(){
 const list=collection();
 $('backs').innerHTML='';
 $('index').textContent=list.length?String(list.indexOf(album)+1).padStart(2,'0')+' / 0'+list.length:'Empty';
 document.querySelector('.wood span').textContent=shelf?'SAVED':'JAZZ';
 for(let j=list.length-1;j>=0;j--){
  const i=list[(list.indexOf(album)+j)%list.length];
  const btn=document.createElement('button');
  btn.style.backgroundImage='url('+images[i]+')';btn.style.top=30-j*6+'%';
  btn.style.transform='rotate('+(j%2?-2:1)+'deg)';btn.setAttribute('aria-label','Select '+records[i][0]);
  btn.onclick=()=>select(i);$('backs').append(btn)
 }
}
function select(i,inserted=false){
 silence();if(animation)animation.cancel();animation=null;
 album=i;loaded=inserted;angle=track=progress=0;
 $('disc').style.visibility=loaded?'visible':'hidden';
 $('label').style.setProperty('--label',records[i][2]);$('label').querySelector('span').textContent=records[i][0];
 $('cover').getContext('2d').drawImage(covers[i],0,0);
 $('sleeve').animate([{transform:'translateX(-8%) rotate(-8deg)'},{transform:'rotate(-3deg)'}],{duration:350});
 crate();refresh()
}
function flip(delta){
 const list=collection();
 if(list.length>1)select(list[(list.indexOf(album)+delta+list.length)%list.length]);
 else if(list.length===0){shelf=false;crate();refresh()}
}
$('forward').onclick=()=>flip(1);$('back').onclick=()=>flip(-1);
$('sleeve').onclick=$('load').onclick=()=>loadDisc(!loaded);
$('transport').onclick=$('play').onclick=toggle;
$('next').onclick=()=>setTrack(track+1);$('prev').onclick=()=>setTrack(track-1);
$('seek').oninput=e=>seek(+e.target.value);
function setVolume(v){
 volume=v;if(master)master.gain.value=v/100;
 $('volume').value=v;range($('volume'));$('mute').style.opacity=v?1:.45
}
$('volume').oninput=e=>setVolume(+e.target.value);
$('mute').onclick=()=>setVolume(volume?0:65);
$('like').onclick=()=>{
 if(saved.includes(album))saved=saved.filter(i=>i!==album);else saved.push(album);
 try{localStorage.setItem(storageKey,JSON.stringify(saved))}catch{}
 if(shelf&&saved.length&&!saved.includes(album))select(saved[0]);
 else{crate();refresh()}
};
$('saved').onclick=()=>{
 shelf=!shelf;
 if(shelf&&saved.length&&!saved.includes(album))select(saved[0]);else{crate();refresh()}
};
$('arm').onpointerdown=e=>{
 if(!loaded||animation)return;
 initAudio();silence();drag=true;
 $('arm').setPointerCapture(e.pointerId);$('arm').style.transition='none'
};
$('arm').onpointermove=e=>{
 if(!drag)return;
 const r=$('platter').getBoundingClientRect();
 const distance=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
 const fraction=Math.min(2.999,Math.max(0,3*(33-73*distance/r.width)/20));
 const next=Math.floor(fraction);const changed=next!==track;
 track=next;progress=duration()*(fraction-next);
 if(changed)refresh();else update()
};
$('arm').onpointerup=$('arm').onpointercancel=()=>{
 if(!drag)return;drag=false;$('arm').style.transition='';run()
};
function reset(){
 drag=false;shelf=false;setVolume(65);select(0,true)
}
window.lab={reset,inspect:()=>({album:records[album][0],albumIndex:album,track,trackTitle:records[album][5][track],loaded,playing,progress,duration:duration(),volume,saved:saved.slice(),shelf,drag})};
reset();requestAnimationFrame(frame)
