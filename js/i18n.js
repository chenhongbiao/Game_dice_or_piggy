// Languages. English is written in the page and the code itself; the other
// languages live in lang-zh.js and lang-de.js as lookup tables:
//   "@key"          -> text for an element marked data-i18n="key"
//   "English text"  -> its translation, for text produced by the code
// Anything missing from a table simply stays in English.
const I18N = (() => {
  const tables = window.LANG || {};
  const supported = ["en", "zh", "de"];
  // Order of preference: ?lang=de in the address, the saved choice, the browser's language.
  let lang = new URLSearchParams(location.search).get("lang");
  if (supported.includes(lang)) Store.set("dp-lang", lang); else lang = Store.get("dp-lang");
  if (!supported.includes(lang)) {
    const nav = (navigator.language || "en").toLowerCase();
    lang = nav.startsWith("zh") ? "zh" : nav.startsWith("de") ? "de" : "en";
  }
  const table = tables[lang] || {};

  // t("Hello {name}", { name: "Bea" }): translate, then fill in the blanks.
  function t(text, vars) {
    let out = Object.prototype.hasOwnProperty.call(table, text) ? table[text] : text;
    if (vars) for (const k of Object.keys(vars)) out = out.split(`{${k}}`).join(vars[k]);
    return out;
  }
  const list = (items) => items.map((s) => t(s));

  // "1 coin", "3 coins", "−1 coin"
  function coins(n) {
    const one = Math.abs(n) === 1;
    const s = lang === "zh" ? `${n} 枚金币` : lang === "de" ? `${n} ${one ? "Münze" : "Münzen"}` : `${n} ${one ? "coin" : "coins"}`;
    return s.replace("-", "−");
  }

  // Swap in the translated text of every marked element.
  function page() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
    if (lang === "en") return;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const v = table[`@${el.dataset.i18n}`];
      if (v) el.innerHTML = v;       // translations are part of this site's own code, not user input
    });
  }

  function set(code) {
    if (!supported.includes(code)) return;
    Store.set("dp-lang", code);
    location.assign(`${location.pathname}?lang=${code}${location.hash}`);
  }

  return { t, list, coins, page, set, get lang() { return lang; } };
})();
