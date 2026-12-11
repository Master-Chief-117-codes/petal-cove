// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does a pink, bunny-filled island farm with her own pets feel cozy and personal enough that she wants to play "just one more day"?
// Date: 2026-12-10
// Everyone on the island: the farmer's walk, Dany, Khaleesi, Carti and Sesame and their ways, the
// bunnies, the three bunny-folk neighbours and what they say, little hearts and pops, and the
// lantern evening.
'use strict';

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
let life = null;     // everyone but the farmer: placed again each morning, never saved
let fadeT = 0;       // a short fade when you go through a door
let cele = null;     // the lantern evening, while it plays
const parts = [];    // hearts, pops, splashes, sleepy z's
const trail = [];    // where the farmer walked: Dany follows it

// ---- The farmer --------------------------------------------------------------------------------
function playerTile() { const p = state.player; return { x: Math.floor(p.x / TS), y: Math.floor((p.y - 3) / TS) }; }
function blocked(area, x, y) {
  const l = Math.floor((x - 5) / TS), r = Math.floor((x + 5) / TS), t = Math.floor((y - 5) / TS), b = Math.floor((y - 1) / TS);
  return solidAt(area, l, t) || solidAt(area, r, t) || solidAt(area, l, b) || solidAt(area, r, b);
}
function npcBlocks(p, nx, ny) {
  if (state.area !== 'out') return false;
  for (const id in life.npcs) {
    const n = life.npcs[id];
    if (!n.visible) continue;
    const d0 = Math.hypot(p.x - n.x, p.y - n.y), d1 = Math.hypot(nx - n.x, ny - n.y);
    if (d1 < 10 && d1 < d0) return true;
  }
  return false;
}
function moveAxis(p, area, mx, my) {
  const nx = p.x + mx, ny = p.y + my;
  if (!blocked(area, nx, ny) && !npcBlocks(p, nx, ny)) { p.x = nx; p.y = ny; return true; }
  // corner help: slide toward the open square ahead, so doors and gaps are easy to walk through
  if (my) {
    const tx = Math.floor(p.x / TS), ty = Math.floor((ny + (my > 0 ? -1 : -5)) / TS);
    if (!solidAt(area, tx, ty)) { const d = tx * TS + 8 - p.x, s = Math.sign(d) * Math.min(Math.abs(d), Math.abs(my)); if (Math.abs(d) > 0.5 && !blocked(area, p.x + s, p.y)) p.x += s; }
  } else {
    const tx = Math.floor((nx + (mx > 0 ? 5 : -5)) / TS), ty = Math.floor((p.y - 3) / TS);
    if (!solidAt(area, tx, ty)) { const d = ty * TS + 11 - p.y, s = Math.sign(d) * Math.min(Math.abs(d), Math.abs(mx)); if (Math.abs(d) > 0.5 && !blocked(area, p.x, p.y + s)) p.y += s; }
  }
  return false;
}
function pushTrail(x, y) {
  const l = trail[trail.length - 1];
  if (!l || Math.hypot(l.x - x, l.y - y) >= 2) { trail.push({ x, y }); if (trail.length > 80) trail.shift(); }
}
function trailPoint(dist) {
  let acc = 0;
  for (let i = trail.length - 1; i > 0; i--) {
    acc += Math.hypot(trail[i].x - trail[i - 1].x, trail[i].y - trail[i - 1].y);
    if (acc >= dist) return trail[i - 1];
  }
  return null;
}
function updatePlayer(dt) {
  const p = state.player, area = state.area;
  let dx = 0, dy = 0;
  if (down.has('ArrowLeft') || down.has('KeyA')) dx--;
  if (down.has('ArrowRight') || down.has('KeyD')) dx++;
  if (down.has('ArrowUp') || down.has('KeyW')) dy--;
  if (down.has('ArrowDown') || down.has('KeyS')) dy++;
  p.tiptoe = down.has('ShiftLeft') || down.has('ShiftRight');
  p.moving = dx !== 0 || dy !== 0;
  if (!p.moving) return;
  const held = { up: dy < 0, down: dy > 0, left: dx < 0, right: dx > 0 };
  if (!held[p.dir]) p.dir = dx && !dy ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  const len = Math.hypot(dx, dy), sp = tune.walk_speed * TS * (p.tiptoe ? tune.tiptoe_factor : 1) * dt;
  if (dx) moveAxis(p, area, dx / len * sp, 0);
  if (dy && !moveAxis(p, area, 0, dy / len * sp) && dy < 0 && area === 'out') {
    if (Math.floor(p.x / TS) === PLACE.door.x && Math.floor((p.y - 6) / TS) === PLACE.door.y) { enterHouse(); return; }
  }
  p.walk += dt * (p.tiptoe ? 5 : 9);
  pushTrail(p.x, p.y);
  if (state.area === 'in') { if (Math.floor((p.y - 1) / TS) >= IH - 1) exitHouse(); }
  else pickups(playerTile());
}
function enterHouse() {
  const p = state.player, d = life.dany;
  state.area = 'in'; p.x = (PLACE.inDoor.x + 0.5) * TS; p.y = (PLACE.inDoor.y - 0.25) * TS; p.dir = 'up';
  trail.length = 0; fadeT = 0.35; SND.sfx('door');
  if (d.mode !== 'cushion') Object.assign(d, { area: 'in', x: p.x - 13, y: p.y, mode: 'sit' });
  events.push({ type: 'door', to: 'in' });
}
function exitHouse() {
  const p = state.player, d = life.dany;
  state.area = 'out'; p.x = (PLACE.door.x + 0.5) * TS; p.y = 10.8 * TS; p.dir = 'down';
  trail.length = 0; fadeT = 0.35; SND.sfx('door');
  Object.assign(d, { area: 'out', x: p.x + 13, y: p.y - 1, mode: 'sit' });
  events.push({ type: 'door', to: 'out' });
}
function moveToward(o, tx, ty, sp) {
  const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  if (d <= sp) { o.x = tx; o.y = ty; return true; }
  o.x += dx / d * sp; o.y += dy / d * sp;
  return false;
}

// ---- Setting everyone out ----------------------------------------------------------------------
function makeBunny(x, y, k, hutch) {
  return { kind: 'bunny', bunny: true, id: 'bunny', name: 'the bunny', x, y, hx: x, hy: y, k, coat: hutch ? (k % 2 ? 3 : 4) : k % 5,
    dir: k % 2 ? -1 : 1, mode: 'sit', t: 1 + (k % 4) * 0.7, tx: x, ty: y, follow: 0, moving: false, hutch, anim: 0, area: 'out' };
}
function spawnLife() {
  life = {
    dany: { kind: 'dany', id: 'dany', name: 'Dany', x: 0, y: 0, dir: 'right', mode: 'cushion', t: 0, walk: 0, area: 'in', snubT: 0 },
    khal: { kind: 'khal', id: 'khaleesi', name: 'Khaleesi', x: 0, y: 0, dir: 'left', mode: 'idle', t: 2, tx: 0, ty: 0, walk: 0, area: 'out',
      withYou: false, guard: {}, restT: 0, moving: false, job: null, tagT: 0, own: 0, ownDo: null, spot: null },
    cats: [
      { kind: 'cat', id: 'carti', name: 'Carti', spr: 'carti', x: 0, y: 0, dir: 'right', pose: 'loaf', poseT: 4, walk: 0, area: 'out',
        mood: 'free', crumbs: [], wantT: 8, askT: 0, meowT: 0, pets: 0, petT: 0, limit: 0, sulkT: 0 },
      { kind: 'cat', id: 'sesame', name: 'Sesame', spr: 'sesame', x: 0, y: 0, dir: 'left', pose: 'loaf', poseT: 6, walk: 0, area: 'out',
        mood: 'free', crumbs: [], begT: 0, bonkT: 0, meals: 0, lastFood: null, hinted: 0 },
    ],
    catPlace: 'porch', catPath: [], catGoal: null, bunnies: [], npcs: {}, zT: 0,
    sock: null, // Dany's stolen sock: { with: 'dany', t } in her mouth, or { with: 'ground', x, y } hidden; note: her note is inside
  };
  for (const id of ['mochi', 'pip', 'hazel']) life.npcs[id] = { id, x: 0, y: 0, place: null, path: [], goal: null, visible: false, blink: 2, walk: 0, face: 0 };
  const tiles = WORLD.bunnyTiles, homes = [];
  for (let tries = 0; homes.length < tune.bunny_count && tries < 500 && tiles.length; tries++) {
    const t = tiles[Math.floor(rng() * tiles.length)];
    if (homes.every(h => Math.abs(h.x - t.x) + Math.abs(h.y - t.y) >= 4)) homes.push(t);
  }
  homes.forEach((h, i) => life.bunnies.push(makeBunny((h.x + 0.5) * TS, (h.y + 0.8) * TS, i, false)));
  morningLife();
}
function morningLife() {
  const L = life;
  trail.length = 0; parts.length = 0;
  Object.assign(L.dany, { area: 'in', x: PLACE.cushion.x * TS, y: PLACE.cushion.y * TS + 2, mode: 'cushion', dir: 'right', t: 0, snubT: 0 });
  Object.assign(L.khal, { area: 'out', x: 18.5 * TS, y: 10.9 * TS, mode: 'idle', t: 2, dir: 'left', withYou: false, guard: {}, restT: 0, job: null,
    tagT: 0, own: 0, ownDo: null, spot: null });
  Object.assign(L.cats[0], { mood: 'free', crumbs: [], wantT: 8, pets: 0, petT: 0, limit: 0, sulkT: 0 });
  Object.assign(L.cats[1], { mood: 'free', crumbs: [], begT: 0, bonkT: 0, meals: 0, hinted: 0 });
  const roll = state.day >= 2 && rng() < tune.dany_sock_chance, note = !state.eggs.note && state.day >= tune.sock_note_day;
  L.sock = roll || note ? { with: 'dany', t: 0, note } : null; // some mornings... and the first time, a note is tucked inside
  L.bunnies = L.bunnies.filter(b => !b.hutch);
  if (state.upgrades >= 2) for (let i = 0; i < 3; i++) L.bunnies.push(makeBunny((20.6 + i * 0.9) * TS, (10.7 + (i % 2) * 0.5) * TS, i + 1, true));
  for (const b of L.bunnies) Object.assign(b, { x: b.hx, y: b.hy, mode: 'sit', follow: 0 });
  placeLifeForHour(true);
}
function placeLifeForHour(skipPets) {
  const h = hour();
  for (const id in life.npcs) { const n = life.npcs[id]; n.path = []; n.place = npcPlaceFor(id, h); setNPCAt(n, n.place); }
  setCatsAt(catPlaceFor(h));
  if (!skipPets) {
    for (const b of life.bunnies) Object.assign(b, { x: b.hx, y: b.hy, mode: 'sit', follow: 0 });
    Object.assign(life.khal, { mode: 'idle', t: 2 });
    if (life.dany.area !== state.area) Object.assign(life.dany, { area: state.area, x: state.player.x - 13, y: state.player.y, mode: 'sit' });
  }
}
function updateLife(dt, title) {
  if (!title) { updateDany(dt); updateSneak(dt); }
  updateKhal(dt); updateCats(dt);
  for (const b of life.bunnies) updateBunny(b, dt);
  updateNPCs(dt);
  if ((life.zT -= dt) <= 0) {
    life.zT = 1.3;
    const d = life.dany, k = life.khal;
    if (d.mode === 'cushion') addZ(d.x + 4, d.y - 10, 'in');
    if (k.mode === 'nap') addZ(k.x + 6, k.y - 10, 'out');
    const c = life.cats.find(q => q.pose === 'sleep');
    if (c) addZ(c.x + 3, c.y - 8, c.area);
  }
  if (title) updateParticles(dt);
}

// ---- The pets ----------------------------------------------------------------------------------
// Dany is a little diva: she trots at your heels, sometimes turns her nose up at a pat, and some
// mornings she has stolen one of your socks. Khaleesi is loyal and very protective, sometimes too
// much: while she tags along she barks at anyone who comes close, friends included, and at bunnies
// eyeing the garden, but now and then she wanders off to sniff around or nap, then comes running
// back. Carti wants your attention until, being a cat, he has had enough. Sesame is sweet, a little
// dumb, and loves one thing: food.
const SNUBS = ['Dany turns up her nose. Not now!', 'Hmph! Dany is too fabulous today.', 'Dany looks away. She is busy.'];
function updateDany(dt) {
  const d = life.dany, p = state.player;
  if (d.snubT > 0) d.snubT -= dt;
  if (d.mode === 'cushion') { if (p.moving && state.area === 'in') { d.mode = 'follow'; SND.sfx('yip'); } else return; }
  if (d.area !== state.area) Object.assign(d, { area: state.area, x: p.x - 13, y: p.y });
  if (d.mode === 'spin' || d.mode === 'snub') { if ((d.t -= dt) <= 0) d.mode = 'sit'; return; }
  const sock = life.sock;
  if (sock && sock.with === 'dany' && d.area === 'out' && scene === 'play' && (sock.t += dt) > tune.dany_sock_seconds) hideSock();
  const tp = trailPoint(18) || { x: p.x - DIRS[p.dir][0] * 14, y: p.y - DIRS[p.dir][1] * 8 + 1 };
  const dx = tp.x - d.x, dy = tp.y - d.y, dist = Math.hypot(dx, dy);
  if (dist > 70) { d.x = tp.x; d.y = tp.y; return; }
  if (dist > 1.5) {
    const sp = Math.min(dist, tune.walk_speed * TS * 1.2 * dt * (dist > 24 ? 1.5 : 1));
    d.x += dx / dist * sp; d.y += dy / dist * sp; d.walk += dt * 11; d.mode = 'follow';
    if (Math.abs(dx) > 0.4) d.dir = dx < 0 ? 'left' : 'right';
  } else if (!p.moving) { d.mode = 'sit'; d.dir = p.x < d.x ? 'left' : 'right'; }
}
function hideSock() { // Dany tucks the sock away somewhere near you: find it, or it is gone by morning
  const pt = playerTile(), spots = [];
  for (let dy = -4; dy <= 4; dy++) for (let dx = -6; dx <= 6; dx++) {
    const x = pt.x + dx, y = pt.y + dy, t = tileAt(x, y);
    if (Math.abs(dx) + Math.abs(dy) < 3 || (t !== GRASS && t !== SAND && t !== PATH) || solidAt('out', x, y) || plotAt(x, y)) continue;
    if (state.shells.some(s => s.x === x && s.y === y) || (state.basket && x === PLACE.basket.x && y === PLACE.basket.y)) continue;
    spots.push({ x, y });
  }
  if (!spots.length) { life.sock.t = 0; return; }
  const s = spots[Math.floor(rng() * spots.length)];
  life.sock = { with: 'ground', x: s.x, y: s.y, note: life.sock.note };
  SND.sfx('yip'); addFloat('Dany hid your sock somewhere!', life.dany.x, life.dany.y - 22);
}
const KHAL_HELLO = { mochi: 'Eep! Hello, Khaleesi!', pip: "Easy, matey! It's only Pip!", hazel: "Yes, dear. You're very fierce." };
function updateKhal(dt) {
  const k = life.khal, p = state.player, h = hour() % 24, sleepy = h >= 21 || h < 6.5;
  k.moving = false;
  for (const id in k.guard) k.guard[id] -= dt;
  if (k.mode === 'wag') { k.t -= dt; k.dir = Math.floor(k.t * 8) % 2 ? 'left' : 'right'; if (k.t <= 0) { k.mode = 'idle'; k.t = 1; } return; }
  if (k.mode === 'bark') { if ((k.t -= dt) <= 0) k.mode = 'idle'; return; }
  // bedtime: once you are indoors at night (or she never found you today) she trots off to her doghouse
  if (sleepy && (!k.withYou || state.area !== 'out') && k.mode !== 'nap' && k.mode !== 'home') { k.mode = 'home'; k.withYou = false; k.own = 0; k.tx = 18 * TS; k.ty = 10.55 * TS; }
  if (k.own > 0) { khalOwn(k, dt, sleepy); return; } // off doing her own thing for a while
  if (k.mode === 'home') { k.walk += dt * 7; k.moving = true; k.dir = k.tx < k.x ? 'left' : 'right'; if (moveToward(k, k.tx, k.ty, 1.4 * TS * dt)) { k.mode = 'nap'; k.t = 9999; } return; }
  if (k.mode === 'nap') { k.t -= dt; if (!sleepy && (k.t <= 0 || k.t > 1000)) { k.mode = 'idle'; k.t = 1; } return; }
  if (k.mode === 'run') { // dashing in to stand between you and trouble
    k.walk += dt * 11; k.moving = true;
    if (Math.abs(k.tx - k.x) > 0.5) k.dir = k.tx < k.x ? 'left' : 'right';
    if (moveToward(k, k.tx, k.ty, tune.walk_speed * TS * 1.6 * dt)) barkAt(k);
    return;
  }
  const out = state.area === 'out';
  if (!k.withYou) { // she waits by her doghouse until she hears you nearby, then comes running along your path
    if (!out || scene !== 'play' || Math.hypot(p.x - k.x, p.y - k.y) > 9 * TS) return;
    k.withYou = true; k.tagT = khalSpell(tune.khal_tag_along_seconds); SND.sfx('yip'); addHearts(k.x, k.y - 16, 1);
  }
  if (out && scene === 'play') { const job = khalJob(k, p); if (job) { Object.assign(k, { mode: 'run', tx: job.x, ty: job.y, job }); return; } }
  // after a while with you she wanders off to do her own thing (khal_own_seconds 0: she never does)
  if (out && scene === 'play' && tune.khal_own_seconds > 0 && (k.tagT -= dt) <= 0) { khalWander(k); return; }
  // until then she tags along, a few steps behind Dany, or waits by the door
  const tp = khalTarget(k, p);
  const dx = tp.x - k.x, dy = tp.y - k.y, dist = Math.hypot(dx, dy);
  if (dist > 3) {
    const far = dist > 40;
    moveToward(k, tp.x, tp.y, tune.walk_speed * TS * (far ? 1.55 : 1.05) * dt);
    k.walk += dt * (far ? 11 : 8); k.moving = true; k.mode = 'follow'; k.restT = 0;
    if (Math.abs(dx) > 0.4) k.dir = dx < 0 ? 'left' : 'right';
  } else {
    if (k.mode !== 'rest') { k.mode = 'idle'; if (out) k.dir = p.x < k.x ? 'left' : 'right'; }
    if ((k.restT += dt) > 7) k.mode = 'rest'; // you stayed put: she lies down at your feet
  }
}
const khalSpell = v => v * (0.6 + rng() * 0.8); // a spell of about v seconds: some shorter, some longer
function khalWander(k) { // she has had enough walking for now: off to sniff around, or home for a nap
  const nap = rng() < tune.khal_nap_chance;
  Object.assign(k, { withYou: false, own: khalSpell(tune.khal_own_seconds), ownDo: nap ? 'nap' : 'sniff', spot: null, mode: 'idle', t: 0.6, restT: 0 });
  addFloat(nap ? 'Khaleesi trots off for a nap.' : 'Khaleesi wanders off to sniff.', k.x, k.y - 22);
  events.push({ type: 'khaleesi', what: 'off', to: k.ownDo });
}
function khalOwn(k, dt, sleepy) { // her own time, until she misses you and comes running back
  if ((k.own -= dt) <= 0) { khalBack(k, sleepy); return; }
  if (k.ownDo === 'nap') { // home to her doghouse, and a nap in front of it
    if (k.mode === 'nap') return;
    Object.assign(k, { mode: 'home', tx: 18 * TS, ty: 10.55 * TS, moving: true }); k.walk += dt * 7; k.dir = k.tx < k.x ? 'left' : 'right';
    if (moveToward(k, k.tx, k.ty, 1.4 * TS * dt)) Object.assign(k, { mode: 'nap', t: 9999, moving: false });
    return;
  }
  if ((k.mode === 'sniff' || k.mode === 'idle') && (k.t -= dt) > 0) return; // a good long sniff before the next spot
  if (!k.spot) k.spot = sniffSpot(k);
  if (!k.spot) { Object.assign(k, { mode: 'sniff', t: 2 }); return; }
  const s = k.spot;
  if (Math.abs(s.x - k.x) > 0.4) k.dir = s.x < k.x ? 'left' : 'right';
  if (moveToward(k, s.x, s.y, tune.walk_speed * TS * 0.6 * dt)) {
    Object.assign(k, { spot: null, mode: 'sniff', t: 1.5 + rng() * 3 });
    if (rng() < 0.35) addFloat('sniff sniff', k.x, k.y - 16);
  } else { k.mode = 'mosey'; k.walk += dt * 6; k.moving = true; }
}
function khalBack(k, sleepy) { // she misses you and comes running (at bedtime she stays home)
  Object.assign(k, { own: 0, spot: null });
  if (sleepy) { k.withYou = false; return; }
  Object.assign(k, { withYou: true, tagT: khalSpell(tune.khal_tag_along_seconds), mode: 'idle', t: 1 });
  if (state.area === 'out' && scene === 'play') { SND.sfx('yip'); addHearts(k.x, k.y - 16, 1); }
  events.push({ type: 'khaleesi', what: 'back' });
}
function sniffSpot(k) { // a spot a few steps away, on grass, sand or path, that she can trot to in a straight line
  const kx = Math.floor(k.x / TS), ky = Math.floor((k.y - 2) / TS);
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2, r = 2 + rng() * 3, x = Math.round(kx + Math.cos(a) * r), y = Math.round(ky + Math.sin(a) * r);
    const t = tileAt(x, y);
    if ((t !== GRASS && t !== SAND && t !== PATH) || solidAt('out', x, y) || plotAt(x, y)) continue;
    const sx = (x + 0.5) * TS, sy = (y + 0.8) * TS;
    if (petLine(k.x, k.y, sx, sy)) return { x: sx, y: sy };
  }
  return null;
}
function khalTarget(k, p) { // where she heads: a few steps behind you along your path, or by the door while you are in
  if (state.area !== 'out') return { x: (PLACE.door.x + 0.5) * TS + 16, y: (PLACE.door.y + 1.7) * TS };
  const tp = trailPoint(34) || { x: p.x + (k.x < p.x ? -18 : 18), y: p.y + 3 };
  if (petLine(k.x, k.y, tp.x, tp.y)) return tp;
  for (let i = trail.length - 1; i >= 0; i -= 3) if (petLine(k.x, k.y, trail[i].x, trail[i].y)) return trail[i]; // the way you went
  return tp;
}
function khalJob(k, p) { // trouble Khaleesi wants to stand between you and
  if (p.tiptoe) return null; // she keeps quiet while you tiptoe
  const go = (x, y) => (petLine(k.x, k.y, x, y) ? { x, y } : { x: k.x, y: k.y }); // the way is blocked: she barks from there
  for (const id in life.npcs) {
    const n = life.npcs[id];
    if (!n.visible || n.path.length || k.guard[id] > 0) continue;
    if (Math.hypot(n.x - p.x, n.y - p.y) < tune.khal_guard_tiles * TS) {
      k.guard[id] = tune.khal_guard_cooldown;
      return { ...go(p.x + (n.x - p.x) * 0.45, p.y + (n.y - p.y) * 0.45 + 3), face: n.x, who: id };
    }
  }
  const b = life.bunnies.find(q => q.sneak && Math.hypot(q.x - p.x, q.y - p.y) < 7 * TS);
  return b ? { ...go(b.x + (k.x < b.x ? -15 : 15), b.y + 1), face: b.x, bunny: b } : null;
}
function barkAt(k) {
  const j = k.job || {};
  Object.assign(k, { mode: 'bark', t: 1.5, job: null, restT: 0, dir: j.face < k.x ? 'left' : 'right' });
  SND.sfx('bark'); addFloat('Woof! Woof!', k.x, k.y - 18);
  if (j.who) { const n = life.npcs[j.who]; addPart('text', n.x, n.y - 46, { text: KHAL_HELLO[j.who], vy: -7, life: 2.2, color: COL.k, delay: 0.7 }); }
  if (j.bunny) { const b = j.bunny; Object.assign(b, { sneak: false, mode: 'flee', tx: b.hx, ty: b.hy, dir: b.hx < b.x ? -1 : 1 }); }
  events.push({ type: 'bark', at: j.who || 'bunny' });
}
// Now and then a wild bunny creeps up to stare at the garden. It never takes anything.
function petLine(x0, y0, x1, y1, plots) { // can a pet walk straight there outside, without going through anything?
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 5));
  for (let i = 1; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, tx = Math.floor(x / TS), ty = Math.floor((y - 2) / TS);
    if (solidAt('out', tx, ty) || tileAt(tx, ty) === SEA || (plots && plotAt(tx, ty))) return false;
  }
  return true;
}
function updateSneak(dt) {
  if (scene !== 'play' || rng() >= dt / tune.bunny_sneak_seconds) return;
  if (life.bunnies.some(b => b.sneak) || !state.plots.some(pl => pl.crop && pl.b === 0)) return;
  const bed = PLACE.bedA, spots = [], choices = [];
  for (let y = bed.y - 2; y <= bed.y + bed.h + 1; y++) for (let x = bed.x - 2; x <= bed.x + bed.w + 1; x++) {
    if (x >= bed.x && x < bed.x + bed.w && y >= bed.y && y < bed.y + bed.h) continue;
    if (bunnyCanGo((x + 0.5) * TS, (y + 0.8) * TS)) spots.push({ x: (x + 0.5) * TS, y: (y + 0.8) * TS });
  }
  for (const b of life.bunnies) {
    if (b.hutch || b.follow > 0 || b.mode === 'flee') continue;
    for (const s of spots) if (Math.hypot(s.x - b.x, s.y - b.y) < 12 * TS && petLine(b.x, b.y, s.x, s.y, true)) choices.push({ b, s });
  }
  if (!choices.length) return;
  const { b, s } = choices[Math.floor(rng() * choices.length)];
  Object.assign(b, { mode: 'sneak', sneak: true, tx: s.x, ty: s.y, dir: s.x < b.x ? -1 : 1 });
}
// Carti and Sesame move between sunny spots together through the day, and sleep on the bed at night.
const CAT_SPOTS = {
  porch: { a: [11.4, 10.85], b: [12.35, 10.95], route: [[12.4, 11.3]] },
  pond: { a: [4.7, 11.6], b: [5.7, 11.65], route: [[10, 11.45], [7.3, 11.5]] },
  dock: { a: [30.4, 28.7], b: [31.35, 28.9], route: [[13.5, 18.5], [30.5, 18.5], [30.5, 27.4]] },
  bed: { a: [1.45, 3.1], b: [2.35, 3.5], route: [[13.5, 10.75]] },
};
const CAT_HUB = [13.5, 11.45];
const catPlaceFor = h => (h >= 24 || h < 6 ? 'bed' : h < 11 ? 'porch' : h < 15 ? 'pond' : h < 19 ? 'dock' : h < 21 ? 'porch' : 'bed');
function setCatsAt(place) {
  const s = CAT_SPOTS[place], inside = place === 'bed';
  life.catPlace = place; life.catPath = [];
  life.cats.forEach((c, i) => {
    const q = i ? s.b : s.a;
    Object.assign(c, { x: q[0] * TS, y: q[1] * TS, area: inside ? 'in' : 'out', pose: inside ? 'sleep' : 'loaf', poseT: 3 + i * 2, dir: i ? 'left' : 'right', mood: 'free', crumbs: [] });
    if (c.begT) c.begT = 0;
  });
}
function updateCats(dt) {
  const [a, b] = life.cats, want = catPlaceFor(hour());
  const away = c => { const h = catHome(c); return !!h && Math.hypot(h.x - c.x, h.y - c.y) > 3; };
  if (want !== life.catPlace && !life.catPath.length && a.area === 'out' && CAT_SPOTS[life.catPlace] && (away(a) || away(b) || b.target)) {
    if (away(a)) a.mood = 'home'; // time to move on: first they each head back to their own spot
    if (away(b) && !b.target) { b.begT = 0; b.mood = 'home'; }
  } else if (want !== life.catPlace && !life.catPath.length) {
    a.mood = b.mood = 'free'; b.begT = 0; a.crumbs.length = b.crumbs.length = 0;
    if (a.area === 'in' || !CAT_SPOTS[life.catPlace]) { setCatsAt(want); return; }
    const pts = [...CAT_SPOTS[life.catPlace].route.slice().reverse(), CAT_HUB, ...CAT_SPOTS[want].route];
    if (want !== 'bed') pts.push(CAT_SPOTS[want].a);
    life.catPath = pts.map(([x, y]) => ({ x: x * TS, y: y * TS })); life.catGoal = want;
  }
  if (life.catPath.length) {
    const t = life.catPath[0], sp = 1.8 * TS * dt;
    a.pose = b.pose = 'walk'; a.walk += dt * 8; b.walk += dt * 8;
    if (Math.abs(t.x - a.x) > 0.3) a.dir = t.x < a.x ? 'left' : 'right';
    if (moveToward(a, t.x, t.y, sp)) life.catPath.shift();
    const ddx = a.x - b.x, ddy = a.y - b.y, dd = Math.hypot(ddx, ddy);
    if (b.bonkT > 0) { b.bonkT -= dt; b.pose = 'sit'; }
    else if (dd > 12) { moveToward(b, a.x - ddx / dd * 12, a.y - ddy / dd * 12, sp * 1.15); b.dir = ddx < 0 ? 'left' : 'right'; maybeBonk(b, dt); }
    if (!life.catPath.length) {
      if (life.catGoal === 'bed') setCatsAt('bed');
      else { life.catPlace = life.catGoal; a.pose = b.pose = 'sit'; a.poseT = 2; b.poseT = 3; b.target = CAT_SPOTS[life.catGoal].b; }
    }
    return;
  }
  if (b.target && !(b.bonkT > 0)) { const q = b.target; b.pose = 'walk'; b.walk += dt * 8; if (moveToward(b, q[0] * TS, q[1] * TS, 1.8 * TS * dt)) { b.target = null; b.pose = 'sit'; } }
  updateCarti(a, dt); updateSesame(b, dt);
  for (const c of life.cats) {
    if (c.pose === 'walk' || c.mood !== 'free' || c.begT > 0 || c.bonkT > 0 || (c.poseT -= dt) > 0) continue;
    c.pose = ['sit', 'loaf', 'sleep', 'loaf'][Math.floor(vrand() * 4)]; c.poseT = 5 + vrand() * 6;
  }
}
function catHome(c) { // the cat's own place at the spot the two are lounging at
  const s = CAT_SPOTS[life.catPlace];
  if (!s) return null;
  const q = c === life.cats[0] ? s.a : s.b;
  return { x: q[0] * TS, y: q[1] * TS };
}
function playerNear(c, tiles) { // you, outside and close to where the cat lounges
  const h = catHome(c), p = state.player;
  return !!h && c.area === 'out' && state.area === 'out' && scene === 'play' && Math.hypot(p.x - h.x, p.y - h.y) < tiles * TS;
}
function catWalk(c, tx, ty, tilesPerSec, dt) { // a step toward a point; true on arrival
  c.pose = 'walk'; c.walk += dt * 8;
  if (Math.abs(tx - c.x) > 0.3) c.dir = tx < c.x ? 'left' : 'right';
  const done = moveToward(c, tx, ty, tilesPerSec * TS * dt);
  if (c.mood !== 'home') { // crumbs, to find the way back
    const l = c.crumbs[c.crumbs.length - 1];
    if (!l || Math.hypot(l.x - c.x, l.y - c.y) >= 6) { c.crumbs.push({ x: c.x, y: c.y }); if (c.crumbs.length > 200) c.crumbs.shift(); }
  }
  return done;
}
function catGoHome(c, dt) { // back to its spot, retracing its steps when something is in the way; true on arrival
  const h = catHome(c);
  if (!h) return true;
  if (c.area === 'out' && c.crumbs.length && !petLine(c.x, c.y, h.x, h.y)) {
    const q = c.crumbs[c.crumbs.length - 1];
    if (catWalk(c, q.x, q.y, 1.5, dt)) c.crumbs.pop();
    return false;
  }
  c.crumbs.length = 0;
  return catWalk(c, h.x, h.y, 1.5, dt);
}
function besideYou(c, dy, side) { // a spot right beside you the cat can walk straight to (side -1 left, 1 right), or null
  const p = state.player, s = side || (c.x < p.x ? -1 : 1);
  for (const k of [s, -s]) { const x = p.x + k * 12, y = p.y + dy; if (petLine(c.x, c.y, x, y)) return { x, y }; }
  return null;
}
function catSeen(c) { return c.area === state.area && Math.abs(c.x - cam.x - W / 2) < W / 2 + 16 && Math.abs(c.y - cam.y - H / 2) < H / 2 + 16; }
// Carti trots over and asks for pets, purrs louder with each one, and then, being a cat, has
// suddenly had enough and stalks off. Ignore him and he gives up on you.
function updateCarti(c, dt) {
  const p = state.player;
  if (c.sulkT > 0) c.sulkT -= dt;
  if (c.petT > 0 && (c.petT -= dt) <= 0) c.pets = 0;
  if (c.mood === 'home') {
    if (catGoHome(c, dt)) { c.mood = 'free'; c.pose = 'loaf'; c.poseT = 8; c.dir = p.x < c.x ? 'right' : 'left'; } // his back to you
    return;
  }
  if (!playerNear(c, 6)) { if (c.mood !== 'free') c.mood = 'home'; return; }
  if (c.mood === 'free') {
    if (c.sulkT > 0 || (c.wantT -= dt) > 0 || !petLine(c.x, c.y, p.x, p.y)) return; // even a nap ends when he wants a fuss
    Object.assign(c, { wantT: tune.carti_seek_seconds * (0.7 + rng() * 0.6), mood: 'come', askT: 15 });
    if (catSeen(c)) { SND.sfx('meow'); addFloat('Mrrp?', c.x, c.y - 14); }
    return;
  }
  if ((c.askT -= dt) <= 0) { c.mood = 'home'; if (catSeen(c)) addFloat('Carti gives up on you.', c.x, c.y - 14); return; }
  const t = besideYou(c, 1);
  if (!t) { c.mood = 'home'; return; } // you went where he can't follow
  if (Math.hypot(t.x - c.x, t.y - c.y) > 2.5) { c.mood = 'come'; catWalk(c, t.x, t.y, 2.4, dt); return; }
  if (c.mood !== 'ask') { c.mood = 'ask'; c.meowT = 0.6; }
  c.pose = 'sit'; c.dir = p.x < c.x ? 'left' : 'right';
  if ((c.meowT -= dt) <= 0) { c.meowT = 3.2; SND.sfx('meow', { pitch: 1.1 }); }
}
// Sesame barely notices a pat. Hold out a crop and she is your best friend, trailing after you
// for more until she is too full to move. She also walks into things. She is fine.
function updateSesame(c, dt) {
  const p = state.player;
  if (c.bonkT > 0) { c.bonkT -= dt; c.pose = 'sit'; return; }
  if (c.mood === 'home') {
    if (catGoHome(c, dt)) { c.mood = 'free'; c.pose = 'loaf'; c.poseT = 6; } else maybeBonk(c, dt);
    return;
  }
  if (!(c.begT > 0)) { // after a full-tummy nap away from her spot, she wanders back
    const h = catHome(c);
    if (h && c.area === 'out' && !c.target && c.pose !== 'sleep' && Math.hypot(h.x - c.x, h.y - c.y) > 3) c.mood = 'home';
    return;
  }
  const a = life.cats[0], side = a.mood === 'come' || a.mood === 'ask' ? (a.x < p.x ? 1 : -1) : 0; // the side Carti isn't on
  const t = playerNear(c, 6) && besideYou(c, 2, side);
  if ((c.begT -= dt) <= 0 || !t) { c.begT = 0; c.mood = 'home'; return; }
  if (Math.hypot(t.x - c.x, t.y - c.y) > 2.5) { catWalk(c, t.x, t.y, 2.2, dt); maybeBonk(c, dt); }
  else { c.pose = 'sit'; c.dir = p.x < c.x ? 'left' : 'right'; }
}
function maybeBonk(c, dt) {
  if (rng() >= tune.sesame_bonk_chance * dt) return;
  c.bonkT = 1.5; c.pose = 'sit'; c.x += c.dir === 'left' ? 2 : -2;
  if (catSeen(c)) { SND.sfx('bonk'); addPart('dizzy', c.x, c.y - 13, { life: 1.5, area: c.area }); addFloat('Bonk!', c.x, c.y - 19); }
}
function bunnyCanGo(x, y) {
  const tx = Math.floor(x / TS), ty = Math.floor((y - 2) / TS), t = tileAt(tx, ty);
  return t !== SEA && t !== SOIL && t !== DOCK && !solidAt('out', tx, ty) && !plotAt(tx, ty);
}
function updateBunny(b, dt) {
  const p = state.player;
  b.anim += dt;
  if (b.follow > 0) { // a fed bunny hops along behind you for a while
    b.follow -= dt;
    const d = DIRS[p.dir], tx = p.x - d[0] * 22 + ((b.k % 3) - 1) * 8, ty = p.y - d[1] * 16 + 2;
    if (Math.abs(tx - b.x) > 1) b.dir = tx < b.x ? -1 : 1;
    b.moving = !moveToward(b, tx, ty, tune.walk_speed * TS * 1.2 * dt) && Math.hypot(tx - b.x, ty - b.y) > 2;
    if (b.follow <= 0 || state.area !== 'out') { b.follow = 0; b.hx = b.x; b.hy = b.y; b.mode = 'sit'; b.t = 2; b.moving = false; }
    return;
  }
  const dist = Math.hypot(p.x - b.x, p.y - b.y);
  if (!b.hutch && state.area === 'out' && scene === 'play' && p.moving && !p.tiptoe && dist < tune.bunny_flee_tiles * TS && b.mode !== 'flee') {
    const ang = Math.atan2(b.y - p.y, b.x - p.x);
    for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
      const a = ang + off, tx = b.x + Math.cos(a) * 3 * TS, ty = b.y + Math.sin(a) * 3 * TS;
      if (bunnyCanGo(tx, ty)) { b.tx = tx; b.ty = ty; b.mode = 'flee'; b.sneak = false; b.dir = Math.cos(a) < 0 ? -1 : 1; break; }
    }
  }
  if (b.mode === 'sneak') { // creeping up on the garden, slow and careful
    b.moving = true;
    if (moveToward(b, b.tx, b.ty, 1.3 * TS * dt)) { b.mode = 'nibble'; b.t = 7; b.moving = false; b.dir = (PLACE.bedA.x + PLACE.bedA.w / 2) * TS < b.x ? -1 : 1; }
    return;
  }
  if (b.mode === 'hop' || b.mode === 'flee') {
    b.moving = true;
    if (moveToward(b, b.tx, b.ty, (b.mode === 'flee' ? 5.5 : 2.2) * TS * dt)) { b.mode = 'sit'; b.t = 1 + rng() * 2; b.moving = false; }
    return;
  }
  if ((b.t -= dt) <= 0) {
    b.sneak = false;
    const r = rng();
    if (r < 0.45) {
      const a = rng() * Math.PI * 2, rr = (b.hutch ? 0.4 + rng() * 0.8 : 0.5 + rng() * 1.8) * TS, tx = b.hx + Math.cos(a) * rr, ty = b.hy + Math.sin(a) * rr;
      if (bunnyCanGo(tx, ty)) { b.tx = tx; b.ty = ty; b.mode = 'hop'; b.dir = tx < b.x ? -1 : 1; } else b.t = 1;
    } else { b.mode = r < 0.75 ? 'nibble' : 'sit'; b.t = 1.5 + rng() * 3; }
  }
}
function creatureAt(tt) {
  const cx = (tt.x + 0.5) * TS, cy = (tt.y + 0.5) * TS;
  let best = null, bd = 12;
  for (const c of [life.dany, life.khal, ...life.cats, ...life.bunnies]) {
    if (c.area !== state.area) continue;
    const d = Math.hypot(c.x - cx, c.y - 5 - cy);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
function petCreature(c) {
  if (c.kind === 'bunny') {
    if (!c.hutch && state.inv.carrot > 0) {
      state.inv.carrot--; c.follow = tune.bunny_follow_seconds; c.mode = 'sit'; state.stats.fed++;
      addHearts(c.x, c.y - 12, 2); SND.sfx('squeak'); addFloat('Nom nom! It hops after you.', c.x, c.y - 20);
      events.push({ type: 'feed' });
    } else { addHearts(c.x, c.y - 12, 1); SND.sfx('squeak'); addFloat(c.hutch ? 'Such a soft bunny!' : 'Its nose twitches. Bunnies love carrots!', c.x, c.y - 20); }
    return;
  }
  if (c.kind === 'dany') petDany(c);
  if (c.kind === 'khal') {
    const back = c.own > 0; // off on her own: a pat brings her along again
    Object.assign(c, { mode: 'wag', t: 1.3, restT: 0 });
    if (back) Object.assign(c, { own: 0, spot: null, withYou: true, tagT: khalSpell(tune.khal_tag_along_seconds) });
    SND.sfx('yip'); addHearts(c.x, c.y - 16, 2);
    addFloat(back ? 'Khaleesi wags and trots along with you.' : 'Khaleesi snorts and leans on you.', c.x, c.y - 22);
  }
  if (c.id === 'carti') petCarti(c);
  if (c.id === 'sesame') petSesame(c);
  if (state.petDay[c.id] !== state.day) { state.petDay[c.id] = state.day; state.stats.petted++; }
  events.push({ type: 'pet', who: c.id });
}
function petHint(c) { // what Space will do to this creature, for the item bar
  if (c.bunny) return !c.hutch && state.inv.carrot > 0 ? 'feed it a carrot' : 'pet the bunny';
  const f = c.id === 'sesame' && foodInHand();
  if (f && f !== 'tulip') return 'feed Sesame a ' + itemName(f).toLowerCase();
  if (c.kind === 'dany' && life.sock && life.sock.with === 'dany') return 'get your sock back';
  return 'pet ' + c.name;
}
function foodInHand() { const s = SLOTS[state.sel]; return s.crop && state.inv[s.id] > 0 ? s.id : null; }
function petDany(d) {
  const happy = (text, n) => { Object.assign(d, { mode: 'spin', t: 0.9 }); SND.sfx('yip'); addHearts(d.x, d.y - 16, n); addFloat(text, d.x, d.y - 22); };
  if (life.sock && life.sock.with === 'dany') {
    const note = life.sock.note;
    life.sock = null; happy(note ? 'Dany drops your sock. Is that a note inside?' : 'Dany drops your sock. So proud!', 1); events.push({ type: 'sock' });
    if (note) danyNote();
  }
  else if (d.snubT > 0) { d.snubT = 0; happy('Fine. Dany allows one pat.', 2); }
  else if (d.mode !== 'cushion' && rng() < tune.dany_snub_chance) {
    Object.assign(d, { mode: 'snub', t: 1.6, snubT: 6, dir: state.player.x < d.x ? 'right' : 'left' }); // her back to you
    SND.sfx('back'); addFloat(SNUBS[Math.floor(vrand() * SNUBS.length)], d.x, d.y - 22);
  } else happy(state.scarf ? 'Dany twirls to show off her scarf!' : 'Dany does a happy spin!', 1);
}
function petCarti(c) {
  if (c.sulkT > 0) { SND.sfx('back'); addFloat('Carti ignores you. Such a cat.', c.x, c.y - 20); return; }
  const lo = tune.carti_pet_min, hi = Math.max(lo, tune.carti_pet_max);
  if (!c.limit) c.limit = lo + Math.floor(rng() * (hi - lo + 1));
  c.pets++; c.petT = 12;
  if (c.pets >= c.limit) { // ...and suddenly, enough
    Object.assign(c, { pets: 0, limit: 0, petT: 0, sulkT: tune.carti_sulk_seconds, mood: 'home' });
    SND.sfx('meow', { pitch: 0.75 }); addFloat('Enough! Carti stalks off.', c.x, c.y - 20);
    return;
  }
  c.pose = 'sit'; c.poseT = 4;
  if (playerNear(c, 6)) Object.assign(c, { mood: 'ask', askT: 10, meowT: 2.5 });
  SND.sfx('purr'); addHearts(c.x, c.y - 14, Math.min(3, c.pets));
  addFloat(c.pets === 1 ? 'Carti purrs. More, please!' : 'Carti purrs even louder!', c.x, c.y - 20);
}
const SESAME_NO = ['Sesame sniffs your hand. No food?', 'Sesame stares at your empty hands.', 'Sesame yawns. Is it dinner yet?'];
function petSesame(c) {
  const food = foodInHand();
  if (food === 'tulip') { SND.sfx('meow', { pitch: 1.4 }); addFloat('Achoo! Sesame does not eat flowers.', c.x, c.y - 20); return; }
  if (!food) {
    SND.sfx('meow', { pitch: 1.3 }); addFloat(SESAME_NO[Math.floor(vrand() * SESAME_NO.length)], c.x, c.y - 20);
    const has = ['radish', 'carrot', 'strawberry'].find(id => state.inv[id] > 0);
    if (has && c.hinted !== state.day) { c.hinted = state.day; banner(`Sesame only loves food! Pick a ${itemName(has).toLowerCase()} in your item bar, then ${kb('press Space', 'tap Use')} by her.`, 4.5); }
    return;
  }
  if (c.meals >= tune.sesame_meals_per_day) { SND.sfx('purr'); addFloat('Sesame is too full. Zzz...', c.x, c.y - 20); Object.assign(c, { pose: 'sleep', poseT: 12 }); return; }
  state.inv[food]--; c.meals++; c.lastFood = food; c.bonkT = 0; c.target = null;
  SND.sfx('munch'); addHearts(c.x, c.y - 14, 3);
  if (c.meals >= tune.sesame_meals_per_day) { Object.assign(c, { begT: 0, mood: 'free', pose: 'sleep', poseT: 20 }); addFloat('So full! Sesame flops over.', c.x, c.y - 20); }
  else { Object.assign(c, { begT: playerNear(c, 6) ? tune.sesame_follow_seconds : 0, pose: 'sit', mood: 'free' }); addFloat('Nom nom! Sesame wants more.', c.x, c.y - 20); }
  events.push({ type: 'feed', who: 'sesame', item: food });
}

// ---- The neighbours ----------------------------------------------------------------------------
const NPC_INFO = {
  mochi: { name: 'Mochi', pitch: 900, spots: { stall: [23.5, 17.45], home: [27.5, 15.55] } },
  pip: { name: 'Captain Pip', pitch: 430, spots: { dock: [31.5, 29.2] } },
  hazel: { name: 'Nana Hazel', pitch: 640, spots: { bench: [37.2, 8.8] } },
};
function npcPlaceFor(id, h) {
  if (h >= 24 || h < 5) return 'away';
  if (id === 'mochi') return h < 18 ? 'stall' : h < 22 ? 'home' : 'away';
  if (id === 'pip') return h >= tune.boat_hour && h < 23 ? 'dock' : 'away';
  return h < 22 ? 'bench' : 'away';
}
const NPC_ROUTES = {
  'mochi:stall>home': [[27.5, 17.45], [27.5, 15.55]],
  'mochi:home>away': [[27.5, 14.9]],
  'pip:dock>away': [[30.5, 28.6], [30.5, 18.5], [37.5, 18.5], [37.5, 17.2]],
  'hazel:bench>away': [[36, 7.7], [36, 7.2]],
};
function setNPCAt(n, place) {
  if (place === 'away') { n.visible = false; return; }
  const s = NPC_INFO[n.id].spots[place];
  n.x = s[0] * TS; n.y = s[1] * TS; n.visible = true;
}
function updateNPCs(dt) {
  const h = hour();
  for (const id in life.npcs) {
    const n = life.npcs[id];
    if (n.face > 0) n.face -= dt;
    if ((n.blink -= dt) < -0.15) n.blink = 2 + vrand() * 3;
    const want = npcPlaceFor(id, h);
    if (want !== n.place && !n.path.length) {
      const route = NPC_ROUTES[`${id}:${n.place}>${want}`];
      if (route && n.visible) { n.path = route.map(([x, y]) => ({ x: x * TS, y: y * TS })); n.goal = want; }
      else { n.place = want; setNPCAt(n, want); }
    }
    if (n.path.length) {
      n.walk += dt * 8;
      if (moveToward(n, n.path[0].x, n.path[0].y, 1.6 * TS * dt)) { n.path.shift(); if (!n.path.length) { n.place = n.goal; setNPCAt(n, n.goal); } }
    }
  }
}
function npcAt(tt) {
  const cx = (tt.x + 0.5) * TS, cy = (tt.y + 0.5) * TS;
  for (const id in life.npcs) { const n = life.npcs[id]; if (n.visible && Math.hypot(n.x - cx, n.y - 6 - cy) < 13) return n; }
  return null;
}

const TALK = {
  mochi: {
    intro: ["Oh! You must be {name}! I'm Mochi. Welcome to Petal Cove!", 'I planted some pink radishes on your farm as a welcome present. They should be ripe by now!', 'I run the seed stall here in the village. Come and see me whenever you need seeds.'],
    chat: [
      [0, 'Water your seeds every day and they grow overnight. Miss a day and they just wait for you. Plants are patient!'],
      [0, "Radishes are quick, carrots are the bunnies' favourite, strawberries keep on giving, and tulips... tulips are for people you love."],
      [0, "Captain Pip's boat comes in at five. Anything in the crate on the dock sails away, and he pays you while you sleep."],
      [0, 'Have you met Nana Hazel up at the lighthouse? She knits the softest scarves on the island.'],
      [1, "I love strawberries more than anything. Please don't tell the carrots."],
      [1, 'Dany waved at me today! Well, she wagged. That counts as a wave.'],
      [2, 'Khaleesi growled at my apron this morning. Then she sat on my foot. I think we are friends now.'],
      [2, 'When I was little I wanted to be a sailor like Pip. Then I discovered seeds!'],
      [3, 'The island feels warmer since you came. Like a spring that never ends.'],
      [4, "You're my favourite customer. Actually, you're my favourite person on the whole island!"],
    ],
    remember: "I'm still thinking about the {item} you gave me. You're so sweet!",
    loved: 'A {item}! My very favourite thing in the whole world! Thank you, {name}!',
    liked: 'Ooh, a {item}! Thank you, that is so kind!',
    okay: "A {item}? Thank you! I'll find a use for it.",
    again: 'You already gave me something today! Save it for tomorrow.',
    reward: ['I have a little present for you, {name}. Five pink tulip bulbs from my own garden!', 'Tulips are the best gift on the island. Nana Hazel adores them.'],
  },
  pip: {
    intro: ['Ahoy there! Captain Pip, at your service.', "I sail in every evening at five. Put your crops in the crate on the dock, and I'll pay you when I sail off at night.", 'Fair prices, always. On my whiskers.'],
    chat: [
      [0, 'The sea was calm today. Calm as a sleeping bunny.'],
      [0, 'I sail your harvest to the mainland every night. They go wild for island radishes over there.'],
      [0, "Carrots! Now there's a proper sailor's snack. Crunchy and orange, like a sunset."],
      [0, 'Look at that sky. Pink as a radish.', 18],
      [1, 'Those two black cats of yours sat on my dock all afternoon. Like a pair of little mooring posts.'],
      [1, "I've sailed all seven seas. Well, three. Well... mostly this one."],
      [2, 'Khaleesi barked at a crab today. The crab won, but she was very brave about it.'],
      [3, "See that light up on the point? Hazel's lamp has brought me home every night for forty years."],
      [4, "If you ever want to see the mainland, there's a seat on my boat for you. Dany too."],
    ],
    remember: 'That {item} you gave me? Finest gift a sailor ever got.',
    loved: "Blow me down, a {item}! You know the way to a sailor's heart!",
    liked: 'A {item}! Much obliged, matey.',
    okay: 'A {item}, eh? Thank you kindly.',
    again: 'One gift a day is plenty, matey. Keep the rest for the crate!',
    reward: ["You've been a true friend to this old sailor, {name}.", "From now on I'll pay you a little extra for everything in your crate. Friends' rates!"],
  },
  hazel: {
    intro: ["Hello, dear. I'm Hazel, but everyone calls me Nana.", 'I keep the lighthouse lamp burning, so the boats always find their way home.', "When the light sweeps over your farm at night, that's me saying goodnight."],
    chat: [
      [0, 'Pink tulips are my favourite. They remind me of being a young bunny.'],
      [0, "The island used to be covered in pink blossoms, you know. You're bringing them back."],
      [0, "If you stay up past midnight you'll sleep in. Be kind to yourself, dear."],
      [1, 'Knitting tip: always make a scarf a little longer than you think. Cozy needs room.'],
      [1, 'Your little Dany is a true princess. She let me pat her, very graciously.'],
      [2, "Walk softly around the wild bunnies {tiptoe}. They're shy, but they love carrots."],
      [3, 'When your farm is all grown, we should have a lantern evening up here. Like the old days.'],
      [4, "You've brought so much love to this little island. I'm proud of you, dear."],
    ],
    remember: 'The {item} you brought me is sitting in my window, dear. It makes me smile.',
    loved: "Oh, a {item}! It's just like the ones I grew as a girl. Thank you, dear.",
    liked: 'How lovely, a {item}. Thank you, dear.',
    okay: 'A {item}. How thoughtful of you.',
    again: 'You spoil me, dear. One gift a day is quite enough.',
    reward: ['I knitted something for Dany. A little pink scarf! Every princess needs one.', 'There. She looks like royalty, and she knows it.'],
  },
};
const LIKES = { mochi: { loved: ['strawberry'], liked: ['tulip', 'radish'] }, pip: { loved: ['carrot'], liked: ['shell', 'radish'] }, hazel: { loved: ['tulip'], liked: ['strawberry', 'shell'] } };
function hearts(id) { return Math.min(5, Math.floor(state.friends[id].pts / tune.heart_points)); }
function addFriend(id, pts) {
  const f = state.friends[id], before = hearts(id);
  f.pts = Math.min(tune.heart_points * 5, f.pts + pts);
  const after = hearts(id);
  if (after > before) banner(`${NPC_INFO[id].name} likes you more: ${after} heart${after > 1 ? 's' : ''}!`, 3);
}
function checkReward(id, L) {
  const f = state.friends[id];
  if (f.rewarded || hearts(id) < tune.reward_hearts) return;
  f.rewarded = true;
  TALK[id].reward.forEach(text => L.push({ who: id, text }));
  if (id === 'mochi') state.inv.tulipSeed += 5;
  if (id === 'pip') state.pipBonus = true;
  if (id === 'hazel') state.scarf = true;
  events.push({ type: 'present', from: id });
}
function talkLines(id) {
  const f = state.friends[id], T = TALK[id], L = [], say = text => L.push({ who: id, text });
  if (!f.met) { T.intro.forEach(say); f.met = true; }
  else {
    if (!f.told && f.last && f.lastDay < state.day) { say(T.remember.replace('{item}', itemName(f.last).toLowerCase())); f.told = true; }
    const h = hearts(id), hr = hour();
    const pool = T.chat.filter(c => c[0] <= h && (!c[2] || hr >= c[2]));
    say(pool[f.chat % pool.length][1]); f.chat++;
  }
  if (f.talkDay !== state.day) { f.talkDay = state.day; addFriend(id, tune.talk_points); }
  checkReward(id, L);
  return L;
}
function giftLines(id, item) {
  const f = state.friends[id], T = TALK[id], L = [];
  if (f.giftDay === state.day) { L.push({ who: id, text: T.again }); return L; }
  const kind = LIKES[id].loved.includes(item) ? 'loved' : LIKES[id].liked.includes(item) ? 'liked' : 'okay';
  const same = f.last === item;
  state.inv[item]--; state.stats.gifts++;
  Object.assign(f, { giftDay: state.day, last: item, lastDay: state.day, told: false });
  L.push({ who: id, text: T[kind].replace('{item}', itemName(item).toLowerCase()) });
  if (same && kind === 'loved') L.push({ who: id, text: 'You remembered what I love most!' });
  addFriend(id, tune['gift_' + kind]);
  const n = life.npcs[id];
  addHearts(n.x, n.y - 26, kind === 'loved' ? 3 : kind === 'liked' ? 2 : 1);
  checkReward(id, L);
  events.push({ type: 'gift', who: id, item, kind });
  return L;
}

// ---- Little effects ------------------------------------------------------------------------------
function addPart(kind, x, y, o) { parts.push(Object.assign({ kind, x, y, vx: 0, vy: 0, g: 0, t: 0, life: 1, delay: 0, area: state.area }, o)); }
function addHearts(x, y, n = 1) { for (let i = 0; i < n; i++) addPart('heart', x + (i - (n - 1) / 2) * 8, y, { vy: -16, life: 1.1, delay: i * 0.12 }); SND.sfx('heart'); }
function addFloat(text, x, y, color) { addPart('text', x, y, { text, vy: -9, life: 1.8, color: color || COL.k }); }
function addPop(item, tx, ty) { const p = state.player; addPart('item', (tx + 0.5) * TS, (ty + 0.5) * TS, { item, vx: (p.x - (tx + 0.5) * TS) * 1.6, vy: -70, g: 190, life: 0.6 }); }
function addSplash(tx, ty) { for (let i = 0; i < 9; i++) { const a = vrand() * Math.PI * 2; addPart('drop', (tx + 0.5) * TS, (ty + 0.6) * TS, { vx: Math.cos(a) * 24, vy: Math.sin(a) * 12 - 24, g: 130, life: 0.35 + vrand() * 0.2 }); } }
function addPuff(tx, ty) { for (let i = 0; i < 6; i++) { const a = vrand() * Math.PI * 2; addPart('dirt', (tx + 0.5) * TS, (ty + 0.7) * TS, { vx: Math.cos(a) * 18, vy: -10 - vrand() * 14, g: 80, life: 0.35 + vrand() * 0.15 }); } }
function addZ(x, y, area) { addPart('z', x, y, { vx: 5, vy: -8, life: 1.6, area }); }
function updateParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i];
    if (q.delay > 0) { q.delay -= dt; continue; }
    q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt;
    if (q.t >= q.life) parts.splice(i, 1);
  }
}

// ---- The lantern evening: everyone gathers at the lighthouse -------------------------------------
function startCelebration() {
  state.celebrated = true; ui = null; bannerMsg = null;
  if (state.min < 20 * 60) state.min = 20 * 60;
  const at = (o, x, y) => { o.x = x * TS; o.y = y * TS; };
  const p = state.player; at(p, 36, 9.7); p.dir = 'up'; p.moving = false;
  const d = life.dany; Object.assign(d, { area: 'out', mode: 'sit', dir: 'right' }); at(d, 34.9, 9.8);
  const k = life.khal; Object.assign(k, { mode: 'idle', t: 999, dir: 'right' }); at(k, 33.7, 9.4);
  life.catPath = []; life.catPlace = 'party';
  life.cats.forEach((c, i) => { Object.assign(c, { area: 'out', pose: 'sit', target: null }); at(c, 38.4 + i * 0.9, 9.6 + i * 0.1); });
  for (const [id, x, y] of [['hazel', 36.1, 7.75], ['mochi', 34.3, 8.4], ['pip', 37.9, 8.0]]) { const n = life.npcs[id]; Object.assign(n, { visible: true, path: [], place: 'party' }); at(n, x, y); }
  const spots = [[32.8, 8.2], [40.2, 8.6], [33.1, 10.6], [39.6, 10.7], [35.1, 11.0], [37.3, 11.1], [41.0, 9.6], [32.2, 9.6], [36.2, 11.6], [38.6, 7.6], [34.4, 7.4], [40.6, 7.2]];
  life.bunnies.forEach((b, i) => { const s = spots[i % spots.length]; at(b, s[0] + (i >= spots.length ? 0.5 : 0), s[1]); Object.assign(b, { mode: 'sit', follow: 0, moving: false, dir: s[0] < 36 ? 1 : -1 }); });
  cele = { t: 0, phase: 'gather', lanterns: [], sparks: [], spawnT: 0.5, fwT: 2 };
  scene = 'celebrate'; SND.sfx('fanfare');
  events.push({ type: 'celebrate', day: state.day });
}
function celeLines() {
  return [
    { who: 'hazel', text: 'There you are, {name}! Look at your farm, all pink and blooming. Petal Cove has never looked so lovely.' },
    { who: 'mochi', text: 'We wanted to say thank you. The whole island is cozier with you here!' },
    { who: 'pip', text: 'Lanterns up, everyone! For the finest farmer on all the seas!' },
    { who: 'hazel', text: 'Whenever this light sweeps over your farm, dear, remember that you are home.' },
  ];
}
function firework() {
  const x = PLACE.lamp.x + (vrand() - 0.5) * 220, y = 30 + vrand() * 50, c = [COL.P, COL.p, COL.w, COL.y, COL.a, COL.r][Math.floor(vrand() * 6)];
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, sp = 30 + vrand() * 22; cele.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 1 + vrand() * 0.6, c }); }
  SND.sfx('firework');
}
function updateCelebrate(dt) {
  const c = cele;
  c.t += dt;
  updatePetals(dt); updateParticles(dt);
  if (c.phase === 'gather' && c.t > 1.6) {
    c.phase = 'talk';
    openTalk(null, celeLines(), () => {
      c.phase = 'note';
      openLetter('A note for you', CONFIG.closing_note, () => {
        c.phase = 'done'; state.gained = `Built the pink farmhouse and lit the lanterns on day ${state.day}`;
        scene = 'results'; saveGame();
      });
    });
  } else if (ui) updateUI(dt);
  if (c.phase !== 'gather') {
    if ((c.spawnT -= dt) <= 0 && c.lanterns.length < 36) {
      const crowd = [state.player, life.dany, life.npcs.mochi, life.npcs.pip, life.npcs.hazel, ...life.bunnies];
      const who = crowd[Math.floor(vrand() * crowd.length)];
      c.lanterns.push({ x: who.x + (vrand() - 0.5) * 8, y: who.y - 20, ph: vrand() * 6.3, t: 0 });
      c.spawnT = 0.3 + vrand() * 0.4;
    }
    if ((c.fwT -= dt) <= 0) { firework(); c.fwT = 1.2 + vrand() * 1.2; }
  }
  for (let i = c.lanterns.length - 1; i >= 0; i--) { const l = c.lanterns[i]; l.t += dt; l.y -= 10 * dt; l.x += Math.sin(l.t * 1.3 + l.ph) * 5 * dt; if (l.t > 16) c.lanterns.splice(i, 1); }
  for (let i = c.sparks.length - 1; i >= 0; i--) { const s = c.sparks[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 26 * dt; s.vx *= 0.985; if (s.t > s.life) c.sparks.splice(i, 1); }
}
