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
- `build.py`: run `python3 build.py` to rebuild `index.html` after editing the source.

## Prices

You type prices in yourself (any currency; shortcuts like `2.45M` or `850k` work). The example options' prices were filled in with the "Fetch flight prices" GitHub Action (`tools/prices.py`, Google Flights data via SerpApi, key in the `SERPAPI_KEY` repository secret): edit `src/price-request.json` and push to run it again.
