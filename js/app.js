// Page flow and the interactive pieces of each chapter.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { t, coins } = I18N, tl = I18N.list;
  I18N.page();
  const pages = $$(".page");
  const R = Engine.RULES;
  const S = Engine.STRATEGIES;
  const KEYS = Object.keys(S);
  const SITE = "https://chenhongbiao.github.io/Game_dice_or_piggy/";
  const seed = () => (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const anyOf = (l) => l[Math.floor(Math.random() * l.length)];
  const esc = (str) => String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const started = new Set();
  const arenas = {};                 // page number -> its Arena, for keyboard input
  const frames = [];                 // { el, fn }: drawn only while el is visible
  const onFrame = (el, fn) => frames.push({ el, fn });
  const show = (sel, html) => { const e = $(sel); e.innerHTML = html; e.hidden = false; };
  const unlock = (n) => { const b = $(".next", pages[n]); if (b) b.disabled = false; };
  const local = (cv, e, w, h) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h]; };
  async function copyText(text) { try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; } }

  // ---- hidden trophies -----------------------------------------------
  // id: [icon, name, how it was earned, hint shown while it is still locked]
  const TROPHIES = {
    social: ["👋", "Social butterfly", "said hello to everyone", "Be polite on the start page."],
    oink: ["🐽", "Piggy whisperer", "poked the piggy 10 times", "Somebody on the start page loves attention."],
    snake: ["🐍", "Snake eyes", "rolled double ones on the start page", "The smallest roll there is."],
    cat: ["🐱", "Cat person", "petted the cat", "Wait a while. Or say its sound."],
    dog: ["🐶", "Dog person", "petted the dog", "The other pet. It has a sound too."],
    drop: ["🪂", "Lands on its feet", "picked up a pet and let go", "Pets can be carried. Gently."],
    zoo: ["🏃", "Classic", "saw the dog chase the cat", "Two pets at once."],
    fly: ["🦸", "Superdog", "let go of the dog in mid-air", "Dogs don't fall."],
    konami: ["🕹️", "Old school", "entered the classic code", "↑ ↑ ↓ ↓ ← → ← → on the start page."],
    lucky: ["🍀", "Lucky cat", "petted a rare cat", "Not every cat is the same. Some are rare."],
    kite: ["🪁", "Walkies gone wrong", "lifted the cat and its walker came too", "Pick up a cat that is on a lead."],
    flip: ["🔄", "Or what?", "turned the title around", "The smallest word in the title."],
    mind: ["🔮", "Mind reader", "guessed the hidden odds", "Chapter 2: read the dice."],
    hot: ["🔥", "On fire", "won 5 rolls in a row", "Keep winning."],
    chaos: ["🌪️", "Chaos agent", "swapped Bea's dice 15 times in one run", "Chapter 4: can't make up your mind?"],
    fool: ["🃏", "Trickster", "kept Bea under 80% of the crystal ball", "Chapter 4: give Bea a bad day."],
    tour: ["🌍", "World tour", "raced in all three worlds", "Chapter 5: see the world."],
    scrooge: ["🪙", "Scrooge", "played a whole tournament at the piggy", "A tournament without risk."],
    allin: ["🎲", "All in", "played a whole tournament on the dice", "A tournament without fear."],
    clean: ["🧼", "Clean hands", "rolled 5 or more times in a tournament and never lost", "Roll often. Never lose."],
    beatbea: ["🎓", "Smarter than Bayes", "beat Bea in the tournament", "Out-think the thinker."],
    champ: ["👑", "Champion", "won the tournament", "Finish first."],
    daily: ["📅", "Regular", "posted a score to today's ranking", "Join today's ranking."],
    share: ["📣", "Show-off", "shared a result", "Tell someone how it went."],
    polyglot: ["🗣️", "Polyglot", "switched language", "Sprechen Sie Würfel? 会说骰子吗?"],
  };
  const saved = Store.json("dp-trophies", []);       // may be anything if the stored value was damaged
  const got = new Set((Array.isArray(saved) ? saved : []).filter((id) => typeof id === "string" && id in TROPHIES));
  // Trophies won at the same moment are announced one after another.
  const toasts = [];
  let toasting = false;
  function nextToast() {
    const el = $("#toast");
    if (!toasts.length) { toasting = false; el.classList.remove("on"); return; }
    toasting = true;
    const id = toasts.shift();
    el.textContent = `${TROPHIES[id][0]} ${t("Trophy: {name}", { name: t(TROPHIES[id][1]) })}`; el.classList.add("on");
    Sfx.play.trophy(); Fx.confetti(45);
    setTimeout(() => { el.classList.remove("on"); setTimeout(nextToast, 350); }, 2400);
  }
  function award(id) {
    if (got.has(id)) return;
    got.add(id); Store.set("dp-trophies", JSON.stringify([...got]));
    toasts.push(id); showTrophies();
    if (!toasting) nextToast();
  }
  function showTrophies() {
    $("#trophyTitle").textContent = t("Hidden trophies: {a} / {b}", { a: got.size, b: Object.keys(TROPHIES).length });
    $("#trophies").innerHTML = Object.entries(TROPHIES).map(([id, [icon, name]]) =>
      got.has(id) ? `<button data-t="${id}"><span>${icon}</span>${t(name)}</button>` : `<button class="locked" data-t="${id}"><span>?</span>???</button>`).join("");
  }
  // Click a trophy: how you earned it, or a hint if it is still locked.
  $("#trophies").addEventListener("click", (e) => {
    const b = e.target.closest("[data-t]");
    if (!b) return;
    const [icon, name, how, hint] = TROPHIES[b.dataset.t];
    $("#trophyHint").textContent = got.has(b.dataset.t) ? `${icon} ${t(name)}: ${t(how)}` : t("Hint: {hint}", { hint: t(hint) });
    Sfx.play.pop();
  });
  Pets.init((name, how) => { award(name === "both" ? "zoo" : how in TROPHIES ? how : name); });

  // Click the "or" in the title a few times and the title changes its mind.
  let orClicks = 0;
  $("h1 .or").addEventListener("click", (e) => {
    orClicks += 1; Sfx.play.pop();
    e.currentTarget.classList.remove("spin"); void e.currentTarget.offsetWidth; e.currentTarget.classList.add("spin");
    if (orClicks % 3 === 0) {
      const [a, b] = [$("#w1"), $("#w2")];
      [a.textContent, b.textContent] = [b.textContent, a.textContent];
      Sfx.play.flip(); award("flip");
    }
  });
  Arena.hook = (a) => { if (a.streak >= 5) award("hot"); };
  if (Store.session.get("dp-switched")) { Store.session.set("dp-switched", ""); setTimeout(() => award("polyglot"), 600); }

  // ---- navigation ----------------------------------------------------
  const dots = $("#dots");
  pages.forEach((p, i) => {
    const b = document.createElement("button");
    b.textContent = i === 0 ? "★" : i; b.title = t(p.dataset.title);
    b.setAttribute("aria-label", t(p.dataset.title));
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
    if (b) { Sfx.play.flip(); go(Number(b.dataset.go)); }
  });
  // The classic code, on the start page only (elsewhere the arrows are picks).
  const CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight"];
  let codeAt = 0;
  document.addEventListener("keydown", (e) => {
    Sfx.unlock();
    if (pages[0].classList.contains("on")) {
      // a third "up" in a row still counts as the first two
      codeAt = e.key === CODE[codeAt] ? codeAt + 1 : e.key === "ArrowUp" ? Math.min(codeAt === 2 ? 2 : 1, 2) : 0;
      if (codeAt === CODE.length) { codeAt = 0; Fx.confetti(260); Sfx.play.cheer(); award("konami"); }
    }
    const a = Arena.current;
    if (!a || a.canvas.offsetParent === null) return;
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;   // typing a nickname is not a pick
    if (e.key === "ArrowLeft") { e.preventDefault(); a.input(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); a.input(1); }
  });
  document.addEventListener("pointerdown", () => Sfx.unlock());
  // Letting go of an arrow key ends the repeat at once: nothing stays queued.
  document.addEventListener("keyup", (e) => {
    if (Arena.current && (e.key === "ArrowLeft" || e.key === "ArrowRight")) Arena.current.queue = 0;
  });

  const mute = $("#mute");
  mute.classList.toggle("off", Sfx.isMuted());
  mute.addEventListener("click", () => mute.classList.toggle("off", Sfx.toggle()));
  $("#restart").addEventListener("click", () => { history.replaceState(null, "", "#0"); location.reload(); });
  $("#lang").value = I18N.lang;
  $("#lang").addEventListener("change", (e) => { Store.session.set("dp-switched", "1"); I18N.set(e.target.value); });
  $("#copyPrompt").addEventListener("click", async () => {
    const ok = await copyText($("#prompt").textContent);
    $("#copyPrompt").textContent = ok ? t("Copied!") : t("Select the text and copy it");
    Sfx.play.pop();
  });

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
      const bubble = (str, x, y, delay = 0) => { talks.push({ str: t(str), x, y, t: -delay }); quiet = 0; if (!delay) Sfx.play.pop(); };
      const say = (who, x, y) => bubble(anyOf(LINES[who]), x, y);
      const burst = (x, y, n) => { for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -260 - Math.random() * 160, t: 0 }); };
      cv.addEventListener("pointermove", (e) => { m = local(cv, e, 800, 300); });
      cv.addEventListener("pointerleave", () => { m = null; });
      cv.addEventListener("pointerdown", (e) => {
        const [x, y] = local(cv, e, 800, 300);
        if (Math.hypot(x - 120, y - 150) < 100) {
          rollT = 0.45; Sfx.play.rattle();
          setTimeout(() => {
            const win = Math.random() < 0.5, face = () => (win ? 4 : 1) + Math.floor(Math.random() * 3);   // high faces win, low faces lose
            faces = [face(), face()];
            if (faces[0] === 1 && faces[1] === 1) award("snake");
            talks = [];
            if (win) {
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
      onFrame(cv, (dt, now) => {
        ctx.clearRect(0, 0, 800, 300);
        rollT = Math.max(0, rollT - dt); pigT = Math.max(0, pigT - dt);
        const overDice = m && Math.hypot(m[0] - 120, m[1] - 150) < 100;
        const overPig = m && Math.hypot(m[0] - 690, m[1] - 160) < 100;
        if (overDice) Sk.ellipse(ctx, 120, 150, 100, 92, { stroke: "#e0523f", w: 3, amp: 2, seed: 20 });
        if (overPig) Sk.ellipse(ctx, 690, 160, 100, 88, { stroke: "#3f7fd0", w: 3, amp: 2, seed: 21 });
        Sk.dice(ctx, 120, 150, { rattle: rollT > 0 ? 1 : overDice ? 0.25 : 0, faces });
        Sk.piggy(ctx, 690, 160, { facing: -1, happy: pigT > 0 || overPig ? 1 : 0, scale: 0.9 });
        // every so often a wave runs down the line
        const wave = (now % 23) * 9;
        cast.forEach((k, i) => {
          cheer[i] = Math.max(0, cheer[i] - dt);
          const near = m && Math.abs(m[0] - px(i)) < 28 && m[1] > 110;
          const inWave = !m && wave > i && wave < i + 1.2;
          Sk.person(ctx, px(i), 250, {
            color: k === "you" ? "#2b2940" : S[k].color, hat: Sk.HATS[k], scale: 0.8, seed: 30 + i,
            lean: m ? clamp((m[0] - px(i)) / 170, -1, 1) : 0, mood: cheer[i] > 0 || near || inWave ? 1 : 0,
          });
        });
        for (const p of parts) { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; Sk.coin(ctx, p.x, p.y, 11); }
        parts = parts.filter((p) => p.y < 320);
        // now and then someone speaks up unprompted
        quiet += dt;
        if (quiet > 7 && !talks.length) { const i = Math.floor(Math.random() * cast.length); bubble(anyOf(IDLE[cast[i]]), px(i), 132); cheer[i] = 0.6; }
        talks.forEach((tk, i) => { tk.t += dt; if (tk.t >= 0) Sk.bubble(ctx, tk.str, tk.x, tk.y, { seed: 3 + i }); });
        talks = talks.filter((tk) => tk.t < 2.4);
        Sk.text(ctx, t("poke the dice, the piggy, anyone"), 400, 284, { size: 17, color: "#9a94a6" });
      });
    },

    // 1: known odds
    () => {
      const n = 12, world = Engine.makeWorld(seed(), { n, fixed: 0.5 });
      const a = arenas[1] = new Arena($("#a1"), {
        world, rules: R.lab, oddsLabel: t("wins 50% of the time"),
        onDone: (r) => {
          show("#r1", `<p class="verdict">${coins(r.coins)}!</p>
            <p>${r.coins < n ? `${t("Unlucky this time!")} ` : ""}${t("Piggy only: {n}. These dice win half the time, so on average they pay <b>2 a roll</b>. Easy, when you know the odds.", { n })}</p>`);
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
        show("#r2", `<p class="verdict">${t("{coins}. How often did these dice win?", { coins: coins(r.coins) })}</p>
          <div class="controls guess">${Engine.PROBS.map((q) => `<button data-q="${q}">${q * 100}%</button>`).join("")}</div>`);
        $$("#r2 [data-q]").forEach((b) => b.addEventListener("click", () => reveal(r, Number(b.dataset.q))));
      }
      function reveal(r, guess) {
        const rolls = r.picks.filter((x) => x.rolled), wins = rolls.filter((x) => x.won).length;
        const right = guess === p;
        if (right) { Sfx.play.fanfare(); award("mind"); } else Sfx.play.boo();
        const evidence = rolls.length === 0 ? t("You never rolled, so you had no clue.") : t("Your clues: {w} won out of {r} rolled.", { w: wins, r: rolls.length });
        show("#r2", `<p class="verdict">${right ? t("Right!") : t("Not quite.")} ${t("They win {p}%.", { p: p * 100 })}</p>
          <p>${evidence} ${t("Dice beat the piggy when they win <b>more than 1 in 4</b>, so here the better pick was <b>{best}</b>.", { best: p * 4 > 1 ? t("the dice") : t("the piggy") })}</p>
          <p class="center"><button id="again2">${t("Another pair")}</button></p>`);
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
          show("#r3", `<p class="verdict">${t("{coins}. Dice swaps: {n}.", { coins: coins(r.coins), n: swaps })}</p>
            <p>${t('Did your <b style="color:#d98a00">rolling</b> follow the <b class="red">hidden odds</b>?')}</p>`);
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
          paused: false, talk: null, cool: 0, since: 99, caught: true, puzzled: false, swapAt: [], atPig: 0, wins: 0, losses: 0, lastWord: 0 };
        $("#r4").hidden = true; pauseBtn.textContent = t("Pause"); pauseBtn.disabled = false;
      };
      // Bea talks back. force = true skips the short gap she leaves between remarks.
      const bea = (lines, force = false, vars = null) => {
        if (!force && s.cool > 0) return;
        s.talk = { str: t(anyOf(lines), vars), t: 0 }; s.cool = 3; s.lastWord = s.i; Sfx.play.pop();
      };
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
      pauseBtn.addEventListener("click", () => {
        s.paused = !s.paused; pauseBtn.textContent = s.paused ? t("Resume") : t("Pause");
        bea(s.paused ? ["Take your time.", "Coffee break?", "I'll wait.", "Plotting something?"] : ["Back to work.", "Where were we?", "Ready."], true);
      });

      // What Bea says depends on what you did to the dice and whether she has caught on yet.
      function chat(before, rolled, won) {
        const now = Engine.expected(s.b);
        s.since += 1; s.atPig = rolled ? 0 : s.atPig + 1;
        s.wins = rolled && won ? s.wins + 1 : 0;
        s.losses = rolled && !won ? s.losses + 1 : rolled ? 0 : s.losses;
        if (!s.puzzled && !s.caught && rolled && ((before > 0.55 && !won) || (before < 0.3 && won))) {
          s.puzzled = true; bea(["Huh?", "That's odd...", "Wait a minute.", "Did something change?"]);
        } else if (!s.caught && s.since >= 3 && p >= 0.8 && now > 0.6) {
          s.caught = true; bea(["Great market! I knew it.", "Now we're talking!", "Hot dice. I'm staying.", "Thank you, whoever you are."], true);
        } else if (!s.caught && s.since >= 3 && p <= 0.2 && now < need) {
          s.caught = true; bea(["Cold. Piggy time.", "Nope. I'm out.", "Nice try. I noticed.", "You think I wouldn't see that?"], true);
        } else if (!s.caught && p === 0.4 && s.since >= 10 && now > 0.3 && now < 0.5) {
          s.caught = true; bea(["Decent. I'll keep rolling.", "Not hot, not cold.", "Meh. It pays."]);
        } else if (s.i === N / 2) {
          bea(["Halfway. {coins} so far.", "Pick {half}. {coins} and counting."], true, { coins: coins(s.coins), half: N / 2 });
        } else if (s.wins === 6) {
          bea(["Six in a row!", "I could get used to this.", "Don't touch anything."]);
        } else if (s.losses === 3) {
          bea(["Three losses. Hmm.", "My belief is dropping fast.", "That hurt."]);
        } else if (s.since === 40) {
          bea(["You've gone quiet. I like it.", "A stable world. Lovely.", "Boring... but profitable."]);
        } else if (rolled && s.hist.length > 1 && !s.hist[s.hist.length - 2].rolled && Math.random() < 0.25) {
          bea(["Just checking...", "One little peek.", "Still cold? Let's see."]);
        } else if (s.i - s.lastWord >= 22) {
          // now and then, what she currently believes
          const top = Math.max(...s.b), which = Engine.PROBS[s.b.indexOf(top)] * 100;
          if (top > 0.55) bea(["I'm {sure}% sure these are the {which}% dice.", "{which}% dice, I'd say. {sure}% sure."], false, { sure: Math.round(top * 100), which });
          else bea(["Honestly? Not sure what these are.", "Too early to tell.", "I need more evidence."]);
        }
      }

      function step() {
        const belief = Engine.expected(s.b), rolled = belief > need, won = rolled && Math.random() < p;
        const gain = rolled ? (won ? rules.win : rules.lose) : rules.safe;
        s.hist.push({ p, belief, rolled, won });
        s.b = Engine.bayesStep(s.b, rolled ? won : null, 0.1);
        s.coins += gain; s.best += Math.max(rules.safe, p * rules.win + (1 - p) * rules.lose);
        s.side = rolled ? -1 : 1; s.mood = rolled ? (won ? 1 : -1) : 0;
        if (rolled) s.faces = [0, 0].map(() => (won ? 4 : 1) + Math.floor(Math.random() * 3));
        s.pop = { str: `+${gain}`, x: rolled ? 120 : 400, t: 0, color: rolled ? (won ? "#d98a00" : "#d9412f") : "#3f7fd0" };
        s.i += 1;
        chat(belief, rolled, won);
        if (s.i === N) {
          Sfx.play.coin(); pauseBtn.disabled = true;
          if (s.coins < 0.8 * s.best) award("fool");
          bea(["That was fun. Again?", "Phew. Good game.", "I'd like a word with whoever runs this place."], true);
          show("#r4", `<p class="verdict">${t("Bea made {coins}. A crystal ball: about {best}.", { coins: coins(s.coins), best: Math.round(s.best) })}</p>
            <p class="center"><button id="again4">${t("Again")}</button></p>`);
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
        Sk.text(ctx, t("pick {i} / {n}", { i: Math.min(s.i + 1, N), n: N }), 520, 232, { size: 17, align: "right", color: "#7a7488" });
        if (s.pop) { s.pop.t += dt; if (s.pop.t < 0.17) Sk.text(ctx, s.pop.str, s.pop.x, 44 - 20 * s.pop.t, { size: 28, color: s.pop.color }); }
        if (s.talk) { s.talk.t += dt; if (s.talk.t < 2.6) Sk.bubble(ctx, s.talk.str, 268 + 42 * s.lean + 12, 84, { seed: 9, maxX: 540 }); else s.talk = null; }
        if (s.paused) Sk.text(ctx, t("paused"), 268, 232, { size: 20, color: "#7a7488" });
        // belief bars
        Sk.text(ctx, t("Bea's belief"), 668, 24, { size: 20, color: "#1f9a8f" });
        Sk.line(ctx, 548, 196, 788, 196, { w: 2, seed: 34 });
        Engine.PROBS.forEach((q, i) => {
          s.shown[i] += (s.b[i] - s.shown[i]) * Math.min(1, 10 * dt);
          const bx = 585 + i * 55, h = 140 * s.shown[i];
          Sk.path(ctx, Sk.poly([[bx - 20, 196], [bx - 20, 196 - h], [bx + 20, 196 - h], [bx + 20, 196]]), { fill: "#bfe9e3", stroke: "#1f9a8f", seed: 35 + i });
          Sk.text(ctx, `${q * 100}%`, bx, 214, { size: 18, color: q === p ? "#e0523f" : "#2b2940" });
          if (q === p) Sk.text(ctx, t("▲ truth"), bx, 234, { size: 14, color: "#e0523f" });
        });
        // running chart: truth, belief, picks
        for (const q of [0, 0.5, 1]) Sk.line(ctx, 40, y(q), 780, y(q), { stroke: "#d9d3c2", w: 1.5, amp: 0.4 });
        ctx.setLineDash([5, 6]); Sk.line(ctx, 40, y(need), 780, y(need), { w: 1.5, amp: 0.2 }); ctx.setLineDash([]);
        Sk.text(ctx, t("above this line: roll"), 44, y(need) + 11, { size: 14, align: "left" });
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
        card.innerHTML = `<canvas></canvas><b style="color:${S[k].color}">${S[k].name}</b><span>${t(S[k].motto)}</span>`;
        const pc = $("canvas", card), pctx = Sk.fit(pc, 120, 120);
        onFrame(pc, () => { pctx.clearRect(0, 0, 120, 120); Sk.person(pctx, 60, 116, { color: S[k].color, hat: Sk.HATS[k], scale: 0.6, mood: bet === k ? 1 : 0, seed: 50 + i }); });
        card.addEventListener("click", () => {
          if (race && !race.done) return;          // no changing your bet while they are running
          bet = k; $$(".card", cards).forEach((c) => c.classList.toggle("on", c === card)); $("#race").disabled = false; Sfx.play.tap();
          shout(k, THANKS[k]);
        });
        cards.appendChild(card);
      });

      // The players call out from their cards, hoping to be picked.
      const PITCH = {
        dan: ["Pick me!", "Just do it!", "Fortune favours me."],
        penny: ["Safe hands, dear.", "I never lose."],
        sue: ["Pick me... or don't. Hmph.", "I win when I win."],
        carl: ["Eeny, meeny...", "Flip a coin: me!"],
        bea: ["The evidence says: me.", "I'd bet on me. 71% sure."],
      };
      const THANKS = {
        dan: ["Yes! YES!", "You won't regret it. Probably."], penny: ["Sensible, dear."], sue: ["Finally, someone!"],
        carl: ["Really? Me?"], bea: ["A rational choice."],
      };
      let shoutTimer = null;
      function shout(k, lines, loud = true) {
        $$(".say", cards).forEach((el) => el.remove());
        const el = document.createElement("div");
        el.className = "say"; el.textContent = t(anyOf(lines));
        cards.children[KEYS.indexOf(k)].appendChild(el); if (loud) Sfx.play.pop();
        clearTimeout(shoutTimer); shoutTimer = setTimeout(() => el.remove(), 2400);
      }
      // quiet call-outs now and then, only until a bet is placed
      setInterval(() => {
        if (cards.offsetParent === null || document.hidden || bet) return;
        const k = anyOf(KEYS);
        shout(k, PITCH[k], false);
      }, 6000);

      $("#race").addEventListener("click", () => {
        const world = Engine.makeWorld(seed(), { n: N, ...SCN[scn].world });
        race = { scn, t: 0, done: false, totals: Object.fromEntries(KEYS.map((k) => [k, Engine.simulate(world, k, rules)])) };
        $("#r5").hidden = true; Sfx.play.rattle();
        cv.scrollIntoView({ block: "center", behavior: "smooth" });      // the race is the show: bring it into view
      });

      function finish() {
        race.done = true;
        const sc = SCN[race.scn];
        const best = Math.max(...KEYS.map((k) => race.totals[k][N - 1]));
        const winners = KEYS.filter((k) => race.totals[k][N - 1] === best), won = winners.includes(bet);
        if (won) Sfx.play.fanfare(); else Sfx.play.boo();
        shout(winners[0], ["Told you!", "See? SEE?", "Again! Again!"]);
        const avg = Engine.average(rules, 300, { n: N, ...sc.world });
        champs[race.scn] = KEYS.slice().sort((a, b) => avg[b] - avg[a]);
        const champ = champs[race.scn][0];
        const tag = (k) => `<b style="color:${S[k].color}">${S[k].name}</b>`;
        $("#shelf").innerHTML = Object.entries(SCN).map(([id, v]) => `<span>${v.icon} ${t(v.name)}: ${champs[id] ? `🏆 ${tag(champs[id][0])}` : "?"}</span>`).join("");
        let moral = `<p>${t("Now try another world.")}</p>`;
        if (Object.keys(champs).length === 3) {
          award("tour");
          const steady = KEYS.filter((k) => Object.values(champs).every((order) => order.indexOf(k) < 2));
          moral = steady.length ? `<p>${t("<b>Nobody knows which world comes next.</b> Top two in all three worlds: {names}.", { names: steady.map(tag).join(", ") })}</p>` : "";
        }
        show("#r5", `<p class="verdict">${winners.map((k) => S[k].name).join(" & ")}: ${coins(best)}. ${won ? t("Good bet!") : t("You bet on {name}.", { name: S[bet].name })}</p>
          <p>${t("Over 300 {world} worlds, the best average goes to {name}.", { world: t(sc.name), name: tag(champ) })} ${t(sc.like)}</p>${moral}`);
        unlock(5);
      }

      onFrame(cv, (dt) => {
        ctx.clearRect(0, 0, 800, 300);
        if (!race) { Sk.text(ctx, t("pick a world, place a bet, run the race"), 400, 150, { size: 26, color: "#7a7488" }); return; }
        race.t += dt;
        const k = Math.min(N - 1, Math.floor((race.t / 3.5) * N));
        if (k >= N - 1 && !race.done) finish();
        const fin = KEYS.map((key) => race.totals[key][N - 1]), top = Math.max(1, ...fin);
        KEYS.forEach((key, i) => {
          const v = race.totals[key][k], yy = 40 + i * 52, len = 420 * Math.max(0, v) / top;
          Sk.person(ctx, 40, yy + 19, { color: S[key].color, hat: Sk.HATS[key], scale: 0.25, mood: race.done && fin[i] === Math.max(...fin) ? 1 : 0, seed: 60 + i });
          Sk.text(ctx, `${S[key].name}${key === bet ? " ★" : ""}`, 70, yy, { size: 22, align: "left", color: S[key].color });   // the star marks your bet
          Sk.line(ctx, 240, yy, 240 + len, yy, { stroke: S[key].color, w: 14, seed: 65 + i });
          Sk.text(ctx, String(v).replace("-", "−"), 262 + len, yy, { size: 22, align: "left" });
        });
        Sk.text(ctx, `${SCN[race.scn].icon} ${t(SCN[race.scn].name)} · ${t("pick {i} / {n}", { i: k + 1, n: N })}`, 780, 286, { size: 16, align: "right", color: "#7a7488" });
      });
    },

    // 6: tournament
    () => {
      const rules = R.sting, N = 40, KEY = "dp-best-40";
      let world = null, a = null, lastDaily = false, final = null;
      const showBest = () => { const v = Store.get(KEY); $("#best").innerHTML = v === null || !Number.isFinite(Number(v)) ? "" : t("Your best on this device: <b>{n}</b>", { n: Number(v) }); };
      showBest();

      // Today's world is the same for everyone (seeded by the UTC date). Only a
      // player's first go at it each day can be posted to the shared ranking.
      // The day is read fresh each time, so a page left open overnight moves on.
      const dayKey = (day) => `dp-daily-${day}`;
      const dayBefore = (day) => new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
      const playedToday = () => Store.get(dayKey(Net.today())) !== null;
      const untilNext = () => {
        const now = new Date(), next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
        const min = Math.ceil((next - now) / 60000);
        return `${Math.floor(min / 60)}h ${min % 60}m`;
      };
      async function showBoard() {
        const today = Net.today();
        const [rows, old, counts] = await Promise.all([Net.top(today, 10), Net.top(dayBefore(today), 3), Net.counts()]);
        if (!Array.isArray(rows)) { $("#board").hidden = true; return; }
        const games = Array.isArray(counts) && counts.find((q) => q.key === "games");
        const list = rows.length
          ? `<ol>${rows.map((q) => `<li><b>${esc(q.name)}</b><span>${Number(q.coins)}</span></li>`).join("")}</ol>`
          : `<p>${t("Nobody yet today. Be the first!")}</p>`;
        const podium = Array.isArray(old) && old.length
          ? `<p>${t("Yesterday's podium:")} ${old.map((q, i) => `${["🥇", "🥈", "🥉"][i]} <b>${esc(q.name)}</b> ${Number(q.coins)}`).join(" · ")}</p>` : "";
        show("#board", `<h3>🏆 ${t("Today's world: top 10")}</h3>${list}${podium}
          <p class="small">${t("One world a day, the same for everyone. Your first try counts. Next world in {time}.", { time: untilNext() })}${games ? ` ${t("{n} tournaments played so far.", { n: Number(games.n) })}` : ""}</p>`);
      }
      showBoard();
      const labelDaily = () => { $("#tDaily").textContent = playedToday() ? t("Today's world (practice)") : t("Today's world"); };
      labelDaily();

      function start(kind) {            // kind: "daily", "random" or "same"
        const day = Net.today();
        if (kind === "daily") world = Engine.makeWorld(Number(day.replace(/-/g, "")), { n: N, minLen: 7, maxLen: 13 });
        else if (kind === "random" || !world) world = Engine.makeWorld(seed(), { n: N, minLen: 7, maxLen: 13 });
        const daily = kind === "daily" || (kind === "same" && lastDaily);
        lastDaily = daily;
        const rivals = Object.fromEntries(KEYS.map((k) => [k, Engine.simulate(world, k, rules)]));
        const seen = kind === "daily" && playedToday();
        const run = { world, rules, day, daily, replay: kind === "same" || seen, ranked: kind === "daily" && !seen };
        // The one ranked try is used up the moment it starts, so reloading does not give a second look.
        if (run.ranked) { Store.set(dayKey(day), "started"); labelDaily(); }
        const opts = { world, rules, rivals, track: true, timer: $("#clock").checked ? 3 : 0, onDone: (r) => finish(r, run, rivals) };
        if (a) a.reset(opts); else { a = arenas[6] = new Arena($("#a6"), opts); onFrame(a.canvas, (dt) => a.frame(dt)); }
        Arena.current = a;
        $("#r6").hidden = true; $("#c6").hidden = true; $("#tAgain").hidden = true;
        $$("#tOpts button, #tOpts input").forEach((b) => { b.disabled = true; });
        a.canvas.scrollIntoView({ block: "center" });
      }

      // A picture of the result to save and send: score, one mark per pick, and a QR code back to the game.
      function card(run, r, place, total) {
        const cv = document.createElement("canvas"); cv.width = 1000; cv.height = 560;
        const c = cv.getContext("2d");
        c.fillStyle = "#fdf8e8"; c.fillRect(0, 0, 1000, 560);
        c.strokeStyle = "#cfe0f2"; c.lineWidth = 2;
        for (let yy = 70; yy < 560; yy += 44) { c.beginPath(); c.moveTo(0, yy); c.lineTo(1000, yy); c.stroke(); }
        c.strokeStyle = "#2b2940"; c.lineWidth = 8; c.strokeRect(4, 4, 992, 552);
        Sk.text(c, "DICE or PIGGY?", 40, 66, { size: 64, align: "left" });
        Sk.text(c, run.daily ? t("Today's world · {day}", { day: run.day }) : t("Random world"), 42, 122, { size: 28, align: "left", color: "#7a7488" });
        Sk.coin(c, 70, 210, 30);
        Sk.text(c, String(r.coins).replace("-", "−"), 116, 214, { size: 92, align: "left" });
        Sk.text(c, t("place {place} of {n}", { place, n: total }), 44, 292, { size: 36, align: "left", color: "#e0523f" });
        r.picks.forEach((q, i) => {
          const px = 62 + (i % 10) * 52, py = 356 + Math.floor(i / 10) * 48;
          if (q.miss) Sk.line(c, px - 10, py, px + 10, py, { stroke: "#9a94a6", w: 5 });
          else if (!q.rolled) Sk.ellipse(c, px, py, 12, 12, { fill: "#ffc9d6", w: 3 });
          else if (run.daily) Sk.die(c, px, py, 24, 0.2, 5, i);          // today's world: show the choice, not the outcome
          else if (q.won) Sk.coin(c, px, py, 15);
          else { Sk.line(c, px - 11, py - 11, px + 11, py + 11, { stroke: "#d9412f", w: 6 }); Sk.line(c, px - 11, py + 11, px + 11, py - 11, { stroke: "#d9412f", w: 6 }); }
        });
        Sk.dice(c, 640, 150, { scale: 0.9 }); Sk.piggy(c, 850, 160, { facing: -1, scale: 0.8, happy: 1 });
        QR.draw(c, SITE, 760, 300, 200);
        Sk.text(c, t("play it here"), 860, 522, { size: 24, color: "#7a7488" });
        return cv;
      }

      function finish(r, run, rivals) {
        const rows = a.standings(), place = rows.findIndex((v) => v.key === "you") + 1;
        // a replay of a world you have already seen does not count towards your best
        const prev = Store.get(KEY), isBest = !run.replay && (prev === null || !Number.isFinite(Number(prev)) || r.coins > Number(prev));
        if (isBest) Store.set(KEY, String(r.coins));
        if (place === 1) { Sfx.play.cheer(); Fx.confetti(); } else if (place === rows.length) Sfx.play.boo(); else Sfx.play.coin();
        const ord = ["1st", "2nd", "3rd", "4th", "5th", "6th"][place - 1];
        const gap = r.coins - rivals.bea[N - 1];
        const vsBea = gap > 0 ? t("You beat Bea by {n}.", { n: gap }) : gap === 0 ? t("You tied with Bea.") : t("Bea was {n} ahead.", { n: -gap });
        // Daily streak: consecutive UTC days with a first try at today's world.
        let streakLine = "";
        if (run.ranked) {
          const st = Store.json("dp-streak", { last: "", n: 0 });
          const n = st.last === dayBefore(run.day) ? (Number(st.n) || 0) + 1 : 1;
          Store.set("dp-streak", JSON.stringify({ last: run.day, n }));
          Store.set(dayKey(run.day), String(r.coins));
          labelDaily();
          if (n > 1) streakLine = ` ${t("Daily streak: {n} days 🔥", { n })}`;
        }
        const post = run.ranked && Net.on
          ? `<div class="controls"><input id="nick" maxlength="12" placeholder="${t("nickname")}" value="${esc(Store.get("dp-nick") || "")}" aria-label="${t("nickname")}">
             <button id="post" class="big">${t("Post to today's ranking")}</button></div><p id="postMsg" class="small center"></p>`
          : "";
        show("#r6", `<p class="verdict">${t("{ord} of {n} with {coins}.", { ord, place, n: rows.length, coins: coins(r.coins) })}${isBest ? ` ${t("New personal best!")}` : ""}</p>
          <p>${vsBea}${streakLine}</p>${post}
          <div class="controls"><button id="share">${t("Copy result")}</button><button id="savePic">${t("Save picture")}</button></div>
          <pre id="shareText" hidden></pre><div id="cardBox" class="cardBox"></div>`);
        Net.bump("games");
        if (post) $("#post").addEventListener("click", async () => {
          const name = $("#nick").value.trim();
          if (!/^[A-Za-z0-9 _.-]{1,12}$/.test(name)) { $("#postMsg").textContent = t("Use 1 to 12 letters, digits, spaces or _ . -"); return; }
          if (Net.today() !== run.day) { $("#postMsg").textContent = t("A new day has started, so this world is closed. Try today's world!"); $("#post").disabled = true; labelDaily(); showBoard(); return; }
          $("#post").disabled = true; Store.set("dp-nick", name);
          const ok = await Net.submit(name, r.coins);
          $("#postMsg").textContent = ok ? t("Posted!") : t("Could not reach the ranking. Try again later.");
          if (ok) { $("#nick").disabled = true; award("daily"); showBoard(); $("#board").scrollIntoView({ block: "center" }); } else $("#post").disabled = false;
        });
        if (post) $("#nick").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#post").click(); });
        // A summary to paste anywhere: one symbol per pick. Today's world is the
        // same for everyone, so there it shows only what you chose, never what won.
        $("#share").addEventListener("click", async () => {
          const marks = r.picks.map((q) => (q.miss ? "⏰" : !q.rolled ? "🐷" : run.daily ? "🎲" : q.won ? "🟡" : "❌"));
          const grid = [0, 10, 20, 30].map((k) => marks.slice(k, k + 10).join("")).join("\n");
          const text = `DICE or PIGGY? ${run.daily ? run.day : t("Random world")}\n${coins(r.coins)} · ${place}/${rows.length}\n${grid}\n${SITE}`;
          const copied = await copyText(text);
          $("#share").textContent = copied ? t("Copied!") : t("Select the text and copy it");
          if (!copied) { $("#shareText").textContent = text; $("#shareText").hidden = false; }
          award("share");
        });
        $("#savePic").addEventListener("click", () => {
          const cv = card(run, r, place, rows.length);
          const box = $("#cardBox"); box.innerHTML = ""; box.appendChild(cv);
          cv.toBlob((blob) => {
            if (!blob) return;
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob); link.download = `dice-or-piggy-${run.daily ? run.day : "random"}.png`;
            link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 5000);
          });
          award("share");
        });
        final = { world: run.world, picks: r.picks, rules: run.rules, showBelief: false };
        const rolls = r.picks.filter((q) => q.rolled).length, misses = r.picks.filter((q) => q.miss).length;
        if (rolls === 0 && misses === 0) award("scrooge");
        if (rolls === N) award("allin");
        if (rolls >= 5 && r.picks.every((q) => !q.rolled || q.won)) award("clean");
        if (gap > 0) award("beatbea");
        if (place === 1) award("champ");
        $("#c6").hidden = false; $("#tAgain").hidden = false;
        $$("#tOpts button, #tOpts input").forEach((b) => { b.disabled = false; });
        showBest();
      }

      $("#tDaily").addEventListener("click", () => start("daily"));
      $("#tStart").addEventListener("click", () => start("random"));
      $("#tSame").addEventListener("click", () => start("same"));
      onFrame($("#c6"), () => { if (final) drawChart($("#c6"), final); });
      const idle = Sk.fit($("#a6"), Arena.W, Arena.H);
      onFrame($("#a6"), () => {
        if (a) return;
        idle.clearRect(0, 0, Arena.W, Arena.H);
        KEYS.concat("you").forEach((k, i) => Sk.person(idle, 150 + i * 100, 300, { color: k === "you" ? "#2b2940" : S[k].color, hat: Sk.HATS[k], scale: 0.9, mood: k === "you" ? 1 : 0, seed: 70 + i }));
        Sk.text(idle, t("pick a world to start"), 400, 90, { size: 30, color: "#7a7488" });
      });
      window.DP.card = card;       // used once to make the link-preview picture
    },

    // 7: about (static)
    () => {},
  ];

  // ---- main loop -----------------------------------------------------
  let last = performance.now();
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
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
    if (!Store.session.get("dp-visit")) { Store.session.set("dp-visit", "1"); await Net.bump("visits"); }
    const counts = await Net.counts();
    const v = Array.isArray(counts) && counts.find((q) => q.key === "visits");
    if (v && Number(v.n) > 0) $("#count").textContent = t("{n} visits so far", { n: Number(v.n) });
  })();

  const h = Number(location.hash.slice(1));
  go(Number.isInteger(h) && h >= 0 && h < pages.length ? h : 0);
})();
