const $=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.setClearColor(0,0);renderer.autoClear=false;
const canvas=renderer.domElement;$('views').append(canvas);canvas.setAttribute('aria-label','Apartment model. Select a furnished room to look inside.');
const models=[apartment(0),apartment(1)],ortho=new T.OrthographicCamera(-1,1,1,-1,.1,55),eye=new T.PerspectiveCamera(82,1,.055,50),ray=new T.Raycaster();
const target=new T.WebGLRenderTarget(8,8,{depthTexture:new T.DepthTexture(8,8)});
const screen=new T.Scene(),passCam=new T.OrthographicCamera(-1,1,1,-1,0,1),uniforms={colorTex:{value:target.texture},depthTex:{value:target.depthTexture},stepSize:{value:new T.Vector2()}};
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`varying vec2 v;
uniform sampler2D colorTex;
uniform sampler2D depthTex;
uniform vec2 stepSize;
float sampleDepth(vec2 uv){return texture2D(depthTex,uv).x*54.9;}
void main(){
 vec4 c=texture2D(colorTex,v);if(c.a<.001) discard;
 float z=sampleDepth(v),occ=0.;
 float a=fract(sin(dot(gl_FragCoord.xy,vec2(31.64,48.78)))*5832.)*6.283;
 vec2 u=vec2(cos(a),sin(a));
 for(int i=0;i<12;i++){
 float r=.023+float(i)*.017; vec2 t=u*r*stepSize;
 float p=z-sampleDepth(v+t),q=z-sampleDepth(v-t);
 float b=p/sqrt(p*p+r*r),d=q/sqrt(q*q+r*r);
 occ+=max(0.,b+d-.09)*(1.-smoothstep(.27,.96,max(abs(p),abs(q))));
 u=mat2(.362,.932,-.932,.362)*u;
 }
 c.rgb*=max(.32,1.-occ*.116);gl_FragColor=c;
 #include <colorspace_fragment>
}`})));
const initial=()=>({apartment:0,minute:855,playing:false,compare:false,room:null,yaw:0,pitch:-.14});
let state=initial(),dirty=true,tiles=[],pickList=[];
function lights(m){
 const f=(state.minute-300)/840,t=f*PI,day=Math.max(0,Math.sin(t)),dusk=Math.min(1,day*4.4);
 const dx=-Math.cos(t-.365),dz=-Math.sin(t-.365);
 m.sun.position.set(dx,.097+day*.509,dz).multiplyScalar(18);
 m.sun.color.set(0xffb766).lerp(new T.Color(0xffebcb),day*.77);
 m.sun.intensity=day>0?(2.35+day*2.21)*dusk:0;
 m.sky.intensity=.276+1.76*dusk;m.sky.color.set(0x6f92e4).lerp(new T.Color(0xfff6e8),dusk);
 m.lamps.forEach(l=>l.intensity=(1-dusk)*3.45);
 m.scene.getObjectByName('glass').material.color.set(0x1d315c).lerp(new T.Color(0xffffff),dusk);
 m.scene.getObjectByName('lamp').material.color.set(0xffaf5f).lerp(new T.Color(0xc9aa79),dusk);
 return m.rooms.map(([name,x,z,a,[nx,nz],scale])=>({name,value:Math.round(100*scale*day**.56*(.24+.76*Math.max(0,nx*dx+nz*dz)))}))
}
function layout(){
 const W=innerWidth,H=innerHeight,thin=W<680,small=H<550;
 const dpr=Math.min(2,window.devicePixelRatio*1.55,2100/W);
 renderer.setPixelRatio(dpr);renderer.setSize(W,H,false);
 tiles=[];pickList=[];
 const both=state.compare,stack=both&&W/H<.95,interior=state.room!==null;
 let top=interior?0:small?15:thin?110:both||W/H<1.4?78:26,bottom=interior?0:small?66:both||thin?H*.13+126:H*.146;
 let w=both&&!stack?W/2:W,h=(H-top-bottom)/(stack?2:1);
 h=Math.max(h,80);
 for(let i=0;i<(both?2:1);i++){
  let id=both?i:state.apartment,x=i*w*(stack?0:1),y=top+(stack?i*h:0);
  const m=models[id],camera=interior?eye:ortho.clone();
  const extent=Math.max(10.06,13.98*h/w);
  if(interior)camera.aspect=w/h;
  else{
   Object.assign(camera,{left:-extent*w/h/2,right:extent*w/h/2,top:extent/2,bottom:-extent/2});
   camera.position.set(13,12.2,13);camera.lookAt(0,1.34,0)
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  tiles.push({id,x,y,w,h,camera,m});
 }
 target.setSize(Math.ceil(w*dpr),Math.ceil(h*dpr));uniforms.stepSize.value.set(1/(orthoScale()*w/h),1/orthoScale());
 function orthoScale(){return tiles[0].camera.top*2||10}
 $('data').innerHTML=interior?'':tiles.map(({id,m})=>`<div class="card"><strong>${id?'B · East':'A · South'}</strong><small>Relative daylight · illustrative</small>${m.rooms.map(([name],i)=>`<button class="readings" data-id="${id}" data-room="${i}" title="Enter ${name}">${name}<span class="bar"><i id="bar${id}${i}"></i></span></button>`).join('')}</div>`).join('');
 $('data').querySelectorAll('button').forEach(el=>el.onclick=()=>enter(+el.dataset.id,+el.dataset.room));
 dirty=true
}
function render(){
 renderer.setViewport(0,0,innerWidth,innerHeight);renderer.clear();
 const night=Math.max(0,1-Math.max(0,Math.sin((state.minute-300)/840*PI))*4.4);
 for(const {id,x,y,w,h,camera,m} of tiles){
  const bars=lights(m);
  bars.forEach(({value},i)=>{const node=$('bar'+id+i);if(node){node.style.width=value+'%';node.parentNode.parentNode.setAttribute('aria-label','Enter '+bars[i].name+', relative daylight '+value+'%')}})
  if(state.room!==null){
   const [,px,pz]=m.rooms[state.room];eye.position.set(px,1.52,pz);eye.rotation.set(state.pitch,-state.yaw,0,'YXZ');
   m.scene.background=new T.Color(0xffefdb).lerp(new T.Color(0x1d2844),night);renderer.render(m.scene,eye);m.scene.background=null
  }else{
   renderer.setRenderTarget(target);renderer.clear();renderer.render(m.scene,camera);renderer.setRenderTarget(null);
   renderer.setViewport(x,innerHeight-y-h,w,h);renderer.render(screen,passCam)
  }
 }
 const n=Math.round(state.minute),label=[Math.floor(n/60),n%60].map(a=>String(a).padStart(2,0)).join(':');
 $('clock').value=n;$('clock').setAttribute('aria-valuetext',label);$('time').textContent=label;$('needle').style.left=(state.minute-300)/10.2+'%';dirty=false
}
let wasSplit=false;
function ui(){
 const inside=state.room!==null;
 document.body.className=inside?'room':state.compare?'split':'';
 $('a').setAttribute('aria-pressed',!state.compare&&!state.apartment);$('b').setAttribute('aria-pressed',!state.compare&&!!state.apartment);
 $('compare').setAttribute('aria-pressed',state.compare);$('inside').textContent=inside?'↙ Back to plan':'Interior ↗';
 document.querySelector('h1').textContent=inside?models[state.apartment].rooms[state.room][0]:'Sunrooms';
 document.querySelector('header p').textContent=inside?'Apartment '+(state.apartment?'B':'A'):'Residential daylight study';
 $('hint').textContent=inside?'Drag to look around':state.compare?'Select a room to step inside':'Select any room to explore the interior.';
 layout()
}
function enter(id,i){
 wasSplit=state.compare;Object.assign(state,{apartment:id,room:i,compare:false,yaw:models[id].rooms[i][3],pitch:-.14});ui()
}
function choose(id){if(state.room!==null){enter(id,state.room);return}state.apartment=id;state.compare=false;ui()}
$('a').onclick=()=>choose(0);$('b').onclick=()=>choose(1);
$('compare').onclick=()=>{state.room=null;state.compare=!state.compare;ui()};
$('inside').onclick=()=>{if(state.room===null)enter(state.apartment,0);else{state.room=null;state.compare=wasSplit;ui()}};
function play(flag){state.playing=flag;$('play').classList.toggle('active',flag);$('play').setAttribute('aria-label',flag?'Pause day':'Play day')}
$('play').onclick=()=>{if(!state.playing&&state.minute>=1320)state.minute=300;play(!state.playing)};
$('clock').oninput=e=>{play(false);state.minute=+e.target.value;dirty=true};
let drag;
canvas.onpointerdown=e=>{
 if(state.room!==null){drag={x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch};canvas.setPointerCapture(e.pointerId);return}
 for(const {x,y,w,h,id,camera,m} of tiles){
 const u=(e.clientX-x)/w,v=(e.clientY-y)/h;if(u<0||u>1||v<0||v>1)continue;
 ray.setFromCamera({x:u*2-1,y:1-v*2},camera);
 const hit=ray.intersectObjects(m.scene.children,false).find(a=>a.object.name!=='contact');
 if(hit){const {x,z}=hit.point;enter(id,id?z>.06?0:x<.76?1:2:z<.08?0:x>-.72?1:2);break}
 }
}
canvas.onpointermove=e=>{if(!drag)return;state.yaw=drag.yaw+(drag.x-e.clientX)*.006;state.pitch=Math.max(-1.4,Math.min(.6,drag.pitch+(e.clientY-drag.y)*.005));dirty=true};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
addEventListener('keydown',e=>{if(e.key==='Escape'&&state.room!==null)$('inside').click()});
addEventListener('resize',layout);
window.lab={inspect:()=>({...state,unit:state.apartment?'B':'A',time:$('time').textContent,mode:state.compare?'compare':state.room===null?'plan':'interior',daylight:models.map(lights)}),reset:()=>{state=initial();wasSplit=false;play(false);ui();render()}};
ui();let last;
function frame(now){if(state.playing){state.minute+=Math.min(500,now-last||0)*.032;if(state.minute>=1320){state.minute=1320;play(false)}dirty=true}if(dirty)render();last=now;requestAnimationFrame(frame)}
requestAnimationFrame(frame);
