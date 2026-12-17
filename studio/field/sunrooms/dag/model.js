// Dimensions in model metres. Pack static meshes by finish, with grain mapped in local space.
const T=THREE, PI=Math.PI, V=T.Vector3;
let seed=42;
const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
function surface(kind){
 const c=document.createElement('canvas'),n=c.width=c.height=512,g=c.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,n,n);
 if(kind==='glass'){
   const sky=g.createLinearGradient(0,0,0,n);sky.addColorStop(0,'#d2deef');sky.addColorStop(.6,'#fff4da');sky.addColorStop(1,'#ddd4c3');g.fillStyle=sky;g.fillRect(0,0,n,n);
   for(let i=0;i<10;i++){let x=i*56,y=260+rand()*180;g.fillStyle='#73635521';g.fillRect(x,y,56,n);g.fillStyle='#fff5cf84';for(let j=0;j<7;j++)for(let k=0;k<3;k++)g.fillRect(x+6+k*17,y+8+j*23,8,12)}
 }else if(kind==='contact'){
  g.clearRect(0,0,n,n);let d=g.createRadialGradient(256,256,0,256,256,256);d.addColorStop(0,'#251507ba');d.addColorStop(.65,'#25150761');d.addColorStop(1,'#25150700');g.fillStyle=d;g.fillRect(0,0,n,n)
 }else{
 let wood=kind==='wood',weave=kind==='cloth',rug=kind==='rug';
 if(wood)for(let i=0;i<2000;i++){
  let x=rand()*640-128,y=rand()*512;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+50,y-3,x+80,y+5,x+330*rand(),y+2);g.lineWidth=rand()*2;g.strokeStyle='rgba(67,32,9,'+rand()*.14+')';g.stroke()
 }
 let a=g.getImageData(0,0,n,n);
 for(let i=0;i<a.data.length;i+=4){
 let x=i/4%n,y=i/4/n|0,k=.99-rand()*(weave||rug?.31:wood?.13:.09);
 if(weave)k-=((x+y)%2)*.09;
 if(rug){let b=Math.min(x,y,511-x,511-y),h=Math.abs((x%64)-32)+Math.abs((y%64)-32);
 if(b<4||b>9&&b<14||b>25&&b<29||h<13||h>23&&h<27||h>34&&h<39)k*=.76;if(b>15&&b<24)k*=.67+rand()*.3}
 for(let j=0;j<3;j++)a.data[i+j]*=k
 }g.putImageData(a,0,0)
 }
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const tex=Object.fromEntries(['wood','cloth','wall','rug','glass','contact'].map(k=>[k,surface(k)]))
function apartment(unit){
 seed=unit?25:81;
 const scene=new T.Scene(),packs={},lamps=[],rooms=[];
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,10,7),cyl=new T.CylinderGeometry(1,1,1,16),circle=new T.PlaneGeometry();
 const m=new T.Matrix4(),q=new T.Quaternion(),pos=new V(),v=new V(),nor=new V(),nmat=new T.Matrix3(),e=new T.Euler(),col=new T.Color();
 let base=new T.Matrix4();
 function frame(x,y,z,r,fn){
 const old=base;base=old.clone().multiply(new T.Matrix4().makeRotationY(r).setPosition(x,y,z));fn();base=old
 }
 function mesh(geo,x,y,z,w,h,d,c,k='wall',r=0,rx=0,rz=0){
 const a=packs[k]??={p:[],n:[],uv:[],c:[],i:[]},o=a.p.length/3,b=geo.attributes;
 q.setFromEuler(e.set(rx,r,rz,'YXZ'));m.compose(pos.set(x,y,z),q,v.set(w,h,d)).premultiply(base);nmat.getNormalMatrix(m);col.set(c)
 for(let i=0;i<b.position.count;i++){
   v.fromBufferAttribute(b.position,i).applyMatrix4(m);nor.fromBufferAttribute(b.normal,i).applyMatrix3(nmat).normalize();
   a.p.push(v.x,v.y,v.z);a.n.push(nor.x,nor.y,nor.z);a.c.push(col.r,col.g,col.b);
   let u=b.uv.getX(i),t=b.uv.getY(i);
   if(geo===cube&&!['rug','glass'].includes(k)){
     let sx=b.normal.getX(i)?d:w,sy=b.normal.getY(i)?d:h;
     if(sx<sy&&k==='wood'){[u,t]=[t,u];[sx,sy]=[sy,sx]}
     u=u*sx*.65+x;t=t*sy*.65+z+y
   }
   a.uv.push(u,t)
 }
 for(const i of geo.index.array)a.i.push(i+o)
 }
 const box=(...a)=>mesh(cube,...a),oval=(...a)=>mesh(ball,...a);
 function tube(x,y,z,r,h,c,k='wall',rx=0,rz=0){mesh(cyl,x,y,z,r,h,r,c,k,0,rx,rz)}
 function contact(x,y,z,w,d){mesh(circle,x,y+.008,z,w,d,1,0xffffff,'contact',0,-PI/2)}
 function pad(x,y,z,w,h,d,c,r=0,rx=0,rz=0){
 let g=new T.BoxGeometry(w,h,d,6,6,6),p=g.attributes.position,n=g.attributes.normal,l=Math.min(w,h,d)*.31,b=new V(w/2-l,h/2-l,d/2-l),low=b.clone().negate();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);nor.copy(v).sub(pos.copy(v).clamp(low,b)).normalize();pos.addScaledVector(nor,l);p.setXYZ(i,pos.x,pos.y,pos.z);n.setXYZ(i,nor.x,nor.y,nor.z)}
 mesh(g,x,y,z,1,1,1,c,'cloth',r,rx,rz)
 }
 const ivory=0xeadcc5,paint=0xfff3da,oak=0xb88551,wal=0x795035,edge=0x583b28,brass=0xc1924f,ink=0x292722,cream=0xf2dfbc;
 const pick=a=>a[Math.floor(rand()*a.length)];
 function wood(x,y,z,w,h,d,c=oak,r=0){box(x,y,z,w,h,d,c,'wood',r)}
 function panel(x,y,z,w,h,d){box(x,y,z,w,h,d,ivory)}
 function wall(x,w,h=3.05){panel(x,h/2,0,w,h,.24);wood(x,.09,0,w,.18,.29,ivory);wood(x,.19,0,w,.026,.303,paint)}
 function windowBay(x,w){
  frame(x,0,0,0,()=>{
   panel(0,.23,0,w,.46,.24);panel(0,2.935,0,w,.23,.24);
   wood(0,.46,.05,w+.16,.075,.36,paint);
   for(let i of [-1,1]){
    wood(i*(w/2-.045),1.64,.025,.09,2.36,.19,cream);
    wood(i*(w/2+.024),1.64,.13,.08,2.46,.08,paint);
    wood(i*(w/2+.063),1.64,.166,.024,2.48,.026,cream);
    wood(0,1.64+1.18*i,.11,w+.16,.09,.14,paint)
   }
   box(0,1.64,-.045,w,2.35,.01,0xffffff,'glass');
   for(let i=-2;i<=2;i++){wood(i*w/6,1.64,-.085,.03,2.31,.052,paint);wood(0,1.64+.386*i,-.081,w-.11,.023,.053,paint)}
   for(let i=-2;i<=2;i++)wood(i*w/6,1.64,.032,i%2===0?.049:.024,2.31,.083,paint);
   for(let i=-2;i<=2;i++)wood(0,1.64+.386*i,.038,w-.11,.027,.065,paint);
   for(let i of [-1,1])tube(i*.065,1.61,.091,.015,.14,brass)
  })
 }
 function facade(len,bays){let x=-len/2;for(let [a,w] of bays){let t=a-w/2-x;wall(x+t/2,t);windowBay(a,w);x=a+w/2}wall((len/2+x)/2,len/2-x)}
 function art(x,y,w,h){
  frame(x,y,.152,0,()=>{
  wood(0,0,0,w,h,.043,edge);box(0,0,.025,w-.05,h-.05,.01,paint);box(0,0,.032,w*.69,h*.67,.009,0xd8c6a6);
  for(let i=0;i<11;i++)oval((rand()-.5)*w*.42,(rand()-.5)*h*.4,.04,w*rand()*.13,h*.11,.006,pick([0x988064,0x766445,0xc0ab84,0x615640]),'wall',0,0,rand()*3)
  })
 }
 function plant(x,y,z,s){
 contact(x,y,z,s*.76,s*.71);
 tube(x,y+s*.133,z,.141*s,.26*s,0x9c6a38,'wood');tube(x,y+s*.236,z,.166*s,.055*s,0xb2864a,'wood');tube(x,y+s*.267,z,.142*s,.01*s,edge)
 for(let i=0;i<28;i++){
  let r=i*2.4,u=.1+rand()*.18,l=.31+rand()*.52;
  frame(x,y,z,r,()=>{
   tube(0,s*(.27+l*.46),u*s*.46,.006*s,l*s,0x57532b,'wood',u/l)
   for(let f of [-1,1])oval(f*.047*s,s*(l+.228),u*s,s*.055,s*.171,s*.028,pick([0x475124,0x808442,0x66722b,0x36471f,0x93934d]),'wall',f*.68,1+rand(),f*.17)
  })
 }
 }
 function lamp(x,y,z){
 tube(x,y+.022,z,.133,.045,brass);tube(x,y+.22,z,.023,.4,edge);
 mesh(new T.CylinderGeometry(.13,.203,.246,22),x,y+.49,z,1,1,1,cream,'lamp');tube(x,y+.61,z,.033,.044,brass);
 const l=new T.PointLight(0xffb258,0,4,1.6);l.position.set(x,y+.41,z).applyMatrix4(base);scene.add(l);lamps.push(l)
 }
 function books(x,y,z,n=3){
 for(let i=0;i<n;i++)frame(x,y+i*.058+.03,z,rand()*.38,()=>{
  wood(0,0,0,.44,.058,.29,pick([0x67513d,0xe9d6b0,0x37403b,0x8d4926]));box(0,0,.012,.423,.039,.292,cream)
 })
 }
 function cabinet(x,z,w,h){
 frame(x,0,z,0,()=>{
 contact(0,0,0,w*1.4,1.1);
 for(let u of [-1,1])for(let v of [-1,1])wood(u*(w/2-.09),.11,v*.22,.093,.22,.093,edge)
 wood(0,h/2+.05,0,w-.06,h-.14,.54,wal);wood(0,h-.035,0,w,.07,.611,oak);
 for(let i=0;i<3;i++)for(let j=0;j<2;j++){
 const a=(i-1)*(w-.12)/3,b=.145+(j+.5)*(h-.25)/2;
 wood(a,b,.274,(w-.18)/3,(h-.29)/2,.049,j?oak:0x976037);oval(a,b,.318,.041,.033,.03,brass)
 }
 })
 }
 function shelves(x,w){
 frame(x,0,.354,0,()=>{
 contact(0,0,0,w*1.5,1.4);wood(0,1.262,-.191,w,2.524,.055,edge)
 for(let i of [-1,1])wood(i*w*.5,1.28,0,.082,2.56,.472,wal)
 for(let i=0;i<=6;i++){
 let h=.096+i*.406;
 wood(0,h,0,w+.13,.068,.467,wal)
 if(i===6)break;
 for(let j=-w/2+.052;j<w/2-.131;){
 let a=.033+rand()*.074,b=.223+rand()*.105;
 wood(j+a/2,h+b/2+.034,.012,a,b,.301,pick([0x645341,0x63422b,0x39372f,0xab753e,0x564333,0x4d554e,0x875337,0xc6ac84]))
 for(let k of [.078,b-.018])wood(j+a/2,h+k,.167,a*.82,.009,.007,brass);j+=a+.009
 }
 }
 })
 }
 function chair(x,z,r){
 frame(x,0,z,r,()=>{
 contact(0,0,0,.78,.73);
 for(let i of [-1,1])for(let j of [-1,1])box(i*.198,.233,j*.19,.046,.471,.049,wal,'wood',0,j*.075,-i*.1)
 wood(0,.448,0,.502,.069,.483,wal);pad(0,.49,0,.501,.059,.469,0xca9760);
 for(let i of [-1,1])wood(i*.193,.687,.205,.043,.459,.048,wal)
 pad(0,.843,.204,.502,.369,.071,0xc49868,0,.11)
 })
 }
 function vase(x,y,z,s){
 oval(x,y+.111*s,z,.127*s,.157*s,.127*s,cream);tube(x,y+.244*s,z,.057*s,.139*s,cream);
 for(let i=0;i<17;i++)frame(x,y,z,2.4*i,()=>{
 let a=.05+rand()*.56,b=.16+rand()*.24;tube(0,(.27+b*.5)*s,a*b*.5*s,.005*s,b*s,0x696432,'wall',a);
 oval(0,(.27+b)*s,b*a*s,.035*s,.049*s,.04*s,pick([0xcda044,0xf2d7a3,0x7b7835]))
 })
 }
 function dining(x,z){
 frame(x,0,z,0,()=>{
 contact(0,0,0,4.3,2.7);wood(0,.783,0,2.84,.098,1.47,0xc58f5d);wood(0,.673,0,2.63,.134,1.24,wal)
 for(let u of [-1,1])for(let v of [-1,1])wood(u*1.27,.38,v*.587,.098,.76,.099,wal)
 for(let u of [-1,1]){
 for(let j=-1;j<=1;j++)chair(j*.85,.94*u,u===1?0:PI);
 chair(1.627*u,0,u*PI/2)
 for(let j of [-1,1]){
 let a=u*.847,b=j*.418;
 tube(a,.855,b,.172,.029,cream);tube(a,.869,b,.138,.012,0xe1caaa);tube(a+.222,.91,b-.098,.063,.158,paint);
 wood(a-.214,.842,b,.022,.016,.219,brass)
 }
 }
 vase(.045,.831,.085,1.09);plant(-.39,.831,-.121,.54)
 })
 }
 function couch(x,z,r,c){
 frame(x,0,z,r,()=>{
 contact(0,0,0,1.84,3.99)
 for(let i of [-1,1])for(let j of [-1,1])wood(i*.345,.078,j*1.254,.127,.155,.124,edge)
 pad(0,.265,0,1,.339,2.862,c);pad(-.43,.585,0,.237,.841,2.85,c)
 for(let i of [-1,1]){
 pad(0,.476,i*1.397,1.047,.785,.19,c)
 pad(.089,.519,i*.639,.813,.238,1.265,c)
 pad(-.219,.82,i*.641,.251,.627,1.26,c,0,0,.19)
 pad(.064,.858,i*.923,.218,.525,.519,i===1?0xd7b888:0xd5c8ae,.33*i,.41*i,.26)
 }
 })
 }
 function lounge(x,z){
 frame(x,0,z,0,()=>{
 box(0,.019,0,3.398,.031,3.884,0xe7cda3,'rug');
 couch(-1.53,0,0,0x516a72);couch(1.529,0,PI,0x617a7d)
 contact(0,.034,0,1.46,2.1)
 wood(0,.426,0,.865,.086,1.552,0xcb9c65)
 for(let i of [-1,1])for(let j of [-1,1])wood(i*.322,.227,j*.66,.07,.452,.07,wal)
 vase(.012,.47,-.282,.91);books(.068,.47,.313,2);
 tube(-.217,.54,.16,.077,.15,paint);
 })
 }
 // Floorboards with staggered ends, perimeter returns and skirtings.
 box(0,-.199,0,9.2,.353,10.2,ivory)
 box(0,-.043,0,9,.035,10,edge)
 for(let j=0;j<50;j++){
 let left=-4.5;
 while(left<4.49){let w=Math.min(4.5-left,left===-4.5?.62+rand()*2.913:2.49+rand()*.982);
 wood(left+w/2,-.019,-4.9+j*.2,w-.006,.038,.197,pick([0xb68150,0xbc8855,0xc5905d,0xab7346,0xbb8754,0xc08c56]));left+=w}
 }
 frame(0,0,-4.98,0,()=>{
 facade(8.97,unit?[[-2.86,1.8],[1.21,1.55]]:[[-2.85,1.73],[0,1.73],[2.85,1.73]]);
 art(-1.41,1.846,.496,.648);art(unit?2.93:1.46,1.846,.499,.646);
 if(unit){cabinet(1.8,.537,2.44,.795);lamp(2.56,.795,.502);books(1.88,.795,.54);plant(1.04,.795,.54,.72)}
 else{cabinet(0,.54,2.51,.777);plant(-.871,.777,.54,.691);lamp(.881,.777,.54);books(.222,.777,.53)}
 })
 frame(-4.48,0,0,PI/2,()=>{
 facade(10.2,unit?[[-3.65,1.5],[-1.546,1.38],[1.62,1.38],[3.42,1.38]]:[[2.24,2.24]]);
 if(!unit){shelves(-3.82,1.408);shelves(-1.953,1.455);art(-.48,1.82,.664,.813);cabinet(-.404,.495,1.191,.664);lamp(-.472,.664,.52)}
 else{cabinet(-2.58,.58,2.47,.69);books(-2.08,.69,.6);plant(-3.2,.69,.59,.91);lamp(-2.54,.69,.54)}
 })
 frame(4.479,0,0,-PI/2,()=>{
 wall(-3.98,2.2);windowBay(-2.218,1.324);wall(-1.17,.78);wall(2.115,5.77,.196)
 })
 frame(0,0,4.978,PI,()=>{
 if(!unit){
 wall(3.919,1.137);windowBay(2.78,1.141);wall(1.496,1.431);wall(-1.846,5.256,.17)
 }else{wall(2.8,3.4,.21);wall(-.227,2.649,.51);wall(-3.05,3,2.19);art(-2.97,1.36,.64,.82)}
 })
 function door(x,z,r){frame(x,0,z,r,()=>{
 wood(0,1.09,0,1.059,2.18,.141,wal);
 for(let y of [.581,1.568]){wood(0,y,.087,.82,.911,.045,oak);wood(0,y,.101,.719,.807,.05,0x916138)}
 for(let u of [-1,1])wood(u*.572,1.128,0,.093,2.255,.212,ivory)
 wood(0,2.228,0,1.237,.095,.211,ivory);oval(.382,.951,.148,.058,.058,.058,brass)
 })}
 plant(-3.756,0,-4.249,1.707);
 if(!unit){
 frame(-2.52,0,.091,0,()=>{wall(-1.358,1.171);wall(.766,1.194,2.398);art(-1.359,1.77,.596,.734)})
 frame(-.721,0,2.52,PI/2,()=>{wall(.981,2.899,1.381);wall(-1.972,.987,1.328)})
 frame(1.69,0,.09,0,()=>wall(-.294,4.21,1.095))
 door(.242,4.965,0);
 cabinet(-3.87,-2.316,.799,.747);books(-3.86,.747,-2.31)
 box(-1.932,.018,-2.31,2.629,.027,3.538,0xe7d1a8,'rug');
 dining(1.527,-2.316);lounge(1.857,2.587);plant(2.929,0,.77,1.012)
 box(-2.456,.018,2.553,2.345,.027,3.002,0xd7bf9d,'rug');
 cabinet(-2.74,2.576,1.921,.759);books(-3.249,.759,2.579);vase(-2.189,.759,2.581,.763);chair(-2.628,3.226,0);
 plant(-1.28,0,.762,1.004)
 lamp(2.062,0,.715)
 rooms.push(['Dining',1.79,-.841,-.12,[0, -1],1],['Lounge',.168,4.182,.68,[0,-1],.49],['Library',-1.221,4.25,-.82,[0,1],.8])
 }else{
 frame(.762,0,-2.511,PI/2,()=>{wall(1.57,1.841);wall(-1.211,1.642,1.479);art(1.38,1.603,.637,.845)})
 frame(0,0,.061,0,()=>{wall(-3.039,2.921,1.33);wall(.059,.88,1.319);wall(2.831,3.345,1.01)})
 frame(2.514,0,3.836,0,()=>{shelves(0,1.814)})
 door(3.831,4.926,0)
 lounge(-1.875,-2.311);plant(-.753,0,-4.144,.92);lamp(-1.716,0,-4.323)
 dining(-1.347,2.46);plant(-3.757,0,4.276,1.39);
 frame(3.923,0,2.065,-PI/2,()=>{cabinet(0,0,2.633,.71);lamp(.878,.71,0);books(-.557,.71,.021)})
 box(2.631,.019,-2.278,2.789,.031,2.888,0xd2b38a,'rug')
 cabinet(2.629,-2.148,2.144,.75);books(1.921,.75,-2.211);vase(3.21,.75,-2.11,.8);chair(2.582,-1.407,0)
 rooms.push(['Dining',.966,4.233,-.938,[-1,0],1],['Lounge',-.315,-.576,-.775,[-.81,-.59],1],['Library',1.43,-.677,.637,[1,0],.77])
 }
 for(let [k,a] of Object.entries(packs)){
 const g=new T.BufferGeometry();for(let [key,t,size] of [['position','p',3],['normal','n',3],['color','c',3],['uv','uv',2]])g.setAttribute(key,new T.Float32BufferAttribute(a[t],size));g.setIndex(a.i);
 const flat=k==='glass'||k==='lamp'||k==='contact',mat=new (flat?T.MeshBasicMaterial:T.MeshLambertMaterial)({vertexColors:true,map:tex[k]||null,transparent:k==='contact',depthWrite:k!=='contact'});
 const item=new T.Mesh(g,mat);item.castShadow=item.receiveShadow=!flat;scene.add(item);item.name=k
 }
 const sun=new T.DirectionalLight(0xffe2b5,2),sky=new T.HemisphereLight(0xfff2e1,0xb39a85,1.55);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-7.4,right:7.4,bottom:-7.4,top:7.4,near:1,far:42});sun.shadow.bias=-.000095;sun.shadow.normalBias=.009;
 scene.add(sky,sun);
 return {scene,sun,sky,rooms,lamps}
}
