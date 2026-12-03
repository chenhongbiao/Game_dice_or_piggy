// Talks to the shared ranking. Every call returns null when the service is
// switched off, unreachable or refuses, so the game keeps working offline.
const Net = (() => {
  const { url, key } = window.DP_CONFIG || {};
  const on = Boolean(url && key);
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

  async function call(path, opts = {}) {
    if (!on) return null;
    try {
      const r = await fetch(`${url}/rest/v1/${path}`, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
      if (!r.ok) return null;
      const text = await r.text();
      return text ? JSON.parse(text) : true;
    } catch (e) {
      return null;
    }
  }

  const today = () => new Date().toISOString().slice(0, 10);          // UTC day, e.g. 2026-12-03
  const top = (day, limit = 10) => call(`scores?select=name,coins&day=eq.${day}&order=coins.desc,created_at.asc&limit=${Number(limit)}`);
  const submit = (name, coins) => call("scores", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ name, coins }) });
  const bump = (k) => call("rpc/bump", { method: "POST", body: JSON.stringify({ k }) });
  const counts = () => call("counters?select=key,n");

  return { on, today, top, submit, bump, counts };
})();
