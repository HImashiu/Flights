# China 2027 trip planner: philosophy

Written 11 Dec 2026, before version 2 was built. Copied from the claude.ai doc https://claude.ai/artifact/Co59GcHHzEifqDmG2wyjAi
(the two layout diagrams there are not copied). Some of it changed during the build: see `WORKLOG.md` and `AGENTS.md` for what holds now.

**A shared whiteboard on a real map, where every plan can have options, and every option has a place, a time and a price.**

Three people are planning one complex trip (Bogotá to China, July 2027), with many flights, trains, walks and photos. Each wants something
different from the same plan:

| Who | Wants | Lives in |
|---|---|---|
| The builder | To do lots of things fast: add, move, compare, draw | Plan (map + days) |
| The accountant | The cost of everything, in a spreadsheet | Budget (grid + charts) |
| The visualiser | Photos, and how each day will look | Look (photo wall) |

The first site already planned flights, trains and stays with costs. Version 2 adds what happens *between* the flights: days, places,
activities, photos, drawings and live collaboration.

## Principles

1. **The map is the board.** Places, routes, notes, sketches and pinned photos all live on a real map. Anyone can draw on it like a whiteboard.
2. **Options, not decisions.** Any leg, stay, day or activity can hold options 1–4, side by side as lanes. Compare, vote, pick. Options not
   picked are parked, never deleted, and show faint on the map.
3. **One trip, four lenses.** Plan, Options, Budget and Look are views of the same data. An edit in one shows in all.
4. **Time is the spine.** A strip of days ties everything together. Each item has a place, and can carry a time, duration, cost, owner,
   photos and notes.
5. **Calm by default, detail on demand.** Detail follows zoom: the world view shows countries and legs, the city view shows days, the street
   view shows spots. One side panel at a time.
6. **Connected.** Each place pulls in photos, a summary, hours and links by itself. Each move shows its mode and duration.
7. **Together.** Avatars show who added what. Every item takes comments and votes, and changes appear live for all three.

## References and what was taken

| Reference | What we take | Where it goes |
|---|---|---|
| [Atlist trip planner](https://www.atlist.com/free-tools/trip-planner) | Drawing on the map; pins styled by group; one share link | Drawing dock, layers |
| [Wanderlog](https://wanderlog.com/home) | Days beside the map; live co-editing; per-person cost split; place cards with photos and hours | Days panel, budget split, place cards |
| Dashboard shot (orange) | Calm rounded cards; photo strip with avatars; place cards with big photo, tags, "added by" | Overview, Look |
| Mobile shot (Plane / Train / Ship) | Mode choice with saving badge; clean leg card; dark price pills on the map; stay card with photos | Leg options, leg cards, stay |
| Trawo shot (satellite) | Satellite map with white route; floating info card; tool dock; spend chart by day; status pills | Plan layout, budget chart, statuses |
| Owner's sketch | Options as parallel lanes of steps with mode and duration; inline photo cards; a "?" step for open questions | Option lanes |

The overall look: white, soft rounded cards, generous space, one accent colour, large photos, an edge-to-edge map and quiet small text.

## Building blocks and statuses

A **trip** is a run of **days**. A day holds **slots**, a slot holds **options**, and an option is a lane of **steps**.

| Step | Carries | Example |
|---|---|---|
| Leg | Mode, from, to, times, duration, price | BOG → PEK, 26 h 15 m |
| Stay | Place, nights, price per night | Hotel in Chengdu, 3 nights |
| Place / activity | Place, time, duration, price, photos, link | Hot spring, 2 h |
| Food | Place, price | Hotpot dinner |
| Note / question | Text | "?": still to decide |
| Sketch | A drawing on the map | Walking loop around the old town |
| Photo | Image, place, who added it | Inspiration for the Great Wall |
| Expense | Amount, currency, who paid, split | Metro cards |

Statuses set how loudly a step shows:
- **Idea**: faint.
- **Option**: normal.
- **Chosen**: strong.
- **Booked**: solid, with a check.

## Keeping it uncluttered

- One panel at a time; the map always fills the screen.
- Zoom decides detail.
- Colour means one thing: each city has one colour, and statuses use strength, never new colours.
- Show the chosen, ghost the rest.
- Numbers where they help: price pills on the map, full breakdowns in the sheet.
- No dead ends: every card opens the same editor.

## Technical direction (as planned)

| Need | Plan |
|---|---|
| Detailed map | At first MapLibre + satellite. Shipped instead: own canvas map with procedural land and OpenStreetMap streets |
| Drawing on the map | Route / area / text tools |
| Live editing for three | Supabase (database + realtime); the site stays on GitHub Pages |
| Place info and photos | Wikipedia and Wikimedia (free) |
| Prices | SerpApi job for flights; fare tables for China and Japan trains |
