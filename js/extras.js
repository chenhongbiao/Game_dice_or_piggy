// Extras that sit on top of the page: confetti, and a pixel cat that strolls
// past now and then. Neither affects the game.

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

// ---- pixel cat ---------------------------------------------------------
// A 16-pixel-wide cat walks along the bottom of the window every minute or
// two, and whenever someone types "meow". Click it to pet it.
const Cat = (() => {
  const COLORS = { k: "#2b2940", o: "#f0a04b", w: "#ffffff", p: "#ff8fa8", h: "#e0523f" };
  const BODY = [
    ".k...k.........k",
    ".kk.kk........k.",
    ".kooook.......k.",
    "kooooook.....k..",
    "kowoowokkkkkkk..",
    "kooopoooooooook.",
    ".koooooooooooook",
    "..kkoooooooooook",
    "...kooooooooook.",
  ];
  const LEGS = [
    ["...kok.kok.kok..", "...kk..kk..kk..."],
    ["..kok.kok...kok.", "..kk..kk....kk.."],
  ];
  const HEART = ["......h.h.......", "......hhh.......", ".......h........"];
  const PX = 4, W = 16, H = 14;
  let cv = null, ctx, x = 0, dir = -1, state = "away", t = 0, last = 0, onPet = () => {}, typed = "";

  function draw(step, heart) {
    ctx.clearRect(0, 0, W, H);
    const rows = (heart ? HEART : ["", "", ""]).concat(BODY, LEGS[step]);
    rows.forEach((row, y) => [...row].forEach((ch, i) => {
      if (COLORS[ch]) { ctx.fillStyle = COLORS[ch]; ctx.fillRect(i, y, 1, 1); }
    }));
  }

  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; t += dt;
    if (state === "walk") {
      x += dir * 70 * dt;
      draw(Math.floor(t * 6) % 2, false);
      if (x < -80 || x > window.innerWidth + 20) { state = "away"; cv.style.display = "none"; schedule(); return; }
    } else if (state === "pet") {
      draw(0, Math.floor(t * 4) % 2 === 0);
      if (t > 2.2) { state = "walk"; t = 0; }
    }
    cv.style.transform = `translateX(${Math.round(x)}px) scaleX(${dir < 0 ? 1 : -1})`;
    requestAnimationFrame(frame);
  }

  function walk() {
    if (state !== "away" || document.hidden) return;
    dir = Math.random() < 0.5 ? -1 : 1;
    x = dir < 0 ? window.innerWidth + 10 : -70;
    state = "walk"; t = 0; cv.style.display = "block";
    last = performance.now(); requestAnimationFrame(frame);
  }
  const schedule = () => setTimeout(walk, 60000 + Math.random() * 60000);

  function init(petted) {
    onPet = petted;
    cv = document.createElement("canvas");
    cv.width = W; cv.height = H; cv.title = "";
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = `position:fixed;left:0;bottom:0;width:${W * PX}px;height:${H * PX}px;image-rendering:pixelated;cursor:pointer;z-index:7;display:none`;
    document.body.appendChild(cv);
    ctx = cv.getContext("2d");
    cv.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (state === "pet") { Sfx.play.purr(); return; }
      state = "pet"; t = 0; Sfx.play.meow(); onPet();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-4);
      if (typed === "meow") walk();
    });
    setTimeout(walk, 35000 + Math.random() * 30000);
  }
  return { init, walk };
})();
