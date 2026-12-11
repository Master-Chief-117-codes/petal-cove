// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does a pink, bunny-filled island farm with her own pets feel cozy and personal enough that she wants to play "just one more day"?
// Date: 2026-12-10
// The island of Petal Cove: its squares, every building, tree and prop on it, the inside of the
// cottage, and every sprite the game draws, made once at load with its smooth twin (art.js).
'use strict';

const TS = 16;                  // pixels per square
const MW = 46, MH = 36;         // the island map, in squares
const IW = 12, IH = 9;          // inside the cottage
const SEA = 0, SAND = 1, GRASS = 2, PATH = 3, SOIL = 4, ROCK = 5, DOCK = 6, STONE = 7, PORCH = 8;

// Named places, in squares.
const PLACE = {
  door: { x: 13, y: 9 },            // the cottage door
  board: { x: 10, y: 10 },          // the upgrade board
  crate: { x: 31, y: 26 },          // the shipping crate on the dock
  basket: { x: 23, y: 9 },          // where the hutch bunnies leave their gift
  inDoor: { x: 3, y: 8 },           // the door, from inside
  inStart: { x: 3.5, y: 4.4 },      // beside the bed, where each day starts
  cushion: { x: 4.6, y: 3.5 },      // Dany's pink cushion
  table: { x: 7, y: 5, w: 2 },      // the cottage table, where the love notes you find are kept
  bedA: { x: 8, y: 12, w: 5, h: 3 },
  bedB: { x: 14, y: 12, w: 5, h: 3 },
  stall: { x: 22, y: 15, w: 3, h: 2 },
  lamp: { x: 576, y: 23 },          // the lighthouse lamp, in pixels
  plaza: { x: 36, y: 8.6 },
  loveTree: { x: 5, y: 10 },        // the blossom tree by the pond, with a heart carved in its bark
  bottle: { x: 13, y: 30 },         // where the message in a bottle washes up, at the water's edge
};

const WORLD = {
  T: new Uint8Array(MW * MH), solid: new Uint8Array(MW * MH), baseSolid: null,
  inSolid: new Uint8Array(IW * IH),
  objs: [], flat: [], inObjs: [], inFlat: [], lights: [], inLights: [],
  land: null, water: null, deco: [], floor: [null, null], soilB: null, mini: null,
  bunnyTiles: [], beachTiles: [],
};
const SPR = {};

function solidAt(area, tx, ty) {
  if (area === 'in') return tx < 0 || ty < 0 || tx >= IW || ty >= IH || WORLD.inSolid[ty * IW + tx] === 1;
  return tx < 0 || ty < 0 || tx >= MW || ty >= MH || WORLD.solid[ty * MW + tx] === 1;
}
function tileAt(tx, ty) { return tx < 0 || ty < 0 || tx >= MW || ty >= MH ? SEA : WORLD.T[ty * MW + tx]; }

function vnoise(x, y, s) { // smooth noise for the coastline
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), h = ART.hash;
  const a = h(xi, yi, s), b = h(xi + 1, yi, s), c = h(xi, yi + 1, s), d = h(xi + 1, yi + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// A thing on the map: drawn with (ox, oy) of its picture on the point (x, y), in order of y.
// solids: the squares it blocks. when(): shown only when this is true (an upgrade, the night).
function put(list, img, x, y, solids, extra = {}) {
  const o = Object.assign({ img, x, y, solids: solids || [] }, extra);
  list.push(o);
  return o;
}
function objImg(o) { return typeof o.img === 'function' ? o.img() : o.img; }

function refreshSolids() { // the hutch and the swing block their squares once they are built
  WORLD.solid.set(WORLD.baseSolid);
  for (const o of WORLD.objs) if (o.solids.length && (!o.when || o.when())) for (const [x, y] of o.solids) WORLD.solid[y * MW + x] = 1;
}

function makeSprites() {
  const S = ART.sprite, I = ART.ICONS, C = ART.CROPS;
  Object.assign(SPR, {
    cottage: ART.cottage(false), farmhouse: ART.cottage(true),
    mochiHouse: ART.smallHouse('P', 'r', 'p', 'c', 'C', 'heart'),
    pipHouse: ART.smallHouse('u', 'U', 'e', 's', 'S', 'buoy'),
    lighthouse: ART.lighthouse(), stall: ART.stall(), hutch: ART.hutch(), doghouse: ART.doghouse(),
    boat: ART.boat(), crate: ART.crate(), board: ART.board(), fence: ART.fence(),
    lanternOn: ART.lantern(true), lanternOff: ART.lantern(false), bench: ART.bench(), swing: ART.swing(),
    umbrella: ART.umbrella(), mound: ART.mound(), driftwood: ART.driftwood(), sandBunny: ART.sandBunny(), lily: ART.lilypad(),
    treeP: [ART.tree(true, 1), ART.tree(true, 2), ART.tree(true, 3)], treeG: [ART.tree(false, 4), ART.tree(false, 5)],
    treeHeart: ART.tree(true, 1, true), // the one by the pond, with the carved heart
    bush: [ART.bush(null, 6), ART.bush(COL.P, 7), ART.bush(COL.w, 8), ART.bush(COL.p, 9), ART.bush(COL.a, 10)],
    rockS: [ART.rock(11, false), ART.rock(12, false)], rockB: ART.rock(13, true),
    bed: ART.bed(false), bedF: ART.bed(true), cushion: ART.cushion(), table: ART.table(), wallWindow: ART.wallWindow(),
    picture: ART.picture(), dresser: ART.dresser(), plant: ART.plant(), lamp: ART.lamp(), rug: ART.rug(false), rugF: ART.rug(true),
    dany: ART.dany(false), danyScarf: ART.dany(true), khal: ART.khaleesi(),
    carti: ART.cat('#ffd862', COL.r, false), sesame: ART.cat('#a8d468', COL.a, true),
    bunnies: ART.BUNNY_COATS.map(c => ART.bunny(c)),
    npc: { mochi: ART.neighbour('mochi'), pip: ART.neighbour('pip'), hazel: ART.neighbour('hazel') },
    crop: { seed: S(C.seed), sprout: S(C.sprout) },
    icon: {}, packet: {},
    lanternFloat: S(['.k.', 'PyP', 'yyy', 'PyP', '.r.']),
    sock: S(['www...', 'PPP...', 'www...', 'PPPww.', 'wwwwwP', '.wwwPP']), // the sock Dany steals
    bottle: S(['.eeeee....', 'ewcccrEeeb', 'eEcCCrEEEB', '.EEEEE....']), // a message in a bottle: a rolled note tied with pink
    lightDisc: {}, glow: {}, deco: ART.decoArt(),
  });
  for (const c of ['radish', 'carrot', 'strawberry', 'tulip']) SPR.crop[c] = [S(C[c + '2']), S(C[c + '3'])];
  for (const k in I) SPR.icon[k] = S(I[k]);
  for (const c in ART.PACKET_COLORS) SPR.packet[c] = S(I.packet, ART.PACKET_COLORS[c]);
  for (const r of [10, 16, 24, 32, 48, 64]) { SPR.lightDisc[r] = ART.lightDisc(r); SPR.glow[r] = ART.glowDisc(r, '#ffcf7a'); }
  // a vertical run of fence, wet soil, and soft round shadows
  const fv = ART.mk(16, 16), fg = fv.getContext('2d');
  ART.R(fg, 7, 0, 2, 16, 'B'); ART.R(fg, 7, 0, 1, 16, 'b'); ART.R(fg, 6, 3, 4, 10, 'B'); ART.R(fg, 6, 3, 1, 10, 'b'); ART.R(fg, 6, 3, 4, 1, 'b');
  SPR.fenceV = ART.outlined(fv);
  SPR.sockL = ART.flip(SPR.sock);
  // watered soil: the square goes dark and glossy until morning
  const wk = 8, wet = ART.mk(16 * wk, 16 * wk), wg = wet.getContext('2d');
  wg.scale(wk, wk);
  wg.fillStyle = 'rgba(52,26,16,0.42)'; // the same rounded square as a tilled patch (art.js soil)
  wg.beginPath(); wg.moveTo(4.6, 1); wg.arcTo(15, 1, 15, 15, 3.6); wg.arcTo(15, 15, 1, 15, 3.6);
  wg.arcTo(1, 15, 1, 1, 3.6); wg.arcTo(1, 1, 15, 1, 3.6); wg.closePath(); wg.fill();
  wg.fillStyle = 'rgba(255,236,226,0.2)';
  for (let i = 0; i < 5; i++) { wg.beginPath(); wg.ellipse(2.5 + ART.hash(i, 1, 34) * 11, 2.5 + ART.hash(i, 2, 34) * 11, 1, 0.35, 0, 0, 7); wg.fill(); }
  SPR.wet = ART.withHi(ART.mk(16, 16), wet, wk);
  SPR.shadow = { s: ART.softShadow(11, 4), m: ART.softShadow(15, 5), l: ART.softShadow(20, 6), xl: ART.softShadow(32, 10, 0.24) };
}

function buildWorld() {
  makeSprites();
  const T = WORLD.T, idx = (x, y) => y * MW + x;
  // The island: four soft ovals with a wobbly coast.
  const ell = [[22, 15.5, 19.5, 12.5], [36.5, 5.6, 6.6, 4.6], [12.5, 25.5, 11, 6], [8, 5.6, 6, 4.2]];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    let v = -9;
    for (const [cx, cy, rx, ry] of ell) v = Math.max(v, 1 - ((x + 0.5 - cx) / rx) ** 2 - ((y + 0.5 - cy) / ry) ** 2);
    v += (vnoise(x / 3.5, y / 3.5, 9) - 0.5) * 0.28;
    const edge = x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1;
    T[idx(x, y)] = !edge && v > 0 ? GRASS : SEA;
  }
  const set = (x, y, w, h, t) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < MW && j < MH) T[idx(i, j)] = t; };
  set(29, 18, 3, 9, GRASS); // the way down to the dock is always land
  // Sand along the coast and on the wide beach in the south-west.
  const nearSea = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (tileAt(x + i, y + j) === SEA) return true; return false; };
  const sand = [];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (T[idx(x, y)] !== GRASS) continue;
    if (nearSea(x, y) || ((x + 0.5 - 12.5) / 10) ** 2 + ((y + 0.5 - 26) / 5) ** 2 < 1) sand.push(idx(x, y));
  }
  for (const i of sand) T[i] = SAND;
  // The lighthouse point is rock.
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++)
    if (T[idx(x, y)] !== SEA && ((x + 0.5 - 37) / 4.8) ** 2 + ((y + 0.5 - 4.2) / 3.2) ** 2 < 1) T[idx(x, y)] = ROCK;
  // Sandy paths, the porch, the first bed, the dock and the pond.
  set(13, 11, 1, 8, PATH); set(13, 18, 25, 1, PATH); set(30, 18, 1, 8, PATH); set(16, 10, 18, 1, PATH);
  set(33, 7, 1, 3, PATH); set(33, 7, 7, 2, PATH); set(27, 15, 1, 3, PATH); set(37, 17, 1, 1, PATH);
  set(11, 10, 5, 1, PORCH); set(8, 12, 5, 3, SOIL);
  for (const [x, y] of [[10, 9], [9, 8], [9, 7], [8, 6], [8, 5], [7, 11], [6, 11]]) set(x, y, 1, 1, STONE);
  set(30, 26, 2, 7, DOCK);
  set(4, 12, 3, 3, SEA);

  const ground = ART.paintGround(T, MW, MH, {
    meadow: (tx, ty) => tx >= 3 && tx <= 12 && ty >= 1 && ty <= 6, k: ART.HK() >= 6 ? 4 : 3, patches: [PLACE.bedB] });
  WORLD.land = ground.land; WORLD.water = ground.water; WORLD.deco = ground.deco;
  WORLD.soilB = ground.patches[0]; // the second bed, dug when the bigger garden is built
  for (let i = 0; i < MW * MH; i++) WORLD.solid[i] = T[i] === SEA ? 1 : 0;

  // ---- Things on the island --------------------------------------------------------------
  const O = WORLD.objs, F = WORLD.flat;
  const block = (x, y, w, h) => { const out = []; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) out.push([i, j]); return out; };
  const free = (x, y) => !WORLD.solid[idx(x, y)] && !O.some(o => o.solids.some(([a, b]) => a === x && b === y));
  put(O, () => (state && state.upgrades >= 3 ? SPR.farmhouse : SPR.cottage), 216, 160, block(11, 6, 5, 4), { ox: 41, oy: 79 });
  put(O, SPR.board, 168, 174, [[10, 10]]);
  put(O, SPR.doghouse, 288, 160, [[17, 9], [18, 9]]);
  put(O, SPR.hutch, 344, 160, block(20, 9, 3, 1), { when: () => state && state.upgrades >= 2 });
  put(O, SPR.swing, 144, 158, [[8, 9], [9, 9]], { when: () => state && state.upgrades >= 3 });
  for (let x = 7; x <= 19; x++) if (x !== 13) put(O, SPR.fence, x * TS + 8, 15 * TS + 12, [[x, 15]]);
  for (let y = 12; y <= 14; y++) for (const x of [7, 19]) put(O, SPR.fenceV, x * TS + 8, y * TS + 16, [[x, y]]);
  put(O, SPR.mochiHouse, 432, 240, block(25, 12, 4, 3));
  put(O, SPR.pipHouse, 592, 272, block(35, 14, 4, 3));
  put(O, SPR.stall, 376, 271, block(22, 15, 3, 2));
  put(O, SPR.lighthouse, 576, 112, block(35, 5, 2, 2), { oy: 101 });
  put(O, SPR.bench, 624, 142, [[38, 8], [39, 8]]);
  put(O, SPR.crate, 504, 430, [[31, 26]]);
  const lantern = (x, y) => {
    if (tileAt(x, y) === SEA || tileAt(x, y) === PATH || !free(x, y)) return;
    put(O, () => (isNight() ? SPR.lanternOn : SPR.lanternOff), x * TS + 8, y * TS + 14, [[x, y]]);
    WORLD.lights.push({ x: x * TS + 8, y: y * TS - 4, r: 24 });
  };
  for (const [x, y] of [[16, 11], [22, 11], [28, 9], [32, 9], [32, 7], [14, 17], [12, 17], [26, 19], [31, 17], [29, 24], [31, 24], [36, 19], [40, 7]]) lantern(x, y);
  // sway: how much the top leans in the breeze (draw.js)
  const plant = (img, x, y, extra) => { if (tileAt(x, y) !== GRASS || !free(x, y)) return; put(O, img, x * TS + 8, (y + 1) * TS - 2, [[x, y]], extra); };
  const love = PLACE.loveTree;
  [[5, 10], [17, 5], [24, 7], [9, 18], [21, 21], [32, 13], [39, 12], [26, 24]].forEach(([x, y], i) => plant(x === love.x && y === love.y ? SPR.treeHeart : SPR.treeP[i % 3], x, y, { oy: 47, sway: 1 }));
  [[19, 4], [28, 5], [36, 20], [34, 21]].forEach(([x, y], i) => plant(SPR.treeG[i % 2], x, y, { oy: 47, sway: 1 }));
  [[10, 6, 1], [14, 4, 2], [22, 4, 0], [16, 16, 1], [11, 16, 3], [24, 12, 1], [29, 12, 2], [34, 10, 3], [20, 16, 4], [33, 17, 2], [25, 20, 1], [6, 8, 4], [18, 20, 3]]
    .forEach(([x, y, k]) => plant(SPR.bush[k], x, y, { sway: 0.45 }));
  const rock = (img, x, y) => { const t = tileAt(x, y); if ((t === ROCK || t === SAND) && free(x, y)) put(O, img, x * TS + 8, (y + 1) * TS - 3, [[x, y]]); };
  rock(SPR.rockS[0], 33, 4); rock(SPR.rockS[1], 40, 6); rock(SPR.rockB, 38, 2); rock(SPR.rockS[1], 5, 24); rock(SPR.rockS[0], 21, 28);
  if (tileAt(8, 24) === SAND) put(O, SPR.umbrella, 8 * TS + 8, 24 * TS + 14, [[8, 24]]);
  if (tileAt(12, 23) === SAND) put(O, SPR.sandBunny, 12 * TS + 8, 23 * TS + 13, []);
  if (tileAt(17, 28) === SAND) put(F, SPR.driftwood, 17 * TS + 8, 28 * TS + 10, []);
  put(F, SPR.mound, 7 * TS + 8, 4 * TS + 12, []);
  for (const [x, y] of [[69, 197], [92, 213], [78, 228]]) put(F, SPR.lily, x, y, []);
  // light from windows at night
  WORLD.lights.push({ x: 194, y: 143, r: 16 }, { x: 238, y: 143, r: 16 }, { x: 414, y: 223, r: 16 }, { x: 574, y: 255, r: 16 }, { x: 576, y: 23, r: 48 });
  WORLD.baseSolid = WORLD.solid.slice();
  for (const o of O) if (!o.when) for (const [x, y] of o.solids) WORLD.baseSolid[y * MW + x] = 1;
  WORLD.solid.set(WORLD.baseSolid);

  // Where wild bunnies live (open grass away from the farm) and where shells wash up.
  const openAround = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = tileAt(x + i, y + j); if (t === SEA || WORLD.baseSolid[(y + j) * MW + x + i]) return false; } return true; };
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    const t = tileAt(x, y);
    if (t === GRASS && openAround(x, y) && !(x >= 6 && x <= 20 && y >= 4 && y <= 16) && !(x >= 28 && x <= 32 && y >= 17)) WORLD.bunnyTiles.push({ x, y });
    if (t === SAND && y >= 19 && x <= 27 && openAround(x, y)) WORLD.beachTiles.push({ x, y });
  }

  // ---- Inside the cottage ---------------------------------------------------------------
  const IS = WORLD.inSolid;
  for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) IS[y * IW + x] = (y < 2 || x === 0 || x === IW - 1 || (y === IH - 1 && x !== PLACE.inDoor.x)) ? 1 : 0;
  for (const fancy of [0, 1]) {
    const cv = ART.paintInterior(!!fancy), g = cv.getContext('2d');
    ART.R(g, 0, 128, 192, 16, 'n'); ART.R(g, 0, 128, 192, 2, 'B'); ART.R(g, 4, 131, 184, 1, 'D');
    ART.R(g, 48, 128, 16, 16, 'K'); ART.R(g, 50, 131, 12, 9, 'P'); ART.R(g, 51, 132, 10, 3, 'p');
    WORLD.floor[fancy] = cv;
  }
  const IO = WORLD.inObjs, IF = WORLD.inFlat;
  put(IF, () => (state && state.upgrades >= 3 ? SPR.rugF : SPR.rug), 100, 115, [], { ox: 32, oy: 37 });
  put(IF, SPR.cushion, PLACE.cushion.x * TS, PLACE.cushion.y * TS + 3, []);
  put(IF, SPR.wallWindow, 88, 26, []);
  put(IF, SPR.picture, 124, 24, []);
  put(IO, () => (state && state.upgrades >= 3 ? SPR.bedF : SPR.bed), 32, 68, [[1, 2], [2, 2], [1, 3], [2, 3], [1, 4], [2, 4]]);
  put(IO, SPR.table, 128, 88, [[7, 5], [8, 5]]);
  put(IO, SPR.dresser, 160, 42, [[9, 2], [10, 2]]);
  put(IO, SPR.plant, 168, 124, [[10, 7]]);
  put(IO, SPR.lamp, 24, 124, [[1, 7]]);
  for (const o of IO) for (const [x, y] of o.solids) IS[y * IW + x] = 1;
  WORLD.inLights.push({ x: 24, y: 112, r: 48 }, { x: 128, y: 70, r: 24 });

  // ---- The map shown on the pause screen: one pixel a square -------------------------------
  const mini = ART.mk(MW, MH), mg = mini.getContext('2d');
  const MC = ['#4fb6c8', '#ecce97', '#7db552', '#d2aa74', '#9a6440', '#8e8584', '#ad6e40', '#7db552', '#ad6e40'];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) ART.P(mg, x, y, MC[T[idx(x, y)]]);
  for (const o of O) for (const [x, y] of o.solids) ART.P(mg, x, y, o.img === SPR.lighthouse ? '#fff3df' : o.img === SPR.fence || o.img === SPR.fenceV ? '#ad6e40' : '#e8619a');
  mini.art = true; mini.flat = true; ART.hiOf(mini, 12); // drawn twice its size, so a finer twin
  WORLD.mini = mini;
  ART.prepare(SPR); ART.prepare(WORLD.floor); // every smooth twin made now, not mid-play
}
