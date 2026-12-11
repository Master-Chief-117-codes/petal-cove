// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does a pink, bunny-filled island farm with her own pets feel cozy and personal enough that she wants to play "just one more day"?
// Date: 2026-12-10
// Drawing the island and the cottage: the painted ground over a shimmering sea, flowers and grass
// that sway, the crops, everyone sorted by depth, drifting petals and cloud shadows, the light of
// the hour, the lanterns and the lighthouse beam at night. Positions are never rounded: the view
// glides, and every picture is drawn by its smooth twin (art.js, index.html).
'use strict';

const cam = { x: 0, y: 0 };     // the top-left of the view, in world pixels (inside: minus the room's place)
const petals = [];              // pink petals drifting past: looks only
let petalT = 0, lastCam = null, lightCv = null, lightG = null, arrowDown = null;
const frameLights = [];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---- The light of the hour: the whole view is multiplied by this colour -----------------------
const TINTS = [[0, '#5a63a8'], [5, '#5a63a8'], [6, '#ffd6cc'], [7.5, '#ffffff'], [16, '#ffffff'], [17.5, '#ffe0bd'],
  [18.6, '#f6aeb0'], [19.6, '#a096d4'], [20.8, '#5c65aa'], [24, '#5a63a8']];
const TINT_RGB = TINTS.map(([h, c]) => { const n = parseInt(c.slice(1), 16); return [h, [(n >> 16) & 255, (n >> 8) & 255, n & 255]]; });
function tintAt(h) {
  h = ((h % 24) + 24) % 24;
  for (let i = 0; i < TINT_RGB.length - 1; i++) {
    const [h0, a] = TINT_RGB[i], [h1, b] = TINT_RGB[i + 1];
    if (h >= h0 && h <= h1) { const k = (h - h0) / (h1 - h0 || 1); return [0, 1, 2].map(j => Math.round(a[j] + (b[j] - a[j]) * k)); }
  }
  return [255, 255, 255];
}
const nightOf = rgb => clamp(((1 - (rgb[0] + rgb[1] + rgb[2]) / 765) - 0.06) / 0.4, 0, 1);

// Tints the view, cuts warm pools of light out of the dark, then adds their glow. vig: how much the
// edges of the view fall softly darker, like a photo (done in the same pass, so it costs nothing).
function drawLighting(rgb, lights, extra, clip, vig = 0) {
  if (rgb[0] + rgb[1] + rgb[2] >= 762 && vig <= 0) return;
  if (clip) { ctx.save(); ctx.beginPath(); ctx.rect(clip[0], clip[1], clip[2], clip[3]); ctx.clip(); }
  if (!lightCv || lightCv.width !== W || lightCv.height !== H) { lightCv = ART.mk(W, H); lightG = lightCv.getContext('2d'); }
  const g = lightG, nk = nightOf(rgb);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`; g.fillRect(0, 0, W, H);
  if (nk > 0) {
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = nk;
    for (const l of lights) {
      const d = SPR.lightDisc[l.r], x = l.x - cam.x - l.r, y = l.y - cam.y - l.r;
      if (d && x < W && y < H && x > -2 * l.r - 1 && y > -2 * l.r - 1) g.drawImage(d, x, y);
    }
    if (extra) extra(g, nk, 'cut');
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  if (vig > 0) {
    const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.hypot(W, H) * 0.58);
    gr.addColorStop(0, 'rgba(46,24,56,0)'); gr.addColorStop(1, `rgba(46,24,56,${vig})`);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(lightCv, 0, 0);
  if (nk > 0) {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = nk * 0.75;
    for (const l of lights) {
      const d = SPR.glow[l.r], x = l.x - cam.x - l.r, y = l.y - cam.y - l.r;
      if (d && x < W && y < H && x > -2 * l.r - 1 && y > -2 * l.r - 1) ctx.drawImage(d, x, y);
    }
    ctx.globalAlpha = 1;
    if (extra) extra(ctx, nk, 'glow');
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  if (clip) ctx.restore();
}
function beam(g, nk, pass) { // the lighthouse lamp sweeping the island: Hazel saying goodnight
  const a = vt * Math.PI * 2 / tune.beam_seconds, lx = PLACE.lamp.x - cam.x, ly = PLACE.lamp.y - cam.y, L = 700;
  g.globalAlpha = pass === 'cut' ? nk * 0.55 : nk * 0.12;
  g.fillStyle = pass === 'cut' ? '#000' : '#ffe6a8';
  g.beginPath(); g.moveTo(lx, ly);
  g.lineTo(lx + Math.cos(a - 0.11) * L, ly + Math.sin(a - 0.11) * L * 0.7);
  g.lineTo(lx + Math.cos(a + 0.11) * L, ly + Math.sin(a + 0.11) * L * 0.7);
  g.closePath(); g.fill(); g.globalAlpha = 1;
}

// ---- Petals ---------------------------------------------------------------------------------
function updatePetals(dt) {
  petalT += dt * tune.petal_rate;
  while (petalT >= 1) {
    petalT -= 1;
    petals.push({ x: vrand() * (W + 60), y: -4 - vrand() * 10, vx: -10 - vrand() * 10, vy: 10 + vrand() * 9, ph: vrand() * 6.3, k: Math.floor(vrand() * 3) });
  }
  for (let i = petals.length - 1; i >= 0; i--) {
    const q = petals[i];
    q.ph += dt * 2.2; q.x += (q.vx + Math.sin(q.ph) * 9) * dt; q.y += q.vy * dt;
    if (q.y > H + 8 || q.x < -12) petals.splice(i, 1);
  }
}
function drawPetals() { // each petal tumbles as it drifts
  if (lastCam) { const dx = cam.x - lastCam.x, dy = cam.y - lastCam.y; if (Math.abs(dx) + Math.abs(dy) < 60) for (const q of petals) { q.x -= dx; q.y -= dy; } }
  lastCam = { x: cam.x, y: cam.y };
  const img = [SPR.icon.petalA, SPR.icon.petalB, SPR.icon.petalC];
  for (const q of petals) {
    const a = Math.sin(q.ph * 0.8) * 1.2, c = Math.cos(a), s = Math.sin(a), im = img[q.k];
    ctx.setTransform(PXS * c, PXS * s, -PXS * s * Math.abs(Math.cos(q.ph)), PXS * c, q.x * PXS, q.y * PXS);
    ctx.drawImage(im, -im.width / 2, -im.height / 2);
  }
  ctx.setTransform(PXS, 0, 0, PXS, 0, 0);
}

// ---- Who looks like what right now ---------------------------------------------------------------
const WALK4 = [1, 0, 2, 0];
function farmerImg(p) { return SPR.farmer[p.dir][p.moving ? WALK4[Math.floor(p.walk) % 4] : 0]; }
function danyImg(d) {
  const S = state.scarf ? SPR.danyScarf : SPR.dany;
  if (d.mode === 'cushion') return S.sleep;
  if (d.mode === 'spin') return [S.sitR, S.front, S.sitL, S.front][Math.floor(vt * 10) % 4];
  if (d.mode === 'follow') return S[d.dir][WALK4[Math.floor(d.walk) % 4]];
  return d.dir === 'left' ? S.sitL : S.sitR;
}
function khalImg(k) {
  const S = SPR.khal;
  if (k.mode === 'nap' || k.mode === 'rest') return k.dir === 'left' ? S.lieL : S.lieR;
  if (k.moving) return S[k.dir][WALK4[Math.floor(k.walk) % 4]];
  return S[k.dir][0];
}
function pushSock(list, d, img) { // the sock Dany stole: in her mouth, or beside her on the cushion
  if (!life.sock || life.sock.with !== 'dany') return;
  const S = state.scarf ? SPR.danyScarf : SPR.dany;
  let x = d.x + 7, y = d.y - 1, s = SPR.sock;
  if (d.mode === 'cushion') x = d.x + 9;
  else if (img === S.front) x = d.x;
  else if (img === S.sitL || S.left.includes(img)) { x = d.x - 7; s = SPR.sockL; }
  pushImg(list, s, x, y, d.y + 0.1);
}
function catImg(c) {
  const S = SPR[c.spr], L = c.dir === 'left';
  if (c.pose === 'walk') return S[c.dir][Math.floor(c.walk) % 2];
  if (c.pose === 'sit') return S.sit;
  if (c.pose === 'sleep') return L ? S.sleepL : S.sleepR;
  return L ? S.loafL : S.loafR;
}
function bunnyImg(b) {
  const S = SPR.bunnies[b.coat], R = b.dir >= 0;
  if (b.moving || b.mode === 'hop' || b.mode === 'flee') return Math.floor(b.anim * 8) % 2 ? (R ? S.hopR : S.hopL) : (R ? S.sitR : S.sitL);
  if (b.mode === 'nibble') return Math.floor(b.anim * 3) % 2 ? (R ? S.nibR : S.nibL) : (R ? S.sitR : S.sitL);
  return R ? S.sitR : S.sitL;
}
function cropImg(pl) {
  const days = growDays(pl.crop);
  if (pl.g >= days) return SPR.crop[pl.crop][1];
  if (pl.g >= Math.max(1, Math.ceil(days * 0.6))) return SPR.crop[pl.crop][0];
  return pl.g >= 1 ? SPR.crop.sprout : SPR.crop.seed;
}

// ---- Putting things on screen ------------------------------------------------------------------
// (x, y) is the point the thing stands on, in world pixels; by default the bottom middle of its picture.
// sway: how far its top leans in the breeze (trees 1, bushes less).
function pushImg(list, img, x, y, sortY, ox, oy, sway) {
  const sx = x - (ox === undefined ? img.width >> 1 : ox) - cam.x;
  const sy = y - (oy === undefined ? img.height - 1 : oy) - cam.y;
  if (sx > W || sy > H || sx + img.width < 0 || sy + img.height < 0) return;
  list.push({ y: sortY, img, sx, sy, sway: sway || 0, wx: x, bx: x - cam.x, by: y - cam.y });
}
function drawList(list) {
  list.sort((a, b) => a.y - b.y);
  for (const d of list) {
    if (!d.sway) { ctx.drawImage(d.img, d.sx, d.sy); continue; }
    const k = Math.sin(vt * 1.25 + d.wx * 0.045) * 0.02 * d.sway * tune.sway; // a lean about the point it stands on
    ctx.setTransform(PXS, 0, k * PXS, PXS, d.bx * PXS, d.by * PXS);
    ctx.drawImage(d.img, d.sx - d.bx, d.sy - d.by);
    ctx.setTransform(PXS, 0, 0, PXS, 0, 0);
  }
}
function shadow(kind, x, y) { const s = SPR.shadow[kind]; ctx.drawImage(s, x - s.width / 2 - cam.x, y - s.height / 2 - cam.y); }

function drawParticles(area, top) {
  for (const q of parts) {
    if (q.area !== area || q.delay > 0) continue;
    const isTop = q.kind === 'heart' || q.kind === 'text';
    if (isTop !== top) continue;
    const x = q.x - cam.x, y = q.y - cam.y;
    ctx.globalAlpha = q.t > q.life * 0.65 ? clamp(1 - (q.t - q.life * 0.65) / (q.life * 0.35), 0, 1) : 1; // fade out, never flicker
    if (q.kind === 'heart') { const s = 1 + Math.max(0, 0.3 - q.t) * 1.4, im = SPR.icon.heart; ctx.drawImage(im, x - im.width * s / 2, y - im.height * s / 2, im.width * s, im.height * s); }
    else if (q.kind === 'text') PF.draw(ctx, q.text, x, y - 4, q.color, { align: 'center', outline: '#fff3df' });
    else if (q.kind === 'item') { const im = SPR.icon[q.item]; ctx.drawImage(im, x - im.width / 2, y - im.height / 2); }
    else if (q.kind === 'drop') { ctx.fillStyle = '#c4f1ec'; ctx.beginPath(); ctx.ellipse(x + 0.5, y + 1, 0.65, 1.05, 0, 0, 7); ctx.fill(); }
    else if (q.kind === 'dirt') { ctx.fillStyle = COL.n; ctx.beginPath(); ctx.arc(x + 0.5, y + 0.5, 0.7, 0, 7); ctx.fill(); }
    else if (q.kind === 'z') PF.draw(ctx, 'z', x, y, '#e9dcff', { outline: COL.K });
    else if (q.kind === 'dizzy') for (let i = 0; i < 3; i++) { const a = q.t * 7 + i * 2.1; star(x + Math.cos(a) * 5, y + Math.sin(a) * 1.8, 1.7); }
  }
  ctx.globalAlpha = 1;
}
function star(x, y, r) { // a little five-pointed star: Sesame seeing stars
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = '#ffe27a'; ctx.fill();
  ctx.strokeStyle = 'rgba(150,90,40,0.7)'; ctx.lineWidth = 0.35; ctx.stroke();
}
function drawPetBubbles() { // Carti asking for a pat; Sesame hoping for another bite
  for (const c of life.cats) {
    const icon = c.mood === 'ask' ? SPR.icon.heart : c.begT > 0 && c.lastFood ? SPR.icon[c.lastFood] : null;
    if (!icon || c.area !== state.area) continue;
    const x = c.x - cam.x, y = c.y - cam.y - 17 + Math.sin(vt * 3) * 0.8, w = icon.width + 5, h = icon.height + 4;
    ctx.save();
    ctx.shadowColor = 'rgba(58,34,48,0.28)'; ctx.shadowBlur = 2 * PXS; ctx.shadowOffsetY = 0.6 * PXS;
    ctx.fillStyle = '#fffaf2'; rrect(x - w / 2, y - h, w, h, 3.5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 1.8, y - 0.4); ctx.lineTo(x, y + 2.3); ctx.lineTo(x + 1.8, y - 0.4); ctx.fill();
    ctx.restore();
    ctx.drawImage(icon, x - icon.width / 2, y - h + 2);
  }
}
function targetBrackets(tt) { // four soft corners around the square Space will act on, breathing in and out
  const b = (Math.sin(vt * 5) + 1) * 0.55, x = tt.x * TS - cam.x - b, y = tt.y * TS - cam.y - b, s = 16 + b * 2, L = 4.2, r = 1.6;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + s, y, -1, 1], [x, y + s, 1, -1], [x + s, y + s, -1, -1]]) {
    ctx.moveTo(cx, cy + dy * L); ctx.lineTo(cx, cy + dy * r); ctx.quadraticCurveTo(cx, cy, cx + dx * r, cy); ctx.lineTo(cx + dx * L, cy);
  }
  ctx.strokeStyle = 'rgba(58,34,48,0.5)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
}
function tutorialArrow(area) {
  const t = scene === 'play' && !ui ? tutorialNow() : null, at = t && t.at && t.at();
  if (!at || at.area !== area) return;
  if (!arrowDown) arrowDown = ART.sprite(['rrrrrrr', 'rPPPPPr', '.rPPPr.', '..rPr..', '...r...']);
  const bob = Math.abs(Math.sin(vt * 4)) * 3;
  ctx.drawImage(arrowDown, at.x - cam.x - 4.5, at.y - cam.y - 12 - bob);
}

function boatPos() { // Captain Pip's boat sails in before five and stays until you sleep
  const h = hour(), b = tune.boat_hour;
  if (h < b - 0.5) return null;
  const k = clamp((h - (b - 0.5)) / 0.5, 0, 1), e = 1 - (1 - k) * (1 - k);
  return { x: 546 + (1 - e) * 240, y: 498 + Math.sin(vt * 1.6) };
}

// ---- The ground and the sea --------------------------------------------------------------------
function drawGround() {
  const wa = WORLD.water[0], kw = wa.k, L = WORLD.land, k = L.k;
  ctx.drawImage(wa, cam.x * kw, cam.y * kw, W * kw, H * kw, 0, 0, W, H);
  ctx.globalAlpha = 0.5 + 0.5 * Math.sin(vt * 1.1); // the two seas fade into each other: a slow shimmer
  ctx.drawImage(WORLD.water[1], cam.x * kw, cam.y * kw, W * kw, H * kw, 0, 0, W, H);
  ctx.globalAlpha = 1;
  drawGlints();
  ctx.drawImage(L, cam.x * k, cam.y * k, W * k, H * k, 0, 0, W, H);
}
const openSea = (x, y) => { // well away from any shore
  const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
  return tileAt(tx, ty) === SEA && tileAt(tx - 1, ty) === SEA && tileAt(tx + 1, ty) === SEA && tileAt(tx, ty - 1) === SEA && tileAt(tx, ty + 1) === SEA;
};
function drawGlints() { // little waves rolling by, and sun sparkles winking on the open water
  const day = 1 - nightOf(tintAt(hour())) * 0.7, ws = 30;
  ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.lineWidth = 0.9;
  for (let gy = Math.floor(cam.y / ws); gy <= Math.floor((cam.y + H) / ws) + 1; gy++) for (let gx = Math.floor(cam.x / ws) - 1; gx <= Math.floor((cam.x + W) / ws) + 1; gx++) {
    const h = ART.hash(gx, gy, 94);
    if (h > 0.55) continue;
    const per = 4.5 + h * 3, t = (vt / per + ART.hash(gx, gy, 95)) % 1; // each wave swells, drifts a little and fades
    const px = (gx + ART.hash(gx, gy, 96)) * ws + t * 6, py = (gy + ART.hash(gx, gy, 97)) * ws;
    if (!openSea(px, py)) continue;
    const a = Math.sin(t * Math.PI), x = px - cam.x, y = py - cam.y, L = 3 + a * 2.5;
    ctx.globalAlpha = a * 0.45 * day;
    ctx.beginPath(); ctx.moveTo(x - L, y + 0.6); ctx.quadraticCurveTo(x, y - 1.6 * a, x + L, y + 0.6); ctx.stroke();
  }
  const cs = 22, gx0 = Math.floor(cam.x / cs), gy0 = Math.floor(cam.y / cs);
  ctx.fillStyle = '#ffffff';
  for (let gy = gy0; gy <= gy0 + Math.ceil(H / cs) + 1; gy++) for (let gx = gx0; gx <= gx0 + Math.ceil(W / cs) + 1; gx++) {
    const h = ART.hash(gx, gy, 91);
    if (h > 0.4) continue;
    const px = (gx + ART.hash(gx, gy, 92)) * cs, py = (gy + ART.hash(gx, gy, 93)) * cs;
    if (!openSea(px, py)) continue;
    const tw = Math.sin(vt * (1.4 + h * 2.4) + h * 40);
    if (tw < 0.55) continue;
    const a = (tw - 0.55) / 0.45, x = px - cam.x, y = py - cam.y, r = 0.7 + a * 0.9;
    ctx.globalAlpha = a * 0.9 * day;
    ctx.beginPath(); ctx.moveTo(x - r * 2, y); ctx.lineTo(x, y - r * 0.35); ctx.lineTo(x + r * 2, y); ctx.lineTo(x, y + r * 0.35); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y - r * 1.1); ctx.lineTo(x + r * 0.3, y); ctx.lineTo(x, y + r * 1.1); ctx.lineTo(x - r * 0.3, y); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawDeco() { // flowers and tufts nod in the breeze; stones and pebbles sit still
  const D = SPR.deco, sw = tune.sway;
  let turned = false;
  for (const d of WORLD.deco) {
    const x = d.x - cam.x, y = d.y - cam.y;
    if (x < -8 || x > W + 8 || y < -10 || y > H + 10) continue;
    const img = D[d.k][d.v];
    if (sw > 0 && (d.k === 'flower' || d.k === 'tuft')) {
      const a = Math.sin(vt * 1.7 + d.x * 0.13 + d.y * 0.07) * 0.1 * sw, c = Math.cos(a), s = Math.sin(a);
      ctx.setTransform(PXS * c, PXS * s, -PXS * s, PXS * c, x * PXS, y * PXS);
      ctx.drawImage(img, -img.ox, -img.oy);
      turned = true;
    } else {
      if (turned) { ctx.setTransform(PXS, 0, 0, PXS, 0, 0); turned = false; }
      ctx.drawImage(img, x - img.ox, y - img.oy);
    }
  }
  ctx.setTransform(PXS, 0, 0, PXS, 0, 0);
}
function drawCloudShadows(rgb) { // big soft shadows of clouds drifting over the island by day
  const a = tune.cloud_shadows * (1 - nightOf(rgb));
  if (a <= 0.003) return;
  const span = MW * TS + 500;
  for (let i = 0; i < 4; i++) {
    const rx = 80 + ART.hash(i, 3, 81) * 70, ry = rx * 0.5;
    const x = ((ART.hash(i, 1, 81) * span + vt * (5 + i * 1.7)) % span) - 250 - cam.x, y = ART.hash(i, 2, 81) * MH * TS - cam.y;
    if (x + rx < 0 || x - rx > W || y + ry < 0 || y - ry > H) continue;
    ctx.setTransform(PXS, 0, 0, PXS * ry / rx, x * PXS, y * PXS);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(44,40,96,${a})`); gr.addColorStop(0.55, `rgba(44,40,96,${a * 0.7})`); gr.addColorStop(1, 'rgba(44,40,96,0)');
    ctx.fillStyle = gr; ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  }
  ctx.setTransform(PXS, 0, 0, PXS, 0, 0);
}

// ---- Outside -------------------------------------------------------------------------------------
// o.focus: what the view centres on (the player when absent); o.top: pin the view's top edge instead.
// o.hour: a fixed light.
function drawOutside(o = {}) {
  const p = state.player, f = o.focus || { x: p.x, y: p.y - 8 };
  cam.x = clamp(f.x - W / 2, 0, MW * TS - W);
  cam.y = clamp(o.top !== undefined ? o.top : f.y - H / 2, 0, MH * TS - H);
  drawGround();
  if (state.upgrades >= 1) ctx.drawImage(WORLD.soilB, PLACE.bedB.x * TS - cam.x, PLACE.bedB.y * TS - cam.y);
  for (const pl of state.plots) if (pl.wet && (pl.b === 0 || state.upgrades >= 1)) ctx.drawImage(SPR.wet, pl.x * TS - cam.x, pl.y * TS - cam.y);
  drawDeco();
  for (const fo of WORLD.flat) { const im = objImg(fo); ctx.drawImage(im, fo.x - (fo.ox === undefined ? im.width >> 1 : fo.ox) - cam.x, fo.y - (fo.oy === undefined ? im.height - 1 : fo.oy) - cam.y); }
  for (const s of state.shells) ctx.drawImage(SPR.icon.shell, s.x * TS + 4 - cam.x, s.y * TS + 6 - cam.y);
  const sock = life.sock;
  if (sock && sock.with === 'ground') { // Dany's hiding place, with a wink of light to help you find it
    ctx.drawImage(SPR.sock, sock.x * TS + 4 - cam.x, sock.y * TS + 5 - cam.y);
    if (Math.floor(vt * 1.5) % 3 === 0) ctx.drawImage(SPR.icon.sparkle, sock.x * TS + 10 - cam.x, sock.y * TS + 1 - cam.y);
  }
  if (bottleOut()) { // a message in a bottle, rocking in the foam at the water's edge, with a wink of light
    const b = PLACE.bottle, bob = Math.sin(vt * 2.2) * 0.7;
    ctx.drawImage(SPR.bottle, b.x * TS + 2 - cam.x, b.y * TS + 6 + bob - cam.y);
    if (Math.floor(vt * 1.5) % 3 === 1) ctx.drawImage(SPR.icon.sparkle, b.x * TS + 10 - cam.x, b.y * TS - cam.y);
  }
  if (state.basket) ctx.drawImage(SPR.icon.basket, PLACE.basket.x * TS + 2 - cam.x, PLACE.basket.y * TS + 4 - cam.y);
  if (scene === 'play' && !ui && state.area === 'out') { const tt = targetTile(); if (targetAction(tt, false)) targetBrackets(tt); }

  // shadows on the ground, then everything that stands up, back to front
  const L = life, list = [], boat = boatPos(), showP = state.area === 'out'; // on the title she is still indoors
  for (const ob of WORLD.objs) if (ob.sway && (!ob.when || ob.when())) shadow(ob.sway >= 1 ? 'xl' : 'l', ob.x, ob.y - 1);
  for (const c of L.cats) if (c.area === 'out') shadow('s', c.x, c.y);
  for (const b of L.bunnies) shadow('s', b.x, b.y);
  if (L.dany.area === 'out') shadow('s', L.dany.x, L.dany.y);
  shadow('m', L.khal.x, L.khal.y);
  for (const id in L.npcs) if (L.npcs[id].visible) shadow('m', L.npcs[id].x, L.npcs[id].y);
  if (showP) shadow('m', p.x, p.y);
  for (const ob of WORLD.objs) if (!ob.when || ob.when()) pushImg(list, objImg(ob), ob.x, ob.y, ob.y, ob.ox, ob.oy, ob.sway);
  for (const pl of state.plots) {
    if (!pl.crop || (pl.b === 1 && state.upgrades < 1)) continue;
    const by = pl.y * TS + 13;
    pushImg(list, cropImg(pl), pl.x * TS + 8, by, by, undefined, undefined, 0);
    if (pl.g >= growDays(pl.crop) && (Math.floor(vt * 1.5 + ART.hash(pl.x, pl.y, 3) * 8) % 5) === 0) pushImg(list, SPR.icon.sparkle, pl.x * TS + 13, pl.y * TS + 4, by + 0.1);
  }
  if (L.dany.area === 'out') { const di = danyImg(L.dany); pushImg(list, di, L.dany.x, L.dany.y, L.dany.y); pushSock(list, L.dany, di); }
  const kb = L.khal.mode === 'bark' ? Math.abs(Math.sin(vt * 14)) * 1.8 // a little hop with each woof
    : L.khal.mode === 'sniff' ? Math.max(0, Math.sin(vt * 11)) * 0.7 : 0; // and a bob as she sniffs
  pushImg(list, khalImg(L.khal), L.khal.x, L.khal.y - kb, L.khal.y);
  for (const c of L.cats) if (c.area === 'out') pushImg(list, catImg(c), c.x, c.y, c.y);
  for (const b of L.bunnies) pushImg(list, bunnyImg(b), b.x, b.y - (b.moving ? Math.abs(Math.sin(b.anim * 12)) * 3 : 0), b.y);
  for (const id in L.npcs) {
    const n = L.npcs[id];
    if (n.visible) pushImg(list, SPR.npc[id][n.blink < 0 ? 1 : 0], n.x, n.y - (n.path.length ? Math.abs(Math.sin(n.walk * Math.PI)) * 1.2 : 0), n.y);
  }
  if (showP) {
    pushImg(list, farmerImg(p), p.x, p.y, p.y, 9, 23);
    const tl = p.tool;
    if (tl) pushImg(list, SPR.icon.can, tl.x * TS + 6, tl.y * TS + 6, tl.y * TS + 15);
  }
  if (boat) pushImg(list, SPR.boat, boat.x, boat.y, boat.y);
  drawList(list);
  drawParticles('out', false);
  if (cele) for (const l of cele.lanterns) ctx.drawImage(SPR.lanternFloat, l.x - cam.x - 2.5, l.y - cam.y - 3.5);
  const rgb = tintAt(o.hour !== undefined ? o.hour : hour());
  drawCloudShadows(rgb);
  drawPetals();

  // the light of the hour
  frameLights.length = 0;
  for (const l of WORLD.lights) frameLights.push(l);
  if (showP) frameLights.push({ x: p.x, y: p.y - 10, r: 32 });
  if (cele) for (const l of cele.lanterns) frameLights.push({ x: l.x, y: l.y, r: 10 });
  drawLighting(rgb, frameLights, beam, null, tune.vignette);
  if (cele) for (const s of cele.sparks) if (s.t < s.life) {
    ctx.globalAlpha = s.t > s.life * 0.6 ? 1 - (s.t - s.life * 0.6) / (s.life * 0.4) : 1;
    ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x - cam.x, s.y - cam.y, 0.8, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (scene === 'play') drawPetBubbles();
  // names over the neighbours you are close to, readable by day and night
  if (scene === 'play' || scene === 'pause') for (const id in L.npcs) {
    const n = L.npcs[id];
    if (n.visible && Math.hypot(n.x - p.x, n.y - p.y) < 56) PF.draw(ctx, NPC_INFO[id].name, n.x - cam.x, n.y - cam.y - 36, '#ffffff', { align: 'center', outline: COL.k });
  }
  drawParticles('out', true);
  tutorialArrow('out');
  drawFade();
}

// ---- Inside the cottage ---------------------------------------------------------------------------
function drawInside() {
  const rx = Math.floor((W - IW * TS) / 2), ry = Math.floor((H - IH * TS) / 2) + 2, p = state.player, L = life;
  cam.x = -rx; cam.y = -ry;
  ctx.fillStyle = '#2f2233'; ctx.fillRect(0, 0, W, H);
  ctx.save(); // the room floats on a soft shadow
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14 * PXS; ctx.shadowOffsetY = 3 * PXS;
  ctx.fillStyle = COL.n; ctx.fillRect(rx + 1, ry + 1, IW * TS - 2, IH * TS - 2);
  ctx.restore();
  ctx.drawImage(WORLD.floor[state.upgrades >= 3 ? 1 : 0], rx, ry);
  for (const fo of WORLD.inFlat) { const im = objImg(fo); ctx.drawImage(im, fo.x - (fo.ox === undefined ? im.width >> 1 : fo.ox) + rx, fo.y - (fo.oy === undefined ? im.height - 1 : fo.oy) + ry); }
  if (scene === 'play' && !ui) { const tt = targetTile(); if (targetAction(tt, false)) targetBrackets(tt); }
  const list = [];
  if (L.dany.area === 'in' && L.dany.mode !== 'cushion') shadow('s', L.dany.x, L.dany.y);
  shadow('m', p.x, p.y);
  for (const ob of WORLD.inObjs) pushImg(list, objImg(ob), ob.x, ob.y, ob.y, ob.ox, ob.oy);
  if (state.eggs.bottle) pushImg(list, SPR.bottle, 122, 78, 88.1); // the love notes you found, kept on the table
  if (state.eggs.note) pushImg(list, SPR.icon.letter, 136, 77, 88.1);
  if (L.dany.area === 'in') { const di = danyImg(L.dany); pushImg(list, di, L.dany.x, L.dany.y, L.dany.y); pushSock(list, L.dany, di); }
  for (const c of L.cats) if (c.area === 'in') pushImg(list, catImg(c), c.x, c.y, c.y + 40); // on the bed, in front of the quilt
  pushImg(list, farmerImg(p), p.x, p.y, p.y, 9, 23);
  drawList(list);
  drawParticles('in', false);
  const t = tintAt(hour()), warm = [255, 236, 214], rgb = t.map((v, i) => Math.round(v + (warm[i] - v) * 0.35));
  drawLighting(rgb, WORLD.inLights, null, [rx, ry, IW * TS, IH * TS]);
  drawParticles('in', true);
  tutorialArrow('in');
  drawFade();
}

function drawFade() {
  if (fadeT <= 0) return;
  ctx.fillStyle = `rgba(42,30,46,${clamp(fadeT / 0.35, 0, 1).toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);
}
function drawWorld() { if (state.area === 'out') drawOutside(); else drawInside(); }
