'use strict';
// Flagship #19 · Kerr lens. Lengths in Schwarzschild radii, G = c = 1, M = 1/2.
(function () {
  const { cv, W, H, still } = window.DAGApp;
  const A = window.DAGAudio;
  const PI = Math.PI, TAU = 2 * PI, DEG = PI / 180;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const initialTilt = 11 * DEG;
  const phase = Math.asin((initialTilt/DEG - 21) / 11);
  const viewHeight = 12.75;
  const pixelsPerRs = H / viewHeight;
  const defaults = () => ({
    t: 0, tilt: initialTilt, yaw: 0, spin: 0.86, drag: null,
    autoFly: !still, autoComet: 0.4, serial: 0, comets: []
  });
  const st = defaults();

  const vertex = `#version 300 es
    out vec2 uv;
    void main() {
      uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
    }`;

  const header = `#version 300 es
    precision highp float;
    precision highp sampler2D;
    in vec2 uv;
    out vec4 frag;
    const float TAU = 6.28318530718;
    float sq(float a) { return a*a; }
    mat2 rotate(float a) {
      float c = cos(a), s = sin(a);
      return mat2(c,s,-s,c);
    }
    vec3 hash3(vec2 p) {
      vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
      q += dot(q, q.yxz + 33.33);
      return fract((q.xxy + q.yzz) * q.zyx);
    }
    vec3 packLight(vec3 c) {
      #ifdef LOW_RANGE
        return sqrt(max(c, vec3(0.0)) * (1.0/32.0));
      #else
        return c;
      #endif
    }
    vec3 light(sampler2D src, vec2 p) {
      vec3 c = texture(src, p).rgb;
      #ifdef LOW_RANGE
        return c*c*32.0;
      #else
        return c;
      #endif
    }
  `;

  // Bake a toroidal, three-channel noise field once. Advection, distortion and
  // radiative transfer happen in the ray shader, independently at every hit.
  const turbulence = header + `
    vec3 noiseAt(vec2 p, float n) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*f*(f*(f*6.0 - 15.0) + 10.0);
      vec2 a = mod(i,n), b = mod(i+1.0,n);
      return mix(mix(hash3(a), hash3(vec2(b.x,a.y)), f.x),
                 mix(hash3(vec2(a.x,b.y)), hash3(b), f.x), f.y);
    }
    void main() {
      vec3 warp = noiseAt(uv*6.0,6.0);
      vec2 p = uv + .036*(warp.xy-.5);
      vec3 sum = vec3(0.0);
      float n = 8.0, amp = .47, ridges = 0.0;
      for (int i=0;i<7;i++) {
        vec3 v = noiseAt(p*n+19.3,n);
        sum += amp*(v-.5);
        ridges += amp*abs(v.z*2.0-1.0);
        p += .20*(v.yz-.5)/n;
        amp *= .54;
        n *= 2.0;
      }
      frag = vec4(.5+1.45*sum, ridges);
    }`;

  const scene = header + `
    uniform sampler2D cloud;
    uniform sampler2D critical;
    uniform vec2 size;
    uniform vec2 eye; // sin and cos of elevation
    uniform float clock, azimuth, spin, offset, isco;
    const float HEIGHT = ${viewHeight.toFixed(2)};

    // Bardeen's critical curve, tabulated against cos(position angle).
    float shadowRadius(float c) {
      float x = clamp(c*128.0+128.0,0.0,256.0);
      int i = min(int(x),255);
      return mix(texelFetch(critical,ivec2(i,0),0).r,
                 texelFetch(critical,ivec2(i+1,0),0).r,x-float(i));
    }

    // The sky is evaluated in the asymptotic *outgoing* direction. Derivatives
    // of that direction spread star images into tangential gravitational arcs.
    vec3 stars(vec2 sky, vec2 footprint, float cells, float seed, float count) {
      vec2 p = sky*cells;
      vec2 id = floor(p);
      id.x = mod(id.x,cells);
      vec3 rand = hash3(id+seed);
      if (rand.z > count) return vec3(0);
      vec2 d = fract(p)-.5-(rand.xy-.5)*.74;
      float lum = pow(rand.z/count, 16.0);
      vec2 w = footprint*cells;
      // Convolve a tiny angular source with a pixel PSF. Limit the filter
      // radius to keep every image inside its jittered cell.
      float px = 720./size.y;
      float mag = clamp(.000138*px/max(1.e-7,length(footprint)),.25,2.);
      float sigma = (.34 + .27*lum)/px;
      vec2 r = min(vec2(.05),max(vec2(.00001),w*sqrt(.14+sq(sigma*mag))));
      float flux = (.11+4.1*lum)*min(1.2,mag)*(.6+.4*px);
      float r2 = dot(d/r,d/r);
      float intensity = (exp(-.5*r2)+.034*exp(-.09*r2))*flux;
      vec3 tint = mix(vec3(.43,.67,1.),vec3(1.,.68,.39),smoothstep(.15,.92,rand.x));
      return tint*intensity;
    }

    vec3 celestial(vec3 dir) {
      dir.xz = rotate(-azimuth)*dir.xz;
      dir.xy = rotate(.32)*dir.xy;
      dir.yz = rotate(-.16)*dir.yz;
      return dir;
    }
    vec3 skyLight(vec3 dir, vec3 dx, vec3 dy) {
      vec2 sky = vec2(atan(dir.x,dir.z), asin(clamp(dir.y,-1.,1.)))/TAU;
      float lat = max(.0001,dot(dir.xz,dir.xz));
      vec2 pixel = vec2(length(vec2(dot(dx.xz,vec2(dir.z,-dir.x)),
                                   dot(dy.xz,vec2(dir.z,-dir.x))))/lat,
                        length(vec2(dx.y,dy.y))*inversesqrt(lat))/TAU;
      float lod = log2(max(1.,1024.*max(pixel.x,pixel.y)));
      vec2 q = sky*3.;
      vec3 gas = textureLod(cloud,q,lod+1.5).rgb;
      vec3 dust = textureLod(cloud, q*4.+gas.xy*.15,lod+3.3).rgb;
      float band = exp(-sq((dir.y+.28*(gas.r-.5)) * 3.15));
      float haze = band * (.084 + 3.7*sq(gas.g)) * (.32 + 2.3*sq(dust.b));
      vec3 skyCol = vec3(.00068,.00115,.0028)
          + haze * mix(vec3(.0025,.0062,.0153),vec3(.009,.004,.0024),sq(dust.r));
      skyCol += stars(sky,pixel,260.,16.,.29);
      skyCol += stars(sky,pixel,510.,41.,.32+.27*band)*.32;
      skyCol += stars(sky,pixel,1150.,83.,.2+.36*band)*.12;
      return skyCol;
    }
    // Differential rotation in Boyer-Lindquist coordinates. Crossfade advected
    // patches half a cycle apart so shear never stretches a texel indefinitely.
    vec4 flow(vec2 p, float omega, float lod) {
      float t = fract(clock/14.);
      vec2 drift = vec2(14.*omega,0.);
      vec4 a = textureLod(cloud,p-drift*(t-.5),lod);
      vec4 b = textureLod(cloud,p+vec2(.31,.62)-drift*(fract(t+.5)-.5),lod);
      return mix(b,a,smoothstep(.0,.5,min(t,1.-t)));
    }

    // Spectral approximation in linear RGB, with a cooler Wien tail.
    vec3 spectrum(float temp) {
      float k = clamp(temp,.0,1.65);
      return mix(vec3(1., .037+.415*k*k, .005+.152*k*k*k*k),
                 vec3(.32,.7,1.3), smoothstep(1.12,1.72,k));
    }

    // State = (unit direction in the dragged frame, inverse BL radius).
    // path is the path length in local scale heights. transfer.a is transmission.
    void gasSample(inout vec4 transfer, vec4 pos, float twist, float path,
                   float lambda, float lod, bool sheet) {
      float u = pos.w;
      if (u < .059 || u*isco > 1. || path < .0001) return;
      float r = 1./u, a = .5*spin;
      // The dense photosphere truncates outside the ISCO. A much thinner
      // hot flow fills the gap down to the last stable prograde orbit.
      float rInner = 1.96 + isco*.8;
      float x = log(r/rInner);
      float rim = smoothstep(-.105,.055,x);
      float edge = 1.-smoothstep(7.,14.5,r);
      float fuel = (rim + .0014*smoothstep(isco,isco+.55,r)) * edge;
      if (fuel < .00025) return;
      float angle = (atan(pos.x,pos.z)+azimuth+twist)/TAU;
      float beta = sqrt(.5*u)*u;
      float omega = beta/(1.+a*beta);
      float h = pos.y;
      // Anisotropic, wound-up magnetic filaments within larger eddies.
      vec2 p = vec2(3.*angle+.91*x,1.40*x + .67*h);
      vec4 curls = flow(p, 5.82*omega, lod);
      float offsetY = .024*(curls.r-.5)+.009*(curls.b-.5);
      vec2 stream = vec2(angle+.48*x-clock*.032, x+offsetY+.31*h);
      vec4 lanes = textureLod(cloud, stream*vec2(3.,4.2)+.19,lod+.65);
      float contrast = (curls.g-.5)*2.9 + (lanes.r-.5)*2.8 + (lanes.a-.4)*1.2;
      if (sheet) {
        vec4 lace = textureLod(cloud, vec2(8.*angle+1.51*x-.085*clock+curls.g*.07,
                                           12.*stream.y+.04*lanes.b),lod+1.85);
        contrast += (lace.g-.5)*1.9 + .65*(lace.a-.4);
      } else {
        contrast += 1.6*(lanes.b-.5);
      }
      float brightness = exp2(clamp(contrast*1.67,-3.7,3.35));
      // g = 1 / [u^t (1 - Omega Lz/E)] includes both transverse Doppler
      // and gravitational redshift for an equatorial prograde emitter.
      float gravity = sqrt(max(.001,1.-1.5*u+2.*a*beta))/(1.+a*beta);
      float doppler = 1./max(.29,1.-lambda*omega);
      float g = gravity*pow(doppler, .66+1.82*(spin-.75));
      float heat = exp(-.745*x);
      float temp = 1.33*heat*pow(g,.84)*(.96+.09*contrast);
      vec3 color = spectrum(temp);
      float power = 2.66*heat*heat*heat*heat*g*g*g;
      power *= mix(.066*exp(2.9*x),1.,rim);
      float column = fuel*path;
      if (sheet) {
        column *= 4.5;
        power *= 1.+.87*exp(-sq((x-.055)*10.));
      } else {
        column *= .09*exp(-sq((h-offsetY*.86)*45.));
        power *= .87;
        color *= vec3(1.,.71,.50);
      }
      float opacity = 1.-exp(-column*(.32+.68*sqrt(brightness)));
      transfer.rgb += transfer.a*opacity*color*power*brightness;
      transfer.a *= 1.-opacity;
    }

    // One Numerov interval with second-order dense output. Integrate the
    // atmosphere in front of and behind the photosphere separately.
    vec4 atPoint(vec4 p, vec4 delta, vec4 force, float f) {
      return p + f*(delta-.5*(1.-f)*force);
    }
    void atmosphere(inout vec4 lightRay, vec4 p, vec4 delta, vec4 force,
                    float turn, float dtwist, float start, float end, float stepAngle,
                    float lambda, float lod) {
      float width = end-start;
      if (width <= 0.) return;
      // Quadrature in the gas. At grazing incidence, a single angular
      // interval spans many radii. Filter over each sample's radial footprint.
      int n = abs(eye.x)<.086 ? 6 : 2;
      float stride = width/float(n);
      for (int i=0; i<6; ++i) {
        if (i>=n) break;
        float f = start+(float(i)+.5)*stride;
        vec4 point = atPoint(p,delta,force,f);
        if (point.w < .068) continue;
        float radial = abs(delta.w)*stride/point.w;
        float column = length(vec2(stride*stepAngle,radial))/.052;
        float mip = max(lod+.7,log2(1.+390.*radial));
        gasSample(lightRay,point,turn+dtwist*f,column,lambda,mip,false);
      }
    }
    void disk(inout vec4 lightRay, vec4 p, vec4 next, vec4 force,
              float turn, float dtwist, float stepAngle, float lambda, float lod) {
      vec4 d = next-p;
      float inv = 1./(abs(d.y)>1.e-7 ? d.y : 1.e-7);
      float mid = -p.y*inv;
      float extent = .078*abs(inv);
      float start = max(0.,mid-extent), end = min(1.,mid+extent);
      float surface = clamp(mid,start,max(start,end));
      atmosphere(lightRay,p,d,force,turn,dtwist,start,surface,stepAngle,lambda,lod);
      if (mid >= 0. && mid < 1. && abs(d.y)>.000001) {
        vec4 point = atPoint(p,d,force,mid);
        float inc = stepAngle*abs(inv);
        float path = min(4.,.42*inc);
        float mip = max(lod,log2(1.+5.*inc*max(0.,point.w)*720./size.y));
        gasSample(lightRay,point,turn+dtwist*mid,path,lambda,mip,true);
      }
      atmosphere(lightRay,p,d,force,turn,dtwist,surface,end,stepAngle,lambda,lod);
    }

    // Kerr null geodesic in Mino time. J2 = Q + Lz^2, K = Q + (Lz-a)^2.
    // The radial potential for u=1/r is
    // (u')² = 1 + (a²-J²)u² + K u³ - a² Q u⁴.
    // For a=0 this gives u''+h²u=1.5h²u², the orbit equation of
    // d²p/ds² = -1.5 h² p / r^5. Evolve the angular unit vector instead
    // of theta and phi to avoid polar singularities, integrating drag separately.
    vec4 forceAt(vec4 p, vec4 k) {
      vec3 angular = -(k.x + 2.*k.y*p.y*p.y)*p.xyz;
      angular.y += k.y*p.y;
      float radial = p.w*((k.y-k.x)+p.w*(k.z-k.w*p.w));
      return vec4(angular,radial);
    }

    void main() {
      vec2 plane = (gl_FragCoord.xy-.5*size)*(HEIGHT/size.y);
      float radius = length(plane);
      float cosPA = plane.x/max(.00001,radius);
      float edge = radius-shadowRadius(cosPA);
      vec2 b = plane + vec2(offset,0.);
      float a = .5*spin;
      float lambda = -b.x*eye.y;
      float j2 = dot(b,b)-sq(a*eye.x);
      float carter = j2-lambda*lambda;
      float K = j2+a*(a-2.*lambda);
      float invB = inversesqrt(max(2.,dot(b,b)));
      float stepAngle = .15;
      float ds = stepAngle*invB, ds2 = ds*ds;
      vec4 k = ds2*vec4(j2,a*a,1.5*K,2.*a*a*carter);
      vec4 p = vec4(0.,eye.x,eye.y,0.);
      vec4 velocity = vec4(b.x,b.y*eye.y,-b.y*eye.x,1.)*ds;
      vec4 F = forceAt(p,k);
      vec4 dF = -(k.x+2.*k.y*sq(p.y))*velocity;
      dF.xyz -= 4.*k.y*p.y*velocity.y*p.xyz;
      dF.y += k.y*velocity.y;
      dF.w = (k.y-k.x)*velocity.w;
      // z = p - F/12. The Taylor start avoids a biased impact parameter.
      vec4 z = p-F/12.;
      vec4 dz = velocity + .5*F + dF/12.;
      vec4 prevF = F-dF;
      float turn = 0.;
      float horizon = .5+sqrt(.25-a*a);
      float primaryLod = max(0.,1.+log2(720./size.y));
      float lod = min(7.4,primaryLod-1.18*log2(clamp(abs(edge),.014,1.)));
      vec4 transfer = vec4(0,0,0,1);
      vec3 farRay = vec3(0,0,-1);
      bool escaped = false;

      for (int i=0; i<105; ++i) {
        z += dz;
        vec4 guess = z + (2.*F-prevF)/12.;
        vec4 newF = forceAt(guess,k);
        vec4 next = z + newF/12.;
        dz += newF;
        vec4 curve = .5*(F+newF);
        float u = .5*(p.w+next.w)-.125*curve.w;
        float dtwist = -ds*a*u*(1.-a*lambda*u)/max(.012,1.-u+sq(a*u));
        if (min(abs(p.y),abs(next.y)) < .078 || p.y*next.y<=0.) {
          if (max(p.w,next.w)>.055 && min(p.w,next.w)*isco<1.) {
            // Only strongly deflected images need critical-curve filtering.
            float mip = mix(primaryLod,lod,smoothstep(2.2,3.1,float(i)*stepAngle));
            disk(transfer,p,next,curve,turn,dtwist,stepAngle,lambda,mip);
          }
        }
        if (next.w <= 0.) {
          float t = p.w/(p.w-next.w);
          farRay = normalize(atPoint(p,next-p,curve,t).xyz);
          farRay.xz = rotate(-turn-dtwist*t)*farRay.xz;
          escaped = true;
          break;
        }
        if (next.w*horizon >= 1. || transfer.a<.001) break;
        turn += dtwist;
        prevF = F;
        F = newF;
        p = next;
      }
      farRay = celestial(farRay);
      vec3 dx = dFdx(farRay), dy = dFdy(farRay);
      vec3 rgb = transfer.rgb;
      if (escaped && edge>0.) rgb += transfer.a*skyLight(farRay,dx,dy);
      // Unresolved higher-order images at the critical curve. Integrate
      // their narrow radial profile across a pixel, even at reduced resolution.
      float px = HEIGHT/size.y;
      float sigma = sqrt(sq(.008)+sq(.40*px));
      float ring = .007/sigma*exp(-.5*sq((edge-.003)/sigma));
      ring += .055*exp(-abs(edge)*35.) + .006*exp(-abs(edge)*7.);
      float approaching = .5-.49*cosPA*eye.y;
      vec3 ringColor = mix(vec3(1.,.34,.09),vec3(1.,.86,.64),approaching);
      rgb += ringColor*ring*(2.5+6.5*approaching)*(transfer.a*transfer.a);
      frag = vec4(packLight(max(rgb,vec3(0.))),1.);
    }`;

  const downsample = header + `
    uniform sampler2D src;
    uniform vec2 texel;
    void main() {
      // Overlapping tent footprints suppress shimmer from subpixel emissive gas.
      vec3 c = light(src,uv)*.25;
      vec2 d = texel*.92;
      c += (light(src,uv+d)+light(src,uv-d)
           +light(src,uv+vec2(d.x,-d.y))+light(src,uv+vec2(-d.x,d.y)))*.125;
      c += (light(src,uv+vec2(2.*d.x,0.))+light(src,uv-vec2(2.*d.x,0.))
           +light(src,uv+vec2(0.,2.*d.y))+light(src,uv-vec2(0.,2.*d.y)))*.0625;
      frag = vec4(packLight(c),1.);
    }`;

  const composite = header + `
    uniform sampler2D src, b1, b2, b3, b4, b5, b6;
    vec3 aces(vec3 x) {
      return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);
    }
    void main() {
      vec3 color = light(src,uv);
      vec3 bloom = .14*light(b1,uv) + .091*light(b2,uv)
                 + .070*light(b3,uv) + .043*light(b4,uv)
                 + .025*light(b5,uv) + .017*light(b6,uv);
      color += bloom*vec3(1.,.80,.65);
      vec2 lens = (uv-.5)*vec2(1.1,1.);
      color *= 1.-.87*dot(lens,lens);
      // Shoulder desaturation for incandescent highlights, plus film grain
      // in display space to keep the long, dark bloom gradients continuous.
      color = mix(color,vec3(dot(color,vec3(.3,.55,.15))),
                  .098*smoothstep(3.,14.,max(color.r,color.b)));
      vec3 printColor = pow(aces(color),vec3(1./2.2));
      float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      frag = vec4(printColor+grain*(1.45/255.),1.);
    }`;

  // Comets are additive strips in the observer's impact plane. All widths are
  // measured in output pixels, independent of the ray pass's resolution.
  const streakVertex = `#version 300 es
    layout(location=0) in vec2 position;
    layout(location=1) in vec2 local;
    layout(location=2) in vec3 radiance;
    out vec2 coord;
    out vec3 power;
    void main() {
      gl_Position = vec4(position*vec2(1./640.,1./360.),0.,1.);
      coord = local;
      power = radiance;
    }`;
  const streak = header + `
    in vec2 coord;
    in vec3 power;
    uniform bool head;
    void main() {
      vec2 p = coord;
      float energy;
      if (head) {
        float rr = dot(p,p);
        energy = 8.*exp(-rr*.17) + .58*exp(-rr*.013) + .058*exp(-rr*.00135);
        energy += .58*exp(-abs(p.y)*1.24-abs(p.x)*.064)
                + .22*exp(-abs(p.x)*1.27-abs(p.y)*.15);
      } else {
        float fil = p.x+.19*sin(p.y*23.);
        energy = exp(-15.*p.x*p.x) + .12*exp(-1.1*p.x*p.x)
               + .46*exp(-60.*sq(fil-.41*sin(p.y*6.)));
      }
      frag = vec4(packLight(power*energy),0.);
    }`;

  // Project spherical photon orbits at the current observer latitude. The
  // horizontal coordinate is monotone in orbit radius on the visible branch.
  const curve = new Float32Array(257);
  let shift, isco, lastTilt, lastSpin;
  function updateLens() {
    if (st.tilt === lastTilt && st.spin === lastSpin) return;
    const a = .5*st.spin, c = Math.cos(st.tilt);
    const z1 = 1 + Math.cbrt(1-st.spin**2)*(Math.cbrt(1+st.spin)+Math.cbrt(1-st.spin));
    const z2 = Math.sqrt(3*a*a*4 + z1*z1);
    isco = .5*(3 + z2 - Math.sqrt((3-z1)*(3+z1+2*z2)));

    let x, b2;
    function project(r) {
      const delta = r*r-r+a*a;
      const K = 4*r*r*delta / ((r-.5)*(r-.5));
      x = (r*r*(r-1.5)+a*a*(r+.5))/(a*(r-.5)*c);
      b2 = 2*r*r + a*a*(2-c*c) + K/(2*r);
    }
    function bisect(direction, origin) {
      let lo = .5+Math.sqrt(.25-a*a), hi = 2.001;
      for (let j=0;j<24;j++) {
        const r = (lo+hi)*.5;
        project(r);
        const radius = Math.sqrt(Math.max(0,b2-2*x*origin+origin*origin));
        if (x-origin < direction*radius) lo = r;
        else hi = r;
      }
      return x;
    }
    const left = bisect(-1,0), right = bisect(1,0);
    shift = (left+right)*.5;
    for (let i=0; i<curve.length; i++) {
      bisect(i/128-1,shift);
      curve[i] = Math.sqrt(b2-2*x*shift+shift*shift);
    }
    gl.bindTexture(gl.TEXTURE_2D,critical);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,curve.length,1,gl.RED,gl.FLOAT,curve);
    lastTilt = st.tilt;
    lastSpin = st.spin;
  }

  function ringRadius(angle) {
    const u = (1 + Math.cos(angle))*128, i = Math.min(255,Math.floor(u));
    return pixelsPerRs * (curve[i] + (u-i)*(curve[i+1]-curve[i]));
  }

  const gl = cv.getContext('webgl2', {
    alpha: false, depth: false, stencil: false, antialias: false,
    preserveDrawingBuffer: still, powerPreference: 'high-performance'
  });
  let hdr, critical, noise, ray, blur, film, cometProgram, strips, vbo, screen;
  let levels = [], tier = 0;
  const scales = [1, .85, .7, .58];

  function program(fs, vs = vertex) {
    const program = gl.createProgram();
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
      }
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER,vs);
    compile(gl.FRAGMENT_SHADER,hdr ? fs : fs.replace('#version 300 es','#version 300 es\n#define LOW_RANGE'));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const loc = {};
    for (let i=0; i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(program,i).name;
      loc[name] = gl.getUniformLocation(program,name);
    }
    return { program, loc };
  }

  function texture(w,h,format,filter,wrap=gl.CLAMP_TO_EDGE,mips=1) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texStorage2D(gl.TEXTURE_2D,mips,format,w,h);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips>1 ? gl.LINEAR_MIPMAP_LINEAR : filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
    return tex;
  }
  function target(w,h,bake=false) {
    const tex = bake ? texture(w,h,gl.RGBA8,gl.LINEAR,gl.REPEAT,11) :
      texture(w,h,hdr ? gl.RGBA16F : gl.RGBA8,gl.LINEAR);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('Incomplete Kerr render target');
    }
    return { w,h,tex,fbo };
  }
  function resize() {
    for (const t of levels) {
      gl.deleteFramebuffer(t.fbo);
      gl.deleteTexture(t.tex);
    }
    const scale = still ? 2 : scales[tier];
    levels = [];
    for (let i=0; i<=6; i++) {
      const s = i===0 ? scale : Math.min(1,scale)/(1<<i);
      levels.push(target(Math.round(W*s),Math.round(H*s)));
    }
  }
  function pass(shader,t) {
    gl.bindFramebuffer(gl.FRAMEBUFFER,t ? t.fbo : null);
    gl.viewport(0,0,t ? t.w : W,t ? t.h : H);
    gl.useProgram(shader.program);
    return shader.loc;
  }
  function sample(loc,tex,i) {
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1i(loc,i);
  }
  function triangle() {
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function init() {
    if (!gl) throw new Error('WebGL 2 is required for the Kerr renderer');
    if (cv.width!==W || cv.height!==H) { cv.width=W; cv.height=H; }
    hdr = !!gl.getExtension('EXT_color_buffer_float');
    timer = !still && gl.getExtension('EXT_disjoint_timer_query_webgl2');
    query = null;
    levels = [];
    frames = samples = frameCost = fast = lastFrame = 0;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.DITHER);
    screen = gl.createVertexArray();
    gl.bindVertexArray(screen);
    ray = program(scene);
    blur = program(downsample);
    film = program(composite);
    cometProgram = program(streak,streakVertex);
    const bake = program(turbulence);
    noise = target(1024,1024,true);
    pass(bake,noise);
    triangle();
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,noise.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.deleteFramebuffer(noise.fbo);
    gl.deleteProgram(bake.program);
    critical = texture(curve.length,1,gl.R32F,gl.NEAREST);
    lastTilt = lastSpin = undefined;
    resize();

    strips = gl.createVertexArray();
    gl.bindVertexArray(strips);
    vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    for (let i=0;i<3;i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2 ? 3 : 2,gl.FLOAT,false,28,i*8);
    }
    gl.bindVertexArray(screen);
  }

  const segments = 88;
  const limit = 24;
  const trailData = new Float32Array(limit*(segments+1)*2*7);
  const heads = new Float32Array(limit*6*7);
  const corners = [-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1];

  function launchComet(x,y,age=0) {
    const n = st.serial++;
    if (x===undefined) {
      x = W*(n%2===0 ? .18 : .82);
      y = H*(.19+.58*((.618034*n+.11)%1));
    }
    const dx = x-W*.5, dy = H*.5-y, r = Math.hypot(dx,dy);
    if (st.comets.length===limit) st.comets.shift();
    const comet = {
      r, angle: Math.atan2(dy,dx), age, duration: 1.88 + Math.min(1.3,r/440),
      pitch: n*2.39996, note: [293.66,369.99,440,493.88,329.63][n%5],
      flared: false
    };
    st.comets.push(comet);
    A.playChime(comet.note,.85,false,.4);
  }

  function trajectory(c,age,out) {
    const u = clamp(age/c.duration,0,1);
    const phaseAdvance = (2.95+.5*st.spin)*u + 5.38*u*u*u;
    const angle = c.angle + phaseAdvance + .15*Math.sin(phaseAdvance*2.);
    const base = ringRadius(c.angle);
    // A click in front of the shadow starts on the near side. Carry it
    // out into the visible orbit before it makes its final inward crossing.
    const lift = Math.min(1,u*4.5);
    const extra = Math.max(0,base+116-c.r)*lift*(2-lift);
    const flatten = 1-.32*Math.sin(phaseAdvance+c.pitch)**2*Math.sin(u*PI);
    const dist = ringRadius(angle) + (c.r-base+extra)*(1-u)*flatten;
    out[0] = Math.cos(angle)*dist;
    out[1] = Math.sin(angle)*dist;
  }
  const pos = [0,0], tangent = [0,0];
  function drawComets() {
    const count = st.comets.length;
    if (!count) return;
    let idx = 0, hi = 0;
    for (const c of st.comets) {
      const after = Math.max(0,c.age-c.duration);
      const fade = Math.exp(-after*8.);
      const flare = c.flared ? Math.exp(-after*6.) : 0;
      const end = Math.min(c.age,c.duration);
      const trailTime = Math.min(end,.76);
      for (let j=0; j<=segments; j++) {
        const s = j/segments, time = end-s*trailTime;
        trajectory(c,time,pos);
        trajectory(c,time+.001>c.duration ? time-.001 : time+.001,tangent);
        let dx = tangent[0]-pos[0], dy = tangent[1]-pos[1];
        const norm = (time+.001>c.duration ? -1 : 1)/Math.max(.0001,Math.hypot(dx,dy));
        dx *= norm;
        dy *= norm;
        const tide = (time/c.duration)**4;
        const w = 3.8 + 6*s + 3*tide + 5*flare;
        const power = (2.+2.8*tide)*(1-s)**2*fade;
        for (let k=-1;k<=1;k+=2) {
          trailData[idx++] = pos[0]-k*dy*w;
          trailData[idx++] = pos[1]+k*dx*w;
          trailData[idx++] = k*2;
          trailData[idx++] = s;
          trailData[idx++] = power*(.32+.92*tide);
          trailData[idx++] = power*(.81-.42*s);
          trailData[idx++] = power*(1.72-.86*tide);
        }
        if (j===0) {
          const f = (1.2+flare*7.)*fade;
          const radius = 1.+flare*1.85;
          for (let k=0;k<12;k+=2) {
            const x = corners[k]*88, y = corners[k+1]*88;
            heads[hi++] = pos[0]+radius*x;
            heads[hi++] = pos[1]+radius*y;
            heads[hi++] = x;
            heads[hi++] = y;
            heads[hi++] = (.62+1.1*flare)*f;
            heads[hi++] = f;
            heads[hi++] = (1.62-1.2*flare)*f;
          }
        }
      }
    }
    gl.bindVertexArray(strips);
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.useProgram(cometProgram.program);
    gl.uniform1i(cometProgram.loc.head,0);
    gl.bufferData(gl.ARRAY_BUFFER,trailData,gl.STREAM_DRAW,0,idx);
    const n = 2*(segments+1);
    for (let j=0;j<count;j++) gl.drawArrays(gl.TRIANGLE_STRIP,j*n,n);
    gl.uniform1i(cometProgram.loc.head,1);
    gl.bufferData(gl.ARRAY_BUFFER,heads,gl.STREAM_DRAW,0,hi);
    gl.drawArrays(gl.TRIANGLES,0,count*6);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(screen);
  }

  // GPU milliseconds distinguish a slow device from a slow host or sync clock.
  // Fall back to presentation cadence if the browser withholds timer queries.
  let timer, query, lastFrame, frames, samples, frameCost, fast, stepped = false;
  function budget(ms) {
    frameCost += ms;
    if (++samples < (timer ? 12 : 60)) return;
    const avg = frameCost/samples;
    frameCost = samples = 0;
    fast = avg<(timer ? 10 : 17.3) ? fast+1 : 0;
    if (avg>(timer ? 16 : 20) && tier<scales.length-1) tier++;
    else if (fast>=5 && tier>0) tier--;
    else return;
    fast = frames = 0;
    resize();
  }
  function adapt() {
    if (still || !stepped) return false;
    stepped = false;
    if (++frames<20) return false;
    if (!timer) {
      const now = performance.now(), ms = now-lastFrame;
      if (lastFrame && ms>=4 && ms<250) budget(ms);
      lastFrame = now;
      return false;
    }
    if (frames%4) return false;
    if (query) {
      if (!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)) return false;
      if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) {
        budget(gl.getQueryParameter(query,gl.QUERY_RESULT)*1e-6);
      }
      gl.deleteQuery(query);
    }
    query = gl.createQuery();
    gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
    return true;
  }

  function draw() {
    if (gl.isContextLost()) return;
    const timing = adapt();
    updateLens();
    const frame = levels[0];
    const u = pass(ray,frame);
    sample(u.cloud,noise.tex,0);
    sample(u.critical,critical,1);
    gl.uniform2f(u.size,frame.w,frame.h);
    gl.uniform2f(u.eye,Math.sin(st.tilt),Math.cos(st.tilt));
    gl.uniform1f(u.azimuth,st.yaw);
    gl.uniform1f(u.clock,st.t);
    gl.uniform1f(u.spin,st.spin);
    gl.uniform1f(u.offset,shift);
    gl.uniform1f(u.isco,isco);
    triangle();
    drawComets();
    for (let i=1; i<levels.length; i++) {
      const prior = levels[i-1], b = pass(blur,levels[i]);
      sample(b.src,prior.tex,0);
      gl.uniform2f(b.texel,1/prior.w,1/prior.h);
      triangle();
    }
    const f = pass(film,null);
    sample(f.src,frame.tex,0);
    for (let i=1;i<levels.length;i++) sample(f['b'+i],levels[i].tex,i);
    triangle();
    if (timing) gl.endQuery(timer.TIME_ELAPSED_EXT);
  }

  function step(dt) {
    if (still || !Number.isFinite(dt) || dt<=0) return;
    stepped = true;
    st.t += dt;
    for (const c of st.comets) c.age += dt;
    if (st.autoFly) {
      st.yaw = (st.yaw+dt*.058)%TAU;
      st.tilt = (21+11*Math.sin(phase+st.t*.41))*DEG;
      st.autoComet -= dt;
      // Retain the fractional launch time even when a sync frame spans
      // multiple events. Skip old events after a long time jump.
      if (st.autoComet < -4) st.autoComet += 2.6*Math.ceil((-4-st.autoComet)/2.6);
      while (st.autoComet<=1e-8) {
        launchComet(undefined,undefined,Math.max(0,-st.autoComet));
        st.autoComet += 2.6;
      }
    }
    for (let i=st.comets.length-1;i>=0;i--) {
      const c = st.comets[i];
      if (!c.flared && c.age>=c.duration) {
        c.flared = true;
        A.playChime(659.25,.9,true,.5);
        A.playChime(c.note*1.5,1.45,false,.29);
      }
      if (c.age>c.duration+.66) st.comets.splice(i,1);
    }
  }

  function steer(yaw,tilt) {
    st.autoFly = false;
    st.yaw = (st.yaw+yaw)%TAU;
    st.tilt = clamp(st.tilt+tilt,-89.8*DEG,89.8*DEG);
  }
  function pointer(k,x,y) {
    if (k==='down') st.drag = { x,y,moved:false };
    else if (st.drag && (k==='move' || k==='up')) {
      const dx = x-st.drag.x, dy = y-st.drag.y;
      if (st.drag.moved || Math.hypot(dx,dy)>2) {
        steer(dx*TAU/W,dy*.005);
        st.drag.x=x;
        st.drag.y=y;
        st.drag.moved=true;
      }
      if (k==='up') {
        if (!st.drag.moved) launchComet(x,y);
        st.drag=null;
      }
    }
  }
  function key(code,down) {
    if (!down) return;
    if (code==='Space') launchComet();
    if (code==='KeyW' || code==='ArrowUp') steer(0,.11);
    if (code==='KeyS' || code==='ArrowDown') steer(0,-.11);
    if (code==='KeyA' || code==='ArrowLeft') steer(-.12,0);
    if (code==='KeyD' || code==='ArrowRight') steer(.12,0);
  }
  function action(i) {
    if (i===-1) Object.assign(st,defaults());
    if (i===0) launchComet();
    if (i===1) {
      st.autoFly=false;
      st.tilt=(Math.abs(st.tilt)>.8 ? 4 : 84)*DEG;
    }
  }
  function weather(v) { st.spin = .75+.248*clamp(v,0,1); }
  function tour() { launchComet(W*.22,H*.26); }
  function clear() { st.drag=null; }
  function reading() {
    return `倾角 ${Math.round(st.tilt/DEG)}° · 自旋 a=${st.spin.toFixed(2)} · 在轨恒星 ${st.comets.length}`;
  }

  cv.addEventListener('webglcontextlost',e=>e.preventDefault());
  cv.addEventListener('webglcontextrestored',()=>{ init(); draw(); });
  window.DAGApp.mount({ init, step, draw, pointer, key, action, weather, tour, clear, reading });
})();
