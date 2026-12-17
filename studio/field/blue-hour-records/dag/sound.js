// A small quartet sequencer. Every phrase is scheduled against the audio clock.
const phrases=[
 [0,2,4,7,11,9,7,4,2,4,7,9,7,4,2,-1],
 [7,9,10,11,14,11,9,5,4,0,4,5,7,4,2,0],
 [11,9,7,4,0,2,4,7,9,12,11,7,4,2,-1,0],
 [0,4,7,11,14,12,11,9,7,4,7,5,4,2,4,0],
 [7,10,12,9,5,7,9,4,2,4,5,7,9,7,4,2],
 [0,7,5,4,2,-1,2,4,7,11,14,12,9,7,4,2]
];
const changes=[
 [0,9,2,7,4,9,2,7],[2,7,0,0,5,4,2,7],[0,0,5,5,4,9,2,7],[5,4,2,0,9,9,2,7]
];
const meter=(a,t)=>60/(albums[a][3]+[0,-13,9,-7][t]);
const duration=(a,t)=>meter(a,t)*4*[24,20,24,16][t];
const band=(()=>{
 let ac,master,bus,noise,timer,origin,step,a,t,beat;
 function init(){
 if(ac){ac.resume();return}
 ac=new AudioContext();ac.resume();
 master=ac.createGain();master.gain.value=.67;
 const compressor=ac.createDynamicsCompressor();compressor.threshold.value=-15;compressor.ratio.value=3.4;
 master.connect(compressor).connect(ac.destination);
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
 const samples=noise.getChannelData(0);let n=426;
 for(let i=0;i<samples.length;i++)samples[i]=(n=Math.imul(1664525,n)+1013904223>>>0)/2147483648-1
 }
 const hz=n=>440*2**((n-69)/12);
 function tone(f,at,d,v,type='sine',attack=.006,bend=0){
 const o=ac.createOscillator(),g=ac.createGain();
 o.type=type;o.frequency.value=f;
 if(bend){o.frequency.setValueAtTime(f+bend,at);o.frequency.exponentialRampToValueAtTime(f,at+.087)}
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(v,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+d);
 o.connect(g).connect(bus);o.start(at);o.stop(at+d+.019)
 }
 function brush(at,d,v,f){
 const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),g=ac.createGain();src.buffer=noise;
 filter.type='highpass';filter.frequency.value=f;
 g.gain.setValueAtTime(v,at);g.gain.exponentialRampToValueAtTime(.0001,at+d);
 src.connect(filter).connect(g).connect(bus);src.start(at,(step%41)*.008,d)
 }
 function event(at,i){
 const bar=Math.floor(i/8),j=i%8,p=changes[t][bar%8],root=albums[a][4],minor=[2,4,9].includes(p),seventh=minor||p===7?10:11;
 const chord=[0,minor?3:4,7,seventh,14],swing=[.63,.61,.51,.58,.66,.54][a];
 if(j%2===0){
 const b=36+root+p+chord[[0,1,2,3][j/2]],f=hz(b>46?b-12:b);
 tone(f,at,beat*1.57,.216,'sine',.013,2.4);tone(f*2,at,beat*.85,.071,'triangle');brush(at,.049,.034,970)
 }
 if(j===0||j===4&&a%2)tone(55,at,.26,.169,'sine',.002,76);
 if(j===2||j===6)brush(at,.35,.08,1320);
 if(j%2===0||j===3||j===7||swing<.55)brush(at,j%2?.075:.19,j%2?.025:.049,6720);
 if([0,3+(a%2),7].includes(j)&&!(bar%2===1&&j===7)){
 for(let k=1;k<5;k++){
 let note=48+root+p+chord[k];if(note>71)note-=12;
 let f=hz(note),time=at+k*.006;
 tone(f,time,j===0?1.69:.94,.069,'sine',.01);tone(f*2.006,time,.36,.016,'sine',.003);tone(f*.998,time,.79,.017,'triangle',.01)
 }}
 const pattern=[[0,2,3,5,6],[1,2,4,6,7],[0,3,4,6],[0,1,3,5,7],[0,2,4,5,6,7],[0,2,3,6]][(a+t+bar%2)%6];
 if(pattern.includes(j)&&(bar%4!==3||j<5)){
 const loc=(Math.floor(bar/2)*3+(bar%2)*8+j+t*4)%16;
 const note=60+root+phrases[a][t===2?15-loc:loc]+(bar%8===6?12:0),f=hz(note),d=beat*(pattern.includes(j+1)?.99:1.9);
 const reed=(a+t)%3===1;
 tone(f,at,d,reed?.116:.104,reed?'triangle':'sine',reed?.05:.012,reed?-7:0);
 tone(f*2,at,d*.64,.029,'sine',.02);tone(f*(reed?3:3.99),at,.222,.013);
 tone(f,at+beat*.73,d*.91,.019)
 }
 }
 function schedule(){
 while(step*beat/2<duration(a,t)-.001){
 let at=origin+beat*(Math.floor(step/2)+(step%2)*[.63,.61,.51,.58,.66,.54][a]);
 if(at>ac.currentTime+.16)break;
 if(at>=ac.currentTime-.017)event(Math.max(at,ac.currentTime+.002),step);step++
 }
 }
 function stop(){
 clearInterval(timer);
 if(bus){const old=bus;bus=null;old.gain.setTargetAtTime(.0001,ac.currentTime,.018);setTimeout(()=>old.disconnect(),190)}
 }
 function play(album,track,pos,volume,delay){
 init();stop();a=album;t=track;beat=meter(a,t);
 bus=ac.createGain();bus.connect(master);
 master.gain.setTargetAtTime(volume,ac.currentTime,.019);
 origin=ac.currentTime-pos+delay;step=Math.floor(pos/beat*2);schedule();timer=setInterval(schedule,38)
 }
 return {stop,play,position:()=>ac.currentTime-origin,volume:value=>{if(master)master.gain.setTargetAtTime(value,ac.currentTime,.022)}}
})();
