# Trip planner

Plain HTML/CSS/JS, no framework. Source in `src/app/`; `python3 build.py` inlines it into `index.html`
(never edit `index.html` or `classic.html` by hand). Deployed by GitHub Pages from `main`.

## Before changing the interface

Read `DESIGN.md`. Use the tokens in the `:root` block of `src/app/app.css` and the existing components; don't
add raw colours, font sizes, radii or shadows, and don't append override sections. After editing CSS, run
`python3 tools/tokens.py`: it must report no changes beyond what you intended.

## Data and sync

- The whole trip is one object `T` (`core.js`). Change it only inside `change(fn, log)`, which keeps undo,
  saves, stamps edit times and redraws.
- Items keep their day relative to their city (`city`, `dOff`); dates come from `T.start` and each city's
  `nights`. Never store a calendar date on an item.
- Live sync (`share.js`) merges by each item's and setting's own edit time (`u`, `T.fu`). After changing
  `share.js` or `save()`, run `node tests/sync.test.js`.
- A copy served from localhost only reads the shared trip. Add `?sync=1` to the URL to write to it, and only
  on purpose: it is the real trip of three people.

## Checking a change

`python -m http.server 8765` (or the `flights` entry in `.claude/launch.json`), open http://localhost:8765,
check desktop (1280 × 800) and phone (375 × 812) and the console.

## More

See [AGENTS.md](AGENTS.md): project overview, build and deploy steps, data model, the owner's style rules, and open work.
History: [docs/WORKLOG.md](docs/WORKLOG.md). Design boards: [docs/design/canvas/README.md](docs/design/canvas/README.md).
