# Research: rules, dates and the record format

Today is **Wed 16 Dec 2026**. The trip is **Mon 14 Jun – Sun 11 Jul 2027** (Bogotá → Japan + China). Items to research are in
`batches/<batch-id>.json` (from `items.json`); each researcher writes `results/<batch-id>.json`, each verifier writes
`results/<batch-id>.verified.json`. Helper for open-data lookups (prints JSON, no keys): `python tools/research_tool.py`
(run it without arguments to see the commands: Commons, Openverse, Wikidata, OSM geocode and reverse, map links with the
GCJ-02 conversion, image size check, page text, exchange rates).

## Days in each city (check opening days against these; Mondays matter most)

| city id | dates (2027) | weekdays there |
|---|---|---|
| tokyo | Tue 15 – Sat 19 Jun | Tue Wed Thu Fri Sat |
| osaka-kyoto | Sat 19 – Mon 21 Jun | Sat Sun **Mon 21** |
| shanghai | Mon 21 – Fri 25 Jun | **Mon 21** Tue Wed Thu Fri |
| shenzhen | Fri 25 – Sun 27 Jun | Fri Sat Sun |
| zhangjiajie | Sun 27 – Wed 30 Jun | Sun Mon 28 Tue Wed |
| chongqing | Wed 30 Jun – Sun 4 Jul | Wed Thu Fri Sat Sun |
| chengdu | Sun 4 – Tue 6 Jul | Sun **Mon 5** Tue |
| xian | Tue 6 – Wed 7 Jul (1 night) | Tue Wed |
| beijing | Wed 7 – Sun 11 Jul | Wed Thu Fri Sat Sun |

`date_conflict: true` when every day the group is in that city is a closed day, or the item only runs in another season
(June hydrangea/iris gardens are fine for Japan; Zigong lanterns are Jan–Mar only, so not on).

## Already known (use these, don't re-discover)
- Shanghai: Sleep No More ended 30 Aug 2026 (replaced by a canal boat in Zhujiajiao); Ultraviolet closed Mar 2025 (replaced
  by a crayfish and beer night); Propaganda Poster Art Centre moved to 7F, 726 Yan'an West Road; the Urban Planning
  Exhibition Center's giant model was partly removed; People's Park marriage market is weekends only (misses the dates).
- Tokyo: Immersive Fort Tokyo closed. Kyoto: Owariya soba closed. Osaka: the Expo 2025 Grand Ring was demolished.
- Chongqing: the Wushan escalator is new (Feb 2026). Chengdu: the panda keeper programme is at the Dujiangyan base.
- Zigong Lantern Festival is Jan–Mar only. Beijing: Yugong Yishan closed; the Forbidden City is closed on Mondays (fine).
- `check: true` items were never confirmed: treat them as leads. `new: true` items opened in 2025–26.

## Rules
- **Never invent anything.** A photo, address, coordinate, price or hour you can't find in a real source stays `null`, and
  `missing` gets a short reason (e.g. `"price: no official or recent source"`). An honest gap beats a plausible guess.
- **Cite everything**: every location and price has a `source_url`; prices have `checked_on: "2026-12-16"`.
- **Photos**: Wikimedia Commons and Openverse first, with author, licence and source page from their APIs. Official venue or
  tourism-board photos may be linked with credit (author = the venue) but never copied. No Instagram, Xiaohongshu, TikTok,
  stock sites, Google Places or AI images. Aim for 3 *different* views: `main` (exterior / the place), `inside` (inside or
  the experience), `detail` (food, view, object). No duplicates or crops of one photo. Each at least 800 px wide. Commons
  URLs: use the `/1280px-` thumbnail the helper returns.
- **Coordinates**: WGS-84. Commons/Wikidata/OSM/official pages. Chinese map sites use GCJ-02: never copy their coordinates
  as WGS-84. Build links with `research_tool.py links <lat> <lng> "<name>" cn` (China) or without `cn` (Japan).
- **Addresses**: English plus local script (Chinese/Japanese), nearest metro/train station with exit if known.
- **Prices**: local currency (JPY/CNY), min–max, what it covers. USD/COP from `research_tool.py fx` (rates of 16 Dec 2026).
  `"free"` (min 0, max 0) only when a source says so. Brand stores and shopping streets: `price: null`, `missing` not needed
  for price (write `"covers": "free to enter"` only if a source says entry is free; otherwise null).
- Search smart; if a site rate-limits, wait and retry. Keep tool output short (pipe through `head`).

## Record (one per item, in the item's order; keep `id`, `lists`, `also`, `section`, `subsection`, `name`, `why`, `tip`)
```json
{
  "id": "only-chengdu-14", "lists": ["only-here"], "also": [], "section": "Chengdu", "subsection": "Pop culture & quirky",
  "name": "Teahouse ear cleaning at Heming", "name_local": "鹤鸣茶社 采耳",
  "why": "...", "tip": "...",
  "status": "open | closed | moved | seasonal | unknown",
  "status_note": "closed Mondays; you are there Mon 5 Jul (Sun and Tue are fine)",
  "date_conflict": false,
  "location": {
    "address_en": "...", "address_local": "...",
    "lat": 30.6575, "lng": 104.0590, "datum": "WGS-84",
    "nearest_station": "People's Park (Line 2), exit B",
    "google_maps_url": "...", "amap_url": "... (China only, else null)",
    "source_url": "..."
  },
  "price": {
    "min": 30, "max": 60, "currency": "CNY", "unit": "per session",
    "usd_approx": "4–9", "cop_approx": "16,000–31,000", "fx_date": "2026-12-16",
    "covers": "ear cleaning; tea extra (~20 CNY)",
    "source_url": "...", "checked_on": "2026-12-16"
  },
  "hours": "daily 09:00–21:00", "closed_days": ["Mon"],
  "booking": { "needed": true, "how": "WeChat mini-program, passport", "opens_days_before": 7, "book_by": "2027-06-28" },
  "zone": "neighbourhood, e.g. People's Park / Shaocheng",
  "best_time": ["morning"], "duration_min": 90,
  "rain_ok": true, "indoor": true,
  "type": "sight | food | night | shop | experience | photo | day-trip | nature",
  "uniqueness": 4,
  "one_liner": "max 70 characters: why it matters, plain words, no hype",
  "photos": [
    { "url": "...", "source_page": "...", "author": "...", "licence": "CC BY-SA 4.0",
      "caption": "...", "view": "main | inside | detail", "width": 1280, "verified_shows_place": null }
  ],
  "sources": ["..."],
  "missing": []
}
```
`booking.book_by` = the date to book by for the first day you could go (null when no booking). `uniqueness` 1–5 (5 = can't
do it anywhere else in the world). `verified_shows_place` stays `null` for researchers; only verifiers set it.

The verifier adds per record:
`"verifier": {"photos": "confirmed|corrected|rejected", "location": "...", "price": "...", "status": "...", "notes": "..."}`
and sets each photo's `verified_shows_place` to `true` or `false` (with `"rejected_reason"`).
