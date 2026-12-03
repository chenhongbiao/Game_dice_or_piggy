// The playable scene: dice on the left, piggy on the right, you in the middle.
// Click a side (or press the left / right arrow key) to make a pick.
class Arena {
  static W = 800;
  static H = 450;
  static current = null;          // arena that receives keyboard input
  static calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;   // no screen shake

  constructor(canvas, opts) {
    this.canvas = canvas;
    this.ctx = Sk.fit(canvas, Arena.W, Arena.H);
    this.hover = 0; this.held = 0;
    this.touch = null;              // a finger that has landed but is not yet known to be a tap, a hold or a scroll
    canvas.addEventListener("pointermove", (e) => {
      this.hover = this.sideAt(e);
      if (e.pointerType === "mouse" && e.buttons === 0) this.held = 0;      // the button was let go somewhere else
      if (this.held) this.held = this.hover;
    });
    canvas.addEventListener("pointerleave", () => { this.hover = 0; this.held = 0; this.touch = null; });
    // Keep a finger or the mouse button down to keep choosing that side.
    canvas.addEventListener("pointerup", () => {
      if (this.touch) { const side = this.touch.side; this.touch = null; this.input(side); }     // a tap
      this.held = 0;
    });
    canvas.addEventListener("pointercancel", () => { this.held = 0; this.touch = null; });       // the touch became a scroll: no pick
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());       // a long press is not a right click here
    canvas.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") { this.touch = { side: this.sideAt(e), t: 0 }; return; }    // wait and see (frame() decides)
      e.preventDefault(); this.held = this.sideAt(e); this.input(this.held);
    });
    this.reset(opts);
  }

  // opts: world, rules, oddsLabel (string or null), timer (seconds, 0 = off),
  //       rivals ({key: running totals}), checkpoints ([pick numbers]),
  //       onPick(pick), onDone(result)
  reset(opts) {
    this.o = { oddsLabel: null, timer: 0, rivals: null, checkpoints: [], track: false, onPick() {}, onDone() {}, ...opts };
    this.snap = null;               // rival standings, refreshed every 5 picks
    this.i = 0; this.coins = 0; this.shown = 0; this.picks = [];
    this.phase = "idle"; this.t = 0; this.side = 0; this.lean = 0; this.mood = 0;
    this.queue = 0; this.streak = 0; this.shake = 0; this.flash = null;
    this.faces = [5, 3]; this.parts = []; this.pops = []; this.started = false;
    this.run = { side: 0, n: 0, losses: 0 }; this.quip = null;
    this.heat = 0; this.smoke = 0;
  }

  // Small remarks when the player keeps doing the same thing.
  remark(pick) {
    const r = this.run, side = pick.rolled ? -1 : 1;
    const hadLosses = r.losses;
    r.n = side === r.side ? r.n + 1 : 1; r.side = side;
    r.losses = pick.rolled ? (pick.won ? 0 : r.losses + 1) : r.losses;
    const say = (list) => { this.quip = { str: I18N.t(list[Math.floor(Math.random() * list.length)]), t: 0 }; Sfx.play.pop(); };
    if (pick.rolled && pick.won && hadLosses >= 3) say(["Finally!", "Worth the wait?", "Told you. Sort of."]);
    else if (r.losses === 3 && pick.rolled) say(["Ouch.", "Cold dice!", "Maybe... the piggy?"]);
    else if (r.losses === 5 && pick.rolled) say(["This is fine.", "Dan, is that you?", "The piggy is right there."]);
    else if (side > 0 && r.n === 5) say(["Comfy over there?", "Oink oink oink.", "The dice miss you."]);
    else if (side > 0 && r.n === 10) say(["Are you... Penny?", "Still here? Still here.", "A coin is a coin is a coin."]);
    else if (side < 0 && r.n === 7) say(["All in, huh?", "Brave. Or stubborn.", "The piggy feels ignored."]);
    else if (this.streak === 6) say(["Unstoppable!", "Is this even legal?"]);
  }

  sideAt(e) {
    const r = this.canvas.getBoundingClientRect();
    return (e.clientX - r.left) / r.width < 0.5 ? -1 : 1;
  }

  // side: -1 = dice, +1 = piggy
  input(side) {
    Arena.current = this;
    if (this.phase === "check") { this.phase = "idle"; this.t = 0; return; }
    if (this.phase === "done") return;
    if (this.phase !== "idle") { this.queue = side; return; }
    if (!this.started) {            // first pick: make sure the whole scene is on screen
      const r = this.canvas.getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight) this.canvas.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    this.started = true;
    if (this.quip && this.quip.t > 0.8) this.quip = null;       // a remark belongs to the pick it was about
    this.side = side; this.phase = "roll"; this.t = 0; this.mood = 0;
    if (side < 0) Sfx.play.rattle(); else Sfx.play.tap();
  }

  resolve(miss = false) {
    const { world, rules } = this.o;
    const rolled = !miss && this.side < 0, won = world.win[this.i];
    const gain = miss ? 0 : rolled ? (won ? rules.win : rules.lose) : rules.safe;
    const pick = { i: this.i, rolled, won: rolled && won, miss, gain };
    this.picks.push(pick); this.coins += gain;
    const x = miss ? 400 : 400 + 200 * this.side;
    const wasHot = this.streak >= 3;
    if (!rolled) this.streak = 0;                  // a hot streak ends when you walk away or run out of time
    if (wasHot && !(rolled && won)) { this.smoke = 0.001; Sfx.play.fizzle(); }   // the fire goes out in a puff
    if (rolled) {
      // the faces tell the story: high dice on a win, low dice on a loss
      const face = () => (won ? 4 : 1) + Math.floor(Math.random() * 3);
      this.faces = [face(), face()];
      this.streak = won ? this.streak + 1 : 0;
      this.mood = won ? 1 : -1;
      if (won) Sfx.play.jackpot(this.streak); else { Sfx.play.bust(); this.shake = 1; }
    } else if (miss) {
      this.mood = -1; this.flash = { color: "rgba(215,60,60,", a: 0.55 }; Sfx.play.miss();
    } else {
      this.mood = 0; Sfx.play.coin();
    }
    for (let k = 0; k < Math.max(gain, 0); k++) {
      this.parts.push({ x0: x + (Math.random() - 0.5) * 50, y0: 190, t: -k * 0.07, up: 60 + Math.random() * 60 });
    }
    if (gain < 0) this.parts.push({ x0: 62, y0: 40, t: 0, lost: true, dx: 80 + Math.random() * 60 });
    this.pops.push({ x, y: this.o.track ? 178 : 120, t: 0, str: miss ? I18N.t("too slow!") : (gain > 0 ? "+" : "") + gain, color: gain > 0 ? (rolled ? "#d98a00" : "#3f7fd0") : "#d9412f" });
    this.phase = "show"; this.t = 0;
    if (!miss) this.remark(pick);
    this.o.onPick(pick);
    if (Arena.hook) Arena.hook(this, pick);
  }

  next() {
    this.i += 1; this.mood = 0;
    if (this.o.track && this.i % 5 === 0) {
      const before = this.snap && this.snap[0].key;
      this.snap = this.standings(); this.snapT = 0;
      if (before && before !== this.snap[0].key && this.i < this.o.world.n) Sfx.play.sting();    // a new leader
    }
    if (this.i >= this.o.world.n) {
      this.phase = "done";
      this.o.onDone({ coins: this.coins, picks: this.picks });
    } else if (this.o.checkpoints.includes(this.i)) {
      this.phase = "check"; this.t = 0; Sfx.play.tap();
    } else {
      this.phase = "idle"; this.t = 0;
      const q = this.queue || this.held;                // a queued tap, or a side that is being held down
      this.queue = 0;
      if (q) this.input(q);
    }
  }

  standings() {
    const rows = [{ key: "you", name: I18N.t("YOU"), total: this.coins }];
    for (const [k, tot] of Object.entries(this.o.rivals || {})) {
      rows.push({ key: k, name: Engine.STRATEGIES[k].name, total: this.i > 0 ? tot[this.i - 1] : 0 });
    }
    return rows.sort((a, b) => b.total - a.total);
  }

  frame(dt) {
    this.t += dt; this.dt = dt; this.clock = (this.clock || 0) + dt;
    // a finger that has rested for a moment without scrolling is a hold
    if (this.touch) { this.touch.t += dt; if (this.touch.t > 0.18) { this.held = this.touch.side; this.touch = null; this.input(this.held); } }
    const target = this.phase === "done" ? 0 : this.phase === "idle" ? this.hover * 0.35 : this.side;
    this.lean += (target - this.lean) * Math.min(1, 12 * dt);
    this.shake = Math.max(0, this.shake - 4 * dt);
    if (this.flash) { this.flash.a -= dt * 1.2; if (this.flash.a <= 0) this.flash = null; }
    if (this.phase === "roll" && this.t >= (this.side < 0 ? 0.38 : 0.1)) this.resolve();
    else if (this.phase === "show" && this.t >= (this.queue || this.held ? 0.3 : 0.55)) this.next();
    else if (this.phase === "idle" && this.o.timer && this.started && this.t >= this.o.timer) { this.side = 0; this.resolve(true); }
    else if (this.phase === "check" && this.t >= 4) { this.phase = "idle"; this.t = 0; }
    for (const p of this.parts) p.t += dt;
    for (const p of this.parts) if (!p.lost && !p.done && p.t >= 0.55) { p.done = true; this.shown += 1; this.bump = 1; }
    this.bump = Math.max(0, (this.bump || 0) - 5 * dt);
    this.parts = this.parts.filter((p) => p.t < (p.lost ? 0.9 : 0.55));
    if (this.parts.every((p) => p.lost)) this.shown = this.coins;
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 0.9);
    this.draw();
  }

  draw() {
    const c = this.ctx, { world, rules } = this.o, W = Arena.W, H = Arena.H;
    c.save();
    c.clearRect(0, 0, W, H);
    if (this.shake > 0 && !Arena.calm) c.translate((Math.random() - 0.5) * 14 * this.shake, (Math.random() - 0.5) * 14 * this.shake);

    // highlight under the hovered / chosen side
    const hl = this.phase === "done" ? 0 : this.phase === "idle" ? this.hover : this.side;
    if (hl) {
      Sk.ellipse(c, 400 + 200 * hl, 222, 118, 96, { stroke: hl < 0 ? "#e0523f" : "#3f7fd0", w: 4, amp: 2, seed: 40 });
    }
    // a hot streak sets the dice on fire: the flames stand behind them and grow with every win
    this.heat = (this.heat || 0) + ((this.streak >= 3 && this.phase !== "done" ? Math.min(1, 0.45 + 0.11 * this.streak) : 0) - (this.heat || 0)) * Math.min(1, 6 * (this.dt || 0));
    if (this.heat > 0.03) Sk.fire(c, 200, 262, 96, (this.o.track ? 150 : 190) * this.heat, this.clock || 0);
    Sk.dice(c, 200, 215, { rattle: this.phase === "roll" && this.side < 0 ? 1 : 0, faces: this.faces });
    if (this.smoke) { this.smoke += (this.dt || 0) / 1.1; if (this.smoke < 1) Sk.smoke(c, 200, 190, this.smoke); else this.smoke = 0; }
    Sk.piggy(c, 600, 222, { facing: -1, happy: this.phase === "show" && this.side > 0 ? 1 : 0 });
    Sk.text(c, I18N.t("DICE: {a} or {b}", { a: rules.win, b: String(rules.lose).replace("-", "−") }), 200, 338, { size: 22 });
    Sk.text(c, I18N.t("PIGGY: always {a}", { a: rules.safe }), 600, 338, { size: 22 });
    if (this.o.oddsLabel) Sk.text(c, this.o.oddsLabel, 200, 366, { size: 20, color: "#e0523f" });
    if (this.streak >= 3 && this.phase !== "done") {
      Sk.text(c, I18N.t("HOT ×{n}!", { n: this.streak }), 200, (this.o.oddsLabel ? 392 : 368) - 3 * Math.sin(this.t * 14), { size: 24, color: "#e8731f", rot: -0.04 });
    }
    Sk.person(c, 400 + 95 * this.lean, 345, { lean: this.lean, mood: this.phase === "show" ? this.mood : 0, hat: "crown", walk: Math.abs(target(this) - this.lean) > 0.1 ? 1 : 0 });

    if (this.quip && this.phase !== "done") {
      this.quip.t += this.dt || 0;
      if (this.quip.t < 2) Sk.bubble(c, this.quip.str, 400 + 95 * this.lean + 14, 205, { seed: 7 }); else this.quip = null;
    }

    // purse and pick counter
    Sk.coin(c, 40, 38, 15 + 5 * (this.bump || 0));        // the purse swells as each coin lands
    Sk.text(c, String(this.shown), 64, 40, { size: 30 + 8 * (this.bump || 0), align: "left" });
    Sk.text(c, I18N.t("pick {i} / {n}", { i: Math.min(this.i + 1, world.n), n: world.n }), W - 28, 38, { size: 20, align: "right" });

    // arrow-key reminders
    for (const [x, ch, on] of [[66, "←", hl < 0], [734, "→", hl > 0]]) {
      Sk.path(c, Sk.poly([[x - 20, 322], [x + 20, 322], [x + 20, 354], [x - 20, 354], [x - 20, 322]]), { close: true, fill: on ? "#f8c63a" : "#ffffff", w: 2.5, seed: 44 + x });
      Sk.text(c, ch, x, 338, { size: 24 });
    }

    // race track: where everyone stood at the last multiple of 5 picks
    if (this.o.track && this.phase !== "done") {
      this.snapT = (this.snapT || 0) + (this.dt || 0);
      Sk.line(c, 170, 96, 630, 96, { w: 2, stroke: "#9a94a6", seed: 62 });
      const rows = this.snap || this.standings().map((r) => ({ ...r, total: 0 }));
      const top = Math.max(1, ...rows.map((r) => r.total));
      rows.slice().reverse().forEach((r, k) => {
        const col = r.key === "you" ? "#2b2940" : Engine.STRATEGIES[r.key].color;
        Sk.person(c, 170 + 460 * Math.max(0, r.total) / top, 96, { color: col, hat: Sk.HATS[r.key], scale: r.key === "you" ? 0.27 : 0.21, walk: this.snapT < 0.8 ? 1 : 0, seed: 63 + k });
      });
      const left = world.n - this.i;
      if (left <= 5) Sk.text(c, I18N.t("Last {n} picks!", { n: left }), 400, 118, { size: 19 + 2 * Math.sin(this.t * 10), color: "#d9412f" });
      else if (this.snap) Sk.text(c, this.snap[0].key === "you" ? I18N.t("You lead!") : I18N.t("{name} leads!", { name: this.snap[0].name }), 400, 118, { size: 17, color: "#7a7488" });
      else Sk.text(c, I18N.t("the race updates every 5 picks"), 400, 118, { size: 17, color: "#7a7488" });
    }

    // countdown bar
    if (this.o.timer && this.phase === "idle" && this.started) {
      const f = Math.max(0, 1 - this.t / this.o.timer);
      Sk.line(c, 300, 40, 300 + 200 * f, 40, { stroke: f < 0.35 ? "#d9412f" : "#2b2940", w: 7, seed: 60 });
    }

    // history strip
    const sx = (i) => 34 + (i * (W - 68)) / Math.max(1, world.n - 1);
    Sk.line(c, 26, 428, W - 26, 428, { w: 2, seed: 61 });
    for (const p of this.picks) {
      const x = sx(p.i), y = 410;
      if (p.miss) Sk.line(c, x - 4, y, x + 4, y, { stroke: "#9a94a6", w: 2, amp: 0.3 });
      else if (!p.rolled) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fillStyle = "#3f7fd0"; c.fill(); }
      else if (p.won) Sk.coin(c, x, y, 5.5);
      else { Sk.line(c, x - 4, y - 4, x + 4, y + 4, { stroke: "#d9412f", w: 2.5, amp: 0.3 }); Sk.line(c, x - 4, y + 4, x + 4, y - 4, { stroke: "#d9412f", w: 2.5, amp: 0.3 }); }
    }

    // flying coins and pop-up numbers
    for (const p of this.parts) {
      if (p.t < 0) continue;
      if (p.lost) { Sk.coin(c, p.x0 + p.dx * p.t, p.y0 - 60 * p.t + 220 * p.t * p.t, 11, 1 - p.t / 0.9); continue; }
      const u = p.t / 0.55, e = u * u * (3 - 2 * u);
      Sk.coin(c, p.x0 + (40 - p.x0) * e, p.y0 + (38 - p.y0) * e - p.up * Math.sin(Math.PI * u), 12);
    }
    for (const p of this.pops) {
      c.globalAlpha = Math.min(1, (0.9 - p.t) * 4);
      Sk.text(c, p.str, p.x, p.y - 46 * Math.min(1, p.t * 3), { size: 44 - 10 * Math.min(1, p.t * 3), color: p.color });
      c.globalAlpha = 1;
    }
    if (!this.started && this.phase === "idle") {
      Sk.text(c, I18N.t("click a side, or press ← →"), 400, 388 + 3 * Math.sin(this.t * 4), { size: 20, color: "#7a7488" });
    }
    c.restore();
    if (this.flash) { c.fillStyle = this.flash.color + this.flash.a + ")"; c.fillRect(0, 0, W, H); }
    if (this.phase === "check") this.drawStandings(I18N.t("CHECKPOINT"), I18N.t("click to keep going"));
    if (this.phase === "done") {
      if (this.o.rivals) this.drawStandings(I18N.t("FINAL STANDINGS"), "");
      else { c.fillStyle = "rgba(253,248,232,.55)"; c.fillRect(0, 0, W, H - 55); }
    }
  }

  drawStandings(title, foot) {
    const c = this.ctx, rows = this.standings();
    c.fillStyle = "rgba(253,248,232,.93)"; c.fillRect(0, 0, Arena.W, Arena.H);
    Sk.text(c, title, 400, 52, { size: 34 });
    const top = Math.max(1, ...rows.map((r) => r.total));
    rows.forEach((r, k) => {
      const y = 108 + k * 50, col = r.key === "you" ? "#d98a00" : Engine.STRATEGIES[r.key].color;
      Sk.text(c, `${k + 1}.`, 150, y, { size: 24, align: "right" });
      Sk.person(c, 190, y + 18, { color: col, hat: Sk.HATS[r.key], scale: 0.24, seed: 70 + k });
      Sk.text(c, r.name, 222, y, { size: 24, align: "left", color: col });
      Sk.line(c, 420, y, 420 + 220 * Math.max(0, r.total) / top, y, { stroke: col, w: 12, seed: 80 + k });
      Sk.text(c, String(r.total), 670, y, { size: 24, align: "left" });
    });
    Sk.text(c, foot, 400, 425, { size: 18, color: "#7a7488" });
  }
}

function target(a) { return a.phase === "done" ? 0 : a.phase === "idle" ? a.hover * 0.35 : a.side; }

// The "paper figure": true dice odds, a Bayesian's belief built from the
// player's own picks, the break-even line and one mark per pick.
function drawChart(canvas, { world, picks, rules, showBelief = true, showChoice = true }) {
  const W = 800, H = 250, c = Sk.fit(canvas, W, H);
  c.clearRect(0, 0, W, H);
  const x = (i) => 70 + (i * (W - 100)) / Math.max(1, world.n - 1);
  const y = (p) => 190 - 150 * p;
  for (const p of [0, 0.5, 1]) {
    Sk.line(c, 62, y(p), W - 22, y(p), { stroke: "#d9d3c2", w: 1.5, amp: 0.4 });
    Sk.text(c, `${p * 100}%`, 54, y(p), { size: 15, align: "right", color: "#7a7488" });
  }
  const be = Engine.breakEven(rules);
  c.setLineDash([5, 6]); Sk.line(c, 62, y(be), W - 22, y(be), { stroke: "#2b2940", w: 1.5, amp: 0.2 }); c.setLineDash([]);
  Sk.text(c, I18N.t("break-even"), W - 24, y(be) - 10, { size: 14, align: "right", color: "#2b2940" });
  const steps = [];
  world.p.forEach((p, i) => { steps.push([x(i) - 5, y(p)], [x(i) + 5, y(p)]); });
  Sk.path(c, steps, { stroke: "#e0523f", w: 3.5, amp: 0.8, seed: 90 });
  if (showBelief && picks.length) {
    const b = Engine.beliefTrace(picks);
    Sk.path(c, b.map((v, i) => [x(i), y(v)]), { stroke: "#1f9a8f", w: 3.5, amp: 0.8, seed: 91 });
  }
  for (const p of picks) {
    const px = x(p.i), py = 222;
    if (p.miss) continue;
    if (!p.rolled) { c.beginPath(); c.arc(px, py, 3, 0, 7); c.fillStyle = "#3f7fd0"; c.fill(); }
    else if (p.won) Sk.coin(c, px, py, 5.5);
    else { Sk.line(c, px - 4, py - 4, px + 4, py + 4, { stroke: "#d9412f", w: 2.5, amp: 0.3 }); Sk.line(c, px - 4, py + 4, px + 4, py - 4, { stroke: "#d9412f", w: 2.5, amp: 0.3 }); }
  }
  if (showChoice && picks.length) {
    // how often the player rolled, over the last 5 picks
    const rate = picks.map((_, i) => { const w = picks.slice(Math.max(0, i - 4), i + 1); return w.filter((q) => q.rolled).length / w.length; });
    Sk.path(c, rate.map((v, i) => [x(i), y(v)]), { stroke: "#d98a00", w: 3, amp: 0.8, seed: 92 });
  }
  const legend = [[I18N.t("dice win chance"), "#e0523f", true], [I18N.t("how often YOU rolled"), "#d98a00", showChoice], [I18N.t("Bea's belief from your picks"), "#1f9a8f", showBelief]];
  let lx = 70;
  for (const [str, col, on] of legend) {
    if (!on) continue;
    Sk.line(c, lx, 18, lx + 22, 18, { stroke: col, w: 4, amp: 0.5 });
    Sk.text(c, str, lx + 28, 18, { size: 16, align: "left", color: col });
    lx += 46 + c.measureText(str).width;
  }
}
