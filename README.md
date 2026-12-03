# DICE or PIGGY?

A playable guide to betting in a world that keeps changing: gamble on the dice or take the sure coin from the piggy, while the odds change in secret. It is a simplified, public version of a decision-making experiment.

Plain HTML, CSS and JavaScript. No build step and no dependencies except one web font.

## Play

- Locally: open `index.html` in a browser.
- Online: enable GitHub Pages for this repository (Settings → Pages → Deploy from a branch → `main`, folder `/`). The game is then at `https://chenhongbiao.github.io/Game_dice_or_piggy/`.

Dice are the left arrow key and the piggy is the right arrow key. Clicking or tapping a side works too.

## Chapters

| # | Chapter | What the player does |
|---|---|---|
| 0 | Start | A title scene that reacts to the pointer; everyone talks back when poked |
| 1 | The deal | 12 picks with known 50% dice |
| 2 | Hidden odds | 15 picks with unknown odds, then guess them |
| 3 | The world changes | 40 picks while the odds jump in secret; the truth is shown afterwards |
| 4 | Try to fool Bea | A Bayesian plays 200 picks while the player swaps the dice under her |
| 5 | Who wins where? | Bet on one of five strategies and race them in three worlds |
| 6 | The tournament | 40 picks against all five rivals; today's world has a shared ranking |
| 7 | About | Three facts, hidden trophies, sources, a starter prompt for building your own, credits |

Also in there:

- English, Chinese and German: the selector in the header, or `?lang=zh` / `?lang=de` in the address.
- A result picture with a QR code to save and send, and a link-preview picture (`share.png`).
- Yesterday's podium under today's ranking.
- A pixel cat and dog that wander past. They can be petted, picked up and let go.
- Hold a key, the mouse button or a finger down to keep choosing the same side.

## Shared ranking and play counter

The ranking and the counters live in a Supabase project.

**One-time setup:** open the Supabase dashboard, go to SQL Editor, paste the contents of `supabase/schema.sql` and run it. Until then the game works normally and simply hides the ranking.

How it works:

- **Today's world** is the same for everyone: its random seed is the UTC date. A player's first try each day can be posted with a nickname; later tries are practice.
- `js/config.js` holds the project URL and the **publishable** key. That key is meant to be public. The database rules in `schema.sql` only let it read scores and counters, add a score for today, and add one to a counter.
- **Never commit a secret key** to this repository. The game does not need one.

Limits to be aware of:

- Scores are sent by the browser, so someone determined can post a fake one. The database rejects impossible values (outside −40 to 160) and bad nicknames, but it does not replay the game.
- "First try only" is enforced in the player's browser, not on the server.
- Nicknames are 1 to 12 letters, digits, spaces or `_ . -`. There is no word filter; remove unwanted rows in the Supabase table editor.
- No personal data is stored: a nickname, a score and a timestamp.

To run without the online parts, set `url` to an empty string in `js/config.js`.

**Optional hardening:** run `supabase/hardening.sql` in the SQL Editor as well. It caps new scores at 20 per minute and 3000 per day, so a script cannot flood the table.

**Free-plan note:** Supabase pauses free projects after about a week without activity. If the ranking disappears, open the dashboard and restore the project; the game itself keeps working meanwhile.

## Privacy and safety

- No cookies, ads or analytics. Progress, trophies and the nickname are kept in the browser's local storage.
- The page loads nothing from other sites: the font is served from `fonts/`. The only outside address it contacts is the Supabase project, and a Content-Security-Policy in `index.html` enforces that.
- The ranking stores a nickname, a score and a timestamp. Names from the ranking are escaped before they are shown.
- If you fork this, point `js/config.js` and the `connect-src` entry in `index.html` at your own Supabase project.

## Files

| File | Contents |
|---|---|
| `index.html`, `css/style.css` | Page text and look |
| `js/engine.js` | Seeded random worlds, payoffs, the five strategies, the Bayesian observer |
| `js/draw.js` | Hand-drawn canvas art: wobbling lines, dice, piggy, stick people, speech bubbles |
| `js/sound.js` | Synthesized sound effects and three music loops |
| `js/game.js` | The playable scene and the results chart |
| `js/extras.js` | Confetti and the pixel pets |
| `js/qr.js` | QR code generator for the result picture |
| `js/i18n.js`, `js/lang-zh.js`, `js/lang-de.js` | Language switch and the Chinese and German texts |
| `share.png` | Picture shown when the link is pasted into chat apps |
| `js/app.js` | Page flow, each chapter, trophies |
| `js/store.js` | Safe wrapper around browser storage |
| `js/config.js`, `js/net.js` | Supabase address and the calls to it |
| `supabase/schema.sql`, `supabase/hardening.sql` | Tables, access rules, the counter function, optional rate limits |
| `fonts/` | Patrick Hand and its licence |

## Licence

[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (see `LICENSE`): public domain. Use it, remix it, sell it, no credit needed. Have fun, everyone!

One exception: the font in `fonts/` is Patrick Hand by Patrick Wagesreiter, which stays under its own SIL Open Font License (`fonts/OFL.txt`). That licence also allows free use and redistribution, but the font may not be sold by itself.

## Credits

Idea and experiment: Hongbiao Chen. Design, drawings, music and code: Claude Fable 5.2. Format inspired by Nicky Case's [The Evolution of Trust](https://ncase.me/trust/).
