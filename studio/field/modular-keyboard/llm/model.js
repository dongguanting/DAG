'use strict';
const T = THREE, byId = id => document.getElementById(id);
const hero = new URLSearchParams(location.search).get('render') === '1';
document.body.classList.toggle('render', hero);
const canvas = byId('scene');
const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true, preserveDrawingBuffer:true});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.1,1600);
scene.add(new T.HemisphereLight(0xfffaf2,0xe7e4e2,1.84));
const sun = new T.DirectionalLight(0xfff6e7,2.18);
sun.position.set(-190,390,135);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-220,right:220,top:200,bottom:-200,near:5,far:820});
sun.shadow.mapSize.set(2048,2048);
sun.shadow.bias=-.00015;
sun.shadow.normalBias=.27;
sun.shadow.radius=3;
scene.add(sun);
const rim = new T.DirectionalLight(0xe2efff,1.15);
rim.position.set(100,120,-220);
scene.add(rim);

// Millimetres. The same centres drive the plate, PCB sockets and caps.
const pitch=19.05;
function keyboard(wide){
  const rows=[
    [['Esc',1],...'1234567890-=', ['Backspace',2]],
    [['Tab',1.5],...'QWERTYUIOP[]',['\\',1.5]],
    [['Caps',1.75],...'ASDFGHJKL;\'',['Enter',2.25]],
    [['Shift',2.25],...'ZXCVBNM,./',['Shift',wide?1.75:2.75]],
    [['Ctrl',1.25],['Win',1.25],['Alt',1.25],['',6.25]]
  ];
  if(wide){
    rows[0][0]='`';
    rows[0].push('Home');
    rows[1].push('PgUp');
    rows[2].push('PgDn');
    rows[3].push('↑','End');
    rows[4].push('Alt','Fn','Ctrl','←','↓','→');
    rows.unshift(['Esc',...Array.from({length:12},(_,i)=>'F'+(i+1)),'Prt','Ins','Del']);
  }else rows[4].push(...['Alt','Fn','Menu','Ctrl'].map(k=>[k,1.25]));
  const units=wide?16:15, keys=[];
  rows.forEach((row,r)=>{
    let u=0;
    for(const token of row){
      const [label,size]=Array.isArray(token)?token:[token,1];
      keys.push({label,size,x:(u+size/2-units/2)*pitch,z:(r-(rows.length-1)/2)*pitch});
      u+=size;
    }
    if(u!==units) throw Error('Row width mismatch');
  });
  return {keys,w:units*pitch+15,d:rows.length*pitch+15};
}

const surface=(color,metalness=0,roughness=.55)=>new T.MeshStandardMaterial({color,roughness,metalness});
const cream=surface(0xefe7d6), slate=surface(0x48596a), apricot=surface(0xe79962);
const frame=surface(0x3b4753,.53,.39), chamfer=surface(0x849199,.5,.35);
const plateMetal=surface(0x97a2a7,.46,.44), pcb=surface(0x1c4c4a,.15), copper=surface(0xdca35e,.42);
const socket=surface(0x172125), trace=surface(0x36746a,.18);
function part(parent,name,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material);
  m.name=name;
  m.position.set(x,y,z);
  m.castShadow=m.receiveShadow=true;
  parent.add(m);
  return m;
}
// Counterclockwise rounded outlines, reused by the loft and perforated solids.
function outline(w,d,r){
  const points=[];
  for(let j=0;j<4;j++){
    const cx=(j===0||j===3?1:-1)*(w/2-r), cz=(j<2?1:-1)*(d/2-r);
    for(let i=0;i<=5;i++){
      const a=(j+i/5)*Math.PI/2;
      points.push(new T.Vector2(cx+r*Math.cos(a),cz+r*Math.sin(a)));
    }
  }
  return points;
}
function loft(levels){
  const points=[], faces=[];
  const n=outline(1,1,.1).length;
  levels.forEach(([y,w,d,r],j)=>{
    outline(w,d,r).forEach(({x,y:z},i)=>{
      points.push(x,y,z);
      const a=j*n+i,b=j*n+(i+1)%n;
      if(j) faces.push(a-n,a,b,b,b-n,a-n);
      if(i>0&&i<n-1){
        if(!j) faces.push(0,i,i+1);
        if(j===levels.length-1) faces.push(j*n,a+1,a);
      }
    });
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}
function extrude(shape,h){
  const g=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});
  return g.rotateX(-Math.PI/2);
}
function decal(text,w,dark){
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(w*15);
  canvas.height=190;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=dark?'#fff6e6':'#263443';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='600 '+(text.length===1?59:text.length>3?36:42)+'px Arial, sans-serif';
  ctx.fillText(text,canvas.width/2,97,canvas.width-12);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
}
function cap(parent,key,i){
  const {label,size,x,z}=key,w=size*pitch-1.1;
  const accent=['Esc','Enter'].includes(label)||'↑←↓→'.includes(label)&&label;
  const dark=!accent && (label.length>1&&!/^F([1-4]|9|1[0-2])$/.test(label));
  const body=part(parent,'Key_'+(i+1)+'_'+(label.replace(/[^a-z0-9]/gi,'')||'symbol'),loft([
    [0,w-.5,17.45,1.6],[.35,w,17.95,1.85],[1,w,17.95,1.85],
    [8.7,w-2.6,15.35,2],[9.45,w-3.4,14.55,1.8],[9.85,w-4.45,13.5,1.45],
    [10,w-5.3,12.65,1.2],[10,w-6,11.95,1]
  ]),accent?apricot:dark?slate:cream,x,0,z);
  if(label){
    const ink=part(body,'Print',new T.PlaneGeometry(w-5.5,12.5),decal(label,w-5.5,dark),0,10.035);
    ink.rotation.x=-Math.PI/2;
    ink.castShadow=ink.receiveShadow=false;
    ink.userData.print=true;
  }
}
let model, layers, wide=true, exploded=true, yaw, elevation;
function build(){
  if(model){
    scene.remove(model);
    model.traverse(m=>{
      m.geometry?.dispose();
      if(m.userData.print){m.material.map.dispose();m.material.dispose();}
    });
  }
  model=new T.Group();
  scene.add(model);
  layers=['Tray','PCB','Plate','Caps'].map(name=>{
    const group=new T.Group();
    group.name=name;
    model.add(group);
    return group;
  });
  const [base,board,plate,caps]=layers;
  const {w,d,keys}=keyboard(wide);
  part(base,'Base',loft([[0,w-4,d-4,6],[.7,w-1,d-1,7],[1.2,w,d,7],[3,w,d,7]]),frame);
  const rail=new T.Shape(outline(w,d,7));
  rail.holes.push(new T.Path(outline(w-10,d-10,3.6)));
  part(base,'Rim',extrude(rail,8),frame,0,3);
  const bevel=new T.Shape(outline(w-.25,d-.25,7));
  bevel.holes.push(new T.Path(outline(w-1.3,d-1.3,6.5)));
  part(base,'Lip',extrude(bevel,.16),chamfer,0,11);
  part(board,'Circuit',extrude(new T.Shape(outline(w-11,d-11,3)),1.6),pcb);
  const panel=new T.Shape(outline(w-11,d-11,3));
  keys.forEach((key,i)=>{
    const {x,z}=key;
    panel.holes.push(new T.Path(outline(14,14,.55).map(p=>p.add(new T.Vector2(x,-z)))));
    cap(caps,key,i);
    part(board,'Socket_'+i,new T.BoxGeometry(12,1.3,7),socket,x,2.25,z);
    for(const sign of [-1,1]){
      part(board,'Contact_'+i+'_'+sign,new T.CylinderGeometry(1.3,1.3,.25,12),copper,x+sign*3.7,2.95,z);
      part(board,'Via_'+i+'_'+sign,new T.CylinderGeometry(.65,.65,.28,12),socket,x+sign*3.7,2.99,z);
      part(board,'Trace_'+i+'_'+sign,new T.BoxGeometry(.38,.08,7),trace,x+sign*3.7,1.65,z+sign*5.7);
    }
  });
  part(plate,'Switch_plate',extrude(panel,2),plateMetal);
  for(const side of [-1,1])for(const k of [-1,0,1]){
    part(base,'Fastener_'+side+'_'+k,new T.CylinderGeometry(1.36,1.36,.25,16),chamfer,k*(w/2-10),11,side*(d/2-2.65));
    part(base,'Hex_'+side+'_'+k,new T.CylinderGeometry(.68,.68,.27,6),socket,k*(w/2-10),11.02,side*(d/2-2.65));
  }
  arrange();
}
const floor=part(scene,'Shadow',new T.PlaneGeometry(1300,1300),new T.ShadowMaterial({opacity:.145}),0,-.1);
floor.rotation.x=-Math.PI/2;
floor.castShadow=false;
function arrange(){
  const offsets=exploded?[0,19,40,66]:[0,3.4,9.5,12];
  layers.forEach((l,i)=>l.position.y=offsets[i]);
  for(const [id,state] of Object.entries({small:!wide,large:wide,openLayers:exploded,closeLayers:!exploded})){
    byId(id).setAttribute('aria-pressed',state);
  }
  draw();
}
function draw(){
  const {w,d}=keyboard(wide),h=layers[3].position.y+10;
  const width=innerWidth,height=innerHeight,aspect=width/height;
  const ca=Math.abs(Math.cos(yaw)),sa=Math.abs(Math.sin(yaw));
  const space=hero?1:Math.max(.4,1-(document.querySelector('nav').offsetHeight+32)/height);
  const span=Math.max((w*ca+d*sa)/aspect,((d*ca+w*sa)*Math.sin(elevation)+h*Math.cos(elevation))/space)*1.13;
  const center=new T.Vector3(0,h*.5,0);
  camera.position.set(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation)).multiplyScalar(650).add(center);
  camera.lookAt(center);
  Object.assign(camera,{left:-span*aspect/2,right:span*aspect/2,top:span*space/2,bottom:span*(space/2-1)});
  camera.updateProjectionMatrix();
  renderer.render(scene,camera);
}
function resize(){
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  renderer.setSize(innerWidth,innerHeight,false);
  if(model)draw();
}
function reset(){yaw=-.39;elevation=.69;if(model)draw();}
function orbit(dx,dy){
  yaw-=dx*.008;
  elevation=T.MathUtils.clamp(elevation+dy*.008,.08,1.54);
  draw();
}
let last;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=[e.clientX,e.clientY];};
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return;
  orbit(e.clientX-last[0],e.clientY-last[1]);
  last=[e.clientX,e.clientY];
};
canvas.onkeydown=e=>{
  const step={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];
  if(step){e.preventDefault();orbit(...step);}
};
byId('reset').onclick=reset;
byId('small').onclick=()=>{wide=false;build();};
byId('large').onclick=()=>{wide=true;build();};
byId('openLayers').onclick=()=>{exploded=true;arrange();};
byId('closeLayers').onclick=()=>{exploded=false;arrange();};
function serialize(){
  const lines=['# millimetres, Y up'];
  let offset=1;
  model.updateMatrixWorld(true);
  const v=new T.Vector3();
  model.traverse(m=>{
    if(!m.isMesh||m.userData.print)return;
    const {index,attributes:{position}}=m.geometry;
    lines.push('o '+m.parent.name+'_'+m.name);
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);
      lines.push('v '+v.toArray().map(n=>n.toFixed(5)).join(' '));
    }
    const id=i=>offset+(index?index.getX(i):i);
    for(let i=0;i<(index?.count??position.count);i+=3)lines.push('f '+id(i)+' '+id(i+1)+' '+id(i+2));
    offset+=position.count;
  });
  return lines.join('\n')+'\n';
}
byId('save').onclick=()=>{
  const url=URL.createObjectURL(new Blob([serialize()],{type:'text/plain'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='keyboard-'+layers[3].children.length+'.obj';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
};
window.lab={serialize,inspect:()=>({
  layout:wide?'75%':'60%',keyCount:layers[3].children.length,
  cutoutCount:layers[2].children[0].geometry.parameters.shapes.holes.length,
  caseWidth:new T.Box3().setFromObject(layers[0]).getSize(new T.Vector3()).x,
  exploded,yaw,elevation,layerHeights:layers.map(l=>l.position.y)
})};
window.addEventListener('resize',resize);
reset();
resize();
build();
