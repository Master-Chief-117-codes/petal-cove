// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does a pink, bunny-filled island farm with her own pets feel cozy and personal enough that she wants to play "just one more day"?
// Date: 2026-12-10
// The lettering: a soft, rounded font the computer already has (nothing is downloaded), drawn
// sharp at screen resolution. Sizes and places are in art pixels; y is the top of the capitals,
// as it was for the old pixel font, so every screen lays out the same.
'use strict';

const PF = (() => {
  // Safari and macOS: SF Rounded. Chrome on a Mac: Hiragino's rounded face. Elsewhere: the next one there.
  const FACE = '"ui-rounded", "SF Pro Rounded", "Hiragino Maru Gothic ProN", "Arial Rounded MT Bold", "Nunito", "Quicksand", "Varela Round", system-ui, -apple-system, "Segoe UI", sans-serif';
  const BIG_FACE = '"ui-rounded", "SF Pro Rounded", "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", "Nunito", system-ui, -apple-system, "Segoe UI", sans-serif';
  const SIZE = 8.6;   // the letters' size in art pixels
  const BASE = 7;     // the baseline sits this far below y
  const LINE = 10;    // line height in pixels
  const HEIGHT = 9;   // capitals plus descenders
  const FONT = `600 ${SIZE}px ${FACE}`;
  const mc = document.createElement('canvas').getContext('2d'); // measures at 100px, for even widths
  const MFONT = `600 100px ${FACE}`, MBIG = `800 100px ${BIG_FACE}`;

  const widths = new Map();
  function width(str) {
    str = String(str);
    let w = widths.get(str);
    if (w === undefined) {
      mc.font = MFONT;
      w = mc.measureText(str).width * SIZE / 100;
      if (widths.size > 3000) widths.clear();
      widths.set(str, w);
    }
    return w;
  }

  // Draws str with its top-left (or top-centre / top-right) at x, y. opts: align, shadow colour,
  // outline colour (a soft round edge all the way round, for words over the island).
  function draw(ctx, str, x, y, color, opts = {}) {
    str = String(str);
    if (!str) return 0;
    const w = width(str);
    let x0 = x;
    if (opts.align === 'center') x0 = x - w / 2;
    else if (opts.align === 'right') x0 = x - w;
    const by = y + BASE;
    ctx.font = FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if (opts.shadow) { ctx.fillStyle = opts.shadow; ctx.fillText(str, x0 + 0.5, by + 0.7); }
    if (opts.outline) { ctx.lineJoin = 'round'; ctx.miterLimit = 2; ctx.strokeStyle = opts.outline; ctx.lineWidth = 2.3; ctx.strokeText(str, x0, by); }
    ctx.fillStyle = color; ctx.fillText(str, x0, by);
    return w;
  }

  // Splits text into lines no wider than maxW; '\n' starts a new line.
  function wrap(str, maxW) {
    const out = [];
    for (const para of String(str).split('\n')) {
      if (!para) { out.push(''); continue; }
      let line = '';
      for (const word of para.split(' ')) {
        const tryLine = line ? line + ' ' + word : word;
        if (width(tryLine) <= maxW || !line) line = tryLine;
        else { out.push(line); line = word; }
      }
      out.push(line);
    }
    return out;
  }

  function lighten(hex, k) {
    const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v + (255 - v) * k));
    return `rgb(${c.join(',')})`;
  }
  // Big rounded title letters, about 7 x scale pixels tall: a thick soft outline, a deeper shade
  // just below, and a fill that brightens toward the top. Returns the width.
  function drawBig(ctx, str, cx, y, scale, fill, shade, outline) {
    const size = SIZE * scale * 1.1;
    mc.font = MBIG;
    const w = mc.measureText(str).width * size / 100, x0 = cx - w / 2, by = y + size * 0.74;
    ctx.save();
    ctx.font = `800 ${size}px ${BIG_FACE}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    ctx.shadowColor = 'rgba(58,34,48,0.35)'; ctx.shadowBlur = 2.2 * scale * PXS; ctx.shadowOffsetY = 1.1 * scale * PXS;
    ctx.strokeStyle = outline; ctx.lineWidth = size * 0.2; ctx.strokeText(str, x0, by + size * 0.035);
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.fillStyle = shade; ctx.fillText(str, x0, by + size * 0.07);
    const gr = ctx.createLinearGradient(0, by - size * 0.72, 0, by);
    gr.addColorStop(0, lighten(fill, 0.4)); gr.addColorStop(0.55, fill); gr.addColorStop(1, fill);
    ctx.fillStyle = gr; ctx.fillText(str, x0, by);
    ctx.restore();
    return w;
  }

  function bigWidth(str, scale) { mc.font = MBIG; return mc.measureText(String(str)).width * SIZE * scale * 1.1 / 100; } // drawBig's width
  return { width, draw, wrap, drawBig, bigWidth, LINE, HEIGHT };
})();
