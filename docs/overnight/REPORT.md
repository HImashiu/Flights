# Overnight report · 16 Dec 2026

Everything below is live on GitHub Pages (pushed to `main` and `audit/sync-tokens-anytime`). The shared trip was not
written to: every change was checked on a localhost copy, which only reads the trip. The three test suites passed before
every push, CSS went through `tools/tokens.py` each time, and each change was checked at 1280 × 800 and 375 × 812.
The full list of changes, one entry each, is in [docs/WORKLOG.md](../WORKLOG.md) under "Overnight".

## What changed

**1. Places worth going to.** For each of the nine cities, Explore now opens on hand-picked lists: 15 must-sees, 12
places to eat (at least four of them cheap), 6 for the night, 6 lesser-known and 4 for shopping. Every pick has a reason
to go, the best time of day, how long it takes, a price with the page it was read on and the date, and a booking note
where one is needed. Sources: official sites, Michelin, Time Out, Japan Guide, travelchinaguide and recent guides.
No Instagram or TikTok pages were read; a "Popular online" line says when a place is known from them.
- Filler (minor museums, office towers, gates inside the Forbidden City, chain restaurants, duplicates) has left the
  lists. Search still finds it.
- Totals: **40 places added, 356 kept and rewritten, 776 removed from the lists.** City by city:
  [places.md](places.md).

**2. Prices.**
- 42 prices were corrected (old → new, with what the new price covers and its source).
- A second research pass priced 15 more picks.
- A place saved from Explore brings its price into the trip.
- Sheet → "to price" now offers the guide's price for 8 of your 17 unpriced stops in one tap ("Use them"; it can be undone).
- An unpriced stop used to say "free" on the day timeline. It now says "no price yet".

**3. Finding places quickly.**
- The header search now finds every place in the guide, not only the trip. It handles typos ("forbiden city",
  "terracota", "pnda"), Chinese and Japanese words (拉面, 夜市, ラーメン), types ("ramen", "rooftop bar", "night market")
  and areas.
- Places near the day's stops come first.
- One round button adds a result to the day in view at a sensible hour, so a bar goes in at 20:30 and lunch at 13:00.
- On a phone, a search button now sits in the header.
- Add → Place used to search only Wikipedia ("xiao long bao" in Shanghai offered the Free-Trade Zone and the Yangtze). It
  now shows the guide's places first, using the same forgiving matching, and a place added there arrives with its price.

**4. Apple Maps polish.**
- Map pins are round and filled with the kind's colour, with a white glyph.
- Labels have no box: the name sits on a white halo, as on Apple Maps.
- Pins grow slightly on hover and press in on tap.
- While a day's route is showing, everything not on that day fades back and loses its label.
- The place card reads as lines ("Order", "Do", "Book ahead", "Popular online") instead of boxes and tags.

**5. Built from what other planners do** (Wanderlog, TripIt, Google Travel):
- **Calendar file.** Trip settings → Calendar → "The plan" exports every stop as a calendar event at local time. Importing
  it again updates the events instead of doubling them.
- **Ticket sale dates as to-dos.** For example, Forbidden City tickets go on sale exactly 7 days ahead at 20:00, so the
  to-do opens on 30 Jun for a visit on 7 Jul. Ticking the to-do marks the stop as booked.
- **Closed-day check.** For example: "Nijo Castle is closed on Tuesdays". It reads 15 places' closing days from the
  editors' notes.
- **"Shortest order".** Reorders a day's sights between its fixed points (meals, trains, the hotel, anything from 17:00).
  In a test, a 26 km day became 12 km. It only appears when it saves at least 1 km and a fifth of the distance, and it can
  be undone.
- **"Send this day".** Sends the day as plain text for the group chat, with times, prices and map links, through the
  phone's share sheet. On a computer it copies the text.

**6. Audit fixes.** These are listed in the WORKLOG. The visible ones:
- The phone's travel lines and train ticket no longer run off the screen or get cut.
- Sheet rows show full names, are listed in trip order and say which day each is on.
- Trip settings no longer squeezes the city names ("Chin", "Japa").
- Ideas links without a picture are slim "Open on TikTok" bars, not tall grey boxes.
- Talk says "an Instagram link" and has no more empty "read the link" lines.
- Voice notes show the app's mic icon instead of an emoji.
- A note about queues (Siji Minfu) is no longer treated as "book ahead".

### Before / after

| | Before | After |
|---|---|---|
| Search, desktop | ![](before-search-desktop.jpg) | ![](after-search-desktop.jpg) |
| Explore, desktop | ![](before-explore-shanghai-desktop.jpg) | ![](after-explore-shanghai-desktop.jpg) |
| Explore, phone | ![](before-explore-shanghai-phone.jpg) | ![](after-explore-shanghai-phone.jpg) |
| Place card, phone | ![](before-place-card-phone.jpg) | ![](after-place-card-phone.jpg) |
| Day on the map, desktop | ![](before-map-day-desktop.jpg) | ![](after-map-day-desktop.jpg) |
| Day, phone | ![](day-phone-before.jpg) | ![](day-phone-after.jpg) |
| Sheet "to price", phone | ![](sheet-price-phone-before.jpg) | ![](sheet-price-phone-after.jpg) |

## Places added and removed, per city

All the names, with the reason for each removal, are in [places.md](places.md). Removed places are hidden from the lists,
not deleted.

| City | Added | Kept as picks | Removed |
|---|---|---|---|
| Beijing | 5 | 38 | 201 |
| Chengdu | 5 | 38 | 78 |
| Chongqing | 6 | 37 | 164 |
| Osaka · Kyoto | 3 | 57 | 49 |
| Shanghai | 0 | 43 | 105 |
| Shenzhen | 3 | 40 | 61 |
| Tokyo | 1 | 42 | 32 |
| Xi'an | 6 | 37 | 60 |
| Zhangjiajie | 11 | 24 | 26 |

**15 of the 40 added places are not on the map yet**, because no reliable position was found for them:
- 4 in Chongqing
- Omen Ginkakuji
- 2 roujiamo shops in Xi'an: OpenStreetMap only knows other branches
- 8 small restaurants in Zhangjiajie

The OpenStreetMap servers were overloaded all night. They are in the curate files with `"ll": null`, and
`python tools/guide/curate_geo.py` or `curate_nominatim.py --dry` will place them on a later run; check the result first,
since a chain's other branch can match.

## Prices still missing (22)

Not invented, so left blank. Most of these are restaurants whose pages give only a price level ("¥¥"). The reasons for
each are in places.md.
- **Chengdu:** IFS Climbing Panda (a sculpture on a mall; no ticket of its own), Tianfu Panda Tower, Fu Rong Huang,
  Wan San Mian Guan, Rongrong Beida Pugaimian, Lao Ma Tou Hotpot
- **Osaka · Kyoto:** Mugito Mensuke
- **Shanghai:** Yang's Fried Dumplings, Yunhe Noodle, Lan Xin, A Niang Scallion Noodles
- **Shenzhen:** Tencent Binhai Building, Xiao Fu Rong, Yuan Sheng Tai, Xiao Long Beef Noodles, Fat Kee, OPUS 388,
  I-Factory, Dongshan Temple
- **Tokyo:** Uobei Shibuya (¥105 is per plate, not per person), Isetan Shinjuku food hall
- **Xi'an:** Chang An Club

### Prices that looked wrong

- **Zhangjiajie National Forest Park, CNY 577 in the trip (day 15).** The park's own ticket is **CNY 239**: an adult
  4-day pass with the eco-bus and insurance (2026; other sources say 224–240). The Bailong Elevator, the cable cars and
  the Ten-mile Gallery train cost extra. 577 matches the 239 pass plus an unlimited-lifts add-on (298) plus a reseller's
  margin. **That is my reading, not confirmed:** the listing it came from could not be opened. I did not change the trip's
  price; pick one when you see it.
- **Tianmen Mountain tour, CNY 473 (day 16).** This is a tour with a transfer. The official ticket is **CNY 288**
  (Route C: entry, express cable car and escalators both ways; the cave escalator is 32 extra and the forest cable car 25).
  Also note that the main Tianmen cable car was reported closed, so Route C is the way up.
- **Tokyo Tower, COP 33,000 (day 5)** ≈ ¥1,517. The Main Deck is **¥1,200** for an adult. The Top Deck is about
  ¥2,800–3,000.
- Other trip prices are within normal ranges of the guide's. For example, Osaka Aquarium at COP 76,800 ≈ ¥3,530 is the
  top of its ¥2,700–3,500 range.
- In the guide itself, 42 prices were wrong or out of date. Examples: Shaanxi History Museum CNY 30 → free with
  reservation; Beilin Museum 60 → 85; Baofeng Lake 48 → 110 (with the boat and bus); Tianzi Mountain 72 → in the park
  pass (72 was the cable car); Kofuku-ji ¥900 → ¥500 (one hall). All of them are in places.md with sources.

## Audit findings not fixed

1. **On a phone, the Plan sheet covers the header**, so search can't be reached from Plan without closing it. Fixing it
   means changing the sheet's height or layout, which you asked me not to touch.
2. **About PHOTOS_LEFT picks still have no photo**, mostly small restaurants and bars. Wikimedia Commons has nothing that
   clearly shows them, and other photo sources would need a key. They show the kind's colour and icon.
3. **The second gallery photo is sometimes blank** for a moment while it loads, with no placeholder.
4. The phone header buttons are 36 px. That is not a problem: they already take a 44 px touch area.

## Feature proposals, ranked

The small, clearly useful ones are built (section 5 above). These are bigger, so they are not built. Each one is
something Wanderlog, TripIt or Google Travel does that we don't, leaving out AI.

1. **China preparation checklist** (small–medium). A ready to-do group, with sources and dates, for what goes wrong for
   foreigners in China:
   - Alipay and WeChat Pay with a foreign card
   - a VPN or roaming eSIM, since Google and WhatsApp are blocked
   - 12306 or Trip.com train booking, and how far ahead sales open
   - real-name tickets that need the passport number
   - the visa itself (the trip already has a visa to-do; this would add the steps and dates)

   Each needs checking against official pages first.
2. **Offline maps for the trip's cities** (medium). Cache the map tiles at street zoom for the nine cities, plus each
   saved place's card, so the map works without data. This matters most in China, where a roaming connection can be slow
   and Google Maps doesn't work.
3. **Opening hours on every place, and a day check against them** (medium). Read OpenStreetMap's `opening_hours` with the
   geocoder the build already has. The check would then say "Nanxiang closes at 21:00, you arrive 21:15", not just the
   closed weekday.
4. **Ticket wallet** (medium). Attach the PDF or QR code of a booking to its stop, available offline, so the QR code is
   one tap from the day at the gate. Needs storage in Supabase.
5. **Bookings from email** (medium–large). Forward a confirmation email and it becomes a stop with its booking code, read
   from the airline or hotel's structured data, as TripIt does. Needs an inbound email address (an account you'd create).
6. **One search** (small–medium). Add → Place now puts the guide's matches first. The next step is to make it the same
   list as the header search, with the same rows and the same one-tap add, so there is one search everywhere.
7. **Weather on each day** (small, useful only from late May 2027). Open-Meteo, no key. The 16-day forecast on Today and
   on each day's header, with rain flagged for outdoor stops.
8. **The plan as a PDF or for printing** (small–medium). A print layout of the whole plan, day by day, as a paper backup.
