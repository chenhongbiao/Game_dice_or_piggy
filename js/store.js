// Safe wrapper around localStorage / sessionStorage. Browsers can refuse
// storage (private mode, blocked site data); the game then keeps its
// settings in memory for the visit instead of crashing.
const Store = (() => {
  function box(name) {
    const memory = {};
    let real = null;
    try { real = window[name]; real.getItem("dp-test"); } catch (e) { real = null; }
    return {
      get(key) { try { return real ? real.getItem(key) : (key in memory ? memory[key] : null); } catch (e) { return null; } },
      set(key, value) { try { if (real) real.setItem(key, String(value)); else memory[key] = String(value); } catch (e) { memory[key] = String(value); } },
      // Parsed JSON, or the fallback when the entry is missing or damaged.
      json(key, fallback) { try { const v = JSON.parse(this.get(key)); return v === null ? fallback : v; } catch (e) { return fallback; } },
    };
  }
  const local = box("localStorage");
  local.session = box("sessionStorage");
  return local;
})();
