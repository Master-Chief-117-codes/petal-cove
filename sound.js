// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does a pink, bunny-filled island farm with her own pets feel cozy and personal enough that she wants to play "just one more day"?
// Date: 2026-12-10
// The music and sounds, made by the game itself with Web Audio, the way a modern cozy game sounds:
// a soft electric piano, a kalimba, a breathy flute, a warm pad and bass, brushed drums and a room
// reverb. A lazy, swung day tune and a slow piano lullaby at night, scheduled a quarter second
// ahead from the step, plus a soft sound for every action.
'use strict';

const SND = (() => {
  let bus = null;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  // A made-up room for the reverb: two channels of noise that fade out and darken as they go.
  function roomImpulse(ac, secs) {
    const len = Math.floor(ac.sampleRate * secs), buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = buf.getChannelData(c), gap = ac.sampleRate * 0.012;
      let s = 4242 + c * 977, lp = 0;
      for (let i = 0; i < len; i++) {
        s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
        const k = i / len, n = s / 0x3fffffff - 1;
        lp += (n - lp) * (0.85 - 0.7 * k);              // the tail loses its sparkle as it fades
        ch[i] = i < gap ? 0 : lp * Math.exp(-k * secs / 0.55);
      }
    }
    return buf;
  }

  function ensure() {
    if (bus) return bus;
    if (!audio) return null;
    const ac = audio.ac, G = (v = 1) => { const g = ac.createGain(); g.gain.value = v; return g; };
    const glue = G(), music = G(tune.music_volume), musicRv = G(tune.music_volume), sfx = G(tune.sfx_volume);
    // the whole mix: a gentle tone filter and, where the browser has one, a soft compressor
    const warm = ac.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 9500; warm.Q.value = 0.5;
    glue.connect(warm);
    let tail = warm;
    if (ac.createDynamicsCompressor) {
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 3; comp.attack.value = 0.012; comp.release.value = 0.25;
      tail.connect(comp); tail = comp;
    }
    tail.connect(audio.out);
    music.connect(glue); sfx.connect(glue);
    // the room: a convolver where there is one, else a soft feedback echo
    const revIn = G(), revOut = G(0.9);
    revOut.connect(glue);
    if (ac.createConvolver) { const cv = ac.createConvolver(); cv.buffer = roomImpulse(ac, 2.6); revIn.connect(cv); cv.connect(revOut); }
    else {
      const dl = ac.createDelay(1), fb = G(0.42), lp = ac.createBiquadFilter();
      dl.delayTime.value = 0.19; lp.type = 'lowpass'; lp.frequency.value = 2200;
      revIn.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(revOut);
    }
    musicRv.connect(revIn);
    const fxRv = G(0.22); sfx.connect(fxRv); fxRv.connect(revIn);
    // each tune has its own fader, and a reverb send per instrument
    const song = () => {
      const out = G(0), rv = G(0), send = {};
      out.connect(music); rv.connect(musicRv);
      for (const [k, v] of Object.entries({ ep: 0.45, piano: 0.75, kal: 0.5, flute: 0.6, pad: 0.8, bass: 0.05, drum: 0.16, bell: 0.85 })) {
        const s = G(v); s.connect(rv); send[k] = s;
      }
      return { out, rv, send };
    };
    const len = ac.sampleRate, noise = ac.createBuffer(1, len, ac.sampleRate), ch = noise.getChannelData(0);
    let s = 12345;
    for (let i = 0; i < len; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; ch[i] = s / 0x3fffffff - 1; }
    bus = { ac, music, musicRv, sfx, noise, day: song(), night: song(), fx: { out: sfx, send: null } };
    return bus;
  }

  // ---- The instruments -------------------------------------------------------------------------
  function link(g, D, cat) { g.connect(D.out); if (D.send && cat && D.send[cat]) g.connect(D.send[cat]); }
  const top = f => Math.min(f, bus.ac.sampleRate * 0.45); // no pitch above what the speakers' sample rate can carry
  function osc(type, f, t) { const o = bus.ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(top(f), t); return o; }
  function gainAt(t) { const g = bus.ac.createGain(); g.gain.setValueAtTime(0.0001, t); return g; }

  // Electric piano: a sine tine ringing a sine bar (two-operator FM). soft: the felt piano at night.
  function ep(D, f, t, dur, vol, soft) {
    const car = osc('sine', f, t), mod = osc('sine', f, t), mi = bus.ac.createGain(), g = gainAt(t), idx = soft ? 0.6 : 1.4;
    mi.gain.setValueAtTime(f * idx, t); mi.gain.setTargetAtTime(f * idx * 0.16, t, soft ? 0.12 : 0.2);
    mod.connect(mi); mi.connect(car.frequency);
    g.gain.linearRampToValueAtTime(vol, t + (soft ? 0.014 : 0.005));
    g.gain.setTargetAtTime(vol * 0.3, t + 0.015, soft ? 0.5 : 0.35);
    g.gain.setTargetAtTime(0.0001, t + dur, soft ? 0.22 : 0.12);
    car.connect(g); link(g, D, soft ? 'piano' : 'ep');
    const end = t + dur + 1.4;
    car.start(t); mod.start(t); car.stop(end); mod.stop(end);
  }
  // Kalimba: a round tone with a bright, quick metal overtone.
  function kalimba(D, f, t, vol) {
    const a = osc('sine', f, t), b = osc('sine', f * 5.95, t), ga = gainAt(t), gb = gainAt(t);
    ga.gain.linearRampToValueAtTime(vol, t + 0.004); ga.gain.setTargetAtTime(0.0001, t + 0.004, 0.3);
    gb.gain.linearRampToValueAtTime(vol * 0.28, t + 0.002); gb.gain.setTargetAtTime(0.0001, t + 0.002, 0.025);
    a.connect(ga); b.connect(gb); link(ga, D, 'kal'); link(gb, D, 'kal');
    a.start(t); b.start(t); a.stop(t + 1.9); b.stop(t + 0.3);
  }
  // A breathy flute: a sine with a little octave, a puff of breath, and vibrato that grows in.
  function flute(D, f, t, dur, vol) {
    const o = osc('sine', f, t), o2 = osc('triangle', f * 2, t), g2 = bus.ac.createGain(), g = gainAt(t);
    const lfo = osc('sine', 5.1, t), lg = bus.ac.createGain();
    g2.gain.value = 0.07; o2.connect(g2); g2.connect(g);
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.max(0.05, Math.min(0.5, dur)));
    lfo.connect(lg); lg.connect(o.frequency);
    g.gain.linearRampToValueAtTime(vol, t + 0.06); g.gain.setTargetAtTime(vol * 0.78, t + 0.06, 0.3);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.07);
    o.connect(g); link(g, D, 'flute');
    hiss(D, t, 0.08, vol * 0.22, f * 2.2, 1.1, 'bandpass', 'flute');
    const end = t + dur + 0.6;
    for (const x of [o, o2, lfo]) { x.start(t); x.stop(end); }
  }
  // A warm pad: two slightly apart triangles per note through an opening low-pass.
  function pad(D, notes, t, dur, vol) {
    const lp = bus.ac.createBiquadFilter(), g = gainAt(t);
    lp.type = 'lowpass'; lp.Q.value = 0.4;
    lp.frequency.setValueAtTime(650, t); lp.frequency.linearRampToValueAtTime(1300, t + dur * 0.5);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.9, dur * 0.4)); g.gain.setTargetAtTime(0.0001, t + dur, 0.45);
    lp.connect(g); link(g, D, 'pad');
    const end = t + dur + 2.6;
    for (const n of notes) for (const d of [-0.0035, 0.0035]) { const o = osc('triangle', midi(n) * (1 + d), t); o.connect(lp); o.start(t); o.stop(end); }
  }
  // A round bass: a sine with a little triangle on top, so small speakers still hear it.
  function bass(D, f, t, dur, vol) {
    const o = osc('sine', f, t), o2 = osc('triangle', f, t), g2 = bus.ac.createGain(), lp = bus.ac.createBiquadFilter(), g = gainAt(t);
    g2.gain.value = 0.35; o2.connect(g2); g2.connect(lp); o.connect(lp);
    lp.type = 'lowpass'; lp.frequency.value = 650;
    g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.setTargetAtTime(vol * 0.55, t + 0.012, 0.25);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.06);
    lp.connect(g); link(g, D, 'bass');
    const end = t + dur + 0.5; o.start(t); o2.start(t); o.stop(end); o2.stop(end);
  }
  // A music-box bell: a fundamental and two out-of-tune overtones that die away first.
  function bell(D, f, t, vol, decay = 1.2) {
    [[1, 1, 1], [2.76, 0.3, 0.35], [5.4, 0.1, 0.15]].forEach(([r, v, d]) => {
      const o = osc('sine', f * r, t), g = gainAt(t);
      g.gain.linearRampToValueAtTime(vol * v, t + 0.003); g.gain.setTargetAtTime(0.0001, t + 0.003, decay * d / 3);
      o.connect(g); link(g, D, 'bell'); o.start(t); o.stop(t + decay * d * 2.4 + 0.1);
    });
  }
  // Noise through a filter: brushes, shakers, breath, splashes.
  function hiss(D, t, dur, vol, freq, q, type, cat = 'drum') {
    const ac = bus.ac, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = gainAt(t), a = Math.min(0.006, dur * 0.3);
    src.buffer = bus.noise; f.type = type; f.frequency.value = top(freq); f.Q.value = q;
    g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0.0001, t + a, dur / 3);
    src.connect(f); f.connect(g); link(g, D, cat);
    src.start(t, (t * 7.3) % 0.6); src.stop(t + dur * 2 + 0.05);
  }
  function kick(D, t, vol) {
    const o = osc('sine', 115, t), g = gainAt(t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.setTargetAtTime(0.0001, t + 0.003, 0.07);
    o.connect(g); link(g, D, 'drum'); o.start(t); o.stop(t + 0.5);
  }
  function rim(D, t, vol) { // a soft cross-stick: a woody click
    const o = osc('triangle', 1650, t), g = gainAt(t);
    g.gain.linearRampToValueAtTime(vol, t + 0.002); g.gain.setTargetAtTime(0.0001, t + 0.002, 0.012);
    o.connect(g); link(g, D, 'drum'); o.start(t); o.stop(t + 0.15);
    hiss(D, t, 0.03, vol * 0.6, 2800, 0.8, 'bandpass');
  }
  // A short sound: a waveform sliding from f toward slideTo, dying away over dur.
  function ping(D, type, f, t, dur, vol, slideTo, a = 0.004) {
    const o = osc(type, f, t), g = gainAt(t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(top(slideTo), t + dur);
    g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0.0001, t + a, dur / 3.5);
    o.connect(g); link(g, D); o.start(t); o.stop(t + dur * 2 + 0.1);
  }

  // ---- The two tunes ---------------------------------------------------------------------------
  // One entry per eighth note: a MIDI note, '-' holds it, null rests. A bar can change chord half way.
  const _ = '-', X = null;
  const CH = { // b: the bass note, v: what the piano plays
    Gmaj9: { b: 43, v: [59, 62, 66, 69] }, Bm7: { b: 47, v: [57, 62, 66, 69] }, Cmaj9: { b: 48, v: [59, 62, 64, 67] },
    D7sus: { b: 50, v: [60, 62, 67, 69] }, D7: { b: 50, v: [60, 62, 66, 69] }, Em9: { b: 40, v: [55, 59, 62, 66] },
    Am9: { b: 45, v: [55, 59, 60, 64] }, E7: { b: 40, v: [56, 59, 62, 64] },
  };
  const DAY = { // G major, 88 beats a minute, swung: a lazy sunny afternoon
    bpm: 88, swing: 0.17,
    bars: [
      ['Gmaj9', [74, _, 71, _, 69, 71, 74, _]], ['Bm7', [78, _, _, 76, 74, _, _, X]],
      ['Cmaj9', [76, _, 74, _, 71, _, 67, _]], ['D7sus', [69, _, _, _, _, _, X, X], 'D7'],
      ['Gmaj9', [74, _, 71, _, 69, 71, 74, 76]], ['Em9', [79, _, 78, _, 76, _, 74, _]],
      ['Am9', [76, _, _, 72, _, 76, 74, _]], ['D7sus', [74, _, _, _, _, _, X, X], 'D7'],
      ['Cmaj9', [76, _, 79, _, 83, _, 81, 79]], ['Bm7', [78, _, _, _, 74, _, 76, 78]],
      ['Am9', [79, _, 76, _, 72, _, 76, _]], ['Gmaj9', [74, _, _, _, 71, _, _, X]],
      ['Cmaj9', [76, _, 79, _, 83, _, 81, 79]], ['Bm7', [78, _, 74, _, 80, _, 76, _], 'E7'],
      ['Am9', [81, _, _, _, 79, _, 76, _]], ['D7sus', [74, _, 76, _, 78, _, X, X], 'D7'],
    ],
  };
  const ARP = { // the night piano's broken chords: a low note, then a slow climb and fall
    F: [41, 60, 67, 69, 76, 69, 67, 60], Em: [40, 59, 66, 67, 74, 67, 66, 59], Dm: [38, 57, 64, 65, 72, 65, 64, 57],
    C: [36, 55, 62, 64, 71, 64, 62, 55], Am: [45, 60, 67, 71, 76, 71, 67, 60], Gs: [43, 62, 67, 72, 74, 72, 67, 62],
  };
  const NIGHT = { // C major, 64 beats a minute: a felt piano and a music box
    bpm: 64, swing: 0,
    bars: [
      ['F', [76, _, _, _, 72, _, _, _]], ['Em', [74, _, _, _, 71, _, _, _]], ['Dm', [72, _, _, _, 69, _, _, _]], ['C', [71, _, _, _, _, _, X, X]],
      ['F', [76, _, _, _, 79, _, _, _]], ['Em', [79, _, _, _, 74, _, _, _]], ['Am', [76, _, _, _, 72, _, _, _]], ['Gs', [74, _, _, _, _, _, X, X]],
      ['F', [81, _, _, _, 79, _, 76, _]], ['Em', [79, _, _, _, 74, _, _, _]], ['Dm', [77, _, _, _, 74, _, 72, _]], ['C', [71, _, _, _, 67, _, _, _]],
      ['Am', [72, _, _, _, 76, _, _, _]], ['Dm', [77, _, _, _, 76, _, 74, _]], ['Gs', [72, _, _, _, 74, _, _, _]], ['C', [71, _, _, _, _, _, X, X]],
    ],
  };
  const held = (line, s) => { let n = 1; while (s + n < 8 && line[s + n] === _) n++; return n; };

  function playDay(D, i, t, sd) {
    const n = DAY.bars.length, bar = Math.floor(i / 8) % n, s = i % 8, B = DAY.bars[bar], late = bar >= 8;
    const ch = CH[s >= 4 && B[2] ? B[2] : B[0]], v = B[1][s];
    // the tune: kalimba in the first half, flute in the second
    if (typeof v === 'number') {
      if (late) flute(D, midi(v), t, sd * held(B[1], s) * 0.95, 0.075);
      else kalimba(D, midi(v), t, 0.12);
    }
    if (late) kalimba(D, midi(ch.v[[0, 2, 1, 3, 2, 1, 3, 2][s]] + 12), t, 0.03); // a quiet sparkle under the flute
    // the piano: a soft bossa comp, rolled a little like real fingers
    const hits = B[2] ? { 0: 3.6, 4: 3.6 } : { 0: 2.6, 3: 1.4, 6: 1.6 };
    if (hits[s]) ch.v.forEach((m, k) => ep(D, midi(m), t + k * 0.011, sd * hits[s], 0.042));
    if (s === 0 || (s === 4 && B[2])) pad(D, ch.v, t, sd * (B[2] ? 4 : 8), late ? 0.02 : 0.013);
    // the bass: the root, the fifth, and a step into the next bar in the second half
    if (s === 0) bass(D, midi(ch.b), t, sd * 2.8, 0.22);
    if (s === 4) bass(D, midi(B[2] ? ch.b : ch.b + 7), t, sd * 2.4, 0.17);
    if (s === 7 && late) bass(D, midi(CH[DAY.bars[(bar + 1) % n][0]].b - 1), t, sd * 0.9, 0.12);
    // brushed drums, after a two-bar start
    if (i >= 16) {
      if (s === 0) kick(D, t, 0.3);
      if (s === 5) kick(D, t, 0.18);
      if (s === 2 || s === 6) rim(D, t, 0.055);
      if (late && s === 6) hiss(D, t, 0.13, 0.035, 2600, 0.5, 'bandpass');
    }
    hiss(D, t, 0.05, s % 2 ? 0.026 : 0.015, 7500, 0.7, 'highpass');
  }
  function playNight(D, i, t, sd) {
    const bar = Math.floor(i / 8) % NIGHT.bars.length, s = i % 8, B = NIGHT.bars[bar], arp = ARP[B[0]], v = B[1][s];
    ep(D, midi(arp[s]), t, sd * (s === 0 ? 7 : 2.2), s === 0 ? 0.075 : 0.05, true);
    if (s === 0) pad(D, arp.slice(1, 5), t, sd * 8, 0.015);
    if (typeof v === 'number') bell(D, midi(v), t, 0.055, 1.8);
  }

  const LEVEL = { day: 0.75, night: 1.3 }; // the two tunes, matched in loudness
  let cur = null, want = null, nextT = 0, stepI = 0;
  // Called every step: keeps the chosen tune scheduled a quarter second ahead.
  function update() {
    if (!ensure()) return;
    const ac = bus.ac, now = ac.currentTime;
    bus.music.gain.value = tune.music_volume; bus.musicRv.gain.value = tune.music_volume; bus.sfx.gain.value = tune.sfx_volume;
    if (want !== cur) {
      for (const k of ['day', 'night']) for (const node of [bus[k].out, bus[k].rv]) {
        const g = node.gain;
        g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(k === want ? LEVEL[k] : 0, now + 1.2);
      }
      cur = want; stepI = 0; nextT = now + 0.1;
    }
    if (!cur) return;
    if (nextT < now - 0.3) nextT = now + 0.05; // after a pause or a hidden tab: no catching up
    const song = cur === 'day' ? DAY : NIGHT, sd = 60 / song.bpm / 2;
    while (nextT < now + 0.25) {
      const t = nextT + (stepI % 2 ? song.swing * sd : 0);
      (cur === 'day' ? playDay : playNight)(bus[cur], stepI, t, sd);
      stepI++; nextT += sd;
    }
  }
  function music(name) { want = name; }

  // ---- Sounds ------------------------------------------------------------------------------------
  function sfx(name, opt = {}) {
    if (muted || !ensure()) return;
    const D = bus.fx, t = bus.ac.currentTime + 0.01;
    switch (name) {
      case 'plant': ping(D, 'sine', 190, t, 0.09, 0.32, 85); hiss(D, t, 0.06, 0.1, 900, 0.7, 'lowpass'); kalimba(D, 1047, t + 0.04, 0.04); break;
      case 'water': hiss(D, t, 0.26, 0.09, 1700, 0.6, 'bandpass'); for (let i = 0; i < 3; i++) ping(D, 'sine', 520 + i * 160, t + 0.05 + i * 0.07, 0.05, 0.06, 900 + i * 200); break;
      case 'harvest': ping(D, 'sine', 260, t, 0.07, 0.26, 620); kalimba(D, 1047, t + 0.03, 0.1); kalimba(D, 1568, t + 0.1, 0.09); break;
      case 'coin': bell(D, 1319, t, 0.07, 0.5); bell(D, 1760, t + 0.07, 0.07, 0.8); break;
      case 'blip': { const p = opt.pitch || 700; ping(D, 'sine', p, t, 0.035, 0.045, p * 1.12, 0.003); ping(D, 'triangle', p * 2, t, 0.025, 0.01); break; }
      case 'move': ping(D, 'sine', 1320, t, 0.025, 0.03, 1500, 0.002); break;
      case 'ok': kalimba(D, 784, t, 0.09); kalimba(D, 1175, t + 0.06, 0.09); break;
      case 'back': kalimba(D, 880, t, 0.07); kalimba(D, 659, t + 0.06, 0.07); break;
      case 'no': ping(D, 'triangle', 220, t, 0.09, 0.09, 180); ping(D, 'triangle', 196, t + 0.11, 0.12, 0.08, 160); break;
      case 'heart': bell(D, 1047, t, 0.05, 0.6); bell(D, 1319, t + 0.06, 0.045, 0.6); bell(D, 1568, t + 0.12, 0.045, 0.8); break;
      case 'love': [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => ep(D, f, t + i * 0.12, 0.9, 0.07, true)); bell(D, 1568, t + 0.5, 0.035, 1.6); bell(D, 2093, t + 0.62, 0.025, 1.6); break; // a love note: a soft rising chord
      case 'yip': ping(D, 'triangle', 720, t, 0.07, 0.11, 1250); ping(D, 'triangle', 800, t + 0.12, 0.07, 0.09, 1400); break;
      case 'grr': {
        const o = osc('sawtooth', 95, t), lp = bus.ac.createBiquadFilter(), g = gainAt(t), l = osc('sine', 17, t), lg = bus.ac.createGain();
        lp.type = 'lowpass'; lp.frequency.value = 380; o.frequency.linearRampToValueAtTime(82, t + 0.45);
        g.gain.linearRampToValueAtTime(0.16, t + 0.05); g.gain.setTargetAtTime(0.0001, t + 0.4, 0.05);
        lg.gain.value = 0.07; l.connect(lg); lg.connect(g.gain);
        o.connect(lp); lp.connect(g); link(g, D);
        o.start(t); l.start(t); o.stop(t + 0.7); l.stop(t + 0.7);
        break;
      }
      case 'squeak': ping(D, 'sine', 1500, t, 0.05, 0.05, 2200); break;
      case 'pop': ping(D, 'sine', 330, t, 0.06, 0.18, 880, 0.002); break;
      case 'door': ping(D, 'sine', 150, t, 0.08, 0.26, 90); hiss(D, t, 0.05, 0.05, 900, 0.8, 'lowpass'); ping(D, 'sine', 140, t + 0.12, 0.07, 0.16, 90); break;
      case 'horn':
        for (const [st, len] of [[0, 0.55], [0.75, 0.9]]) for (const f of [147, 148.6]) {
          const o = osc('sawtooth', f, t + st), lp = bus.ac.createBiquadFilter(), g = gainAt(t + st);
          lp.type = 'lowpass'; lp.frequency.value = 520;
          g.gain.linearRampToValueAtTime(0.07, t + st + 0.08); g.gain.setTargetAtTime(0.0001, t + st + len, 0.08);
          o.connect(lp); lp.connect(g); link(g, D); o.start(t + st); o.stop(t + st + len + 0.6);
        }
        break;
      case 'fanfare': [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => ep(D, f, t + i * 0.08, i === 4 ? 0.8 : 0.25, 0.08)); bell(D, 2093, t + 0.4, 0.035, 1); break;
      case 'sleep': [783.99, 659.25, 523.25, 392].forEach((f, i) => ep(D, f, t + i * 0.24, 0.5, 0.08, true)); break;
      case 'firework': hiss(D, t, 0.5, 0.15, 300, 0.7, 'lowpass'); for (let i = 0; i < 6; i++) hiss(D, t + 0.25 + i * 0.06, 0.02, 0.045, 5000, 1, 'highpass'); break;
      case 'purr': {
        const ac = bus.ac, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
        src.buffer = bus.noise; f.type = 'lowpass'; f.frequency.value = 320;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22, t + 0.1); g.gain.linearRampToValueAtTime(0.0001, t + 0.7);
        l.frequency.value = 24; lg.gain.value = 0.11; l.connect(lg); lg.connect(g.gain);
        src.connect(f); f.connect(g); link(g, D);
        src.start(t); src.stop(t + 0.75); l.start(t); l.stop(t + 0.75);
        break;
      }
      case 'bark': // Khaleesi: a scruffy little woof, twice
        for (const dt of [0, 0.21]) { ping(D, 'triangle', 380, t + dt, 0.1, 0.16, 190, 0.006); hiss(D, t + dt, 0.07, 0.1, 620, 1.2, 'bandpass'); }
        break;
      case 'meow': { // a cat: a rising, falling vowel; opt.pitch makes it higher or lower
        const p = opt.pitch || 1, o = osc('sawtooth', 520 * p, t), bp = bus.ac.createBiquadFilter(), g = gainAt(t);
        o.frequency.linearRampToValueAtTime(800 * p, t + 0.12); o.frequency.linearRampToValueAtTime(560 * p, t + 0.4);
        bp.type = 'bandpass'; bp.Q.value = 1.6;
        bp.frequency.setValueAtTime(900, t); bp.frequency.linearRampToValueAtTime(1500, t + 0.15); bp.frequency.linearRampToValueAtTime(800, t + 0.4);
        g.gain.linearRampToValueAtTime(0.12, t + 0.04); g.gain.setTargetAtTime(0.0001, t + 0.36, 0.04);
        o.connect(bp); bp.connect(g); link(g, D); o.start(t); o.stop(t + 0.6);
        break;
      }
      case 'munch': for (let i = 0; i < 3; i++) { hiss(D, t + i * 0.11, 0.05, 0.11, 1800 + i * 200, 1.5, 'bandpass'); ping(D, 'triangle', 180, t + i * 0.11, 0.04, 0.06); } break;
      case 'bonk': ping(D, 'sine', 520, t, 0.08, 0.16, 260); ping(D, 'triangle', 1040, t, 0.05, 0.04, 520); break;
    }
  }

  return { update, music, sfx };
})();
