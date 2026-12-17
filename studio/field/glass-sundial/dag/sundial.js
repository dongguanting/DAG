'use strict';
(() => {
  const el = id => document.getElementById(id);
  const scene = el('scene'), g = scene.getContext('2d', {alpha: false});
  const tint = el('color'), scrub = el('scrub'), play = el('play'), initial = tint.value;
  const pi = Math.PI, tau = pi * 2;
  const clamp = v => Math.min(1, Math.max(0, v));
  const ease = v => (v = clamp(v), v * v * (3 - 2 * v));
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const rgba = (c, a = 1) => 'rgba(' + c.join(',') + ',' + a + ')';
  const mix = (a, b, t) => a.map((n, i) => Math.round(n + (b[i] - n) * t));
  const white = [255, 255, 255], black = [0, 0, 0], fire = [255, 89, 19];
  function stops(grad, list) {
    list.forEach(([point, color]) => grad.addColorStop(point, color));
    return grad;
  }
  function ramp(x, y, u, v, list) {
    return stops(g.createLinearGradient(x, y, u, v), list);
  }
  function stroke(p, color, width) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke(p);
  }
  function fill(p, color) {
    g.fillStyle = color;
    g.fill(p);
  }
  function glow(x, y, w, h, color, strength, angle = 0) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(w, h);
    g.fillStyle = stops(g.createRadialGradient(0, 0, 0, 0, 0, 1), [
      [0, rgba(color, strength)], [.48, rgba(color, strength * .52)], [1, rgba(color, 0)]
    ]);
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }

  // Fixed silver-grain texture. It never crawls when scrubbing or rendering.
  const grain = document.createElement('canvas');
  grain.width = 1280; grain.height = 736;
  const gg = grain.getContext('2d'), noise = gg.createImageData(1280, 736);
  let seed = 17;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  for (let i = 0; i < noise.data.length; i += 4) {
    const k = 255 * (random() + random()) * .5;
    noise.data.set([k, k, k, 255], i);
  }
  gg.putImageData(noise, 0, 0);

  function space(sx, sy) {
    g.fillStyle = ramp(0, -480, 0, -150, [[0, '#0d0b2e'], [1, '#21194c']]);
    g.fillRect(-720, -520, 1440, 1040);
    glow(sx, sy, 500, 450, [115, 68, 117], .19);
    g.fillStyle = ramp(-650, -170, 640, 190, [
      [0, '#d2c6bc'], [.35, '#f1ecdc'], [.57, '#fff9e9'], [1, '#d7cbbb']
    ]);
    g.fillRect(-730, -188, 1460, 580);
    g.fillStyle = '#fff8e882';
    g.fillRect(-730, -188, 1460, 1.5);
    g.save();
    g.beginPath(); g.rect(-730, -188, 1460, 580); g.clip();
    glow(sx * .89, -100, 350, 530, [255, 243, 203], .58, .06);
    glow(0, 240, 800, 240, [242, 218, 181], .22);
    g.restore();
  }

  function sun(x, y) {
    g.save(); g.translate(x, y);
    glow(0, 0, 159, 159, fire, .32);
    glow(0, 0, 92, 92, fire, .28);
    const disc = new Path2D();
    disc.arc(0, 0, 80, 0, tau);
    fill(disc, stops(g.createRadialGradient(-13, -14, 10, 0, 0, 81), [
      [0, '#ff4510'], [.7, '#ff6011'], [.96, '#ff801c'], [1, '#ffb74f']
    ]));
    stroke(disc, ramp(0, -82, 0, 82, [[0, '#ffce89'], [.5, '#ff6c38'], [1, '#be301d']]), 2.2);
    g.scale(.978, .978);
    stroke(disc, '#ffecab88', .8);
    g.restore();
  }

  function track(sx) {
    const arc = new Path2D();
    arc.ellipse(0, -2, 431, 357, 0, pi, tau);
    const gold = ramp(sx - 590, 0, sx + 590, 0, [
      [0, '#71421a'], [.28, '#fdd069'], [.44, '#976322'], [.54, '#fff5c0'],
      [.7, '#b48331'], [.85, '#ffe890'], [1, '#985424']
    ]);
    stroke(arc, '#532817', 6);
    stroke(arc, gold, 4.7);
    g.save(); g.translate(0, -1.25);
    stroke(arc, '#fff6cae6', 1.3); g.restore();
    g.save(); g.translate(0, .6);
    stroke(arc, '#69391d8a', 1); g.restore();
  }

  const glass = new Path2D();
  glass.moveTo(-195, 0);
  glass.lineTo(-195, -39);
  glass.arc(0, -39, 195, pi, tau);
  glass.lineTo(195, 0); glass.closePath();
  function pane(x, y, c, sx, sy) {
    const dx = sx - x, strength = Math.exp(-Math.pow(dx / 240, 2));
    const dark = mix(c, black, .63), edge = mix(c, white, .78);
    g.save(); g.translate(x, y);
    // Polished back bevel, dense foot, soft horizontal scattering at the horizon.
    g.save(); g.translate(-2, -4);
    stroke(glass, rgba(dark, .95), 3.2);
    stroke(glass, rgba(edge, .92), 1.4);
    g.restore();
    g.save(); g.clip(glass);
    g.globalCompositeOperation = 'multiply';
    fill(glass, rgba(c, .77));
    g.globalCompositeOperation = 'source-over';
    fill(glass, ramp(0, -240, 0, 0, [
      [0, rgba(c, .08)], [.13, rgba(c, .19)], [.22, rgba(c, .42)],
      [.36, rgba(c, .23)], [.84, rgba(c, .14)], [1, rgba(dark, .36)]
    ]));
    const horizon = -188 - y;
    g.fillStyle = ramp(0, horizon - 22, 0, horizon + 25, [
      [0, rgba(c, 0)], [.46, rgba(mix(c, black, .22), .97)],
      [.48, rgba(mix(c, black, .22), .98)], [.64, rgba(c, .62)], [1, rgba(edge, 0)]
    ]);
    g.fillRect(-199, horizon - 22, 398, 47);
    glow(-90 + dx * .18, -112, 200, 180, edge, .14 + strength * .17);
    glow(dx * .54, sy - y, 150, 185, c, .19 + strength * .22);
    const line = dx * .52;
    fill(glass, ramp(line - 108, -180, line + 88, -90, [
      [0, '#ffffff00'], [.4, '#fffde50a'], [.5, '#fffae317'],
      [.61, '#fffae30d'], [1, '#fffae300']
    ]));
    glow(0, -7, 236, 38, c, .37);
    glow(0, -1, 234, 12, dark, .68);
    glow(-dx * .31, -7, 124, 5, white, .17 + strength * .29);
    stroke(glass, rgba(c, .28), 13);
    stroke(glass, rgba(edge, .49), 6);
    stroke(glass, rgba(dark, .92), 3);
    g.restore();
    const glint = ramp(-245, -201, 225, -15, [
      [0, rgba(edge)], [.44, rgba(c, .9)], [.83, rgba(dark, .93)], [1, rgba(edge)]
    ]);
    stroke(glass, glint, 1.2);
    const spec = new Path2D(), a = 1.5 * pi + Math.atan2(dx, 360) * .84;
    spec.arc(0, -39, 198, a - .42, a + .42);
    stroke(spec, '#fffeda91', 1.7);
    glow(198 * Math.cos(a), -39 + 198 * Math.sin(a), 19, 2, white, .95, a + pi / 2);
    g.fillStyle = rgba(dark); g.fillRect(-195, -3.5, 390, 6);
    g.fillStyle = rgba(c); g.fillRect(-195, -.2, 390, 1.6);
    g.fillStyle = '#ffffdd97'; g.fillRect(-195, 1.8, 390, 1);
    g.restore();
  }

  function spill(x, y, color, sx, u) {
    const skew = (x - sx) * .09;
    glow(x + skew, y + 11, 267, 35, [66, 39, 23], .23);
    glow(x, y + 3, 226, 9, [58, 30, 18], .55);
    glow(x + skew, y + 19, 202, 47, color, .27);
    glow(x - 2, y + 4, 211, 3, color, .63);
    // Narrow converging ribbons from the convex rim, sweeping with the source.
    g.save(); g.translate(x + skew, y + 7);
    g.transform(1, 0, skew * .025, 1, 0, 0);
    for (let side of [-1, 1]) {
      const offset = 156 * side - skew * .42;
      const focus = offset * .58 - 90 * (u - .5);
      const band = new Path2D();
      band.moveTo(offset, 0);
      band.quadraticCurveTo(focus, 37, focus * .56, 51);
      band.quadraticCurveTo(focus + 20 * side, 35, offset + 11 * side, 0);
      fill(band, ramp(0, 0, 0, 51, [[0, rgba(color, .54)], [.62, rgba(color, .16)], [1, rgba(color, 0)]]));
      glow(focus, 18, 67, 5, white, .55, -.18 * side);
    }
    g.restore();
  }

  // One opposed pair of rounded lobes per filter. A single offset places each
  // projected shape on the table, then the three optical axes align.
  const lens = new Path2D();
  lens.moveTo(-21, -28);
  lens.bezierCurveTo(35, -49, 146, -100, 185, -32);
  lens.bezierCurveTo(223, 51, 111, 97, -21, 28);
  lens.quadraticCurveTo(-50, 0, -21, -28); lens.closePath();
  function projection(i, color, u, phase) {
    const f = ease((phase - .058 * i) / (.86 + .012 * i));
    const x = (i - 1) * (1 - f) * 365 - 60 * Math.sin(pi * f + i * .18) * (1 - f);
    const y = [8, -26, 6][i] * (1 - f) + Math.sin(pi * f) * (i === 1 ? 27 : -23);
    const angle = pi * (1 + 2 * i) / 6 + (i - 1.35) * .74 * (1 - f);
    const scale = .72 + .28 * f;
    const pale = mix(color, white, .46);
    g.save();
    g.translate(x, y); g.scale(scale, scale * .55);
    g.rotate(angle);
    glow(0, 0, 246, 103, color, .26);
    for (let k = 0; k < 2; k++) {
      g.rotate(pi);
      g.globalCompositeOperation = 'multiply';
      fill(lens, rgba(color, .46));
      g.globalCompositeOperation = 'source-over';
      fill(lens, stops(g.createRadialGradient(71 + u * 64, -19, 3, 99, 0, 133), [
        [0, rgba(pale, .86)], [.55, rgba(color, .66)], [.88, rgba(color, .59)], [1, rgba(color, .45)]
      ]));
      g.globalCompositeOperation = 'screen';
      glow(115, -1, 92, 48, color, .82);
      stroke(lens, ramp(0, 0, 192, 0, [[0, rgba(pale, 0)], [.7, rgba(pale, .48)], [1, '#ffffd8d9']]), 2.5);
      const caustic = new Path2D();
      caustic.moveTo(50, -47);
      caustic.bezierCurveTo(132, -83, 185, -52, 187, -8);
      caustic.bezierCurveTo(178, -51, 135 + 13 * u, -74, 50, -47);
      fill(caustic, rgba(pale, .67));
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  }

  function draw(t) {
    const phase = clamp(t / 4.35), u = ease(phase);
    const angle = (u - .5) * 2.46;
    const sx = Math.sin(angle) * 431, sy = -2 - Math.cos(angle) * 357;
    const filters = [[-229, -9, [255, 166, 13]], [0, 0, rgb(tint.value)], [229, 9, [255, 83, 105]]];
    g.save();
    g.setTransform(1, .039, -.021, 1, 646, 462);
    space(sx, sy);
    sun(sx, sy);
    filters.forEach(p => spill(...p, sx, u));
    track(sx);
    filters.forEach(p => pane(...p, sx, sy));
    g.translate(7, 141);
    glow(0, 0, 320, 119, [255, 252, 213], .6 * u);
    filters.forEach((p, i) => projection(i, p[2], u, phase));
    const bloom = ease((phase - .68) / .32);
    g.globalCompositeOperation = 'screen';
    glow(0, 0, 91, 47, [255, 217, 124], .88 * bloom);
    glow(0, 0, 38, 20, [255, 255, 209], bloom);
    g.restore();
    g.globalAlpha = .056;
    g.drawImage(grain, 0, 0);
    g.globalAlpha = 1;
  }

  let time = 0, playing = false, start = 0, request = null;
  function paint() {
    draw(time);
    scrub.value = time;
    scrub.style.setProperty('--fraction', time * 20 + '%');
    el('time').textContent = '0:0' + time.toFixed(2);
    const verb = playing ? 'Pause' : time === 5 ? 'Replay' : 'Play';
    play.setAttribute('aria-label', verb);
    play.title = verb;
    el('icon').setAttribute('d', playing ? 'M5 4h5v16H5ZM14 4h5v16h-5Z' :
      time === 5 ? 'M5 3v4A9 9 0 1 1 3 14h3a6 6 0 1 0 1.3-5L11 12H3V3Z' : 'M7 4v16l13-8Z');
  }
  function seek(seconds) {
    cancelAnimationFrame(request);
    playing = false;
    time = clamp(Number(seconds) / 5) * 5;
    paint();
  }
  function frame(now) {
    if (!playing) return;
    time = Math.max(0, Math.min(5, (now - start) / 1000));
    if (time === 5) playing = false;
    else request = requestAnimationFrame(frame);
    paint();
  }
  function toggle() {
    if (playing) return seek(time);
    if (time >= 5) time = 0;
    playing = true;
    start = performance.now() - time * 1000;
    frame(performance.now());
  }
  play.addEventListener('click', toggle);
  scrub.addEventListener('input', () => seek(scrub.value));
  tint.addEventListener('input', paint);
  el('reset').addEventListener('click', () => { tint.value = initial; paint(); });
  window.film = {
    seek, state: () => ({ time, playing, color: tint.value }),
    clean: value => document.body.classList.toggle('clean', Boolean(value))
  };
  seek(0);
})();
