# Live sync between phones

Live sync is **on**. Every phone that opens the planner reads and writes one shared row in a
Supabase project (`cuiutfjnqqoczwhvteyk`, region us-west-2), created for this trip only.

## How it works

- The whole trip is stored as JSON in the table `public.trips`, in the row `china-japan-2027`
  (see `supabase/schema.sql`).
- After an edit a phone sends within about a second, then nudges the others over Supabase Realtime
  (a broadcast on the channel `trip-china-japan-2027`; only the nudge travels there, never the trip),
  and they pull at once. Without that connection a phone checks every 15 seconds (every 60 while it is
  connected; it asks when the trip was last saved, and downloads it only if that changed), when it comes back to the screen, and before it sends its own change.
- A copy opened from localhost only reads the shared trip; add `?sync=1` to the address to write.
- Copies are merged item by item, so two people editing at once both keep their work. Every item,
  to-do and setting (the city list, budget, choices…) carries its own edit time (`u` on items, `fu`
  for settings), and where both changed the same thing, the later edit of that thing wins. Run
  `node tests/sync.test.js` to check this after changing `share.js`.
- Deletions are remembered (`gone` in the trip), so a deleted item does not come back from
  another phone. Undo brings it back everywhere.
- A phone that only has the sample trip takes the shared copy as it is. A phone that already
  had its own copy merges it in, and matching items are kept once.
- With no connection, the phone keeps working and sends its changes when it is back online.

## What is stored

The cities, items, votes, comments, to-dos, chat, drawings, payments and settings. Photos you
upload stay on the phone and in saved files; photo links (https) are shared. Moving uploads to
Supabase Storage is the next step if you want them shared too.

## Tickets

Booking codes, seats and ticket files are encrypted on the phone before they are stored (AES-GCM, `src/app/wallet.js`). The key is
made by the first ticket and never goes to the server: it travels from phone to phone in a link (`…#k=<key>`), which the page takes out of
the address as soon as it opens. Whoever has that link can read the tickets. `T.lock.id` is a fingerprint of the key in use, so a phone
knows whether it has the right one. If every phone loses the key, "Nobody has it" starts again with a new one and the old codes are gone.

- Codes and seats are small and travel inside the trip (`T.tix`).
- Files (a photo, or the pages of a PDF as pictures, under 300 KB each) are kept on each phone, so they open with no signal, and pass
  between phones through the table `public.trip_files`, one encrypted row each (`supabase/schema.sql`; at most 300). A row missing on the
  server is sent again by a phone that has it.
- **Without that table** everything else works: a file stays on the phone that added it, and the ticket says so. The table is made by
  running `supabase/schema.sql` again (it can be run any number of times).

## Access

The page uses the project's publishable key, which is meant to be public. The table's row-level
security only allows reading and writing this one trip's row: anyone who has the page can edit
the trip, the same as with the share link. Add sign-in later if that should change.

## Moving it

To use another project: run `supabase/schema.sql` there, put its URL and publishable key in
`SYNC_CFG` in `src/app/share.js`, then run `python3 build.py`, commit and push.
