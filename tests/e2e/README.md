# End-to-end checks

These are Playwright scripts run after every change. Each opens the local site, puts a known trip into `T`, clicks through it, prints
what it sees, and ends with `no errors`. That line means no page errors happened.

```bash
cd /path/to/Flights && python3 build.py && python3 -m http.server 8765 &
cd tests/e2e && mkdir -p out && for t in fs fl2 fx t3 cc sh it1 it2 td pz wk strip trains mapfar routes sheet split tickets; do echo "== $t"; node $t.js | tail -3; done
```

`pw.js` is Playwright plus one thing: each new browser already answered "Who are you?", which would cover the page. Load it instead of
`playwright` in a new script.

Needs `npm i playwright` (or a global Playwright with Chromium). Screenshots go to `tests/e2e/out/`, which is ignored by git.

| Script | Checks |
|---|---|
| `fs.js` | A flight with stops is one booking: split legs join, sheet pill, Day card, week block, editing, a new flight with stops |
| `fl2.js` | Flight form: add with stops on PC and phone, edit |
| `fx.js` | Delete a flight, strip dates, drag on the timeline |
| `t3.js` | A walk through most of the app: edit a price, comment, drag, nights, add and remove a city, flight, train, vote, to-do, chat, undo, city card |
| `cc.js` | City card: free days, remove a city |
| `sh.js` | Trip sheet |
| `sheet.js` | Trip sheet: the bars, Day / Place / Kind / Person, every kind and its bars add up to its total, orders and filters, free things folded, a limit, pricing one after the other, booking in one tap, an idea put on a day |
| `split.js` | Split: a typed line, every way to split, the bar dragged, comments, delete and bring back, settling and undo, Splitwise's file out and in, the Excel sheet, commas while typing, payments in one line, the same one twice, one expense paid back in parts, dates of something that repeats, someone who left, a deposit and the rest on a place of the plan |
| `tickets.js` | Tickets on two phones against a server inside the script: a pasted confirmation, a PDF, the key link, a wrong key, no signal, a server without the files table; packing, weather, the calendar's alarms |
| `it1.js`, `it2.js` | Itinerary panel open/close, resize, zoom |
| `td.js` | Touch drag on the phone timeline |
| `pz.js` | Pinch zoom; empty-day buttons stay put while scrolling |
| `wk.js` | A place's popup and the Wikipedia pins near it, PC and phone (on the example trip) |
| `strip.js` | Day strip |
| `trains.js` | Train panel: fast and slow groups in words, real stations and prices, edit a placed train in place (uses `trip.js`) |
| `mapfar.js` | Map from afar: no tag, photo stack or pill on another, PC and phone |
| `routes.js` | Explore: the country's Routes page, a route opens on the map |
