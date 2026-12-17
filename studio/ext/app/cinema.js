// Optical finishing of the current WebGL frame. Screen tint and bloom never enter the simulation.
function optics(){
  const target=new T.WebGLRenderTarget(1280,720,{samples:r.capabilities.isWebGL2?2:0,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  target.texture.generateMipmaps=true;
  const plane=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.01,4);ortho.position.z=1;
  let uniforms={visibility:{value:1},weather:{value:0},sceneMap:{value:target.texture},clock:{value:0},ice:{value:snow?1:0},key:{value:new T.Vector2()},px:{value:new T.Vector2()}};
  let lens=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:`
    varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
    varying vec2 st;
    uniform float clock,ice,visibility,weather;
    uniform sampler2D sceneMap;uniform vec2 key,px;
    float hash(vec2 p){return fract(sin(dot(p,vec2(115.594,32.562)))*7131.23);}
    vec3 flare(vec2 uv,float lod){vec3 t=texture2D(sceneMap,uv,lod).rgb;return max(t-.31,vec3(0.));}
    void main(){
      vec2 uv=st,rel=(uv-.5)*vec2(1.4,1.);
      vec3 scene=texture2D(sceneMap,uv).rgb;
      vec3 blurred=texture2D(sceneMap,uv,1.72).rgb;
      scene+=clamp((scene-blurred)*.35,-.037,.07);
      vec3 light=flare(uv,2.7)*.38+flare(uv,4.)*.48+flare(uv,5.)*.46+flare(uv,6.4)*.3;
      float v=dot(rel,rel);
      float elevation=uv.y,glare=length((uv-key)*vec2(1.777,1.));
      if(ice>.5){
        scene+=light*.028;
        scene+=visibility*vec3(1.,.91,.85)*(.05*exp(-glare*4.3)+.23*exp(-glare*21.));
        scene+=weather*vec3(.014,.025,.056)*(.5+elevation);
        for(int i=1;i<=3;i++){
          vec2 pos=uv*vec2(47.,28.)*float(i);
          pos+=vec2(3.8,1.83)*clock*float(i);
          vec2 f=fract(pos)-.5;float k=hash(floor(pos));
          f.x-=f.y*.92;
          scene+=weather*step(.891,k)*vec3(.83,.89,1.)*(1.-smoothstep(.01,.19,length(f*vec2(1.8,1.))))*.48;
        }
      }else{
        scene*=vec3(.99,1.025,1.08);scene+=light*.47*vec3(1.,.87,.72);
        scene+=vec3(.003,.007,.014)*pow(elevation,1.7);
        scene+=weather*vec3(.23,.093,.018)*exp(-6.*abs(uv.y-.69));
        scene+=vec3(.009,.013,.013)*exp(-22.*abs(uv.y-.505));
        for(int i=0;i<2;i++){
          vec2 pos=uv*vec2(95.,7.)*float(i+1);
          pos.x-=pos.y*.185;pos.y+=clock*(9.+float(i)*2.);
          float rain=hash(floor(pos));vec2 f=fract(pos);
          scene+=(1.-weather)*vec3(.025,.032,.041)*step(.91,rain)*(1.-smoothstep(.0,.104,abs(f.x-.33)))*max(0.,1.-abs(f.y-.5)*3.);
        }
      }
      scene=max(scene,vec3(0.));
      scene=scene*(1.+scene*.23)/(1.+scene*.39);
      vec3 col=pow(max(scene,vec3(0.)),vec3(.455));
      col=(col-.39)*mix(1.038,1.012,ice)+.39;
      col=mix(vec3(dot(col,vec3(.24,.68,.08))),col,.966);
      col*=1.-v*(ice>.5?.058:.19);
      col+=(hash(floor(uv/px))-.5)*.014;
      gl_FragColor=vec4(col,1.0);
    }`});
  plane.add(new T.Mesh(new T.PlaneGeometry(2,2),lens));
  return s=>{
    let wh=r.getDrawingBufferSize(uniforms.px.value);if(target.width!==wh.x||target.height!==wh.y)target.setSize(wh.x,wh.y);
    uniforms.px.value.set(1/wh.x,1/wh.y);
    let sunSpot=vec(44,29,-62).add(cam.position).project(cam);
    uniforms.key.value.set((1+sunSpot.x)/2,sunSpot.z>1?6:(1+sunSpot.y)/2);
    uniforms.clock.value=s.time;
    uniforms.weather.value=weather;
    let obstruction=1;
    if(snow){
      let ray=vec(44,29,-62).normalize(),eye=cam.position;

      // A disc behind a roof fades across its angular diameter.
      for(let o of walls){
        let a=(o.x-o.w/2-eye.x)/ray.x,b=(o.x+o.w/2-eye.x)/ray.x;
        let c=(o.z+o.d/2-eye.z)/ray.z,d=(o.z-o.d/2-eye.z)/ray.z;
        let hit=max(0,a,c),exit=min(b,d);
        if(hit<=exit&&o.h>3)obstruction=min(obstruction,clamp(.18+(eye.y+ray.y*hit-o.h)*.93,.045,1));
      }
    }
    uniforms.visibility.value=obstruction*(1-weather);
    r.setRenderTarget(target);r.render(scene,cam);r.setRenderTarget(null);r.render(plane,ortho)
  }
}

function sportHUD(){
  const s=state,t=max(0,floor(60-s.time)),[dx,dz,dist]=vector(s);
  const c=snow?'#ffcf55':'#42f0ff',hot='#ff7c45',muted='#b2c4d2',ink='#061222d9',face='Arial, sans-serif';
  const text=(msg,x,y,n,fill='white',align='left',w=700)=>label(msg,x,y,n,fill,align,face,w);
  const num=(n)=>String(n).padStart(2,'0'),time='0'+floor(t/60)+':'+num(t%60);
  g.save();g.scale(v.width/W,v.height/H);
  const active=s.run||s.time>0||paused;
  if(snow){
    box(593,33,94,32,'#0d243c93',16);text(time,640,56,23,'#fff','center',500);
    if(active){
      box(703,33,124,32,'#081528a8',16);text(s.site+'/3',725,55,16,c,'center');
      for(let j=0;j<3;j++)text(j<s.site?'312'[j]:'·',754+j*26,55,18,j<s.code?'#78ffca':'white','center')
    }
  }else at(640,0,0,()=>{
    poly([-65,0,65,0,48,39,-48,39],ink);
    text(time,0,28,25,'#f6fbff','center',800);
    for(let k of [-1,1]){
      const tint=k>0?hot:c;
      g.save();g.scale(k,1);poly([65,0,202,0,186,33,52,33],'#0e1c29b8');
      poly([65,0,67,0,52,35,99,35,95,38,48,38],tint);
      poly([73,16,82,7,91,16,82,25,73,16],tint,1.65);
      line(76,12,85,21,1.3,tint);line(79,21,88,12,1.3,tint);g.restore();
      text(k>0?'ORANGE':'BLUE',k*120,23,14,tint,'center',800);
      text(num(int(k>0?s.red:s.blue)),k*169,24,16,'white','center',700)
    }
  });
  if(active)at(640,snow?0:-20,0,()=>{
    g.save();shadowText();let deg=s.yaw*180/PI;
    for(let j=-10;j<=10;j++){
      let a=floor(deg/5)+j,b=mod(a,72),x=(a*5-deg)*4.8;
      g.globalAlpha=clamp((231-abs(x))*.015,0,1);
      line(x,76,x,b%3===0?84:80,1.5,'#f5f9fdc4');
      if(b%6===0)text(b%18===0?'NESW'[b/18]:String(b*5),x,101,13,'#fff','center')
    }
    g.restore();poly([-4,67,4,67,0,73],c)
  });
  const target=snow?s.site===3?'HQ':'0'+(s.site+1):'ABC'[s.site];
  const on=dist<(snow?2.22:4.65),dir=atan2(dx,-dz)-s.yaw,mark=vec(sites[s.site][0],snow?2.98:3.4,sites[s.site][1]).project(cam);
  let mx=clamp(640+mark.x*640,55,1225),my=clamp(359-mark.y*360,141,532);
  if(cos(dir)<.08){mx=sin(dir)>0?1225:55;my=315}
  if(active&&!on)at(mx,my,0,()=>{
    g.scale(.83,.83);
    shadowText();poly([-24,-21,24,-21,24,15,0,28,-24,15],ink);poly([-24,-21,24,-21,24,15,0,28,-24,15,-24,-21],c,2);
    text(target,0,8,23,'white','center',900);text(int(dist)+' m',0,49,17,'white','center');
    poly([-7,56,7,56,0,62],c)
  });
  at(640,360,0,()=>{for(let j=0;j<4;j++){at(0,0,j*PI/2,()=>{line(7,0,13,0,3,'#0008');line(7,0,13,0,1.5,'#fff')})}circle(0,0,1.5,'#fff');if(s.progress)arc(0,0,28,4,c,-PI/2,TAU*s.progress-PI/2)});
  if(active){
    at(82,81,0,()=>{g.scale(.71,.71);
      circle(0,0,82,'#040e1dc9');arc(0,0,82,1.3,'#d6f5ff99');
      for(let a=0;a<8;a++)arc(0,0,78,1.6,'#84b6d2a1',a*PI/4-.048,a*PI/4+.048);
      g.save();g.beginPath();g.arc(0,0,77,0,TAU);g.clip();
      for(let j=-4;j<=4;j++){line(j*16,-80,j*16,80,1,'#a5e0ed14');line(-80,j*16,80,j*16,1,'#a5e0ed14')}
      for(let {x,z,w,d} of walls){box((x-w/2)*2.87,(z-d/2)*2.87,w*2.87,d*2.87,'#a6bacc75')}
      for(let [j,[x,z]] of sites.entries()){if(snow&&j!==s.site)continue;
        arc(x*2.87,z*2.87,snow?6:12.5,1.65,j===s.site?c:'#ffffff65')}
      for(let o of runners)circle(2.87*o.x,2.87*o.z,2.69,o.side?hot:'#4febff');
      at(s.x*2.87,s.z*2.87,s.yaw,()=>{poly([0,0,-27,-45,27,-45],lin(0,0,0,-45,'#d9ffff74','#fff0'));poly([0,-8,5,6,0,3,-5,6],'#fff')});
      g.restore();text('N',0,-61,11,'white','center')
    });
    g.save();shadowText();
    text(snow?'SUMMIT   /   3200 M':'PIER 07   /   3 V 3',82,157,12,'#fff','center',800);
    let note=snow?(s.site===3?on?(s.wrong?'顺序错误，重新输入':'将上方密码倒序输入'):'回到起点解锁终端':on?'按住 E  同步终端':'抵达 '+target+' 号终端'):on?(s.cool?'加分冷却   '+s.cool.toFixed(1)+' s':'按 E  追加 4 分'):'进入 '+target+' 区占点';
    box(504,640,272,47,lin(504,0,776,0,'#08111f00','#08111fb0','#08111fb0','#08111f00'));
    text(note,640,670,19,on?c:'white','center');
    let progress=snow?s.site/3:1-s.time%20/20;
    text(snow?'RELAY   '+target:'ZONE   '+target+'    /   '+Math.ceil(min(60-s.time,20-s.time%20))+' s',1241,653,20,'#fff','right',900);
    box(1066,669,176,4,'#fff4');box(1066,669,176*max(0,progress),4,c);
    text((hypot(s.vx,s.vz)*3.6).toFixed(1),37,662,33,'white','left',900);text('KM/H',128,662,14,muted);
    box(38,670,145,3,'#fff4');box(38,670,min(145,17*hypot(s.vx,s.vz)),3,c);g.restore();
  }
  if(s.pulse>0){g.globalAlpha=min(1,s.pulse*3);text(snow?'SYNCED':'+ 4',640,215+s.pulse*64,34,c,'center');g.globalAlpha=1}
  if(s.over||paused){box(0,0,W,H,'#030b18bf');text(s.over||'暂停',640,360,64,c,'center');text(s.over?'R  重新开局':'P  继续',640,422,24,'white','center')}
  g.restore()
}
