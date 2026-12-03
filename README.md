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
| 7 | About | Three facts, hidden trophies, sources and credits |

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

## Files

| File | Contents |
|---|---|
| `index.html`, `css/style.css` | Page text and look |
| `js/engine.js` | Seeded random worlds, payoffs, the five strategies, the Bayesian observer |
| `js/draw.js` | Hand-drawn canvas art: wobbling lines, dice, piggy, stick people, speech bubbles |
| `js/sound.js` | Synthesized sound effects and three music loops |
| `js/game.js` | The playable scene and the results chart |
| `js/app.js` | Page flow, each chapter, trophies |
| `js/config.js`, `js/net.js` | Supabase address and the calls to it |
| `supabase/schema.sql` | Tables, access rules and the counter function |

## Credits

Idea and experiment: Hongbiao Chen. Design, drawings, music and code: Claude Fable 5.2. Format inspired by Nicky Case's [The Evolution of Trust](https://ncase.me/trust/). Font: Patrick Hand.
