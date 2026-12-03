// Extras that sit on top of the page: confetti, and two pixel pets that
// stroll past now and then. None of this affects the game.

// ---- confetti ----------------------------------------------------------
const Fx = (() => {
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cv = null, ctx = null, bits = [], last = 0;

  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const b of bits) {
      b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a);
      ctx.fillStyle = b.color; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.restore();
    }
    bits = bits.filter((b) => b.y < cv.height + 30);
    if (bits.length) requestAnimationFrame(frame); else { cv.remove(); cv = null; }
  }

  function confetti(n = 110) {
    if (calm) return;
    if (!cv) {
      cv = document.createElement("canvas");
      cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:8";
      document.body.appendChild(cv);
      cv.width = window.innerWidth; cv.height = window.innerHeight; ctx = cv.getContext("2d");
      last = performance.now(); requestAnimationFrame(frame);
    }
    const colors = ["#f8c63a", "#e0523f", "#3f7fd0", "#1f9a8f", "#3fa66b", "#ffb0c4"];
    for (let i = 0; i < n; i++) {
      bits.push({
        x: cv.width / 2 + (Math.random() - 0.5) * 220, y: cv.height * 0.45,
        vx: (Math.random() - 0.5) * 900, vy: -350 - Math.random() * 650,
        w: 6 + Math.random() * 8, h: 4 + Math.random() * 6, a: Math.random() * 6, spin: (Math.random() - 0.5) * 14,
        color: colors[i % colors.length],
      });
    }
  }
  return { confetti };
})();

// ---- pixel pets --------------------------------------------------------
// A cat and a dog, 16 pixels wide. Each walks along the bottom of the window
// every minute or two, or when you type its sound ("meow", "woof").
// Click to pet. Drag to pick one up; let go and it drops and lands on its feet.
// If both are out at once, the dog chases the cat.
const Pets = (() => {
  const PX = 4, W = 16, H = 14;
  const LEGS = [
    ["...kok.kok.kok..", "...kk..kk..kk..."],
    ["..kok.kok...kok.", "..kk..kk....kk.."],
    ["..kk.kk..kk.kk..", "................"],          // tucked up, in the air
  ];
  const HEART = ["......h.h.......", "......hhh.......", ".......h........"];
  // Sprites are drawn with letters, and each letter is a part of the animal:
  //   k outline, o coat, s markings, b belly, t tail tip, d ear, c collar,
  //   w eye, p nose or tongue, h heart.
  // A "coat" gives those parts their colours, so one drawing makes many animals.
  const INK = "#2b2940", COMMON = { k: INK, p: "#ff8fa8", h: "#e0523f", w: "#ffffff" };
  const KINDS = {
    cat: {
      word: "meow", first: 35000, speed: 70, wag: 1.6,
      tails: [[".k...k.........t", ".kk.kk........t."], [".k...k........t.", ".kk.kk........t."]],
      body: [
        ".kooook.......k.",
        "kooooook.....k..",
        "kowoowokkkkkkk..",
        "kooopoosoosoook.",
        ".koooooooooooook",
        "..kkoobbbbbboook",
        "...kobbbbbbbbok.",
      ],
      coats: [
        { o: "#f0a04b", s: "#d27a25", b: "#ffd9a8", t: INK },                       // ginger tabby
        { o: "#9c9caa", s: "#6c6c7a", b: "#d9d9e0", t: INK },                       // grey tabby
        { o: "#4a4860", s: "#4a4860", b: "#4a4860", t: INK, w: "#f8e36a" },         // black, yellow eyes
        { o: "#fbfbf6", s: "#fbfbf6", b: "#ffffff", t: INK, w: "#8fd0ff" },         // white, blue eyes
        { o: "#4a4860", s: "#4a4860", b: "#ffffff", t: "#ffffff", w: "#f8e36a" },   // tuxedo
        { o: "#fbfbf6", s: "#f0a04b", b: "#ffffff", t: "#4a4860", w: "#7ccf6a", rare: true },   // calico, green eyes: the lucky cat
        { o: "#f8c63a", s: "#fff3b0", b: "#fff3b0", t: "#d98a00", w: "#ffffff", c: "#e0523f", rare: true },   // golden: very lucky indeed
        { o: "#f3e2c4", s: "#f3e2c4", b: "#fff6e3", t: "#6b4a3a", w: "#8fd0ff" },   // siamese
      ],
      voice: () => Sfx.play.meow(), happy: () => Sfx.play.purr(),
    },
    dog: {
      word: "woof", first: 80000, speed: 85, wag: 7,
      tails: [["...kkkk.......t.", "..kooodk......t."], ["...kkkk........t", "..kooodk.......t"]],
      body: [
        ".kokooddk....kk.",
        "kooooodddkkkkok.",
        "kkooooccoooooook",
        ".pkoooccoooooook",
        "...koobbbbbboook",
        "...kobbbbbbbbook",
        "...kooooooooook.",
      ],
      coats: [
        { o: "#c98a4b", d: "#7a4a22", b: "#ecd0a6", t: "#7a4a22", c: "#e0523f" },   // brown
        { o: "#e9bb5c", d: "#c48f2c", b: "#f8e3ad", t: "#c48f2c", c: "#3f7fd0" },   // golden
        { o: "#4a4860", d: "#2b2940", b: "#c98a4b", t: "#2b2940", c: "#f8c63a" },   // black and tan
        { o: "#fbfbf6", d: "#4a4860", b: "#ffffff", t: "#4a4860", c: "#e0523f" },   // white with dark ears
        { o: "#8f95a3", d: "#5d6270", b: "#ffffff", t: "#ffffff", c: "#1f9a8f", w: "#8fd0ff" },   // husky
        { o: "#a8623a", d: "#fbfbf6", b: "#fbfbf6", t: "#fbfbf6", c: "#3fa66b" },   // red and white
      ],
      voice: () => Sfx.play.woof(), happy: () => Sfx.play.woof(),
    },
  };
  const pets = {};
  let onPet = () => {}, typed = "", running = false, last = 0;
  const ground = () => window.innerHeight - H * PX;

  function draw(p, legs, heart) {
    p.ctx.clearRect(0, 0, W, H);
    // the tail has two positions: the dog wags it fast, the cat flicks it slowly
    const tail = p.kind.tails[Math.floor(p.t * p.kind.wag * (p.state === "pet" ? 2 : 1)) % 2];
    const rows = (heart ? HEART : ["", "", ""]).concat(tail, p.kind.body, LEGS[legs]);
    const colors = { ...COMMON, ...p.coat };
    rows.forEach((row, y) => [...row].forEach((ch, i) => {
      if (colors[ch]) { p.ctx.fillStyle = colors[ch]; p.ctx.fillRect(i, y, 1, 1); }
    }));
  }

  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    const cat = pets.cat, dog = pets.dog;
    const chase = cat.state === "walk" && dog.state === "walk";
    if (chase && !cat.chased) { cat.chased = true; dog.kind.voice(); onPet("both"); }
    for (const p of Object.values(pets)) {
      if (p.state === "away") continue;
      p.t += dt;
      if (p.state === "walk") {
        let speed = p.kind.speed;
        if (chase) { p.dir = Math.sign(cat.x - dog.x) || 1; speed = p === cat ? 190 : 150; }   // the dog runs at the cat, the cat runs away
        p.x += p.dir * speed * dt; p.y = ground();
        draw(p, Math.floor(p.t * (chase ? 12 : 6)) % 2, false);
        if (p.x < -90 || p.x > window.innerWidth + 30) leave(p);
      } else if (p.state === "pet") {
        draw(p, 0, Math.floor(p.t * 4) % 2 === 0);
        if (p.t > 2.2) { p.state = "walk"; p.t = 0; }
      } else if (p.state === "drag") {
        draw(p, 2, false);
      } else if (p.state === "fly") {
        // the dog does not fall: it flies off at the height where it was let go, cape and all
        p.x += p.dir * 300 * dt; p.y += Math.sin(p.t * 7) * 0.7;
        draw(p, 2, false);
        p.ctx.fillStyle = "#e0523f"; p.ctx.fillRect(8, 6, 6, 1); p.ctx.fillRect(11, 5, 5, 1); p.ctx.fillRect(13, 4, 3, 1);
        if (p.x < -90 || p.x > window.innerWidth + 30) leave(p);
      } else if (p.state === "fall") {
        p.vy += 2400 * dt; p.y += p.vy * dt;
        draw(p, 2, false);
        if (p.y >= ground()) {
          p.y = ground();
          if (p.vy > 500) { p.vy = -p.vy * 0.3; Sfx.play.thud(); }       // one small bounce from a real height
          else { p.state = "walk"; p.t = 0; p.kind.voice(); }
        }
      }
      p.el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) scaleX(${p.dir < 0 ? 1 : -1})`;
    }
    walker.frame(cat, chase, dt);
    if (walker.active() || Object.values(pets).some((p) => p.state !== "away")) requestAnimationFrame(frame); else running = false;
  }

  // Sometimes someone takes the cat for a walk, on a lead. The walker never
  // lets go: pet the cat and they wait, pick the cat up and they are hauled
  // into the air after it, and if the dog shows up they run along behind.
  // Click the walker to say hello.
  const walker = (() => {
    // the five players, plus passers-by in other colours and borrowed hats
    const cast = [["dan", "#e0523f"], ["penny", "#3f7fd0"], ["sue", "#3fa66b"], ["carl", "#8d8798"], ["bea", "#1f9a8f"],
      ["penny", "#b0569c"], ["dan", "#d98a00"], ["carl", "#5a6fd6"], ["sue", "#c2401a"], [null, "#2b2940"], [null, "#7a4a22"]];
    const SAY = {
      hello: ["Hello!", "Out for a walk.", "Don't mind us.", "Lovely day for it."],
      pet: ["Aww.", "It likes you!", "We can wait."],
      lift: ["Whoa!", "Put us down!", "I'm not letting go!"],
      chase: ["Hey! Wait!", "Not again!", "Slow down!"],
    };
    let el = null, ctx = null, who = null, x = 0, y = 0, vy = 0, dir = -1, cheer = 0, talk = null, lifted = false, was = "";
    const floor = () => window.innerHeight - 3;
    const any = (l) => l[Math.floor(Math.random() * l.length)];
    const say = (key) => { talk = { str: I18N.t(any(SAY[key])), t: 0 }; Sfx.play.pop(); };

    function start(cat, force) {
      if (!el) {
        el = document.createElement("canvas"); el.setAttribute("aria-hidden", "true");
        el.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6;display:none";
        document.body.appendChild(el);
        const fit = () => { ctx = Sk.fit(el, window.innerWidth, window.innerHeight); };
        fit(); window.addEventListener("resize", fit);
      }
      who = force || Math.random() < 0.4 ? any(cast) : null;
      if (who) { dir = cat.dir; x = cat.x + 32 - dir * 100; y = floor(); vy = 0; talk = null; lifted = false; was = "walk"; }
    }

    function frame(cat, chase, dt) {
      if (!el) return;
      if (!who) { if (el.style.display !== "none") { ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); el.style.display = "none"; } return; }
      el.style.display = "block";
      // notice what is happening to the cat
      const now = chase ? "chase" : cat.state;
      if (now !== was) {
        if (now === "pet") say("pet");
        else if (now === "chase") say("chase");
        else if (now === "drag") { say("lift"); if (!lifted) { lifted = true; onPet("walker", "kite"); } }
        was = now;
      }
      let moving = false;
      if (cat.state === "away") {                       // the cat has left: stroll off after it
        x += dir * 120 * dt; moving = true;
        if (x < -60 || x > window.innerWidth + 60) { who = null; return; }
      } else if (cat.state === "drag" || (cat.state === "fall" && y < floor() - 2)) {
        // hanging on to the lead, pulled through the air behind the cat
        const tx = cat.x + 32 - cat.dir * 46, ty = Math.min(floor(), cat.y + 150);
        x += (tx - x) * Math.min(1, 6 * dt); y += (ty - y) * Math.min(1, 6 * dt); vy = 0;
      } else {
        dir = cat.dir;
        const dx = cat.x + 32 - cat.dir * 100 - x;
        x += Math.sign(dx) * Math.min(Math.abs(dx), (130 + Math.abs(dx) * 2.5) * dt);
        moving = Math.abs(dx) > 3;
        vy += 2400 * dt; y += vy * dt;
        if (y >= floor()) { if (vy > 600) Sfx.play.thud(); y = floor(); vy = 0; }
      }
      cheer = Math.max(0, cheer - dt);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const air = y < floor() - 4, side = Math.sign(cat.x + 32 - x) || -1;
      if (cat.state !== "away") Sk.line(ctx, x + 14 * side, y - 58, cat.x + (cat.dir < 0 ? 14 : 50), cat.y + 27, { w: 2, stroke: "#7a7488", amp: 0.8, seed: 97 });
      Sk.person(ctx, x, y, { color: who[1], hat: Sk.HATS[who[0]], scale: 0.62, walk: moving && !air ? 1 : 0, lean: air ? 0 : 0.6 * side, mood: air || cheer > 0 ? 1 : 0, seed: 98 });
      if (talk) { talk.t += dt; if (talk.t < 2.2) Sk.bubble(ctx, talk.str, x, y - 98, { size: 17, seed: 99, maxX: window.innerWidth - 10 }); else talk = null; }
    }

    const hit = (px, py) => Boolean(who) && Math.abs(px - x) < 26 && py > y - 100 && py < y + 6;
    const poke = () => { cheer = 1; say("hello"); };
    return { start, frame, hit, poke, active: () => Boolean(who) };
  })();

  function leave(p) {
    p.state = "away"; p.chased = false; p.el.style.display = "none";
    later(p, 60000 + Math.random() * 70000);
  }
  // One return visit at a time per pet, however often it was summoned.
  function later(p, ms) { clearTimeout(p.timer); p.timer = setTimeout(() => walk(p.name), ms); }

  // withWalker = true forces a walker for the cat (otherwise it is left to chance).
  function walk(name, withWalker = false, forceRare = false) {
    const p = pets[name];
    if (!p || p.state !== "away") return;
    if (document.hidden) { later(p, 30000); return; }       // nobody is looking: try again in a while
    p.dir = Math.random() < 0.5 ? -1 : 1;
    p.x = p.dir < 0 ? window.innerWidth + 10 : -70; p.y = ground();
    // a different animal each visit; rare coats turn up about one time in twenty
    const common = p.kind.coats.filter((c) => !c.rare), rare = p.kind.coats.filter((c) => c.rare);
    const pool = rare.length && (forceRare || Math.random() < 0.05) ? rare : common;
    p.coat = pool[Math.floor(Math.random() * pool.length)];
    p.state = "walk"; p.t = 0; p.el.style.display = "block";
    if (name === "cat") walker.start(p, withWalker);
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }

  function make(name) {
    const el = document.createElement("canvas");
    el.width = W; el.height = H; el.setAttribute("aria-hidden", "true");
    el.style.cssText = `position:fixed;left:0;top:0;width:${W * PX}px;height:${H * PX}px;image-rendering:pixelated;cursor:grab;z-index:7;display:none;touch-action:none`;
    document.body.appendChild(el);
    const p = pets[name] = { name, kind: KINDS[name], el, ctx: el.getContext("2d"), x: 0, y: 0, vy: 0, dir: -1, state: "away", t: 0, chased: false };
    let grab = null;
    el.addEventListener("pointerdown", (e) => {
      e.stopPropagation(); e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* older browsers: dragging still works over the pet */ }
      grab = { dx: e.clientX - p.x, dy: e.clientY - p.y, x0: e.clientX, y0: e.clientY, moved: false };
    });
    el.addEventListener("pointermove", (e) => {
      if (!grab) return;
      if (!grab.moved && Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) > 6) { grab.moved = true; p.state = "drag"; p.kind.voice(); el.style.cursor = "grabbing"; }
      if (grab.moved) { p.x = e.clientX - grab.dx; p.y = Math.min(ground(), e.clientY - grab.dy); }
    });
    const drop = () => {
      if (!grab) return;
      if (grab.moved && name === "dog" && p.y < ground() - 30) {
        p.state = "fly"; p.t = 0; p.dir = p.x > window.innerWidth / 2 ? -1 : 1;     // towards the far end
        Sfx.play.woof(); Sfx.play.flip(); onPet(name, "fly");
      } else if (grab.moved) { p.state = "fall"; p.vy = 0; onPet(name, "drop"); }
      else if (p.state === "pet") p.kind.happy();
      else if (p.state !== "walk") { /* in mid-air: nothing to pet */ }
      else { p.state = "pet"; p.t = 0; p.kind.happy(); onPet(name, "pet"); if (p.coat.rare) onPet(name, "lucky"); }
      grab = null; el.style.cursor = "grab";
    };
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
    later(p, p.kind.first + Math.random() * 30000);
  }

  // petted(name, how): name is "cat", "dog" or "both"; how is "pet" or "drop"
  function init(petted) {
    onPet = petted;
    make("cat"); make("dog");
    // a click on the walker says hello, and goes no further
    let swallow = false;
    document.addEventListener("pointerdown", (e) => {
      swallow = walker.hit(e.clientX, e.clientY);
      if (swallow) { e.preventDefault(); e.stopPropagation(); walker.poke(); }
    }, true);
    document.addEventListener("click", (e) => { if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener("keydown", (e) => {
      if (e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-4);
      for (const name of Object.keys(KINDS)) if (typed === KINDS[name].word) walk(name);
    });
  }
  // Every coat of every animal side by side, for checking the drawings.
  function sheet(scale = 6) {
    const all = Object.values(KINDS).flatMap((kind) => kind.coats.map((coat) => ({ kind, coat })));
    const out = document.createElement("canvas");
    out.width = all.length * (W + 2) * scale; out.height = (H + 2) * scale;
    const octx = out.getContext("2d"); octx.imageSmoothingEnabled = false;
    octx.fillStyle = "#fdf8e8"; octx.fillRect(0, 0, out.width, out.height);
    all.forEach(({ kind, coat }, i) => {
      const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H;
      draw({ ctx: tmp.getContext("2d"), kind, coat, t: 0, state: "walk" }, 0, false);
      octx.drawImage(tmp, (i * (W + 2) + 1) * scale, scale, W * scale, H * scale);
    });
    return out;
  }
  return { init, walk, sheet };
})();
