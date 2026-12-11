# Flights · trip planner

A simple planner for comparing trip options: add flights and high-speed trains, group them into options (e.g. "Via Madrid", "Via Japan"), and see total prices side by side on a map.

- **Flights:** type airport codes (3,200+ airports built in). Prices are what you enter; each leg has a "Check price" link to Google Flights.
- **High-speed trains:** China, Japan and Spain. Reference fares for the main routes fill in automatically. They are approximate, so check them before booking.
- **LifeMiles:** enter the miles and taxes for a redemption; the leg is costed as miles × your cost per 1,000 miles + taxes, so it compares directly with cash fares.

Your trips are saved in your browser (localStorage).

## Files

- `index.html`: the built page (served by GitHub Pages).
- `src/template.html`: the page source.
- `src/ap.json`: airports, from [OurAirports](https://ourairports.com/data/) (public domain).
- `src/countries-50m.json`: world map, from [world-atlas](https://github.com/topojson/world-atlas) / Natural Earth (public domain).
- `worker/worker.js`: the live flight search relay (see below).
- `build.py`: run `python3 build.py` to rebuild `index.html` after editing the source.

## Live flight search

"Find flights" pulls live Google Flights results through [SerpApi](https://serpapi.com) (free plan: about 100 searches a month). The API key never goes in the page: a small Cloudflare Worker holds it and passes searches on.

1. Sign up at serpapi.com and copy your API key from the dashboard.
2. In the Cloudflare dashboard, go to **Workers & Pages → Create → Worker**, name it (e.g. `flights-live`), click **Deploy**, then **Edit code**. Replace the code with `worker/worker.js` and deploy again.
3. In the Worker's **Settings → Variables and Secrets**, add a **Secret** named `SERPAPI_KEY` with your key.
4. Copy the Worker URL (`https://flights-live.<you>.workers.dev`) and paste it in the planner's **Connect live flight search** box. It is saved in your browser.

The Worker only answers requests from `https://himashiu.github.io` (edit `ALLOWED_ORIGINS` to change that) and caches each search for 6 hours to save quota.
