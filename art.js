// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does a pink, bunny-filled island farm with her own pets feel cozy and personal enough that she wants to play "just one more day"?
// Date: 2026-12-10
// The art: every figure, prop, tile and icon is designed here in code as a little letter-picture,
// from a palette with jobs. Each one then gets a smooth twin at screen resolution (hiOf): the
// pixel corners are rounded off, the outline takes a deep shade of the colour it wraps, and a
// soft light falls from above. Trees, bushes, rocks, the ground and the sea are painted smooth
// from the start. The game lays things out in art pixels and draws the smooth twins.
'use strict';

// One letter per colour. Swap letters (h H i z Z) are filled in per sprite: hair, skin, fur.
const COL = {
  k: '#3a2230', K: '#5c3b4f',                 // outline, cool purple-brown shadow
  w: '#ffffff', c: '#fff3df', C: '#ead2b8',   // white, cream, cream shade
  p: '#ffc6dc', P: '#ff8fbd', r: '#e8619a', R: '#b9457a', // the pinks: the accent
  g: '#a8d468', G: '#7db552', v: '#55913f', V: '#3d6b39', // greens
  s: '#f8e6b8', S: '#ecce97', t: '#d2aa74', T: '#b0875a', // sand and paths
  b: '#d99c64', B: '#ad6e40', n: '#7d4b2e',   // wood
  d: '#9a6440', D: '#764a30',                 // soil
  e: '#9de6de', E: '#4fb6c8', q: '#3b8db3',   // sea
  y: '#ffd862', Y: '#e8a33c', o: '#f59a48', O: '#cf6a2e', x: '#e85a55', X: '#b23b45',
  l: '#e4dfda', L: '#b3aaa8', m: '#8e8584', M: '#6b6268', // greys and stone
  f: '#e0aa55', F: '#b27a33',                 // Khaleesi's fur
  j: '#2b2436', J: '#4a3f5e',                 // black cats
  u: '#9cc4f0', U: '#4f78b8', N: '#33477a',   // blues, navy
  a: '#c9aaf0', A: '#9a7ccc',                 // lavender
  '1': '#2a1e2e', '!': '#ff9eb4',             // eyes, blush
};

const ART = (() => {
  const rgbCache = {};
  function rgb(hex) {
    let v = rgbCache[hex];
    if (!v) { const n = parseInt(hex.slice(1), 16); v = rgbCache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    return v;
  }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const col = ch => COL[ch] || ch;
  function R(g, x, y, w, h, c) { g.fillStyle = col(c); g.fillRect(x, y, w, h); }
  function P(g, x, y, c) { g.fillStyle = col(c); g.fillRect(x, y, 1, 1); }
  function hash(x, y, s = 0) { // a fixed pattern from a position: art variety, never gameplay
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function sn(x, y, s) { // smooth noise, 0 to 1: soft patches of colour
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ramp = (v, a, b) => clamp01((v - a) / (b - a)); // 0 below a, 1 above b
  // The outline a colour gets: a deep shade of itself, pulled toward the cocoa of COL.k.
  function edgeOf(c) { const k = rgb(COL.k); return [c[0] * 0.3 + k[0] * 0.4, c[1] * 0.3 + k[1] * 0.4, c[2] * 0.3 + k[2] * 0.4]; }

  // ---- The smooth twins ----------------------------------------------------------------------
  // HK: smooth pixels per art pixel, enough for sharp edges on this screen (PXS: index.html).
  const HK = () => (typeof PXS === 'number' && PXS > 4.5 ? 6 : 4);
  // Blows a picture up k times, rounding its corners: each new pixel takes the colour that covers
  // the most of it once the four nearest art pixels are blended. No new colours, no blur.
  function pixelsOf(src) { // a picture's pixels, read back once and kept (pictures never change once made)
    if (src.px) return src.px;
    const sb = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, sp = new Uint32Array(sb.buffer);
    for (let i = 0; i < sp.length; i++) if (sb[i * 4 + 3] === 0) sp[i] = 0; // every clear pixel is one colour
    return (src.px = sp);
  }
  function smoothUp(src, k) {
    const w = src.width, h = src.height, W2 = w * k, H2 = h * k, sp = pixelsOf(src);
    const out = mk(W2, H2), og = out.getContext('2d'), id = og.createImageData(W2, H2), op = new Uint32Array(id.data.buffer);
    const X0 = new Int32Array(W2), FX = new Float32Array(W2);
    for (let x = 0; x < W2; x++) { const u = (x + 0.5) / k - 0.5, x0 = Math.floor(u); X0[x] = x0; FX[x] = u - x0; }
    for (let y = 0; y < H2; y++) {
      const v = (y + 0.5) / k - 0.5, y0 = Math.floor(v), fy = v - y0, r0 = y0 >= 0 && y0 < h, r1 = y0 + 1 < h && y0 + 1 >= 0;
      for (let x = 0; x < W2; x++) {
        const x0 = X0[x], fx = FX[x], c0 = x0 >= 0 && x0 < w, c1 = x0 + 1 < w && x0 + 1 >= 0;
        const a = r0 && c0 ? sp[y0 * w + x0] : 0, b = r0 && c1 ? sp[y0 * w + x0 + 1] : 0;
        const c = r1 && c0 ? sp[(y0 + 1) * w + x0] : 0, e = r1 && c1 ? sp[(y0 + 1) * w + x0 + 1] : 0;
        let best = a;
        if (!(a === b && a === c && a === e)) {
          const wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wc = (1 - fx) * fy, we = fx * fy;
          let bs = wa + (b === a ? wb : 0) + (c === a ? wc : 0) + (e === a ? we : 0), bw = wa, s;
          if (b !== a) { s = wb + (c === b ? wc : 0) + (e === b ? we : 0); if (s > bs || (s === bs && wb > bw)) { best = b; bs = s; bw = wb; } }
          if (c !== a && c !== b) { s = wc + (e === c ? we : 0); if (s > bs || (s === bs && wc > bw)) { best = c; bs = s; bw = wc; } }
          if (e !== a && e !== b && e !== c && (we > bs || (we === bs && we > bw))) best = e;
        }
        op[y * W2 + x] = best;
      }
    }
    og.putImageData(id, 0, 0);
    return out;
  }
  function shadeHi(hi) { // a soft light from above: a touch brighter on top, a touch deeper below
    const g = hi.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, hi.height);
    gr.addColorStop(0, 'rgba(255,248,236,0.16)'); gr.addColorStop(0.45, 'rgba(255,248,236,0)'); gr.addColorStop(1, 'rgba(70,36,80,0.13)');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, 0, hi.width, hi.height);
    g.globalCompositeOperation = 'source-over';
  }
  // The smooth twin of a picture, made the first time it is needed. ctx.drawImage draws it.
  function hiOf(img, k) {
    if (img.hi) return img.hi;
    k = k || HK();
    const hi = smoothUp(img, k);
    hi.k = k;
    if (!img.flat) shadeHi(hi);
    img.hi = hi; img.art = true;
    return hi;
  }
  function withHi(lo, hi, k) { hi.k = k; lo.hi = hi; lo.art = true; lo.fixedHi = true; return lo; }
  // A finer twin for a picture drawn bigger than its art size (the farmer on the new-farmer card).
  function hiFor(img, px) {
    const hi = hiOf(img);
    if (img.fixedHi || px <= hi.k * 1.3) return hi;
    const k = Math.min(16, Math.ceil(px / 2) * 2);
    if (img.big && img.big.k >= k) return img.big;
    const big = smoothUp(img, k);
    big.k = k;
    if (!img.flat) shadeHi(big);
    img.big = big;
    return big;
  }
  // Makes the twins of every picture in an object (or list) now, so play never waits for one.
  function prepare(o, seen = new Set()) {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (o instanceof HTMLCanvasElement) { if (o.art && !o.hi) hiOf(o); return; }
    for (const k in o) prepare(o[k], seen);
  }

  // Adds a one-pixel outline around every opaque pixel (the canvas grows by 2). With no colour
  // given, each outline pixel is a deep shade of the colours it touches, so pink things get a
  // berry outline and white ones a soft grey: gentler than one dark line around everything.
  function outlined(src, color) {
    const w = src.width + 2, h = src.height + 2, out = mk(w, h), g = out.getContext('2d');
    g.drawImage(src, 1, 1);
    const id = g.getImageData(0, 0, w, h), d = id.data, fixed = color ? rgb(color) : null;
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] > 0 ? 1 : 0;
    const edge = new Float32Array(w * h * 3), on = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (solid[i]) continue;
      if (!((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w]))) continue;
      on[i] = 1;
      let c = fixed;
      if (!c) { // the average of the touching colours, straight neighbours counting double
        let r = 0, gg = 0, b = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if ((!dx && !dy) || xx < 0 || yy < 0 || xx >= w || yy >= h || !solid[yy * w + xx]) continue;
          const j = (yy * w + xx) * 4, wt = dx && dy ? 1 : 2;
          r += d[j] * wt; gg += d[j + 1] * wt; b += d[j + 2] * wt; n += wt;
        }
        c = edgeOf([r / n, gg / n, b / n]);
      }
      edge[i * 3] = c[0]; edge[i * 3 + 1] = c[1]; edge[i * 3 + 2] = c[2];
    }
    for (let i = 0; i < w * h; i++) if (on[i]) { d[i * 4] = edge[i * 3]; d[i * 4 + 1] = edge[i * 3 + 1]; d[i * 4 + 2] = edge[i * 3 + 2]; d[i * 4 + 3] = 255; }
    g.putImageData(id, 0, 0);
    out.px = new Uint32Array(d.buffer.slice(0)); // kept, so its smooth twins never read it back
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] === 0) out.px[i] = 0;
    out.art = true;
    return out;
  }

  // Builds a sprite from rows of letters. swap maps swap letters to colours.
  function sprite(rows, swap = {}, outline = true) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const cv = mk(w, h), g = cv.getContext('2d'), id = g.createImageData(w, h), d = id.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch === '.' || ch === ' ') continue;
      const hex = swap[ch] || COL[ch];
      if (!hex) continue;
      const [r, gg, b] = rgb(hex), i = (y * w + x) * 4;
      d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    if (outline) return outlined(cv);
    cv.px = new Uint32Array(d.buffer.slice(0));
    cv.art = true;
    return cv;
  }
  function flip(src) {
    const mirror = s => { const c = mk(s.width, s.height), g = c.getContext('2d'); g.translate(s.width, 0); g.scale(-1, 1); g.drawImage(s, 0, 0); return c; };
    const c = mirror(src);
    c.art = src.art;
    if (src.hi) withHi(c, mirror(src.hi), src.hi.k);
    return c;
  }
  // Lays the letters of top over base (top's '.' lets base show).
  function over(base, top) {
    return base.map((row, y) => {
      const t = top[y]; if (!t) return row;
      let s = '';
      for (let x = 0; x < Math.max(row.length, t.length); x++) s += (t[x] && t[x] !== '.') ? t[x] : (row[x] || '.');
      return s;
    });
  }
  const swapRows = (rows, y0, repl) => rows.map((r, y) => (repl[y - y0] !== undefined ? repl[y - y0] : r));

  // ---------------------------------------------------------------------------------------
  // The farmer: a base body for each view and a hair overlay for each style.
  const F_FRONT = [
    '................', '................', '................',
    '.....zzzzzz.....', '....zzzzzzzz....', '...zzzzzzzzzz...', '...zzzzzzzzzZ...',
    '...zzzzzzzzzZ...', '...zz1zzzz1zZ...', '...zz1zzzz1zZ...', '...z!zzzzzz!Z...',
    '....zzzZZzzZ....', '.....zzzzZZ.....',
    '.....cPPPPC.....', '....ccPPPPCC....', '...zcPyPPyPCZ...', '...zcPPPPPrCZ...',
    '....PPPPPPPr....', '....PPPPPPPr....', '....PPPrrPPr....',
    '.....PP..Pr.....', '.....nn..nn.....',
  ];
  const F_BACK = [
    '................', '................', '................',
    '.....zzzzzz.....', '....zzzzzzzz....', '...zzzzzzzzzz...', '...zzzzzzzzzZ...',
    '...zzzzzzzzzZ...', '...zzzzzzzzzZ...', '...zzzzzzzzzZ...', '...zzzzzzzzzZ...',
    '....zzzzzzzZ....', '.....zzzzZZ.....',
    '.....cPPPPC.....', '....ccrPPrCC....', '...zcPrPPrPCZ...', '...zcPPPPPPCZ...',
    '....PPPPPPPr....', '....PPPPPPPr....', '....PPPPPPPr....',
    '.....PP..Pr.....', '.....nn..nn.....',
  ];
  const F_SIDE = [
    '................', '................', '................',
    '.....zzzzzz.....', '....zzzzzzzz....', '....zzzzzzzzz...', '....zzzzzzzzz...',
    '....zzzzzzzzz...', '....zzzzzz1zz...', '....zzzzzz1zz...', '....zzzzzzz!z...',
    '.....zzzzzzzZ...', '......zzzzZZ....',
    '......cPPPC.....', '.....ccPPPCC....', '.....cPPyPzz....', '.....cPPPPrz....',
    '.....PPPPPr.....', '.....PPPPPr.....', '.....PPPPPr.....',
    '......PPPr......', '......nnnn......',
  ];
  const LEGS_FB = [
    ['.....PP..Pr.....', '.....nn..nn.....'],
    ['.....PP..nn.....', '.....nn.........'],
    ['.....nn..Pr.....', '.........nn.....'],
  ];
  const LEGS_SIDE = [
    ['......PPPr......', '......nnnn......'],
    ['.....PP..Pr.....', '....nn....nn....'],
    ['......PPPr......', '.....nnnn.......'],
  ];
  const HAIR = {
    long: {
      down: ['................', '.....hhhhhh.....', '...hhhhhhhhhh...', '..hhhhiihhhhhh..', '..hhhiihhhhhhH..', '..hhhhhhhhhhhH..',
        '..hh........hH..', '..hh........hH..', '..hh........hH..', '..hh........hH..', '..hH........hH..', '..hH........HH..',
        '..hH........HH..', '..HH........HH..', '...H........H...'],
      up: ['................', '.....hhhhhh.....', '...hhhhhhhhhh...', '..hhhhiihhhhhh..', '..hhhiihhhhhhH..', '..hhhhhhhhhhhH..',
        '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..',
        '..HhhhhhhhhhhH..', '..HHhhhhhhhhHH..', '...HHHHHHHHHH...'],
      side: ['................', '.....hhhhhh.....', '....hhhhhhhhh...', '...hhhhhhiihhh..', '...hhhhhhhhhhh..', '...hhhhhhhhhhh..',
        '...hhhhhh.......', '...hhhhhh.......', '...hhhhhh.......', '...hhhhhH.......', '...hhhhhH.......', '...hhhhhH.......',
        '...HhhhhH.......', '...HhhhH........', '....HHH.........'],
    },
    bob: {
      down: ['................', '.....hhhhhh.....', '...hhhhhhhhhh...', '..hhhhiihhhhhh..', '..hhhiihhhhhhH..', '..hhhhhhhhhhhH..',
        '..hh........hH..', '..hh........hH..', '..hh........hH..', '..hH........HH..', '..HH........HH..', '...H........H...'],
      up: ['................', '.....hhhhhh.....', '...hhhhhhhhhh...', '..hhhhiihhhhhh..', '..hhhiihhhhhhH..', '..hhhhhhhhhhhH..',
        '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..HhhhhhhhhhhH..', '...HHHHHHHHHH...'],
      side: ['................', '.....hhhhhh.....', '....hhhhhhhhh...', '...hhhhhhiihhh..', '...hhhhhhhhhhh..', '...hhhhhhhhhhh..',
        '...hhhhhh.......', '...hhhhhh.......', '...hhhhhh.......', '...hhhhhH.......', '...HhhhHH.......', '....HHH.........'],
    },
    buns: {
      down: ['..hhh......hhh..', '.hhiih....hhiih.', '.hhhhhhhhhhhhhH.', '..hhhhhhhhhhhH..', '..hhhiihhhhhhH..', '..hhhhhhhhhhhH..',
        '..h..........H..', '..h..........H..'],
      up: ['..hhh......hhh..', '.hhiih....hhiih.', '.hhhhhhhhhhhhhH.', '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..',
        '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..HhhhhhhhhhHH..', '...HHHHHHHHHH...'],
      side: ['.....hhh........', '....hhiih.......', '....hhhhhhhhh...', '...hhhhhhiihhh..', '...hhhhhhhhhhh..', '...hhhhhhhhhhh..',
        '...hhhhhh.......', '...hhhhhh.......', '...hhhhhh.......', '...HhhhhH.......', '....HHHH........'],
    },
    ponytail: {
      down: ['................', '.....hhhhhh.....', '...hhhhhhhhhh...', '..hhhhiihhhhhhh.', '..hhhiihhhhhhHh.', '..hhhhhhhhhhhHh.',
        '..h..........Hh.', '..h...........h.', '..............h.', '..............H.'],
      up: ['................', '.....hhhhhh.....', '...hhhhhhhhhh...', '..hhhhiihhhhhh..', '..hhhhhPPhhhhH..', '..hhhhhhhhhhhH..',
        '..hhhhhhhhhhhH..', '..hhhhhhhhhhhH..', '..HhhhhhhhhhhH..', '...HhhhhhhhhH...', '......hhhH......', '......hhhH......',
        '.......hH.......', '.......hH.......', '.......H........'],
      side: ['................', '.....hhhhhh.....', '....hhhhhhhhh...', '..hhhhhhhiihhh..', '.hhPhhhhhhhhhh..', 'hhh.hhhhhhhhhh..',
        'hh..hhhhh.......', 'h...hhhhh.......', 'h...hhhhH.......', '....HhhhH.......', '.....HHH........'],
    },
    curly: {
      down: ['...hhhhhhhhhh...', '..hhhihhhhihhh..', '.hhhhhhhhhhhhhh.', 'hhhihhhhhhhhihhh', 'hhhhhhhihhhhhhhH', 'hhhhhhhhhhhhhhhH',
        'hhhh........hhhH', 'hhhh........hhHH', '.hhh........hhH.', '.hhH........HhH.', '..HH........HH..'],
      up: ['...hhhhhhhhhh...', '..hhhihhhhihhh..', '.hhhhhhhhhhhhhh.', 'hhhihhhhhhhhihhh', 'hhhhhhhihhhhhhhH', 'hhhhhhhhhhhhhhhH',
        'hhhhhihhhhhhhhhH', 'hhhhhhhhhhihhhHH', '.hhhhhhhhhhhhhH.', '.hHhhhhhhhhhhHH.', '..HHHhhhhhhHHH..', '....HHHHHHHH....'],
      side: ['...hhhhhhhhh....', '..hhhihhhhihh...', '.hhhhhhhhhhhhh..', 'hhhihhhhhhhhihh.', 'hhhhhhhihhhhhhh.', 'hhhhhhhhhhhhhhh.',
        'hhhhhhhhh.......', 'hhhhhihhh.......', '.hhhhhhhH.......', '.hHhhhhHH.......', '..HHHHHH........'],
    },
  };
  const HAIR_STYLES = ['long', 'bob', 'buns', 'ponytail', 'curly'];
  const HAIR_NAMES = ['Long', 'Bob', 'Space buns', 'Ponytail', 'Curly'];
  const HAIR_COLORS = [
    { name: 'Chestnut', h: '#8a4f2e', H: '#6a3a20', i: '#b06a3d' },
    { name: 'Dark brown', h: '#5a3a2a', H: '#40281d', i: '#7a5238' },
    { name: 'Black', h: '#2d2433', H: '#1d1622', i: '#4a3d55' },
    { name: 'Blonde', h: '#f0c96a', H: '#cf9f42', i: '#fff0a8' },
    { name: 'Ginger', h: '#e0763a', H: '#b8542a', i: '#f6a066' },
    { name: 'Pink', h: '#ff8fbd', H: '#e0659a', i: '#ffc6dc' },
    { name: 'Lavender', h: '#b79ce8', H: '#8f74c8', i: '#dccaff' },
  ];
  const SKINS = [
    { z: '#ffe0c8', Z: '#f2c2a4', '!': '#ff9eb4' },
    { z: '#f6c9a0', Z: '#e0a77e', '!': '#f58fa0' },
    { z: '#d9a072', Z: '#bd8257', '!': '#e8828f' },
    { z: '#a86c45', Z: '#8a5434', '!': '#d06f7c' },
    { z: '#6e4630', Z: '#563422', '!': '#b45d6a' },
  ];

  // Every frame of the farmer for a look: { down:[3], up:[3], right:[3], left:[3] }.
  function farmer(look) {
    const hair = HAIR[HAIR_STYLES[look.hair] || 'long'];
    const sw = Object.assign({}, SKINS[look.skin] || SKINS[0], HAIR_COLORS[look.color] || HAIR_COLORS[0]);
    const make = (base, h, legs) => sprite(over(swapRows(base, 20, legs), h), sw);
    const out = { down: [], up: [], right: [], left: [] };
    for (let f = 0; f < 3; f++) {
      out.down.push(make(F_FRONT, hair.down, LEGS_FB[f]));
      out.up.push(make(F_BACK, hair.up, LEGS_FB[f]));
      const s = make(F_SIDE, hair.side, LEGS_SIDE[f]);
      out.right.push(s); out.left.push(flip(s));
    }
    return out;
  }

  // ---------------------------------------------------------------------------------------
  // Dany: a little white princess with a pink bow.
  const DANY = { // side views face right; L is her long floppy ear, the bow sits on her topknot
    stand: ['..........PrP...', '.........lwwwwl.', '.ww.....lwwwwwwl', 'wwwl....CCwww1ww', 'lwwl...lCCwww1wk', '.lwl...lCCwwwwwl',
      '..lwwwwlCCl!wwl.', '..lwwwwwCCwwwl..', '..wwwwwwwwwwwl..', '..lwwwwwwwwwl...', '..wl.wl..wl.wl..', '..ll.ll..ll.ll..'],
    walkA: ['...wl.wl..wl.wl.', '...l..ll..l..ll.'],
    walkB: ['..wl.wl..wl.wl..', '..ll..l..ll..l..'],
    sit: ['..........PrP...', '.........lwwwwl.', '.........wwwwwwl', '........CCwww1ww', '........CCwww1wk', '........CCwwwwwl',
      '.ww....lCCl!wwl.', 'wwwl..lwCCwwwl..', 'lwwl.lwwwwwwwl..', '.lwwwwwwwwwwl...', '..lwwwwwwl.wl...', '..llllll...ll...'],
    sleep: ['....PrP.....', '..lwwwwwwl..', '.lCCwwwwwwl.', 'lCCCwwwkkwwl', 'lwwwwwwwwwkl', '.lwwwwwwwwl.', '..llllllll..'],
    front: ['....PrP.....', '..lwwwwwwl..', '.ClwwwwwwlC.', 'CCw1wwww1wCC', 'CCwwwkkwwwCC', 'CCw!wwww!wCC', '.C.lwwwwl.C.',
      '...wwwwww...', '..lwwwwwwl..', '..wl.ww.lw..', '..ll.ll.ll..'],
  };
  function dany(scarf) {
    const sc = (rows, y, line) => scarf ? rows.map((r, i) => (i === y ? over([r], [line])[0] : r)) : rows;
    const stand = sc(DANY.stand, 7, '..........rPPr..');
    const frames = [stand, swapRows(stand, 10, DANY.walkA), swapRows(stand, 10, DANY.walkB)];
    const sit = sc(DANY.sit, 7, '..........rPPr..');
    const front = sc(DANY.front, 7, '...rPPPPr...');
    const sleep = sc(DANY.sleep, 5, '.rPPr.......');
    const R_ = frames.map(f => sprite(f)), sitR = sprite(sit);
    return { right: R_, left: R_.map(flip), sitR, sitL: flip(sitR), sleep: sprite(sleep), front: sprite(front) };
  }

  // Khaleesi: a scruffy yellow-brown dog, a bit grumpy-looking, one snaggletooth, secretly sweet.
  const KHAL = {
    stand: ['...........F..F..', '..........fF.fF..', '..........fffffff', '.F........FFffff.', 'Ff.......fFF1fffk',
      'Ff.......ffffffw.', '.Ff.Ffffffffffff.', '..fffffffffffFF..', '..ffffffffffffF..', '..FfFfFffFfFfF...',
      '...ff.ff..ff.ff..', '...FF.FF..FF.FF..'],
    walkA: ['..ff.ff...ff.ff..', '..FF.FF...FF.FF..'],
    walkB: ['....ff.ff..ff.ff.', '....FF.FF..FF.FF.'],
    lie: ['...........F..F..', '..........fF.fF..', '..........fffffff', '.Ff.......FFFFfff', 'Ff.ffffffffffffffk',
      '.fffffffffffffffw.', '..FfFfFfFfFfFfF...'],
  };
  function khaleesi() {
    const frames = [KHAL.stand, swapRows(KHAL.stand, 10, KHAL.walkA), swapRows(KHAL.stand, 10, KHAL.walkB)].map(f => sprite(f));
    const lie = sprite(KHAL.lie);
    return { right: frames, left: frames.map(flip), lieR: lie, lieL: flip(lie) };
  }

  // The cats: same shape, told apart by eyes and collar.
  const CAT = {
    sit: ['.j.....j...', '.jj...jj...', '.jjjjjjj...', '.jijjjij...', '.jjjPjjj...', '..hhhhh....',
      '.jjJjjjj...', '.jJjjjjj.j.', '.jjjjjjjjj.', '..jj.jj....'],
    loaf: ['.........j.j.', '........jjjj.', '..jjjjjjjjijj', '.jjJjjjjjjjjP', 'jjjjjjjjjjjj.', '.jjjjjjjjjj..', 'jj...........'],
    walkA: ['.........j.j.', '.........jjjj', 'j.......jjjij', '.j.jjjjjjjjjP', '..jjJjjjjhjj.', '..jjjjjjjjj..', '..j.j...j.j..'],
    walkB: ['.........j.j.', '.........jjjj', 'j.......jjjij', '.j.jjjjjjjjjP', '..jjJjjjjhjj.', '..jjjjjjjjj..', '...j.j.j.j...'],
    sleep: ['.........j.j.', '........jjjj.', '..jjjjjjjjkjj', '.jjJjjjjjjjjP', 'jjjjjjjjjjjj.', '.jjjjjjjjjj..', 'jj...........'],
  };
  // Sesame: rounder ears and a long curly tail, so the two cats never share an outline.
  const CAT2 = {
    sit: ['...........', '.jj...jj...', '.jjjjjjj...', '.jijjjij.jj', '.jjjPjjj..j', '..hhhhh...j',
      '.jjJjjjj..j', '.jJjjjjj.jj', '.jjjjjjjjj.', '..jj.jj....'],
    loaf: ['.........jj..', '........jjjj.', '..jjjjjjjjijj', '.jjJjjjjjjjjP', 'jjjjjjjjjjjj.', 'jjjjjjjjjjjj.', '.jjjjjjjjjj..'],
    walkA: ['jj.......jj..', 'j.j......jjjj', '..j.....jjjij', '..jjjjjjjjjjP', '..jjJjjjjhjj.', '..jjjjjjjjj..', '..j.j...j.j..'],
  };
  CAT2.sleep = CAT2.loaf.map(r => r.replace(/i/g, 'k'));
  CAT2.walkB = CAT2.walkA.slice(0, 6).concat(['...j.j.j.j...']);
  function cat(eye, collar, curly) {
    const s = { i: eye, h: collar }, K = curly ? CAT2 : CAT;
    const walk = [sprite(K.walkA, s), sprite(K.walkB, s)];
    const loaf = sprite(K.loaf, s), sleep = sprite(K.sleep, s);
    return { sit: sprite(K.sit, s), loafR: loaf, loafL: flip(loaf), sleepR: sleep, sleepL: flip(sleep), right: walk, left: walk.map(flip) };
  }

  // Wild bunnies, in a few coats.
  const BUN = {
    sit: ['......hh...', '......hp...', '.....hhp...', '.....hhhh..', '....hhh1hh.', '.wwhhhhhhhP', 'whhhhhhhhh.', '.hhhhhhhH..', '..HH..HHH..'],
    hop: ['........hh.', '.......hp..', '...hhhhhhh.', 'wwhhhhhh1hh', '.hhhhhhhhhP', '..hH...hH..'],
    nibble: ['......hh...', '......hp...', '.....hhp...', '.wwhhhhhhh.', 'whhhhhhh1h.', '.hhhhhhhhhP', '..HH..HHH..'],
  };
  const BUNNY_COATS = [
    { name: 'cream', h: '#fbf1e8', H: '#dfcbb8' },
    { name: 'brown', h: '#c4946a', H: '#93694a' },
    { name: 'grey', h: '#b5b2c2', H: '#878498' },
    { name: 'white', h: '#ffffff', H: '#dcd6e4' },
    { name: 'pink', h: '#ffc6dc', H: '#f095b8' },
  ];
  function bunny(coat) {
    const s = { h: coat.h, H: coat.H };
    const sit = sprite(BUN.sit, s), hop = sprite(BUN.hop, s), nib = sprite(BUN.nibble, s);
    return { sitR: sit, sitL: flip(sit), hopR: hop, hopL: flip(hop), nibR: nib, nibL: flip(nib) };
  }

  // The bunny-folk neighbours, standing, facing you. A second frame blinks.
  const NEIGH = {
    mochi: ['...ccc..ccc...', '...cpc..cpc...', '...cpc..cpc...', '...cpc..cpc...', '...cpC..cpC...', '..cccccccccc..',
      '.cccccccccccC.', '.cccccccccccC.', '.cc1cccccc1cC.', '.cc1cccccc1cC.', '.c!cccPPccc!C.', '..ccccRRcccC..',
      '...cccccccC...', '...cPPPPPPc...', '..cPPwPPwPPc..', '.ccPPPPPPPPCc.', '.c.PwPPPPwPPC.', '...PPPPPPPP...',
      '...PPPPPPPr...', '...rrrrrrrr...', '....cc..cc....'],
    pip: ['...LLL..LLL...', '...LpL..LpL...', '...LpL..LpL...', '...LpL..LpL...', '..NNNNNNNNNN..', '..NNNNyyNNNN..',
      '.wwwwwwwwwwww.', '.NNNNNNNNNNNNN', '.LLLLLLLLLLLm.', '.LL1LLLLLL1Lm.', '.LL1LLLLLL1Lm.', '.L!LLLPPLLL!m.',
      '..LLLLRRLLLm..', '...LLLLLLLm...', '..NNNNNNNNNN..', '.NNNyNNNNyNNN.', 'LNNNNNNNNNNNNL', '..NNNyNNyNNN..',
      '..NNNNNNNNNN..', '...nn....nn...'],
    hazel: ['..hhh.........', '..hph....hh...', '..hph...hph...', '..hph..hph....', '..hph..www....', '..hhhhwwwhh...',
      '.hhhhhhhhhhhH.', '.hLLLhhhhLLLH.', '.hL1LhhhhL1LH.', '.hLLLhhhhLLLH.', '.h!hhhPPhhh!H.', '..hhhhRRhhhH..',
      '...hhhhhhhH...', '..aaaaaaaaaa..', '.aaAaaaaaaAaa.', 'haaaaPPPaaaaah', '..aaaPPPaaaa..', '..AaaaaaaaaA..',
      '..AAAAAAAAAA..', '...HH....HH...'],
  };
  function neighbour(id) {
    const rows = NEIGH[id];
    const s = id === 'hazel' ? { h: '#a77a5a', H: '#7d573f' } : {};
    const blinkRows = rows.map((r, y) => {
      if (!r.includes('1')) return r;
      const above = rows[y - 1] || '';
      return r.split('').map((ch, x) => (ch === '1' ? (above[x] === '1' ? '1' : (id === 'hazel' ? 'L' : r[x - 1] || '1')) : ch)).join('');
    });
    // blink: the top eye pixel turns to fur, the lower one stays as a closed line
    const closed = rows.map((r, y) => {
      const below = rows[y + 1] || '';
      return r.split('').map((ch, x) => (ch === '1' && below[x] === '1' ? (id === 'pip' ? 'L' : id === 'hazel' ? 'h' : 'c') : ch)).join('');
    });
    return [sprite(rows, s), sprite(closed, s), blinkRows && null].filter(Boolean);
  }

  // ---------------------------------------------------------------------------------------
  // Crops on their soil, and the icons for the bag.
  const CROPS = {
    seed: ['.c.....c.', 'DDD...DDD', '....c....', '...DDD...'],
    sprout: ['g...g', 'Gg.gG', '.GvG.', '..v..'],
    radish2: ['.g...g.', 'gGg.gGg', 'gGGvGGg', '.GGvGG.', '..vVv..'],
    radish3: ['..g...g..', '.gGg.gGg.', '.gGGvGGg.', '..GGvGG..', '..pPPPr..', '.pPpPPPr.', '.PPPPPPr.', '..rPPPr..'],
    carrot2: ['g.g.g.g', 'GgGgGgG', '.GvGvG.', '..vVv..'],
    carrot3: ['g..g..g', 'Gg.G.gG', '.GgGgG.', '.GGvGG.', '..vVv..', '..oOo..', '..oOO..'],
    strawberry2: ['..GgG..', '.GwvwG.', 'GgGGGgG', 'GvGvGvG', '.vVvVv.'],
    strawberry3: ['..GgG..', '.GgvgG.', 'xGGGGGx', 'XxGvGxX', '.vxVxv.', '..XvX..'],
    tulip2: ['..g..', '.gGg.', 'gGvGg', '.vGv.', '..v..'],
    tulip3: ['.p.p.', 'pPpPr', 'PPPPr', '.rPr.', '..G..', '.gG..', 'gGvG.', '.vGvg', '..v..'],
  };
  const ICONS = {
    can: ['....rrrr....', '...r....r...', '...r....r...', '.PPPPPPPP...', '.PpPPPPPP.rr', '.PpPPPPPPrP.',
      '.PPPPPPPPP..', '.PPPPPPPr...', '.rPPPPPPr...', '..rrrrrr....'],
    packet: ['.CCCCCCCC.', '.cccccccC.', '.cchhhhcC.', '.chhHHhhC.', '.chhhhhhC.', '.cchhhhcC.', '.cccccccC.',
      '.cRRRRRcC.', '.cccccccC.', '..CCCCCC..'],
    radish: ['..g..g..', '.gGvvGg.', '..vVVv..', '.pPPPPr.', 'pPpPPPPr', 'pPPPPPPr', '.rPPPPr.', '..rPPr..', '...rR...'],
    carrot: ['......gg.', '.....gGg.', '....gGvg.', '...oooG..', '..oOoo...', '.oOoo....', '.ooO.....', 'oO.......'],
    strawberry: ['..vGv...', '.GgVgG..', '.xxxxx..', 'xxyxxyx.', 'xxxxxxX.', '.xyxxX..', '..xxX...', '...X....'],
    tulip: ['.p.p.p.', '.pPpPr.', '.PPPPr.', '..rPr..', '...G...', '.g.G...', '.gGG...', '..vG...', '...v...'],
    shell: ['...p...', '..pPp..', '.pPpPp.', 'pPpPpPr', 'rPrPrPr', '.rRrRr.'],
    coin: ['..yyy..', '.ycyyY.', 'ycyyyYy', 'yyyYyYy', 'yyyyyYy', '.yyYYY.', '..YYY..'],
    heart: ['.rr.rr.', 'rPpPPPr', 'rPPPPPr', '.rPPPr.', '..rPr..', '...r...'],
    heartEmpty: ['.KK.KK.', 'KLLKLLK', 'KLLLLLK', '.KLLLK.', '..KLK..', '...K...'],
    sun: ['...y...', '.y.y.y.', '..yyy..', 'yyyYyyy', '..yYy..', '.y.y.y.', '...y...'],
    moon: ['..ccc..', '.ccC...', 'cccC...', 'cccC...', 'cccCC..', '.cccCCc', '..ccc..'],
    basket: ['..nnnnnn..', '.n......n.', '.n......n.', 'BbBbBbBbBb', 'bPprPpcPpb', 'BbBbBbBbBb', '.BbBbBbBb.', '..BBBBBB..'],
    sparkle: ['..w..', '..w..', 'ww.ww', '..w..', '..w..'],
    star: ['.y.', 'yyy', '.y.'],
    petalA: ['pP', '.p'], petalB: ['Pp.', '.pP'], petalC: ['p.', 'Pp'],
    arrowR: ['r....', 'rr...', 'rPr..', 'rPPr.', 'rPr..', 'rr...', 'r....'],
    letter: ['cccccccccc', 'cCcccccCcc', 'ccCccccCcc', 'cccCccCccc', 'ccccrrcccc', 'cccccccccc', 'CCCCCCCCCC'],
  };
  const PACKET_COLORS = { radish: { h: COL.P, H: COL.r }, carrot: { h: COL.o, H: COL.O }, strawberry: { h: COL.x, H: COL.X }, tulip: { h: COL.p, H: COL.P } };

  // ---------------------------------------------------------------------------------------
  // Round, soft things: trees, bushes and rocks are blobs, lit from the top left.
  function blobArt(W, H, blobs, pal, seed, opts = {}) {
    const cv = mk(W, H), g = cv.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let best = -9, bi = -1;
      for (let i = 0; i < blobs.length; i++) {
        const [cx, cy, r] = blobs[i];
        const v = 1 - Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * (opts.squash || 1)) / r;
        if (v > best) { best = v; bi = i; }
      }
      if (best < 0) continue;
      if (best < 0.1 && hash(x, y, seed) < 0.45) continue; // a soft, bumpy edge
      const [cx, cy, r] = blobs[bi];
      const nx = (x + 0.5 - cx) / r, ny = (y + 0.5 - cy) / r;
      let l = -(nx * 0.55 + ny * 0.85) + (hash(x, y, seed + 1) - 0.5) * 0.4;
      if (opts.darkBelow && y > opts.darkBelow) l -= 0.3;
      const idx = l > 0.45 ? 3 : l > 0.02 ? 2 : l > -0.4 ? 1 : 0;
      P(g, x, y, pal[idx]);
      if (opts.speck && hash(x, y, seed + 2) < opts.speck[1] && idx >= 1) P(g, x, y, opts.speck[0]);
    }
    return cv;
  }
  // The same blobs painted smooth, k pixels per art pixel, on a canvas one art pixel bigger all
  // round (room for the outline): soft steps between the four tones, leafy clumps with a shadow
  // where they overlap, a bumpy edge and a deep, coloured outline.
  function blobHi(W, H, blobs, pal, seed, opts, k) {
    const W2 = (W + 2) * k, H2 = (H + 2) * k, cv = mk(W2, H2), g = cv.getContext('2d'), id = g.createImageData(W2, H2), d = id.data;
    const tone = pal.map(c => rgb(COL[c] || c)), rim = edgeOf(tone[1]), sq = opts.squash || 1;
    const sp = opts.speck ? rgb(COL[opts.speck[0]] || opts.speck[0]) : null, bumpy = opts.bump === undefined ? 1.6 : opts.bump;
    const out = [0, 0, 0];
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const ax = (x + 0.5) / k - 1, ay = (y + 0.5) / k - 1; // art pixels, as in blobArt
      let edge = -99, best = -9, second = -9, bi = 0;
      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i], dd = Math.hypot(ax - b[0], (ay - b[1]) * sq);
        if (b[2] - dd > edge) edge = b[2] - dd;
        const v = 1 - dd / b[2];
        if (v > best) { second = best; best = v; bi = i; } else if (v > second) second = v;
      }
      edge += (sn(ax * 0.62, ay * 0.62, seed + 9) - 0.5) * bumpy;
      if (edge < -1) continue;
      const o = (y * W2 + x) * 4;
      if (edge < 0) { d[o] = rim[0]; d[o + 1] = rim[1]; d[o + 2] = rim[2]; d[o + 3] = clamp01((edge + 1) * k) * 255; continue; }
      const b = blobs[bi], nx = (ax - b[0]) / b[2], ny = (ay - b[1]) / b[2];
      let l = -(nx * 0.55 + ny * 0.85) + (sn(ax / 2.3, ay / 2.3, seed + 1) - 0.5) * 0.55;
      if (opts.darkBelow) l -= 0.3 * ramp(ay, opts.darkBelow - 1.5, opts.darkBelow + 1.5);
      if (second > 0 && best - second < 0.07) l -= 0.16; // a soft crease between two clumps
      const st = e => clamp01((l - e) / 0.14 + 0.5);
      const s1 = st(-0.4), s2 = st(0.02), s3 = st(0.45);
      for (let j = 0; j < 3; j++) {
        let c = tone[0][j];
        c += (tone[1][j] - c) * s1; c += (tone[2][j] - c) * s2; c += (tone[3][j] - c) * s3;
        out[j] = c;
      }
      if (sp) { // little round specks: blossom on the pink trees, bright leaves on the green
        const cx = Math.floor(ax / 1.7), cy = Math.floor(ay / 1.7);
        if (hash(cx, cy, seed + 2) < opts.speck[1] * 2.2 && Math.hypot(ax - (cx + 0.5) * 1.7, ay - (cy + 0.5) * 1.7) < 0.55 && l > -0.4)
          for (let j = 0; j < 3; j++) out[j] = sp[j];
      }
      const inner = clamp01(edge * k / 1.5); // the outline melts into the fill
      d[o] = rim[0] + (out[0] - rim[0]) * inner; d[o + 1] = rim[1] + (out[1] - rim[1]) * inner; d[o + 2] = rim[2] + (out[2] - rim[2]) * inner;
      d[o + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    return cv;
  }
  // The classic heart curve, s across, its middle at (cx, cy): a path to fill or stroke.
  function heartPath(g, cx, cy, s) {
    const k = s / 32.5;
    g.beginPath();
    for (let i = 0; i <= 72; i++) {
      const t = i / 72 * Math.PI * 2, x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      if (i) g.lineTo(cx + x * k, cy - (y + 2.5) * k); else g.moveTo(cx + x * k, cy - (y + 2.5) * k);
    }
    g.closePath();
  }
  // heart: a little heart carved into the bark, low on the trunk where you can see it
  function tree(pink, seed, heart) {
    const W = 40, H = 48, cv = mk(W, H), g = cv.getContext('2d');
    R(g, 17, 30, 6, 16, 'B'); R(g, 17, 30, 2, 16, 'b'); R(g, 22, 30, 1, 16, 'n');
    R(g, 15, 44, 10, 2, 'B'); P(g, 15, 44, 'b'); P(g, 24, 45, 'n');
    R(g, 21, 33, 1, 4, 'n');
    const trunk = mk(W, H), tg = trunk.getContext('2d');
    tg.drawImage(cv, 0, 0);
    const pal = pink ? ['R', 'r', 'P', 'p'] : ['V', 'v', 'G', 'g'];
    const blobs = [[20, 16, 13], [10, 21, 9], [30, 21, 9], [14, 10, 8], [26, 10, 8], [20, 25, 10]];
    const bo = { darkBelow: 28, speck: pink ? ['w', 0.05] : ['g', 0.02] };
    const can = blobArt(W, 36, blobs, pal, seed, bo);
    g.drawImage(can, 0, 0);
    if (pink) for (let i = 0; i < 6; i++) { // a few petals already fallen around the roots
      const px = 8 + Math.floor(hash(i, seed, 3) * 24), py = 42 + Math.floor(hash(i, seed, 4) * 5);
      if (px < 14 || px > 26) { P(g, px, py, 'p'); P(tg, px, py, 'p'); }
    }
    if (heart) for (const [x, y] of [[19, 38], [21, 38], [18, 39], [19, 39], [20, 39], [21, 39], [22, 39], [19, 40], [20, 40], [21, 40], [20, 41]]) P(g, x, y, 'C');
    const lo = outlined(cv), k = HK(), hi = hiOf(outlined(trunk), k), hg = hi.getContext('2d');
    hg.drawImage(blobHi(W, 36, blobs, pal, seed, bo, k), 0, 0);
    if (heart) { // drawn smooth: the cut's shadow, then the pale fresh wood (the outline moved it 1 right, 1 down)
      heartPath(hg, 21 * k, 40.9 * k, 4.9 * k); hg.fillStyle = 'rgba(58,30,18,0.8)'; hg.fill();
      heartPath(hg, 21 * k, 40.5 * k, 4.9 * k); hg.fillStyle = '#f1d2a2'; hg.fill();
      heartPath(hg, 21 * k, 40.8 * k, 2.6 * k); hg.fillStyle = '#e0b07a'; hg.fill();
    }
    return withHi(lo, hi, k);
  }
  function bush(flowers, seed) {
    const blobs = [[10, 8, 8], [5, 10, 5.5], [15, 10, 5.5]], pal = ['V', 'v', 'G', 'g'], bo = { darkBelow: 11, bump: 1.2 };
    const cv = blobArt(20, 15, blobs, pal, seed, bo);
    const g = cv.getContext('2d'), k = HK(), hi = blobHi(20, 15, blobs, pal, seed, bo, k), hg = hi.getContext('2d');
    if (flowers) for (let i = 0; i < 6; i++) {
      const x = 3 + Math.floor(hash(i, seed, 7) * 14), y = 3 + Math.floor(hash(i, seed, 8) * 8);
      P(g, x, y, flowers); P(g, x + 1, y, flowers); P(g, x, y + 1, flowers); P(g, x + 1, y + 1, 'w');
      const cx = (x + 2) * k, cy = (y + 2) * k; // a round little flower with a bright middle
      hg.fillStyle = flowers; hg.beginPath(); hg.arc(cx, cy, k * 1.15, 0, 7); hg.fill();
      hg.fillStyle = '#fffbe8'; hg.beginPath(); hg.arc(cx + k * 0.2, cy + k * 0.2, k * 0.42, 0, 7); hg.fill();
    }
    return withHi(outlined(cv), hi, k);
  }
  function rock(seed, big) {
    const blobs = big ? [[9, 7, 8], [5, 8, 5]] : [[5.5, 4.5, 5]], W = big ? 18 : 11, H = big ? 13 : 8, pal = ['M', 'm', 'L', 'l'];
    const bo = { squash: 1.2, bump: 0.5 }, cv = blobArt(W, H, blobs, pal, seed, bo), k = HK();
    return withHi(outlined(cv), blobHi(W, H, blobs, pal, seed, bo, k), k);
  }

  // ---------------------------------------------------------------------------------------
  // Buildings and props, drawn rectangle by rectangle.
  function shingles(g, x0, y0, w, h, base, line, light, seed) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const row = Math.floor(y / 4), off = (row % 2) * 3;
      let c = base;
      if (y % 4 === 3) c = line;
      else if ((x + off) % 6 === 0) c = line;
      else if (y % 4 === 0 && (x + off) % 6 < 3) c = light;
      if (hash(x0 + x, y0 + y, seed) < 0.03) c = light;
      P(g, x0 + x, y0 + y, c);
    }
  }
  function windowAt(g, x, y, w, h, fancy) {
    R(g, x, y, w, h, fancy ? 'c' : 'b');
    R(g, x + 2, y + 2, w - 4, h - 4, 'u');
    R(g, x + 2, y + 2, 2, 2, 'w'); P(g, x + 4, y + 4, 'w');
    R(g, x + Math.floor(w / 2), y + 2, 1, h - 4, fancy ? 'c' : 'n');
    R(g, x + 2, y + Math.floor(h / 2), w - 4, 1, fancy ? 'c' : 'n');
    R(g, x + 2, y + h - 3, w - 4, 1, 'U');
    if (fancy) { // shutters and a flower box
      R(g, x - 3, y, 3, h, 'r'); R(g, x + w, y, 3, h, 'r');
      for (let i = 1; i < h; i += 3) { P(g, x - 2, y + i, 'R'); P(g, x + w + 1, y + i, 'R'); }
      R(g, x - 1, y + h, w + 2, 3, 'B'); R(g, x - 1, y + h, w + 2, 1, 'b');
      for (let i = 0; i < w; i += 2) { P(g, x + i, y + h - 1, i % 4 ? 'P' : 'r'); P(g, x + i + 1, y + h - 2, 'v'); }
    }
  }
  function cottage(fancy) {
    const W = 80, H = 78, cv = mk(W, H), g = cv.getContext('2d');
    const roofTop = 10, roofBot = 46;
    // chimney
    R(g, 58, 2, 9, 16, fancy ? 'l' : 'm'); R(g, 58, 2, 2, 16, fancy ? 'w' : 'L'); R(g, 65, 2, 2, 16, fancy ? 'L' : 'M');
    R(g, 57, 1, 11, 3, fancy ? 'r' : 'M');
    if (fancy) { P(g, 61, 8, 'r'); P(g, 63, 8, 'r'); R(g, 61, 9, 3, 1, 'r'); P(g, 62, 10, 'r'); }
    // roof
    if (fancy) {
      shingles(g, 0, roofTop + 3, W, roofBot - roofTop - 3, 'P', 'r', 'p', 5);
      R(g, 0, roofTop, W, 3, 'R'); R(g, 0, roofTop, W, 1, 'r');
      for (let x = 0; x < W; x += 2) P(g, x, roofTop + 1, 'r');
    } else {
      for (let y = roofTop; y < roofBot; y++) for (let x = 0; x < W; x++) {
        let c = 't';
        if ((y - roofTop) % 3 === 2) c = 'T';
        if (hash(x, y, 11) < 0.12) c = 'S';
        if (hash(x >> 1, y, 12) < 0.05) c = 'T';
        P(g, x, y, c);
      }
      R(g, 0, roofTop, W, 3, 'T'); R(g, 0, roofTop + 1, W, 1, 'n');
      R(g, 12, 20, 9, 6, 'B'); R(g, 13, 21, 7, 1, 'b'); R(g, 50, 30, 7, 5, 'B'); R(g, 51, 31, 5, 1, 'b'); // patches
    }
    // eave
    R(g, 0, roofBot, W, 3, fancy ? 'R' : 'n');
    if (!fancy) for (let x = 0; x < W; x += 2) if (hash(x, 3, 13) < 0.6) P(g, x, roofBot + 3, 'T');
    // walls
    const wy = roofBot + 3;
    if (fancy) {
      R(g, 3, wy, W - 6, H - wy, 'c'); R(g, W - 10, wy, 7, H - wy, 'C');
      R(g, 3, wy, W - 6, 2, 'C'); // shadow under the eave
      R(g, 3, wy, 3, H - wy, 'B'); R(g, W - 6, wy, 3, H - wy, 'B'); R(g, 3, H - 3, W - 6, 3, 'B');
    } else {
      for (let y = wy; y < H; y++) R(g, 3, y, W - 6, 1, (y - wy) % 5 === 0 ? 'n' : (y - wy) % 5 === 1 ? 'b' : 'B');
      R(g, 3, wy, 3, H - wy, 'n'); R(g, W - 6, wy, 3, H - wy, 'n');
      R(g, 3, wy, W - 6, 2, 'n');
    }
    // windows
    windowAt(g, 11, wy + 6, 14, 12, fancy);
    windowAt(g, 55, wy + 6, 14, 12, fancy);
    // door (the middle tile)
    const dx = 34, dy = wy + 4, dw = 12, dh = H - dy;
    R(g, dx - 1, dy - 1, dw + 2, dh + 1, fancy ? 'r' : 'n');
    R(g, dx, dy, dw, dh, fancy ? 'P' : 'b');
    if (fancy) { R(g, dx, dy, 2, dh, 'p'); R(g, dx + dw - 2, dy, 2, dh, 'r');
      P(g, dx + 4, dy + 4, 'c'); P(g, dx + 7, dy + 4, 'c'); R(g, dx + 4, dy + 5, 4, 1, 'c'); R(g, dx + 5, dy + 6, 2, 1, 'c'); }
    else { for (let x = dx + 3; x < dx + dw; x += 3) R(g, x, dy, 1, dh, 'B'); R(g, dx + 4, dy + 3, 4, 4, 'u'); P(g, dx + 4, dy + 3, 'w'); }
    P(g, dx + dw - 3, dy + 13, 'y'); P(g, dx + dw - 3, dy + 14, 'Y');
    if (fancy) { // a little lamp by the door
      R(g, dx + dw + 4, dy + 1, 3, 5, 'y'); R(g, dx + dw + 4, dy, 3, 1, 'k'); R(g, dx + dw + 4, dy + 6, 3, 1, 'k'); }
    return outlined(cv);
  }
  function smallHouse(roof, roofLine, roofLight, walls, wallShade, extra) {
    const W = 64, H = 60, cv = mk(W, H), g = cv.getContext('2d');
    shingles(g, 0, 6, W, 24, roof, roofLine, roofLight, W);
    R(g, 0, 4, W, 3, roofLine); R(g, 0, 30, W, 3, roofLine);
    R(g, 3, 33, W - 6, H - 33, walls); R(g, W - 9, 33, 6, H - 33, wallShade); R(g, 3, 33, W - 6, 2, wallShade);
    R(g, 3, H - 2, W - 6, 2, 'B');
    windowAt(g, 8, 38, 12, 10, true);
    // a round-topped door
    R(g, 38, 39, 12, H - 39, 'n'); R(g, 39, 40, 10, H - 40, 'B'); R(g, 40, 38, 8, 2, 'n'); R(g, 39, 40, 2, H - 40, 'b');
    P(g, 46, 50, 'y');
    if (extra === 'buoy') { // a lifebuoy on the wall
      const cx = 29, cy = 45;
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
        const d = Math.hypot(x, y);
        if (d <= 4.2 && d >= 2) P(g, cx + x, cy + y, (Math.atan2(y, x) + 3.3) % 1.6 < 0.8 ? 'w' : 'x');
      }
    }
    if (extra === 'heart') { P(g, 27, 42, 'r'); P(g, 29, 42, 'r'); R(g, 27, 43, 3, 1, 'r'); P(g, 28, 44, 'r'); }
    return outlined(cv);
  }
  function lighthouse() {
    const W = 40, H = 100, cv = mk(W, H), g = cv.getContext('2d');
    for (let y = 26; y < 96; y++) {
      const t = (y - 26) / 70, hw = Math.round(9 + t * 5), x0 = 20 - hw, x1 = 20 + hw - 1;
      const stripe = Math.floor((y - 26) / 12) % 2 === 0;
      for (let x = x0; x <= x1; x++) {
        let c = stripe ? 'P' : 'c';
        if (x < x0 + 3) c = stripe ? 'p' : 'w';
        else if (x > x1 - 4) c = stripe ? 'r' : 'C';
        if (x === x1) c = stripe ? 'R' : 'L';
        P(g, x, y, c);
      }
    }
    R(g, 4, 23, 32, 3, 'n'); R(g, 4, 23, 32, 1, 'B');           // gallery
    for (let x = 5; x < 36; x += 4) R(g, x, 17, 1, 6, 'n');
    R(g, 5, 17, 30, 1, 'n');
    R(g, 12, 8, 16, 10, 'y'); R(g, 12, 8, 16, 2, 'Y');          // the lamp room
    for (let x = 12; x < 28; x += 5) R(g, x, 8, 1, 10, 'k');
    R(g, 14, 11, 2, 3, 'w');
    for (let y = 0; y < 9; y++) { const hw = Math.round(Math.sqrt(Math.max(0, 81 - (9 - y) * (9 - y))) * 0.95);
      R(g, 20 - hw, y + 1, hw * 2, 1, 'r'); if (hw > 1) P(g, 20 - hw + 1, y + 1, 'P'); P(g, 20 + hw - 1, y + 1, 'R'); }
    R(g, 19, 0, 2, 2, 'y');
    R(g, 15, 82, 10, 14, 'n'); R(g, 16, 84, 8, 12, 'K'); R(g, 17, 81, 6, 2, 'n');  // door
    R(g, 18, 44, 4, 6, 'U'); R(g, 18, 44, 1, 2, 'u'); R(g, 18, 64, 4, 6, 'U'); R(g, 18, 64, 1, 2, 'u');
    return outlined(cv);
  }
  function stall() {
    const W = 50, H = 48, cv = mk(W, H), g = cv.getContext('2d');
    R(g, 3, 14, 3, 34, 'B'); R(g, 44, 14, 3, 34, 'B'); R(g, 3, 14, 1, 34, 'b');
    for (let x = 0; x < W; x++) for (let y = 6; y < 16; y++) P(g, x, y, Math.floor(x / 5) % 2 ? 'w' : 'P');
    for (let x = 0; x < W; x++) { const yy = 16 + (x % 5 === 2 ? 2 : x % 5 === 1 || x % 5 === 3 ? 1 : 0);
      for (let y = 16; y < yy; y++) P(g, x, y, Math.floor(x / 5) % 2 ? 'w' : 'P'); }
    R(g, 0, 6, W, 1, 'r');
    R(g, 13, 0, 24, 8, 'b'); R(g, 13, 0, 24, 1, 'B'); R(g, 13, 7, 24, 1, 'n');
    R(g, 4, 31, 42, 3, 'b'); R(g, 4, 34, 42, 14, 'B');
    for (let x = 6; x < 46; x += 5) R(g, x, 34, 1, 14, 'n');
    R(g, 4, 34, 42, 1, 'n');
    const packs = ['P', 'o', 'x', 'p', 'P', 'y'];
    packs.forEach((c, i) => { R(g, 7 + i * 6, 25, 5, 6, 'c'); R(g, 8 + i * 6, 26, 3, 3, c); R(g, 7 + i * 6, 30, 5, 1, 'C'); });
    R(g, 36, 26, 9, 5, 'B'); R(g, 36, 26, 9, 1, 'b'); P(g, 38, 25, 'o'); P(g, 41, 24, 'o'); P(g, 43, 25, 'o'); P(g, 39, 24, 'G'); P(g, 42, 23, 'G');
    return outlined(cv);
  }
  function hutch() {
    const W = 48, H = 34, cv = mk(W, H), g = cv.getContext('2d');
    shingles(g, 0, 2, W, 10, 'r', 'R', 'P', 9); R(g, 0, 0, W, 2, 'R');
    R(g, 2, 12, W - 4, 16, 'P'); R(g, 2, 12, W - 4, 2, 'r'); R(g, W - 6, 12, 4, 16, 'r');
    for (let x = 6; x < 24; x++) for (let y = 15; y < 25; y++) P(g, x, y, (x % 3 === 0 || y % 3 === 0) ? 'L' : 'K');
    R(g, 5, 14, 20, 1, 'n'); R(g, 5, 25, 20, 1, 'n'); R(g, 5, 14, 1, 12, 'n'); R(g, 24, 14, 1, 12, 'n');
    R(g, 29, 15, 10, 13, 'K'); R(g, 30, 14, 8, 1, 'n');
    R(g, 4, 28, 3, 6, 'n'); R(g, W - 7, 28, 3, 6, 'n');
    for (let i = 0; i < 7; i++) R(g, 36 + i, 28 + Math.floor(i * 0.8), 2, 1, 'b');
    P(g, 13, 8, 'c'); P(g, 15, 8, 'c'); R(g, 13, 9, 3, 1, 'c'); // a tiny bunny sign
    return outlined(cv);
  }
  function doghouse() {
    const W = 28, H = 26, cv = mk(W, H), g = cv.getContext('2d');
    for (let y = 0; y < 10; y++) { const hw = 3 + y * 1.2; R(g, Math.round(14 - hw), y, Math.round(hw * 2), 1, y < 2 ? 'R' : 'r'); }
    R(g, 2, 10, 24, 2, 'R');
    R(g, 3, 12, 22, 14, 'b'); for (let x = 6; x < 25; x += 4) R(g, x, 12, 1, 14, 'B');
    R(g, 10, 15, 8, 11, 'K'); R(g, 11, 14, 6, 1, 'K');
    R(g, 11, 4, 6, 2, 'c'); P(g, 10, 3, 'c'); P(g, 10, 6, 'c'); P(g, 17, 3, 'c'); P(g, 17, 6, 'c');
    return outlined(cv);
  }
  function boat() {
    const W = 64, H = 48, cv = mk(W, H), g = cv.getContext('2d');
    for (let y = 30; y < 44; y++) {
      const k = (y - 30) / 14, x0 = Math.round(2 + k * k * 10), x1 = Math.round(61 - k * k * 6);
      for (let x = x0; x < x1; x++) P(g, x, y, y < 33 ? 'w' : y < 35 ? 'r' : y > 41 ? 'n' : x < x0 + 3 ? 'b' : 'B');
    }
    R(g, 4, 29, 56, 2, 'n');
    R(g, 34, 18, 16, 11, 'c'); R(g, 34, 18, 16, 2, 'r'); R(g, 47, 20, 3, 9, 'C');
    R(g, 37, 21, 4, 4, 'u'); R(g, 43, 21, 3, 4, 'u'); P(g, 37, 21, 'w');
    R(g, 21, 0, 2, 30, 'n');
    for (let y = 2; y < 27; y++) { const w = Math.round((y - 2) * 0.56) + 1; R(g, 23, y, w, 1, 'P'); P(g, 23 + w - 1, y, 'r'); }
    R(g, 24, 16, 1, 1, 'c'); // a little bunny on the sail
    R(g, 26, 14, 1, 3, 'c'); R(g, 28, 14, 1, 3, 'c'); R(g, 25, 17, 5, 3, 'c'); R(g, 26, 20, 4, 2, 'c');
    R(g, 18, 0, 3, 2, 'r');
    // a lifebuoy on the side
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y); if (d <= 3.2 && d >= 1.6) P(g, 14 + x, 36 + y, (x + y) % 2 ? 'w' : 'x'); }
    return outlined(cv);
  }
  function crate() {
    const cv = mk(16, 14), g = cv.getContext('2d');
    R(g, 0, 0, 16, 14, 'B'); R(g, 0, 0, 16, 2, 'b');
    for (let y = 4; y < 14; y += 4) R(g, 0, y, 16, 1, 'n');
    R(g, 0, 0, 2, 14, 'n'); R(g, 14, 0, 2, 14, 'n');
    R(g, 5, 5, 6, 5, 'c'); P(g, 6, 6, 'r'); P(g, 9, 6, 'r'); R(g, 6, 7, 4, 1, 'r'); R(g, 7, 8, 2, 1, 'r');
    return outlined(cv);
  }
  function board() {
    const cv = mk(20, 26), g = cv.getContext('2d');
    R(g, 2, 8, 2, 18, 'n'); R(g, 16, 8, 2, 18, 'n');
    R(g, 0, 2, 20, 14, 'B'); R(g, 1, 3, 18, 12, 'b'); R(g, 0, 0, 20, 2, 'n');
    R(g, 3, 5, 6, 7, 'c'); R(g, 11, 4, 6, 5, 'c'); R(g, 11, 10, 6, 3, 'p');
    for (let y = 7; y < 12; y += 2) R(g, 4, y, 4, 1, 'L');
    R(g, 12, 6, 4, 1, 'L'); P(g, 5, 4, 'r'); P(g, 13, 3, 'r'); P(g, 13, 9, 'y');
    return outlined(cv);
  }
  function fence() {
    const cv = mk(16, 12), g = cv.getContext('2d');
    R(g, 0, 3, 16, 2, 'b'); R(g, 0, 7, 16, 2, 'B'); R(g, 0, 4, 16, 1, 'B');
    R(g, 1, 0, 3, 12, 'B'); R(g, 1, 0, 1, 12, 'b'); R(g, 1, 0, 3, 1, 'b');
    R(g, 12, 0, 3, 12, 'B'); R(g, 12, 0, 1, 12, 'b'); R(g, 12, 0, 3, 1, 'b');
    return outlined(cv);
  }
  function lantern(lit) {
    const cv = mk(8, 22), g = cv.getContext('2d');
    R(g, 3, 8, 2, 14, 'n'); R(g, 1, 20, 6, 2, 'n');
    R(g, 1, 1, 6, 7, lit ? 'y' : 'c'); R(g, 1, 0, 6, 1, 'k'); R(g, 1, 7, 6, 1, 'k'); R(g, 1, 1, 1, 6, 'k'); R(g, 6, 1, 1, 6, 'k');
    P(g, 2, 2, 'w');
    return outlined(cv);
  }
  function bench() {
    const cv = mk(26, 13), g = cv.getContext('2d');
    R(g, 0, 0, 26, 3, 'B'); R(g, 0, 0, 26, 1, 'b'); R(g, 0, 5, 26, 3, 'b'); R(g, 0, 7, 26, 1, 'B');
    R(g, 2, 3, 2, 10, 'n'); R(g, 22, 3, 2, 10, 'n');
    return outlined(cv);
  }
  function swing() {
    const cv = mk(28, 26), g = cv.getContext('2d');
    R(g, 0, 0, 28, 3, 'n'); R(g, 0, 0, 3, 26, 'n'); R(g, 25, 0, 3, 26, 'n'); R(g, 0, 0, 28, 1, 'B');
    R(g, 6, 3, 1, 12, 'L'); R(g, 21, 3, 1, 12, 'L');
    R(g, 5, 15, 18, 3, 'b'); R(g, 5, 13, 18, 2, 'P'); R(g, 6, 13, 6, 1, 'p'); R(g, 14, 11, 6, 3, 'p'); R(g, 15, 11, 4, 1, 'w');
    return outlined(cv);
  }
  function umbrella() {
    const cv = mk(26, 30), g = cv.getContext('2d');
    R(g, 12, 8, 2, 22, 'L');
    for (let y = 0; y < 9; y++) { const hw = Math.round(Math.sqrt(Math.max(0, 1 - ((8 - y) / 9) ** 2)) * 13);
      for (let x = 13 - hw; x < 13 + hw; x++) P(g, x, y, Math.floor((x + 1) / 4) % 2 ? 'w' : 'P'); }
    for (let x = 0; x < 26; x += 4) { P(g, x + 1, 9, 'P'); P(g, x + 2, 9, 'P'); }
    return outlined(cv);
  }
  function mound() {
    const cv = blobArt(20, 9, [[10, 8, 10]], ['v', 'G', 'G', 'g'], 31, { squash: 1.9 });
    const g = cv.getContext('2d'); R(g, 8, 5, 4, 3, 'D'); R(g, 9, 4, 2, 1, 'D'); R(g, 9, 6, 2, 2, 'k');
    return outlined(cv);
  }
  function driftwood() {
    const cv = mk(22, 6), g = cv.getContext('2d');
    R(g, 1, 1, 20, 4, 'b'); R(g, 1, 3, 20, 2, 'B'); R(g, 0, 2, 2, 2, 'T'); R(g, 6, 0, 2, 2, 'b'); R(g, 15, 1, 1, 3, 'n');
    return outlined(cv);
  }
  function sandBunny() { // a sandcastle shaped like a bunny
    return sprite(['..t...t...', '.tSt.tSt..', '.tSt.tSt..', '.tSSSSSt..', 'tSS1SS1St.', 'tSSSSSSSt.', 'tSSSTSSSSt', '.tSSSSSSt.', '..TTTTTT..']);
  }
  function lilypad() { return sprite(['.vGGv.', 'vGgGGv', 'vGGG..', '.vvGv.'], {}, false); }

  // Inside the cottage.
  function bed(fancy) {
    const cv = mk(26, 36), g = cv.getContext('2d');
    R(g, 0, 0, 26, 8, 'n'); R(g, 1, 1, 24, 6, 'B'); R(g, 2, 2, 22, 1, 'b');
    if (fancy) { P(g, 11, 3, 'r'); P(g, 14, 3, 'r'); R(g, 11, 4, 4, 1, 'r'); R(g, 12, 5, 2, 1, 'r'); }
    R(g, 1, 8, 24, 26, 'B');
    R(g, 3, 8, 20, 7, 'w'); R(g, 3, 13, 20, 2, 'l');
    R(g, 1, 15, 24, 19, fancy ? 'P' : 'p'); R(g, 1, 15, 24, 2, fancy ? 'p' : 'w'); R(g, 22, 15, 3, 19, fancy ? 'r' : 'P');
    for (let y = 19; y < 33; y += 5) for (let x = 4; x < 22; x += 6) { P(g, x, y, fancy ? 'c' : 'r'); P(g, x + 2, y, fancy ? 'c' : 'r'); R(g, x, y + 1, 3, 1, fancy ? 'c' : 'r'); P(g, x + 1, y + 2, fancy ? 'c' : 'r'); }
    R(g, 1, 34, 24, 2, 'n');
    return outlined(cv);
  }
  function cushion() { return sprite(['..rrrrrrrrr..', '.rPpppppppPr.', 'rPpppppppppPr', 'rPPpppppppPPr', 'rRPPPPPPPPPRr', '.rRRRRRRRRRr.']); }
  function table() {
    const cv = mk(26, 22), g = cv.getContext('2d');
    R(g, 0, 6, 26, 7, 'b'); R(g, 0, 6, 26, 1, 'c'); R(g, 0, 12, 26, 2, 'B');
    R(g, 2, 14, 3, 8, 'n'); R(g, 21, 14, 3, 8, 'n');
    R(g, 10, 2, 6, 5, 'u'); R(g, 10, 2, 6, 1, 'U'); P(g, 11, 0, 'P'); P(g, 13, 0, 'r'); P(g, 15, 1, 'P'); P(g, 12, 1, 'G'); P(g, 14, 1, 'G');
    return outlined(cv);
  }
  function wallWindow() {
    const cv = mk(22, 18), g = cv.getContext('2d');
    R(g, 0, 0, 22, 18, 'b'); R(g, 2, 2, 18, 13, 'u'); R(g, 2, 9, 18, 6, 'e');
    R(g, 10, 2, 2, 13, 'b'); R(g, 2, 8, 18, 1, 'b'); R(g, 3, 3, 3, 2, 'w');
    R(g, 0, 15, 22, 3, 'B'); R(g, 0, 0, 3, 16, 'p'); R(g, 19, 0, 3, 16, 'p');
    return outlined(cv);
  }
  function picture() { // the pets, framed
    const cv = mk(16, 13), g = cv.getContext('2d');
    R(g, 0, 0, 16, 13, 'y'); R(g, 0, 12, 16, 1, 'Y'); R(g, 2, 2, 12, 9, 'u'); R(g, 2, 8, 12, 3, 'G');
    R(g, 3, 6, 3, 3, 'w'); P(g, 4, 5, 'P'); R(g, 7, 5, 3, 4, 'f'); P(g, 7, 4, 'F'); P(g, 9, 4, 'F');
    R(g, 11, 7, 2, 2, 'j'); P(g, 11, 6, 'j'); R(g, 12, 9, 2, 1, 'j'); P(g, 13, 8, 'j');
    return outlined(cv);
  }
  function dresser() {
    const cv = mk(26, 24), g = cv.getContext('2d');
    R(g, 0, 4, 26, 20, 'B'); R(g, 0, 4, 26, 2, 'b');
    for (let y = 8; y < 22; y += 5) { R(g, 2, y, 22, 4, 'b'); R(g, 2, y + 3, 22, 1, 'n'); P(g, 12, y + 1, 'y'); P(g, 13, y + 1, 'y'); }
    R(g, 3, 0, 5, 4, 'p'); R(g, 4, 1, 3, 1, 'w'); R(g, 18, 1, 4, 3, 'L');
    return outlined(cv);
  }
  function plant() { return sprite(['..G.g...', '.gGvG.g.', 'GvGgvGG.', '.vGvGv..', '..vGv...', '.rrrrr..', '.rPPPr..', '.rPPPr..', '..rrr...']); }
  function lamp() { return sprite(['.pppp.', 'pPPPPp', 'PPPPPr', '..nn..', '..nn..', '..nn..', '..nn..', '.nnnn.']); }
  function rug(fancy) {
    const cv = mk(64, 38), g = cv.getContext('2d');
    for (let y = 0; y < 38; y++) for (let x = 0; x < 64; x++) {
      const d = Math.hypot((x - 31.5) / 32, (y - 18.5) / 19);
      if (d > 1) continue;
      P(g, x, y, d > 0.9 ? 'r' : d > 0.8 ? 'p' : d > 0.7 ? (fancy ? 'P' : 'C') : fancy ? 'p' : 'c');
    }
    cv.art = true; cv.flat = true;
    return cv;
  }

  // Little lights for the night: soft round pools, brightest in the middle.
  function lightDisc(r) {
    const s = r * 2 + 1, cv = mk(s, s), g = cv.getContext('2d'), gr = g.createRadialGradient(r + 0.5, r + 0.5, 0, r + 0.5, r + 0.5, r);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.38, 'rgba(0,0,0,0.9)'); gr.addColorStop(0.72, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    return cv;
  }
  function glowDisc(r, color) {
    const s = r * 2 + 1, cv = mk(s, s), g = cv.getContext('2d'), [cr, cg, cb] = rgb(color), gr = g.createRadialGradient(r + 0.5, r + 0.5, 0, r + 0.5, r + 0.5, r);
    gr.addColorStop(0, `rgba(${cr},${cg},${cb},0.55)`); gr.addColorStop(0.35, `rgba(${cr},${cg},${cb},0.3)`); gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    return cv;
  }
  // A soft shadow, an ellipse w x h art pixels, with its smooth twin.
  function softShadow(w, h, a = 0.3) {
    const k = 8, hi = mk(w * k, h * k), g = hi.getContext('2d');
    g.translate(w * k / 2, h * k / 2); g.scale(1, h / w);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, w * k / 2);
    gr.addColorStop(0, `rgba(58,34,48,${a})`); gr.addColorStop(0.6, `rgba(58,34,48,${a * 0.75})`); gr.addColorStop(1, 'rgba(58,34,48,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, w * k / 2, 0, 7); g.fill();
    return withHi(mk(w, h), hi, k);
  }

  // ---------------------------------------------------------------------------------------
  // The ground, painted smooth at k pixels per art pixel, and the sea beneath it. Tile codes:
  // 0 sea, 1 sand, 2 grass, 3 path, 4 soil, 5 rock, 6 dock, 7 stepping stones, 8 porch; 9 is wet
  // sand at the water's edge. Grass creeps over sand and path with a wobbly edge. Flowers, tufts,
  // pebbles and stepping stones come back as decorations, drawn each frame so they stay sharp.
  const WATER = [[0, '#93e2d9'], [5, '#64c8d0'], [13, '#4dabc8'], [25, '#3f90b9'], [40, '#3580ad']].map(([d, c]) => [d, rgb(c)]);
  function ih(x, y) { // a quick fixed pattern for single smooth pixels
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) & 1023) / 1023;
  }
  // Blurs a field in place: three box blurs, close to a soft Gaussian of radius about r.
  function boxBlur(f, w, h, r) {
    const t = new Float32Array(f.length), n = 2 * r + 1;
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < h; y++) {
        const o = y * w;
        let s = f[o] * (r + 1);
        for (let x = 1; x <= r; x++) s += f[o + Math.min(x, w - 1)];
        for (let x = 0; x < w; x++) { t[o + x] = s / n; s += f[o + Math.min(x + r + 1, w - 1)] - f[o + Math.max(x - r, 0)]; }
      }
      for (let x = 0; x < w; x++) {
        let s = t[x] * (r + 1);
        for (let y = 1; y <= r; y++) s += t[Math.min(y, h - 1) * w + x];
        for (let y = 0; y < h; y++) { f[y * w + x] = s / n; s += t[Math.min(y + r + 1, h - 1) * w + x] - t[Math.max(y - r, 0) * w + x]; }
      }
    }
  }
  // How far each pixel is from the nearest pixel where src gives 0, in pixels, nearly round.
  function chamfer(src, w, h) {
    const dist = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) dist[i] = src(i);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let d = dist[i];
      if (!d) continue;
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) { d = Math.min(d, dist[i - w] + 1); if (x > 0) d = Math.min(d, dist[i - w - 1] + 1.414); if (x < w - 1) d = Math.min(d, dist[i - w + 1] + 1.414); }
      dist[i] = d;
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let d = dist[i];
      if (!d) continue;
      if (x < w - 1) d = Math.min(d, dist[i + 1] + 1);
      if (y < h - 1) { d = Math.min(d, dist[i + w] + 1); if (x < w - 1) d = Math.min(d, dist[i + w + 1] + 1.414); if (x > 0) d = Math.min(d, dist[i + w - 1] + 1.414); }
      dist[i] = d;
    }
    return dist;
  }
  function paintGround(T, MW, MH, opt = {}) {
    const TS = 16, PW = MW * TS, PH = MH * TS, K = opt.k || 3, KW = opt.kw || 2;
    const at = (tx, ty) => (tx < 0 || ty < 0 || tx >= MW || ty >= MH ? 0 : T[ty * MW + tx]);
    // 1. What each art pixel is: the squares' kinds with their corners rounded off and their edges
    // wobbling, so the coast and the meadows curve. Each kind is blurred into a soft field and the
    // strongest field wins; the beds, porch and dock keep their exact squares.
    const N = PW * PH, base = new Uint8Array(N), pt = new Uint8Array(N);
    for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) base[py * PW + px] = at(px >> 4, py >> 4);
    const field = (test, r) => { const f = new Float32Array(N); for (let i = 0; i < N; i++) f[i] = test(base[i]) ? 1 : 0; boxBlur(f, PW, PH, r); return f; };
    const fL = field(t => t !== 0 && t !== 6, 4), fG = field(t => t === 2 || t === 7, 4), fS = field(t => t === 1, 4);
    const fP = field(t => t === 3, 4), fR = field(t => t === 5, 4), fD = field(t => t === 4, 2);
    for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
      const i = py * PW + px, b = base[i];
      if (b === 6) { pt[i] = 6; continue; }
      const nz = sn(px / 7, py / 7, 77) - 0.5, nz2 = sn(px / 2.5, py / 2.5, 78) - 0.5;
      if (fL[i] <= 0.5 + nz * 0.5 + nz2 * 0.15) continue; // the sea
      if (b === 8) { pt[i] = 8; continue; }
      if (fD[i] > 0.5) { pt[i] = 4; continue; }
      let t = 1, best = fS[i];
      const g = fG[i] + nz * 0.4 + nz2 * 0.14; // grass wobbles as it creeps over sand and path
      if (g > best) { t = 2; best = g; }
      if (fP[i] > best) { t = 3; best = fP[i]; }
      if (fR[i] > best) t = 5;
      pt[i] = t;
    }
    // wet sand: a band along the water's edge
    const shore = chamfer(i => (pt[i] === 0 ? 0 : 999), PW, PH);
    for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
      const i = py * PW + px;
      if (pt[i] === 1 && shore[i] < 3 + (sn(px / 5, py / 5, 79) - 0.5) * 2.4) pt[i] = 9;
    }
    // 2. Soft patches (N1), small clumps (N2) and ripples (N3), one value per art pixel.
    const N1 = new Float32Array(PW * PH), N2 = new Float32Array(PW * PH), N3 = new Float32Array(PW * PH);
    for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
      const i = py * PW + px;
      N1[i] = sn(px / 26, py / 26, 101) * 0.6 + sn(px / 9, py / 9, 102) * 0.4;
      N2[i] = sn(px / 2.8, py / 2.8, 103);
      N3[i] = sn(px / 5.5, py / 4.2, 104) * 0.7 + sn(px / 2.2, py / 1.9, 105) * 0.3;
    }
    const bil = (F, ax, ay) => { // a field between its art pixels
      let u = ax - 0.5, v = ay - 0.5;
      u = u < 0 ? 0 : u > PW - 1.001 ? PW - 1.001 : u; v = v < 0 ? 0 : v > PH - 1.001 ? PH - 1.001 : v;
      const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, i = y0 * PW + x0;
      return F[i] + (F[i + 1] - F[i]) * fx + (F[i + PW] - F[i]) * fy + (F[i] - F[i + 1] - F[i + PW] + F[i + PW + 1]) * fx * fy;
    };
    // The type covering the most of a point once its four nearest art pixels are blended (the
    // same rule as smoothUp), and how much of the point is land.
    let COVER = 1;
    const typ = (x, y) => (x < 0 || y < 0 || x >= PW || y >= PH ? 0 : pt[y * PW + x]);
    function pick(x0, y0, fx, fy) {
      const a = typ(x0, y0), b = typ(x0 + 1, y0), c = typ(x0, y0 + 1), e = typ(x0 + 1, y0 + 1);
      const wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wc = (1 - fx) * fy, we = fx * fy;
      COVER = (a ? wa : 0) + (b ? wb : 0) + (c ? wc : 0) + (e ? we : 0);
      if (a === b && a === c && a === e) return a;
      let best = a, bs = wa + (b === a ? wb : 0) + (c === a ? wc : 0) + (e === a ? we : 0), bw = wa, s;
      if (b !== a) { s = wb + (c === b ? wc : 0) + (e === b ? we : 0); if (s > bs || (s === bs && wb > bw)) { best = b; bs = s; bw = wb; } }
      if (c !== a && c !== b) { s = wc + (e === c ? we : 0); if (s > bs || (s === bs && wc > bw)) { best = c; bs = s; bw = wc; } }
      if (e !== a && e !== b && e !== c && (we > bs || (we === bs && we > bw))) best = e;
      return best;
    }
    const typeAt = (ax, ay) => { const u = ax - 0.5, v = ay - 0.5, x0 = Math.floor(u), y0 = Math.floor(v); return pick(x0, y0, u - x0, v - y0); };
    const greenish = t => t === 2 || t === 4 || t === 7;

    // 3. Colour by kind of ground.
    const C = {};
    for (const ch of 'gGvVsStTdDmMlLnbBkw') C[ch] = rgb(COL[ch]);
    const DEEP = [95, 58, 38], RIDGE = [176, 120, 80];
    const col = [0, 0, 0];
    const set = c => { col[0] = c[0]; col[1] = c[1]; col[2] = c[2]; };
    const mix = (c, k) => { if (k <= 0) return; col[0] += (c[0] - col[0]) * k; col[1] += (c[1] - col[1]) * k; col[2] += (c[2] - col[2]) * k; };
    const lum = f => { col[0] *= f; col[1] *= f; col[2] *= f; };
    const tilled = [0, 0, 0];
    function soil(ax, ay, n2, gr) { // each square a soft tilled patch with three rows, lit from above
      const lx = ax % 16, ly = ay % 16, qx = Math.abs(lx - 8) - 3.4, qy = Math.abs(ly - 8) - 3.4;
      const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 3.6; // < 0 inside
      const k = clamp01(0.5 - sd / 0.9);
      if (k > 0) {
        set(C.d);
        const r = clamp01((ly - 1) / 14) * 3, ridge = Math.sin((r - Math.floor(r)) * Math.PI);
        mix(RIDGE, ridge * 0.16); mix(C.D, (1 - ridge) ** 3 * 0.55);
        mix(RIDGE, clamp01(1 - (ly - 1) / 4) * 0.18);
        mix(DEEP, clamp01((ly - 11.5) / 3.5) * 0.3 + clamp01(1 + sd / 1.3) * 0.25);
        tilled[0] = col[0]; tilled[1] = col[1]; tilled[2] = col[2];
      }
      set(C.D); mix(DEEP, 0.35);
      if (k > 0) mix(tilled, k);
      lum(0.95 + n2 * 0.1 + gr * 0.07);
    }
    function ground(t, ax, ay, n1, n2, gr, x, y) {
      if (t === 2 || t === 7) { // grass: lighter and darker patches, tiny blades, a deep lip above sand
        set(C.G);
        mix(C.g, ramp(n1, 0.56, 0.8) * 0.5);
        mix(C.v, (1 - ramp(n1, 0.2, 0.42)) * 0.35);
        lum(0.95 + n2 * 0.1 + gr * 0.05);
        const bh = ih(Math.floor(ax * 1.6), Math.floor(ay / 1.15) * 7 + 3);
        if (bh < 0.07) lum(0.9); else if (bh > 0.95) mix(C.g, 0.4);
        const below = typeAt(ax, ay + 1.25);
        if (!greenish(below)) mix(C.V, 0.6);
        else if (!greenish(typeAt(ax, ay + 2.4))) mix(C.v, 0.35);
      } else if (t === 1) { // sand: pale drifts and tiny grains, shaded under the grass
        set(C.S); mix(C.s, ramp(n1, 0.5, 0.78) * 0.6); lum(0.97 + n2 * 0.06 + gr * 0.05);
        if (ih(x, y) < 0.006) mix(C.T, 0.6);
        if (typeAt(ax, ay - 1.1) === 2) mix(C.t, 0.6);
      } else if (t === 9) { // wet sand
        set(C.t); mix(C.S, 0.22 + n2 * 0.25); lum(0.96 + gr * 0.05);
      } else if (t === 3) { // the sandy paths
        set(C.t); mix(C.S, ramp(n1, 0.45, 0.75) * 0.45); lum(0.95 + n2 * 0.09 + gr * 0.06);
        if (ih(x, y) < 0.01) mix(C.T, 0.6);
        if (typeAt(ax, ay - 1.1) === 2) mix(C.T, 0.75);
      } else if (t === 4) soil(ax, ay, n2, gr);
      else if (t === 5) { // rock, each square a bevelled slab
        set(C.m); mix(C.L, ramp(n2, 0.62, 0.85) * 0.55); mix(C.M, (1 - ramp(n2, 0.15, 0.38)) * 0.45);
        const lx = ax % 16, ly = ay % 16, tl = Math.min(lx, ly), br = Math.max(lx, ly);
        if (tl < 2.2) mix(C.L, (1 - tl / 2.2) * 0.55);
        if (br > 13.8) mix(C.M, (br - 13.8) / 2.2 * 0.6);
        lum(0.97 + gr * 0.06);
      } else if (t === 6 || t === 8) { // the dock runs north to south, the porch east to west
        const along = t === 6 ? ay : ax, across = t === 6 ? ax : ay, p4 = across % 4, plank = Math.floor(across / 4);
        set(C.B); lum(0.92 + sn(plank * 5.3 + p4 * 0.4, along / 7, 55) * 0.16 + gr * 0.05);
        if (p4 < 0.6) set(C.n); else if (p4 < 1.3) mix(C.b, 0.7);
        const la = along % 16, lc = across % 4;
        const nail = t === 6 ? Math.min((la - 2.5) ** 2, (la - 13.5) ** 2) + (lc - 2.5) ** 2 : Math.min((la - 3.5) ** 2, (la - 12.5) ** 2) + (lc - 2.5) ** 2;
        if (nail < 0.22) set(t === 6 ? C.k : C.n);
      }
    }
    const LW = PW * K, LH = PH * K, land = mk(LW, LH), lg = land.getContext('2d'), lid = lg.createImageData(LW, LH), LD = lid.data;
    const X0 = new Int32Array(LW), FX = new Float32Array(LW);
    for (let x = 0; x < LW; x++) { const u = (x + 0.5) / K - 0.5, x0 = Math.floor(u); X0[x] = x0; FX[x] = u - x0; }
    for (let y = 0; y < LH; y++) {
      const v = (y + 0.5) / K - 0.5, y0 = Math.floor(v), fy = v - y0, ay = (y + 0.5) / K;
      for (let x = 0; x < LW; x++) {
        const t = pick(X0[x], y0, FX[x], fy), o = (y * LW + x) * 4;
        if (t === 0) continue;
        const alpha = clamp01((COVER - 0.25) / 0.45), ax = (x + 0.5) / K;
        ground(t, ax, ay, bil(N1, ax, ay), bil(N2, ax, ay), ih(x, y) - 0.5, x, y);
        LD[o] = col[0]; LD[o + 1] = col[1]; LD[o + 2] = col[2]; LD[o + 3] = alpha * 255;
      }
    }
    lg.putImageData(lid, 0, 0);
    land.k = K;
    // Beds dug later (the bigger garden): the same soil, on its own canvas with soft edges.
    const patches = (opt.patches || []).map(p => {
      const w = p.w * TS * K, h = p.h * TS * K, cv = mk(w, h), g = cv.getContext('2d'), id = g.createImageData(w, h), d = id.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const ax = p.x * TS + (x + 0.5) / K, ay = p.y * TS + (y + 0.5) / K, o = (y * w + x) * 4;
        soil(ax, ay, bil(N2, ax, ay), ih(x, y) - 0.5);
        const qx = Math.abs((x + 0.5) / K - w / K / 2) - (w / K / 2 - 3), qy = Math.abs((y + 0.5) / K - h / K / 2) - (h / K / 2 - 3);
        const e = 3 - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0); // rounded corners
        d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = clamp01(e / 0.7) * 255;
      }
      g.putImageData(id, 0, 0);
      return withHi(mk(p.w * TS, p.h * TS), cv, K);
    });

    // 4. The sea: deeper and bluer the further from the shore, with a breathing line of foam.
    const dist = chamfer(i => (pt[i] !== 0 && pt[i] !== 6 ? 0 : 999), PW, PH);
    const FOAM = [255, 255, 255], RING = [200, 243, 238], LIGHT = rgb('#c6f2ec');
    const water = [];
    const WW = PW * KW, WH = PH * KW;
    for (let f = 0; f < 2; f++) { // two frames: the game fades between them, so the sea shimmers
      const wc = mk(WW, WH), wg = wc.getContext('2d'), wd = wg.createImageData(WW, WH), D = wd.data;
      const ph = f * Math.PI, ox = f * 29, oy = f * 13;
      for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
        const ax = (x + 0.5) / KW, ay = (y + 0.5) / KW, d = bil(dist, ax, ay), o = (y * WW + x) * 4;
        let s = 0;
        while (s < WATER.length - 2 && d > WATER[s + 1][0]) s++;
        const [d0, c0] = WATER[s], [d1, c1] = WATER[s + 1], k = clamp01((d - d0) / (d1 - d0));
        col[0] = c0[0] + (c1[0] - c0[0]) * k; col[1] = c0[1] + (c1[1] - c0[1]) * k; col[2] = c0[2] + (c1[2] - c0[2]) * k;
        lum(0.975 + (bil(N1, ax, ay) - 0.5) * 0.09 + (bil(N3, (ax + ox) % PW, (ay + oy) % PH) - 0.5) * 0.035); // soft patches
        const fe = 1.3 + Math.sin(ph + ax * 0.21 + ay * 0.13) * 0.8; // the foam line breathes along the shore
        if (d < fe + 5) mix(LIGHT, clamp01((fe + 5 - d) / 4.2) * 0.22); // shallows catching the light
        if (d < fe + 0.8) mix(FOAM, clamp01((fe + 0.8 - d) / 0.8));
        const ring = Math.abs(d - (fe + 2.8));
        if (ring < 0.6) mix(RING, (1 - ring / 0.6) * 0.5);
        D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255;
      }
      wg.putImageData(wd, 0, 0);
      wc.k = KW;
      water.push(wc);
    }

    // 5. Decorations, in art pixels: drawn each frame on top of the ground.
    const deco = [];
    for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
      const t = at(tx, ty), x = tx * 16, y = ty * 16, h = hash(tx, ty, 5);
      if (t === 7) deco.push({ k: 'stone', x: x + 8 + (hash(tx, ty, 6) - 0.5) * 2.5, y: y + 9 + (hash(tx, ty, 7) - 0.5) * 2.5, v: Math.floor(hash(tx, ty, 15) * 3) });
      if (t === 2) {
        const meadow = opt.meadow && opt.meadow(tx, ty);
        if (h < (meadow ? 0.5 : 0.16)) deco.push({ k: 'flower', x: x + 2.5 + hash(tx, ty, 8) * 11, y: y + 4 + hash(tx, ty, 9) * 11, v: Math.floor(hash(tx, ty, 10) * 6) });
        else if (h < 0.5) deco.push({ k: 'tuft', x: x + 3 + hash(tx, ty, 11) * 10, y: y + 5 + hash(tx, ty, 12) * 10, v: Math.floor(hash(tx, ty, 16) * 2) });
        if (hash(tx, ty, 17) < 0.3) deco.push({ k: 'tuft', x: x + 3 + hash(tx, ty, 18) * 10, y: y + 5 + hash(tx, ty, 19) * 10, v: Math.floor(hash(tx, ty, 20) * 2) });
      }
      if (t === 1 && h < 0.07) deco.push({ k: 'pebble', x: x + 4 + hash(tx, ty, 13) * 8, y: y + 4 + hash(tx, ty, 14) * 8, v: 0 });
      if (t === 3 && h < 0.35) deco.push({ k: 'pebble', x: x + 3 + hash(tx, ty, 13) * 10, y: y + 3 + hash(tx, ty, 14) * 10, v: 1 });
    }
    deco.sort((a, b) => a.y - b.y);
    return { land, water, deco, patches };
  }

  // The little things on the ground, drawn smooth (8 smooth pixels per art pixel).
  // Each comes with ox, oy: the point it stands on, from its top-left.
  function decoArt() {
    const k = 8, out = { flower: [], tuft: [], stone: [], pebble: [] };
    const make = (w, h, ox, oy, paint) => {
      const hi = mk(w * k, h * k), g = hi.getContext('2d');
      g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round';
      paint(g);
      const lo = withHi(mk(w, h), hi, k);
      lo.ox = ox; lo.oy = oy;
      return lo;
    };
    const css = c => `rgb(${c.map(Math.round).join(',')})`;
    for (const fc of ['P', 'w', 'p', 'y', 'P', 'a']) out.flower.push(make(7, 8, 3.5, 7.6, g => {
      g.strokeStyle = COL.v; g.lineWidth = 0.7; g.beginPath(); g.moveTo(3.5, 7.4); g.quadraticCurveTo(3.1, 5.6, 3.5, 3.6); g.stroke();
      g.fillStyle = COL.G; g.beginPath(); g.ellipse(4.5, 6.3, 1, 0.45, -0.5, 0, 7); g.fill();
      const c = rgb(COL[fc]);
      g.fillStyle = COL[fc]; g.strokeStyle = css(edgeOf(c)); g.lineWidth = 0.35;
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.arc(3.5 + Math.cos(a) * 1.15, 3 + Math.sin(a) * 1.05, 1.02, 0, 7); g.stroke(); g.fill(); }
      g.fillStyle = fc === 'y' ? COL.o : COL.y; g.beginPath(); g.arc(3.5, 3, 0.75, 0, 7); g.fill();
    }));
    for (let v = 0; v < 2; v++) out.tuft.push(make(7, 6, 3.5, 5.6, g => {
      const blades = v ? [[1, 1.6], [3.4, 0.2], [5.6, 1.2], [2.3, 2.6]] : [[0.8, 2], [2.6, 0.5], [4.5, 0.4], [6.1, 2.2]];
      for (const [tx, ty] of blades) {
        const gr = g.createLinearGradient(0, 5.6, 0, ty);
        gr.addColorStop(0, COL.V); gr.addColorStop(1, COL.g);
        g.fillStyle = gr; g.beginPath(); g.moveTo(3.5 - 0.7, 5.6); g.quadraticCurveTo((3.5 + tx) / 2 - 0.4, (5.6 + ty) / 2, tx, ty);
        g.quadraticCurveTo((3.5 + tx) / 2 + 0.4, (5.6 + ty) / 2, 3.5 + 0.7, 5.6); g.closePath(); g.fill();
      }
    }));
    for (let v = 0; v < 3; v++) out.stone.push(make(13, 10, 6.5, 5, g => {
      const rx = 4.8 + v * 0.35, ry = 3.3 - v * 0.15;
      g.fillStyle = 'rgba(58,34,48,0.22)'; g.beginPath(); g.ellipse(6.6, 5.9, rx + 0.4, ry + 0.2, 0, 0, 7); g.fill();
      g.fillStyle = COL.L; g.beginPath(); g.ellipse(6.5, 5.1, rx, ry, v * 0.12 - 0.1, 0, 7); g.fill();
      g.fillStyle = COL.l; g.beginPath(); g.ellipse(6.4, 4.6, rx - 0.6, ry - 0.7, v * 0.12 - 0.1, 0, 7); g.fill();
      g.strokeStyle = css(edgeOf(rgb(COL.L))); g.lineWidth = 0.6; g.beginPath(); g.ellipse(6.5, 5.1, rx, ry, v * 0.12 - 0.1, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(4.6, 3.6, 1.3, 0.55, -0.3, 0, 7); g.fill();
    }));
    for (let v = 0; v < 2; v++) out.pebble.push(make(4, 3, 2, 2.2, g => {
      g.fillStyle = 'rgba(58,34,48,0.2)'; g.beginPath(); g.ellipse(2.1, 1.9, 1.3, 0.7, 0, 0, 7); g.fill();
      g.fillStyle = v ? COL.T : COL.L; g.beginPath(); g.ellipse(2, 1.5, 1.15, 0.8, 0, 0, 7); g.fill();
      g.fillStyle = v ? COL.S : COL.l; g.beginPath(); g.ellipse(1.7, 1.2, 0.55, 0.32, 0, 0, 7); g.fill();
    }));
    return out;
  }

  // The cottage floor and walls (12 x 9 tiles).
  function paintInterior(fancy) {
    const PW = 12 * 16, PH = 9 * 16, cv = mk(PW, PH), g = cv.getContext('2d');
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      let c;
      if (y < 36) { // wallpaper
        const stripe = (x % 12) < 6;
        c = fancy ? (stripe ? 'p' : 'c') : (stripe ? 'c' : 'C');
        if (fancy && x % 12 === 9 && y % 10 === 4) c = 'r';
        if (y > 31) c = 'B';
        if (y === 31 || y === 35) c = 'n';
      } else {
        const row = Math.floor((y - 36) / 6), off = (row % 2) * 13;
        c = (y - 36) % 6 === 5 ? 'n' : ((x + off) % 26 === 0 ? 'n' : ((y - 36) % 6 === 0 ? 'b' : 'B'));
        if (hash(x >> 2, y, 21) < 0.04) c = 'n';
      }
      P(g, x, y, c);
    }
    R(g, 0, 0, PW, 3, 'n'); R(g, 0, 0, 4, PH, 'n'); R(g, PW - 4, 0, 4, PH, 'n'); R(g, 0, PH - 4, PW, 4, 'n');
    R(g, 88, PH - 4, 16, 4, 'K'); R(g, 90, PH - 8, 12, 4, 'P'); R(g, 91, PH - 7, 10, 2, 'p'); // the doormat by the door
    cv.art = true;
    return cv;
  }

  return {
    sprite, flip, outlined, hash, mk, R, P, heartPath,
    farmer, HAIR_STYLES, HAIR_NAMES, HAIR_COLORS, SKINS,
    dany, khaleesi, cat, bunny, BUNNY_COATS, neighbour,
    CROPS, ICONS, PACKET_COLORS,
    tree, bush, rock, cottage, smallHouse, lighthouse, stall, hutch, doghouse, boat, crate, board, fence,
    lantern, bench, swing, umbrella, mound, driftwood, sandBunny, lilypad,
    bed, cushion, table, wallWindow, picture, dresser, plant, lamp, rug,
    lightDisc, glowDisc, softShadow, paintGround, paintInterior, decoArt,
    sn, edgeOf, HK, hiOf, hiFor, withHi, prepare,
  };
})();
