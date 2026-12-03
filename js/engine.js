// Game logic with no drawing: the hidden world, the payoffs, the strategies
// and the Bayesian observer. Everything random goes through a seeded
// generator so a world can be replayed for every player.
const Engine = (() => {
  const PROBS = [0.1, 0.2, 0.4, 0.8];

  const RULES = {
    lab: { id: "lab", name: "Lab rules", win: 4, lose: 0, safe: 1, blurb: "dice: 4 or 0 · piggy: 1" },
    sting: { id: "sting", name: "Sting rules", win: 4, lose: -1, safe: 1, blurb: "dice: 4 or −1 · piggy: 1" },
  };

  // mulberry32: small seeded random number generator
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The dice win chance jumps to a different value every minLen..maxLen picks.
  // `fixed` pins it to one value for the whole run.
  function makeWorld(seed, { n = 60, minLen = 8, maxLen = 16, fixed = null } = {}) {
    const r = rng(seed);
    const p = [];
    let last = -1;
    while (p.length < n) {
      let k = Math.floor(r() * (PROBS.length - 1));
      if (k >= last && last >= 0) k += 1;
      if (last < 0) k = Math.floor(r() * PROBS.length);
      last = k;
      const len = fixed !== null ? n : minLen + Math.floor(r() * (maxLen - minLen + 1));
      for (let i = 0; i < len && p.length < n; i++) p.push(fixed !== null ? fixed : PROBS[k]);
    }
    const win = p.map((q) => r() < q);
    return { seed, n, p, win };
  }

  function breakEven(rules) {
    return (rules.safe - rules.lose) / (rules.win - rules.lose);
  }

  // One step of the Bayesian observer. belief = P(each of the four odds).
  // obs: true (dice won), false (dice lost), null (did not roll).
  // hazard = chance per pick that the odds have jumped to another value.
  function bayesStep(belief, obs, hazard) {
    let b = belief.slice();
    if (obs !== null) {
      b = b.map((v, i) => v * (obs ? PROBS[i] : 1 - PROBS[i]));
      const s = b.reduce((x, y) => x + y, 0);
      b = b.map((v) => v / s);
    }
    return b.map((v) => v * (1 - hazard) + (hazard * (1 - v)) / (PROBS.length - 1));
  }
  const expected = (belief) => belief.reduce((s, v, i) => s + v * PROBS[i], 0);
  const flat = () => PROBS.map(() => 1 / PROBS.length);

  // Strategies: each returns { choose() -> true to roll the dice, learn(rolled, won) }.
  const STRATEGIES = {
    dan: {
      name: "Dicey Dan", motto: "Always the dice. Always.", color: "#e0523f",
      make: () => ({ choose: () => true, learn() {} }),
    },
    penny: {
      name: "Penny Pincher", motto: "A coin in the pig is a coin for sure.", color: "#3f7fd0",
      make: () => ({ choose: () => false, learn() {} }),
    },
    sue: {
      name: "Sulky Sue", motto: "Win: again! Lose: sulk at the piggy for a while.", color: "#3fa66b",
      make: () => {
        let sulk = 0;
        return {
          choose: () => sulk === 0,
          learn(rolled, won) { if (rolled) sulk = won ? 0 : 3; else sulk = Math.max(0, sulk - 1); },
        };
      },
    },
    carl: {
      name: "Coin-flip Carl", motto: "Why think? Flip for it.", color: "#8d8798",
      make: (rules, r) => ({ choose: () => r() < 0.5, learn() {} }),
    },
    bea: {
      name: "Bea Bayes", motto: "Count the evidence. Doubt old news.", color: "#1f9a8f",
      make: (rules) => {
        let b = flat();
        // Roll when the believed win chance beats break-even. A small bonus
        // for rolling keeps her checking on the dice when break-even is high.
        const need = breakEven(rules) - (breakEven(rules) > 0.3 ? 0.07 : 0);
        return {
          choose: () => expected(b) > need,
          learn(rolled, won) { b = bayesStep(b, rolled ? won : null, 0.1); },
        };
      },
    },
  };

  // Play one strategy through a world. Returns its running total after each pick.
  function simulate(world, key, rules) {
    const s = STRATEGIES[key].make(rules, rng(world.seed * 31 + key.length));
    const total = [];
    let sum = 0;
    for (let i = 0; i < world.n; i++) {
      const roll = s.choose();
      const won = world.win[i];
      sum += roll ? (won ? rules.win : rules.lose) : rules.safe;
      s.learn(roll, won);
      total.push(sum);
    }
    return total;
  }

  // Average final score of every strategy over many worlds.
  function average(rules, worlds = 300, opts = {}) {
    const out = {};
    for (const k of Object.keys(STRATEGIES)) out[k] = 0;
    let oracle = 0;
    for (let w = 0; w < worlds; w++) {
      const world = makeWorld(1000 + w, opts);
      for (const k of Object.keys(STRATEGIES)) out[k] += simulate(world, k, rules)[world.n - 1] / worlds;
      oracle += world.p.reduce((s, q) => s + Math.max(rules.safe, q * rules.win + (1 - q) * rules.lose), 0) / worlds;
    }
    out.oracle = oracle;
    return out;
  }

  // Belief trace of the observer fed with a player's own picks.
  function beliefTrace(picks, hazard = 0.1) {
    let b = flat();
    const trace = [];
    for (const pk of picks) {
      trace.push(expected(b));
      b = bayesStep(b, pk.rolled ? pk.won : null, hazard);
    }
    return trace;
  }

  return { PROBS, RULES, rng, makeWorld, breakEven, bayesStep, expected, flat, STRATEGIES, simulate, average, beliefTrace };
})();
