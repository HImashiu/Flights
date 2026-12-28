# Work log

What the owner asked for and what was built, in order. Built with Claude Code between 11 and 13 Dec 2026, in one long session.
Quotes are the owner's words, shortened. Hashes are commits on `main`: run `git show <hash>` for the diff.
Times are UTC.

## 1. A flight map (11 Dec, 00:13–03:00)

**Asked.**
- "Too many flights to keep count of… other apps are way too cluttered. Just set destination, date, flight, price."
  Reference: myflightroutes.com.
- Then: put it on GitHub, plan the UI on a canvas, use solid lines instead of dotted.
- "Remove the upper text header", "can't add trains", "look for live flights, the best free option".
- "Use real track routes", "load the prices yourself", "the flight will be in July", "check LifeMiles".
- "Show if an option is a round trip", "only the price tag over the flight trail".
- "Top 5 cities in China for stations and their price permutations".
- "Stops added in a tidy way", "time zones aren't considered".
- "Convert yuan to COP", "add commas automatically".
- "Cheap train options", "approximate ETAs", "hover to see the route".
- Price-tag styling: white, rounded gap in the line, soft grey.
- A new map look like a reference image.

**Built.**
- 2183d6b: first page.
- fc94444, 1fbbaa9, e3c1199, 982aa0f: map with Chinese cities and stations, zoom levels, canvas drawing for speed.
- 662b91d, de64199, a86774b: real high-speed rail tracks from OpenStreetMap (`tools/rail.py`, GitHub Action).
- 7f8821f, 2feb399: Google Flights prices via SerpApi (`tools/prices.py`, Action, key in the `SERPAPI_KEY` secret).
- d91ae5e: Via Madrid + LifeMiles option.
- 939ae9d: return flights and round-trip badge.
- 02f6a06: five China cities with fares for every pair.
- bbf22fd, 6af7f01: flight creator with stops, layovers, time zones, automatic +1/+2 days, drag to reorder stops.
- ed5d7e2: stays; Japan fare matrix.
- c174734, 25bec7e: commas while typing.
- e63e8a9: cheapest trains (overnight in China, buses and local trains in Japan) with ETAs.
- 215039c: hover a fare to see its route.
- e6c6473, e0e4dec, 1415cfd: price tags sit in a rounded gap on the line.
- ace8eb5, 60703ca: terrain map restyle.

## 2. Version 2: a full planner (11 Dec, 05:30–07:34)

**Asked.** "I'm planning it with 2 other people… we can't plan what we'll be doing over there, no info or photos, the map isn't detailed or
satellite." Then: revise the canvas, polish the details and sub-elements, find better UI references on Google, and "everything".
Overnight: "give me a final product, I approve everything", "check every canvas page against the project and fix differences".

**Built.**
- The philosophy doc (`docs/PHILOSOPHY.md`).
- The big design canvas (`docs/design/canvas/`).
- 5661e83: new planner with map, itinerary editing, trip sheet, city maps and sharing.
- 7394202, d350952, 04d3c23: small fixes.

## 3. Matching the canvas, live sync (11 Dec, 12:41–15:44)

**Asked.**
- "New Supabase project" ("use trip project").
- "Unusable, look at how badly it's organised, look at inspo."
- "Do the street detail on zoom."
- "It's impossible for you to make something that doesn't look like AI… look for references."
- The top date selection "feels boring".
- "Apply the references to the map pins and sheet, on canvas first."
- "I still want the row version of the itinerary."
- "The map quality is pretty bad."
- Off-screen pins at the screen edge, like Life360.

**Built.**
- c68e648, 0fe493d, 273130f, 12a4718, 304ea83, a5dece1: every panel matched to its canvas board (map tools, flight, DiDi, ticket cards,
  photos, stay, people, talk, to-dos, budgets, places).
- 1cf0cca: live sync on Supabase.
- 153dc3a, 4a51c03, aab7f4a, c417a7f, 499c526, 2fd319d, 4ad1e38: phone layout and Today (after Wanderlog and TripIt), motion.
- 1ad97c2, f9f388c, 0270df6: street tiles from OpenStreetMap when zoomed in; pins keep their place.
- 3e1a021: date picker as day tiles in the city's colour.
- 192274a: teardrop pins with numbered stops.
- 8d0c777: phone sheet matches desktop.

## 4. Phone, and the Mini Metro / Mini Motorways map (11 Dec, 16:11–22:56)

**Asked.**
- "Build the canvas on phone", "still not looking like the canvas".
- "You are not using the UI elements we have for flights and trains."
- "The colours are not it", "no animation when the itinerary goes up".
- "Simple lines, as if it were a motion graphic, a plane following the line."
- "A mix of the two" map styles: China and Japan drawn procedurally and joined metro-style. "The best one by far."
- "Keep the metro carriages minimalistic."
- "White border on the planes", "better cut-outs".
- "The plan must work at any zoom with real streets and blocks."
- "Put it in the app."
- "Tags avoid everything", "tags connect to their origin", "seamless bubble-tail joint".
- "Streets that float", "walk paths over buildings", "where's the path finding".

**Built.**
- d96ddfd, 770c015, 0373d7f, 6ccce2f, 2a51b13, 6af92c1: phone itinerary as rows, tickets for every item, Flighty-style trip map,
  sliding sheets.
- 750677e, cbcd905, 5b9eb88: flat vector vehicles, real OSM streets in a Mini Motorways style, Mini Metro lines and carriages
  (style studies: `docs/design/canvas/GameOpt_*.dc.html`).
- 632495d, 0088717, 1c0a3b7, b95866e, 1a6036f: tags avoid everything, speech-bubble tails drawn as one shape.
- 499059b, 3d8e04a: walks routed on streets, edge tabs, cleaner bridges, road tiles at any zoom.

## 5. Trip sheet, day strip, performance (11 Dec, 22:49 – 12 Dec, 01:41)

**Asked.**
- "Look for references for the layout and UI sub-elements."
- "Phone should only differ in size from PC; the PC selector lacks contrast."
- "Two fingers to scale it", "polish it, really do it".
- "Polish the timeline bars under each city", "lines way too thick", "needs lots of polishing".
- "Make things smaller when afar."
- "Fix performance on everything."

**Built.**
- 7160d39: trip sheet in the canvas look.
- 0b9ce33 → 4abdcc0: phone trip chart with drag and day strip.
- 58ebcfb, 0d7620a: pinch the day strip.
- 06e8fae → b33edc5: about ten polish rounds on the day strip and its selector.
- 2c816a3: map drawn smaller when far out.
- caf7247: live exchange rates; much faster loading and drawing.

## 6. Explore, plan from zero (12 Dec, 01:49–06:36)

**Asked.**
- "An attraction looker with photos, like Pinterest… top attractions in each country."
- "When adding it's very hard to choose because it's not smooth."
- "You didn't remove the cities. Remove everything. Let us plan the trip from zero, and make it easy to set a city on a day."
- "Not seeing the path of the flight, nor the plane-ticket UI."
- "Can't see the map."

**Built.**
- 63414b9, cad50f1, 539f769, 900672e: Explore photo wall (458 places) as a sheet over the map with photo pins.
- 992bac7, c87604c, 8c94749: open days; tap a day to choose its city and nights.
- d4619d0, b3c5d1f, 08a75ee, e09cd13: way-in flight drawn, Flights panel as tickets, map visible behind the itinerary on PC.
- c55ca08: Explore becomes a city guide with ideal days, places, food, stays and routes (`tools/guide.py`).

## 7. Long fix list (12 Dec, 05:38–17:47)

**Asked.**
- Map lines drift when panning far out; the plane fades oddly on arrival.
- Item details open below the screen.
- "Where do the ideas I saved go."
- "When clicking nothing opens."
- "Can't add, too cluttered, no photos."
- Phone trip-sheet layout options: "Neither of the 3. We have lots of UI elements you can reuse… there's a defined graphic language."
- "Make it easier to remove a city and add stops to a flight."

**Built.**
- 0de9435: one bar to resize and close; trip dates.
- 85660ad: clicking an item shows it on the map.
- 140b814: ideas board.
- 47c4703: Table view.
- 868bbc7, 44a4d84: a place opens as photos and what to do.
- 5d1bf49, dc1c85a: add a place with a one-tap + on photo results.
- 3eaa7e6: trip sheet by city and day (the layout picked from `SheetLayouts`/`SheetReuse` boards), classic flight form with stops,
  city card.

## 8. Flights and timeline polish (12 Dec, 17:57–20:00)

**Asked, then built:**
- "Can't delete a flight. The editor doesn't look like when you create it. Dates on the timeline and the side don't match. Dragging is
  buggy." → 2239a65: edit flights in the same form with Delete; strip dates match; smooth drag that snaps to rows and 15 minutes.
- "Timeline lanes are buggy… the header takes too much space." "Still can't remove a city." "Today is the same as the plan on days."
  → 6598b09: travel-day card to remove stops, one lane for back-to-back items, compact sheet header, no Today tab on phone.
- "Scale it with two fingers. The empty-day buttons jitter when moving the timeline." "Polish" the city bars.
  → 0c143e4: pinch zoom, sticky empty-day buttons, slimmer bars.
- "It's dividing the flight-with-stops price." "I can't zoom out to see the whole day."
  → 8a69a53: one ticket price, zoom out to the whole day, focus kept.
- "Stop treating flights with stops as different bookings." "It's not 1M. It's still divided."
  → 391fa80: a flight with stops is ONE item (`stops`, `fnos`, one price). `mergeTickets()` joins old split legs. Sheet pill
  "via Paris"; Day card "1 stop · Paris" with layover pills; stop ticks in the week timeline; map route through the stops.

## 9. Handover (13 Dec)

**Asked.** "Put the canvas and the work done on the repo, so it's searchable for another AI."
**Built.** `AGENTS.md`, `CLAUDE.md`, this log, `docs/PHILOSOPHY.md`, `docs/design/` (both canvases), `tests/e2e/`.

## Audit, discovery and planning helpers (13 Dec, branch `audit/sync-tokens-anytime`)

**Asked.** An audit; 10 two-hour ideas; 20 discovery ideas, "everything" built to a quality bar; 20 small animations;
then "check every single one… professional and launchable… I want to wake up with the whole app."
**Built.**
- Sync stamps per item and setting, design tokens, Anytime budget rule, Realtime nudge (audit).
- 20 animations on existing parts (`anim.js`, motion tokens, reduced motion).
- Explore discovery (`disc.js`): summer cover photos and "Use as cover", Locals love it, Rising, lenses and architect,
  New for you, Second look, What we're missing, For you, crowd estimate, prices, videos.
- Capture (`inbox.js`): Inbox scope, pasted or shared links (Android share target), guest tips (`?guest=Name`),
  What's this (photo to name, needs the AI key), video reader (`tools/gems.py`, `gems.yml`).
- Planning helpers (`extras.js`): day check, On your way, July weather, jet lag, decide-by dates, booking calendar,
  private spending limit, driver card, who is here now. Compact flight comparison in the Flights panel.

## Design audit of 13 Dec, points 0–12 (13 Dec, branch `audit/sync-tokens-anytime`)

**Asked.** Fix the audit in `docs/design/audit-2026-12-13.md` one point at a time, one commit each; points 6 (Trip sheet
by place) and 12 (desktop header, with the compact Where / When / Who bar) had to land.
**Built.** 03ce712 (0), ce5b44c (1), c9e64df (2), 360512e (3), 611611e (4), 5f5ffac (5), 2ce70b4 (6), 78b75d1 (7),
70b8cb6 (8), 3772bca (9), a7157ce (10), 93eb079 (11), d240d59 (12).

**Held back, and why.**
- Point 0, the type scale and radii: the audit's six text styles and four radii were not forced through. Moving every
  `--fs-*` and `--r-*` use onto six and four values touches hundreds of rules on every screen at once, so it needs its
  own pass with before / after boards. Done instead: contrast (faint to muted for words, darker orange), 44 px touch
  areas, the day strip at 10 px. The dead strip layers v3–v5 in `app.css` are still there for the same reason.
- Point 3: the desktop Trip shape keeps its night stepper on open days; only the Plan row changed.
- Point 4: an Inbox link card keeps its delete button, since it has no inside view to delete from.
- Point 5: a flight's stop can read "via CDG" when the airport is not in the city list (`apCity` falls back to the code).
- Point 12, eight tools to four: with route, area, text and note in one menu, five buttons would remain, so the Draw
  menu also holds drawing by hand. The four are select, drop a place, Draw and photos.
- Point 12, Today: the desktop Today panel (`UI.todayDesk`) has no button now. The code stays; the phone has the Day view.
- Under 1000 px wide, the desktop bar drops its subtitle and the Share button (the avatars still open Share).
- Already true before this pass: 1e (The best of Beijing), "fixed" muted (by point 0), Explore stays reading
  "5–7 Jul · 2 nights" (by point 1).

## Route bar and day planner on desktop (13 Dec, branch `audit/sync-tokens-anytime`)

Built from the canvas boards City-4-Day-planner-desktop and its move board.
- The sheet is called Route (title, the closed pill, the close button). Under the title: cities, nights and dates;
  the Week view keeps its colour key.
- Desktop: the day strip becomes the route bar (`nightsBar` in `itin.js`). There is a column for each day; each
  city spans its nights with its photo, a flight is a plane block and open days are a dashed "N days free". The dates
  sit under their own columns: the open city's in ink, the open day circled.
  - The gap between two cities is the handle. It draws nothing at rest and shows a thin line when pointed at.
    It reuses the phone strip's knob drag (`data-drag="rknob"`), which can now also move a night to or from the open days.
  - Clicking a city shows its first day; clicking it again opens the city.
- Desktop Day, Timeline: the stops sit on one hour line (`dayTrack`, 72 px an hour). The icon and time are on top,
  the cards are as wide as the stop lasts, and the hours run along the bottom.
  - Between two stops: the walk or ride, then a dashed slot for the free time. The slot opens the + menu on that day
    with the time typed in. Stops that overlap share the card band in lanes.
  - Moving and stretching: drag the icon along the line to change the time (5-minute steps). Drop it on a date in the
    route bar to change the day. Drag a card's edge to change the start or how long it takes. Arrow keys move a
    focused icon by 15 minutes.
  - Pointing at a stop, or selecting it, shows small arrows beside the icon; a card's edge shows a thin line when
    pointed at. Each drag is one `change()`, so it can be undone.
  - Stops with no time show as chips under the line; drag one onto the line to give it a time.
- Phone: unchanged apart from the name. The phone city planner from the canvas is not built yet.

## Route plans: cities and nights now, the dates later (13 Dec, branch `audit/sync-tokens-anytime`)

Built from the canvas boards Route plan (round 2, option A) and Route editor (option 3, the nights bar), in `routes.js`.
- No date yet shows each route plan as a card beside the day plans: city photos, name, "3 cities · 6 nights", the
  nights as coloured bars and "No dates yet". "New route plan" sits next to "New day plan".
- Opening a plan turns the Route sheet into its editor. The header holds the name (editable), "6 of 12 open days" with
  a bar, and Done.
  - The nights bar is the route bar's own segments laid over the open days, a column a night, with the dates under it.
  - The plan sits where it would land, with the open days before and after shown dashed.
  - Drag the edge after a city to give a night to the next city, or to the free days after the last.
  - The train time between two cities sits under their edge.
  - The city you tap opens below: its dates, the train from the city before (time and fare), earlier and later,
    a nights stepper, and take out.
  - Add next suggests the four nearest cities with a photo, with the train time, "Next to …" or the distance.
    Under that, a search adds any city in the list.
- Put it on the trip: day pills for every start day where the whole plan fits in the open days, and one button,
  "Put on Fri 9 – Sat 17 Jul". It fills the open days city by city with `setCityAt`, deletes the plan, and Undo brings
  both back. When it doesn't fit, a line says by how much.
- The map draws the plan while it is open: a dashed line from the city it leaves (Beijing) through a photo pin per city
  with its nights. The other photo pins hide, and the map frames the plan in the band above the sheet.
- Phone: the same editor in the sheet, with the bar standing up (a night is a row, drag the line between two cities)
  and suggestions that scroll sideways.
- Not built from the boards: dragging the card onto the days (option A's other gesture). The start-day pills do the same job.

## Day planner gaps, the second design audit, and the server functions (13 Dec, branch `audit/sync-tokens-anytime`)

**Asked.** "Don't like the look of this. Plus the photo less boxes" (the dashed "+ 45 min free" box); "do the audit
again, from layout, ui and ux perspective"; "Yeah implement everything"; "You have access to supabase. And do
everything pending".

**Built.**
- d87e7af: the gap between two stops is quiet words ("1 h 25 m free +"), a train or flight with no photo shows its
  ticket, anything else a card of words.
- 9f78aeb: Audit 2. One search field and Map · Explore · Photos in the top bar; the map frames the open day and its
  tags stay readable zoomed out; the date said once, the weather on arrival, the jet lag on its first day; one switch
  in the Route header, a list button for Minutes; the route bar filters Week by city; Ideas keep the route bar, the
  paste bar on top and the place's photo; Photos with none is one line; Explore's cities are a menu on the city
  name, its line folds, its filters are one button; + has Route plan and reads "Tue 6"; a stay is one line; the
  phone shows the trip name, 44 px days and a 120 px photo.
- After 9f78aeb: Week on desktop is seven day columns, each day's stops from the top in time order; Trip is a table
  under the route bar (the route bar is the trip's shape, so the second set of bars went); map tags read
  "Beijing 5–7 Jul"; six text sizes (11, 12, 13, 15, 20, 28); the Explore filter stays in reach on the phone.
- The `unfurl` and `whatsthis` Edge Functions are deployed to the trip's Supabase project (no JWT check; the origin
  list and the rate limit guard them). Link cards work. "What's this?" answers "needs the AI key" until
  `ANTHROPIC_API_KEY` is added under Edge Functions → Secrets.

## Decisions to keep

- One item per flight booking, stops inside it.
- Phone default tab is Plan; there is no Today tab on phone (Day view covers it).
- Timeline lanes follow the drawn width (88 px per hour × zoom); back-to-back items share a lane.
- Open days (`open:true` city) instead of an empty trip; travel days (`travel:true`) carry the flight's route name.
- Map style: procedural land + real OSM streets (Mini Motorways), trip lines like Mini Metro, tags with tails that avoid everything.
- Costs in COP with live rates and a manual override; `per:'each'` prices are per person.

## Map drift, ferries, rides, guide photos and prices (13 Dec)

- The map camera stops at the world's edge as MapLibre does, so the trip lines no longer slide off the base map
  while panning zoomed out; lines drawn side by side meet again over their last 24 px, so every line and the
  plane end on their station. A camera at NaN keeps its last good spot.
- Ferries and river boats: pointing at the route draws its way over the water in sea blue with a boat and
  "About 46 h by ferry"; route lines on the map answer the pointer and open their card.
- Rides panel: Walk, Metro and DiDi (Taxi in Japan) side by side, each with its time and price; Japan in yen.
- The phone Week is the hour timeline again (the day list from audit 2 was taken back).
- A route plan's card can be dragged from No date yet onto a day; a day without room says where it fits.
- Guide: 57 more photos from Openverse (openly licensed, credited; 4 wrong ones dropped by eye), 349 of 412
  places now have one. 130 prices read on their source page (`tools/guide/prices.txt`), shown with their note
  and source; Hong Kong and Macau dollars convert to pesos. Three places closed in July 2027 say so
  (`tools/guide/closed.txt`). `tools/guide_extras.py` adds all of it to `src/guide.json`.

## Route plans: dates last, and what to do in each city (13 Dec)

- A route plan no longer asks for dates: it says "No dates yet" with a Pick dates button; the calendar and the
  dates on its cities show only once you choose to pick them (or you drag its card onto a day).
- Each city of a route plan has its own days (Day 1, Day 2 … Any day) with stops, times and the time between
  them, from the guide's best, the ideas already saved in that city, or typed in. The stops live in `T.rpits`
  (synced item by item, like items; `rp` = plan, `cn` = city name, `dOff` = day in that city) so the trip's days,
  map and money ignore them until the plan is placed. Putting the plan on the trip turns them into items on the
  real days, with times; deleting the plan or taking a city out asks first, then removes its stops.
- Tests: three more in `tests/sync.test.js` (two phones planning the same city, moving a stop, placing the plan).

## Trains in words, a clear map from afar, Routes in Explore (15 Dec)

- Trains: real Dec 2026 timetables (travelchinaguide.com) for Chengdu–Xi'an, Xi'an–Beijing, Shenzhen–Zhangjiajie,
  Zhangjiajie–Chongqing and the slow trains of Chongqing–Chengdu, both ways, with each train's stations, seat and
  price; Tokyo–Osaka as Nozomi / Hikari / Kodama with yen fares. The Add a train panel is one list: Fast trains /
  Slow trains, each row says what the train is in words, its stations, time, seat and price in pesos. A placed train
  opens the same panel to change the train in place (same id); a Day card without a train number says
  "Choose the train". Tests: `tests/e2e/trains.js` (with the trip's shape in `tests/e2e/trip.js`).
- Map from afar: lines keep the metro bends (straight runs, 45° turns) at every zoom, with a tight corner (half the
  old radius, scaled with zoom, at most a quarter of each side) so they never read as curves; a date tag or photo
  stack with no room is left out instead of drawn on top of another; the arrival airport's dot, tag and "Way into"
  pill only show once the airport stands apart from its city. The way home that starts at another city's airport
  (Beijing) starts at a dot. Test: `tests/e2e/mapfar.js` (no overlaps at three zooms, PC and phone).
- Explore: a Routes chip beside Top cities opens every route of the country (the slow scenic ways with their stops);
  a city's "Getting here" tab is now "Routes". Test: `tests/e2e/routes.js`.

## Walk, metro or DiDi on every hop (15 Dec)

- Asked: "Allow planning how to get between places. So I can put DiDis and metros on the plan", "Day plans still
  going over unrealistic paths"; then "the metro doesn't need its own tab … it should be addable as a transport
  like DiDi"; "use the day itinerary UI".
- Each hop between two stops of a day says how the group gets there: walk under about 2 km, the metro when a line
  runs between them, else DiDi (a taxi in Japan). A tap on the hop opens Walk / Metro / DiDi chips with their
  minutes; the choice is the next stop's `go`, set through `change()`, so it syncs. A metro hop opens as the app's
  ticket cards, one per train: stations in English and as on the signs, the times, the line, which way it goes,
  the stops on the way and the fare. Gaps, "Make room" and the Explore day plans use the same minutes.
- The map draws a metro hop station to station in the line's colour, with a dotted walk at each end.
- A city's metro facts are a Metro tab of the city page in Explore: first and last trains, fares, passes, paying,
  and its lines (the ones the plan uses first, each opens to its stations).
- Data: `tools/transit.py` reads each line's stations in order from OpenStreetMap route relations for Tokyo, Osaka,
  Kyoto, Shanghai, Shenzhen, Chongqing, Chengdu, Xi'an and Beijing; hours from travel guides
  (`tools/metro_hours.json`), fares by distance (`tools/metro_fares.json`). Ride times are estimates (36 km/h, half
  a minute a stop, 4 min to change, half the headway waiting). Test: `tests/metro.test.js`.
- City photo cards in the route bar lost their coloured bottom strip.

## Explore opens on Best; the way between stops on the desktop day (15 Dec)

- Asked: "The problem is not the amount. It's how they are shown"; "I don't know how to add a metro or DiDi".
- Each city page in Explore opens on a Best tab: short ranked lists (Must see, Where to eat, After dark, Walks,
  Hidden gems, Shopping, Where to stay, Ready-made days), five rows each at most, numbered, in the day plan's own
  row (photo with the save button, name, why, kind · area · price). "See all N" opens the full tab. The map shows
  just those places. Hand-picked places rank before the wider sweep; restaurants, walks, stores and hotels by rank.
- Desktop day track: the way between two stops is a button in the gap; it opens the app's choice list (the same
  card as every list in the app) with Walk, Metro (its lines and fare) and DiDi, each with its minutes.

## A pasted stay goes to its own city; map fixes (15 Dec)
- Stays: the hotel's address (or name) says which trip city it belongs to, and the form switches to that city. A hotel in a place
  not on the route (e.g. Shangri-La) says so and asks which city it is for; Add waits until one is picked. A "For" choice is always there.
- Map: a hovered photo grows away from the tool column and the sheet, and a fanned stack slides over, so its card is never cut off.
- Explore day plans draw each hop the way it is travelled (`hopSvg` in metro.js): metro along the line, walks and DiDi along the streets.
- The Shanghai → Shenzhen line "gap" was checked again: the train line is now continuous.

## Prices in their own money; the day map as a directions view (15 Dec)
- A place's price chip says what was saved, in its own money, then pesos: "577 yuan each · 302,878 COP" (it showed the peso
  figure next to a yen sign, so the park read as 300,842 yuan). `pvPrice` in views.js.
- With a day's route on the map, the city's whole metro network fades and loses its station dots (`metroQuiet` in map.js); the day's
  rides stay in their line colours, with a ring at each station where you get on or off and its name beside it. A ride's pill names its line.
- Day route, second pass: the rest of the network is hidden (not faded) while a day's route is up; rides are drawn bolder with a soft
  dark edge, pale grey lines (Hibiya's silver) deepened by `lineInk`; each ride carries a badge with its line and minutes ("Ginza · 5 min"),
  allowed on its own line (route samples are marked `.rt`, `freeOn` ignores them) or just beside a short one; a station that a stop of the
  day already names (Akihabara) gets no second label.
- Day route, transit-map pass (16 Dec): rides are a 6 px band in the line's colour on a white edge with a soft shadow; walks are
  round slate dots ringed in white; a taxi is a plain band in the day's colour. Each ride carries a badge with the line's own
  letter or number in its colour (G, H, 2…; dark text on pale lines) and its minutes; walks to and from stations carry theirs.
  Station names sit in small pills beside white rings. Under a route the base map's street outlines and railways soften
  (`metroQuiet`). A newly opened day draws its rides in (`.droute.rin`, start time kept in `MAP.rt0` so redraws carry on).

## Overnight: search that finds places, editors' lists, prices that travel (16 Dec)
- Asked: "Searching for a place is hard right now. Make search fast and forgiving… Adding a found place to a day should take one tap."
- The header search (`src/app/find.js`) now finds every place in the guide as well as what is in the trip: by name with typos
  (one letter off, two in long words), by local name or a Chinese/Japanese dish word (拉面, 小笼包, 火锅, ラーメン), by kind or dish
  ("ramen", "rooftop bar", "night market", "hotpot chongqing") and by area. The trip's own cities rank first, the editors' picks
  next, places near the day's stops get a lift. With nothing typed it shows the best places within ~1 km of the day's stops.
  Each row has one round add button: onto the day in view at the place's own time of day (a bar from 20:30, lunch from 13:00, the
  first free slot from then), or into its city's ideas. A row opens the place in Explore. Typing redraws only the results.
- A place saved from the guide brings its price, currency and "each" into the trip (`gItem`), so the sheet counts it at once.
- build.py merges `tools/guide/curate/<city>.json`: per trip city a ranked editors' list (must see, eat, night, gems, shop), each
  with why, best time, how long, a price with the page it was read on and the date, a booking note and a social-media note; the
  sweep's filler is marked `dm` and leaves the lists (search still finds it). Editors' picks lead every list and the Best tab.
- Map pins, Apple Maps style: a saved place without a photo is a round pin filled in its kind's colour with a white glyph and ring
  (was a white disc with a coloured glyph); its label has no box, the name in the kind's colour on a white halo, as map labels are;
  pins grow a little on hover and press in on tap. While a day's route is up, everything not on that day steps back: photo stacks,
  pins and the Wikipedia sights fade and lose their labels (a dimmed pin shrinks to a dot), and come back on hover.
- Explore: a viewpoint inside a park whose pass covers it (Tianzi Mountain, Golden Whip Stream…) shows "In its park's ticket, ¥239"
  and is not counted again when saved (`pinc`).
- The editors' lists are in for all nine trip cities (tools/guide/curate/*.json, researched from official sites, Michelin,
  Time Out, japan-guide, travelchinaguide, chinahighlights, Trip.com and recent guides; no Instagram or TikTok pages):
  15 must-sees, 12 places to eat (at least four cheap), 6 for the night, 6 lesser-known and 4 for shopping per city, each
  with why, best time, how long, price, page and date. Filler leaves the lists: Beijing 201, Chongqing 164, Shanghai 105,
  Chengdu 78, Shenzhen 61, Xi'an 60, Osaka·Kyoto 49, Tokyo 32, Zhangjiajie 26 (still found by search).
- Best rows show the price read on a page ("¥40", "¥186 a person", "Free") and say "Cheap / Mid-price / Pricey" where only
  a level is known (a lone "¥" read as a broken price). A place card shows its name in Chinese or Japanese when known.
- Phone: the header had no way to search (the pill is desktop only); a round search button now sits with the others, and
  Install became icon-only so the trip's name keeps its room.
- Place card: "Book ahead" (how far ahead, where, with the official page) and "Popular online" now read as lines under the
  description, like "Order" and "Do" (they were a box and a three-line tag); no "Book ahead" when booking is not needed.
  The editors' notes on where a pin sits ("Coordinates are the hotel") no longer show in the description; price notes start
  with a capital; the card's buttons wrap on a phone instead of running off the edge ("Maps" was cut).
- Sheet, "to price": when the guide has a price for some of them (the guide place the item came from, or the same name within
  5 km), a row lists each with its price and what it covers and fills them all in one tap, in their own money, "each", through
  `change()` (undoable). A night ticket is not offered for a daytime visit; hotels, flights and trains are left alone.
  On the live trip that is 9 of the 17 (Tokyo Tower ¥1,200, Nanxiang ¥20, and seven free places).
- Trip settings → Calendar → "The plan": every planned stop as a calendar event at its local time (floating, so 09:00 in Tokyo
  reads 09:00 there), with its city, coordinates, note, price each and link; a flight ends at the local time it lands. Each
  event keeps the item's id, so importing again after changes updates the stops instead of doubling them (TripIt-style).
- Trip settings on the phone: "Typical stay a night, each" squeezed ten cities into one row ("Chin", "Japa"); it now wraps
  into two even columns (`.frow.fwrap`).
- Day check: a stop planned on a weekday it is closed is flagged with that weekday ("Nijo Castle is closed on Tuesdays"), read
  from the editors' notes (15 places name their closing days: Sushi Dai Sundays, Imperial Palace East Gardens Mondays and
  Fridays, Shanghai Railway Museum Sundays and Mondays…) as well as the old Monday guess for museums. Items saved without a link
  to the guide are matched by name within 5 km (`gPlaceOf`), the same match the price fill uses.
- Editors' lists as a report: `tools/guide/curate_report.py [old guide.json]` writes `docs/overnight/places.md`, per city
  the places added, the editor's picks by list, the places removed with the reason, prices corrected (old → new, what the new
  one covers, source), the picks still without a price, and walk-in streets and markets apart (no ticket, so not "missing").
- Build: the editors' notes on where a pin sits are also stripped from price notes ("…; coordinates are the Donghuamen branch").
- To-dos, "Tickets · sale dates": every planned stop whose guide entry says tickets must be bought ahead gets a to-do, dated
  the day the sale opens when the editors' note says so ("exactly 7 days ahead at 20:00" → Forbidden City opens 30 Jun for
  7 Jul; "up to 14 days ahead"; "3-5 days ahead" → the earliest; "2-4 weeks" → 28 days; Ghibli's "the 10th for the following
  month"), with the sale hour, and undated otherwise. Notes that say booking is not needed are skipped. Ticking it marks the stop
  booked, like the trains; the calendar file picks them up too (`gBookBy`, `bookTodos`).
- Day, "Shortest order −N km": the sights between two fixed points of a day (meals, trains, flights, the hotel, and anything
  from 17:00, which is chosen for the hour) are tried in every order (up to 7) and the shortest wins; each keeps the slot times
  the day already had, no earlier than the stop before ends plus the way there. Shown only when it saves at least 1 km and a
  fifth of the way; one tap, undoable (`dayOrder`, `dayReorder`). Test: Senso-ji, Meiji Jingu, Ueno, Shibuya → 26.1 km becomes
  11.8. It sits on one wrapping row with "Make room to get between stops" (`.dtools`).
- Phone: the travel line before a train or flight ran off the screen ("…Toei Ōedo Li"); it now wraps like the others.
- Search: a near miss only counts when the words as typed find fewer than three places ("ramen" no longer lists Famen Temple
  or a hostel called Rumeng); a typo is checked against the whole word as well as its start ("pnda" finds the panda bases, not
  Andaz); hotels rank lower unless the search asks for a hotel ("forbiden city": the palace, then the concert hall, then hotels).
- Talk: "shared an Instagram link" (was "a Instagram"), older lines included; reading a shared link that gives no title no
  longer adds an empty "read the link" line to the feed (there were 15 of them).
- Prices, second pass: two research passes over the 37 editor's picks still without a price (official pages, Japan Guide,
  travelchinaguide, SmartShanghai, That's Shanghai, Michelin; no guesses). 15 found and added as price-only entries (Daci Temple
  ¥30 since 2026, older blogs say free; Zhihua Temple ¥20; Sichuan opera ¥148 cheapest seat; Heming tea ¥20 a pot; Defachang
  ¥100 the dumpling dinner; Fu 1088 ¥400 minimum spend; Yong Fu ¥800, possibly dated; Minoo Falls, Jiankou, Weiyang Palace,
  Chengdu Museum, Kuixing Building and Eling Park free). Uobei's ¥105 is per plate and would read "a person", so it was not
  used. 22 stay blank, mostly restaurants whose pages give only a price tier; `docs/overnight/places.md` lists them. Price
  entries now carry their city, so the Osaka·Kyoto one is merged too.
- Ideas, "Shared with the trip": a shared link with no picture showed a tall empty grey box (on the phone a rule for photo
  cards made it 16:8, so 20 links filled 20 screens). It is now a slim "Open on TikTok" bar that opens the link; about three
  cards fit on a phone screen instead of one.
- Day, "Send this day": beside "Clear this day", the day as plain text for the group chat (each stop's time, name, length, its
  price where it is paid, a Google Maps link), through the phone's share sheet, or copied on a computer (with the old
  select-and-copy as a fallback where the clipboard is refused). The copy toast no longer offers Undo: nothing changed.
- Day timeline: a stop with no price said "free" (Tokyo Tower, Akihabara). It now says "no price yet"; "free" only when the
  price is 0.
- Day timeline, train ticket on a phone: "Choose the t…" and "Shinkansen · reserve…" were cut. The placeholder is now
  "Pick a train" and the ticket's status line may take two lines in the timeline.
- Checked, not a problem: the phone header buttons draw at 36 px but already take a 44 px touch area (`pointer:coarse` rule).
- Siji Minfu's note is about queues ("Branches queue 1-2 h at peak…"), not booking: the place card heads it "Queues" instead
  of "Book ahead", and it no longer makes a "Book …" to-do.
- Sheet rows on a phone: an item's name stopped at about 12 letters ("Nanxiang S…", "HSBC Build…") because the budget
  column beside it, empty on item rows, kept its 86 px. When that cell is empty the name now takes it ("10:50 Nanxiang
  Steamed Bun Res…", "20:35 HSBC Building, the Bund"); group rows keep their budget bars.
- Sheet, flat lists ("to price", "to book", search, "Only mine"): rows came in the order they were saved, with a time and no
  day ("10:50 Nanxiang…" before "09:00 Senso-ji"). They are now in trip order and each says its day ("Tue 15 Jun · …").
- `tools/guide/curate_photos.py`: finds a Wikimedia Commons photo for editors' picks that have none (89, mostly
  restaurants and bars). A file counts only when its name names the place: the local name, or every distinctive English word
  plus the city and the branch when the pick names one (a first run took a Pasadena supermarket for "Ralph's Bar" and another
  mall's Quanjude for the Qianmen one; both dropped). Keeps the author for the credit line; one request every 3 s.
  Beijing: Li Qun Roast Duck and Ziguangyuan.
- Talk: a voice note was stored as "🎙 " plus the words, the one emoji in the app. It is now stored with a `voice` flag and
  drawn with the app's mic icon; older notes lose the emoji when drawn (the stored text is not rewritten).
- Add → Place: typing searched only Wikipedia ("xiao long bao" in Shanghai offered the Free-Trade Zone and the Yangtze).
  The city guide's places now come first through the header search's matcher (typos, Chinese and Japanese words, "ramen"),
  then Wikipedia without repeats; if Wikipedia does not answer, the guide's places still show. A guide place added there
  takes the kind and the price read on its page (Nanxiang: food, CNY 40 each), as when it is saved from Explore.
- Search: a typo on the start of a longer word ranks below a typo on a whole word or a dish ("ramn" finds the ramen shops,
  not Rainbow Bridge first).
- Positions for the added places: the Overpass run gave up (its three public servers answered 502 or nothing for an hour), so
  `tools/guide/curate_nominatim.py` tries OpenStreetMap's Nominatim instead, inside a box around the city, keeping a result
  only when its name matches. It placed Kogaryu (Amerikamura) and Gion Corner, both now on the map with a photo for Gion
  Corner. Its two Xi'an hits were other branches of the same roujiamo chains and were not kept. 15 added places stay off the
  map until a position is found: 4 in Chongqing, Omen Ginkakuji, 2 in Xi'an, 8 small restaurants in Zhangjiajie.
- Photos from the Commons run, each checked: Gion Corner, Dongmen Old Street and COCO Park (Shenzhen), Tsukishima Monja
  Street, the Muslim Quarter and Yongxingfang (Xi'an), plus Li Qun and Ziguangyuan (Beijing) earlier. Rejected: "南门口.jpg"
  for Zhangjiajie's Nanmenkou, which is Changsha's. 83 of the 379 editor picks still have none: Commons has no
  photo that clearly shows them (mostly small restaurants and bars).
- Phone, Plan → Trip: the day strip could not be swiped sideways. In the Trip view its drag window covered every day and took
  every touch (`touch-action:none`). The whole trip now draws no window, as the desktop strip already did; a tap on a day still
  opens it.
- Phone: the calendar file of the plan was only in Trip settings, which phones hide, so the itinerary could not be exported
  there. It is now also in the Who's going sheet under Share the trip ("Calendar file"), and saving it says so.

- Places, phase 1 (branch `places/one-record`): one record a place, sorted by Must / Want / Maybe / Skip and shown by zone.
  `tools/places.py` merges 30 duplicate guide places (aliases keep old ids working), adds 156 Wikipedia places, tags each
  place with where it came from, scores uniqueness and groups each city into zones named after their neighbourhood or best
  known places (377). Ideas became Places: one city at a time, its Must and Want grouped by zone with counts and hours, a row
  opens to change the tier or put the place on a day in a part of the day; "Sort N new" shows one card at a time (buttons or
  swipe: right Want, left Skip), most worth it on your dates first, with closed-on-your-days and day-trip badges; Must stops at
  10 a city and asks which to make a Want. The Library folds every other place of the city by zone. Saved places keep their
  choice (on a day or voted = Must, else Want). The same place saved twice shows once, "Saved 2 times", with a button to keep
  one. Skips sync id by id (new test). Shared links fold into one line above the places when there are more than two.
- Map: the tree pattern drawn over parks and woods when zoomed in (opaque grey-green circles) is gone; parks are plain green.
- Map: the trip's own pins while Explore is open were faded, icon-less dots (a washed-out mauve circle); they are now small pins in
  their full colour with their icon. Photo pins there are a little smaller instead of faded.
- Research (branch places/one-record): 37 batches parsed from the brief (634 places after merging 56 Shanghai repeats); a
  workflow of Sonnet researchers, Haiku link and image checks and Opus verifiers ran until stopped. 16 batches were verified
  (269 places): 114 filled in guide places, 113 were added, 42 had no confirmed position and stayed out. Only what a verifier
  confirmed goes in (photos it looked at, a location and price not rejected). Results stay in research/results; the 10
  researched but unverified batches and the 11 not researched (mostly Shanghai) can be verified later. research/REPORT.json
  lists complete and partial places with what is missing. A closure found for part of a place (the Tianmen main cableway)
  shows as a note on the place, not as the place closed.
- Research: a researched place with no confirmed position still goes in when a verifier confirmed at least one photo of it
  (17, mostly citywide foods such as Chengdu's rabbit heads and Chongqing's xiaomian). It has no pin; it sorts, saves and
  shows in its city under "No position yet", and its Maps button searches by name and city. 25 with neither stay out.
- Explore: each city's Best page opens with "Only here", the places from our own list that the research checked, the most
  one-of-a-kind first (closed ones last), and an Only here tab lists them all. Before, they sat deep in Places unseen.

## Production pass (26 Dec)

**Asked.** "Polish the app substantially. This was a demo. Turn it into a website that can go to production. It should excel at
UI/UX/design language choices." Then: "Fix ui and ux make it look pretty".

**Built.** Same layout and graphic language, cleaned up everywhere:
- Look: Inter is served from the site (it was never loaded, so every device showed its own font), warmer greys, softer layered
  shadows, one focus ring and one selection ring (`--focus`, `--sel`), a softer sea on the map. City names in the route bar are
  measured and shorten to the city's code instead of being cut. Hotel and station signs on the map no longer cover each other.
- Dialogs: every browser prompt and confirm is now the app's own dialog, a bottom sheet on the phone (`ui.js`).
- First visit asks "Who are you?"; before, every new phone acted as Angy.
- **Start over could wipe the shared trip**: it put the example trip in place and synced that, marking everyone's real items as
  deleted. It is now "Reload the shared trip" and only takes the server's copy.
- An offline line says when changes are waiting. A photo that fails is retried, then shows a quiet tile. A part that fails draws a
  note in its place and the rest keeps working. The page shows its outline while it loads, and a Reload button if it cannot.
- Keyboard: a skip link, Tab reaches every control, Escape closes one thing at a time, Ctrl/Cmd+K opens the search.
- A link's title that is a web address is no longer sent to the map search services as a hotel name.
- Share picture (`og.png`), `404.html`, a fuller manifest, the font in the offline cache.
- Tests: `t3.js` and `wk.js` followed screens that no longer exist; both follow the current ones.

## The itinerary PDF (26 Dec)

**Asked.** With a sample of the exported PDF: "Here's the pdf itinerary it produces, need lots of polishing".

**Built.** `app/pdf-export` merged, then the book's pages written again (56 pages for the whole trip):
- Type: real text in fixed weights of Inter. Before, every letter was a drawing, uneven on screen and slow to print.
- Pages: cover, route map, chapters, one page a week, an opening for each city and one or two maps a day.
- Day maps: numbered pins, metro lines in their own colours with line, minutes and stations, photo cards that point to their stop, a
  close-up when stops are near each other, pins fanned out when two share a building. Nothing overlaps.
- The day's list has every stop, hotel, train and flight. The trains of day trips (Wulong, Dujiangyan) were missing.
- Photos come from the stop, then the guide. A stop with none goes without, instead of borrowing the city's.
- Save PDF shows its progress and can be cancelled. On a phone the book opens in a tab of its own, and the button is now in the Trip
  view as well as in Share.
- Size: about 33 MB, from 95 MB.

## Second production pass: the screens themselves (26 Dec)

**Asked.** "You didnt take you time on the app": the first pass kept the demo's screens and only cleaned them.

**Built.** Screen by screen, on the desktop and the phone:
- Itinerary header: it says what is on screen ("Thu 17 Jun", "Day 4 · Tokyo · Sunset 18:59") with ‹ › to move. Zoom, list, city photos and
  Save as PDF went from five loose buttons into one `⋯` menu.
- Day (desktop): the hour line takes the whole width. White cards with a photo, numbered like the map's pins; between two stops, each
  way to get there with its minutes and price; the hotel shows its own photo; a walk is a band over its stops.
- Week (desktop): the hours start at 6:00 instead of midnight, a stop too short for its name shows it beside it, and the stays not
  chosen are folded behind "5 other options".
- Trip (desktop): a table with each city's photo, dates, − nights +, getting there, stay and total.
- Trip sheet: on every tab the total, a bar of what it is made of and how it stands against the budget. Day is a flat list with full
  names instead of cards inside cards; Kind shows each kind's share of the total, tap it to set a budget.
- Explore: the city is the title. Photos: ideas are photo cards. Flight form: a flight with no stop leaves no hole; each time says
  whether it departs or arrives. A photo that never comes shows its kind's icon.
- Map: sea and the trip's countries from the first moment, not a beige sheet.
- Contrast and touch: white on orange numbers, map tags and week names darker; small buttons answer a 44 px square on touch.

## The line, the skyline and the sheet: a new look (26 Dec)

**Asked.** "It's polished. But i want it to look like a creative genius looked at thw site and improved it 10x". Then, while it was being
built: "Still should follow lightly the design language of the app", two reference boards (white cards with big corners on pale grey,
black pills, big light numbers, round icons, a white sheet over a dark head), "Add some creativeness to it" and "Remake the sheet".

**Built.** The same product, around one idea: the trip is a transit line.
- The line runs along the bottom of the desktop in every view, one stretch per city in its colour, with a marker to drag from day to day
  and Play to travel it. The map takes the whole window; the header, the tools and the panels float over it.
- Trip is a skyline: a tower per city with its photo and its own name (東京, 上海), as wide as its nights and as tall as a night costs.
  A tap shows its card, holding and carrying it changes the order. On the phone the same cities run down the line as photo cards.
- A day opens with the city's photo, its number at 72 px and the city's name down the side; the stops hang from a line with their
  number, what they take and the way to the next.
- Trip sheet, from nothing: a dark head with the total against the budget; the 28 days as bars that stay in sight and are dragged like the
  line; days with their rows; cities at the scale of what they cost; kinds as a mosaic; debts as tickets. The Table view is gone (the
  spreadsheet export has every row).
- The bars of the days add up to the total to the peso (`tests/e2e/sheet.js` checks it).

**Fixed on the way.** Letting go of the day marker counted as a tap and opened the city's window. A price tapped in the Day list
broke. A city's rides on the day you arrive mixed in the stops of the city before it (a 1,768 km DiDi).

**Check.** `sheet.js` is a new browser script (desktop and phone); `strip.js` drags the marker and a tower, and undoes it.

## The paths on the maps (26 Dec)

**Asked.** "Can you improve the paths on the maps".

**Built.** One file (`ways.js`) now draws every path, on the trip map, in Explore, on the city map and in the PDF.
- Trip lines choose their bends together: they do not cross each other where they can avoid it, do not run through a city they do not
  stop at, and meet at their station. Place names under a line are hidden.
- A day's path follows the streets from the door, not from the nearest corner, and prefers fewer turns. Corners are round, a street is
  drawn once even when it is walked twice, and a taxi and a walk on one street run side by side.
- What you travel by is clear without a legend: metro in its line's colour with its stops, taxi dark with its car, guided walk green with
  white dots, walk in grey dots.
- A place seen from the train (Mount Ōmuro) or across the water gets a fine line of sight instead of a path that nobody walks.
- The ways found are kept on the device, so a day opens with its paths in place.
- Explore: with a day plan open, only that plan's path is on the map.

**Fixed on the way.** Day 6 drew its train twice and a long dashed detour. Chongqing, Chengdu, Xi'an, Beijing and Guangzhou had an
"undefined trains" button. A photo that never comes left the browser's broken picture on the map. `tests/e2e/wk.js` had failed since the
new layout: it looked for the word "Map" in the phone's bar, which now shows only the current tab's word.

## Split (26 Dec)

**Asked.** "After thats done integrate a Spliwise integration. IT SHOULD HAVE EVERY FEATURE plus new ones." and "It should have its own tab".

**Built.** A tab of its own, inside the trip: nobody needs a Splitwise account. It does not log in to Splitwise; it brings in the
spreadsheet Splitwise exports, and writes one with the same columns.
- As in Splitwise: equal, exact amounts, percentages, shares, plus or minus, and by item with tax and tip; several payers; refunds;
  kinds, notes, receipt photos, comments; repeating expenses; fewest payments; settle up, in part or in full; reminders; a usual split;
  totals and charts; search; a history where a deleted expense can be brought back; every currency, with the rate of the day.
- New: who owes whom drawn as metro lines, as thick as the debt; an expense typed (or spoken) in one line, "Ramen 4500 yen paid by Juan
  yesterday"; one bar that is dragged to split; a receipt read on the device into its lines, tax and total; a shared pot; each currency
  on its own; what is marked paid in the plan counts by itself, and "I paid" is on every place with a price.
- The Excel file has a sheet with every shared expense, with formulas. The trip sheet's Person view links here.
- Checks: `tests/split.test.js` (the sums), `tests/sync.test.js` (two phones at once), `tests/e2e/split.js` (desktop and phone).

**Fixed on the way.** On the desktop a side panel opened under Photos. The first letters of a walk's place names were under their dot on
the map, and a walk's icon stood on a line of its own.

## Split, checked and improved (26 Dec)

**Asked.** "Audit the spit wise and make it better.", "Make the bumper get comas utomaticaly when typing" and "Se puede abonar? A gastos?".

**Wrong, and fixed.**
- With each currency on its own, 38.50 yuan in three was rounded to whole yuan.
- What was marked paid in the plan moved with the exchange rate and with the nights of the city. It now keeps what was paid. A paid
  hotel taken out of the plan took its money out of the balances; it now stays as an expense.
- Paying a debt in full in another currency left a few pesos open.
- Removing a person who still owed money stopped the page from drawing. They now stay in Split, with their name, until it is settled.
- Someone who joins later was added to receipts that were split by item.
- Changing the amount of something that repeats changed the past ones too. It asks now: only this one, this and the later ones, or all.
- Refunds were lost in a Splitwise file that was taken out and brought in again. A currency with no known rate counted as one peso each.
- Totals "By person" did not follow "On the trip". A rate typed as 26.123 was read as 26,123.
- The message at the top covered the amount on the phone and the microphone on the desktop.

**New.**
- Every amount in the app gets its commas while it is typed.
- Paying in parts: an expense shows who has paid back how much and takes a part; Settle up has all, half and a third, and says what is left.
- A deposit on a place of the plan, and the rest later.
- Settle up lists what the debt is made of.
- The line understands payments and debts in English and Spanish ("Juan paid me 50000", "le debo a Dani 2000 yen"), offers the last amount
  again, and ties an expense to its place in the plan when the name matches.
- The same expense or payment written down by two people is asked about before it is added.
- The editor is shorter: date, receipt, note, plan, repeats and money back are pills under it.

## The lists of the trip sheet (26 Dec)

**Asked.** "Improve the look(the selected section) and functionality", over a picture of Kind with Tickets and sights open, and "Allow sorting also".

**Before.** A kind opened inside the overview: 190 rows in one go, 141 of them free, each with the same icon, and a price typed blind in a
small field.

**Now.**
- Each kind is a page of the sheet. Its name, total and limit stay at the top in place of the tabs, and the day bars show only that kind.
- Orders: by day, by city, highest or lowest price first, name. The kinds, the days and the cities can be put in order of cost too.
- Filters with their counts: to price, with a price, free, to book, booked, ideas.
- What is free is folded behind its day. A row has the place's photo, its time and its price; by price it also has a bar.
- "Add price" asks for amount, currency and for whom, and shows what it makes in COP. "Price them" goes through all that are left.
- "It's free", "Mark as booked" and "Add to a day" are on the row itself.
- To price and To book are pages like the kinds.
- `sheet.js` was split: the lists are in `sheetlist.js`.

Checks: `tests/e2e/sheet.js` (desktop and phone) adds up every kind, by day and by city, against its total and its bars.

## Tickets, weather, packing (28 Dec)

**Asked.** "What are these app doing that we aren't?", over a list of trip planners in the Play Store, then "Goal: make an app worthy of vc.
Do it", and "I'm currently using for a personal trip for my family. Make it usable by everyone when I tell you, for now keep it like that".
So: what the others have and this trip lacked, and nothing about other trips or other people.

**New.**
- **Tickets**: every flight, train, stay and booked place, with its code, seats, PIN and the ticket itself. Paste the confirmation or choose the
  PDF, and it finds the code, the seats, the price and which booking it is for; it warns when the dates do not match the plan. A PDF or an
  email can also be shared to the installed app from another one. One ticket opens on the whole screen, with no signal too.
- Codes and files are encrypted on the phone. The key goes to the others in a link, once per phone.
- The code is on the flight, the train, the hotel and the place in the day, and in Today's "Show ticket".
- **Weather** of the trip's own dates: the official averages of 1991-2020, and the forecast from 16 days before. It said "Typical July" while
  half of the trip is in June.
- **Packing** in Before the trip: made from the weather, the length, the countries and the plans. Everyone ticks their own.
- **Reminders**: the calendar file rings a day (check in) and three hours before a flight, and an hour before a train or a booked place.
- Phones ask whether the trip changed before downloading it (a few bytes instead of 370 KB, every 15 to 60 seconds).

**Fixed.** A day with a flight counted it as a drive ("30.7 h riding"). The app's own lists opened under a dialog on the desktop.

Checks: `tests/wallet.test.js` (confirmations of six kinds, the lock) and `tests/e2e/tickets.js` (two phones, a PDF, no signal, a server
without the files table).
