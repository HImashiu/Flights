# Edge Functions

These are three small server endpoints in the trip's Supabase project (`cuiutfjnqqoczwhvteyk`). Any key they need
stays in Supabase, so it never appears in the page.

| Function    | Call                                                 | Answer                                                         |
| ----------- | ---------------------------------------------------- | -------------------------------------------------------------- |
| `unfurl`    | `GET /functions/v1/unfurl?url=<link>`                | `{title, image, author, caption, provider, url, embed, hotel}` |
| `whatsthis` | `POST /functions/v1/whatsthis` `{image, lat?, lon?}` | `{name, local_name, what, why_it_matters, confidence, model}` |
| `place`     | `GET /functions/v1/place?q=<hotel>&lat=<city>&lon=<city>` | `{spot: {name, lat, lon, address, local, kind, osm} \| null}` |

All three functions:

- answer only `https://himashiu.github.io` and `http://localhost:8765`. Any other page, or a call with no `Origin`,
  gets 403.
- limit each IP address per minute: 30 calls to `unfurl` and 10 to `whatsthis`. Over the limit, they answer 429 with
  `Retry-After`.
- answer errors as JSON `{error: "..."}`, in words that can be shown to the user as they are.

## unfurl

- **YouTube** and **TikTok**: read from their public oEmbed endpoints, which need no key. `embed` is a player URL
  for an `<iframe>` (`youtube-nocookie.com/embed/…`, `tiktok.com/player/v1/…`).
- **Instagram** and **Xiaohongshu**: read from OpenGraph / Twitter meta tags. Both often show servers a login wall
  or an error page. The function sees this and returns the pasted link with `title`, `image` and `caption` set to
  `null`, so the app can show a plain link card. For Instagram, `embed` (`instagram.com/p/<code>/embed`) still works
  in an `<iframe>`. Xiaohongshu has no embed (`null`).
- **Any other page**: OpenGraph / Twitter meta tags, falling back to `<title>`. A link straight to an image returns
  that image.
- **Hotels**: a page that carries schema.org `Hotel` data (Trip.com, Booking and most hotel sites do) also returns
  `hotel: {name, address, rating, best, reviews, price: {text, v, cur}, photos}`. `price` is the page's own "from"
  price, not the price for the trip's dates. The stay form shows it with the site and the day it was read.
- **Trip.com**: its robots.txt keeps servers off `/hotels/detail/?hotelId=…` and `/m/…`, which is what its share
  button gives. Any Trip.com link with a hotel id is read from the hotel's public page
  `www.trip.com/hotels/<city>-hotel-detail-<id>/`, which robots.txt allows. A `trip.com/w/…` short link is followed
  only as far as the redirect that names the hotel id. A link with no hotel id gets a 400 that says so.
- Short links (`vm.tiktok.com`, `xhslink.com`, `youtu.be`, …) are followed one hop at a time, up to 6 hops. Every
  hop must be http(s) on a public address. Loopback, private, link-local (including `169.254.169.254`), CGNAT,
  multicast and IPv6 local ranges are refused, and so are names that resolve to them. URLs with a username or
  password, and ports other than 80/443/8080/8443, are refused too.
- The whole lookup has a 10 s limit (504 after that). At most 1.5 MB of a page is read.
- Results are kept for 6 hours, both in the function's memory (`X-Cache: hit|miss`) and through
  `Cache-Control: public, max-age=21600`.

## whatsthis

- `image`: a JPEG of at most 1.5 MB, as base64. A `data:image/jpeg;base64,…` URL also works, and so do PNG and WebP.
  `lat` and `lon` are optional. When given, they help tell which place the photo shows.
- It sends the photo to Anthropic's Messages API, model `claude-opus-5-5` at effort `low`. The answer must follow a
  JSON schema (structured outputs). Server-side refusal fallback is on (`fallbacks: "default"`).
- `why_it_matters` is up to three short lines separated by `\n`. `confidence` is `"high"`, `"medium"` or `"low"`.
- Until the key is set it answers **503 `{error: "needs the AI key"}`**. If Anthropic rejects the key, it answers 503
  "The AI key was refused".
- Photos are not stored. Each call costs a little on the Anthropic account.

## Deploy (you run these)

Both are deployed (JWT check off): `unfurl` version 2 on 15 Dec 2026 (hotels), `whatsthis` version 1 on 13 Dec 2026. Run these again only after changing a function.

You need the Supabase CLI: `npm i -g supabase`, or put `npx supabase` in front of each command. Open a terminal in the
repository folder:

```powershell
supabase login
```

```powershell
supabase link --project-ref cuiutfjnqqoczwhvteyk
```

```powershell
supabase functions deploy unfurl --no-verify-jwt
```

```powershell
supabase functions deploy whatsthis --no-verify-jwt
```

`--no-verify-jwt` is needed because the page calls with the publishable key (`sb_publishable_…`), which is not a JWT.
The origin allow-list and the rate limit protect the functions instead. If the CLI asks for Docker, add `--use-api`
to each deploy command.

### The AI key (only for whatsthis)

Paste the key yourself. Nobody else needs to see it:

1. Supabase dashboard → project **cuiutfjnqqoczwhvteyk** → **Edge Functions** → **Secrets**
   (`https://supabase.com/dashboard/project/cuiutfjnqqoczwhvteyk/functions/secrets`).
2. Add a secret named `ANTHROPIC_API_KEY` and paste the key from `https://platform.claude.com/settings/keys` as its
   value. Save.

The function reads it on its next call; you don't need to deploy again. To set it from the terminal instead, run
`supabase secrets set ANTHROPIC_API_KEY=<paste>` (the key stays in your shell history).

### Check after deploying

```powershell
curl.exe -H "Origin: https://himashiu.github.io" "https://cuiutfjnqqoczwhvteyk.supabase.co/functions/v1/unfurl?url=https%3A%2F%2Fyoutu.be%2FdQw4w9WgXcQ"
```

## Local tests

You need [Deno](https://deno.com) 2:

```powershell
deno test --no-lock supabase/functions/tests/
```

```powershell
deno check --no-lock supabase/functions/unfurl/index.ts supabase/functions/whatsthis/index.ts
```

To try a function on `http://localhost:8000` without Supabase, run
`deno run --allow-net --allow-env --allow-read --allow-sys supabase/functions/unfurl/index.ts`. You can also run
`supabase functions serve`, which needs Docker.

## Client snippet (not wired into the app yet)

This is a sketch of `src/lib-server.js`. It uses `SYNC_CFG` from `src/app/share.js`:

```js
// Server helpers: link cards and "what's this?" for photos. Needs SYNC_CFG (share.js).
const FN_BASE = `${SYNC_CFG.url}/functions/v1`;
const FN_HEADERS = { apikey: SYNC_CFG.key };

// -> {title, image, author, caption, provider, url, embed}; throws Error(message) on failure
async function unfurlLink(link) {
  const r = await fetch(`${FN_BASE}/unfurl?url=${encodeURIComponent(link)}`, { headers: FN_HEADERS });
  const j = await r.json().catch(() => ({ error: `Server error ${r.status}` }));
  if (!r.ok) throw new Error(j.error || `Server error ${r.status}`);
  return j;
}

// Shrinks a photo (File/Blob) to a JPEG under 1.5 MB, then asks what it shows.
// -> {name, local_name, what, why_it_matters, confidence}; 503 "needs the AI key" until the secret is set
async function whatsThis(file, lat, lon) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.85, dataUrl;
  do {
    dataUrl = c.toDataURL("image/jpeg", q);
    q -= 0.1;
  } while (dataUrl.length > 1.9e6 && q > 0.3); // ~1.4 MB of JPEG
  const body = { image: dataUrl.split(",")[1] };
  if (Number.isFinite(lat) && Number.isFinite(lon)) Object.assign(body, { lat, lon });
  const r = await fetch(`${FN_BASE}/whatsthis`, {
    method: "POST",
    headers: { ...FN_HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({ error: `Server error ${r.status}` }));
  if (!r.ok) throw new Error(j.error || `Server error ${r.status}`);
  return j;
}
```

## What was tested (2026-12-13, Deno 2.9.9 on Windows, before deploying)

- `deno check` and `deno lint` pass on both functions. The `whatsthis` request was type-checked against
  `@anthropic-ai/sdk` 0.137.
- `deno test supabase/functions/tests/`: 7 offline tests pass. They cover private-IP and SSRF refusals, provider
  detection and embed URLs, meta-tag parsing, photo validation, tidying of answers, and origin / method / rate-limit
  handling.
- `unfurl` was served locally and called with real links:
  - YouTube (`watch` and `youtu.be`, which redirects) returned the title, author, thumbnail and embed. A second
    call was served from the cache.
  - A TikTok video returned its embed.
  - Instagram and Xiaohongshu hit login walls and error pages. They returned the plain link and the Instagram
    embed, as described above.
  - github.com and japan-guide.com returned their OpenGraph cards, and a direct image link returned that image.
  - Loopback, `localhost`, `169.254.169.254`, `file:` and a non-standard port were refused.
  - Other origins and calls with no origin got 403. The preflight got 204, and call 31 within a minute got 429.
- `whatsthis` was served locally:
  - With no key: 503 "needs the AI key".
  - With a dummy key: wrong origin 403, GET 405, bad JSON 400, a GIF 400, a 2 MB body 400, and Anthropic's
    rejection of the key mapped to 503 "The AI key was refused". Call 11 within a minute got 429.
- **Not tested:** a real Anthropic call (no key was used), `supabase functions serve` (no Supabase CLI or Docker on
  this machine) and the deployed functions. A real TikTok short link and a public Xiaohongshu post were not tried
  either: the links used were made up. Check these after you deploy and set the key.

## place

- Finds a stay on the map from its name and its city's point: OpenStreetMap's Nominatim, searched within about 40 km
  of the city. The answer is a place to stay (`tourism=hotel`, `hostel`, `guest_house`, …) whose name has at least half
  of the asked words, nearest the city on a tie, or `null` when none fits. `local` is its Japanese or Chinese name, for
  taxi drivers.
- Nominatim's usage policy asks for an app name and at most one request a second: the function sends
  `trip-planner-place/1.0` and waits between requests. Answers are kept for a day. 20 calls a minute per IP.
- The app calls it for a stay with no place of its own, after the stay's link (`unfurl`, which now also returns the
  page's own `hotel.lat`/`hotel.lon`) gave none.
