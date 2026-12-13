# Design canvas: "China 2027 planner — UI canvas"

The design boards the app was built from. Each `*.dc.html` file is one board, and `canvas.json` gives their layout and titles.
They were made in claude.ai's Design canvas: https://claude.ai/artifact/KsfTaZp8LGfetyvERgcyTV (owner only).

The boards need that canvas's runtime (`support.js`, not in this repo) to render. Read them as HTML/CSS: the markup and styles are the
spec for spacing, colours and components. The small files (`AddFlight`, `Stay`, `Todo`…) only import `Main` with a different `panel`
attribute.

When you change the UI, match these boards and the site's existing pieces (see `AGENTS.md`, "The owner's rules").

| Board | Title | Became |
|---|---|---|
| `Main.dc.html` | Map board · trip sheet beside the map | PC map + trip sheet (`map.js`, `sheet.js`) |
| `Itinerary.dc.html` | Itinerary · day strip, week view, options, No date yet | Itinerary panel (`itin.js`) |
| `AddFlight.dc.html` | Add a flight | Flight form (`panels.js`) |
| `AddTrain.dc.html` | Add a train · fare matrix | Train panel (`panels.js`, `ref.js`) |
| `Didi.dc.html` | Getting around a city · DiDi and walks between the day’s stops | City street map rides (`city.js`) |
| `Look.dc.html` | Photos · same frame as the map, with ideas to explore | Photos |
| `Plan.dc.html` | Plan · sheet, itinerary, everyday use | How sheet and itinerary work (notes board) |
| `Cards.dc.html` | Map cards · one per kind of item | Item cards (`views.js`) |
| `Stay.dc.html` | Stay · compare proposals and vote | Stay panel |
| `Place.dc.html` | Place · search, facts, hours, ticket | Place panel |
| `Todo.dc.html` | To-dos · papers, money, sale dates | To-dos |
| `Talk.dc.html` | Talk · votes, comments, changes | Talk tab |
| `Voice.dc.html` | Voice note → itinerary items | Voice add |
| `Invite.dc.html` | Who is going · invite, sign in, 4th person | People / sharing (`share.js`) |
| `SheetDay.dc.html` | Trip sheet · Day view | Sheet Day view |
| `SheetKind.dc.html` | Trip sheet · Kind view with the food switch | Sheet Kind view |
| `SheetPerson.dc.html` | Trip sheet · Person view, settle up | Sheet Person view |
| `TripShape.dc.html` | Dates that move · stretch each city | Trip view nights / dates |
| `TrainJapan.dc.html` | Train · Japan fares in yen | Japan fares |
| `Phone.dc.html` | Phone · map cards and Today | Phone layout |
| `MapSheet.dc.html` | Map pins and Sheet · after Wanderlog | Teardrop pins, sheet restyle |
| `PhoneItinerary.dc.html` | Phone · Itinerary as rows | Phone itinerary rows |
| `PhoneAdd.dc.html` | Phone · Adding flights, trains and places | Phone add sheet |
| `PhoneCity.dc.html` | Phone · Stays, rides, photos and a place | Phone stays / rides / place |
| `PhoneTogether.dc.html` | Phone · To-dos, talk, voice and people | Phone to-dos, talk, people |
| `PhoneSheet.dc.html` | Phone · Trip sheet as it is, and dates that move | Phone trip sheet |
| `MapKit.dc.html` | Map elements · lines, paths, trains and planes | Map vehicles and lines (`anim.js`) |
| `MapMix.dc.html` | Map · real China and Japan, Motorways land, Metro lines | Chosen map style (`mapstyle.js`) |
| `GameOpt_MiniMetro.dc.html` | Option · Mini Metro style | Style study: chosen for trip lines |
| `GameOpt_MiniMotorways.dc.html` | Option · Mini Motorways style | Style study: chosen for land and streets |
| `GameOpt_MonumentValley.dc.html` | Option · Monument Valley style | Style study (not used) |
| `GameOpt_Polytopia.dc.html` | Option · Polytopia style | Style study (not used) |
| `GameOpt_Kami.dc.html` | Option · Kami 2 style | Style study (not used) |
| `GameOpt_KingdomRush.dc.html` | Option · Kingdom Rush style | Style study (not used) |
| `MapStreets.dc.html` | Streets · hard cases | Street hard cases (bridges, intersections) |
| `MapReal.dc.html` | Streets · hand-drawn target vs real map, procedural | Procedural streets target |
| `MapApp.dc.html` | Map · live in the app (real streets, game style) | Map as shipped |
| `PhoneTrip.dc.html` | Phone · Trip as rows | Phone Trip rows |
| `PhoneRoute.dc.html` | Phone · Trip as a route | Phone Trip as a route (day strip) |
| `Explore.dc.html` | Explore · top places in China and Japan | Explore wall (`explore.js`) |
| `ExploreMap.dc.html` | Explore on the map · drag the sheet, photo pins | Explore sheet over the map |
| `ExploreGuide.dc.html` | Explore guide · ideal days, places, routes between cities | City guide (`guide.js`) |
| `SheetLayouts.dc.html` | Phone Trip sheet · 3 layouts: Ledger, Day cards, Split grid | Phone sheet options (rejected: "started from zero") |
| `SheetCards.dc.html` | Day cards · 3 versions: Timeline cards, City cards, One day at a time | Day-card options |
| `SheetReuse.dc.html` | Trip sheet from the site's own pieces · Week rows, Trip rows, Table tidied (live screenshots) | Sheet from existing pieces (the direction taken) |

The older first plan (one map with a flight list) is in `../ui-plan/`. It is canvas "Trip planner · UI plan":
https://claude.ai/artifact/D7sm4JoBBDhsCkY6x85viv.
