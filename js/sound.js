// Synthesized sound effects and music (no audio files). The audio context
// is created on the first user action, as browsers require.
const Sfx = (() => {
  let ac = null, bus = null;
  let muted = Store.get("dp-muted") === "1";

  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      // Music goes through a low-pass filter so every tone is round and soft.
      const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500; lp.Q.value = 0.3;
      bus = ac.createGain(); bus.gain.value = 0.9;
      bus.connect(lp); lp.connect(ac.destination);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }

  // One tone. attack fades it in; the tail always fades out, so nothing clicks.
  function tone(out, freq, at, len, type, vol, attack, slideTo) {
    const a = ctx();
    if (!a || muted) return;
    const o = a.createOscillator(), g = a.createGain();
    const t = a.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.max(0.005, attack));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out === "music" ? bus : a.destination);
    o.start(t); o.stop(t + len + 0.05);
  }
  const note = (freq, at = 0, len = 0.12, type = "square", vol = 0.08, slideTo = null) => tone("fx", freq, at, len, type, vol, 0.005, slideTo);
  const soft = (freq, len, vol, attack = 0.03, type = "sine", at = 0) => { if (freq) tone("music", freq, at, len, type, vol, attack, null); };

  const play = {
    tap: () => note(520, 0, 0.05, "triangle", 0.06),
    coin: () => { note(988, 0, 0.07); note(1319, 0.07, 0.16); },
    // level = wins in a row: each win in a streak rings a little higher
    jackpot: (level = 1) => { const up = Math.pow(1.06, Math.min(Math.max(level, 1) - 1, 8)); [659, 784, 988, 1319].forEach((f, i) => note(f * up, i * 0.07, 0.14)); },
    bust: () => note(330, 0, 0.32, "sawtooth", 0.07, 90),
    rattle: () => { for (let i = 0; i < 5; i++) note(180 + Math.random() * 220, i * 0.05, 0.03, "square", 0.04); },
    miss: () => note(140, 0, 0.25, "square", 0.06),
    fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * 0.11, 0.18, "square", 0.07)),
    boo: () => [392, 330, 262].forEach((f, i) => note(f, i * 0.16, 0.22, "triangle", 0.08)),
    trophy: () => [784, 988, 1175, 1568].forEach((f, i) => note(f, i * 0.09, 0.3, "triangle", 0.07)),
    pop: () => note(700, 0, 0.06, "sine", 0.06, 1100),
    woof: () => { note(300, 0, 0.09, "sawtooth", 0.09, 190); note(280, 0.14, 0.11, "sawtooth", 0.09, 170); },
    thud: () => note(120, 0, 0.12, "sine", 0.12, 60),
    fizzle: () => { for (let i = 0; i < 7; i++) note(900 - i * 90 + Math.random() * 120, i * 0.035, 0.05, "sawtooth", 0.025); note(220, 0.05, 0.4, "sine", 0.05, 70); },
    sting: () => { note(523, 0, 0.1, "triangle", 0.08); note(784, 0.1, 0.22, "triangle", 0.08); },
    // A small "mew": the pitch rises quickly, wobbles, then falls away. Each one is a little different.
    meow: () => {
      const a = ctx();
      if (!a || muted) return;
      const pitch = 0.9 + Math.random() * 0.3, t = a.currentTime, len = 0.42 + Math.random() * 0.12;
      for (const [mult, vol, type] of [[1, 0.1, "triangle"], [2, 0.03, "sine"]]) {
        const o = a.createOscillator(), g = a.createGain(), wob = a.createOscillator(), depth = a.createGain();
        o.type = type;
        o.frequency.setValueAtTime(560 * pitch * mult, t);
        o.frequency.exponentialRampToValueAtTime(1020 * pitch * mult, t + 0.09);
        o.frequency.setValueAtTime(1020 * pitch * mult, t + 0.16);
        o.frequency.exponentialRampToValueAtTime(640 * pitch * mult, t + len);
        wob.frequency.value = 9; depth.gain.value = 16 * mult; wob.connect(depth); depth.connect(o.frequency);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.05);
        g.gain.setValueAtTime(vol, t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g); g.connect(a.destination);
        o.start(t); wob.start(t); o.stop(t + len + 0.05); wob.stop(t + len + 0.05);
      }
    },
    purr: () => { for (let i = 0; i < 9; i++) note(70 + (i % 2) * 12, i * 0.06, 0.05, "sawtooth", 0.05); },
    flip: () => note(240, 0, 0.12, "sine", 0.05, 620),
    cheer: () => [523, 659, 784, 1047, 1319].forEach((f, i) => { note(f, i * 0.08, 0.2, "triangle", 0.06); note(f * 1.5, i * 0.08 + 0.04, 0.2, "triangle", 0.03); }),
  };

  // ---- music ---------------------------------------------------------
  // Three short loops. Each track is { ms per step, fn(step) } and schedules
  // its own notes. Chords sit in the middle of the keyboard; there is no
  // deep bass, which sounded harsh on small speakers.
  const C = 262, D = 294, E = 330, F = 349, G = 392, A = 440, B = 494, c = 523, d = 587, e = 659, g = 784;
  const pad = (notes, len) => notes.forEach((f) => soft(f / 2, len, 0.022, len * 0.3, "triangle"));
  const TRACKS = {
    // start and ending pages: slow, warm, a little swing in the melody
    calm: {
      ms: 330,
      fn(s) {
        const mel = [e, 0, g, 0, e, 0, c, 0, d, 0, e, c, 0, 0, 0, 0, d, 0, e, 0, d, 0, A, 0, c, 0, d, A, 0, 0, 0, 0];
        const chords = [[C, E, G], [A, C * 2, E], [F, A, C * 2], [G, B, D * 2]];
        soft(mel[s % 32], 0.9, 0.04, 0.04);
        if (s % 8 === 0) pad(chords[(s / 8) % 4], 2.9);
        if (s % 8 === 4) soft(chords[Math.floor(s / 8) % 4][0], 0.5, 0.03, 0.02, "triangle");
      },
    },
    // playing chapters: light and bouncy, short plucked notes
    bounce: {
      ms: 210,
      fn(s) {
        const mel = [c, 0, e, g, 0, e, c, 0, d, 0, F * 2, A * 2, 0, F * 2, d, 0, c, 0, e, g, 0, g, e, c, d, e, d, c, G, 0, 0, 0];
        const roots = [C, C, F, F, C, C, G, G];
        soft(mel[s % 32], 0.28, 0.04, 0.012, "triangle");
        if (s % 2 === 0) soft(roots[Math.floor(s / 4) % 8], 0.2, 0.035, 0.02);
        if (s % 4 === 2) pad([roots[Math.floor(s / 4) % 8] * 2, roots[Math.floor(s / 4) % 8] * 2.5], 0.25);
      },
    },
    // watching chapters: a gentle rising and falling arpeggio
    wonder: {
      ms: 260,
      fn(s) {
        const chords = [[A / 2, C, E, A], [F / 2 * 2, A, c, F * 2], [C, E, G, c], [G / 2 * 2, B, d, g]];
        const ch = chords[Math.floor(s / 8) % 4], order = [0, 1, 2, 3, 2, 1, 2, 1];
        soft(ch[order[s % 8]], 0.7, 0.038, 0.02);
        if (s % 8 === 0) pad([ch[0], ch[2]], 2.0);
      },
    },
  };
  let timer = null, step = 0, wanted = null, playing = null, unlocked = false;

  document.addEventListener("visibilitychange", () => sync());   // no music in a hidden tab

  function sync() {
    const want = unlocked && !muted && !document.hidden ? wanted : null;
    if (want === playing) return;
    clearInterval(timer); timer = null; playing = null;
    if (want && ctx()) {
      playing = want; step = 0;
      timer = setInterval(() => { TRACKS[playing].fn(step); step += 1; }, TRACKS[want].ms);
    }
  }

  const music = (name) => { wanted = name; sync(); };
  const unlock = () => { if (!unlocked) { unlocked = true; sync(); } };

  function toggle() {
    muted = !muted;
    Store.set("dp-muted", muted ? "1" : "0");
    sync();
    return muted;
  }

  return { play, toggle, music, unlock, isMuted: () => muted };
})();
