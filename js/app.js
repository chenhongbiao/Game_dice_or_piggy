// Page flow and the interactive pieces of each chapter.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pages = $$(".page");
  const R = Engine.RULES;
  const S = Engine.STRATEGIES;
  const KEYS = Object.keys(S);
  const seed = () => (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const started = new Set();
  const arenas = {};                 // page number -> its Arena, for keyboard input
  const frames = [];                 // { el, fn }: drawn only while el is visible
  const onFrame = (el, fn) => frames.push({ el, fn });
  const show = (sel, html) => { const e = $(sel); e.innerHTML = html; e.hidden = false; };
  const unlock = (n) => { const b = $(".next", pages[n]); if (b) b.disabled = false; };
  const coins = (n) => `${n} coin${n === 1 ? "" : "s"}`.replace("-", "−");
  const local = (cv, e, w, h) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h]; };

  // ---- hidden trophies -----------------------------------------------
  const TROPHIES = {
    social: ["👋", "Social butterfly", "said hello to everyone"],
    oink: ["🐽", "Piggy whisperer", "poked the piggy 10 times"],
    snake: ["🐍", "Snake eyes", "rolled double ones on the start page"],
    mind: ["🔮", "Mind reader", "guessed the hidden odds"],
    hot: ["🔥", "On fire", "won 5 rolls in a row"],
    chaos: ["🌪️", "Chaos agent", "swapped Bea's dice 15 times in one run"],
    tour: ["🌍", "World tour", "raced in all three worlds"],
    scrooge: ["🪙", "Scrooge", "played a whole tournament at the piggy"],
    allin: ["🎲", "All in", "played a whole tournament on the dice"],
    beatbea: ["🎓", "Smarter than Bayes", "beat Bea in the tournament"],
    champ: ["👑", "Champion", "won the tournament"],
  };
  const got = new Set(JSON.parse(localStorage.getItem("dp-trophies") || "[]"));
  let toastTimer = null;
  function award(id) {
    if (got.has(id)) return;
    got.add(id); localStorage.setItem("dp-trophies", JSON.stringify([...got]));
    const t = $("#toast"); t.textContent = `${TROPHIES[id][0]} Trophy: ${TROPHIES[id][1]}`; t.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 3200);
    Sfx.play.trophy(); showTrophies();
  }
  function showTrophies() {
    $("#trophyTitle").textContent = `Hidden trophies: ${got.size} / ${Object.keys(TROPHIES).length}`;
    $("#trophies").innerHTML = Object.entries(TROPHIES).map(([id, [icon, name, how]]) =>
      got.has(id) ? `<div title="${how}"><span>${icon}</span>${name}</div>` : `<div class="locked"><span>?</span>???</div>`).join("");
  }
  Arena.hook = (a) => { if (a.streak >= 5) award("hot"); };

  // ---- navigation ----------------------------------------------------
  const dots = $("#dots");
  pages.forEach((p, i) => {
    const b = document.createElement("button");
    b.textContent = i === 0 ? "★" : i; b.title = p.dataset.title;
    b.setAttribute("aria-label", p.dataset.title);
    b.addEventListener("click", () => go(i));
    dots.appendChild(b);
  });

  function go(n) {
    pages.forEach((p, i) => p.classList.toggle("on", i === n));
    $$("button", dots).forEach((b, i) => b.classList.toggle("on", i === n));
    if (!started.has(n)) { started.add(n); (chapters[n] || (() => {}))(); }
    Arena.current = arenas[n] || null;       // arrow keys work straight away
    Sfx.music(["calm", "bounce", "bounce", "bounce", "wonder", "wonder", "bounce", "calm"][n]);
    if (n === pages.length - 1) showTrophies();
    window.scrollTo(0, 0);
    history.replaceState(null, "", `#${n}`);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) { Sfx.play.tap(); go(Number(b.dataset.go)); }
  });
  document.addEventListener("keydown", (e) => {
    Sfx.unlock();
    const a = Arena.current;
    if (!a || a.canvas.offsetParent === null) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); a.input(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); a.input(1); }
  });
  document.addEventListener("pointerdown", () => Sfx.unlock());

  const mute = $("#mute");
  mute.classList.toggle("off", Sfx.isMuted());
  mute.addEventListener("click", () => mute.classList.toggle("off", Sfx.toggle()));
  $("#restart").addEventListener("click", () => { history.replaceState(null, "", "#0"); location.reload(); });

  // ---- chapters ------------------------------------------------------
  const chapters = [
    // 0: title. Everything reacts to the pointer; dice, piggy and people can be poked.
    () => {
      const cv = $("#hero"), ctx = Sk.fit(cv, 800, 300);
      const cast = ["dan", "penny", "you", "sue", "carl", "bea"];
      const px = (i) => 265 + i * 56;
      let m = null, faces = [5, 3], rollT = 0, pigT = 0, parts = [], talks = [], oinks = 0, quiet = 0, lastPoke = -1, pokes = 0;
      const cheer = cast.map(() => 0), met = new Set();
      const LINES = {
        dan: ["Feeling lucky!", "Roll it. Roll it again.", "Piggy banks are for pigs.", "I once won 4 coins. Twice!"],
        penny: ["Hello, dear.", "Slow and steady.", "Never lost a coin. Ever.", "Dice? At my age?"],
        you: ["That's you!", "Nice crown, right?", "Hi, me."],
        sue: ["Hi! ...unless I just lost.", "I'm NOT sulking.", "Won? Again! Lost? Hmph."],
        carl: ["Heads... or tails?", "Thinking is overrated.", "Wheee!", "50/50. Always 50/50."],
        bea: ["Evidence, please.", "Probably hello. 87% sure.", "I updated my beliefs about you.", "Old news goes stale."],
        pig: ["Oink.", "Oink!", "One coin. As promised.", "Oink?"],
        win: ["Jackpot!", "Four coins!", "Hot dice!"],
        lose: ["Nothing.", "Cold dice.", "Ouch."],
      };
      const IDLE = {
        dan: ["Anyone rolling? Anyone?", "I can feel a six coming."], penny: ["*counts coins*", "Lovely weather for saving."],
        you: ["Press Play!", "Is this thing on?"], sue: ["Hmph.", "Fine. FINE."],
        carl: ["Left? Right? Left?", "*flips coin* ...lost it."], bea: ["Hmm. Interesting.", "Sample size: too small."],
      };
      const POKED = ["Stop poking!", "Hey!", "Okay, okay!", "That tickles!"];
      const anyOf = (l) => l[Math.floor(Math.random() * l.length)];
      const bubble = (str, x, y, delay = 0) => { talks.push({ str, x, y, t: -delay }); quiet = 0; if (!delay) Sfx.play.pop(); };
      const say = (who, x, y) => bubble(anyOf(LINES[who]), x, y);
      const burst = (x, y, n) => { for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -260 - Math.random() * 160, t: 0 }); };
      cv.addEventListener("pointermove", (e) => { m = local(cv, e, 800, 300); });
      cv.addEventListener("pointerleave", () => { m = null; });
      cv.addEventListener("pointerdown", (e) => {
        const [x, y] = local(cv, e, 800, 300);
        if (Math.hypot(x - 120, y - 150) < 100) {
          rollT = 0.45; Sfx.play.rattle();
          setTimeout(() => {
            faces = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
            if (faces[0] === 1 && faces[1] === 1) award("snake");
            talks = [];
            if (Math.random() < 0.5) {
              burst(120, 120, 4); Sfx.play.jackpot(); cheer.fill(1.2); say("win", 150, 78);
              bubble(anyOf(["Told you!", "See? SEE?", "Again! Again!"]), px(0), 132, 0.7);       // Dan gloats
            } else {
              Sfx.play.bust(); say("lose", 150, 78);
              bubble(anyOf(["Told you.", "Mm-hm.", "The piggy never does that."]), px(1), 132, 0.7); // Penny tuts
            }
          }, 450);
        } else if (Math.hypot(x - 690, y - 160) < 100) {
          pigT = 0.7; burst(690, 110, 1); Sfx.play.coin(); talks = []; say("pig", 660, 100);
          oinks += 1; if (oinks >= 10) award("oink");
        } else {
          const i = cast.findIndex((_, k) => Math.abs(x - px(k)) < 28);
          if (i >= 0 && y > 110) {
            pokes = i === lastPoke ? pokes + 1 : 1; lastPoke = i;
            cheer[i] = 1.2; talks = [];
            if (pokes >= 4 && pokes % 2 === 0) bubble(anyOf(POKED), px(i), 132); else say(cast[i], px(i), 132);
            met.add(i); if (met.size === cast.length) award("social");
          }
        }
      });
      onFrame(cv, (dt) => {
        ctx.clearRect(0, 0, 800, 300);
        rollT = Math.max(0, rollT - dt); pigT = Math.max(0, pigT - dt);
        const overDice = m && Math.hypot(m[0] - 120, m[1] - 150) < 100;
        const overPig = m && Math.hypot(m[0] - 690, m[1] - 160) < 100;
        if (overDice) Sk.ellipse(ctx, 120, 150, 100, 92, { stroke: "#e0523f", w: 3, amp: 2, seed: 20 });
        if (overPig) Sk.ellipse(ctx, 690, 160, 100, 88, { stroke: "#3f7fd0", w: 3, amp: 2, seed: 21 });
        Sk.dice(ctx, 120, 150, { rattle: rollT > 0 ? 1 : overDice ? 0.25 : 0, faces });
        Sk.piggy(ctx, 690, 160, { facing: -1, happy: pigT > 0 || overPig ? 1 : 0, scale: 0.9 });
        cast.forEach((k, i) => {
          cheer[i] = Math.max(0, cheer[i] - dt);
          const near = m && Math.abs(m[0] - px(i)) < 28 && m[1] > 110;
          Sk.person(ctx, px(i), 250, {
            color: k === "you" ? "#2b2940" : S[k].color, hat: Sk.HATS[k], scale: 0.8, seed: 30 + i,
            lean: m ? clamp((m[0] - px(i)) / 170, -1, 1) : 0, mood: cheer[i] > 0 || near ? 1 : 0,
          });
        });
        for (const p of parts) { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; Sk.coin(ctx, p.x, p.y, 11); }
        parts = parts.filter((p) => p.y < 320);
        // now and then someone speaks up unprompted
        quiet += dt;
        if (quiet > 7 && !talks.length) { const i = Math.floor(Math.random() * cast.length); bubble(anyOf(IDLE[cast[i]]), px(i), 132); cheer[i] = 0.6; }
        talks.forEach((tk, i) => { tk.t += dt; if (tk.t >= 0) Sk.bubble(ctx, tk.str, tk.x, tk.y, { seed: 3 + i }); });
        talks = talks.filter((tk) => tk.t < 2.4);
        Sk.text(ctx, "poke the dice, the piggy, anyone", 400, 284, { size: 17, color: "#9a94a6" });
      });
    },

    // 1: known odds
    () => {
      const n = 12, world = Engine.makeWorld(seed(), { n, fixed: 0.5 });
      const a = arenas[1] = new Arena($("#a1"), {
        world, rules: R.lab, oddsLabel: "wins 50% of the time",
        onDone: (r) => {
          show("#r1", `<p class="verdict">${coins(r.coins)}!</p>
            <p>Piggy only: ${n}. These dice pay 4 × ½ = <b>2 a roll</b> on average. Easy, when you know the odds.</p>`);
          unlock(1);
        },
      });
      onFrame(a.canvas, (dt) => a.frame(dt));
    },

    // 2: hidden, fixed odds, then guess
    () => {
      const n = 15; let p, a;
      const fresh = () => {
        p = Engine.PROBS[Math.floor(Math.random() * 4)];
        return { world: Engine.makeWorld(seed(), { n, fixed: p }), rules: R.lab, onDone: ask };
      };
      function ask(r) {
        show("#r2", `<p class="verdict">${coins(r.coins)}. How often did these dice win?</p>
          <div class="controls guess">${Engine.PROBS.map((q) => `<button data-q="${q}">${q * 100}%</button>`).join("")}</div>`);
        $$("#r2 [data-q]").forEach((b) => b.addEventListener("click", () => reveal(r, Number(b.dataset.q))));
      }
      function reveal(r, guess) {
        const rolls = r.picks.filter((x) => x.rolled), wins = rolls.filter((x) => x.won).length;
        const right = guess === p;
        if (right) { Sfx.play.fanfare(); award("mind"); } else Sfx.play.boo();
        const evidence = rolls.length === 0 ? "You never rolled, so you had no clue." : `Your clues: ${wins} win${wins === 1 ? "" : "s"} in ${rolls.length} roll${rolls.length === 1 ? "" : "s"}.`;
        show("#r2", `<p class="verdict">${right ? "Right!" : "Not quite."} They win ${p * 100}%.</p>
          <p>${evidence} Dice beat the piggy when they win <b>more than 1 in 4</b>, so here the better pick was <b>${p * 4 > 1 ? "the dice" : "the piggy"}</b>.</p>
          <p class="center"><button id="again2">Another pair</button></p>`);
        $("#again2").addEventListener("click", () => { $("#r2").hidden = true; a.reset(fresh()); });
        unlock(2);
      }
      a = arenas[2] = new Arena($("#a2"), fresh());
      onFrame(a.canvas, (dt) => a.frame(dt));
    },

    // 3: changing odds, then the reveal
    () => {
      const n = 40, world = Engine.makeWorld(seed(), { n, minLen: 8, maxLen: 14 });
      const a = arenas[3] = new Arena($("#a3"), {
        world, rules: R.lab,
        onDone: (r) => {
          const swaps = world.p.filter((q, i) => i > 0 && q !== world.p[i - 1]).length;
          show("#r3", `<p class="verdict">${coins(r.coins)}. The dice were swapped ${swaps} time${swaps === 1 ? "" : "s"}.</p>
            <p>Did your <b style="color:#d98a00">rolling</b> follow the <b class="red">hidden odds</b>?</p>`);
          $("#c3").hidden = false;
          unlock(3);
        },
      });
      onFrame(a.canvas, (dt) => a.frame(dt));
      onFrame($("#c3"), () => drawChart($("#c3"), { world, picks: a.picks, rules: R.lab, showBelief: false }));
    },

    // 4: Bea plays 200 picks by herself; the player swaps the dice under her
    () => {
      const cv = $("#bea"), ctx = Sk.fit(cv, 800, 450), N = 200, rules = R.lab, need = Engine.breakEven(rules);
      const btns = $$("#setP [data-p]");
      let p = 0.4, s;
      const pauseBtn = $("#pause4");
      const reset = () => {
        s = { swaps: 0, i: 0, b: Engine.flat(), shown: Engine.flat(), coins: 0, best: 0, hist: [], acc: 0, side: 0, lean: 0, mood: 0, faces: [5, 3], pop: null,
          paused: false, talk: null, cool: 0, since: 99, caught: true, puzzled: false, swapAt: [], atPig: 0 };
        $("#r4").hidden = true; pauseBtn.textContent = "Pause"; pauseBtn.disabled = false;
      };
      const anyOf = (l) => l[Math.floor(Math.random() * l.length)];
      // Bea talks back. force = true skips the short gap she leaves between remarks.
      const bea = (lines, force = false) => { if (!force && s.cool > 0) return; s.talk = { str: anyOf(lines), t: 0 }; s.cool = 3; Sfx.play.pop(); };
      reset();
      btns.forEach((b) => b.addEventListener("click", () => {
        if (Number(b.dataset.p) !== p && s.i < N) {
          s.swaps += 1; if (s.swaps >= 15) award("chaos");
          s.since = 0; s.caught = false; s.puzzled = false;
          s.swapAt = s.swapAt.filter((k) => s.i - k < 12).concat(s.i);
          if (s.swapAt.length >= 3) { bea(["Hey! Stop that!", "You're doing this on purpose.", "I can't think like this!", "Pick one. Please."], true); s.swapAt = []; }
        }
        p = Number(b.dataset.p); btns.forEach((x) => x.classList.toggle("on", x === b)); Sfx.play.tap();
      }));
      pauseBtn.addEventListener("click", () => { s.paused = !s.paused; pauseBtn.textContent = s.paused ? "Resume" : "Pause"; Sfx.play.tap(); });

      // What Bea says depends on what you did to the dice and whether she has caught on yet.
      function chat(before, rolled, won) {
        const now = Engine.expected(s.b);
        s.since += 1; s.atPig = rolled ? 0 : s.atPig + 1;
        if (!s.puzzled && !s.caught && rolled && ((before > 0.55 && !won) || (before < 0.3 && won))) {
          s.puzzled = true; bea(["Huh?", "That's odd...", "Wait a minute.", "Did something change?"]);
        } else if (!s.caught && s.since >= 3) {
          if (p >= 0.8 && now > 0.6) { s.caught = true; bea(["Great market! I knew it.", "Now we're talking!", "Hot dice. I'm staying.", "Thank you, whoever you are."], true); }
          else if (p <= 0.2 && now < need) { s.caught = true; bea(["Cold. Piggy time.", "Nope. I'm out.", "Nice try. I noticed.", "You think I wouldn't see that?"], true); }
          else if (p === 0.4 && s.since >= 10 && now > 0.3 && now < 0.5) { s.caught = true; bea(["Decent. I'll keep rolling.", "Not hot, not cold.", "Meh. It pays."]); }
        } else if (rolled && s.atPig === 0 && s.hist.length > 1 && !s.hist[s.hist.length - 2].rolled && Math.random() < 0.25) {
          bea(["Just checking...", "One little peek.", "Still cold? Let's see."]);
        }
      }

      function step() {
        const belief = Engine.expected(s.b), rolled = belief > need, won = rolled && Math.random() < p;
        const gain = rolled ? (won ? rules.win : rules.lose) : rules.safe;
        s.hist.push({ p, belief, rolled, won });
        s.b = Engine.bayesStep(s.b, rolled ? won : null, 0.1);
        s.coins += gain; s.best += Math.max(rules.safe, p * rules.win + (1 - p) * rules.lose);
        s.side = rolled ? -1 : 1; s.mood = rolled ? (won ? 1 : -1) : 0;
        if (rolled) s.faces = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
        s.pop = { str: `+${gain}`, x: rolled ? 120 : 400, t: 0, color: rolled ? (won ? "#d98a00" : "#d9412f") : "#3f7fd0" };
        s.i += 1;
        chat(belief, rolled, won);
        if (s.i === N) {
          Sfx.play.coin(); pauseBtn.disabled = true;
          bea(["That was fun. Again?", "Phew. Good game.", "I'd like a word with whoever runs this place."], true);
          show("#r4", `<p class="verdict">Bea made ${coins(s.coins)}. A crystal ball: about ${Math.round(s.best)}.</p>
            <p class="center"><button id="again4">Again</button></p>`);
          $("#again4").addEventListener("click", reset);
        }
      }

      const x = (i) => 46 + i * 3.66, y = (q) => 420 - 140 * q;
      onFrame(cv, (dt) => {
        if (s.i < N && !s.paused) { s.acc += dt; if (s.acc >= 0.17) { s.acc = 0; step(); } }
        s.cool = Math.max(0, s.cool - dt);
        s.lean += (s.side - s.lean) * Math.min(1, 10 * dt);
        ctx.clearRect(0, 0, 800, 450);
        // scene
        Sk.dice(ctx, 120, 120, { faces: s.faces, scale: 0.72, rattle: s.side < 0 && s.acc < 0.08 && s.i < N ? 1 : 0 });
        Sk.piggy(ctx, 400, 126, { facing: -1, scale: 0.66, happy: s.side > 0 && s.i < N ? 1 : 0 });
        Sk.person(ctx, 268 + 42 * s.lean, 206, { color: S.bea.color, hat: "specs", scale: 0.78, lean: s.lean, mood: s.i < N ? s.mood : 0, seed: 33 });
        Sk.coin(ctx, 34, 30, 12); Sk.text(ctx, String(s.coins), 54, 32, { size: 26, align: "left" });
        Sk.text(ctx, `pick ${Math.min(s.i + 1, N)} / ${N}`, 520, 232, { size: 17, align: "right", color: "#7a7488" });
        if (s.pop) { s.pop.t += dt; if (s.pop.t < 0.17) Sk.text(ctx, s.pop.str, s.pop.x, 44 - 20 * s.pop.t, { size: 28, color: s.pop.color }); }
        if (s.talk) { s.talk.t += dt; if (s.talk.t < 2.6) Sk.bubble(ctx, s.talk.str, 268 + 42 * s.lean + 12, 84, { seed: 9, maxX: 540 }); else s.talk = null; }
        if (s.paused) Sk.text(ctx, "paused", 268, 232, { size: 20, color: "#7a7488" });
        // belief bars
        Sk.text(ctx, "Bea's belief", 668, 24, { size: 20, color: "#1f9a8f" });
        Sk.line(ctx, 548, 196, 788, 196, { w: 2, seed: 34 });
        Engine.PROBS.forEach((q, i) => {
          s.shown[i] += (s.b[i] - s.shown[i]) * Math.min(1, 10 * dt);
          const bx = 585 + i * 55, h = 140 * s.shown[i];
          Sk.path(ctx, Sk.poly([[bx - 20, 196], [bx - 20, 196 - h], [bx + 20, 196 - h], [bx + 20, 196]]), { fill: "#bfe9e3", stroke: "#1f9a8f", seed: 35 + i });
          Sk.text(ctx, `${q * 100}%`, bx, 214, { size: 18, color: q === p ? "#e0523f" : "#2b2940" });
          if (q === p) Sk.text(ctx, "▲ truth", bx, 234, { size: 14, color: "#e0523f" });
        });
        // running chart: truth, belief, picks
        for (const q of [0, 0.5, 1]) Sk.line(ctx, 40, y(q), 780, y(q), { stroke: "#d9d3c2", w: 1.5, amp: 0.4 });
        ctx.setLineDash([5, 6]); Sk.line(ctx, 40, y(need), 780, y(need), { w: 1.5, amp: 0.2 }); ctx.setLineDash([]);
        Sk.text(ctx, "above this line: roll", 778, y(need) - 10, { size: 14, align: "right" });
        if (s.hist.length) {
          Sk.path(ctx, s.hist.flatMap((hh, i) => [[x(i) - 1.8, y(hh.p)], [x(i) + 1.8, y(hh.p)]]), { stroke: "#e0523f", w: 3, amp: 0.5, seed: 90 });
          Sk.path(ctx, s.hist.map((hh, i) => [x(i), y(hh.belief)]), { stroke: "#1f9a8f", w: 3, amp: 0.7, seed: 91 });
          s.hist.forEach((hh, i) => {
            ctx.beginPath(); ctx.arc(x(i), 438, 1.7, 0, 7);
            ctx.fillStyle = hh.rolled ? (hh.won ? "#f0b400" : "#d9412f") : "#3f7fd0"; ctx.fill();
          });
        }
      });
    },

    // 5: three worlds, bet and race
    () => {
      const cv = $("#raceC"), ctx = Sk.fit(cv, 800, 300), rules = R.sting, N = 200;
      const SCN = {
        boom: { icon: "📈", name: "Boom", world: { fixed: 0.8 }, like: "Think of stocks in a long bull run." },
        crash: { icon: "📉", name: "Crash", world: { fixed: 0.1 }, like: "Think of stocks in 2008." },
        coaster: { icon: "🎢", name: "Rollercoaster", world: {}, like: "Think of most of real life." },
      };
      let scn = "boom", bet = null, race = null;
      const champs = {};                       // scenario -> strategies ranked by 300-world average
      const sb = $$("#scn button");
      sb.forEach((b) => b.addEventListener("click", () => { scn = b.dataset.scn; sb.forEach((x) => x.classList.toggle("on", x === b)); Sfx.play.tap(); }));
      const cards = $("#cards");
      KEYS.forEach((k, i) => {
        const card = document.createElement("button");
        card.className = "card";
        card.innerHTML = `<canvas></canvas><b style="color:${S[k].color}">${S[k].name}</b><span>${S[k].motto}</span>`;
        const pc = $("canvas", card), pctx = Sk.fit(pc, 120, 120);
        onFrame(pc, () => { pctx.clearRect(0, 0, 120, 120); Sk.person(pctx, 60, 116, { color: S[k].color, hat: Sk.HATS[k], scale: 0.6, mood: bet === k ? 1 : 0, seed: 50 + i }); });
        card.addEventListener("click", () => { bet = k; $$(".card", cards).forEach((c) => c.classList.toggle("on", c === card)); $("#race").disabled = false; Sfx.play.tap(); });
        cards.appendChild(card);
      });

      $("#race").addEventListener("click", () => {
        const world = Engine.makeWorld(seed(), { n: N, ...SCN[scn].world });
        race = { scn, t: 0, done: false, totals: Object.fromEntries(KEYS.map((k) => [k, Engine.simulate(world, k, rules)])) };
        $("#r5").hidden = true; Sfx.play.rattle();
      });

      function finish() {
        race.done = true;
        const sc = SCN[race.scn];
        const best = Math.max(...KEYS.map((k) => race.totals[k][N - 1]));
        const winners = KEYS.filter((k) => race.totals[k][N - 1] === best), won = winners.includes(bet);
        if (won) Sfx.play.fanfare(); else Sfx.play.boo();
        const avg = Engine.average(rules, 300, { n: N, ...sc.world });
        champs[race.scn] = KEYS.slice().sort((a, b) => avg[b] - avg[a]);
        const champ = champs[race.scn][0];
        $("#shelf").innerHTML = Object.entries(SCN).map(([id, v]) =>
          `<span>${v.icon} ${v.name}: ${champs[id] ? `🏆 <b style="color:${S[champs[id][0]].color}">${S[champs[id][0]].name}</b>` : "?"}</span>`).join("");
        let moral = "";
        if (Object.keys(champs).length === 3) {
          award("tour");
          const steady = KEYS.filter((k) => Object.values(champs).every((order) => order.indexOf(k) < 2));
          if (steady.length) moral = `<p><b>Nobody knows which world comes next.</b> Only ${steady.map((k) => S[k].name).join(" and ")} finish${steady.length === 1 ? "es" : ""} in the top two of all three.</p>`;
        } else {
          moral = "<p>Now try another world.</p>";
        }
        show("#r5", `<p class="verdict">${winners.map((k) => S[k].name).join(" and ")}: ${coins(best)}. ${won ? "Good bet!" : `You bet on ${S[bet].name}.`}</p>
          <p>Over 300 ${sc.name} worlds, the best average goes to <b style="color:${S[champ].color}">${S[champ].name}</b>. ${sc.like}</p>${moral}`);
        unlock(5);
      }

      onFrame(cv, (dt) => {
        ctx.clearRect(0, 0, 800, 300);
        if (!race) { Sk.text(ctx, "pick a world, place a bet, run the race", 400, 150, { size: 26, color: "#7a7488" }); return; }
        race.t += dt;
        const k = Math.min(N - 1, Math.floor((race.t / 3.5) * N));
        if (k >= N - 1 && !race.done) finish();
        const fin = KEYS.map((key) => race.totals[key][N - 1]), top = Math.max(1, ...fin);
        KEYS.forEach((key, i) => {
          const v = race.totals[key][k], yy = 40 + i * 52, len = 420 * Math.max(0, v) / top;
          Sk.person(ctx, 40, yy + 19, { color: S[key].color, hat: Sk.HATS[key], scale: 0.25, mood: race.done && fin[i] === Math.max(...fin) ? 1 : 0, seed: 60 + i });
          Sk.text(ctx, S[key].name, 70, yy, { size: 22, align: "left", color: S[key].color });
          Sk.line(ctx, 240, yy, 240 + len, yy, { stroke: S[key].color, w: 14, seed: 65 + i });
          Sk.text(ctx, String(v).replace("-", "−"), 262 + len, yy, { size: 22, align: "left" });
        });
        Sk.text(ctx, `${SCN[race.scn].icon} ${SCN[race.scn].name} · pick ${k + 1} / ${N}`, 780, 286, { size: 16, align: "right", color: "#7a7488" });
      });
    },

    // 6: tournament
    () => {
      const rules = R.sting, N = 40, KEY = "dp-best-40";
      let world = null, a = null;
      const showBest = () => { const v = localStorage.getItem(KEY); $("#best").innerHTML = v === null ? "" : `Your best on this device: <b>${v}</b>`; };
      showBest();

      // Today's world is the same for everyone (seeded by the UTC date). Only a
      // player's first go at it each day can be posted to the shared ranking.
      const day = Net.today(), dayKey = `dp-daily-${day}`;
      const playedToday = () => localStorage.getItem(dayKey) !== null;
      const esc = (str) => String(str).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
      async function showBoard() {
        const [rows, counts] = await Promise.all([Net.top(day), Net.counts()]);
        if (!rows) { $("#board").hidden = true; return; }
        const games = counts && counts.find((q) => q.key === "games");
        const list = rows.length
          ? `<ol>${rows.map((q) => `<li><b>${esc(q.name)}</b><span>${q.coins}</span></li>`).join("")}</ol>`
          : "<p>Nobody yet today. Be the first!</p>";
        show("#board", `<h3>🏆 Today's world: top 10</h3>${list}
          <p class="small">One world per day, the same for everyone. Your first try counts.${games ? ` ${games.n} tournaments played so far.` : ""}</p>`);
      }
      showBoard();
      $("#tDaily").textContent = playedToday() ? "Today's world (practice)" : "Today's world";

      function start(kind) {            // kind: "daily", "random" or "same"
        if (kind === "daily") world = Engine.makeWorld(Number(day.replace(/-/g, "")), { n: N, minLen: 7, maxLen: 13 });
        else if (kind === "random" || !world) world = Engine.makeWorld(seed(), { n: N, minLen: 7, maxLen: 13 });
        const rivals = Object.fromEntries(KEYS.map((k) => [k, Engine.simulate(world, k, rules)]));
        const run = { world, rules, ranked: kind === "daily" && !playedToday() };
        const opts = { world, rules, rivals, track: true, timer: $("#clock").checked ? 3 : 0, onDone: (r) => finish(r, run, rivals) };
        if (a) a.reset(opts); else { a = arenas[6] = new Arena($("#a6"), opts); onFrame(a.canvas, (dt) => a.frame(dt)); }
        Arena.current = a;
        $("#r6").hidden = true; $("#c6").hidden = true; $("#tAgain").hidden = true;
        $$("#tOpts button, #tOpts input").forEach((b) => { b.disabled = true; });
        a.canvas.scrollIntoView({ block: "center" });
      }

      let final = null;
      function finish(r, run, rivals) {
        const rows = a.standings(), place = rows.findIndex((v) => v.key === "you") + 1;
        const prev = localStorage.getItem(KEY), isBest = prev === null || r.coins > Number(prev);
        if (isBest) localStorage.setItem(KEY, String(r.coins));
        if (place === 1) Sfx.play.fanfare(); else if (place === rows.length) Sfx.play.boo(); else Sfx.play.coin();
        const ord = ["1st", "2nd", "3rd", "4th", "5th", "6th"][place - 1];
        const gap = r.coins - rivals.bea[N - 1];
        const vsBea = gap > 0 ? `You beat Bea by ${gap}.` : gap === 0 ? "You tied with Bea." : `Bea was ${-gap} ahead.`;
        const post = run.ranked && Net.on
          ? `<div class="controls"><input id="nick" maxlength="12" placeholder="nickname" value="${esc(localStorage.getItem("dp-nick") || "")}" aria-label="Nickname">
             <button id="post" class="big">Post to today's ranking</button></div><p id="postMsg" class="small center"></p>`
          : "";
        show("#r6", `<p class="verdict">${ord} of ${rows.length} with ${coins(r.coins)}.${isBest ? " New personal best!" : ""}</p><p>${vsBea}</p>${post}`);
        Net.bump("games");
        if (run.ranked) {
          localStorage.setItem(dayKey, String(r.coins));
          $("#tDaily").textContent = "Today's world (practice)";
        }
        if (post) $("#post").addEventListener("click", async () => {
          const name = $("#nick").value.trim();
          if (!/^[A-Za-z0-9 _.-]{1,12}$/.test(name)) { $("#postMsg").textContent = "Use 1 to 12 letters, digits, spaces or _ . -"; return; }
          $("#post").disabled = true; localStorage.setItem("dp-nick", name);
          const ok = await Net.submit(name, r.coins);
          $("#postMsg").textContent = ok ? "Posted!" : "Could not reach the ranking. Try again later.";
          if (ok) { $("#nick").disabled = true; showBoard(); $("#board").scrollIntoView({ block: "center" }); } else $("#post").disabled = false;
        });
        final = { world: run.world, picks: r.picks, rules: run.rules, showBelief: false };
        const rolls = r.picks.filter((q) => q.rolled).length, misses = r.picks.filter((q) => q.miss).length;
        if (rolls === 0 && misses === 0) award("scrooge");
        if (rolls === N) award("allin");
        if (gap > 0) award("beatbea");
        if (place === 1) award("champ");
        $("#c6").hidden = false; $("#tAgain").hidden = false;
        $$("#tOpts button, #tOpts input").forEach((b) => { b.disabled = false; });
        showBest();
      }

      $("#tDaily").addEventListener("click", () => start("daily"));
      $("#tStart").addEventListener("click", () => start("random"));
      $("#tNew").addEventListener("click", () => start("random"));
      $("#tSame").addEventListener("click", () => start("same"));
      onFrame($("#c6"), () => { if (final) drawChart($("#c6"), final); });
      const idle = Sk.fit($("#a6"), Arena.W, Arena.H);
      onFrame($("#a6"), () => {
        if (a) return;
        idle.clearRect(0, 0, Arena.W, Arena.H);
        KEYS.concat("you").forEach((k, i) => Sk.person(idle, 150 + i * 100, 300, { color: k === "you" ? "#2b2940" : S[k].color, hat: Sk.HATS[k], scale: 0.9, mood: k === "you" ? 1 : 0, seed: 70 + i }));
        Sk.text(idle, "pick a world to start", 400, 90, { size: 30, color: "#7a7488" });
      });
    },

    // 7: about (static)
    () => {},
  ];

  // ---- main loop -----------------------------------------------------
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    Sk.setClock(now / 1000);
    for (const f of frames) if (f.el.offsetParent !== null) f.fn(dt, now / 1000);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Test hook: advance every visible piece by n frames of dt seconds.
  let fake = 0;
  window.DP = {
    step(n = 1, dt = 1 / 30) {
      for (let i = 0; i < n; i++) { fake += dt; Sk.setClock(fake); for (const f of frames) if (f.el.offsetParent !== null) f.fn(dt, fake); }
    },
  };

  // Shared play counter: one visit per browser session, shown on the start page.
  (async () => {
    if (!sessionStorage.getItem("dp-visit")) { sessionStorage.setItem("dp-visit", "1"); await Net.bump("visits"); }
    const counts = await Net.counts();
    const v = counts && counts.find((q) => q.key === "visits");
    if (v && v.n > 0) $("#count").textContent = `${v.n} visits so far`;
  })();

  const h = Number(location.hash.slice(1));
  go(Number.isInteger(h) && h >= 0 && h < pages.length ? h : 0);
})();
