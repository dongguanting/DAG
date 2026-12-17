'use strict';
const $=id=>document.getElementById(id);
const stage=$('stage'), canvas3D=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
stage.appendChild(canvas3D.domElement);
const scene=new T.Scene(), camera=new T.OrthographicCamera(-6,6,4,-4,.1,150);
scene.add(model);
const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShaderMaterial({
  vertexShader:vert, uniforms:{split:separation},side:T.DoubleSide,
  fragmentShader:`
  varying vec3 w;
  uniform float split;
  float sd(vec2 p, vec2 b,float r) {
    vec2 q=abs(p)-b+r;
    return min(max(q.x,q.y),0.)+length(max(q,vec2(0.)))-r;
  }
  void main(){
    vec2 p=w.xz;
    vec3 c=mix(vec3(.949,.946,.938),vec3(.787,.78,.77),smoothstep(.5,18.,length(p+vec2(3.,2.))));
    float d=sd(p,vec2(4.824,3.147),.442);
    float pen=sd(p-vec2(.23,.24),vec2(4.77,3.1),.51);
    c*=1.-.38*exp(-max(0.,d)*15.)-.19*exp(-max(0.,d)*3.6)-.105*exp(-max(0.,pen)*1.56);
    c-=(fract(sin(dot(p,vec2(572.42,843.41)))*4139.4)-.5)*.012;
    gl_FragColor=vec4(c,1.);
  }`
}));
floor.rotation.x=-Math.PI/2;scene.add(floor);
// Soft contact falloff underneath the case on the porcelain plinth.
const contactShade=new T.Mesh(new T.PlaneGeometry(9.04,5.68),new T.ShaderMaterial({
 vertexShader:vert,uniforms:{split:separation},transparent:true,depthWrite:false,
 fragmentShader:`
 varying vec3 w; uniform float split;
 void main(){
  vec2 q=abs(w.xz-vec2(.044,.078))-vec2(3.39,1.77);
  float d=length(max(vec2(0.),q))-.638;
  float edge=min(4.52-abs(w.x),2.84-abs(w.z));
  gl_FragColor=vec4(.108,.078,.051,(.45-.36*split)*exp(-max(0.,d)*(4.5-3.*split))*smoothstep(0.,.18,edge));
 }`
}));
contactShade.rotation.x=-Math.PI/2;contactShade.position.y=.512;scene.add(contactShade);

const initialYaw=.315, initialPitch=.713;
let yaw=initialYaw,pitch=initialPitch,zoom=1,explode=0,playing=false,phase=0,notes=0,selected='',dirty=true;
const bounds=layers.map(([g])=>new T.Box3().setFromObject(g));
function frame(){
  const aspect=innerWidth/innerHeight;
  const front=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),up=front.clone().cross(right);
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(let i=0;i<bounds.length;i++){
    const b=bounds[i];
    for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
      const point=new T.Vector3(x,y,z).add(layers[i][0].position);
      const X=point.dot(right),Y=point.dot(up);
      x0=Math.min(x0,X); x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y);
    }
  }
  const center=right.clone().multiplyScalar((x0+x1)/2).addScaledVector(up,(y0+y1)/2);
  const limit=innerHeight<520?.756:.794;
  const h=Math.max((x1-x0)/(.932*aspect),(y1-y0)/limit)/zoom;
  center.addScaledVector(up,h*(aspect<.8?-.041:-.022));
  camera.position.copy(center).addScaledVector(front,35);
  camera.lookAt(center);
  camera.left=-h*aspect/2;camera.right=-camera.left;camera.top=h/2;camera.bottom=-h/2;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();dirty=true;
}
function size(){
  canvas3D.setPixelRatio(Math.min(devicePixelRatio,2));
  canvas3D.setSize(innerWidth,innerHeight);frame();
}
window.addEventListener('resize',size); size();
function select(name){
  selected=name;
  for(const mat of Object.values(finishes))mat.uniforms.focus.value=+(mat.owner===name);
  for(const el of $('parts').children)el.setAttribute('aria-pressed',String(el.dataset.part===selected));
  dirty=true;
}
for(const name of Object.keys(parts)){
  const item=document.createElement('button');item.dataset.part=name;item.textContent=name;
  item.onclick=()=>select(selected===name?'':name);$('parts').appendChild(item);
}
const raycaster=new T.Raycaster(),pointers=new Map();
let moved=false, distance=0;
const surface=canvas3D.domElement;
surface.onpointerdown=e=>{
  surface.setPointerCapture(e.pointerId);
  if(!pointers.size)moved=false;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===2){distance=pinch();moved=true;}
};
function pinch(){const [a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1]);}
function magnify(amount){zoom=T.MathUtils.clamp(zoom*amount,.6,3.6);frame();}
surface.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const [px,py]=pointers.get(e.pointerId);
  const dx=e.clientX-px,dy=e.clientY-py;
  if(!moved&&Math.hypot(dx,dy)<3)return;
  moved=true;pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===2){const next=pinch();magnify(next/Math.max(1,distance));distance=next;}
  else{yaw-=dx*.007;pitch=T.MathUtils.clamp(pitch+dy*.006,.1,1.516);frame();}
};
surface.onpointercancel=e=>pointers.delete(e.pointerId);
surface.onpointerup=e=>{
  pointers.delete(e.pointerId);
  if(moved)return;
  raycaster.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera);
  const hits=raycaster.intersectObject(model,true);
  const hit=hits.find(h=>h.object.userData.part!=='Cover')||hits[0];
  const id=hit?.object.userData.part||'';
  select(id===selected?'':id);
};
surface.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.001));},{passive:false});

// One transport clock drives both music and motion. Stop the voices on
// pause, retaining the exact last displayed frame and the score cursor.
let ctx,bus,origin,elapsed=0,queuedUntil=-.001,heardUntil=-.001;
function voice(event,at){
  const hz=261.625565*Math.pow(2,event.idx/12);
  for(const [ratio,gain,duration] of [[1,.082,.98],[2.01,.021,.43],[3.95,.009,.14]]){
    const osc=ctx.createOscillator(),env=ctx.createGain();
    osc.frequency.value=hz*ratio;
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(gain,at+.0035);
    env.gain.exponentialRampToValueAtTime(.00001,at+duration);
    osc.connect(env);env.connect(bus);osc.start(at);osc.stop(at+duration+.02);
  }
}
function eventsBetween(from,to,callback){
  for(let cycle=Math.max(0,Math.floor(from/period));cycle<=Math.floor(to/period);cycle++){
    for(const event of score){
      const t=event.at+cycle*period;
      if(t>from&&t<=to) callback(event,t);
    }
  }
}
function advance(){
  elapsed=Math.max(0,ctx.currentTime-origin);phase=elapsed%period;
  eventsBetween(Math.max(queuedUntil,elapsed-.08),elapsed+.11,(e,t)=>voice(e,Math.max(ctx.currentTime,origin+t)));
  eventsBetween(heardUntil,elapsed,()=>notes++);
  queuedUntil=elapsed+.11;heardUntil=elapsed;
  pose(phase);dirty=true;
}
function music(on){
  if(on===playing)return;
  if(on){
    ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
    ctx.resume();bus=ctx.createGain();bus.connect(ctx.destination);
    origin=ctx.currentTime-elapsed;
    queuedUntil=heardUntil;
  } else if(bus){
    const end=bus;
    end.gain.setTargetAtTime(0,ctx.currentTime,.004);
    setTimeout(()=>end.disconnect(),90);
  }
  playing=on;
  const label=on?'Pause':'Play';
  $('play').setAttribute('aria-label',label);$('play').title=label;
  $('play').querySelector('path').setAttribute('d',on?'M6 5h4v14H6z M14 5h4v14h-4z':'M6 4L20 12 6 20Z');
  $('play').querySelector('span').textContent=label;
}
$('play').onclick=()=>{if(!explode)music(!playing);};
function separate(v){
  if(v>0)music(false);
  explode=v;separation.value=v/100;
  for(const [g,offset] of layers)g.position.copy(offset).multiplyScalar(v/100);
  $('explode').value=v;$('explode').style.setProperty('--value',v+'%');
  $('assembled').setAttribute('aria-pressed',String(v===0));
  $('exploded').setAttribute('aria-pressed',String(v===100));
  $('play').disabled=v>0;
  if(v>0)$('play').title='Assemble to play';
  else $('play').title=playing?'Pause':'Play';
  if(v>0)zoom=Math.min(1,zoom);
  frame();
}
$('explode').oninput=e=>separate(Number(e.target.value));
$('assembled').onclick=()=>separate(0);
$('exploded').onclick=()=>separate(100);
$('reset').onclick=()=>{
  music(false);phase=notes=elapsed=0;queuedUntil=heardUntil=-.001;
  pose(0);yaw=initialYaw;pitch=initialPitch;zoom=1;select('');separate(0);
};
function exportObj(){
  model.updateMatrixWorld(true);
  const chunks=['# Clockwork Music Box, separation '+explode+'%\n'];
  let offset=1;
  for(const [g] of layers){
    chunks.push('o '+g.name+'\ng '+g.name+'\n');
    g.traverse(obj=>{
      if(!obj.isMesh)return;
      const geo=obj.geometry,index=geo.index,vertices=geo.attributes.position;
      const lines=[],point=new T.Vector3();
      for(let i=0;i<vertices.count;i++){
        point.fromBufferAttribute(vertices,i).applyMatrix4(obj.matrixWorld);
        lines.push('v '+point.toArray().map(x=>x.toFixed(6)).join(' '));
      }
      for(let i=0;i<(index?index.count:vertices.count);i+=3){
        lines.push('f '+[i,i+1,i+2].map(j=>offset+(index?index.getX(j):j)).join(' '));
      }
      offset+=vertices.count;chunks.push(lines.join('\n')+'\n');
    });
  }
  const url=URL.createObjectURL(new Blob(chunks,{type:'text/plain'}));
  const a=document.createElement('a');a.href=url;a.download='Clockwork-'+explode+'.obj';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('export').onclick=exportObj;
separate(0);select('');
window.box={
  state:()=>({explode,playing,phase,selected,notes,gear:gears[0].rotor.rotation.y,drum:axle.rotation.x,yaw}),
  clean:hide=>{document.body.classList.toggle('clean',!!hide);dirty=true;}
};
function tick(){
  if(playing)advance();
  if(dirty){canvas3D.render(scene,camera);dirty=false;}
  requestAnimationFrame(tick);
}
tick();
