// Tailored cross sections around a local bone. Last two parameters offset a slice.
function tailor(rows,material,parent,count=22,crinkle=0){
  let pts=[],st=[],idx=[],k=count+1;
  for(let i=0;i<rows.length;i++){
    let [y,rx,rz,z=0,x=0]=rows[i];
    for(let j=0;j<=count;j++){
      let a=j*TAU/count,d=1+crinkle*sin(i*1.89+6*cos(a)+2*sin(a*2));
      pts.push(x+d*rx*sin(a),y,z+d*rz*cos(a));st.push(j/count,i/(rows.length-1));
      let f=i*k+j;if(i&&j)idx.push(f-k-1,f-k,f,f-k-1,f,f-1)
  }}
  let geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(st,2));geo.setIndex(idx);geo.computeVertexNormals();
  return mesh(geo,material,0,0,0,parent)
}

function racingTeam(tx,blob){
  const fiber=tx(256,256,()=>{box(0,0,256,256,'#e3e6e9');for(let j=-256;j<257;j+=6){line(j,0,j+256,256,2,'#1a233233');line(j+256,0,j,256,1.5,'#191e2b44')}grain(seed(17),256,256,13400,1.4)});

  function fabric(c,shine=.53,m=0){
    let a=new T.MeshStandardMaterial({color:c,map:fiber,roughness:shine,metalness:m,side:T.DoubleSide});
    a.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      float sideLight=.11+max(0.,dot(normal,normalize(vec3(-.67,.41,-.23))));
      outgoingLight += rim*sideLight*vec3(.19,.32,.45) + rim*pow(max(normal.x,0.),2.)*vec3(.49,.36,.24);
      #include <opaque_fragment>`)};
    return a
  }
  const suit=fabric(snow?0x4a535f:0x31383e),dark=fabric(snow?0x252e38:0x1b2024,.485),sole=fabric(0x8294a1,.49),shell=fabric(0x535d66,.33,.21),orange=fabric(0xff6622);
  let reflect=tx(512,256,()=>{box(0,0,512,256,lin(0,0,0,256,'#040914','#503619','#f6c778','#16202b','#061326','#50c0ed','#edf5ff','#475363','#0a1623'));for(let k=0;k<13;k++){let x=39*k;box(x,0,13,256,'#0006');box(x,39,1.7,90,'#ffffdaab')}});
  reflect.mapping=T.EquirectangularReflectionMapping;
  const lens=new T.MeshBasicMaterial({color:0x94b0cd,envMap:reflect,side:T.DoubleSide});
  const skyshine=fabric(0x049dce,.27),blue=fabric(snow?0x27668f:0x09a5c9),ember=fabric(0xff591c,.29);

  function seam(p,pts,r,col){const curve=new T.CatmullRomCurve3(pts.map(v=>vec(...v)));return mesh(new T.TubeGeometry(curve,Math.max(6,pts.length*2),r,5,false),col,0,0,0,p)}

  function band(p,y,rx,rz,h,c,z=0){return tailor([[y,rx,rz,z],[y+h,rx,rz,z]],c,p)}
  const webbing=fabric(0x272e32,.61),canvas=fabric(0x4a5156,.72);
  blue.emissive.set(snow?0x102e46:0x003951);orange.emissive.set(0x643007);
  if(snow){
    suit.emissive.set(0x252f39);canvas.emissive.set(0x1f252a);
    dark.emissive.set(0x121c25)
  }
  runners.forEach((o,i)=>{
    let {a,b,side}=o;a.remove(b);
    if(snow)a.scale.set(.916,.943,.933);else a.scale.setScalar(1.12);
    let coat=side?orange:blue,paint=side?ember:skyshine;
    let pelvis=group(0,.9,0,a),body=group(0,0,0,pelvis),head=group(0,.706,-.018,body);
    let legs=[],arms=[];blob(a,.89,1.04);
    tailor([[-.116,.112,.079],[-.089,.159,.121],[-.034,.183,.144,.01],[.056,.177,.145],[.12,.151,.126]],suit,pelvis,24,.017);
    tailor([[.033,.166,.126],[.09,.16,.125],[.126,.16,.123],[.154,.154,.115],[.197,.158,.116],[.25,.17,.132],[.345,.197,.144],[.42,.221,.153],[.488,.237,.134],[.528,.217,.118],[.545,.177,.104],[.587,.089,.074]],snow||side?coat:dark,body,32,snow?.045:.019);
    band(body,.054,.179,.148,.057,dark);
    band(body,.099,.176,.139,.01,coat);
    tailor([[.519,.114,.105],[.55,.139,.124],[.609,.125,.115],[.619,.108,.092]],dark,body);
    band(body,.588,.136,.119,.017,paint);

    // Helmet crown, tinted curved visor, neck guard, side clips.
    tailor([[-.089,.097,.108],[-.066,.115,.136],[-.02,.126,.151],[.026,.132,.148],[.08,.121,.13],[.119,.087,.092],[.144,.029,.047],[.148,.001,.002]],shell,head,30);
    tailor([[-.123,.087,.106,-.029],[-.095,.11,.137,-.021],[-.065,.119,.141,-.011],[-.035,.126,.15]],dark,head);
    tailor([[-.051,.126,.145,-.012],[-.017,.134,.159,-.007],[.031,.133,.154,-.005],[.052,.13,.153]],lens,head,34);
    if(snow){
      // Insulated hood and flared hem, over the articulated torso.
      tailor([[-.042,.207,.178],[.016,.211,.171],[.04,.206,.177],[.096,.194,.153],[.154,.184,.147],[.205,.187,.151],[.24,.18,.137],[.315,.211,.152],[.458,.245,.16],[.522,.231,.135],[.55,.147,.109]],coat,body,30,.072);
      tailor([[.443,.155,.114,.039],[.51,.194,.168,.028],[.569,.179,.15,.017],[.61,.146,.135,.021],[.63,.118,.119]],coat,body,24,.076);
      tailor([[-.092,.107,.083,.07],[-.03,.132,.135,.033],[.069,.135,.145,.012],[.115,.109,.117,.009],[.148,.087,.09],[.165,.027,.032],[.166,0,0]],suit,head,24,.034);
      band(head,.059,.14,.158,.035,webbing)
    }else{
      tailor([[-.07,.106,.078,.058],[-.038,.127,.122,.039],[.011,.139,.148,.015],[.069,.134,.145,.005],[.098,.117,.129],[.136,.072,.079],[.152,0,0]],shell,head,32);
      band(head,.014,.142,.166,.034,paint);
      band(head,.114,.104,.122,.006,webbing);
      band(head,.046,.14,.163,.007,dark);
      band(head,-.08,.119,.132,.014,coat);
      tailor([[.168,.07,.041,.108],[.228,.119,.062,.112],[.308,.149,.057,.126],[.423,.173,.044,.125],[.48,.166,.045,.098],[.542,.105,.032,.082]],shell,body,10);
      seam(body,[[-.104,.509,.121],[0,.501,.149],[.104,.509,.121]],.021,coat);
      seam(body,[[0,.19,.153],[0,.308,.185],[0,.421,.172],[0,.5,.14]],.005,webbing);
      band(body,.503,.23,.137,.027,coat)
    }
    const pack=group(0,.342,.165,body);
    if(snow){
      tailor([[-.203,.079,.023],[-.181,.14,.059],[-.105,.149,.094],[.088,.141,.101],[.141,.154,.099],[.181,.13,.078],[.206,.083,.036],[.209,0,0]],canvas,pack,20,.097);
      for(let y of [-.122,.027,.117])band(pack,y,.154,.105,.015,webbing);
      cub(0,-.123,.087,.232,.082,.044,suit,pack);
      for(let k=0;k<4;k++)cub(0,-.048+.035*k,.101,.208,.016,.011,webbing,pack);
    }
    for(let d of [-1,1]){
      if(snow){
        egg(d*.142,-.047,.004,.051,.117,.074,suit,pack);
        cub(d*.078,.002,.103,.025,.273,.015,webbing,pack);
        cub(d*.078,-.044,.117,.034,.04,.008,sole,pack);
        seam(pack,[[d*.086,-.181,.068],[d*.123,-.103,.076],[d*.114,.096,.081],[d*.072,.187,.042]],.008,webbing)
      }else{
        seam(body,[[d*.145,.075,.097],[d*.127,.178,.093],[d*.148,.281,.118],[d*.19,.382,.105],[d*.224,.462,.063]],.026,coat);
        seam(body,[[d*.056,.204,.154],[d*.113,.245,.162],[d*.127,.355,.165],[d*.159,.434,.138],[d*.117,.525,.114]],.008,dark);
        seam(body,[[d*.043,.378,.179],[d*.098,.363,.168],[d*.158,.4,.148]],.006,webbing);
      }
      seam(body,[[d*.09,.117,.097],[d*.165,.22,.077],[d*.194,.365,.061],[d*.182,.49,.093],[d*.152,.542,.04],[d*.135,.542,-.077],[d*.12,.34,-.131],[d*.136,.212,-.076]],.026,suit);
      seam(body,[[d*.148,.126,.044],[d*.159,.203,.034],[d*.176,.31,.044],[d*.212,.39,.047]],.011,coat);
      if(!snow)cub(d*.153,.076,.063,.061,.091,.096,shell,body).rotation.y=d*.57;
      egg(d*.128,-.034,.007,.016,.054,.051,dark,head);egg(d*.143,-.032,.007,.006,.034,.034,paint,head);
      if(!snow)for(let j=0;j<3;j++)cub(d*.058,-.072+j*.012,.135,.046,.005,.01,webbing,head);
      const leg=group(.092*d,0,0,pelvis),calf=group(0,-.446,0,leg),shoe=group(0,-.429,0,calf);
      tailor([[-.471,.055,.06],[-.431,.068,.069],[-.395,.074,.081],[-.308,.086,.094,-.012],[-.225,.103,.107,-.009],[-.135,.111,.12,.001],[-.073,.111,.131,.01],[0,.084,.112],[.026,.07,.093]],suit,leg,22,.034);
      if(snow){
        tailor([[-.459,.071,.079],[-.419,.086,.092],[-.388,.081,.094],[-.34,.089,.106],[-.275,.104,.115],[-.215,.107,.123],[-.171,.122,.128],[-.136,.109,.121],[-.056,.117,.124]],suit,leg,20,.093);
        tailor([[-.427,.058,.072],[-.348,.07,.076],[-.299,.094,.089],[-.266,.081,.079],[-.212,.086,.096],[-.163,.094,.093],[-.138,.083,.09],[-.072,.087,.089],[-.036,.086,.089],[.036,.076,.08]],suit,calf,18,.082)
      }else{
        seam(leg,[[d*.077,-.019,.062],[d*.098,-.143,.055],[d*.091,-.262,.027],[d*.068,-.374,.019]],.023,coat);
        seam(calf,[[d*.068,-.044,.025],[d*.071,-.115,.04],[d*.068,-.2,.04],[d*.05,-.302,.015]],.018,coat)
      }
      band(leg,-.32,.09,.097,.034,dark,-.009);band(leg,-.293,.09,.099,.006,sole,-.01);
      cub(d*.098,-.233,.007,.042,.135,.134,dark,leg);
      cub(d*.122,-.208,.007,.01,.021,.118,snow?webbing:paint,leg);
      tailor([[-.448,.047,.059],[-.361,.052,.057],[-.323,.054,.059],[-.269,.066,.069,.009],[-.178,.078,.089,.017],[-.104,.077,.08,.013],[-.049,.065,.063],[.02,.065,.066],[.056,.05,.05]],dark,calf,20,.028);
      band(calf,-.338,.072,.077,.073,webbing);band(calf,-.218,.079,.089,.013,webbing,.017);
      egg(0,-.01,-.049,.074,.101,.053,shell,calf);
      for(let j=0;j<3;j++)band(calf,-.061-j*.023,.078,.082,.014,dark,.012);
      egg(0,-.032,-.046,.066,.062,.133,dark,shoe);egg(0,-.063,-.118,.066,.038,.096,suit,shoe);
      egg(0,-.083,-.063,.071,.021,.154,sole,shoe);egg(0,-.099,-.067,.067,.013,.151,dark,shoe);
      for(let j=0;j<5;j++)cub(0,-.109,.048-j*.047,.103,.008,.026,0x1a2125,shoe);
      cub(0,-.037,.088,.074,.014,.009,snow?webbing:paint,shoe);
      const arm=group(.215*d,.473,-.001,body),fore=group(0,-.313,0,arm);
      tailor([[-.35,.054,.058],[-.307,.06,.063],[-.24,.066,.069],[-.165,.082,.087],[-.115,.079,.077],[-.054,.088,.091],[.011,.081,.085],[.056,.041,.044],[.061,0,0]],coat,arm,22,.034);
      if(snow){
        tailor([[-.34,.068,.066],[-.3,.083,.079],[-.27,.075,.073],[-.189,.098,.1],[-.088,.092,.095],[-.015,.094,.093],[.06,.048,.048]],coat,arm,18,.084);
        tailor([[-.245,.061,.062],[-.208,.083,.079],[-.136,.076,.078],[-.085,.089,.081],[-.02,.072,.079],[.025,.063,.073]],coat,fore,20,.094);
      }else{
        band(arm,-.187,.089,.093,.073,dark);
        band(arm,-.171,.09,.095,.014,paint)
      }
      egg(0,0,.003,.091,.068,.096,snow?coat:shell,arm);band(arm,-.294,.073,.078,.038,suit);
      tailor([[-.299,.038,.039],[-.215,.042,.044],[-.146,.056,.06],[-.105,.067,.069],[-.071,.07,.071],[-.022,.064,.067],[.044,.049,.044]],suit,fore,20,.028);
      if(!snow){
        tailor([[-.24,.051,.054],[-.216,.052,.058],[-.163,.058,.064]],coat,fore);
        band(fore,-.254,.052,.056,.037,dark)
      }
      egg(0,-.296,-.008,.049,.071,.055,dark,fore);egg(-d*.035,-.313,-.033,.03,.043,.032,shell,fore);
      for(let j=0;j<4;j++)egg(.006,-.345,.03-j*.021,.044,.023,.016,dark,fore);
      let contact=group(0,0,0,a);blob(contact,.32,.54);
      legs.push({leg,calf,shoe,contact});arms.push({arm,fore})
    }
    o.pose=(s)=>{
      let ph=o.phase+[2.66,-.3,2.1,.4,1.35][i],p=sin(ph),lean=snow?-.295:-.262;
      let h=.862+.041*cos(2*ph+.2);
      pelvis.position.y=h;body.rotation.set(lean+.026*cos(2*ph),.305*p,.067*cos(ph),'YXZ');head.rotation.set(-lean*.65,-.28*p,.02*p);
      for(let k=0;k<2;k++){
        let d=k?1:-1,theta=ph+PI*k,cycle=sin(theta),pickup=max(0,-cos(theta));
        let {leg,calf,shoe,contact}=legs[k],{arm,fore}=arms[k];
        let lift=.37*pow(pickup,1.68)*(.88+.46*cycle),forward=-cycle*.384;
        let down=h-.11-lift,span=min(.8749,hypot(down,forward)),L=.446,S=.429;
        let knee=Math.acos(clamp((span*span-L*L-S*S)/(2*L*S),-1,1));
        let hip=atan2(forward,down)+atan2(S*sin(knee),L+S*cos(knee));
        leg.rotation.set(hip,.025*d,-.068*d);calf.rotation.x=-knee;shoe.rotation.x=-hip+knee-.91*pickup+.06;
        contact.position.set(d*.043,0,-forward-.044);contact.scale.setScalar(max(.04,1-3*lift));
        arm.rotation.set(-.26+.802*cycle,-.23*d,(.302-.08*cycle)*d);fore.rotation.set(1.31+.29*cycle,.198*d,-.183*d)
      }
    };
    a.traverse(n=>{if(n.isMesh&&!n.material.transparent)n.castShadow=n.receiveShadow=true});
  });
}
