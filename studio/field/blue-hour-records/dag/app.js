const KEY='blue-hour-records.saved.v1';
let favorites=[];
try{favorites=JSON.parse(localStorage.getItem(KEY)||'[]').filter(i=>albums[i])}catch{}
let a=0,t=0,playing=false,pos=0,volume=.67,turn=0,drag=null,cuing=false,priorVolume=.67;
const $disc=$('vinyl'),$arm=$('arm'),$grooves=$('grooves'),$seek=$('seek'),$vol=$('volume');
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const stamp=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const serial=i=>'BH · 00'+(i+1);
const full=()=>albums[a][5].reduce((v,_,i)=>v+duration(a,i),0);
const fraction=()=> (albums[a][5].slice(0,t).reduce((v,_,i)=>v+duration(a,i),pos))/full();
const ring=()=>19.6+fraction()*25.4;
function saved(){
 $('favorite').setAttribute('aria-pressed',favorites.includes(a));
 $('favorite').setAttribute('aria-label',favorites.includes(a)?'Unsave record':'Save record');
 $('favorite').textContent=favorites.includes(a)?'♥':'♡';$('count').textContent=favorites.length
}
function art(){
 $('jacket').innerHTML=$('mini').innerHTML=cover(a);
 $('jacket').setAttribute('aria-label','Slide out '+albums[a][0]+' and play');
 $('position').textContent='0'+(a+1)+' / 06';
 $('serial').textContent=serial(a);
 $('label').innerHTML='<span>Blue Hour</span><small>'+serial(a)+'<br>'+albums[a][0]+'</small>';
 $('label').style.backgroundColor=albums[a][2];
 $('tracks').innerHTML=albums[a][5].map((name,i)=>'<button><b>0'+(i+1)+'</b><span>'+name+'</span><time>'+stamp(duration(a,i))+'</time></button>').join('');
 Array.from($('tracks').children).forEach((node,i)=>node.onclick=()=>{if(i===t&&playing)pause();else cue(i)});
 saved()
}
function progress(){
 $seek.value=pos;$seek.style.setProperty('--p',pos/duration(a,t)*100+'%');
 $('elapsed').textContent=stamp(pos);
 $arm.style.transform='rotate('+(cuing?7:playing||drag||pos>0?ring():14)+'deg)';
 $arm.setAttribute('aria-valuenow',Math.round(fraction()*100));$arm.setAttribute('aria-valuetext',albums[a][5][t]+' '+stamp(pos))
}
function display(){
 $('name').textContent=albums[a][5][t];$('artist').textContent=albums[a][1]+' · '+albums[a][0];
 document.body.classList.toggle('on',playing);
 $('play').setAttribute('aria-label',playing?'Pause':'Play');
 $('play').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(playing?'M6 5h4v14H6z M14 5h4v14h-4z':'M6 4v16l14-8z')+'"/></svg>';
 Array.from($('tracks').children).forEach((el,i)=>{el.className=i===t?'current':'';el.querySelector('b').textContent=i===t&&playing?'▶':'0'+(i+1)});
 $seek.max=duration(a,t);$('length').textContent=stamp(duration(a,t));
 $('tip').textContent=playing?'Drag the tonearm to seek across the record':pos?'Paused · Press play to resume':'Select a sleeve to play';
 progress()
}
function pause(){
 if(playing&&!cuing)pos=clamp(band.position(),0,duration(a,t));
 band.stop();playing=false;display()
}
let hold=0;
function start(delay=.03){
 if(pos>=duration(a,t))pos=0;
 hold=pos;band.play(a,t,pos,volume,delay);playing=true;display()
}
function cue(i){
 t=(i+4)%4;pos=0;start(cuing?1:.35)
}
function toggle(){if(playing)pause();else start(pos?.03:cuing?.97:.55)}
let animation;
function select(id,play=false){
 pause();a=(id+6)%6;t=0;pos=turn=0;cuing=true;art();display();
 if(animation)animation.cancel();
 const c=$('covers').getBoundingClientRect(),d=$disc.getBoundingClientRect(),x=c.x+c.width/2-d.x-d.width/2,y=c.y+c.height/2-d.y-d.height/2;
 $('covers').animate([{translate:'-14% 0',rotate:'-7deg',opacity:.8},{translate:'0 0',rotate:'0deg',opacity:1}],{duration:465,easing:'ease-out'});
 animation=$disc.animate([{transform:'translate('+x+'px,'+y+'px) scale(.77)',offset:0},{transform:'translate('+x+'px,'+y+'px) scale(.77)',offset:.23},{transform:'translate('+x*.49+'px,'+(y*.58-25)+'px) scale(.9)',offset:.55},{transform:'none',offset:1}],{duration:984,easing:'ease-in-out'});
 animation.onfinish=()=>{cuing=false;display()};
 if(play)start(1.19)
}
$('jacket').onclick=()=>select(a,true);
$('play').onclick=$('motor').onclick=$disc.onclick=toggle;
$('back').onclick=()=>select(a-1);$('forward').onclick=()=>select(a+1);
$('next').onclick=()=>cue(t+1);$('prev').onclick=()=>cue(t-1);
$('spines').onclick=e=>{let r=e.target.getBoundingClientRect();select(clamp(Math.floor((e.clientX-r.x)/r.width*6),0,5))};
$('favorite').onclick=()=>{
 if(favorites.includes(a))favorites=favorites.filter(i=>i!==a);else favorites.push(a);
 try{localStorage.setItem(KEY,JSON.stringify(favorites))}catch{}saved()
};
$('saved').onclick=()=>{
 $('sleeves').innerHTML=favorites.map(id=>'<button><i>'+cover(id)+'</i>'+albums[id][0]+'</button>').join('')||'<p>Tap the heart on a jacket to keep it here.</p>';
 Array.from($('sleeves').children).forEach((el,i)=>{if(el.tagName==='BUTTON')el.onclick=()=>{$('shelf').close();select(favorites[i])}});
 $('shelf').showModal()
};
$('close').onclick=()=>$('shelf').close();
function setVolume(v){
 volume=v;$vol.value=v;if(v)priorVolume=v;
 $('mute').style.opacity=v?1:.48;$('mute').setAttribute('aria-label',v?'Mute':'Unmute');$vol.style.setProperty('--p',v*100+'%');band.volume(v)
}
$('mute').onclick=()=>setVolume(volume?0:priorVolume);
$vol.oninput=()=>setVolume(+$vol.value);
$seek.oninput=()=>{pos=+$seek.value;if(playing)start();else display()};
function seekAll(f){
 let s=clamp(f)*full();t=0;while(t<3&&s>=duration(a,t))s-=duration(a,t++);
 pos=s;display()
}
$arm.onpointerdown=e=>{
 const p=$('pivot').getBoundingClientRect();
 drag={x:p.x+p.width*.5,y:p.y+p.height*.5};pause();
 $arm.setPointerCapture(e.pointerId);$arm.style.transition='none'
};
$arm.onpointermove=e=>{
 if(!drag)return;
 const angle=Math.atan2(drag.x-e.clientX,e.clientY-drag.y)*180/Math.PI;
 seekAll((angle-19.6)/25.4)
};
$arm.onpointerup=$arm.onpointercancel=()=>{if(!drag)return;drag=null;$arm.style.transition='';start()};
$arm.onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();const active=playing;seekAll(fraction()+(e.key==='ArrowRight'?.02:-.02));if(active)start()
};
addEventListener('keydown',e=>{if(e.code==='Space'&&!$('shelf').open&&!['BUTTON','INPUT'].includes(e.target.tagName)){e.preventDefault();toggle()}});
let last=0;
function tick(ms){
 if(playing){
 pos=Math.max(hold,band.position());
 if(pos>=duration(a,t)){if(t===3){pos=0;t=0;playing=false;band.stop();display()}else cue(t+1)}
 turn=(turn+Math.min(100,ms-last)*.2)%360;progress()
 }
 $grooves.style.transform='rotate('+turn+'deg)';last=ms;requestAnimationFrame(tick)
}
window.lab={inspect:()=>({album:a,title:albums[a][0],track:t,name:albums[a][5][t],position:pos,duration:duration(a,t),recordFraction:fraction(),playing,volume,cuing,favorites:[...favorites],shelf:$('shelf').open,dragging:!!drag}),reset:()=>{animation?.cancel();$('shelf').close();pause();a=t=pos=turn=0;cuing=false;drag=null;setVolume(.67);art();display()}};
art();display();setVolume(volume);requestAnimationFrame(tick)
