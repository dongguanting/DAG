'use strict';
// Flagship 18 · Thin disk seen by a distant observer. Distances in Schwarzschild radii.
(() => {
  const { cv, W, H } = window.DAGApp;
  const gl = cv.getContext('webgl2', {
    antialias: false, preserveDrawingBuffer: true, alpha: false, depth: false, stencil: false
  });
  const audio = window.DAGAudio;
  const equator = 0.177, pole = Math.PI / 2, roll = 0.068;
  const scale = 51.5;
  let tilt, yaw, spin, time, phase, transition, drag;
  const comets = [];

  const vertex = `#version 300 es
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    precision highp int;
    uniform vec2 resolution;
    uniform float phase, spin, yaw, tilt, roll, scale;
    out vec4 outColor;

    const float PI = 3.14159265359;
    const float CRITICAL = 2.59807621135;  // 3 sqrt(3) / 2
    float sat(float a) { return clamp(a, 0.0, 1.0); }
    float sq(float a) { return a * a; }
    float bell(float a) { return exp(-a*a); }
    mat2 rot(float a) {
      float c = cos(a), s = sin(a);
      return mat2(c, s, -s, c);
    }

    // u = 1/r, dphi/dlambda = h u². Projecting the null geodesic
    // d²x/dlambda² = -1.5 h² x / |x|^5 into its orbital plane gives
    // u'' = 1.5 u² - u. The impact parameter b fixes u'(0) = 1/b.
    // Each step ends at or before the next disk node, even on winding rays.
    vec3 trace(float b, float node, out float escape) {
      float u = 0.0, v = 1.0/b, phi = 0.0;
      vec3 hits = vec3(0.0);
      int order = 0;
      escape = 0.0;
      for (int i = 0; i < 96; ++i) {
        float h = min(node - phi, clamp(0.50 - 0.82*u, 0.116, 0.50));
        float a = u * (1.5*u - 1.0);
        float k = 3.0*u - 1.0;
        float j = k*v;
        float d4 = k*a + 3.0*v*v;
        float d5 = k*j + 9.0*v*a;
        float d6 = k*d4 + 12.0*v*j + 9.0*a*a;
        // Taylor propagation through the sixth derivative of u.
        u += h*(v + h*(a*0.5 + h*(j/6.0 + h*(d4/24.0 + h*(d5/120.0 + h*d6/720.0)))));
        v += h*(a + h*(j*0.5 + h*(d4/6.0 + h*(d5/24.0 + h*d6/120.0))));
        phi += h;
        if (u >= 1.0) break; // Horizon
        if (u <= 0.0) {
          escape = phi - atan(u/v);
          break;
        }
        if (phi >= node - 0.00001) {
          if (order == 0) hits.x = u;
          if (order == 1) hits.y = u;
          if (order == 2) hits.z = u;
          ++order;
          node += PI;
        }
      }
      return hits;
    }

    // Integer mixing keeps sub-pixel structure stable across camera moves.
    uint hash(uvec2 p) {
      uint a = p.x * 1597334677u + p.y * 3812015801u;
      a = (a ^ (a >> 16)) * 2246822519u;
      a = (a ^ (a >> 13)) * 3266489917u;
      return a ^ (a >> 16);
    }
    float rnd(vec2 p) {
      return float(hash(uvec2(ivec2(p)))) * (1.0/4294967296.0);
    }
    float noise2(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*(3.0-2.0*f);
      return mix(mix(rnd(i), rnd(i+vec2(1,0)), f.x),
                 mix(rnd(i+vec2(0,1)), rnd(i+1.0), f.x), f.y);
    }
    float fbm(vec2 p) {
      mat2 m = mat2(1.73, 1.13, -1.13, 1.73);
      return 0.53*noise2(p) + 0.27*noise2(m*p) +
             0.13*noise2(m*m*p) + 0.07*noise2(m*m*m*p);
    }
    vec3 aces(vec3 x) {
      return clamp((x*(2.51*x + 0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0);
    }

    vec3 stars(vec2 p, vec2 axis, float stretch, float radius) {
      uint h = hash(uvec2(ivec2(floor(p))));
      vec2 offset = vec2(h & 1023u, (h>>10)&1023u) / 1024.0;
      vec2 d = (fract(p) - 0.16 - 0.68*offset)/radius;
      float size = float(h>>20)/4096.0;
      float w = mix(0.68, 1.7, size*size);
      float fall = (sq(dot(d, axis)) + sq(dot(d, vec2(-axis.y,axis.x))/stretch))/(w*w);
      vec3 tint = mix(vec3(0.58,0.76,1.0), vec3(1.0,0.83,0.63),offset.x);
      float peak = sq(sq(size));
      float energy = 0.045 + 0.25*peak + 2.3*sq(sq(peak*peak*peak));
      return tint*energy*(exp(-fall) + 0.065*exp(-fall*0.073));
    }

    vec3 sky(float phi, float b, vec3 eye, vec3 ray, vec2 radial) {
      // Project the outgoing asymptote onto two sky layers. Finite
      // parallax in the near layer gives arcs near axial alignment.
      if (b < 3.3) return vec3(0.012,0.016,0.027);
      float a = phi - atan(b/8.9);
      vec3 skyDir = cos(a)*eye + sin(a)*ray;
      skyDir.xz = rot(yaw)*skyDir.xz;
      vec2 p = vec2(atan(skyDir.x,-skyDir.z), asin(clamp(skyDir.y,-1.0,1.0)));
      float stretch = 1.0 + 1.1*bell((b-5.2)/2.1);
      vec3 points = stars(p*128.0, radial, stretch, 0.056);
      points *= smoothstep(4.0,5.6,b)*smoothstep(0.006,0.11,abs(sin(a)));
      vec3 farDir = cos(phi)*eye + sin(phi)*ray;
      farDir.xz = rot(yaw)*farDir.xz;
      vec2 q = vec2(atan(farDir.x,-farDir.z), asin(clamp(farDir.y,-1.0,1.0)));
      points += stars(q*201.0+45.0, radial, 1.40, 0.061) * (0.29+0.28*bell((b-5.2)/2.1));
      points *= smoothstep(3.3,4.6,b);
      vec2 uv = vec2(p.x, skyDir.y + 0.235*skyDir.x + 0.164);
      vec3 background = vec3(0.011,0.014,0.021) + points;
      if (abs(uv.y)>0.45 || b<5.3) return background;
      float n = fbm(uv*vec2(13.0,18.0)+5.4);
      float dust = bell((uv.y + (n-0.5)*0.225)*7.5)*sq(n);
      dust *= smoothstep(5.3,8.7,b) * (0.18 + 3.0*sq(noise2(uv*463.0)));
      return background + vec3(0.13,0.14,0.17)*dust;
    }

    // Orbital advection in the equatorial plane. The warp grows with
    // radius as the tightly wound inner wind opens into turbulent filaments.
    float streams(vec2 dir, float r, float grazing, out float flow) {
      float l = log(r);
      // A bounded displacement between two rotating flows prevents long
      // integrations from stretching the noise domain to subpixel scales.
      float wind = smoothstep(3.7,8.0,r);
      vec2 q = rot(2.6*l + phase) * dir;
      vec2 p = rot(1.3*l - phase*0.74) * q;
      float warp = fbm(p * (1.07*r)) - 0.5;
      float eddy = fbm(p * (3.19*r) + 3.55*warp + 0.6*q) - 0.5;
      flow = (0.25 + 0.55*wind)*warp + 0.47*eddy;
      float shear = 0.003 + 0.094*wind*wind + 0.029*grazing;
      float s = l + shear*(warp + 0.35*eddy);
      float fibre = 0.48*noise2(vec2(s*61.0, q.x*1.4)) +
                    0.34*noise2(vec2(s*141.0, p.y*3.7)) +
                    0.18*noise2(vec2(s*288.0, q.x*6.3));
      float fire = (fibre-0.5)*(2.5-1.29*wind) + (0.25+1.5*grazing)*warp + (0.36+2.28*wind)*eddy;
      // Thin, twisted sheets of compressed gas between the outer swirls.
      float ridge = noise2(vec2(24.0*s+0.95*eddy+0.9*warp,p.y*5.0+eddy));
      float curl = bell(6.0*(ridge-0.49));
      fire += grazing * (0.83*curl-0.32);
      fire += (1.0-wind)*(0.15*sin(s*112.0)+0.09*sin(s*230.0));
      return exp(fire);
    }

    vec3 disk(float u, float b, vec2 dir, float signedX, float mu, float front, float underside) {
      if (u < 0.062 || u > 0.49) return vec3(0.0);
      float r = 1.0/u;
      float grazing = 1.0 - smoothstep(0.16,0.33,mu*b*u);
      float v = sqrt(0.5/(r-1.0));
      float line = clamp(-signedX*b*u,-1.0,1.0);
      float doppler = sqrt(1.0-v*v)/(1.0-line*v*spin);
      float temp = smoothstep(-0.62,0.67,(line-0.100*front)*1.25*spin);
      vec3 ice = vec3(0.33,0.70,1.29), amber = vec3(1.48,0.47,0.258);
      vec3 tint = mix(amber,ice,temp);
      tint.b *= 1.0 - temp*(1.0-temp)*0.53;
      tint = mix(tint,vec3(0.70,0.78,0.88),0.15*front*temp);
      tint.g += 0.11 * temp*(1.0-temp);
      float overhead = smoothstep(0.52,1.0,abs(sin(tilt)));
      tint = mix(tint, mix(vec3(1.45,0.9,0.59),vec3(1.26,0.31,0.14),
                 smoothstep(2.5,6.0,r)), overhead*overhead);
      float flow;
      float turbulence = streams(dir,r,grazing,flow);
      // More oblique paths see a longer emitting column and a cooler photosphere.
      float depth = underside * smoothstep(2.15,3.8,b);
      float radius = r;
      r -= depth*(0.47+0.36*max(r-3.0,0.0));
      r += flow * smoothstep(5.05,11.0,r)*4.3;
      float peak = 2.90 - 0.26*signedX*signedX;
      float heat = 1.91*bell((r-peak)/0.42) + 1.3*bell((r-3.85)/0.34)
                 + 0.37*bell((r-4.47)/0.91) + 0.17*bell((r-6.06)/0.62);
      float wings = 2.55*bell((r-3.5)/1.05) + 0.98*bell((r-5.44)/1.5)
                  + 0.39*bell((r-7.21)/1.30) + 0.080*bell((r-10.3)/1.81);
      wings = mix(wings, 1.83*bell((r-4.55)/1.17) + 0.41*bell((r-6.50)/1.55)
                  + 0.31*bell((r-9.0)/1.60) + 0.195*bell((r-12.34)/1.28), front);
      float intensity = mix(heat,wings,grazing) * smoothstep(2.0+front*0.82,2.45+front*1.20,r);
      intensity *= (1.0-smoothstep(12.5,15.8,radius))*turbulence;
      float limb = bell((mu*b*u-0.42)/0.21) * sq(signedX);
      intensity *= 1.0 + limb*(0.88-1.77*smoothstep(3.2,5.45,r))*(1.0-front);
      intensity *= 1.0 - 0.39*front*abs(line);
      intensity *= 1.0 + 0.345*signedX*bell((r-3.0)/2.5);
      return tint * intensity * pow(doppler,2.64*abs(spin)) * (1.0 + 0.24*(1.0-grazing));
    }

    void main() {
      vec2 px = (gl_FragCoord.xy/resolution - 0.5)*vec2(1280,720) + vec2(0,5);
      vec2 p = rot(-roll)*px;
      float b = max(length(p)/scale, 0.0001);
      vec2 n = p/(b*scale);
      float si = sin(tilt), co = cos(tilt);
      // Keep the two disk nodes distinct in the edge-on limit.
      if (abs(si)<0.006) si = si<0.0 ? -0.006 : 0.006;
      vec3 eye = vec3(0,si,co);
      vec3 ray = vec3(n.x, n.y*co, -n.y*si);
      float node = atan(abs(si), -ray.y*sign(si));
      vec2 dir = rot(yaw) * (cos(node)*eye.xz + sin(node)*ray.xz);
      float phi;
      vec3 hits = trace(b,node,phi);
      vec3 space = phi>0.0 ? sky(phi,b,eye,ray,n) : vec3(0.002,0.003,0.006);
      float mu = length(vec2(si,ray.y));
      float side = n.x*co;
      float front = 1.0-smoothstep(0.4,1.5,node);
      vec3 primary = disk(hits.x,b,dir,side,mu,front,0.0);
      vec3 secondary = disk(hits.y,b,-dir,side,mu,0.0,1.0);
      vec3 tertiary = disk(hits.z,b,dir,side,mu,0.0,0.0);

      // Locally integrate sub-pixel higher orders about the critical curve.
      float dist = (b-CRITICAL)*scale;
      float blue = smoothstep(-0.52,0.58,-side*min(b,1.0));
      vec3 glow = mix(vec3(1.0,0.42,0.23),vec3(0.28,0.64,1.0),blue);
      float caustic = bell(n.y*co/0.153);
      float psf = 0.93 + 0.54*(1280.0/resolution.x-1.0);
      float ring = (1.34 + 1.4*blue + 4.1*caustic)*bell(dist/psf);
      ring *= 1.0-0.46*front;
      // Attenuate the far-side disk where it is seen through foreground gas.
      float transmission = 1.0 - 0.61*front*smoothstep(0.04,0.25,primary.g);
      float second = mix(0.055,0.93,smoothstep(0.18,0.5,b-CRITICAL));
      vec3 radiance = primary + transmission*(secondary*second + tertiary*0.07 + glow*ring);
      vec3 color = aces(radiance);
      float scatter = 0.212*exp(-abs(dist)/6.8) + 0.398*exp(-abs(dist-39.0)/71.0)*smoothstep(-89.0,0.0,dist);
      scatter *= (1.0 + 0.52*abs(side) + 0.54*caustic);
      float mid = p.y + 39.0*si/0.177;
      scatter += co*0.32*exp(-abs(mid)/30.0)*bell(p.x/523.0);
      scatter += co*0.151*bell((abs(p.x)-328.0)/147.0)*bell(mid/112.0);
      vec3 mist = glow*scatter + vec3(0.4,0.49,0.61)*exp(-length(vec2(p.x+157.0,p.y+16.0*clamp(si*6.0,-1.0,1.0)))/33.0)*co;
      mist += vec3(0.006,0.009,0.013)*bell(b/1.4);
      color += (1.0-color)*(min(mist,vec3(1.0)) + space * (1.0 - sat(dot(color,vec3(0.5)))));
      color += (rnd(gl_FragCoord.xy)-0.5)*0.010;
      outColor = vec4(color, 1.0);
    }`;


  // Project a world-space emitter through the same gravitational field.
  // Shoot for u(theta)=1/r. Integrate du/d(1/b) alongside u for Newton's
  // correction. The initial guess is the second-order weak bending solution.
  const streamVertex = `#version 300 es
    precision highp float;
    uniform vec3 startDir, tangent;
    uniform float age, initialRadius, turns, yaw, tilt, roll, scale;
    out vec3 light;
    flat out int kind;
    out float phase;

    vec2 force(vec2 u) {
      return vec2(u.x*(1.5*u.x-1.0), u.y*(3.0*u.x-1.0));
    }
    float impact(float r, float c, float s) {
      float theta = atan(s,c);
      float h = theta/12.0;
      float w = (2.0/r)/(s+sqrt(s*s+2.0*(1.0-c)*(1.0-c)/r));
      for (int j=0; j<3; ++j) {
        vec2 u = vec2(0.0), v = vec2(w,1.0);
        for (int i=0; i<12; ++i) {
          vec2 a = force(u);
          vec2 b = force(u+0.5*h*v);
          vec2 d = force(u+0.5*h*v+0.25*h*h*a);
          vec2 e = force(u+h*v+0.5*h*h*b);
          u += h*(v + h*(a+b+d)/6.0);
          v += h*(a+2.0*b+2.0*d+e)/6.0;
        }
        w -= (u.x-1.0/r)/max(0.00001,u.y);
      }
      return 1.0/w;
    }

    void main() {
      int id = gl_VertexID;
      kind = min(2,id);
      phase = age-4.0;
      float seed = float(id);
      vec3 rnd = fract(sin(seed*vec3(22.787,14.422,8.57))*2431.376);
      float lag = max(0.0,seed-2.0)/511.0;
      float stretch = smoothstep(0.25,3.9,age);
      float t = age-lag*(0.16+0.58*stretch);
      float f = clamp(t*0.25,0.0,1.0);
      float a = turns*f*(0.18+0.82*f);
      float r = 2.73+(initialRadius-2.73)*pow(1.0-f,2.7)-1.18*smoothstep(0.8,1.0,f);
      vec3 dir = startDir*cos(a)+tangent*sin(a);
      dir.y *= 1.0-smoothstep(0.71,1.0,f);
      dir = normalize(dir);

      float width;
      if (id==0) {
        width = 150.0 + 45.0*stretch;
        light = mix(vec3(0.56,0.86,1.0),vec3(1.0,0.7,0.38),f);
        light *= 1.0-smoothstep(0.0,0.14,phase);
      } else if (id==1) {
        width = 530.0;
        light = vec3(1.0,0.67,0.31)*exp(-3.35*abs(phase))*smoothstep(-0.065,0.0,phase);
      } else {
        float flutter = (0.009+0.043*stretch)*(0.4+lag);
        float arm = mod(seed,3.0)-1.0;
        dir.y += flutter*(arm*sin(7.0*lag+age)+0.76*(rnd.y-0.5));
        r += flutter*(1.8*arm+2.1*(rnd.x-0.5));
        vec3 tint = mix(vec3(0.17,0.53,1.0),vec3(1.0,0.32,0.08),smoothstep(0.36,0.96,f));
        width = 7.0+18.0*rnd.z+stretch*4.0;
        light = tint*(0.050+0.31*stretch)*(0.12+0.88*rnd.z)*(1.0-lag);
        light *= smoothstep(0.0,0.06,t)*(1.0-smoothstep(0.0,0.29,t-4.0));
        if (phase>0.0 && (id%2)==0) {
          vec3 delta = normalize(rnd-0.5);
          delta.y *= 0.36;
          vec3 debris = r*dir + delta*sqrt(phase)*(0.5+3.4*rnd.z);
          dir = normalize(debris);
          r = max(1.03,length(debris));
          light = vec3(1.0,0.49,0.14)*exp(-3.7*phase)*rnd.z;
          width = 3.5+12.0*rnd.x;
        }
      }
      // Rotate the observer, leaving the disruption in the original orbit.
      float sy = sin(yaw), cy = cos(yaw);
      dir = normalize(dir);
      dir.xz = mat2(cy,-sy,sy,cy)*dir.xz;
      vec2 screen = vec2(dir.x,dir.y*cos(tilt)-dir.z*sin(tilt));
      float z = dir.z*cos(tilt)+dir.y*sin(tilt);
      float s = max(length(screen),0.0001);
      vec2 xy = screen * (impact(r,z,s)/s) * scale;
      xy = mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*xy - vec2(0.0,5.0);
      gl_Position = vec4(xy/vec2(640,360),0.0,1.0);
      gl_PointSize = width;
      light *= 0.58+0.42*smoothstep(-0.5,0.55,z);
    }`;

  const streamFragment = `#version 300 es
    precision highp float;
    in vec3 light;
    flat in int kind;
    in float phase;
    out vec4 outColor;
    void main() {
      vec2 p = gl_PointCoord*2.0-1.0;
      float r2 = dot(p,p);
      float intensity;
      if (kind==2) {
        intensity = 0.46*exp(-5.5*r2)+2.4*exp(-40.0*r2);
      } else {
        float r = sqrt(r2);
        float axis = abs(p.y+0.068*p.x);
        if (kind==0) {
          intensity = 4.0*exp(-650.0*r2) + 1.1*exp(-19.0*r) + 0.25*exp(-4.2*r);
          intensity += 0.35*exp(-135.0*axis-4.6*abs(p.x));
        } else {
          float shock = (r-0.85*max(0.0,phase))/0.014;
          intensity = 4.0*exp(-15.0*r) + 0.64*exp(-3.6*r) + 0.27*exp(-shock*shock);
          intensity += 1.5*exp(-110.0*axis-2.0*abs(p.x));
        }
        intensity *= 1.0-smoothstep(0.82,1.0,r);
      }
      outColor = vec4(light*intensity,0.0);
    }`;

  function program(vs, fs) {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
      }
      gl.attachShader(prog, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    const uniforms = {};
    for (let i=0; i<gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); ++i) {
      const name = gl.getActiveUniform(prog,i).name;
      uniforms[name] = gl.getUniformLocation(prog,name);
    }
    return { prog, uniforms };
  }

  const scene = program(vertex, fragment);
  const stream = program(streamVertex, streamFragment);
  // Keep the public canvas and pointer coordinates at 1280 × 720. Back off
  // the internal sample count only when sustained frame times exceed budget.
  // A renderbuffer can be resolved directly, without any sampler or texture.
  const frame = gl.createFramebuffer();
  const buffer = gl.createRenderbuffer();
  let width = W, height = H, previous = 0, elapsed = 0, samples = 0;
  let lastTime = -1;
  function setWidth(w) {
    width = w;
    height = w*H/W;
    if (width < W) {
      gl.bindRenderbuffer(gl.RENDERBUFFER,buffer);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,width,height);
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,buffer);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    samples = elapsed = previous = 0;
  }

  function updateBudget() {
    if (lastTime===time) return;
    lastTime = time;
    const now = performance.now(), ms = now-previous;
    previous = now;
    if (ms>100 || ms<4) {
      elapsed = samples = 0;
      return;
    }
    elapsed += ms;
    ++samples;
    if (samples < (width===W ? 10 : 24)) return;
    const average = elapsed/samples;
    if (average>18.5 && width>704) {
      const next = width * Math.max(0.70,Math.sqrt(14.8/average));
      setWidth(Math.max(704,32*Math.round(next/32)));
    } else if (average<14.5 && width<W) {
      setWidth(Math.min(W,width+64));
    }
    samples = elapsed = 0;
  }

  let autoFly = false, autoComet = 0.4, cometSide = 0;
  function reset() {
    setWidth(W);
    tilt = equator;
    yaw = time = phase = 0;
    spin = 0.75;
    comets.length = 0;
    transition = drag = null;
    autoFly = !window.DAGApp.still;
    autoComet = 0.4;
    cometSide = 0;
  }
  function launch(x = 0.22*W, y = 0.28*H) {
    // Invert the camera roll and place the launch on a plane through the lens.
    const px=x-W/2, py=H/2+5-y;
    const dx=px*Math.cos(roll)+py*Math.sin(roll);
    const dy=py*Math.cos(roll)-px*Math.sin(roll);
    const b = Math.hypot(dx,dy)/scale;
    const depth = Math.max(0,3.8-b);
    const sn=Math.sin(tilt), cs=Math.cos(tilt);
    const normalize = a => a.map(v=>v/Math.hypot(...a));
    const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    function world(x,y,z) {
      return [x*Math.cos(yaw)-z*Math.sin(yaw),y,x*Math.sin(yaw)+z*Math.cos(yaw)];
    }
    const direction = normalize(world(dx/scale,dy*cs/scale+depth*sn,depth*cs-dy*sn/scale));
    const [X,Y,Z] = direction;
    let axis = world(0,1,0.38);
    if (Math.abs(dot(axis,direction))>1.04) axis = world(0.6,0.8,0);
    const tangent = normalize([axis[1]*Z-axis[2]*Y,axis[2]*X-axis[0]*Z,axis[0]*Y-axis[1]*X]);
    const landing = world(0.36,0,0.93);
    const turns = Math.PI*6 + Math.atan2(dot(landing,tangent),dot(landing,direction));
    const radius = Math.max(2.94,Math.hypot(b,depth)-0.5);
    comets.push({direction,tangent,turns,radius,age:0});
    audio.playChime(146.83,1.65,false,0.52);
    audio.playChime(440,1.15,true,0.24);
  }
  function step(dt) {
    time += dt;
    phase += dt*(0.68+0.52*Math.abs(spin))*(spin<0?-1:1);
    if (autoFly && !drag && !transition) {
      yaw += dt*0.24;
      tilt = equator + 0.36*(0.5 - 0.5*Math.cos(time*0.55));
      autoComet -= dt;
      if (autoComet <= 0 && comets.length < 2) {
        autoComet = 2.6;
        cometSide = 1 - cometSide;
        launch(cometSide ? 0.21*W : 0.79*W, (0.20 + 0.10*cometSide)*H);
      }
    }
    if (transition) {
      const t = Math.min(1,(time-transition.start)/1.35);
      tilt = transition.from + (transition.to-transition.from)*t*t*(3-2*t);
      if (t === 1) transition = null;
    }
    for (let i=comets.length-1; i>=0; --i) {
      const c = comets[i];
      if (c.age<4 && c.age+dt>=4) {
        audio.playChime(73.42,2.65,false,0.76);
        audio.playChime(587.33,1.4,true,0.42);
      }
      c.age += dt;
      if (c.age>=5.4) comets.splice(i,1);
    }
  }
  function draw() {
    const u = scene.uniforms;
    updateBudget();
    if (width<W) gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    gl.viewport(0,0,width,height);
    gl.useProgram(scene.prog);
    gl.uniform2f(u.resolution,width,height);
    gl.uniform1f(u.phase,phase);
    gl.uniform1f(u.yaw,yaw);
    gl.uniform1f(u.tilt,tilt);
    gl.uniform1f(u.spin,spin);
    gl.uniform1f(u.scale,scale);
    gl.uniform1f(u.roll,roll);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if (width<W) {
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
      gl.blitFramebuffer(0,0,width,height,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.LINEAR);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
      gl.viewport(0,0,W,H);
    }
    if (!comets.length) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.useProgram(stream.prog);
    const s = stream.uniforms;
    gl.uniform1f(s.scale,scale);
    gl.uniform1f(s.yaw,yaw);
    gl.uniform1f(s.tilt,tilt);
    gl.uniform1f(s.roll,roll);
    for (const c of comets) {
      gl.uniform3fv(s.startDir,c.direction);
      gl.uniform3fv(s.tangent,c.tangent);
      gl.uniform1f(s.initialRadius,c.radius);
      gl.uniform1f(s.turns,c.turns);
      gl.uniform1f(s.age,c.age);
      gl.drawArrays(gl.POINTS,0,514);
    }
    gl.disable(gl.BLEND);
  }
  const incline = a => Math.max(-pole,Math.min(pole,a));
  window.DAGApp.mount({
    init: reset, step, draw,
    pointer(k,x,y) {
      if (k === 'down') {
        autoFly = false;
        transition = null;
        drag = {x,y,tilt,yaw,moved:false};
      } else if (k === 'move' && drag) {
        const dx=x-drag.x, dy=y-drag.y;
        if (Math.hypot(dx,dy)>4) drag.moved=true;
        if (!drag.moved) return;
        yaw = drag.yaw + dx*Math.PI*2/W;
        tilt = incline(drag.tilt + dy*0.005);
      } else if (k === 'up') {
        if (drag && !drag.moved) launch(x,y);
        drag=null;
      }
    },
    key(code,down) {
      if (!down) return;
      if (code==='Space') launch();
      if (['ArrowUp','KeyW','ArrowDown','KeyS'].includes(code)) {
        autoFly=false;
        transition=null;
        tilt=incline(tilt+(code==='ArrowUp'||code==='KeyW'?0.14:-0.14));
      }
    },
    action(i) {
      if (i===-1) reset();
      if (i===0) launch(W*(0.18+0.64*Math.random()),H*(0.1+0.21*Math.random()));
      if (i===1) {
        autoFly = false;
        const polar = Math.abs(transition ? transition.to : tilt)>0.86;
        transition = { from: tilt, to: polar ? equator : pole, start: time };
      }
    },
    weather(v) { spin = 0.75 + 0.248*Math.max(0,Math.min(1,v)); },
    set(p) {
      if (!p) return;
      if (p.spin !== undefined) spin = Math.max(-0.998, Math.min(0.998, +p.spin));
      if (p.tilt !== undefined) { autoFly = false; transition = null; tilt = incline(+p.tilt); }
      if (p.yaw !== undefined) { autoFly = false; transition = null; yaw = +p.yaw; }
      if (p.autoFly !== undefined) autoFly = !!p.autoFly;
      if (p.launch) launch(W*(0.22+0.56*Math.random()), H*(0.12+0.20*Math.random()));
    },
    tour() { launch(); },
    clear() { drag=null; },
    reading() {
      return `倾角 ${Math.round(tilt*180/Math.PI)}°  ·  自旋 a=${spin.toFixed(2)}  ·  在轨恒星 ${comets.length}`;
    }
  });
})();
