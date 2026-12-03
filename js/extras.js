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
  const KINDS = {
    cat: {
      word: "meow", first: 35000, speed: 70,
      colors: { k: "#2b2940", o: "#f0a04b", w: "#ffffff", p: "#ff8fa8", h: "#e0523f" },
      body: [
        ".k...k.........k",
        ".kk.kk........k.",
        ".kooook.......k.",
        "kooooook.....k..",
        "kowoowokkkkkkk..",
        "kooopoooooooook.",
        ".koooooooooooook",
        "..kkoooooooooook",
        "...kooooooooook.",
      ],
      voice: () => Sfx.play.meow(), happy: () => Sfx.play.purr(),
    },
    dog: {
      word: "woof", first: 80000, speed: 85,
      colors: { k: "#2b2940", o: "#c98a4b", d: "#7a4a22", w: "#ffffff", p: "#ff8fa8", h: "#e0523f" },
      body: [
        "...............k",
        "..kkkk........ko",
        ".koooddk......ko",
        "kokooodddk....kk",
        "koooooddkkkkkkk.",
        "kkoooooooooooook",
        ".kpkoooooooooook",
        "...koooooooooook",
        "...kooooooooook.",
      ],
      voice: () => Sfx.play.woof(), happy: () => Sfx.play.woof(),
    },
  };
  const pets = {};
  let onPet = () => {}, typed = "", running = false, last = 0;
  const ground = () => window.innerHeight - H * PX;

  function draw(p, legs, heart) {
    p.ctx.clearRect(0, 0, W, H);
    const rows = (heart ? HEART : ["", "", ""]).concat(p.kind.body, LEGS[legs]);
    rows.forEach((row, y) => [...row].forEach((ch, i) => {
      if (p.kind.colors[ch]) { p.ctx.fillStyle = p.kind.colors[ch]; p.ctx.fillRect(i, y, 1, 1); }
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
    if (Object.values(pets).some((p) => p.state !== "away")) requestAnimationFrame(frame); else running = false;
  }

  function leave(p) {
    p.state = "away"; p.chased = false; p.el.style.display = "none";
    setTimeout(() => walk(p.name), 60000 + Math.random() * 70000);
  }

  function walk(name) {
    const p = pets[name];
    if (!p || p.state !== "away" || document.hidden) return;
    p.dir = Math.random() < 0.5 ? -1 : 1;
    p.x = p.dir < 0 ? window.innerWidth + 10 : -70; p.y = ground();
    p.state = "walk"; p.t = 0; p.el.style.display = "block";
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
      if (grab.moved) { p.state = "fall"; p.vy = 0; onPet(name, "drop"); }
      else if (p.state === "pet") p.kind.happy();
      else { p.state = "pet"; p.t = 0; p.kind.voice(); onPet(name, "pet"); }
      grab = null; el.style.cursor = "grab";
    };
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
    setTimeout(() => walk(name), p.kind.first + Math.random() * 30000);
  }

  // petted(name, how): name is "cat", "dog" or "both"; how is "pet" or "drop"
  function init(petted) {
    onPet = petted;
    make("cat"); make("dog");
    document.addEventListener("keydown", (e) => {
      if (e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-4);
      for (const name of Object.keys(KINDS)) if (typed === KINDS[name].word) walk(name);
    });
  }
  return { init, walk };
})();
