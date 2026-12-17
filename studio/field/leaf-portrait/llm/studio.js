'use strict';
const T=THREE, V=(...args)=>new T.Vector3(...args), pi=Math.PI, tau=2*pi;
const {cos,sin,pow,sqrt,exp,abs,max,min}=Math;
const gaussian=(x,width)=>exp(-((x/width)**2));
const limit=x=>max(0,min(x,1));
const mix=(a,b,t)=>a+(b-a)*t;
const root=new T.Group(), parts={};
let active;
function group(name) {
  if(!parts[name]){
    parts[name]=new T.Group();
    parts[name].name=name;
    root.add(parts[name]);
  }
  active=parts[name];
}
let randomSeed=945;
function random(){
  randomSeed=(1664525*randomSeed+1013904223)>>>0;
  return randomSeed/4294967296;
}
const material=(color,roughness=.6,metalness=0,more={})=>
  new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...more});
const materials={};
function mesh(geometry,m,at=[0,0,0],rot=[0,0,0]){
  if(!m.isMaterial) m=materials[m]??=material(m);
  let object=new T.Mesh(geometry,m);
  object.position.set(...at);
  if(rot.length)object.rotation.set(...rot);
  object.castShadow=object.receiveShadow=true;
  object.userData.finish=m;
  active.add(object);
  return object;
}
function oval(at,r,m,rot,n=32) {
  return mesh(new T.SphereGeometry(1,n,max(8,n>>1)).scale(...r),m,at,rot);
}
// Sample a sculpted surface, optionally with a continuous seam and vertex paint.
function grid(m,nu,nv,fn,loop=true,paint){
  let xyz=[],idx=[],colors=[],stride=loop?nu:nu+1;
  for(let j=0;j<=nv;j++){
    for(let i=0;i<stride;i++){
      let u=i/nu,v=j/nv,p=fn(u,v);
      xyz.push(...p);
      if(paint)colors.push(...paint(u,v,p).toArray());
      if(j<nv&&i<nu){
        let a=j*stride+i,b=j*stride+(i+1)%stride;
        idx.push(a,b,a+stride,b,b+stride,a+stride);
      }
    }
  }
  let geo=new T.BufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.computeVertexNormals();
  if(paint){
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    m=m.clone();
    m.vertexColors=true;
  }
  return mesh(geo,m);
}
// Nonuniform cubic Hermite interpolation along an axis.
function sample(rows,h,j){
  let n=rows.length-1,i=0;
  while(i<n-1&&h>rows[i+1][0])i++;
  let a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(n,i+2)];
  let span=c[0]-b[0],t=limit((h-b[0])/span);
  let s=(c[j]-a[j])/(c[0]-a[0]),e=(d[j]-b[j])/(d[0]-b[0]);
  return mix(b[j],c[j],t*t*(3-2*t))+span*t*(1-t)*(s*(1-t)-e*t);
}
function spin(m,rows,change,nu=96,nv=40,paint){
  return grid(m,nu,nv,(u,v)=>{
    let a=u*tau,y=mix(rows[0][0],rows.at(-1)[0],v);
    let radius=sample(rows,y,1),depth=rows[0].length>2?sample(rows,y,2):radius;
    let p=[radius*sin(a),y,depth*cos(a)+(rows[0].length>3?sample(rows,y,3):0)];
    return change?change(p,a,v):p;
  },true,paint);
}
// Parallel transport around a centerline. Each knot stores x,y,z, half-width, half-depth.
function lock(m,knots,up=[0,0,1],n=24,k=12,paint,flute=0){
  let line=new T.CatmullRomCurve3(knots.map(p=>V(...p.slice(0,3))));
  let rows=knots.map((p,i)=>[i/(knots.length-1),p[3],p[4]??p[3]]);
  let frames=[],normal=V(...up);
  for(let j=0;j<=n;j++){
    let t=j/n,tangent=line.getTangent(t);
    let side=V().crossVectors(normal,tangent);
    if(side.length()<.001)side.crossVectors(abs(tangent.x)<.8?V(1,0,0):V(0,1,0),tangent);
    side.normalize();
    normal=V().crossVectors(tangent,side).normalize();
    frames.push([line.getPoint(t),side.multiplyScalar(max(.0005,sample(rows,t,1))),normal.clone().multiplyScalar(max(.0005,sample(rows,t,2)))]);
  }
  return grid(m,k,n,(u,v)=>{
    let [p,s,a]=frames[Math.round(v*n)],r=1+flute*cos(10*tau*u);
    return p.clone().addScaledVector(s,r*cos(tau*u)).addScaledVector(a,r*sin(tau*u)).toArray();
  },true,paint);
}
function stroke(m,path,r,n=24,k=8){
  return lock(m,path.map((p,i)=>[...p.slice(0,3),typeof r==='function'?r(i/(path.length-1)):r]),[0,0,1],n,k);
}
function points(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n))}
function base(m,w,h,d,y=0){
  let bevel=min(.055,h*.18);
  let shape=[[.0001,0],[w-bevel,0],[w-.27*bevel,.25*bevel],[w,bevel],[w,h-bevel],[w-.27*bevel,h-.25*bevel],[w-bevel,h],[.0001,h]];
  grid(m,128,7,(u,v)=>{
    let [r,e]=shape[Math.round(v*7)];
    return [r*sin(u*tau),y+e,d/w*r*cos(u*tau)];
  });
}
function exhibit({angle=12,pitch=4,mid,edge,ambient=1.25}={}){
  const $=s=>document.querySelector(s);
  const clean=new URLSearchParams(location.search).get('render')==='1';
  document.body.classList.toggle('clean',clean);
  if(mid)document.body.style.setProperty('--mid',mid);
  if(edge)document.body.style.setProperty('--edge',edge);
  $('h1').textContent=document.title;
  Object.keys(parts).forEach(name=>$('#part').add(new Option(name,name)));
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const canvas=renderer.domElement;
  $('#studio').append(canvas);
  let scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
  scene.add(root,new T.HemisphereLight(0xfff7f4,0xb9b6c3,ambient));
  let bounds=new T.Box3().setFromObject(root,true);
  let span=bounds.getSize(V()).length();
  function sun(color,power,x,y,z,shadows=false){
    let l=new T.DirectionalLight(color,power);
    l.position.set(x,y,z);
    l.castShadow=shadows;
    if(shadows){
      let r=span*.52;
      l.target.position.copy(bounds.getCenter(V()));scene.add(l.target);
      Object.assign(l.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:.1,far:40});
      l.shadow.mapSize.set(2048,2048);
      l.shadow.normalBias=.012;
      l.shadow.bias=-.00012;
    }
    scene.add(l);
  }
  sun(0xffedda,2.15,-6,11,8,true);
  sun(0xc4e1ff,.72,7,4,5);
  sun(0xfff5ea,2.7,4,7,-6);
  let contact=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 st; void main(){float d=length(st-.5);gl_FragColor=vec4(.01,.015,.04,.72*exp(-23.*d*d)*(1.-smoothstep(.3,.5,d)));}'
  }));
  let platform=new T.Box3().setFromObject(parts.Plinth,true);
  contact.scale.set(platform.getSize(V()).x*1.9,.55,1);
  scene.add(contact);
  let yaw,tilt,zoom,clay,part,center,extent;
  const unpainted=material(0xddc8ae,.85);
  function fit(){
    const b=new T.Box3().setFromObject(parts[part]||root,true);
    center=b.getCenter(V());extent=b.getSize(V());
  }
  function draw(){
    let width=innerWidth||1,height=innerHeight||1,aspect=width/height;
    let az=yaw*pi/180,el=tilt*pi/180;
    let right=V(cos(az),0,-sin(az)),up=V(-sin(az)*sin(el),cos(el),-cos(az)*sin(el));
    let l=Infinity,r=-Infinity,t=-Infinity,b=Infinity,temp=V();
    root.traverseVisible(o=>{
      if(!o.isMesh)return;
      const p=o.geometry.attributes.position;
      for(let i=0;i<p.count;i+=3){
        temp.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).sub(center);
        let a=temp.dot(right),d=temp.dot(up);
        l=min(l,a);r=max(r,a);b=min(b,d);t=max(t,d);
      }
    });
    const focus=center.clone().addScaledVector(right,(r+l)/2).addScaledVector(up,(b+t)/2);
    let h=max(t-b,(r-l)/aspect);
    h*=(!clean&&width<=1000?max(1.16,height/max(100,height-110)):1.075)/zoom;
    Object.assign(camera,{left:-h*aspect/2,right:h*aspect/2,top:h/2,bottom:-h/2});
    camera.position.setFromSphericalCoords(28,pi/2-el,az).add(focus);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    contact.quaternion.copy(camera.quaternion);
    contact.visible=!part&&tilt>=0;
    contact.position.set(0,bounds.min.y,0).addScaledVector(V().subVectors(camera.position,center).normalize(),-1.5);
    renderer.render(scene,camera);
    document.querySelectorAll('[data-angle]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.angle)===yaw));
  }
  function update(){
    Object.entries(parts).forEach(([name,obj])=>{
      obj.visible=!part||name===part;
      obj.children.forEach(o=>o.material=clay?unpainted:o.userData.finish);
    });
    $('#part').value=part;
    $('#clay').setAttribute('aria-pressed',clay);
    fit();draw();
  }
  function reset(){
    yaw=angle;tilt=pitch;zoom=1;part='';clay=false;
    update();
  }
  function resize(){
    renderer.setPixelRatio(min(2,devicePixelRatio));
    renderer.setSize(innerWidth,innerHeight);
  }
  function obj(){
    let blocks=[],offset=1;
    root.updateMatrixWorld(true);
    root.traverseVisible(o=>{
      if(!o.isMesh)return;
      let lines=['g '+o.parent.name.replace(/\W+/g,'_')],geo=o.geometry,p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        let a=V().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray();
        if(!a.every(Number.isFinite))throw Error('Invalid vertex');
        lines.push('v '+a.map(v=>v.toFixed(6)).join(' '));
      }
      const ids=geo.index.array;
      for(let i=0;i<ids.length;i+=3)lines.push('f '+(offset+ids[i])+' '+(offset+ids[i+1])+' '+(offset+ids[i+2]));
      offset+=p.count;
      blocks.push(lines.join('\n')+'\n');
    });
    let a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(blocks,{type:'text/plain'}));
    a.download=(document.title+' '+part).trim().replace(/ /g,'_')+'.obj';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
  $('#part').onchange=e=>{part=e.target.value;zoom=1;update()};
  $('#reset').onclick=reset;
  $('#clay').onclick=()=>{clay=!clay;update()};
  $('#export').onclick=obj;
  document.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{yaw=+b.dataset.angle;tilt=2;draw()});
  const fingers=new Map(),dist=()=>[...fingers.values()].reduce((a,b)=>a.distanceTo(b));
  const magnify=f=>zoom=min(5,max(.5,zoom*f));
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))};
  canvas.onpointermove=e=>{
    let p=fingers.get(e.pointerId);
    if(!p)return;
    if(fingers.size===1){
      yaw-=(e.clientX-p.x)*.38;
      tilt=min(80,max(-80,tilt+(e.clientY-p.y)*.32));
      p.set(e.clientX,e.clientY);
    }else if(fingers.size===2){
      let d=dist();p.set(e.clientX,e.clientY);
      if(d>0)magnify(dist()/d);
    }
    draw();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>fingers.delete(e.pointerId);
  canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(exp(-e.deltaY*.001));draw()},{passive:false});
  window.onresize=()=>{resize();draw()};
  resize();reset();
  window.lab={reset,inspect:()=>({title:document.title,yaw,tilt,zoom,clay,part,parts:Object.keys(parts),meshes:Object.values(parts).reduce((s,p)=>s+p.children.length,0)})};
}
