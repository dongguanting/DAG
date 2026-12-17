'use strict'
const T=THREE, V=(...a)=>new T.Vector3(...a), PI=Math.PI, tau=PI*2, {sin,cos,sqrt,pow,abs,max,min,exp}=Math
const clamp=x=>max(0,min(1,x)), lerp=(a,b,t)=>a+(b-a)*t, gauss=x=>exp(-x*x)
const $=id=>document.querySelector(id)
const model=new T.Group(),groups={},palette={},canvas=$('canvas')
let current
function part(name){
  if(!groups[name]){
    groups[name]=new T.Group()
    groups[name].name=name
    model.add(groups[name])
    $('#part').add(new Option(name,name))
  }
  current=groups[name]
}
function mat(color,roughness=.54,metalness=0,extras={}){
  const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...extras})
  m.onBeforeCompile=sh=>{
    sh.vertexShader='attribute float cavity; varying float shade; varying vec3 local;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshade=cavity;local=(modelMatrix*vec4(position,1.)).xyz;')
    sh.fragmentShader='varying float shade; varying vec3 local;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 R=reflect(vec3(0.,0.,-1.),normal);
      vec3 p=fract(local*.2131);
      p+=dot(p,p.yzx+19.12);
      float grain=fract((p.x+p.y)*p.z)-.5;
      if(metalness>.2){
        float strips=.038+.12*smoothstep(-.7,.8,R.y)+1.05*exp(-8.4*pow(abs(R.x-.17),2.))+.41*exp(-12.*pow(abs(R.x-.96),2.))+.55*exp(-17.*pow(abs(R.x+.7),2.))-.027*exp(-90.*pow(abs(R.y+.16),2.));
        float brush=fract(sin(dot(floor(local*vec3(.08,2.,.06)),vec3(5.143,18.352,12.435)))*12142.213);
        outgoingLight=mix(outgoingLight,vec3(.96,.985,1.03)*strips,.83)+vec3(.075*(brush-.5)+grain*.055);
      }
      outgoingLight*=mix(vec3(.97,.79,.71),vec3(1.),shade)*pow(shade,1.27);
      if(roughness>.70){
        float weave=sin(local.y*3.7+sin(local.x*.1))*cos((local.x+local.z)*3.2);
        outgoingLight*=1.+.055*weave;
      }
      outgoingLight*=1.+grain*(roughness>.7?.16:.057);
      vec3 excess=max(vec3(0.),outgoingLight-.78);
      outgoingLight=min(outgoingLight,vec3(.78))+.24*(1.-exp(-excess/.24));
      #include <opaque_fragment>
    `)
  }
  return m
}
function mesh(name,geo,paint){
  if(!paint.isMaterial) paint=palette[paint] ||= mat(paint)
  const m=new T.Mesh(geo,paint)
  m.name=name
  m.userData.paint=paint
  m.castShadow=m.receiveShadow=true
  current.add(m)
  return m
}
function egg(name,paint,x,y,z,a,b,c,r=0,N=36){
  const geo=new T.SphereGeometry(1,N,Math.ceil(N*.68))
  const m=mesh(name,geo,paint)
  m.position.set(x,y,z)
  m.scale.set(a,b,c)
  m.rotation.z=r
  return m
}
// Tensor-product surface with welded normals at the meridian.
function grid(name,paint,U,W,point,wrap=false,color=null){
  const p=[],idx=[],colors=[],g=new T.BufferGeometry()
  for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){
    const u=i/U,v=j/W,q=point(u,v)
    p.push(...q)
    if(color) colors.push(...color(u,v,...q).toArray())
    const k=i+j*(U+1)
    if(i&&j)idx.push(k-U-2,k-U-1,k,k-U-2,k,k-1)
  }
  g.setIndex(idx)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  if(color) g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  if(wrap){
    const a=g.attributes.normal
    for(let j=0;j<=W;j++){
      let k=j*(U+1)
      const n=V().fromBufferAttribute(a,k).add(V().fromBufferAttribute(a,k+U)).normalize()
      a.setXYZ(k,...n.toArray())
      a.setXYZ(k+U,...n.toArray())
    }
  }
  return mesh(name,g,paint)
}
function cubic(a,b,c,d,t){return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}
function spline(A,v){
  v=clamp(v)*(A.length-1)
  const i=min(Math.floor(v),A.length-2)
  return A[i].map((b,k)=>cubic(A[max(0,i-1)][k],b,A[i+1][k],A[min(i+2,A.length-1)][k],v-i))
}
function section(A,y){
  let i=0
  while(i+2<A.length&&y>A[i+1][0])i++
  // Height-aware Hermite tangents keep the jaw and temple continuous.
  const a=A[max(i-1,0)],b=A[i],c=A[i+1],d=A[min(i+2,A.length-1)]
  const h=c[0]-b[0],t=clamp((y-b[0])/h),u=1-t
  return b.map((v,k)=>v+(c[k]-v)*t*t*(3-2*t)+h*t*u*(u*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-v)/(d[0]-b[0])))
}
function lathe(name,paint,rows,U=96,detail=4,extra=null){
  return grid(name,paint,U,(rows.length-1)*detail,(u,v)=>{
    const [y,r,d=r,z=0,x=0]=spline(rows,v),a=u*tau
    const p=[x+r*sin(a),y,z+d*cos(a)]
    return extra?extra(p,a,v):p
  },true)
}
// Loft an elliptical cross section along sculpted section centres.
function loft(name,paint,A,side=[1,0,0],U=22,d=5,relief=null,color=null){
  const axis=V(...side).normalize()
  let v0=-1,pt,S,B,w,h
  return grid(name,paint,U,(A.length-1)*d,(u,v)=>{
    if(v0!==v){
      v0=v
      let p=spline(A,v)
      pt=V(...p);w=max(.015,p[3]);h=max(.015,p[4]??w)
      const tangent=V(...spline(A,v+.0001)).sub(V(...spline(A,v-.0001))).normalize()
      B=V().crossVectors(tangent,axis).normalize()
      S=V().crossVectors(B,tangent)
    }
    const a=u*tau,r=relief?relief(a,v):1
    return pt.clone().addScaledVector(S,w*r*sin(a)).addScaledVector(B,h*r*cos(a)).toArray()
  },true,color)
}
function line(name,paint,pts,r=1,N=10,d=4){
  const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
  const L=(pts.length-1)*d
  const g=new T.TubeGeometry(c,L,1,N,false), a=g.attributes.position
  for(let j=0;j<=L;j++){
    const v=j/L,p=c.getPointAt(v),scale=typeof r==='function'?r(v):r
    for(let i=0;i<=N;i++){
      const k=j*(N+1)+i
      const q=V().fromBufferAttribute(a,k).sub(p).multiplyScalar(max(.01,scale)).add(p)
      a.setXYZ(k,...q.toArray())
    }
  }
  return mesh(name,g,paint)
}
const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const tone=(a,b,v)=>new T.Color(a).lerp(new T.Color(b),clamp(v))
function present(title,edition,yaw0,pitch0,sea=false){
  document.title=$('h1').textContent=title
  $('#edition').textContent=edition
  if(sea)document.body.classList.add('sea')
  const gl=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
  bakeVisibility()
  gl.shadowMap.enabled=false
  gl.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,10,4000)
  scene.add(model,new T.HemisphereLight(0xfff8fa,0xffd8c7,1.12))
  function light(col,intensity,x,y,z,cast=false){
    const l=new T.DirectionalLight(col,intensity)
    l.target.position.set(0,350,0)
    l.position.set(x,y+350,z)
    scene.add(l,l.target)
    if(cast){
      l.castShadow=true
      Object.assign(l.shadow.camera,{left:-560,right:560,top:560,bottom:-560,near:50,far:2300})
      l.shadow.mapSize.set(2048,2048)
      l.shadow.bias=-.00024
      l.shadow.normalBias=1.35
    }
  }
  light(0xfff7ef,2.28,-380,640,990)
  light(0xc7dfff,1.09,860,310,550)
  light(0xc4deff,1.98,-540,400,-760)
  light(0xffdfb3,2.1,620,650,-540)
  const floor=new T.Mesh(new T.PlaneGeometry(1780,1780),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){vec2 p=(v-.5)*vec2(6.,9.);float a=dot(p,p);gl_FragColor=vec4(.025,.02,.045,.63*exp(-a*2.)+.18*exp(-a*.43));}'}))
  floor.rotation.x=-PI/2
  floor.position.y=-.5
  scene.add(floor)
  const clayMat=mat(0xd7c9b6,.78)
  let yaw=yaw0,pitch=pitch0,zoom=1,clay=false,selected='all',fitHeight,center=V()
  function orient(){
    const a=yaw*PI/180,b=pitch*PI/180
    camera.position.set(sin(a)*cos(b),sin(b),cos(a)*cos(b)).multiplyScalar(1900).add(center)
    camera.lookAt(center)
    camera.updateMatrixWorld()
  }
  function draw(fit=false){
    orient()
    const ratio=innerWidth/innerHeight
    if(fit){
      const box=new T.Box3(),p=V(),m=new T.Matrix4()
      model.updateMatrixWorld()
      model.traverseVisible(o=>{
        if(!o.isMesh)return
        const a=o.geometry.attributes.position
        m.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld)
        for(let i=0;i<a.count;i++) box.expandByPoint(p.fromBufferAttribute(a,i).applyMatrix4(m))
      })
      const s=box.getSize(V())
      const mod=document.body.classList.contains('clean')?1:ratio<1.25?.77:.965
      fitHeight=max(s.y/mod,s.x/ratio)*1.045
      center.copy(box.getCenter(V()).applyMatrix4(camera.matrixWorld))
      orient()
    }
    const h=fitHeight/zoom/2
    Object.assign(camera,{top:h,bottom:-h,left:-h*ratio,right:h*ratio})
    camera.updateProjectionMatrix()
    gl.render(scene,camera)
  }
  function resize(){
    gl.setPixelRatio(min(devicePixelRatio*1.55,2))
    gl.setSize(innerWidth,innerHeight,false)
    draw(true)
  }
  function show(){
    Object.entries(groups).forEach(([label,g])=>g.visible=selected==='all'||selected===label)
    floor.visible=selected==='all'
    model.traverse(o=>{if(o.isMesh)o.material=clay?clayMat:o.userData.paint})
    $('#clay').setAttribute('aria-pressed',clay)
    $('#part').value=selected
    draw(true)
  }
  function reset(){selected='all';clay=false;yaw=yaw0;pitch=pitch0;zoom=1;show()}
  $('#reset').onclick=reset
  $('#clay').onclick=()=>{clay=!clay;show()}
  $('#part').onchange=e=>{selected=e.target.value;zoom=1;show()}
  document.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{yaw=Number(b.dataset.angle)===90?90:-Number(b.dataset.angle);pitch=0;zoom=1;draw(true)})
  const taps=new Map()
  const span=()=>{const [a,b]=taps.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);taps.set(e.pointerId,e)}
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>taps.delete(e.pointerId)
  const magnify=f=>zoom=max(.5,min(5,zoom*f))
  canvas.onpointermove=e=>{
    let old=taps.get(e.pointerId)
    if(!old)return
    if(taps.size===2){
      const prev=span();taps.set(e.pointerId,e);magnify(span()/max(1,prev))
    }else{
      yaw-=(e.clientX-old.clientX)*.42
      pitch=max(-82,min(82,pitch+(e.clientY-old.clientY)*.36))
      taps.set(e.pointerId,e)
    }
    draw()
  }
  canvas.onwheel=e=>{e.preventDefault();magnify(exp(-e.deltaY*.0013));draw()}
  canvas.onkeydown=e=>{
    if(e.key==='ArrowRight')yaw-=10
    else if(e.key==='ArrowLeft')yaw+=10
    else if(e.key==='ArrowUp')pitch=min(82,pitch+10)
    else if(e.key==='ArrowDown')pitch=max(-82,pitch-10)
    else if(e.key==='+')magnify(1.1)
    else if(e.key==='-')magnify(1/1.1)
    else return
    draw()
  }
  $('#export').onclick=()=>{
    let k=1,id=0
    const parts=['# '+title+'\n'],p=V()
    model.traverseVisible(o=>{
      if(!o.isMesh)return
      const a=o.geometry.attributes.position,i=o.geometry.index
      const rows=['g '+(o.parent.name+'_'+o.name).replace(/\W/g,'_')+'_'+(++id)]
      for(let n=0;n<a.count;n++){
        p.fromBufferAttribute(a,n).applyMatrix4(o.matrixWorld)
        rows.push('v '+p.toArray().map(x=>x.toFixed(4)).join(' '))
      }
      for(let n=0;n<i.count;n+=3)rows.push('f '+(k+i.getX(n))+' '+(k+i.getX(n+1))+' '+(k+i.getX(n+2)))
      k+=a.count
      parts.push(rows.join('\n')+'\n')
    })
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob(parts,{type:'text/plain'}))
    link.download=title.replaceAll(' ','-')+'.obj'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),20000)
  }
  window.lab={inspect:()=>({yaw,pitch,zoom,clay,part:selected,groups:Object.keys(groups)}),reset}
  window.addEventListener('resize',resize)
  resize()
}
// Bake diffuse visibility once in object space. Each orthographic pass samples
// both hemispheres so the result is independent of parametric winding.
function bakeVisibility(){
  const chunks=[]
  let n=0
  model.updateMatrixWorld()
  model.traverse(o=>{if(o.isMesh){chunks.push([o,n]);n+=o.geometry.attributes.position.count}})
  const arr=()=>new Float32Array(n)
  const X=arr(),Y=arr(),Z=arr(),nx=arr(),ny=arr(),nz=arr()
  const plus=arr(),minus=arr(),depth=arr(),pix=new Uint32Array(n)
  const p=V()
  for(const [o,k] of chunks){
    const {position,normal}=o.geometry.attributes,M=new T.Matrix3().getNormalMatrix(o.matrixWorld)
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld)
      X[k+i]=p.x;Y[k+i]=p.y-355;Z[k+i]=p.z
      p.fromBufferAttribute(normal,i).applyMatrix3(M).normalize()
      nx[k+i]=p.x;ny[k+i]=p.y;nz[k+i]=p.z
    }
  }
  const W=384,D=new Float32Array(W*W),passes=64
  for(let j=0;j<passes;j++){
    D.fill(-999)
    const h=(j+.5)/passes*2-1,l=sqrt(1-h*h),a=j*2.399963,c=cos(a),s=sin(a)
    for(let i=0;i<n;i++){
      const r=X[i]*s+Z[i]*c
      const k=(((X[i]*c-Z[i]*s)*.42+192)|0)+W*(((Y[i]*l-r*h)*.42+192)|0)
      const d=depth[i]=r*l+h*Y[i]
      pix[i]=k
      if(d>D[k])D[k]=d
    }
    for(let i=0;i<n;i++){
      const k=pix[i],b=(nx[i]*s+nz[i]*c)*l+ny[i]*h
      const d=max(D[k],D[k+1],D[k-1],D[k+W],D[k-W])-depth[i]
      const v=clamp(1.52-d*abs(b)*.31)
      if(b>0)plus[i]+=b*v
      else minus[i]-=b*v
    }
  }
  for(const [o,k] of chunks){
    const g=o.geometry,N=g.attributes.position.count,idx=g.index.array
    let vis=new Float32Array(N),sum=new Float32Array(N),weight=new Float32Array(N)
    for(let i=0;i<N;i++)vis[i]=clamp(max(plus[k+i],minus[k+i])*4/passes)
    for(let step=0;step<5;step++){
      weight.fill(0);sum.fill(0)
      for(let i=0;i<idx.length;i+=3){
        const x=idx[i],y=idx[i+1],z=idx[i+2],v=vis[x]+vis[y]+vis[z]
        sum[x]+=v;sum[y]+=v;sum[z]+=v
        weight[x]+=3;weight[y]+=3;weight[z]+=3
      }
      for(let i=0;i<N;i++)vis[i]=sum[i]/max(1,weight[i])
    }
    for(let i=0;i<N;i++)vis[i]=.19+.84*pow(vis[i],1.12)
    g.setAttribute('cavity',new T.BufferAttribute(vis,1))
  }
}
