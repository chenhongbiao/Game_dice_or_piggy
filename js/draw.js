// Hand-drawn look on a 2D canvas. Every shape is a list of points that gets
// a small jitter; the jitter changes a few times a second, so lines "boil"
// like pencil animation.
const Sk = (() => {
  const INK = "#2b2940";
  // Patrick Hand first; the later names cover Chinese text and missing fonts.
  const FONT = '"Patrick Hand", "Comic Sans MS", "Segoe Print", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", cursive';
  let clock = 0;
  const setClock = (t) => { clock = t; };

  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const jit = (i, amp, seed) => (hash(i * 13.37 + Math.floor(clock * 7) * 7.77 + seed * 3.3) - 0.5) * 2 * amp;

  function path(ctx, pts, { close = false, fill = null, stroke = INK, w = 3, amp = 1.3, seed = 0 } = {}) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const px = x + jit(i, amp, seed), py = y + jit(i + 500, amp, seed);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    if (close) ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
  }

  const arc = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 22) =>
    Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

  const seg = (x1, y1, x2, y2, n = 5) =>
    Array.from({ length: n + 1 }, (_, i) => [x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);

  const poly = (pts) => pts.flatMap((p, i) => (i === 0 ? [p] : seg(pts[i - 1][0], pts[i - 1][1], p[0], p[1], 4).slice(1)));

  const ellipse = (ctx, cx, cy, rx, ry, o = {}) => path(ctx, arc(cx, cy, rx, ry), { close: true, ...o });
  const line = (ctx, x1, y1, x2, y2, o = {}) => path(ctx, seg(x1, y1, x2, y2), o);

  function text(ctx, str, x, y, { size = 22, color = INK, align = "center", weight = 700, rot = 0 } = {}) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
    ctx.fillText(str, 0, 0);
    ctx.restore();
  }

  // Speech bubble with its tail pointing down at (x, y).
  function bubble(ctx, str, x, y, { size = 19, seed = 0, minX = 10, maxX = 790 } = {}) {
    ctx.font = `700 ${size}px ${FONT}`;
    const w = ctx.measureText(str).width + 26, h = size + 16;
    const cx = Math.max(minX + w / 2, Math.min(maxX - w / 2, x)), top = y - 14 - h;
    path(ctx, poly([[cx - w / 2, top], [cx + w / 2, top], [cx + w / 2, top + h], [x + 9, top + h], [x, y], [x - 7, top + h], [cx - w / 2, top + h], [cx - w / 2, top]]),
      { close: true, fill: "#ffffff", w: 2.5, amp: 1, seed: 200 + seed });
    text(ctx, str, cx, top + h / 2 + 1, { size });
  }

  // A fire of three layered, swaying tongues with a warm glow and rising embers.
  // (cx, base) is the middle of its foot; w and h are its half-width and height.
  function fire(ctx, cx, base, w, h, time) {
    const glow = ctx.createRadialGradient(cx, base - h * 0.35, 4, cx, base - h * 0.35, w * 1.25);
    glow.addColorStop(0, "rgba(255,186,73,.5)"); glow.addColorStop(1, "rgba(255,186,73,0)");
    ctx.fillStyle = glow; ctx.fillRect(cx - w * 1.4, base - h * 1.4, w * 2.8, h * 1.8);
    const tongue = (x, half, tall, phase, fill, stroke) => {
      const sway = Math.sin(time * 6.5 + phase) * half * 0.45, H = tall * (0.84 + 0.16 * Math.sin(time * 12 + phase * 2.3));
      const pts = [[x - half, base], [x - half * 1.08, base - H * 0.28], [x - half * 0.62 + sway * 0.25, base - H * 0.6],
        [x - half * 0.18 + sway * 0.7, base - H * 0.86], [x + sway, base - H], [x + half * 0.3 + sway * 0.6, base - H * 0.72],
        [x + half * 0.72 + sway * 0.25, base - H * 0.5], [x + half * 1.08, base - H * 0.25], [x + half, base]];
      path(ctx, pts, { close: true, fill, stroke, w: 2.5, amp: 1.5, seed: 300 + phase * 7 });
    };
    for (const [dx, half, tall, phase] of [[-0.58, 0.42, 0.72, 1], [0.6, 0.4, 0.66, 2.4], [0, 0.6, 1, 0]]) tongue(cx + dx * w, half * w, tall * h, phase, "#f4692c", "#c2401a");
    for (const [dx, half, tall, phase] of [[-0.5, 0.28, 0.5, 3.1], [0.5, 0.26, 0.46, 4.4], [0, 0.42, 0.74, 5.2]]) tongue(cx + dx * w, half * w, tall * h, phase, "#ffa630", null);
    for (const [dx, half, tall, phase] of [[-0.42, 0.14, 0.3, 6], [0.4, 0.13, 0.27, 7.3], [0, 0.24, 0.48, 8.1]]) tongue(cx + dx * w, half * w, tall * h, phase, "#ffe37a", null);
    for (let k = 0; k < 8; k++) {                      // embers drift up and fade
      const u = (time * 0.75 + k * 0.37) % 1;
      ctx.globalAlpha = 1 - u;
      ctx.beginPath(); ctx.arc(cx + Math.sin(k * 12.9 + u * 5) * w * 0.75, base - h * 0.55 - u * (h * 0.8 + 34), 2.6 - 1.4 * u, 0, 7);
      ctx.fillStyle = k % 2 ? "#ffb347" : "#ffe37a"; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Puffs of smoke rising from (cx, y); u runs from 0 to 1 over the puff's life.
  function smoke(ctx, cx, y, u) {
    for (let k = 0; k < 5; k++) {
      const v = Math.min(1, u * (1 + k * 0.18));
      ctx.globalAlpha = 0.55 * (1 - v);
      ellipse(ctx, cx + (k - 2) * 26 + 14 * Math.sin(k * 3.1 + v * 3), y - 90 * v - k * 6, 14 + 20 * v, 12 + 16 * v, { fill: "#cfcad6", stroke: "#8d8798", w: 2, amp: 1.5, seed: 330 + k });
    }
    ctx.globalAlpha = 1;
  }

  // ---- props ---------------------------------------------------------
  const PIPS = { 1: [4], 2: [0, 6], 3: [0, 4, 6], 4: [0, 1, 5, 6], 5: [0, 1, 4, 5, 6], 6: [0, 1, 2, 3, 5, 6] };
  const SLOT = [[-1, -1], [1, -1], [-1, 0], [1, 0], [0, 0], [-1, 1], [1, 1]];

  function die(ctx, cx, cy, size, angle, face, seed = 0, dim = false) {
    const c = Math.cos(angle), s = Math.sin(angle), h = size / 2;
    const rot = ([x, y]) => [cx + x * c - y * s, cy + x * s + y * c];
    const corners = [[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]].map(rot);
    path(ctx, poly(corners), { close: true, fill: dim ? "#f1ede2" : "#ffffff", seed });
    for (const k of PIPS[face]) {
      const [px, py] = rot([SLOT[k][0] * h * 0.52, SLOT[k][1] * h * 0.52]);
      ctx.beginPath(); ctx.arc(px, py, size * 0.075, 0, 7); ctx.fillStyle = INK; ctx.fill();
    }
  }

  function dice(ctx, cx, cy, { rattle = 0, faces = [5, 3], scale = 1 } = {}) {
    const a = Math.sin(clock * 42) * 0.45 * rattle;
    die(ctx, cx - 30 * scale, cy - 14 * scale, 62 * scale, 0.3 + a, faces[0], 1);
    die(ctx, cx + 34 * scale, cy + 20 * scale, 62 * scale, -0.25 - a, faces[1], 2);
  }

  // facing = +1 looks right, -1 looks left
  function piggy(ctx, cx, cy, { facing = -1, happy = 0, scale = 1 } = {}) {
    const f = facing, k = scale;
    const X = (x) => cx + x * f * k, Y = (y) => cy + y * k;
    const bounce = Math.abs(Math.sin(clock * 12)) * 8 * happy;
    ctx.save(); ctx.translate(0, -bounce);
    path(ctx, poly([[X(-34), Y(34)], [X(-34), Y(58)], [X(-20), Y(58)], [X(-20), Y(38)]]), { seed: 3 });
    path(ctx, poly([[X(22), Y(38)], [X(22), Y(58)], [X(36), Y(58)], [X(36), Y(34)]]), { seed: 4 });
    path(ctx, arc(X(-70), Y(-8), 9 * k, 9 * k, -3, 4, 10), { seed: 5 });
    ellipse(ctx, cx, cy, 64 * k, 44 * k, { fill: "#ffc9d6", seed: 6 });
    path(ctx, poly([[X(22), Y(-36)], [X(34), Y(-62)], [X(46), Y(-32)]]), { close: true, fill: "#ffb0c4", seed: 7 });
    ellipse(ctx, X(62), Y(4), 14 * k, 18 * k, { fill: "#ffb0c4", seed: 8 });
    ellipse(ctx, X(59), Y(2), 2.5 * k, 5 * k, { w: 2, seed: 9 });
    ellipse(ctx, X(66), Y(2), 2.5 * k, 5 * k, { w: 2, seed: 10 });
    ctx.beginPath(); ctx.arc(X(34), Y(-10), 4 * k, 0, 7); ctx.fillStyle = INK; ctx.fill();
    path(ctx, arc(X(40), Y(16), 12 * k, (7 + 4 * happy) * k, 0.3, 2.2, 6), { w: 2.5, seed: 11 });
    line(ctx, X(-18), Y(-43), X(14), Y(-45), { seed: 12 });
    ctx.restore();
  }

  function coin(ctx, x, y, r = 12, alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = "#f8c63a"; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.35, 3.4, 5); ctx.strokeStyle = "#fff6c9"; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  // Stick person. lean: -1..1, mood: -1 sad, 0 neutral, 1 happy.
  function person(ctx, x, feetY, { color = INK, lean = 0, mood = 0, hat = null, scale = 1, walk = 0, seed = 20 } = {}) {
    const k = scale;
    const hop = (mood > 0 ? Math.abs(Math.sin(clock * 13)) * 16 : 0) + Math.abs(Math.sin(clock * 10)) * 5 * walk;
    const y0 = feetY - hop * k;
    const hip = y0 - 52 * k, sh = y0 - 98 * k, hx = x + lean * 9 * k, hy = y0 - 130 * k + (mood < 0 ? 7 * k : 0);
    const o = { stroke: color, w: 3.5 * Math.max(0.7, k), seed };
    path(ctx, poly([[x - 17 * k, feetY], [x, hip], [x + 17 * k, feetY]]), o);
    line(ctx, hx, hy + 18 * k, x, hip, o);
    const a = 26 * lean * k;
    const arms = mood > 0 ? [[x - 36 * k, sh - 40 * k], [x, sh], [x + 36 * k, sh - 40 * k]]
      : [[x - 34 * k, sh + 14 * k + a], [x, sh], [x + 34 * k, sh + 14 * k - a]];
    path(ctx, poly(arms), o);
    ellipse(ctx, hx, hy, 18 * k, 18 * k, { ...o, fill: "#fffdf6" });
    ctx.fillStyle = color;
    for (const dx of [-6, 6]) { ctx.beginPath(); ctx.ellipse(hx + dx * k, hy - 4 * k, 1.8 * k, 2.8 * k, 0, 0, 7); ctx.fill(); }
    const m = mood < 0 ? arc(hx, hy + 11 * k, 7 * k, 5 * k, Math.PI + 0.4, 2 * Math.PI - 0.4, 6) : arc(hx, hy + 3 * k, 8 * k, (3 + 4 * (mood > 0)) * k, 0.4, Math.PI - 0.4, 6);
    path(ctx, m, { ...o, w: 2.5 * Math.max(0.7, k) });
    if (hat) drawHat(ctx, hat, hx, hy - 16 * k, k, color, seed);
  }

  function drawHat(ctx, hat, x, y, k, color, seed) {
    const o = { fill: color, w: 2.5, seed: seed + 1 };
    if (hat === "cap") {           // Dan: a jaunty cap
      path(ctx, arc(x, y + 2 * k, 17 * k, 13 * k, Math.PI, 2 * Math.PI, 10), { ...o, close: true });
      line(ctx, x + 10 * k, y + 2 * k, x + 28 * k, y + 4 * k, { w: 3.5, seed });
    } else if (hat === "bun") {    // Penny: tidy bun
      ellipse(ctx, x, y - 7 * k, 9 * k, 8 * k, o);
    } else if (hat === "bow") {    // Sue: a bow
      path(ctx, poly([[x, y], [x - 16 * k, y - 10 * k], [x - 16 * k, y + 8 * k], [x, y], [x + 16 * k, y - 10 * k], [x + 16 * k, y + 8 * k], [x, y]]), { ...o, close: true });
    } else if (hat === "prop") {   // Carl: propeller beanie
      path(ctx, arc(x, y + 3 * k, 15 * k, 10 * k, Math.PI, 2 * Math.PI, 8), { ...o, close: true });
      const a = clock * 9;
      line(ctx, x - 14 * k * Math.cos(a), y - 9 * k, x + 14 * k * Math.cos(a), y - 9 * k, { w: 3, seed });
    } else if (hat === "specs") {  // Bea: mortarboard and glasses
      path(ctx, poly([[x - 22 * k, y], [x, y - 10 * k], [x + 22 * k, y], [x, y + 8 * k], [x - 22 * k, y]]), { ...o, close: true });
      for (const dx of [-7, 7]) ellipse(ctx, x + dx * k, y + 12 * k, 6 * k, 6 * k, { w: 2, stroke: INK, seed: seed + dx });
    } else if (hat === "crown") {  // you
      path(ctx, poly([[x - 15 * k, y + 4 * k], [x - 17 * k, y - 12 * k], [x - 7 * k, y - 3 * k], [x, y - 15 * k], [x + 7 * k, y - 3 * k], [x + 17 * k, y - 12 * k], [x + 15 * k, y + 4 * k]]), { fill: "#f8c63a", w: 2.5, close: true, seed });
    }
  }

  const HATS = { dan: "cap", penny: "bun", sue: "bow", carl: "prop", bea: "specs", you: "crown" };

  // Fit a canvas to its CSS box at device resolution; drawing code keeps
  // using the logical size (w x h).
  function fit(canvas, w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  return { INK, setClock, path, arc, seg, poly, ellipse, line, text, bubble, fire, smoke, die, dice, piggy, coin, person, HATS, fit };
})();
