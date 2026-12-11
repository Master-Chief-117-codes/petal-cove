// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does a pink, bunny-filled island farm with her own pets feel cozy and personal enough that she wants to play "just one more day"?
// Date: 2026-12-10
// The farm's rules: the day clock, crops and the bag, the crate and the boat, Mochi's stall, the
// upgrade board, the night summary, saving, the first-day nudges, and every scene's controls.
'use strict';

const SLOTS = [
  { id: 'can', name: 'Watering can' },
  { id: 'radishSeed', name: 'Pink radish seeds', seed: 'radish' },
  { id: 'carrotSeed', name: 'Carrot seeds', seed: 'carrot' },
  { id: 'strawberrySeed', name: 'Strawberry seeds', seed: 'strawberry' },
  { id: 'tulipSeed', name: 'Pink tulip bulbs', seed: 'tulip' },
  { id: 'radish', name: 'Pink radish', plural: 'Pink radishes', crop: 'radish' },
  { id: 'carrot', name: 'Carrot', plural: 'Carrots', crop: 'carrot' },
  { id: 'strawberry', name: 'Strawberry', plural: 'Strawberries', crop: 'strawberry' },
  { id: 'tulip', name: 'Pink tulip', plural: 'Pink tulips', crop: 'tulip' },
  { id: 'shell', name: 'Pink shell', plural: 'Pink shells' },
];
const CROP_IDS = ['radish', 'carrot', 'strawberry', 'tulip'];
const SELL_IDS = ['radish', 'carrot', 'strawberry', 'tulip', 'shell'];
const slotOf = id => SLOTS.find(s => s.id === id);
const seedPrice = c => tune[c + '_seed_price'];
const sellPrice = id => tune[id + '_sell'];
const growDays = c => tune[c + '_days'];
const itemName = (id, n = 1) => (n === 1 ? slotOf(id).name : slotOf(id).plural);
const slotIcon = s => (s.seed ? SPR.packet[s.seed] : s.id === 'can' ? SPR.icon.can : SPR.icon[s.id]);

// The gentle goal: three upgrades, each built overnight.
const UPGRADES = [
  { name: 'Bigger garden', cost: () => tune.garden_cost, what: '15 more squares of soil', done: 'The builders dug you a second garden bed!' },
  { name: 'Bunny hutch', cost: () => tune.hutch_cost, what: 'bunnies move in and leave seed gifts', done: 'The bunny hutch is ready, and three bunnies moved in!' },
  { name: 'Pink farmhouse', cost: () => tune.farmhouse_cost, what: 'a pink roof, a porch swing, a cozy home', done: 'Your cottage is now a pink farmhouse!' },
];

let ui = null;          // the open chat or menu: the clock waits while one is open
let bannerMsg = null;   // a short message at the top of the screen
let night = null;       // the night summary on screen
let lastSeed = 'radishSeed', lastAct = '';
let titleSel = 0, titleSave = null, createSel = 0, draftName = '', pauseSel = 0, pauseSure = false;
let noteT = 0;          // counts down to Dany's note opening, once she has given the sock back

function newState() {
  const s = {
    t: 0, day: 1, min: tune.wake_hour * 60, coins: tune.start_coins,
    name: 'Farmer', look: { hair: 0, color: 0, skin: 0 },
    inv: { can: 1, radishSeed: tune.start_radish_seeds, carrotSeed: 0, strawberrySeed: 0, tulipSeed: 0, radish: 0, carrot: 0, strawberry: 0, tulip: 0, shell: 0 },
    sel: 1, crate: { radish: 0, carrot: 0, strawberry: 0, tulip: 0, shell: 0 },
    plots: [], upgrades: 0, pending: 0, friends: {}, shells: [], basket: null,
    stats: { harvested: 0, earned: 0, gifts: 0, petted: 0, fed: 0 },
    petDay: {}, letterRead: false, celebrated: false, scarf: false, pipBonus: false, tut: 0, gained: '',
    eggs: { note: false, bottle: false }, // the love notes found so far: Dany's, and the one in the bottle
    area: 'in', player: { x: PLACE.inStart.x * TS, y: PLACE.inStart.y * TS, dir: 'down', moving: false, walk: 0, tiptoe: false, tool: null },
  };
  for (const id of ['mochi', 'pip', 'hazel']) s.friends[id] = { pts: 0, met: false, talkDay: 0, giftDay: 0, last: null, lastDay: 0, told: true, rewarded: false, chat: 0 };
  for (const b of [PLACE.bedA, PLACE.bedB]) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++)
    s.plots.push({ x, y, b: b === PLACE.bedB ? 1 : 0, crop: null, g: 0, wet: false });
  const welcome = [[12, 12], [12, 13], [12, 14], [11, 12], [11, 13], [11, 14]]; // Mochi's welcome radishes, ripe
  for (let i = 0; i < Math.min(6, tune.welcome_radishes); i++) {
    const p = s.plots.find(q => q.x === welcome[i][0] && q.y === welcome[i][1]);
    p.crop = 'radish'; p.g = tune.radish_days;
  }
  spawnShells(s, tune.shells_per_day);
  return s;
}
function spawnShells(s, n) {
  const tiles = WORLD.beachTiles;
  if (!tiles.length) return;
  for (let k = 0; k < n && s.shells.length < 10; k++) for (let tries = 0; tries < 12; tries++) {
    const t = tiles[Math.floor(rng() * tiles.length)];
    if (!s.shells.some(q => q.x === t.x && q.y === t.y)) { s.shells.push({ x: t.x, y: t.y }); break; }
  }
}
function plotAt(tx, ty) {
  for (const p of state.plots) if (p.x === tx && p.y === ty) return p.b === 0 || state.upgrades >= 1 ? p : null;
  return null;
}

// ---- The clock: 6 AM to midnight in tune.day_seconds; past 2 AM you fall asleep -------------
const hour = () => state.min / 60;
function clockText(min = state.min) {
  const m = Math.floor(min / 10) * 10 % 1440, h = Math.floor(m / 60), mm = m % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
const isNight = () => { const h = state ? hour() % 24 : 12; return h >= 19 || h < 5.5; };
function advanceTime(dt) {
  const before = state.min;
  state.min += dt * 1080 / tune.day_seconds;
  const boat = tune.boat_hour * 60;
  if (before < boat && state.min >= boat) { SND.sfx('horn'); banner("Captain Pip's boat is in! Whatever is in the crate sells tonight.", 4); }
  if (before < 1440 && state.min >= 1440) banner("It's midnight, and Dany is yawning. Time for bed soon.", 4);
  if (state.min >= 1560) { banner('You dozed off...', 2); goToSleep(true); }
}
function banner(text, secs = 3) { bannerMsg = { text, t: secs }; }

// ---- What Space does on the highlighted square ------------------------------------------------
function targetTile() {
  const pt = playerTile();
  if (mouse.on && vt - mouse.moved < 2.5 && scene === 'play') {
    const tx = Math.floor((mouse.x + cam.x) / TS), ty = Math.floor((mouse.y + cam.y) / TS);
    if (Math.abs(tx - pt.x) <= 1 && Math.abs(ty - pt.y) <= 1 && (tx !== pt.x || ty !== pt.y)) return { x: tx, y: ty };
  }
  const d = DIRS[state.player.dir];
  return { x: pt.x + d[0], y: pt.y + d[1] };
}
function pickSeed() {
  const s = SLOTS[state.sel];
  if (s.seed) return state.inv[s.id] > 0 ? s.id : null; // the seeds she picked, or none
  if (state.inv[lastSeed] > 0) return lastSeed;
  const any = SLOTS.find(q => q.seed && state.inv[q.id] > 0);
  return any ? any.id : null;
}
function plotAction(pl) {
  if (pl.crop && pl.g >= growDays(pl.crop)) return { hint: 'harvest', row: true, run: () => harvest(pl) };
  const s = SLOTS[state.sel];
  if (!pl.crop) {
    if (s.id === 'can') return pl.wet ? null : { hint: 'water', row: true, run: () => water(pl) };
    const seed = pickSeed();
    if (!seed) return { hint: 'no seeds left', run: () => { banner(s.seed ? `No ${s.name.toLowerCase()} left. Mochi sells them at her stall.` : 'No seeds left. Mochi sells them at her stall in the village.'); SND.sfx('no'); } };
    return { hint: 'plant ' + slotOf(seed).name.toLowerCase(), row: true, run: () => plant(pl, seed) };
  }
  if (!pl.wet) return { hint: 'water', row: true, run: () => water(pl) };
  const left = growDays(pl.crop) - pl.g;
  return { hint: 'growing', run: () => banner(`Watered! ${left} more night${left > 1 ? 's' : ''} until it's ripe.`, 2.5) };
}
function targetAction(tt, hold) {
  if (state.area === 'in') {
    if (hold) return null;
    if (tt.x >= 1 && tt.x <= 2 && tt.y >= 2 && tt.y <= 4) return { hint: 'go to sleep', run: askSleep };
    const c = creatureAt(tt), tb = PLACE.table;
    if (c) return { hint: petHint(c), run: () => petCreature(c) };
    if (tt.y === tb.y && tt.x >= tb.x && tt.x < tb.x + tb.w && (state.eggs.note || state.eggs.bottle)) return { hint: 'read your notes', run: readNotes };
    return null;
  }
  if (!hold) {
    let n = npcAt(tt);
    const st = PLACE.stall;
    if (!n && tt.x >= st.x && tt.x < st.x + st.w && tt.y >= st.y && tt.y < st.y + st.h && life.npcs.mochi.visible && life.npcs.mochi.place === 'stall') n = life.npcs.mochi;
    if (n) return { hint: 'talk to ' + NPC_INFO[n.id].name, run: () => meetNeighbour(n.id) };
  }
  const pl = plotAt(tt.x, tt.y), pa = pl && plotAction(pl);
  if (pa && (!hold || pa.row)) return pa;
  if (hold) return null;
  const c = creatureAt(tt);
  if (c) return { hint: petHint(c), run: () => petCreature(c) };
  if (tt.x === PLACE.crate.x && tt.y === PLACE.crate.y) return { hint: 'open the crate', run: openCrate };
  if (tt.x === PLACE.board.x && tt.y === PLACE.board.y) return { hint: 'farm upgrades', run: openBoard };
  if (tt.x === PLACE.door.x && tt.y === PLACE.door.y) return { hint: 'go inside', run: enterHouse };
  const sock = life.sock;
  if (sock && sock.with === 'ground' && sock.x === tt.x && sock.y === tt.y) return { hint: 'pick up your sock', run: () => pickups(tt) };
  if (state.shells.some(s => s.x === tt.x && s.y === tt.y)) return { hint: 'pick up the shell', run: () => pickups(tt) };
  if (state.basket && tt.x === PLACE.basket.x && tt.y === PLACE.basket.y) return { hint: 'open the basket', run: () => pickups(tt) };
  if (bottleOut() && tt.x === PLACE.bottle.x && tt.y === PLACE.bottle.y) return { hint: 'pick up the bottle', run: () => pickups(tt) };
  if (tt.x === PLACE.loveTree.x && tt.y === PLACE.loveTree.y) return { hint: 'look closer', run: () => openKeep('tree') };
  return pa || null;
}
function act(hold) {
  const a = targetAction(targetTile(), hold);
  if (!a) return false;
  a.run();
  return true;
}
function harvest(pl) {
  const crop = pl.crop;
  state.inv[crop]++; state.stats.harvested++;
  addPop(crop, pl.x, pl.y); SND.sfx('harvest');
  if (crop === 'strawberry') pl.g = Math.max(1, growDays('strawberry') - tune.strawberry_regrow_days); // the plant stays and fruits again
  else { pl.crop = null; pl.g = 0; }
  events.push({ type: 'harvest', crop });
}
function plant(pl, seedId) {
  pl.crop = slotOf(seedId).seed; pl.g = 0; state.inv[seedId]--; lastSeed = seedId;
  addPuff(pl.x, pl.y); SND.sfx('plant');
  events.push({ type: 'plant', crop: pl.crop });
}
function water(pl) {
  pl.wet = true; addSplash(pl.x, pl.y); SND.sfx('water');
  state.player.tool = { x: pl.x, y: pl.y, t: 0.35 };
}
function pickups(t) { // shells, Dany's hidden sock, the hutch gift and the bottle: walk over them or press Space
  const i = state.shells.findIndex(s => s.x === t.x && s.y === t.y);
  if (i >= 0) { state.shells.splice(i, 1); state.inv.shell++; SND.sfx('pop'); addFloat('+1 pink shell', (t.x + 0.5) * TS, t.y * TS); }
  const sock = life.sock;
  if (sock && sock.with === 'ground' && sock.x === t.x && sock.y === t.y) {
    life.sock = null; SND.sfx('pop'); events.push({ type: 'sock' });
    addFloat(sock.note ? 'Found your sock! Is that a note inside?' : 'Found your sock!', (t.x + 0.5) * TS, t.y * TS);
    if (sock.note) danyNote();
  }
  if (bottleOut() && t.x === PLACE.bottle.x && t.y === PLACE.bottle.y) { state.eggs.bottle = true; openKeep('bottle'); }
  const b = state.basket;
  if (b && t.x === PLACE.basket.x && t.y === PLACE.basket.y) {
    state.inv[b.crop + 'Seed'] += b.n; state.basket = null; SND.sfx('harvest');
    banner(`The hutch bunnies left you ${b.n} ${slotOf(b.crop + 'Seed').name.toLowerCase()}!`, 3);
  }
}
// ---- The little love notes: a heart carved in the tree by the pond, a note in the first sock Dany
// steals, and a message in a bottle on the beach. Their words are at the top of config.js.
const bottleOut = () => state.day >= tune.bottle_day && !state.eggs.bottle; // washed up, waiting on the beach
function openKeep(kind) { ui = { type: 'keep', kind, t: 0 }; SND.sfx('love'); } // the bottle's note, or the carving
function danyNote() { state.eggs.note = true; noteT = 1.2; } // it opens a moment after the sock comes back
function openDanyNote() { openLetter('A note tucked in your sock', CONFIG.dany_note); SND.sfx('love'); }
function readNotes() { // the notes you found sit on the cottage table
  const opts = [];
  if (state.eggs.bottle) opts.push({ label: 'The message in a bottle', fn: () => openKeep('bottle') });
  if (state.eggs.note) opts.push({ label: "Dany's note", fn: openDanyNote });
  if (opts.length === 1) { opts[0].fn(); return; }
  ui = { type: 'menu', title: 'Read which note?', options: [...opts, { label: 'Not now', fn: null }], sel: 0 };
}
function selectSlot(i) { state.sel = (i + SLOTS.length * 4) % SLOTS.length; SND.sfx('move'); }

// ---- Neighbours, the stall, the crate, the board, letters --------------------------------------
function meetNeighbour(id) {
  const f = state.friends[id], n = life.npcs[id];
  n.face = 8;
  if (!f.met) { openTalk(id); return; }
  const s = SLOTS[state.sel], giftable = (s.crop || s.id === 'shell') && state.inv[s.id] > 0;
  const opts = [];
  if (id === 'mochi') opts.push({ label: 'Buy seeds', fn: openShop });
  opts.push({ label: 'Chat', fn: () => openTalk(id) });
  if (giftable) opts.push({ label: 'Give a ' + s.name.toLowerCase(), fn: () => openTalk(id, giftLines(id, s.id)) });
  if (opts.length === 1) { opts[0].fn(); return; }
  opts.push({ label: 'Bye for now', fn: null });
  ui = { type: 'menu', title: NPC_INFO[id].name, who: id, options: opts, sel: 0 };
}
function openTalk(id, lines, after) { ui = { type: 'talk', lines: lines || talkLines(id), i: 0, shown: 0, after }; }
function openShop() { ui = { type: 'shop', sel: 0, qty: 1, msg: '', msgT: 0 }; }
function openCrate() {
  const s = SLOTS[state.sel];
  let sel = SELL_IDS.indexOf(s.id);
  if (sel < 0 || state.inv[s.id] <= 0) sel = Math.max(0, SELL_IDS.findIndex(id => state.inv[id] > 0));
  ui = { type: 'crate', sel };
}
function openBoard() { ui = { type: 'board', msg: '' }; }
function openLetter(title, text, after) { ui = { type: 'letter', title, text, after }; }
function crateValue() { return SELL_IDS.reduce((sum, id) => sum + state.crate[id] * sellPrice(id), 0); }

function updateUI(dt) {
  const ok = pressed('Space') || pressed('Enter') || pressed('KeyE') || mouse.click;
  const back = pressed('Escape');
  const up = pressed('ArrowUp') || pressed('KeyW'), dn = pressed('ArrowDown') || pressed('KeyS');
  const lf = pressed('ArrowLeft') || pressed('KeyA'), rt = pressed('ArrowRight') || pressed('KeyD');
  const u = ui;
  if (u.type === 'talk') {
    const line = u.lines[u.i], full = fillName(line.text).length, before = Math.floor(u.shown);
    u.shown = Math.min(full, u.shown + dt * tune.text_speed);
    if (Math.floor(u.shown) > before && Math.floor(u.shown) % 2 === 0) SND.sfx('blip', { pitch: (NPC_INFO[line.who] || {}).pitch });
    if (ok || back) {
      if (u.shown < full) u.shown = full;
      else { u.i++; u.shown = 0; if (u.i >= u.lines.length) { ui = null; if (u.after) u.after(); } }
    }
  } else if (u.type === 'menu') {
    if (up) { u.sel = (u.sel + u.options.length - 1) % u.options.length; SND.sfx('move'); }
    if (dn) { u.sel = (u.sel + 1) % u.options.length; SND.sfx('move'); }
    if (back) { ui = null; SND.sfx('back'); }
    else if (ok) { const o = u.options[u.sel]; ui = null; SND.sfx('ok'); if (o.fn) o.fn(); }
  } else if (u.type === 'shop') {
    if (up) { u.sel = (u.sel + 3) % 4; SND.sfx('move'); }
    if (dn) { u.sel = (u.sel + 1) % 4; SND.sfx('move'); }
    if (lf) { u.qty = Math.max(1, u.qty - 1); SND.sfx('move'); }
    if (rt) { u.qty = Math.min(20, u.qty + 1); SND.sfx('move'); }
    if (u.msgT > 0) u.msgT -= dt;
    if (back) { ui = null; SND.sfx('back'); }
    else if (ok) {
      const c = CROP_IDS[u.sel], cost = seedPrice(c) * u.qty;
      if (state.coins >= cost) {
        state.coins -= cost; state.inv[c + 'Seed'] += u.qty; SND.sfx('coin');
        state.sel = SLOTS.findIndex(s => s.id === c + 'Seed');
        u.msg = `Thank you! ${u.qty} ${slotOf(c + 'Seed').name.toLowerCase()} for you.`; u.msgT = 2;
      } else { SND.sfx('no'); u.msg = `You need ${cost - state.coins} more coins for that.`; u.msgT = 2; }
    }
  } else if (u.type === 'crate') {
    if (up) { u.sel = (u.sel + 4) % 5; SND.sfx('move'); }
    if (dn) { u.sel = (u.sel + 1) % 5; SND.sfx('move'); }
    const id = SELL_IDS[u.sel];
    if (rt && state.inv[id] > 0) { state.inv[id]--; state.crate[id]++; SND.sfx('pop'); }
    if (lf && state.crate[id] > 0) { state.crate[id]--; state.inv[id]++; SND.sfx('move'); }
    if ((pressed('Space') || mouse.click) && state.inv[id] > 0) { state.crate[id] += state.inv[id]; state.inv[id] = 0; SND.sfx('pop'); events.push({ type: 'crate' }); }
    if (back || pressed('Enter')) { ui = null; SND.sfx('back'); }
  } else if (u.type === 'board') {
    if (back) { ui = null; SND.sfx('back'); }
    else if (ok) {
      if (state.pending) { u.msg = 'The builders are coming tonight while you sleep!'; SND.sfx('move'); }
      else if (state.upgrades >= 3) { ui = null; }
      else {
        const up_ = UPGRADES[state.upgrades], cost = up_.cost();
        if (state.coins >= cost) {
          state.coins -= cost; state.pending = state.upgrades + 1; SND.sfx('fanfare');
          u.msg = 'Paid! It will be built tonight while you sleep.'; events.push({ type: 'upgrade', name: up_.name });
        } else { SND.sfx('no'); u.msg = `You need ${cost - state.coins} more coins. Keep growing!`; }
      }
    }
  } else if (u.type === 'letter' || u.type === 'keep') { // a moment's pause first, so a quick tap can't skip it unread
    u.t = (u.t || 0) + dt;
    if (u.t > 0.5 && (ok || back)) { ui = null; SND.sfx('ok'); if (u.after) u.after(); }
  }
}
const fillName = t => t.replace(/\{name\}/g, state.name).replace(/\{tiptoe\}/g, kb('by holding Shift', 'by pushing the stick just a little'));

// ---- Play ------------------------------------------------------------------------------------
function updatePlay(dt) {
  updatePetals(dt);
  if (fadeT > 0) fadeT -= dt;
  if (ui) { updateUI(dt); updateParticles(dt); return; } // the clock waits while you talk or shop
  if (pressed('KeyP') || pressed('Escape')) { scene = 'pause'; pauseSel = 0; pauseSure = false; SND.sfx('move'); return; }
  state.t += dt;
  advanceTime(dt);
  if (scene !== 'play') return;
  if (noteT > 0 && (noteT -= dt) <= 0) openDanyNote();
  for (let i = 0; i < 10; i++) if (pressed('Digit' + ((i + 1) % 10))) selectSlot(i);
  if (mouse.wheel) selectSlot(state.sel + mouse.wheel);
  let click = mouse.click;
  if (click) { const k = hotbarSlotAt(mouse.x, mouse.y); if (k >= 0) { selectSlot(k); click = false; } }
  updatePlayer(dt);
  const t = targetTile(), key = state.area + t.x + ',' + t.y;
  if (pressed('Space') || pressed('KeyE') || pressed('Enter') || click) { act(false); lastAct = key; }
  else if ((down.has('Space') || down.has('KeyE')) && key !== lastAct) { if (act(true)) lastAct = key; }
  if (state.player.tool && (state.player.tool.t -= dt) <= 0) state.player.tool = null;
  updateLife(dt);
  updateParticles(dt);
  updateTutorial();
  checkCelebration();
  if (bannerMsg && (bannerMsg.t -= dt) <= 0) bannerMsg = null;
}

function askSleep() {
  ui = { type: 'menu', title: 'Go to sleep?', options: [{ label: 'Sleep until morning', fn: () => goToSleep(false) }, { label: 'Not yet', fn: null }], sel: 0 };
}
// Bed ends the day: the crate sells, watered crops grow, upgrades are built, the game saves.
function goToSleep(passedOut) {
  const late = state.min >= 1440, lines = [];
  let total = 0;
  for (const id of SELL_IDS) if (state.crate[id] > 0) {
    const n = state.crate[id], sum = n * sellPrice(id);
    lines.push({ icon: id, text: `${n} ${itemName(id, n).toLowerCase()}  x ${sellPrice(id)}`, amount: sum });
    total += sum; state.crate[id] = 0;
  }
  if (state.pipBonus && total > 0) { const b = Math.round(total * tune.pip_friend_bonus); lines.push({ icon: 'heart', text: "Captain Pip's friend bonus", amount: b }); total += b; }
  state.coins += total; state.stats.earned += total;
  for (const p of state.plots) { if (p.crop && p.wet && p.g < growDays(p.crop)) p.g++; p.wet = false; }
  const ready = {};
  for (const p of state.plots) if (p.crop && p.g >= growDays(p.crop) && (p.b === 0 || state.upgrades >= 1)) ready[p.crop] = (ready[p.crop] || 0) + 1;
  const notes = [];
  if (passedOut) notes.push('You fell asleep where you stood, so you will wake up a little late.');
  else if (late) notes.push('You stayed up past midnight, so you will wake up an hour late.');
  if (state.pending) { state.upgrades = state.pending; state.pending = 0; notes.push(UPGRADES[state.upgrades - 1].done); refreshSolids(); }
  if (state.upgrades >= 2) {
    const n = tune.hutch_gift_min + Math.floor(rng() * (tune.hutch_gift_max - tune.hutch_gift_min + 1));
    if (n > 0) { state.basket = { crop: CROP_IDS[Math.floor(rng() * 4)], n }; notes.push('The hutch bunnies are gathering seeds for you.'); }
  }
  spawnShells(state, tune.shells_per_day);
  night = { day: state.day, lines, total, count: 0, shown: 0, t: 0, ready, notes };
  state.day++;
  state.min = (late || passedOut ? tune.late_wake_hour : tune.wake_hour) * 60;
  saveGame();
  ui = null; scene = 'night'; SND.sfx('sleep');
  events.push({ type: 'sleep', day: state.day - 1, earned: total });
}
function updateNight(dt) {
  night.t += dt;
  const n = night.lines.length, target = Math.max(0, Math.min(n, Math.floor((night.t - 0.8) / 0.55) + 1));
  while (night.shown < target) { night.shown++; SND.sfx('coin'); }
  const goal = night.lines.slice(0, night.shown).reduce((s, l) => s + l.amount, 0);
  if (night.count < goal) night.count = Math.min(goal, night.count + Math.max(30, goal) * dt * 1.5);
  if (pressed('Space') || pressed('Enter') || mouse.click) {
    if (night.shown < n || night.count < night.total) { night.shown = n; night.count = night.total; night.t = 99; }
    else wakeUp();
  }
}
function wakeUp() {
  night = null; ui = null; scene = 'play'; fadeT = 0.6;
  state.area = 'in';
  Object.assign(state.player, { x: PLACE.inStart.x * TS, y: PLACE.inStart.y * TS, dir: 'down', moving: false, tool: null });
  morningLife();
  if (life.sock) banner('Oh no, Dany stole one of your socks! Pet her to get it back.', 4.5);
  if (state.upgrades >= 3 && !state.letterRead) {
    openLetter('A letter from Nana Hazel', 'Dear {name},\n\nYour farm is the loveliest on the whole island. Come up to the lighthouse this evening, any time after 6 PM, and bring Dany. Everyone has a surprise for you!\n\nLove, Nana Hazel', () => { state.letterRead = true; });
  }
}

// ---- Saving: once each night, in this browser --------------------------------------------------
const SAVE_KEY = 'petal-cove-save-1';
const SAVED = ['day', 'min', 'coins', 'name', 'look', 'inv', 'sel', 'crate', 'plots', 'upgrades', 'pending', 'friends', 'shells', 'basket', 'stats', 'petDay', 'letterRead', 'celebrated', 'scarf', 'pipBonus', 'tut', 'gained', 'eggs'];
function saveGame() {
  try { const o = { v: 1 }; for (const k of SAVED) o[k] = state[k]; localStorage.setItem(SAVE_KEY, JSON.stringify(o)); }
  catch (e) { /* a private window may refuse to save: the game goes on */ }
}
function readSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* nothing to clear */ } }
function loadGame() {
  const o = readSave();
  if (!o) return false;
  state = newState();
  for (const k of SAVED) if (o[k] !== undefined) state[k] = o[k];
  refreshSolids(); spawnLife(); applyLook();
  return true;
}
function applyLook() { SPR.farmer = ART.farmer(state.look); }

// ---- Title, the new farmer, pause, results ------------------------------------------------------
function updateTitle(dt) {
  updatePetals(dt); updateLife(dt, true);
  const opts = titleSave ? ['continue', 'new'] : ['new'];
  if (pressed('ArrowUp') || pressed('KeyW') || pressed('ArrowDown') || pressed('KeyS')) { titleSel = (titleSel + 1) % opts.length; SND.sfx('move'); }
  titleSel = Math.min(titleSel, opts.length - 1);
  if (pressed('Enter') || pressed('Space') || mouse.click) {
    SND.sfx('ok');
    if (opts[titleSel] === 'continue' && loadGame()) { scene = 'play'; wakeUp(); }
    else { reset(); draftName = ''; createSel = 0; scene = 'create'; }
  }
}
function updateCreate(dt) {
  updatePetals(dt);
  const L = state.look;
  if (pressed('ArrowUp')) { createSel = (createSel + 4) % 5; SND.sfx('move'); }
  if (pressed('ArrowDown')) { createSel = (createSel + 1) % 5; SND.sfx('move'); }
  const dir = pressed('ArrowLeft') ? -1 : pressed('ArrowRight') ? 1 : 0;
  if (dir) {
    if (createSel === 1) L.hair = (L.hair + dir + 5) % 5;
    if (createSel === 2) L.color = (L.color + dir + ART.HAIR_COLORS.length) % ART.HAIR_COLORS.length;
    if (createSel === 3) L.skin = (L.skin + dir + ART.SKINS.length) % ART.SKINS.length;
    if (createSel >= 1 && createSel <= 3) { applyLook(); SND.sfx('move'); }
  }
  for (const ch of typed) {
    if (ch === ' ' && createSel === 4) continue;
    if (ch === '\b') draftName = draftName.slice(0, -1);
    else if (draftName.length < 12 && /^[A-Za-z0-9 '.!-]$/.test(ch)) draftName += ch;
  }
  if (pressed('Escape')) { scene = 'title'; SND.sfx('back'); return; }
  if (pressed('Enter') || (createSel === 4 && pressed('Space'))) {
    state.name = draftName.trim() || 'Farmer';
    applyLook(); scene = 'play'; fadeT = 0.6; SND.sfx('fanfare');
    events.push({ type: 'start', name: state.name });
  }
}
function updatePause() {
  if (pressed('KeyP') || pressed('Escape')) { scene = 'play'; SND.sfx('back'); return; }
  if (pressed('ArrowUp') || pressed('ArrowDown') || pressed('KeyW') || pressed('KeyS')) { pauseSel = 1 - pauseSel; pauseSure = false; SND.sfx('move'); }
  if (pressed('Space') || pressed('Enter')) {
    if (pauseSel === 0) { scene = 'play'; SND.sfx('ok'); }
    else if (!pauseSure) { pauseSure = true; SND.sfx('no'); }
    else { clearSave(); titleSave = null; reset(); draftName = ''; createSel = 0; scene = 'create'; SND.sfx('ok'); }
  }
}
function updateResults(dt) {
  updatePetals(dt);
  if (pressed('Enter') || pressed('Space') || mouse.click) {
    scene = 'play'; cele = null; placeLifeForHour(); SND.sfx('ok');
    banner('Petal Cove is yours to enjoy. Keep farming as long as you like!', 4);
  }
}

// ---- The first day: small nudges, each gone once it is done -------------------------------------
const TUT = [
  { text: () => `Good morning, ${state.name}! Walk out the door ${kb('with the arrow keys or WASD', 'with the stick')}.`, done: () => state.area === 'out', at: () => ({ x: 56, y: 128, area: 'in' }) },
  { text: () => `Mochi planted radishes for you, and they are ripe! Face the soil and ${kb('press Space', 'tap Use')} to pick them.`, done: () => !state.plots.some(p => p.crop && p.g >= growDays(p.crop)), at: () => { const p = state.plots.find(q => q.crop && q.g >= growDays(q.crop)); return p && { x: (p.x + 0.5) * TS, y: p.y * TS, area: 'out' }; } },
  { text: () => `Plant Mochi's seed packet: face empty soil and ${kb('press Space', 'tap Use')}.`, done: () => state.plots.some(p => p.crop) || !SLOTS.some(s => s.seed && state.inv[s.id] > 0), at: () => { const p = state.plots.find(q => q.b === 0 && !q.crop); return p && { x: (p.x + 0.5) * TS, y: p.y * TS, area: 'out' }; } },
  { text: () => `Now water it: ${kb('press Space', 'tap Use')} again. ${kb('Hold Space', 'Hold Use')} and walk to do a whole row.`, done: () => state.plots.some(p => p.crop && p.wet) || state.day > 1, at: () => { const p = state.plots.find(q => q.crop && !q.wet); return p && { x: (p.x + 0.5) * TS, y: p.y * TS, area: 'out' }; } },
  { text: () => `Say hi to your pets! Walk up to Carti, Sesame, Dany or Khaleesi and ${kb('press Space', 'tap Use')}.`, done: () => ['dany', 'khaleesi', 'carti', 'sesame'].some(k => state.petDay[k] === state.day) || state.day > 1 },
  { text: () => 'Follow the sandy path down to the dock, then put your radishes in the crate.', done: () => SELL_IDS.some(id => state.crate[id] > 0) || state.day > 1, at: () => ({ x: (PLACE.crate.x + 0.5) * TS, y: PLACE.crate.y * TS, area: 'out' }) },
  { text: () => "Captain Pip's boat comes at 5 PM and buys what is in the crate. When you're sleepy, go to bed.", done: () => state.day > 1 },
];
function updateTutorial() {
  while (state.tut < TUT.length && TUT[state.tut].done()) { state.tut++; if (state.tut > 1) SND.sfx('ok'); }
}
function tutorialNow() { return state.tut < TUT.length ? TUT[state.tut] : null; }

function checkCelebration() {
  if (state.upgrades < 3 || !state.letterRead || state.celebrated || state.area !== 'out' || hour() < tune.celebration_hour) return;
  const p = state.player, dx = p.x / TS - PLACE.plaza.x, dy = p.y / TS - PLACE.plaza.y;
  if (dx * dx + dy * dy < 12) startCelebration();
}
function musicFor() {
  if (scene === 'night') return 'night';
  if (scene !== 'play' && scene !== 'pause') return 'day';
  const h = hour() % 24;
  return h >= 19 || h < 6 ? 'night' : 'day';
}
