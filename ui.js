// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does a pink, bunny-filled island farm with her own pets feel cozy and personal enough that she wants to play "just one more day"?
// Date: 2026-12-10
// Everything drawn on top of the world: the clock, coins and item bar, chats, Mochi's stall, the
// crate, the upgrade board, letters, and the title, new farmer, pause, night, ending and figures screens.
// Cards are soft and rounded, with a coloured rim and a gentle shadow.
'use strict';

const TXT = COL.k, SOFT = COL.m, ACCENT = COL.R;
function rrect(x, y, w, h, r) { // a rounded rectangle path
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(x, y, w, h, fill, edge) {
  const r = Math.min(5.5, h / 2);
  ctx.save();
  ctx.shadowColor = 'rgba(58,34,48,0.3)'; ctx.shadowBlur = 4 * PXS; ctx.shadowOffsetY = 1.4 * PXS;
  rrect(x, y, w, h, r); ctx.fillStyle = edge || COL.P; ctx.fill();
  ctx.restore();
  rrect(x + 1.2, y + 1.2, w - 2.4, h - 2.4, r - 1.1); ctx.fillStyle = fill || COL.c; ctx.fill();
  const gr = ctx.createLinearGradient(0, y, 0, y + h); // a soft sheen on top
  gr.addColorStop(0, 'rgba(255,255,255,0.45)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,64,92,0.07)');
  ctx.fillStyle = gr; ctx.fill();
}
function hl(x, y, w, h) { rrect(x, y, w, h, 3.5); ctx.fillStyle = '#ffe1ee'; ctx.fill(); } // the row you are on
const say = (s, x, y, c, o) => PF.draw(ctx, s, x, y, c || TXT, o);
const sayOut = (s, x, y, c, align) => PF.draw(ctx, s, x, y, c || '#ffffff', { align, outline: COL.k });
const blink = (rate = 2.5) => Math.floor(vt * rate) % 2 === 0;
function dim(a = 0.5) { ctx.fillStyle = `rgba(42,30,46,${a})`; ctx.fillRect(0, 0, W, H); }
function heartsRow(id, x, y) { const n = hearts(id); for (let i = 0; i < 5; i++) ctx.drawImage(i < n ? SPR.icon.heart : SPR.icon.heartEmpty, x + i * 9, y); }
function scaled(img, x, y, k) { ctx.drawImage(img, x, y, img.width * k, img.height * k); }

// ---- The HUD ----------------------------------------------------------------------------------
const HOT = { size: 18, gap: 2 };
function hotbarRect(i) {
  const n = SLOTS.length, total = n * HOT.size + (n - 1) * HOT.gap, x0 = Math.floor((W - total) / 2);
  return { x: x0 + i * (HOT.size + HOT.gap), y: H - HOT.size - 5, w: HOT.size, h: HOT.size };
}
function hotbarSlotAt(mx, my) {
  for (let i = 0; i < SLOTS.length; i++) { const r = hotbarRect(i); if (mx >= r.x && mx < r.x + r.w && my >= r.y && my < r.y + r.h) return i; }
  return -1;
}
function goalText() {
  if (state.pending) return 'Building tonight: ' + UPGRADES[state.pending - 1].name;
  if (state.upgrades < 3) { const u = UPGRADES[state.upgrades]; return `Next upgrade: ${u.name} (${u.cost()} coins)`; }
  if (!state.letterRead) return 'Your farm is all grown! Sleep, and watch for a letter';
  if (!state.celebrated) return 'Lantern evening: the lighthouse, after 6 PM';
  return 'Petal Cove is yours: grow, gift and pet';
}
function drawHUD() {
  // the day and the time
  const ck = clockText(), dl = 'Day ' + state.day, cw = Math.max(PF.width(ck), PF.width(dl)) + 23;
  panel(4, 4, cw, 23);
  ctx.drawImage(isNight() ? SPR.icon.moon : SPR.icon.sun, 8, 8);
  say(dl, 19, 7, ACCENT); say(ck, 19, 16);
  // coins
  const co = String(state.coins), ow = PF.width(co) + 23;
  panel(W - 4 - ow, 4, ow, 15);
  ctx.drawImage(SPR.icon.coin, W - ow, 7);
  say(co, W - 9, 8, TXT, { align: 'right' });
  if (muted) sayOut('Muted (M)', W - 6, 22, '#ffffff', 'right');
  // the goal
  const g = goalText(), gw = PF.width(g) + 14, gx = Math.max(cw + 8, Math.floor((W - gw) / 2));
  const goalTop = gx + gw < W - ow - 6;
  if (goalTop) { panel(gx, 4, gw, 15, '#ffe9f2', COL.p); say(g, gx + 7, 8, ACCENT); }
  else { panel(4, 30, gw, 15, '#ffe9f2', COL.p); say(g, 11, 34, ACCENT); }
  // the first-day nudge
  const t = tutorialNow();
  if (t && !ui) {
    const lines = PF.wrap(t.text(), Math.min(W - 40, 270)), w = Math.max(...lines.map(PF.width)) + 26, h = lines.length * 10 + 8;
    const x = Math.floor((W - w) / 2), y = goalTop ? 30 : 48;
    panel(x, y, w, h, COL.p, COL.r);
    ctx.drawImage(SPR.icon.heart, x + 5, y + 5);
    lines.forEach((l, i) => say(l, x + 18, y + 5 + i * 10, TXT));
  }
  // the item bar
  for (let i = 0; i < SLOTS.length; i++) {
    const r = hotbarRect(i), s = SLOTS[i], sel = i === state.sel, n = state.inv[s.id], lift = sel ? 2 : 0;
    panel(r.x, r.y - lift, r.w, r.h, sel ? COL.p : COL.c, sel ? '#ffffff' : COL.C);
    if (scene === 'play' && !ui) tapZone(r.x - 1, r.y - 7, r.w + 2, r.h + 11, () => selectSlot(i)); // a finger gets a little more room
    const ic = slotIcon(s);
    if (s.id === 'can' || n > 0) ctx.drawImage(ic, r.x + ((r.w - ic.width) >> 1), r.y - lift + ((r.h - ic.height) >> 1));
    else { ctx.globalAlpha = 0.3; ctx.drawImage(ic, r.x + ((r.w - ic.width) >> 1), r.y - lift + ((r.h - ic.height) >> 1)); ctx.globalAlpha = 1; }
    if (s.id !== 'can' && n > 0) PF.draw(ctx, String(n), r.x + r.w - 2, r.y - lift + r.h - 9, '#ffffff', { align: 'right', outline: COL.k });
  }
  // what is in hand, and what Space does here
  if (!ui) {
    const s = SLOTS[state.sel], n = state.inv[s.id], a = scene === 'play' ? targetAction(targetTile(), false) : null;
    const label = s.name + (s.id !== 'can' ? ' x' + n : '') + (a ? '    ' + kb('Space', 'Use') + ': ' + a.hint : '');
    sayOut(label, W >> 1, H - 35, '#ffffff', 'center');
  }
  // a short message
  if (bannerMsg && !ui) {
    const lines = PF.wrap(bannerMsg.text, Math.min(W - 40, 280)), w = Math.max(...lines.map(PF.width)) + 16, h = lines.length * 10 + 8;
    const x = Math.floor((W - w) / 2), y = H - 42 - h;
    panel(x, y, w, h);
    lines.forEach((l, i) => say(l, W >> 1, y + 5 + i * 10, TXT, { align: 'center' }));
  }
}

// ---- Chats, menus, the stall, the crate, the board, letters ---------------------------------------
function drawOverlay() {
  if (!ui) return;
  ({ talk: drawTalk, menu: drawMenu, shop: drawShop, crate: drawCrate, board: drawBoard, letter: drawLetter, keep: drawKeep })[ui.type](ui);
}
function drawTalk(u) {
  const line = u.lines[u.i], who = line.who, n = life.npcs[who];
  const bx = 8, bw = W - 16, bh = 52, by = H - bh - 6;
  panel(bx, by, bw, bh);
  panel(bx + 5, by + 6, 26, 40, '#ffe9f2', COL.p);
  const im = SPR.npc[who][n && n.blink < 0 ? 1 : 0];
  ctx.drawImage(im, bx + 18 - (im.width >> 1), by + 44 - im.height);
  const nm = NPC_INFO[who].name, nw = PF.width(nm) + 62;
  panel(bx + 4, by - 13, nw, 15, COL.P, COL.r);
  say(nm, bx + 10, by - 9, '#ffffff');
  heartsRow(who, bx + nw - 47, by - 10);
  const text = fillName(line.text), lines = PF.wrap(text, bw - 48);
  let left = Math.floor(u.shown);
  lines.forEach((l, i) => { if (left > 0) say(l.slice(0, left), bx + 38, by + 8 + i * 10); left -= l.length + 1; });
  if (u.shown >= text.length && blink(3)) ctx.drawImage(SPR.icon.arrowR, bx + bw - 12, by + bh - 13);
}
function drawMenu(u) {
  const w = Math.max(PF.width(u.title), ...u.options.map(o => PF.width(o.label) + 12)) + 22, h = 22 + u.options.length * 11;
  const x = Math.floor((W - w) / 2), y = H - h - 44;
  panel(x, y, w, h);
  say(u.title, x + 9, y + 6, ACCENT);
  u.options.forEach((o, i) => {
    const oy = y + 18 + i * 11;
    tapZone(x + 3, oy - 2, w - 6, 11, () => { u.sel = i; hit.add('Space'); });
    if (i === u.sel) ctx.drawImage(SPR.icon.arrowR, x + 7, oy - 1);
    say(o.label, x + 17, oy, i === u.sel ? TXT : SOFT);
  });
}
function drawShop(u) {
  const w = Math.min(W - 16, 300), h = 152, x = Math.floor((W - w) / 2), y = Math.max(4, Math.floor((H - h) / 2) - 6);
  panel(x, y, w, h);
  say("Mochi's Seed Stall", x + 9, y + 6, ACCENT);
  ctx.drawImage(SPR.icon.coin, x + w - 18 - PF.width(String(state.coins)), y + 4);
  say(String(state.coins), x + w - 8, y + 6, TXT, { align: 'right' });
  CROP_IDS.forEach((c, i) => {
    const ry = y + 19 + i * 21, sel = i === u.sel;
    tapZone(x + 4, ry - 2, w - 8, 20, () => { if (u.sel !== i) { u.sel = i; SND.sfx('move'); } });
    if (sel) { hl(x + 4, ry - 2, w - 8, 20); }
    ctx.drawImage(SPR.packet[c], x + 9, ry + 2);
    say(slotOf(c + 'Seed').name, x + 25, ry, sel ? TXT : SOFT);
    say(seedPrice(c) + ' coins', x + w - 9, ry, sel ? ACCENT : SOFT, { align: 'right' });
    const more = c === 'strawberry' ? `Berries in ${growDays(c)} days, then every ${tune.strawberry_regrow_days}. Sells for ${sellPrice(c)}` : `Ripe in ${growDays(c)} days. Sells for ${sellPrice(c)}`;
    say(more, x + 25, ry + 9, SOFT);
  });
  const c = CROP_IDS[u.sel], cost = seedPrice(c) * u.qty, qy = y + 106;
  say('How many:', x + 9, qy);
  const qw = PF.width(`< ${u.qty} >`);
  if (TOUCH.on) { ring(x + 64, qy + 3, 6.5, '#ffe1ee'); ring(x + 60 + qw, qy + 3, 6.5, '#ffe1ee'); } // < and > take a finger
  tapZone(x + 47, qy - 6, 20, 20, () => hit.add('ArrowLeft')); tapZone(x + 56 + qw, qy - 6, 22, 20, () => hit.add('ArrowRight'));
  say(`< ${u.qty} >`, x + 62, qy, ACCENT);
  say(`Total: ${cost} coins`, x + w - 9, qy, cost > state.coins ? COL.X : TXT, { align: 'right' });
  if (u.msgT > 0) say(u.msg, x + w / 2, qy + 12, ACCENT, { align: 'center' });
  say(kb('Up/Down: seed   Left/Right: how many', 'Tap a seed, then < > for how many'), x + w / 2, y + h - 23, SOFT, { align: 'center' });
  say(kb('Space: buy   Esc: done', 'Use: buy   Back: done'), x + w / 2, y + h - 13, SOFT, { align: 'center' });
}
function drawCrate(u) {
  const w = Math.min(W - 16, 280), h = 128, x = Math.floor((W - w) / 2), y = Math.max(4, Math.floor((H - h) / 2) - 6);
  panel(x, y, w, h);
  say('Shipping crate', x + 9, y + 6, ACCENT);
  say('Captain Pip buys it all tonight', x + w - 9, y + 6, SOFT, { align: 'right' });
  say('Bag', x + w - 104, y + 17, SOFT, { align: 'right' }); say('Crate', x + w - 58, y + 17, SOFT, { align: 'right' });
  SELL_IDS.forEach((id, i) => {
    const ry = y + 28 + i * 13, sel = i === u.sel;
    tapZone(x + 4, ry - 2, w - 8, 12, () => { if (u.sel !== i) { u.sel = i; SND.sfx('move'); } });
    if (sel) { hl(x + 4, ry - 2, w - 8, 12); ctx.drawImage(SPR.icon.arrowR, x + 6, ry - 1); }
    const ic = SPR.icon[id];
    ctx.drawImage(ic, x + 14 + ((10 - ic.width) >> 1), ry - 1 + ((10 - ic.height) >> 1));
    say(itemName(id, 2), x + 27, ry, sel ? TXT : SOFT);
    say(String(state.inv[id]), x + w - 104, ry, sel ? TXT : SOFT, { align: 'right' });
    say(String(state.crate[id]), x + w - 58, ry, state.crate[id] ? ACCENT : SOFT, { align: 'right' });
    say(sellPrice(id) + ' each', x + w - 9, ry, SOFT, { align: 'right' });
  });
  say(`In the crate: ${crateValue()} coins`, x + w / 2, y + 95, TXT, { align: 'center' });
  say(kb('Right: put one in   Left: take one out', 'Tap a row. Stick right: one in, left: one out'), x + w / 2, y + h - 23, SOFT, { align: 'center' });
  say(kb('Space: put them all in   Enter: done', 'Use: put them all in   Back: done'), x + w / 2, y + h - 13, SOFT, { align: 'center' });
}
function drawBoard(u) {
  const w = Math.min(W - 16, 290), h = 124, x = Math.floor((W - w) / 2), y = Math.max(4, Math.floor((H - h) / 2) - 6);
  panel(x, y, w, h);
  say('Farm upgrades', x + 9, y + 6, ACCENT);
  ctx.drawImage(SPR.icon.coin, x + w - 18 - PF.width(String(state.coins)), y + 4);
  say(String(state.coins), x + w - 8, y + 6, TXT, { align: 'right' });
  UPGRADES.forEach((up, i) => {
    const ry = y + 20 + i * 22, built = state.upgrades > i, building = state.pending === i + 1, next = !built && !building && i === state.upgrades;
    if (next) { hl(x + 4, ry - 2, w - 8, 21); }
    ctx.drawImage(built ? SPR.icon.heart : building ? SPR.icon.sparkle : next ? SPR.icon.arrowR : SPR.icon.heartEmpty, x + 8, ry + 1);
    say(up.name, x + 22, ry, built || next || building ? TXT : SOFT);
    say(built ? 'Built!' : building ? 'Building tonight' : up.cost() + ' coins', x + w - 9, ry, built ? COL.v : next ? ACCENT : SOFT, { align: 'right' });
    say(up.what, x + 22, ry + 9, SOFT);
  });
  if (u.msg) say(u.msg, x + w / 2, y + 88, ACCENT, { align: 'center' });
  else if (state.upgrades >= 3) say('Everything is built. Your farm is lovely!', x + w / 2, y + 88, ACCENT, { align: 'center' });
  say(state.upgrades < 3 && !state.pending ? kb('Space: pay for the next upgrade   Esc: close', 'Use: pay for the next upgrade   Back: close') : kb('Esc: close', 'Back: close'), x + w / 2, y + h - 14, SOFT, { align: 'center' });
}
// ---- The little love notes: the heart carved in the blossom tree, the message in the bottle ----
function bigFit(str, cx, y, maxW, fill, shade, outline) { // big letters as large as fit in maxW, or plain lines if long
  let k = 2.2;
  const w = PF.bigWidth(str, k);
  if (w > maxW) k *= maxW / w;
  if (k >= 1.2) { PF.drawBig(ctx, str, cx, y, k, fill, shade, outline); return; }
  PF.wrap(str, maxW).forEach((l, i) => say(l, cx, y + i * 10, shade, { align: 'center' }));
}
function drawKeep(u) {
  dim(0.3);
  const tree = u.kind === 'tree', w = Math.min(W - 40, 236), h = tree ? 140 : 104;
  const x = Math.floor((W - w) / 2), y = Math.floor((H - h) / 2), cx = x + w / 2, ink = tree ? '#f6e3c6' : SOFT;
  if (tree) {
    panel(x, y, w, h, '#93603d', '#4e2e1d'); // a patch of bark
    ctx.save(); rrect(x + 1.2, y + 1.2, w - 2.4, h - 2.4, 4.4); ctx.clip();
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(60,34,20,0.3)';
    for (let i = 0; i < 18; i++) { // the grain
      const gx = x + 4 + i * (w - 8) / 17, wob = Math.sin(i * 2.7) * 3;
      ctx.beginPath(); ctx.moveTo(gx, y); ctx.bezierCurveTo(gx + wob, y + h * 0.33, gx - wob, y + h * 0.66, gx + wob * 0.5, y + h); ctx.stroke();
    }
    ctx.restore();
    const hy = y + 74;
    ART.heartPath(ctx, cx, hy + 1.3, 100); ctx.lineWidth = 4.4; ctx.strokeStyle = 'rgba(46,24,13,0.6)'; ctx.stroke(); // the cut's shadow
    ART.heartPath(ctx, cx, hy, 100); ctx.lineWidth = 3; ctx.strokeStyle = '#f2d4a8'; ctx.stroke(); // the pale fresh wood
    bigFit(CONFIG.tree_carving, cx, hy - 17, 74, '#f2d4a8', '#b98050', '#45281a');
    say('Carved into the bark', cx, y + 7, ink, { align: 'center' });
  } else {
    panel(x, y, w, h, '#fffaf0', COL.P);
    scaled(SPR.bottle, x + 10, y + 8, 1.4);
    say('A message in a bottle', cx, y + 8, SOFT, { align: 'center' });
    bigFit(fillName(CONFIG.bottle_note), cx, y + 32, w - 28, COL.P, COL.R, '#8a3462');
    ART.heartPath(ctx, cx, y + 76, 15); ctx.fillStyle = COL.r; ctx.fill();
  }
  if (u.t > 0.5 && blink()) say(kb('Space: close', 'Tap to close'), x + w - 9, y + h - 13, ink, { align: 'right' });
}
function drawLetter(u) {
  const w = Math.min(W - 40, 270), lines = PF.wrap(fillName(u.text), w - 26), h = Math.min(H - 12, lines.length * 10 + 42);
  const x = Math.floor((W - w) / 2), y = Math.floor((H - h) / 2);
  panel(x, y, w, h, '#fffaf0', COL.p);
  ctx.drawImage(SPR.icon.letter, x + 9, y + 7);
  say(fillName(u.title), x + 24, y + 8, ACCENT);
  ctx.drawImage(SPR.icon.heart, x + w - 18, y + 7);
  lines.forEach((l, i) => { if (y + 24 + i * 10 < y + h - 16) say(l, x + 13, y + 24 + i * 10); });
  if ((u.t || 0) > 0.5 && blink()) say(kb('Space: close', 'Tap to close'), x + w - 9, y + h - 13, SOFT, { align: 'right' });
}
function drawPlay() { drawWorld(); drawHUD(); drawOverlay(); }

// ---- Title -------------------------------------------------------------------------------------
function drawTitle() {
  drawOutside({ focus: { x: 236, y: 0 }, top: 0 });
  const big = W >= 480 ? 5 : 4, lw = PF.drawBig(ctx, TITLE, W / 2, 10, big, COL.P, COL.R, '#8a3462');
  const hop = t => Math.max(0, Math.sin(vt * 2.2 + t)) * 2.5; // the two bunnies take turns to hop
  ctx.drawImage(SPR.bunnies[4].sitR, W / 2 - lw / 2 - 22, 10 + 7 * big - 10 - hop(0));
  ctx.drawImage(SPR.bunnies[3].sitL, W / 2 + lw / 2 + 9, 10 + 7 * big - 10 - hop(Math.PI));
  sayOut('a tiny island farm', W >> 1, 16 + 7 * big, '#ffffff', 'center');
  const opts = titleSave ? [`Continue (day ${titleSave.day})`, 'New farm'] : ['New farm'];
  const mw = Math.max(...opts.map(PF.width)) + 34, mh = opts.length * 12 + 10, mx = (W - mw) >> 1, my = 30 + 7 * big;
  panel(mx, my, mw, mh);
  opts.forEach((o, i) => {
    const zy = my + 4 + i * 12 - (i ? 0 : 5), zh = 12 + (i ? 0 : 5) + (i === opts.length - 1 ? 5 : 0); // a little extra room at the panel's edges
    tapZone(mx - 2, zy, mw + 4, zh, () => { titleSel = i; hit.add('Enter'); });
    if (i === titleSel && blink(2.5)) ctx.drawImage(SPR.icon.arrowR, mx + 8, my + 5 + i * 12);
    say(o, mx + 18, my + 6 + i * 12, i === titleSel ? TXT : SOFT);
  });
  const list = TOUCH.on ? TOUCH_CONTROLS : CONTROLS, half = Math.ceil(list.length / 2), cw = Math.min(W - 16, 330), ch = half * 10 + 12, cx = (W - cw) >> 1, cy = H - ch - 6;
  panel(cx, cy, cw, ch, '#fffaf0', COL.p);
  list.forEach((c, i) => say(c, cx + 8 + (i >= half ? cw >> 1 : 0), cy + 6 + (i % half) * 10, TXT));
}

// ---- The new farmer ------------------------------------------------------------------------------
function drawCreate() {
  drawOutside({ focus: { x: 236, y: 0 }, top: 0 });
  dim(0.35);
  const w = Math.min(W - 16, 320), h = 156, x = (W - w) >> 1, y = Math.max(4, (H - h) >> 1);
  panel(x, y, w, h);
  say("Who's the new farmer of Petal Cove?", x + 10, y + 7, ACCENT);
  const L = state.look, rows = [
    ['Name', draftName ? draftName + (createSel === 0 && blink(3) ? '_' : '') : (createSel === 0 && blink(3) ? '_' : kb('Type your name', 'Tap to type your name'))],
    ['Hair', `< ${ART.HAIR_NAMES[L.hair]} >`],
    ['Colour', `< ${ART.HAIR_COLORS[L.color].name} >`],
    ['Skin', `< Tone ${L.skin + 1} >`],
    ['', 'Start farming!'],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 24 + i * 16, sel = i === createSel;
    tapZone(x + 5, ry - 4, w - 112, 16, () => tapCreateRow(i), i === 0 ? typeName : null);
    if (i >= 1 && i <= 3) tapZone(x + 52, ry - 4, 16, 16, () => tapCreateRow(i, -1)); // the < goes back
    if (sel) { hl(x + 5, ry - 3, w - 112, 14); ctx.drawImage(SPR.icon.arrowR, x + 8, ry - 1); }
    if (k) say(k, x + 18, ry, SOFT);
    say(v, k ? x + 60 : x + 18, ry, i === 4 ? ACCENT : !draftName && i === 0 ? SOFT : TXT);
  });
  // the farmer, turning around
  const px = x + w - 98, py = y + 22;
  panel(px, py, 88, 92, '#ffe9f2', COL.p);
  const dir = ['down', 'left', 'up', 'right'][Math.floor(vt / 1.2) % 4], img = SPR.farmer[dir][WALK4[Math.floor(vt * 6) % 4]];
  scaled(img, px + 44 - img.width * 1.5, py + 86 - img.height * 3, 3);
  say(kb('Type your name. Up/Down: pick a row.', 'Tap your name to type it.'), x + w / 2, y + h - 25, SOFT, { align: 'center' });
  say(kb('Left/Right: change. Enter: start. Esc: back.', 'Tap a row to change it. Then start farming!'), x + w / 2, y + h - 14, SOFT, { align: 'center' });
}

// ---- Pause --------------------------------------------------------------------------------------
function drawPause() {
  drawWorld();
  dim(0.55);
  const w = Math.min(W - 16, 320), h = 150, x = (W - w) >> 1, y = Math.max(4, (H - h) >> 1);
  panel(x, y, w, h);
  say('Paused', x + 10, y + 7, ACCENT);
  say(`Day ${state.day}, ${clockText()}`, x + w - 10, y + 7, SOFT, { align: 'right' });
  const mx = x + 10, my = y + 22;
  ctx.save(); rrect(mx, my, MW * 2, MH * 2, 6); ctx.clip(); scaled(WORLD.mini, mx, my, 2); ctx.restore();
  rrect(mx, my, MW * 2, MH * 2, 6); ctx.strokeStyle = COL.p; ctx.lineWidth = 1.2; ctx.stroke();
  const p = state.player, dot = state.area === 'out' ? [p.x / TS, p.y / TS] : [PLACE.door.x + 0.5, PLACE.door.y + 1];
  const pulse = 1 + Math.sin(vt * 6) * 0.22, dx = mx + dot[0] * 2, dy = my + dot[1] * 2; // you, a beating pink dot
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(dx, dy, 2.5 * pulse, 0, 7); ctx.fill();
  ctx.fillStyle = COL.r; ctx.beginPath(); ctx.arc(dx, dy, 1.5 * pulse, 0, 7); ctx.fill();
  say('You are here', mx, my + MH * 2 + 4, SOFT);
  const ox = mx + MW * 2 + 12;
  ['mochi', 'pip', 'hazel'].forEach((id, i) => { say(NPC_INFO[id].name, ox, y + 24 + i * 12, TXT); heartsRow(id, x + w - 55, y + 23 + i * 12); });
  const opts = ['Keep playing', pauseSure ? kb('Sure? Space again clears the farm', 'Sure? Tap again to clear the farm') : 'Start over from day 1'];
  opts.forEach((o, i) => {
    const oy = y + 66 + i * 13;
    tapZone(ox - 3, oy - 3, x + w - ox - 5, 13, () => { if (pauseSel !== i) { pauseSel = i; pauseSure = false; } hit.add('Space'); });
    if (i === pauseSel) ctx.drawImage(SPR.icon.arrowR, ox, oy - 1);
    say(o, ox + 10, oy, i === pauseSel ? (i === 1 && pauseSure ? COL.X : TXT) : SOFT);
  });
  say('Your farm saves each night when you sleep.', x + w / 2, y + h - 25, SOFT, { align: 'center' });
  say(kb('P or Esc: back to the farm', 'Tap Keep playing to go back'), x + w / 2, y + h - 14, SOFT, { align: 'center' });
}

// ---- The night summary ---------------------------------------------------------------------------
function drawNight() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1c2150'); sky.addColorStop(0.62, '#353b74'); sky.addColorStop(1, '#4b4280');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#2b2e63'; ctx.beginPath(); ctx.moveTo(0, H * 0.74); // soft hills far away
  ctx.quadraticCurveTo(W * 0.22, H * 0.62, W * 0.45, H * 0.72); ctx.quadraticCurveTo(W * 0.72, H * 0.8, W, H * 0.66);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  for (let i = 0; i < 90; i++) { // stars, each twinkling at its own pace
    const h = ART.hash(i, 3, 50), sx = ART.hash(i, 1, 50) * W, sy = ART.hash(i, 2, 50) * H * 0.62;
    ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(vt * (0.8 + h * 2.2) + h * 30));
    ctx.fillStyle = ART.hash(i, 4, 50) < 0.3 ? COL.p : '#fff3df';
    ctx.beginPath(); ctx.arc(sx, sy, 0.4 + ART.hash(i, 5, 50) * 0.55, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const mg = ctx.createRadialGradient(W - 32, 20, 2, W - 32, 20, 26); // the moon's halo
  mg.addColorStop(0, 'rgba(255,243,223,0.35)'); mg.addColorStop(1, 'rgba(255,243,223,0)');
  ctx.fillStyle = mg; ctx.fillRect(W - 60, -8, 56, 56);
  scaled(SPR.icon.moon, W - 40, 12, 2);
  const n = night;
  PF.drawBig(ctx, `Day ${n.day} is done`, W >> 1, 12, 2, COL.p, COL.R, COL.k);
  const w = Math.min(W - 24, 300), x = (W - w) >> 1;
  let y = 38;
  if (!n.lines.length) { sayOut('Nothing in the crate today. That is okay!', W >> 1, y + 4, '#ffffff', 'center'); y += 16; }
  else {
    panel(x, y, w, n.lines.length * 11 + 22);
    n.lines.slice(0, n.shown).forEach((l, i) => {
      const ic = SPR.icon[l.icon];
      ctx.drawImage(ic, x + 9 + ((10 - ic.width) >> 1), y + 5 + i * 11 + ((9 - ic.height) >> 1));
      say(l.text, x + 24, y + 6 + i * 11);
      say('+' + l.amount, x + w - 10, y + 6 + i * 11, ACCENT, { align: 'right' });
    });
    const ty = y + 8 + n.lines.length * 11;
    ctx.drawImage(SPR.icon.coin, x + 9, ty - 2);
    say('Captain Pip paid you', x + 24, ty, TXT);
    say(Math.floor(n.count) + ' coins', x + w - 10, ty, ACCENT, { align: 'right' });
    y += n.lines.length * 11 + 28;
  }
  const notes = n.notes.slice();
  const ready = Object.keys(n.ready).map(c => `${n.ready[c]} ${itemName(c, n.ready[c]).toLowerCase()}`);
  if (ready.length) notes.push('Ready to pick in the morning: ' + ready.join(', ') + '.');
  notes.push(`Coins: ${state.coins}. Your farm is saved.`);
  for (const t of notes) for (const l of PF.wrap(t, w)) { if (y < H - 24) sayOut(l, W >> 1, y, '#ffffff', 'center'); y += 10; }
  if (n.shown >= n.lines.length && n.count >= n.total && blink(2)) sayOut(kb('Space: wake up', 'Tap to wake up'), W >> 1, H - 16, COL.p, 'center');
}

// ---- The lantern evening and the end -------------------------------------------------------------
function drawCelebrate() {
  drawOutside({ focus: { x: PLACE.plaza.x * TS, y: PLACE.plaza.y * TS + 6 } });
  if (cele && cele.t < 4) PF.drawBig(ctx, 'The Lantern Evening', W >> 1, 12, 2, COL.p, COL.R, COL.k);
  drawOverlay();
}
function drawResults() {
  drawOutside({ focus: { x: PLACE.plaza.x * TS, y: PLACE.plaza.y * TS + 6 } });
  dim(0.5);
  const s = state.stats, w = Math.min(W - 16, 300), h = 168, x = (W - w) >> 1, y = Math.max(4, (H - h) >> 1);
  panel(x, y, w, h);
  PF.drawBig(ctx, 'You did it!', W >> 1, y + 7, 2, COL.P, COL.R, COL.k);
  for (const [i, l] of PF.wrap(state.gained, w - 20).entries()) say(l, W >> 1, y + 28 + i * 10, ACCENT, { align: 'center' });
  const rows = [['Days on Petal Cove', state.day], ['Crops picked', s.harvested], ['Coins earned', s.earned], ['Gifts given', s.gifts], ['Pets petted', s.petted], ['Bunnies fed', s.fed]];
  rows.forEach(([k, v], i) => { const ry = y + 50 + i * 10; say(k, x + 14, ry, SOFT); say(String(v), x + (w >> 1) - 6, ry, TXT, { align: 'right' }); });
  ['mochi', 'pip', 'hazel'].forEach((id, i) => { const ry = y + 50 + i * 14; say(NPC_INFO[id].name, x + (w >> 1) + 8, ry, TXT); heartsRow(id, x + w - 54, ry + 1); });
  if (blink(2)) say(kb('Space: keep farming', 'Tap to keep farming'), W >> 1, y + h - 14, ACCENT, { align: 'center' });
}

// ---- Every figure, side by side, each with its name (?scene=figures) ------------------------------
let FIGS = null;
function drawFigures() {
  if (!FIGS) {
    FIGS = ART.HAIR_NAMES.map((nm, i) => ({ img: ART.farmer({ hair: i, color: [0, 5, 2, 3, 6][i], skin: [0, 1, 2, 3, 4][i] }).down[0], name: nm }));
    FIGS.push({ img: SPR.dany.sitR, name: 'Dany' }, { img: SPR.khal.right[0], name: 'Khaleesi' }, { img: SPR.carti.sit, name: 'Carti' }, { img: SPR.sesame.sit, name: 'Sesame' },
      { img: SPR.npc.mochi[0], name: 'Mochi' }, { img: SPR.npc.pip[0], name: 'Captain Pip' }, { img: SPR.npc.hazel[0], name: 'Nana Hazel' },
      { img: SPR.bunnies[0].sitR, name: 'Wild bunny' }, { img: SPR.crop.radish[1], name: 'Radish' }, { img: SPR.crop.carrot[1], name: 'Carrot' },
      { img: SPR.crop.strawberry[1], name: 'Strawberry' }, { img: SPR.crop.tulip[1], name: 'Pink tulip' });
  }
  ctx.fillStyle = '#fff3df'; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 8) for (let x = (y / 8) % 2 * 8; x < W; x += 16) { ctx.fillStyle = '#ffe9f2'; ctx.fillRect(x, y, 8, 8); }
  const k = 2, gap = 6, rows = [[]];
  let rw = 0;
  for (const f of FIGS) {
    const fw = Math.max(f.img.width * k, PF.width(f.name)) + gap;
    if (rw + fw > W - 8 && rows[rows.length - 1].length) { rows.push([]); rw = 0; }
    rows[rows.length - 1].push(f); rw += fw;
  }
  let y = 6;
  for (const row of rows) {
    const rh = Math.max(...row.map(f => f.img.height * k)), tw = row.reduce((s, f) => s + Math.max(f.img.width * k, PF.width(f.name)) + gap, -gap);
    let x = (W - tw) >> 1;
    for (const f of row) {
      const cw = Math.max(f.img.width * k, PF.width(f.name));
      scaled(f.img, x + ((cw - f.img.width * k) >> 1), y + rh - f.img.height * k, k);
      say(f.name, x + (cw >> 1), y + rh + 3, TXT, { align: 'center' });
      x += cw + gap;
    }
    y += rh + 16;
  }
}
