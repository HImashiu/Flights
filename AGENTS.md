# AGENTS.md: start here

Notes for any AI agent (Claude, Codex, Cursor…) or developer picking up this repo. Read this first, then
`docs/WORKLOG.md` (what was asked and done, in order) and `docs/design/canvas/README.md` (the design boards).

## What this is

A shared trip planner for three people, Angy (A), Juan (B) and Dani (C), going Bogotá → China → Japan → Bogotá,
**Sun 4 Jul – Mon 19 Jul 2027**.

- Live: https://himashiu.github.io/Flights/ (GitHub Pages, branch `main`, served from the repo root).
- Old first version: https://himashiu.github.io/Flights/classic.html (built from `src/template.html`).
- Shared data: Supabase project `cuiutfjnqqoczwhvteyk`, table `trips`, row id `china-japan-2027` (see `docs/BACKEND.md`,
  `supabase/schema.sql`). Every phone keeps a copy in localStorage (`trip-planner-v2`) and syncs live.
- Why it exists and the product ideas: `docs/PHILOSOPHY.md`.

## Build, run, ship

```bash
python3 build.py                                  # inlines src/app/* into index.html (and src/template.html into classic.html)
python3 -m http.server 8765                       # then open http://localhost:8765/
for f in src/app/*.js; do node --check "$f" || echo BAD $f; done   # one file per call: several at once only checks the first
```

- **Always edit `src/app/*`, never `index.html` directly**: it is generated.
- **Bump `CACHE` in `sw.js`** (`trip-vNN`) on every deploy, or phones keep the old build.
- Commit as `HImashiu <HImashiu@users.noreply.github.com>`. Push to `main` = deploy.
- Tests: `tests/e2e/` (Playwright). See `tests/e2e/README.md`. Run the set after any change; each prints `no errors`.

## Files

| File | What lives there |
|---|---|
| `src/app/shell.html` | Page skeleton |
| `src/app/app.css` | All styles (PC + phone; phone rules under `@media (max-width:760px)`) |
| `src/app/core.js` | Data model, seed trip, `load`/`save`, `change()` (undoable edit + sync), costs (`eachCost`, `inPlan`, `isChosen`), days (`cityStarts`, `cityOnDay`, `dayOfItem`, `placeOnDay`), `mergeTickets()` |
| `src/app/money.js` | The sums of Split, with no screen in them: parts of an expense (`xpParts`: equal, amounts, %, shares, plus or minus, items), balances (`xpNet`, `xpNetCur`), who pays whom (`xpMoves`, `xpPairs`), repeats, a typed line (`xpParse`), Splitwise's spreadsheet in and out (`xpImport`, `xpExport`), a receipt that was read (`xpReceipt`), what a debt is made of (`xpLedger`), what is left to pay back for one expense (`xpOwed`), changing one, the later or all dates of something that repeats (`xpSeries`). `xpAll()` is everything that counts: `T.exp`, its repeats, the plan's items with `paidBy`, and old `T.payments` |
| `src/app/ui.js` | Shared parts: dialogs (`ask`, `sure`, `copyBox`), "Who are you?" on a first visit (`askWho`, kept in `trip-planner-me`), the offline line (`netBar`), photo retries (`imgRetry`), a part that fails draws a note instead of taking the page down (`part`), keyboard access to `data-act` elements (`keyWatch`), focus in and out of the modal |
| `src/app/main.js` | Startup, `render()`, tabs, phone layout, loads `data/*.json` |
| `src/app/map.js`, `mapstyle.js`, `anim.js` | Trip map: land, rail lines, flight/train routes, tags with tails, moving vehicles |
| `src/app/ways.js` | How every path on a map is drawn: a line cleaned and rounded (`wayClean`), what a hop is made of (`wayHop`: walk, trail, car, ride, sight), the ways of a day laid out together so each street is drawn once and two ways on one street get a lane each (`wayLay`, `wayDay` keeps the result per zoom step), their look (`waySvg`), and the bends of the trip's lines (`lineBends`). Used by the trip map, Explore, the city map and the PDF; `tests/ways.test.js` |
| `src/app/city.js` | Street map of a city (OpenStreetMap), walks, rides between stops |
| `src/app/itin.js` | Itinerary: Day / Week / City / Trip views, day strip, timeline (`tX`/`xT`, `ixW`, lanes, drag, pinch zoom), travel-day card |
| `src/app/line.js` | The line along the bottom, the skyline of the Trip view (towers, the city card, carrying a tower to change the order), the opening of a day (`dayHero`), the trip's figures |
| `src/app/routes.js` | Route plans: cities and nights with no dates (`T.routes`), their card in No date yet, the editor in the Route sheet, the dashed route on the map, Put on (`setCityAt`) |
| `src/app/sheet.js` | Trip sheet: the head with the total and the budget (`shHead`), the bars of the days (`shBars`, `dayCosts`: they add up to the total), Day / Place / Person, dragging the bars |
| `src/app/sheetlist.js` | The lists of the trip sheet: the kinds (`shKinds`: they add up to the total) and the page of each one (`sheetKd`), its rows (`shRowsOf`, `lkRow`), orders (`SHO`, `shSort`: day, city, price, name), filters (`SHF`), what is left to price and to book (`sheetLeft`), the price dialog (`priceDlg`). `UI.kd` is the open kind, `UI.kf` its filter, `UI.so` the orders |
| `src/app/panels.js` | Add panels: flight form (`fPts`, `fPlan`, `fsave`, `fEditOpen`), train, stay, place, photos, to-do; `tkCard` ticket card; airport data `AP`, time zones `fTz` |
| `src/app/views.js` | Item editor, Day view stop list, popups, photos |
| `src/app/split.js` | The Split tab: the balance and the lines of who owes whom (`xpHead`, `xpMap`), the list, Totals, Activity, and its panels: an expense (`xpv`, `xp`), a payment (`xps`), settings (`xpset`), Splitwise's file (`xpimp`); receipts (kept small in the trip, 700 KB in all, read on the device) |
| `src/app/wallet.js` | Tickets: booking codes, seats and ticket files, locked on the phone (`tkSeal`, `tkKey`), the key link (`#k=`, `tkSend`, `tkTake`), the files on the phone and in the table `trip_files` (`tkSync`), reading a confirmation or a PDF (`tkParse`, `tkMatch`, `tkFiles`), the panel `PANELS.tix`, one ticket on the whole screen (`tkShow`). See docs/BACKEND.md |
| `src/app/weather.js`, `climate.js` | The weather of a day (`wxDay`): the forecast once it is within 16 days, before that the official averages of 1991-2020 in `CLIM` (made by `tools/climate.py`, do not edit) |
| `src/app/pack.js` | The packing list, worked out from the trip (`packIdeas`); each person's ticks are to-dos with `pk` |
| `src/app/explore.js`, `guide.js` | Explore photo wall and the city guide (data: `data/explore.json`, `data/guide.json`) |
| `src/app/metro.js` | How to get from one stop to the next: `hopPlan` (walk, metro or DiDi: the stop's `go`, else a suggestion), metro routing over each line's stations (`mxRoute`), the hop's choice chips and metro tickets in the day list, and a city's Metro tab in Explore (hours, fares, passes, lines). Data: `data/transit.json` |
| `src/app/pdf.js` | Save PDF, the itinerary as a printed book (A4 landscape, in Spanish): photos (`pdfPics`, `PDFP`), the pages (`pdfCover`, `pdfRoute`, `pdfChapters`, `pdfWeek`, `pdfCityOpen`, `pdfDayPages`), its styles (`pdfCSS`), `pdfMake` (lays the book out, fetches what it asked for, lays it out again) and `itinPdfExport` (print window; a new tab on a phone) |
| `src/app/pdfday.js` | A day of the book: its stops, trains and ways (`pdfDay`), the day's map with its labels and photo cards (`pdfDayMap`), a flight or train day's map (`pdfLegMap`), text measuring (`pdfTW`) |
| `src/app/pdfmap.js` | The street map under each page, drawn from the vector tiles at print size |
| `src/app/share.js` | Share link / file, Supabase live sync (`syncMerge`) |
| `src/app/ref.js` | Train fare tables (China, Japan) and the timetable `TT` (from `tools/rail/timetable.json`): `TT['CDE-XAN']={src,n,first,last,trains:[...]}`, each row `[no, fromStation, dep, toStation, arr, +days, minutes, 'sleeper'\|'slow'\|'', note, priceCNY, seat, slowFlag]`. Japan routes carry `every:1`: a row is a service (Nozomi, Hikari, Kodama) that leaves at the time asked. The train panel (`trainInfo`, `trainRows`, `trainPick` in `panels.js`) names each train in words (High-speed, Bullet, Night express, Regular) and splits Fast trains / Slow trains |
| `src/app/icons.js` | Line icons (`ic(name,size,stroke)`) |
| `data/` | `ap.json` airports, `rail.json` rail tracks (OSM), `explore.json`, `guide.json`, `metro.json` (map's metro lines), `transit.json` (each line's stations in order, with fares and hours) |
| `tools/` | Data builders: `prices.py` (Google Flights via SerpApi, run by a GitHub Action), `rail.py`, `explore.py`, `guide.py` (+ `tools/guide/*.txt`), `tz.py`, `terrain.py`, `climate.py` (usual weather by city), `metro.py` (map's metro lines), `transit.py` (each line's stations in order, for metro hops; hours in `metro_hours.json`, fares in `metro_fares.json`) |
| `fonts/` | Inter (variable, self-hosted, with its licence). `names-ja.woff2`, `names-zh.woff2`: only the characters of the cities' own names (`NAT` in `core.js`); a new city needs the files made again. `fonts/print/`: fixed weights for the PDF, made by `tools/print_fonts.py`; the browser puts a variable font in a PDF as drawings, not as text |
| `404.html`, `og.png` | The page for a wrong address; the picture shown when the link is shared (no trip data in it) |
| `docs/design/` | The design canvases (HTML boards). See its README |

## Data model (`T`, the trip)

- `T.start` `'2027-07-04'`, `T.people` A/B/C, `T.rates` currency → COP, `T.currency` `'COP'`.
- `T.cities[]`: `{id,name,country,lat,lon,nights,color}`. Special ones: `travel:true` (a travel day, e.g. "Bogotá → Paris → Beijing"),
  `open:true` (open days with no city yet), `fixed:true` (first/last). The day of a city comes from the nights of the ones before it
  (`cityStarts()`).
- `T.items[]`: `{id,kind,title,city,day,dOff,t:'HH:MM',dur:min,price,cur,per:'each'|'total',status,who,by,at,votes,comments,photos,grp,alt}`.
  Kinds: `flight`, `train`, `stay`, `place`, `food`, `walk`, `ride`, `idea`, `shop`, `photo`.
  - `grp`/`alt`: options for the same slot (A/B/C rows); `T.choice[grp]` is the picked one.
  - **A flight with stops is ONE item** (since commit `391fa80`): `from`/`to` = first/last airport, `t` = first departure, `dur` = door to
    door, `stops:[{ap,arr,dep,dArr,dDep}]` (local times, day offsets from departure), `fnos:[…]`, one `price`. Older split legs are joined
    by `mergeTickets()` in `core.js` on load and after sync.
- `T.routes` `{id:{n,cs:[{n,co,lat,lon,k}]}}`: route plans, cities in order with `k` nights and no days; a synced setting like `T.plans`
  (day plans). Putting one on the trip turns its cities into `T.cities` entries in the open days and deletes the plan.
- `T.rpits[]`: the stops planned inside a route plan's cities, `{id,rp,cn,dOff,po,…item fields}` (`rp` = plan id, `cn` = city name,
  `dOff` = day in that city or null). A synced list of its own (merged stop by stop) so nothing else counts them; putting the plan on
  the trip turns them into `T.items` on the real days with times, under new ids.
- `T.tix[]`: what a booking says, never in the clear. `{id:'c-'+item,k:'c',i:item,e,l}` is its code, seats and PIN; `{id,k:'f',i:item,e,l}` a
  file's name; `{id:'k-'+person,k:'k',l}` says that this person has the key. `e` is encrypted (`tkVal` reads it), `l` is the lock it belongs
  to and `T.lock={id,by,at}` the one in use. **Never put a booking code anywhere else in `T`**, nor in the activity, the PDF or the calendar
  file: anyone with the page's address can read the trip. Ask `tkOf(itemId)`.
- `T.todos[]` with `pk` are the packing list's ticks (`pack.js`); leave them out wherever to-dos are counted.
- `T.exp[]`: what was paid, merged one by one like items (`expMerge` keeps the comments and the history of both sides).
  - An expense: `{id,k:'exp',ti,v,cur,r,on,cat,pay:{person:amount},mode:'eq|ex|pc|sh|adj|it',w:{person:n},li:[{n,v,w:[people]}],
    xt:{tax,tip,off},rf,item,note,rc:[photo],rep:{e:'d|w|f|m',until},rof,src,cm:[{by,at,x}],log:[{by,at,x}],by,at,del}`. `r` is what one
    unit was worth in COP that day, so an old expense never moves with the rate. `on` is a real date: it is a record of something that
    happened, not part of the plan. `item` ties it to an item of the plan, whose `paidBy` follows it. `rf` = money that came back.
    A deleted one keeps `del:{by,at}` so it can be brought back. `part` = only a part of the price of its item (a deposit): the item is
    `booked` until its parts reach the price, then `paid` (`xpTie`). A date of something that repeats that was changed or deleted on its
    own is an entry with the id `<id>@<date>` and `rof`.
  - A payment: `{id,k:'pay',from,to,v,cur,r,on,how,note,of,by,at}`; `of` is the expense it pays back a part of. `pot` is a person too: the shared pot.
  - `T.split` `{simp,apart,pot,def:{w},board,left:{id:name}}`: fewest payments, currencies apart, the pot, the usual split, the group
    note, the names of people who left the trip while they are still in an expense.
  - What the plan says is paid (`paidBy` on an item) counts by itself, at the price of the moment it was paid: `change()` compares before
    and after (`xpPaidWas`, `xpPaidKeep`) and, when the price, the nights or the people change later, writes `paid:{on,v,cur,r,w}` on the
    item. `paid.on` is a real date for the same reason as `exp.on`. A paid item taken out of the plan becomes an expense (`src:'plan'`).
  - Receipts travel with the live sync but not in a share link (`leaner`).
- `T.todos`, `T.drawings`, `T.notes`, `T.food`, `T.stayRate`, `T.activity`.
- Places (`src/app/places.js`, branch `places/one-record`): the guide is the one catalogue. `tools/places.py` (run by `build.py`)
  merges duplicates into `alias` (old id → kept id, so `GD.P[old]` still works), joins Explore's Wikipedia places (tag `wiki`),
  and gives each place `tg` (where it came from), `uq` (1–5) and `z`, a zone from `zones` (`{id,c,n,ll,r,np}`).
  A saved place is an item with `tier` `must|want|maybe|skip` (none: on a day or voted = must, else want; `tierOf`); a catalogue
  place skipped without being saved is `T.skip[id]` = time (negative: taken back), merged id by id in `share.js`. Must is capped
  at 10 a city. The Places view (the old Ideas board) shows one city's Must and Want by zone, "Sort N new" opens the one-card
  triage, and the Library holds everything else.

Reuse these instead of writing new ones: `change(fn,{text})`, `newItem`, `placeOnDay`, `dayOfItem`, `cityStarts`, `cityOnDay`, `eachCost`,
`groupItems`, `altsOf`, `fmtN`/`fmtK`, `fmtDay`, `toMin`/`toHHMM`, `durTxt`, `fTz(code,day)`, `apCity`, `fPlan`, `tkCard`, `toast`, `ic`.

## The owner's rules (they have said these many times)

- **Reuse the existing UI elements and graphic language.** Ticket cards for flights and trains, pills, the day strip, the city colours.
  Don't start new looks from zero.
- **No AI look:** no grey explanatory subtitles, no emojis, no dashed boxes, no floating elements, no filler text.
- **Phone must match PC**, only smaller. No visible scrollbars.
- Smooth: drags and pinch zoom must not jitter. Polish small details (alignment, contrast, spacing).
- The Explore guide never adds things to the trip by itself.
- They want it finished and live: implement, test, push. Don't ask for permission on routine choices.

## Secrets and privacy

- The SerpApi key lives only in the GitHub repo secret `SERPAPI_KEY`. Never write a key into the repo, a commit or a log.
- Don't put anyone's email or personal details in the repo or in requests to outside services.
- Do not touch other Supabase projects in the same account (e.g. the unrelated "ddes-panel").

## Open work

1. Phone city planner (canvas board City-1-Hours-phone): not built. The phone keeps the hour timeline for a city,
   as asked on 13 Dec; build the board only if the group still wants it.
2. Guide: 63 places still have no photo and 282 no checked price (most food, bars and shops; several China prices
   depend on the date). Add lines to `tools/guide/prices.txt` and `tools/guide/closed.txt`, then
   `python3 tools/guide_extras.py` and `python3 build.py`. The Mount Fuji trail fee is the 2026 figure.
3. Access: anyone who has the page's address can read and change the shared trip (public key, open row policy), except the tickets,
   which need the key. Closing it needs
   sign-in or a secret in the link, which is the owner's decision. `robots: noindex` only keeps it out of search engines.
4. The app stays this family's trip until the owner says otherwise (28 Dec: "Make it usable by everyone when I tell you, for now keep it
   like that"). No sign-up, no other trips, no first page for strangers, and it opens as it always did.
