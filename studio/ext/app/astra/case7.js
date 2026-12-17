// 两滴之后 · macro view of a driven capillary surface
(() => {
  'use strict';

  // The signed radial derivative of a packet. Generate a periodic 1D
  // function once so evaluating a wave costs one filtered lookup per pixel.
  function waveTrain() {
    const samples = new Uint8Array(2048*2);
    const lobes = [
      // offset, half width, signed steepness
      [  8, 4,  .88], [ 20, 4, -.85], [ 39, 13, -1],
      [ 61, 5,  .96], [ 74, 3,.94], [ 82, 3.4,-1],
      [ 90, 4,  .92], [100, 3, -.88], [121,13, -1],
      [145, 4.6, 1 ], [157, 3,  .93], [170, 3.7,-1],
      [175, 5.3, 1 ], [194, 5.6,  .73], [212, 4, -.5],
      [242,20, -.845], [262, 9,  1.12], [278, 3.3,.93],
      [298, 6,  1  ], [317, 5,  .85]
    ];
    // Shorter capillary waves ride the long pressure pulses and catch
    // the grazing light even on the far side of the principal wave.
    const fine = [
      [ 18,2,.67], [26,2,.64], [54,3,1], [77,1.9,.7], [86,2.4,1],
      [94,2.6,.77], [104,2,.48], [138,3,1], [163,1.9,.74],
      [173,2.9,1], [186,3,.68], [193,3.7,.89], [204,3,.5], [211,5,.65],
      [229,3.8,.45], [257,4.1,1], [298,4,1], [319,4,1]
    ];
    function pulse(r, waves) {
      let k = 0;
      for (const [offset, width, a] of waves) {
        const d = (r - offset + 480) % 320 - 160;
        k += a * Math.exp(-.8 * (d / width) ** 2);
      }
      return Math.min(1, Math.max(-1, k));
    }
    for (let j = 0; j < 2048; ++j) {
      const r = (j + .5) * 320 / 2048;
      samples[j*2] = Math.round(127.5 * (1 + pulse(r,lobes)));
      samples[j*2+1] = Math.round(255 * pulse(r,fine));
    }
    return samples;
  }

  const fragment = `#version 300 es
    precision highp float;
    uniform vec4 drops[7];  // xy in optical coordinates, phase travel, front radius
    uniform int count;
    uniform float time;
    uniform sampler2D train;
    uniform sampler2D noiseMap;
    out vec4 color;

    float sq(float x) { return x*x; }
    float bell(float x) { return exp2(-x*x); }
    float noiseAt(vec2 p) { return texture(noiseMap,p/256.).r - .5; }

    void main() {
      vec2 p = vec2(gl_FragCoord.x,720.-gl_FragCoord.y) * 1.05;
      vec2 uv = p / vec2(1344.,756.);
      vec2 flow = vec2(1.9, -2.4)*time;
      float swell = noiseAt(p*.028 + flow*.3);
      float chop = noiseAt(p*.13 - flow);
      float grit = noiseAt(p*.43 + flow);
      float distortion = 1.34*swell + .50*chop + .18*grit;
      vec2 gradient = vec2(0.);
      float nearest = 2000.;
      float distant = 1., high = 1., fall = 0., nearLight = 0.;
      float density = 0.;
      vec2 localGradient = vec2(0.);
      float localRim = 0., localWeight = 0.;
      float foreground = smoothstep(.35,.85,uv.y);
      float energy = 0.;
      float bead = 0.;
      float rim = 0.;
      float overlap = 0.;
      float fringe = 0.;
      float intersection = 0.;
      float activity = 0.;
      float crest = 0.;
      float facets = 0.;
      float swellHeight = 0.;
      vec2 centerRay = vec2(0.);
      for (int i=0; i<7; ++i) {
        if(i>=count) break;
        vec2 d = p - drops[i].xy;
        d.y *= 1.011;
        float r = max(.001,length(d));
        if (r > min(520.,drops[i].w+25.)) continue;
        vec2 dir = d/r;
        if (r < nearest) { nearest = r; centerRay = dir; }
        float gate = 1. - smoothstep(drops[i].w-22.,drops[i].w+25.,r);
        // Blend the lighting as well as the wave at an advancing front.
        distant = min(distant, mix(1.,smoothstep(277.,309.,r),gate));
        high = min(high, mix(1.,smoothstep(310.,437.,r),gate));
        nearLight = max(nearLight,gate*(1.-smoothstep(104.,182.,r)));
        float vignette = 1.-.86*smoothstep(290.,393.,r)*foreground;
        fall = max(fall, gate*vignette*(1.-smoothstep(463.,520.,r)));
        float travel = drops[i].z;
        // Weak perspective and a shrinking capillary wavelength at the front.
        float farMix = smoothstep(284.,306.,r);
        float u = r + distortion*(1.+farMix*(.88+.52*chop)) - travel;
        float inward = dir.x*(1.-2.*smoothstep(600.,744.,drops[i].x));
        u += (.42*dir.y-.42*inward)*smoothstep(34.,152.,r)*(1.-farMix);
        u += farMix*(.26*dir.y+2.9*inward*dir.y - 3.*sq(dir.x)*smoothstep(.0,.52,dir.y));
        float chirp = sq(max(0.,r-330.))*.0048;
        float phase = (u-298.1+chirp)*.302;
        float carrier = cos(phase);
        float secondary = sin(phase*1.96+1.75*swell+.6*dir.x);
        vec2 wavelet = textureLod(train,vec2(u/320.,.5),0.).rg;
        float slope = mix(wavelet.r*2.-1., .32 + .68*carrier, farMix);
        float damping = (1.-.36*smoothstep(261.,375.,r))*(1.-smoothstep(372.,497.,r));
        density += gate*damping;
        float echo = mix(wavelet.g,sq(max(0.,.55+.45*carrier)),farMix);
        float reflection = echo*damping*gate;
        facets += (secondary*.5+.5)*gate*damping;
        swellHeight += (carrier+.26*secondary)*gate*damping;
        float strength = gate*(1.-smoothstep(304.,440.,r));
        intersection += activity * strength;
        activity += strength;
        fringe += gate*damping*bell((echo-.69)*8.);
        overlap += rim*reflection;
        rim += reflection;
        crest += gate*damping*max(0.,-slope)*smoothstep(143.,230.,r);
        float wave = (slope+.072*secondary*(.2+abs(slope)))*gate*damping;
        // In the near field the emitter dominates the passing wave trains.
        float weight = gate*(1.-smoothstep(76.,211.,r));
        localGradient -= weight*dir*wave;
        localRim += weight*reflection;
        localWeight += weight;
        gradient -= dir*wave;
        energy += wave*wave;
      }

      float local = min(1.,localWeight)*.88;
      float norm = 1./max(.001,localWeight);
      gradient = mix(gradient,localGradient*norm,local);
      rim = mix(rim,localRim*norm,local);
      intersection *= 1.-local;
      overlap *= 1.-local;
      density = mix(density,min(1.,density),local);

      // A rounded bead and its oscillating collar displace the passing ripples.
      float collar = 1.-smoothstep(19.,33.,nearest);
      if (collar > 0.) {
        float s = sin(time*10.);
        float x = nearest - .8*s;
        float core = .73*sin((x-8.)*.73);
        float dome = sin(nearest*(.32+.028*s));
        gradient = mix(gradient,-centerRay*mix(dome,core,smoothstep(5.,10.,nearest)),collar);
        rim = mix(rim,.86*bell((x-18.)*.5)+.74*bell((x-25.5)*.63),collar);
        vec2 specPos = centerRay*nearest - vec2(1.,-3.-s);
        bead = .54*bell(length(specPos*vec2(.67,1.2))) + .28*bell(length(specPos*.45));
        bead += (.05+.35*sq(max(0.,dot(centerRay,vec2(.54,-.84))))) *
          (bell((x-9.8)*1.1)+.6*bell((x-17.)*1.45));
      }

      // Orthographic macro lens. The two large strip lights hang above
      // the back edge of the tank, with narrow white edges and tinted flags.
      float roughness = .063*swell+.062*chop+.024*grit;
      gradient += vec2(roughness,.09*chop-.04*grit)*min(1.,energy+.05);
      vec3 N = normalize(vec3(-.46*gradient, 1.));
      vec3 R = reflect(vec3(0.,0.,-1.),N);
      float m = length(R.xy);
      vec2 ray = R.xy/max(m,.0001);
      float side = 1.-2.*smoothstep(.44,.56,uv.x);
      float facing = dot(ray,vec2(.48*side,-.88));
      // The frames and diffusers in the reflection break up as the rays
      // straddle crests. Broad lobes give the metal its weight in the shadows.
      float sky = 1.-smoothstep(.12,.67,uv.y);
      float crossLight = min(1.,intersection)*(1.-collar);
      float crowd = max(0.,density-1.9);
      float exposure = 1./(1.+.42*crowd);
      rim *= mix(inversesqrt(1.+crowd),1.,collar);
      facets /= 1.+.49*crowd;
      float panes = noiseAt(p*.014+R.xy*vec2(10.,19.)+flow*.07);
      float silk = noiseAt(p*.045+R.xy*vec2(3.,14.)-flow*.25);
      float gloss = .46*panes+.32*silk+.25*swell;
      float flag = noiseAt(p*vec2(.028,.017)+R.xy*vec2(7.,6.)+flow*.2);
      float glint = smoothstep(.035,.38,flag+.36*silk+.24*chop);
      float panel = smoothstep(.62,1.026,facing+.065*silk);
      float soft = smoothstep(-.22,.52,facing);
      // Widen subpixel highlights on slopes with a steep screen-space gradient.
      float spread = inversesqrt(1.+sq(7.*fwidth(m)));
      float lobe = bell((m-.65)*6.4);
      float edge = spread*(bell((m-.732-.038*silk)*26.*spread) + .52*bell((m-.50)*32.*spread));
      float room = .037*bell((m-.49)*9.) + .038*bell((m-.717)*12.);
      float film = .05*lobe+.135*edge+.026*smoothstep(.38,.76,m);
      float spec = panel*(.135*lobe+.29*edge+.104*smoothstep(.32,.76,m));
      float warmth = smoothstep(.39,.59,ray.x+.14*silk+.86*smoothstep(.45,.55,uv.x)+.13*flag);
      warmth = mix(warmth,1.,.16*crossLight);
      warmth = mix(warmth,1.,smoothstep(.57,.75,uv.x)*smoothstep(.61,.84,uv.y)*.63);
      float overhead = (1.-smoothstep(.065,.25,uv.y))*bell((uv.x-.5)*9.1);
      vec3 tint = mix(vec3(.40,1.075,.887),vec3(1.33,.69,.39),mix(warmth,1.,overhead*.87));
      vec3 silver = vec3(.96,.967,1.02);
      vec3 coat = mix(silver,tint,clamp(.1+.75*panel+.68*gloss,0.,1.));
      vec3 body = silver*room*(.32+.6*soft);
      body += coat*(film*soft+spec)*(.91+.18*sky+1.2*gloss);
      body += .33*edge*panel*silver*smoothstep(-.28,.21,gloss+.04);
      body += panel*silver*(.19*glint+.024)*lobe;
      body += coat*.07*panel*smoothstep(.2,.69,m)*facets;
      body *= (1.-.79*distant)*(1.-.49*collar);
      float back = sky*(.38*overhead+.045*bell((uv.x-.5)*4.));
      float flash = bell((m-.577+.18*high)*18.)+.35*bell((m-.36)*28.);
      float facingBack = smoothstep(.64,1.,-facing);
      float key = .21*panel+.087*soft+.148*facingBack;
      float faint = bell((m-.49)*3.);
      body += distant*(coat*key*(.42*faint+.51*flash)+silver*flash*.14*(panel+facingBack))*(1.+gloss);
      float crossing = smoothstep(.12,.9,overlap);
      float sheen = .078*rim + .063*fringe+.13*rim*rim;
      sheen *= 1.+.37*swell+.19*chop+.38*gloss;
      body += silver*sheen*(1.-.26*distant)*(1.-.55*crossing);
      body *= 1.-.395*crossLight;
      body += vec3(1.21,.88,.62)*(back*(.24+.31*rim+.21*energy));
      // A second, narrow box is visible through the beat pattern where
      // incoming fronts reinforce one another.
      float ribs = smoothstep(-.35,1.28,swellHeight+.5*facets);
      float strip = spread*bell((m-.63+.08*ray.x+.04*silk)*27.*spread);
      float reflected = (.07+.34*glint)*strip+.12*flash*glint;
      body += mix(silver,tint,.46)*reflected*(.09+.69*soft+.31*min(1.,rim));
      float band = smoothstep(.12,.67,m)*(.26+.74*abs(ray.y));
      body += crossLight*(.02+.21*ribs+.039*sky)*(.23+strip+glint+.21*facets)*mix(silver,tint,.34)*(.18+.82*band);
      body += (.093+.15*sky)*tint*flash*min(1.,overlap*3.);
      float bounce = smoothstep(.07,.47,m)*(1.-.62*smoothstep(.56,.82,m));
      body += mix(silver,tint,.48)*(.128+.26*high)*bounce*panel*sky*distant;
      // Defocused glints from the edge of the overhead diffuser.
      body += vec3(.88,.94,1.)*(.15+gloss*.21)*sky*high*bell((uv.x-.5)*3.2);
      body += vec3(.94,.98,1.)*sq(max(0.,gloss+.11))*.57*smoothstep(.4,.7,m);
      // A narrow silver kicker grazing the bottom of each convex lip.
      float kick = bell((m-.488+.07*ray.x-.046*silk)*25.);
      body += mix(silver,tint,.48)*kick*(.083+.28*glint)*panel*(1.-distant);
      // The distant rings reflect the large diffuser through a wider cone.
      float haze = sky*distant*bell((uv.x-.5)*3.97);
      body = mix(body, mix(silver,tint,.53)*(.351+.25*gloss+.12*chop+.069*facets),
                 haze*(.14+.44*high));
      float rake = smoothstep(.22,.69,abs(ray.x))*soft*edge;
      body += coat*rake*(.06+.15*glint)*(1.-distant);
      // Glancing fill on the broad, shallow backs of the outgoing waves.
      float fill = min(1.,crest) * smoothstep(.14,.56,m) * (1.-distant);
      body += mix(silver,tint,.26)*fill*(.092+.18*glint+.084*edge)*(.48+.52*soft);
      body *= 1.-.15*nearLight;
      body *= vec3(.999,.986,.946);
      body += overhead * vec3(1.17,.79,.53)*(.032+.15*glint+.125*flash);
      body += sky*high*silver*.024*bell((uv.x-.5)*3.);
      // A reflected edge of the softbox, broken up at the crests.
      float lip = bell((rim-.87)*7.)*(.5+.5*soft);
      body += mix(silver,tint,.36)*lip*(.055+.22*glint)*(.6+.4*sky);
      body *= mix(exposure,.75,collar);
      vec3 rgb = vec3(.013,.015,.016)+max(vec3(0.),body-.007)*fall;
      rgb += bead*vec3(.94,.98,1.);
      rgb += silver*collar*(.037+.1*max(-facing,0.))*rim;
      rgb = min(rgb, .81 + .22*(1.-exp(-max(rgb-.81,vec3(0.))*4.5)));
      rgb += .006*min(1.,energy)+.018*noiseAt(p);
      color = vec4(rgb,1.);
    }`;

  function setup() {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const gl = canvas.getContext('webgl2', {alpha:false, antialias:false, depth:false});
    if (!gl) throw new Error('Water requires WebGL 2');
    canvas.addEventListener('webglcontextlost', event => event.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => { draw = null; });
    const program = gl.createProgram();
    function shader(type, source) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program, sh);
      gl.deleteShader(sh);
    }
    shader(gl.VERTEX_SHADER, `#version 300 es
      void main() {
        gl_Position = vec4(gl_VertexID==1 ? 3. : -1., gl_VertexID==2 ? 3. : -1., 0., 1.);
      }`);
    shader(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform = name => gl.getUniformLocation(program,name);
    function texture(name, unit, width, height, internal, format, data) {
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D,0,internal,width,height,0,format,gl.UNSIGNED_BYTE,data);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.uniform1i(uniform(name),unit);
    }
    texture('train',0,2048,1,gl.RG8,gl.RG,waveTrain());
    const random = seed(72891);
    texture('noiseMap',1,256,256,gl.R8,gl.RED,Uint8Array.from({length:65536},()=>random()*256));
    const positions = new Float32Array(7*4);
    const uDrops = uniform('drops[0]'), uCount = uniform('count'), uTime = uniform('time');
    // Offsets from the host's two original emission points to the focal plane.
    // New impacts are already expressed in the player's camera coordinates.
    const framing = new Map([[-.6, [-77.25, 21]], [-.71, [82.5, -26.25]]]);
    let births;
    let state, last = 0, time = 0;
    return s => {
      // Integrate speed to avoid a phase jump when slow motion is switched on.
      if (state !== s || s.t < last) {
        state = s;
        births = new WeakMap();
        last = time = 0;
      }
      time += (s.t - last) * s.speed;
      last = s.t;
      const n = Math.min(7,s.drops.length);
      for (let i=0; i<n; ++i) {
        const drop = s.drops[s.drops.length-n+i];
        const [x,y,t0] = drop;
        const offset = framing.get(t0);
        let birth = births.get(drop);
        if (!birth || birth.t0 !== t0) {
          birth = { t0, at: time-(s.t-t0)*s.speed };
          births.set(drop, birth);
        }
        const age = time - birth.at;
        const k = i*4;
        positions[k] = x*1.05 + (offset ? offset[0] : 0);
        positions[k+1] = y*1.05 + (offset ? offset[1] : 0);
        // The original pair is phase locked. New impacts start their own clock.
        positions[k+2] = (offset ? time : age)*42;
        positions[k+3] = offset ? 550 : Math.min(550,age*350+18);
      }
      gl.uniform4fv(uDrops,positions);
      gl.uniform1i(uCount,n);
      gl.uniform1f(uTime,time);
      gl.drawArrays(gl.TRIANGLES,0,3);
      g.drawImage(canvas,0,0,W,H);
    };
  }
  let draw;
  art[7] = s => {
    if (!draw) draw = setup();
    draw(s);
  };
})();
