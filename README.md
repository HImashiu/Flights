# Flights · trip planner

A shared planner for the China + Japan trip (leaving Bogotá Sun 4 Jul 2027): a map of the whole trip,
an itinerary you edit by dragging, and a trip sheet that adds up what each person pays.
Live at https://himashiu.github.io/Flights/ · the first planner is still at `classic.html`.

**For AI agents and developers:** start with [AGENTS.md](AGENTS.md) (build, data model, rules, open work), then
[docs/WORKLOG.md](docs/WORKLOG.md) (everything asked and built) and [docs/design/canvas/](docs/design/canvas/README.md) (the design boards).

## How it works

- **Map**: cities in order, trains along the real rail tracks (orange), flights (dashed blue). Click a
  city for what it costs to get there, stay and do things; click a route for its fares. Draw, drop pins,
  leave notes and add photos with the tools on the left. Click a city's *Open the city* for a street map
  (OpenStreetMap) of the day, with walk / DiDi / metro between stops and their cost.
- **Add** (the + button): type anything ("Hotpot 150 CNY D6 19:30", a link), say it with the mic, or open
  Flight (stops saved as one booking with one price, fetched Google Flights fares, LifeMiles), Train (China/Japan/Spain fares, same ticket
  cards), Stay (propose, vote, choose), Place (Wikipedia places nearby, with photos), Photos, To-do.
- **Itinerary** (bottom): Day / Week / City / Trip. Drag items between days and times, drag the end to
  make them longer, click to edit everything. Rows marked B / C are options: click one to make it the plan.
  *Trip* shows one row per city: change nights with − / + or by dragging, add or remove cities, and see
  what getting there, staying and the whole city cost each. A new city is priced automatically
  (fare tables for trains, distance for flights) until a real ticket is added.
- **Trip sheet** (right): by place, day, kind or person, with budgets, a shared pot or "Mine", food as a
  daily allowance or meal by meal, and who owes whom. Hover anything in the itinerary or on the map to see
  its details here.
- **Sharing**: the people button → copy a link with the whole plan, or save/open a file. Opening a shared
  copy merges it. Live sync between phones is on (Supabase): see `docs/BACKEND.md`.

Everything is saved in the browser (localStorage). Prices: COP, CNY, JPY, USD, EUR (rates in Settings).

## Files

- `src/app/`: the planner: `shell.html` (page), `app.css`, and scripts (`core.js` data and costs,
  `map.js`, `main.js`, `sheet.js`, `itin.js`, `panels.js`, `views.js` editor/popups/photos/today,
  `city.js` street map, `share.js` sharing and sync, `ref.js` train fares, `icons.js`).
- `build.py`: run `python3 build.py` to rebuild `index.html` (new planner) and `classic.html` (old one).
- `src/template.html`: the first planner. `src/ap.json` airports ([OurAirports](https://ourairports.com/data/)),
  `src/rail.json` rail lines (OpenStreetMap, ODbL), `terrain.webp` the map image, `src/countries-*.json` borders.
- `sw.js`, `manifest.json`: offline use and "add to home screen".
- `supabase/schema.sql`, `docs/BACKEND.md`: live sync between phones.

## Prices

You type prices in yourself (any currency; shortcuts like `2.45M` or `850k` work). The example options' prices were filled in with the "Fetch flight prices" GitHub Action (`tools/prices.py`, Google Flights data via SerpApi, key in the `SERPAPI_KEY` repository secret): edit `src/price-request.json` and push to run it again.
