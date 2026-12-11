# Live sync between phones (waiting for your go-ahead)

The planner works today without any server: each phone keeps its own copy, and you share with
**Share → Copy link** (the plan travels inside the link) or **Save file / Open file**. Opening a
shared copy merges it: new items are added, the newer copy wins where both changed, nothing is deleted.

Live sync (everyone sees changes in seconds) is written and switched off. It needs a small
database, which needs your permission because it lives in your Supabase account.

## What to decide

1. **Which Supabase project.** Your account has one project, `ddes-panel`, in the DDES
   organization (your business, free plan). Options:
   - a new free project just for the trip (cleanest; the free plan allows two active projects), or
   - one extra table in `ddes-panel` (no new project, but it mixes the trip with business data).
2. **Who can write.** The simple setup below lets anyone who has the page write to the one trip row
   (the page is public on GitHub Pages, but nobody finds the trip unless they know it exists).
   If you want sign-in (email magic link per traveller), say so and it can be added on top.

## Steps once you say yes (about 5 minutes)

1. In the chosen project, open **SQL editor** and run `supabase/schema.sql` from this repository.
2. In **Project settings → API**, copy the **Project URL** and the **publishable (anon) key**.
   Both are meant to be public; do not use the service-role key.
3. Put them in `src/app/share.js`:
   ```js
   const SYNC_CFG={url:'https://YOUR-PROJECT.supabase.co',key:'YOUR-ANON-KEY',trip:'china-japan-2027'};
   ```
4. Run `python3 build.py`, commit, push. Every phone that opens the site then syncs every 15 seconds
   and right after each change (changes made offline are sent when the phone is back online).

## What is stored

One row: the whole trip as JSON (cities, items, votes, comments, to-dos, chat, drawings). Photos you
upload are stored inside the trip on each phone and in saved files, but **not** sent to the database
(they would make every sync slow). Photo links (https addresses) are synced. Moving uploaded photos to
Supabase Storage is the next step if you want them shared too.
