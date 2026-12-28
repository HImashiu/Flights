# Design system

The planner should look like one calm product: white surfaces with big round corners floating over the map, light type
with large numbers, one orange accent, colour only where it carries meaning (a city, a kind of item, a status). Its one
big idea is **the line**: the whole trip is a transit line, one colour a city, and every view is a way of standing on it. This file is the contract for every change to
the interface, by a person or an AI tool.

## Rules

1. **Use tokens, never raw values.** Every colour, font size, weight, radius, shadow and duration in
   `src/app/app.css` comes from the `:root` block at its top. If no token fits, the design is wrong, not the
   token list. Adding a token is a deliberate decision: add it to `:root`, to the table below and to
   `tools/tokens.py`.
2. **Reuse a component before writing one.** Check the list below first. A new button style, chip or card is
   almost always an existing one with different content.
3. **Edit styles in place.** Don't add a later "v2" section that overrides an earlier one (`strip v3` to
   `strip v6` in `app.css` are what this rule stops). Change the original rule and delete what it replaces.
4. **Colour is information.** Greys for structure, `--ink` fill for a panel's main button and the tab you are on, `--accent` only for
   *Add*, *Play* and the current selection, category colours (`KIND` in `core.js`) for item kinds, city colours (`CCOL`) for
   cities, status colours (`STATUS`) for idea / option / chosen / booked / paid. No decorative gradients,
   tinted cards or coloured section headers.
5. **Restraint.** One primary action per view. Text says what a thing is, not how good it is. No emoji in UI
   text, no exclamation marks, no "Welcome!" / "Let's…" copy. Sentence case everywhere.
6. **Phone first.** Everything must work at 375 px wide with a thumb: touch targets at least 40 px, sheets
   instead of modals, nothing that only works on hover.

## Tokens

| Group | Tokens | Use |
|---|---|---|
| Text | `--ink` `--ink-2` `--ink-3` `--muted` `--faint` | titles and numbers / body / secondary / captions / disabled and hints |
| Surface | `--bg` `--bg-subtle` `--bg-muted` | page and cards / quiet panels and hover / wells, segmented controls, chips |
| Lines | `--line-soft` `--line` `--line-strong` | dividers inside cards / card and input borders / focused or pressed borders |
| Accent | `--accent` `--accent-ink` `--accent-soft` `--accent-tint` | Add button and selection / accent text on white / selected row / selected chip |
| States | `--ok*` `--warn*` `--bad*` `--link` | confirmed and under budget / attention / over budget and errors / links |
| Type | `--fs-11` … `--fs-28`, `--fs-44` `--fs-72` | six sizes for text: 11 labels, map tags and day-strip letters; 12, 13 body and controls; 15 titles of cards and of the trip, and reading text; 20 a sheet's title and totals; 28 headings. Two for the one figure a screen is about: 44 the trip's total, 72 the day's number |
| Weight | `--fw-regular` … `--fw-heavy` | semibold (550) for labels and titles, bold (600) for numbers, heavy (650) only for the one big total on a screen. Nothing heavier: size makes the hierarchy, not weight |
| Space | `--sp-1` … `--sp-10` | 4 px grid: 8 inside controls, 12–16 inside cards, 20–24 between sections |
| Corners | `--r-xs` `--r-sm` `--r-md` `--r-lg` `--r-xl` `--r-pill` | tags / inputs and small tiles / rows and tiles inside a card / cards / floating panels and sheets / buttons, tabs, chips and avatars |
| Focus and selection | `--focus` `--sel` | keyboard focus ring (accent, on every control) / the chosen card and a field being typed in (ink). Always as `outline`, never a second border |
| Overlay | `--scrim` | the shade behind a dialog or a full-page panel |
| Drawn once | `--chev` `--blank` | the arrow of every list field / the quiet tile of a photo that has not come |
| Elevation | `--sh-1` `--sh-2` `--sh-3` | resting card / floating control (map buttons, pill) / popover, sheet, editor |
| Motion | `--ease` `--ease-spring` `--dur-1` `--dur-2` `--dur-3` `--dur-4` `--dur-loop` | press feedback / panels and tabs / sheets / a state that changed (check, like, burst) / one loop of a loading shimmer; `--ease-spring` only for things that land (a check, a heart, a number). Always respect `prefers-reduced-motion` |

## Components

| Need | Use | Where |
|---|---|---|
| Where you are in the app | the header's `.segs` and the phone's `.mtabs`: the current one is a black pill | Map / Explore / Photos / Split, the phone's tabs |
| Choose one of 2–5 views | `.segs` segmented control; `.shs` on the sheet, black pill too | itinerary Day / Week / Trip, trip sheet Day / Place / Kind / Person |
| Move through the trip | **the line** (`#line`, `lineTrack` in `line.js`): one stretch per city in its colour, a black marker to drag, trains and flights between stretches | bottom of the desktop, top of the phone's day |
| The trip at a glance | **the skyline** (`tripSky`): a tower per city, as wide as its nights, as tall as a night costs; hold one and carry it to change the order | itinerary Trip (desktop); the phone's cards `.rcd` |
| A day's opening | `dayHero(d)`: the city's photo, the day's number at 72, the city's own name down the side; what follows is a white sheet (`.dcard`) over its foot | Day, the day peek on the map |
| Figures of a day or a flight | `.sts` / `.st`: grey tiles inside the white card, number over label | Day |
| Money | the trip sheet (`sheet.js`): dark head with the total and the budget gauge, bars of the days (`.shc`, they stay in sight), white sheet over it | `#side.sheet` |
| Parts of a whole | `mosaic()`: tiles sized by their share, in the kind's colour; under it one row per kind (`.shkr`) with its bar, all on one scale | trip sheet Kind |
| One part opened | a page inside the sheet (`shPgHead`): its head takes the place of the tabs (back, icon, name that opens a menu of the others, total), and the day bars show only that part | a kind, To price, To book |
| Order of a list | `shSort(f)`: one outlined pill that says the order now and opens the menu; by price the rows get a bar on one scale | every list of the trip sheet |
| Show only some | `.shfl` pills with how many each one has; one with none is left out | the page of a kind |
| Type a price | `priceDlg`: amount, currency, each person or all, what it makes in COP, "It's free", the guide's price; several in a row with Skip and Save and next | trip sheet |
| Who owes whom | **the money map** (`xpMap`): each debt a line in its owner's colour, as thick as it is large, running towards who is paid; a tap settles it | Split |
| A payment between two people | `.shtk` ticket: from, to, the amount | Split, Settle up |
| How something is shared | `.owsb`: one bar, a piece per person in their colour, with a handle between two of them where it can be changed | an expense, its editor |
| What a sum is made of | `.owmk` rows in `.owcm`: icon, name and detail, amount on the right; "By way of …" for what came through someone else | Settle up |
| Paid back bit by bit | `.shpr` row with `.shpb2` bar in `.owbk`: who owes, how much of it has come back, one button | an expense |
| What most forms do without | `.owmo` pills under the form; one opens its field, and stays black while it says something | the expense editor |
| An amount of money | an input with `data-amt`: commas come in while typing, sums work (`45,000+1,200`); `data-amt="rate"` for a rate, which keeps its decimals | everywhere money is typed |
| Choose one of a few ways to go on | `dlg()` with `.owwh` and `.owopt` rows | changing something that repeats |
| A booking's ticket | `tkCardOf(i)`: the filled `.tkt` in the colour of its kind, with the code in the torn-off strip (`.tkcd`); a stay goes from check in to check out | Tickets |
| A code on a stop or a card | `tkChip(i)`: a black `.chip.tkc.on`; white on a coloured ticket. "Add the booking" is the same pill in grey | Day, a place's card, editors |
| Something missing, to fill in | `.tkno` row with + at the end, one line under the other | Tickets |
| A row that asks for something at the top of a panel | `.tkkey`: icon, what to do, chevron | Tickets: the key |
| Weather | `ic('sun')` or `ic('rain')` with the degrees; "Usual" or "Forecast" in words | Day, a city's page |
| A person's colour | `xpCol(id)`; the same in every bar and line. Money coming in is `--ok-ink` with +, money going out `--accent-ink` with − | Split |
| Main action in a panel | `.pri` button (ink pill) | panel footers (`.pfoot`) |
| Secondary action | `.ghostb` (white, `--line` border) | "Share", "1 to book" |
| Icon-only action | `.ib` round icon button | editor and panel headers |
| A thing in the plan (draggable) | `.wchip` | day lanes, "No date yet" tray |
| Filter or tag | `.chip` | Explore filters, item tags |
| Form row | `.frow` with `.k` label | every panel form |
| Section in a panel | `.sec` with a `.sl` label | panels, editor |
| Nothing here yet | `.empty` with one sentence and one action | empty lists |
| Airline / option letter | `.alt` badge | flight and option rows |
| Ask for a name, a number, a link | `ask({title,label,value,ok})` in `ui.js`, resolves to the text or `null` | rename a route, add a city |
| Confirm something that removes | `sure({title,text,ok,danger:1})` in `ui.js`; the title is the question, the button repeats its verb | remove a person, start over |
| Something that takes a while | `busy({title,text})` in `ui.js`: a bar, what is going on, Cancel; `step(share,text)`, `end()`, `ready(title,button)` | Save PDF |
| Red main button | `.pri.dang` | only inside `sure()` |
| No connection, or changes not sent yet | `netBar()` in `ui.js`, one ink line above the header | whole app |
| Photo missing or still loading | nothing to do: `imgRetry` marks it `.wait` / `.bad` and the tile shows | every photo |
| What a view is and moving through it | the itinerary header: title, one line under it, ‹ › beside it; the views' switch, Places, `⋯` and close on the right | Day, Week, Trip, Places |
| Actions used now and then | the `⋯` button with `selMenu(at,rows,pick)` | zoom, hour line or list, city photos, Save as PDF |
| A stop on the desktop day line | `.dpc`: photo, its number on the map (`.dpn`), name, until when, price; between two stops the ways to get there (`hopRows`) | day, day plans |
| Rows of money | `.lkday`: the day's round number on the city's line, its total, and inside `.lkr` rows (`lkRow`): picture or kind icon, name, time, price; what is free is folded behind the day's head | trip sheet Day, Place and the page of a kind |
| Save something from a photo | `.xq` in the photo's corner: + saves, a green check when it is in the trip | Explore, ideas in Photos |
| A path on a map | `waySvg` (`ways.js`), never a line of your own: a ride is a solid band in its line's colour with white stops and its carriage; a taxi a plain dark line with its car; a guided walk green with white dots; any other walk grey dots; a fine dotted line is only a view of something. Faint dots mean the streets are not known yet. Each street is drawn once | trip map, Explore, day plans |
| Sheet over the map | the side panel (`#side`) on desktop, bottom sheet on phone | panels, trip sheet, Explore |

## The printed itinerary

`src/app/pdf.js` and `pdfday.js`. A4 landscape, in Spanish, with the app's colours and typeface.
- Sizes in points: 7 labels, 8 lists, 9 notes, 10.5 reading text, 28 a page's title, 46 a city's, 92 the cover. Nothing under 7.
- One colour a city, the same on the route, its opening, its weeks and its maps. Purple is only the hotel, orange a train, blue a flight.
- A name is never cut in the day's list. A map label may end in "…" because the list has the whole name.
- Nothing covers a pin, a label or another card: `pdfBook` keeps the places taken. What finds no place is left out of the map, never
  laid on top; the list still has it.
- A stop with no photo shows only its name. Never the city's photo, nor another place's, in its stead.
- Every train, flight and hotel of the day is in its list, day trips included.

## Before you ship a UI change

- `python3 tools/tokens.py` changes nothing (no raw values slipped in).
- Checked at 1280 × 800 and 375 × 812, in the real data, with no console errors.
- Every control can be reached with Tab, shows its focus ring and has a name (`aria-label` when it is only an icon).
- No browser `prompt()`, `confirm()` or `alert()`: use `ask()` and `sure()`.
- No new `!important`, no new `z-index` value outside the existing layers, no new font size.
