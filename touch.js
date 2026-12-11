// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does a pink, bunny-filled island farm with her own pets feel cozy and personal enough that she wants to play "just one more day"?
// Date: 2026-12-10
// Playing on a phone held sideways: a thumb stick on the left, a Use button on the right, taps on
// the item bar, the menus and the squares next to you, and the phone's own keyboard for her name.
// The controls show on a phone from the start, or once a finger touches the screen, and hide when
// a key is pressed. They press the same keys a keyboard does (down and hit, in index.html), so the
// rest of the game never needs to know which she is using. ?touch=1 shows them on a computer, with
// the mouse standing in for a finger.
'use strict';

const TOUCH = {
  on: false,                            // the controls show, and the words say "Use" rather than "Space"
  forced: params.get('touch') === '1',  // ?touch=1
  ptrs: new Map(),                      // each finger down: what it holds (stick, use, back, pause, zone or tap)
  stick: null,                          // the thumb stick while a finger holds it: where it went down, how far it moved
  held: new Set(),                      // the keys the stick holds down right now
  zones: [],                            // what a finger can tap on the screen drawn last
  rep: { code: '', t: 0, latch: false }, // menus: the arrow a held stick presses, and when it presses again
  mode: 'move',                         // the stick walks you (move) or moves through a menu (menu)
  full: false,                          // asked once for the whole screen (Android)
  wantName: false,                      // her name row was tapped: the keyboard is still to open
};
const COARSE = matchMedia('(hover: none) and (pointer: coarse)').matches; // a phone or a tablet
const UPRIGHT = matchMedia('(orientation: portrait) and (max-width: 599px)'); // a phone held upright: index.html's #turn
const nameBox = document.getElementById('nameBox');

/** The words for a control: the keyboard's, or the phone's while the touch controls show. */
const kb = (keys, touch) => (TOUCH.on ? touch : keys);
/** True while a phone is held upright: the game waits behind "Turn your phone sideways". */
const turned = () => TOUCH.on && UPRIGHT.matches;

function setTouch(on) {
  on = on || TOUCH.forced;
  if (TOUCH.on === on) return;
  TOUCH.on = on;
  document.body.classList.toggle('touch', on);
  if (!on) letGo();
}

// ---- Where the controls sit, in art pixels ------------------------------------------------------
const PAD = {
  stick: () => ({ x: 34, y: H - 44, r: 19 }), // where it rests; a finger sets it down wherever it lands
  use: () => ({ x: W - 34, y: H - 42, r: 20 }),
  back: () => ({ x: W - 34, y: H - 79, w: 36, h: 16 }), // just above Use, clear of the menus
  pause: () => ({ x: W - 14, y: 34, r: 10 }),
};
const reading = () => !!ui && (ui.type === 'talk' || ui.type === 'letter' || ui.type === 'keep'); // a tap anywhere goes on
function padLive() { // the controls this screen shows
  const play = scene === 'play' && !reading();
  return { stick: play, use: play, back: play && !!ui, pause: (scene === 'play' && !ui) || scene === 'pause' };
}
function artAt(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
const inRound = (p, b, pad) => Math.hypot(p.x - b.x, p.y - b.y) <= b.r + pad;
const inBox = (p, b, pad) => Math.abs(p.x - b.x) <= b.w / 2 + pad && Math.abs(p.y - b.y) <= b.h / 2 + pad;
const holding = role => [...TOUCH.ptrs.values()].some(f => f.role === role);

/** Something a finger can tap, set out as the screen is drawn: what a tap does, and what lifting does. */
function tapZone(x, y, w, h, tap, lift) { if (TOUCH.on) TOUCH.zones.push({ x, y, w, h, tap, lift }); }
function zoneAt(p) { // the last one drawn wins
  for (let i = TOUCH.zones.length - 1; i >= 0; i--) {
    const z = TOUCH.zones[i];
    if (p.x >= z.x && p.x < z.x + z.w && p.y >= z.y && p.y < z.y + z.h) return z;
  }
  return null;
}

// ---- Fingers --------------------------------------------------------------------------------------
/** A finger goes down on the canvas. True when the touch controls take it (a mouse is left alone). */
function touchDown(e) {
  if (e.pointerType === 'touch' || e.pointerType === 'pen') setTouch(true);
  if (!TOUCH.on) return false;
  e.preventDefault();
  if (turned()) return true;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* the finger is already gone */ }
  const p = artAt(e), live = padLive(), f = { role: 'tap' }, z = zoneAt(p);
  TOUCH.ptrs.set(e.pointerId, f);
  if (live.use && inRound(p, PAD.use(), 7)) { f.role = 'use'; down.add('Space'); hit.add('Space'); }
  else if (live.back && inBox(p, PAD.back(), 6)) { f.role = 'back'; hit.add('Escape'); }
  else if (live.pause && inRound(p, PAD.pause(), 7)) { f.role = 'pause'; hit.add('KeyP'); }
  else if (z) { f.role = 'zone'; f.zone = z; z.tap(); }
  else if (live.stick && !TOUCH.stick && p.x < W * 0.42 && p.y > 34) { f.role = 'stick'; TOUCH.stick = { ox: p.x, oy: p.y, dx: 0, dy: 0 }; }
  else tapAt(p);
  return true;
}
function touchMove(e) {
  const f = TOUCH.ptrs.get(e.pointerId);
  if (!f) return TOUCH.on; // a mouse passing over, with ?touch=1
  e.preventDefault();
  if (f.role === 'stick') { const p = artAt(e), s = TOUCH.stick; s.dx = p.x - s.ox; s.dy = p.y - s.oy; }
  return true;
}
/** A finger lifts. On an iPhone, sound and the keyboard may only start here, as a finger lifts. */
function touchUp(e) {
  startAudio();
  if (e.pointerType !== 'mouse' && e.type === 'pointerup') goBig();
  const f = TOUCH.ptrs.get(e.pointerId);
  if (!f) return;
  TOUCH.ptrs.delete(e.pointerId);
  if (f.role === 'use' && !holding('use')) down.delete('Space');
  if (f.role === 'stick') { TOUCH.stick = null; holdKeys([]); }
  if (f.role === 'zone' && f.zone.lift && e.type === 'pointerup') f.zone.lift();
}
function tapAt(p) { // a tap on nothing in particular
  if (scene === 'night' || scene === 'results' || reading()) { hit.add('Space'); return; }
  if (scene !== 'play' || ui) return; // menus wait for their rows, Use and Back
  const t = playerTile(), tx = Math.floor((p.x + cam.x) / TS), ty = Math.floor((p.y + cam.y) / TS);
  if (Math.abs(tx - t.x) <= 1 && Math.abs(ty - t.y) <= 1) Object.assign(mouse, { x: p.x, y: p.y, on: true, moved: vt, click: true }); // a square by you: used, as a click does
}
function goBig() { // Android: ask once for the whole screen, held sideways (an iPhone keeps Safari's bars)
  const el = document.documentElement;
  if (TOUCH.full || !COARSE || !el.requestFullscreen || document.fullscreenElement) return;
  TOUCH.full = true;
  el.requestFullscreen({ navigationUI: 'hide' })
    .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
    .catch(() => { /* not allowed here: the game plays as it is */ });
}

// ---- Each step, before the scene: the stick walks you, or moves through a menu --------------------
function touchStep() {
  if (!TOUCH.on) return;
  if (scene !== 'create' && document.activeElement === nameBox) nameBox.blur();
  const s = TOUCH.stick, push = s ? Math.hypot(s.dx, s.dy) / PAD.stick().r : 0, live = push > tune.stick_deadzone;
  const mode = scene === 'play' && !ui ? 'move' : 'menu', R = TOUCH.rep;
  if (mode !== TOUCH.mode) { TOUCH.mode = mode; R.code = ''; R.latch = live; } // a stick still held into a menu waits to be let go
  if (mode === 'move') { // held arrow keys, eight ways; a small push holds Shift too, to tiptoe
    const keys = [];
    if (live) {
      const a = Math.atan2(s.dy, s.dx), cx = Math.cos(a), cy = Math.sin(a);
      if (cx > 0.38) keys.push('ArrowRight');
      if (cx < -0.38) keys.push('ArrowLeft');
      if (cy > 0.38) keys.push('ArrowDown');
      if (cy < -0.38) keys.push('ArrowUp');
      if (push < tune.stick_tiptoe) keys.push('ShiftLeft');
      mouse.on = false; // walking: Use goes back to the square you face
    }
    holdKeys(keys);
    return;
  }
  holdKeys([]); // in a menu: one press as the stick tips, then more while it is held
  if (!live) R.latch = false;
  const code = !live || R.latch ? '' : Math.abs(s.dx) > Math.abs(s.dy) ? (s.dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (s.dy > 0 ? 'ArrowDown' : 'ArrowUp');
  if (!code) { R.code = ''; return; }
  if (code !== R.code) { R.code = code; R.t = tune.touch_repeat_delay; hit.add(code); }
  else if ((R.t -= STEP) <= 0) { R.t = tune.touch_repeat_rate; hit.add(code); }
}
function holdKeys(keys) { // the stick holds exactly these keys, letting go of the others it held
  const now = new Set(keys);
  for (const k of TOUCH.held) if (!now.has(k)) down.delete(k);
  for (const k of now) down.add(k);
  TOUCH.held = now;
}
function letGo() { // every finger off: the page lost focus or was hidden, or a key was pressed
  if (holding('use')) down.delete('Space');
  TOUCH.ptrs.clear(); TOUCH.stick = null; holdKeys([]);
}

// ---- Her name, typed on the phone's own keyboard ----------------------------------------------------
function tapCreateRow(i, dir = 1) { // the new farmer: a looks row changes, the last row starts
  createSel = i;
  if (i > 0) nameBox.blur();
  if (i >= 1 && i <= 3) hit.add(dir < 0 ? 'ArrowLeft' : 'ArrowRight');
  if (i === 4) hit.add('Enter');
}
function typeName() { nameBox.value = draftName; TOUCH.wantName = true; nameBox.focus(); } // an iPhone opens its keyboard only as a finger lifts
canvas.addEventListener('touchend', () => { if (TOUCH.wantName) nameBox.focus(); TOUCH.wantName = false; }); // and an older one only here
nameBox.addEventListener('focus', () => { TOUCH.wantName = false; });
nameBox.addEventListener('input', () => {
  const clean = nameBox.value.replace(/[‘’]/g, "'").split('').filter(ch => /^[A-Za-z0-9 '.!-]$/.test(ch)).join('').slice(0, 12);
  if (clean !== nameBox.value) nameBox.value = clean;
  if (scene === 'create') { draftName = clean; createSel = 0; }
});
nameBox.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nameBox.blur(); } });
nameBox.addEventListener('blur', () => window.scrollTo(0, 0)); // a phone may have slid the page up for its keyboard

addEventListener('keydown', e => { if (e.target !== nameBox) setTouch(false); }); // a keyboard: its words come back
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
setTouch(COARSE);
if (location.protocol.startsWith('http')) { // from a link: "Add to Home Screen" gives an icon, full screen and sideways
  const m = document.createElement('link'); m.rel = 'manifest'; m.href = 'manifest.webmanifest'; document.head.appendChild(m);
}
if (COARSE) { dprCap = Math.min(dprCap, 2); fit(); } // a phone: two screen pixels per art pixel is sharp, and quicker

// ---- Drawing the controls, over everything ------------------------------------------------------------
function drawTouch() {
  if (!TOUCH.on) return;
  const live = padLive(), a = ui ? 0.6 : 0.85;
  if (live.stick) drawStick(a);
  if (live.use) drawUse(a);
  if (live.back) drawBack(a);
  if (live.pause) drawPauseButton(a);
  ctx.globalAlpha = 1;
}
function ring(x, y, r, fill, edge, lw) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (edge) { ctx.lineWidth = lw || 1.3; ctx.strokeStyle = edge; ctx.stroke(); }
}
function drawStick(a) {
  const s = TOUCH.stick, b = PAD.stick(), x = s ? s.ox : b.x, y = s ? s.oy : b.y;
  let kx = 0, ky = 0, push = 0;
  if (s) { push = Math.hypot(s.dx, s.dy) / b.r; const k = push > 1 ? 1 / push : 1; kx = s.dx * k; ky = s.dy * k; }
  ctx.globalAlpha = s ? a : a * 0.7;
  ring(x, y, b.r, 'rgba(255,243,223,0.3)', 'rgba(255,255,255,0.8)', 1.3);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // four small arrows round the rim
    const tx = x + dx * (b.r - 4.5), ty = y + dy * (b.r - 4.5);
    ctx.beginPath(); ctx.moveTo(tx + dx * 2.2, ty + dy * 2.2);
    ctx.lineTo(tx - dx * 1.4 - dy * 2.2, ty - dy * 1.4 + dx * 2.2); ctx.lineTo(tx - dx * 1.4 + dy * 2.2, ty - dy * 1.4 - dx * 2.2);
    ctx.closePath(); ctx.fill();
  }
  const soft = push > tune.stick_deadzone && push < tune.stick_tiptoe; // tiptoeing: a paler knob
  ring(x + kx, y + ky, 9, soft ? COL.p : COL.P, '#ffffff', 1.5);
}
function drawUse(a) {
  const b = PAD.use(), on = holding('use'), y = b.y + (on ? 1 : 0);
  ctx.globalAlpha = a;
  ctx.save(); ctx.shadowColor = 'rgba(58,34,48,0.35)'; ctx.shadowBlur = 4 * PXS; ctx.shadowOffsetY = (on ? 0.5 : 1.6) * PXS;
  ring(b.x, y, b.r, on ? COL.r : COL.P); ctx.restore();
  ring(b.x, y, b.r - 0.8, null, '#ffffff', 1.6);
  const g = ctx.createLinearGradient(0, y - b.r, 0, y + b.r); // a soft sheen on top
  g.addColorStop(0, 'rgba(255,255,255,0.4)'); g.addColorStop(0.5, 'rgba(255,255,255,0)');
  ring(b.x, y, b.r - 1.6, g);
  sayOut('Use', b.x, y - 4, '#ffffff', 'center');
}
function drawBack(a) {
  const b = PAD.back(), on = holding('back'), y = b.y + (on ? 1 : 0);
  ctx.globalAlpha = a;
  panel(b.x - b.w / 2, y - b.h / 2, b.w, b.h, on ? COL.p : COL.c, COL.R);
  say('Back', b.x, y - 4, COL.R, { align: 'center' });
}
function drawPauseButton(a) {
  const b = PAD.pause();
  ctx.globalAlpha = a;
  ctx.save(); ctx.shadowColor = 'rgba(58,34,48,0.3)'; ctx.shadowBlur = 3 * PXS; ctx.shadowOffsetY = PXS;
  ring(b.x, b.y, b.r, COL.c); ctx.restore();
  ring(b.x, b.y, b.r - 0.6, null, COL.P, 1.4);
  ctx.fillStyle = COL.R;
  if (scene === 'pause') { // a play arrow: back to the farm
    ctx.beginPath(); ctx.moveTo(b.x - 2.5, b.y - 4); ctx.lineTo(b.x + 4, b.y); ctx.lineTo(b.x - 2.5, b.y + 4); ctx.closePath(); ctx.fill();
  } else { rrect(b.x - 4, b.y - 4, 3, 8, 1); ctx.fill(); rrect(b.x + 1, b.y - 4, 3, 8, 1); ctx.fill(); }
}
