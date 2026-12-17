// 一针两翼 · Aida and cotton floss
(() => {
  const step = 24, left = 100, top = 12, cols = 45, variants = 24;
  const rgbOf = hex => hex.slice(1).match(/../g).map(x => parseInt(x, 16));
  const indigo = rgbOf('#1a253d'), ambient = [9, 15, 26];
  const dyes = ['#1e9eb6', '#e47041', '#ee9ea4', '#f4ead7'].map(rgbOf);
  const lustre = [.88, .945, .95, 1.05];
  const sat = x => clamp(x, 0, 1);
  const bell = x => Math.exp(-x * x);

  // The two bundles in each direction pass alternately above and below each other.
  function weave(scale) {
    const { width, height } = g.canvas;
    const cloth = g.createImageData(width, height), pixels = cloth.data;
    const random = seed(53811);
    for (let j = 0, p = 0; j < height; ++j) {
      const y = (j + .5) / scale - top;
      const dy = y - step * Math.round(y / step);
      for (let i = 0; i < width; ++i) {
        const x = (i + .5) / scale - left;
        const dx = x - step * Math.round(x / step);
        const r2 = dx * dx + dy * dy;
        const spread = .51 * exp(-r2 / 21);
        const u = x + dx * spread + .38 * sin(y * .19 + x * 1.24) + .16 * cos(y * .6 - x * .26);
        const w = y + dy * spread + .34 * sin(x * .21 + y * 2.24) + .18 * sin(y * .79 + x * .74);
        const a = sin(u * PI / 12), b = sin(w * PI / 12);
        const horiz = sat(.57 + a * b * 3.4);
        const warp = 13 * cos(TAU * u / 3) + 6 * cos(TAU * u / 1.5 + w * 1.3);
        const weft = 16 * cos(TAU * w / 3) + 6 * cos(TAU * w / 1.5 + u * 1.42);
        const loft = 7 * (abs(a) + abs(b) - 1.27) + 4 * sin(w * PI / 6)
                   - 2.4 * (cos(x * PI / 12) + cos(y * PI / 12));
        const rim = 12 * bell((sqrt(r2) - 3.9) / 1.4);
        const pile = 4 * sin(w * .53 + .25 * sin(.92 * x)) * cos(u * .53);
        const light = 10 - 4.5 * ((x - 270) / 850) ** 2 - 7.5 * ((y + 160) / 800) ** 2;
        const t = mix(warp, weft, horiz) + loft + rim + pile
                + 21 * (random() + random() - 1);
        const hole = 1 - .86 * exp(-r2 / 6);
        // Soft, slightly warm illumination from the upper left.
        pixels[p++] = (indigo[0] + t + 1.22 * light) * hole;
        pixels[p++] = (indigo[1] + t + .94 * light) * hole;
        pixels[p++] = (indigo[2] + t + .82 * light) * hole;
        pixels[p++] = 255;
      }
    }
    g.putImageData(cloth, 0, 0);
  }

  // Local axes follow a length of floss from one puncture to the next.
  function diagonal(random, upper) {
    const width = 4.87 + random() * .47;
    const bend = random() * 1.55 - .775;
    const start = TAU * random(), twist = .68 + .41 * random();
    return (u, v) => {
      const end = sat(1 - abs(u) / (12 * Math.SQRT2));
      const radius = width * sqrt(sat(3.8 * end)) * (.96 + .04 * end + .04 * sin(start + .96 * u));
      const d = v - end * (bend + .42 * sin(start + u * .34));
      const edge = abs(d) - radius;
      const alpha = sat(.5 - edge * .62) * sat(end * 24);
      const shade = sat((radius + 2.5 - abs(d - 1.4)) * .36) * sat(end * 6);
      const halo = bell(max(edge, 0) / 3.75) * sat(end * 7);
      if (!alpha) return { alpha, shade, halo, value: 0, silk: 0 };
      const z = clamp(d / radius, -1, 1);
      const face = sqrt(1 - z * z);
      // Six plies around the visible half of the curved surface.
      const angle = 6 * 2 * Math.asin(z) + u * twist + start + .52 * sin(u * .58 + start);
      const fibre = cos(angle) * .079 + sin(angle * 2.1 + start) * .054;
      const shine = bell((z + .33) / .38);
      const tip = .46 + .54 * sat(end * 4.2);
      const value = (.375 + .315 * face - .096 * z + fibre) * tip * (upper ? 1 : .985);
      const silk = (shine * (20 + 24 * cos(angle)) + 8 * face) * tip;
      return { alpha, shade, halo, value, silk };
    };
  }

  // Pre-render only individual 24px squares. Even their shadows stop at the cell boundary.
  function embroider(size) {
    const { width, height } = g.canvas;
    const atlas = g.createImageData(width, height), pixels = atlas.data;
    const grain = seed(19792);
    dyes.forEach((rgb, row) => {
      for (let k = 0; k < variants; ++k) {
        const random = seed(1792 + 331 * k + 8707 * row);
        const under = diagonal(random, false), over = diagonal(random, true);
        const sheen = lustre[row] * (.96 + .08 * random());
        for (let j = 0; j < size; ++j) for (let i = 0; i < size; ++i) {
          let body = 0, gloss = 0, opacity = 0;
          for (let h = 0; h < 2; ++h) for (let w = 0; w < 2; ++w) {
            const x = (i + w * .5 + .25) * step / size - 12;
            const y = (j + h * .5 + .25) * step / size - 12;
            // Rotate into the two orthogonal stitch frames: / first, then \\.
            const a = (x - y) * Math.SQRT1_2, b = (x + y) * Math.SQRT1_2;
            const lower = under(a, b), upper = over(b, -a);
            const above = upper.alpha;
            const below = lower.alpha * (1 - above);
            const gap = 1 - above - below;
            const shadow = max(lower.shade, upper.shade);
            const lit = below * (1 - .275 * upper.shade);
            // A little diffuse reflection off the edges of both bundles.
            const fade = sat(.22 + (12 - max(abs(x), abs(y))) / 1.6);
            const scatter = gap * max(lower.halo, upper.halo) * fade;
            opacity += above + below + gap * .23 * shadow + .54 * scatter;
            body += above * upper.value + lit * lower.value + scatter * .249;
            gloss += above * upper.silk + lit * lower.silk + scatter * 10;
          }
          if (!opacity) continue;
          const p = 4 * ((row * size + j) * width + k * size + i);
          const fuzz = 27 * (grain() + grain() - 1);
          for (let c = 0; c < 3; ++c)
            pixels[p+c] = (rgb[c] * body * sheen + gloss + ambient[c] * (opacity - body)) / opacity + fuzz;
          pixels[p+3] = 255 * opacity / 4;
        }
      }
    });
    g.putImageData(atlas, 0, 0);
  }

  // Top-1 Diffusion inspired butterfly chart on the exact 45x29 editable stitch grid (DAG only).
  function dagLoom() {
    const cells = Array(45 * 29).fill(0);
    const put = (dx, j, ink) => {
      if (j < 0 || j >= 29) return;
      cells[45 * j + 22 + dx] = ink;
      cells[45 * j + 22 - dx] = ink;
    };
    const wing = [
      [14,16],[12,18],[10,18,[13,14],[],[18]],[9,18,[15],[13,14],[11,18]],
      [8,17,[15],[13,14],[10,11,12]],[6,17,[14],[9],[13,17]],[5,16,[10],[7,8],[11]],
      [4,16,[5,6],[8,9,13],[10,11,12,15,16]],[3,16,[4,5,6,7],[9],[15]],
      [2,15,[4],[3,8,9,10,11,12],[]],[1,15,[2,5],[6,7],[8,9,10]],
      [1,15,[1,12],[5,6,7,8],[9,10,11]],[1,14,[1,12],[2,3,4,5,6,7,8],[14]],
      [1,13,[1,2],[3,6,7,8]],[1,11,[3,4,9,10],[2,5],[1,7,8]],
      [2,12,[5,10],[2,3,4,6],[8,9]],[2,13,[10,11],[3,4,6,7],[2,8,9,13]],
      [2,13,[10],[3,4],[2,8,9,13]],[2,13,[10,11],[],[2,3,4,6,7,8,9,13]],
      [3,13,[8,9,10],[11],[3,5,6,8,12]],[3,12,[4,7,8],[9],[3,5]],
      [3,12,[4,5,6],[7],[3,11]],[4,11,[5],[4,6],[10]],
      [5,10,[],[],[6,8]],[6,8,[],[],[7]]
    ];
    wing.forEach(([from, to, orange = [], pink = [], cream = []], r) => {
      for (let i = from; i <= to; i++) {
        put(i, r + 2, cream.includes(i) ? 4 : pink.includes(i) ? 3 : orange.includes(i) ? 2 : 1);
      }
    });
    for (let j = 4; j < 10; j++) put(max(1, 9 - j), j, 3);
    put(1, 10, 2);
    for (let j = 10; j <= 23; j++) {
      put(0, j, j === 11 || j === 17 || j === 21 ? 3 : (j >= 12 && j <= 15) || j === 19 ? 1 : 2);
    }
    return { cells, ink: 3, mirror: true };
  }
  if (dag && id === 11) {
    presets[11] = dagLoom;
    if (s) s = Object.assign({ t: 0, age: 2, altered: false }, dagLoom());
  }

  art[11] = s => {
    const scale = g.canvas.width / W, size = step * scale;
    const cloth = cache('aida-' + size, () => weave(scale), W * scale, H * scale);
    const floss = cache('cotton-' + size, () => embroider(size), variants * size, dyes.length * size);
    g.drawImage(cloth, 0, 0, W, H);
    s.cells.forEach((ink, index) => {
      if (!ink) return;
      const i = index % cols, j = floor(index / cols);
      // Stable across edits, even if an earlier stitch was removed.
      const variant = (((index + 21) * 7919) ^ ((index * 491) >> 3)) % variants;
      g.drawImage(floss, variant * size, (ink - 1) * size, size, size,
                  left + step * i, top + step * j, step, step);
    });
  };
})();
