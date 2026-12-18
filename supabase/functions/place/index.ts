// place: finds a hotel on the map from its name and the city it is in.
//
//   GET /functions/v1/place?q=<hotel name>&lat=<city lat>&lon=<city lon>
//   200 { spot: { name, lat, lon, address, local, kind, osm } }   or   200 { spot: null } when nothing fits
//   4xx/5xx { error }
//
// It asks OpenStreetMap's Nominatim, named as this app and at most once a second, as its usage policy asks,
// and keeps answers for a day. The app calls it for a stay that has no place of its own yet. No key is needed.

import { gate, jsonReply, makeRateLimiter } from "../_shared/http.ts";
import { pickSpot, readQuery, searchUrl, type Spot, UA } from "./lib.ts";

const limited = makeRateLimiter(20);
const cache = new Map<string, { at: number; spot: Spot | null }>();
let last = 0;

Deno.serve(async (req) => {
  const { stop, cors } = gate(req, "GET", limited);
  if (stop) return stop;
  const p = readQuery(new URL(req.url));
  if ("error" in p) return jsonReply({ error: p.error }, 400, cors);
  const key = `${p.q.toLowerCase()}|${p.lat.toFixed(2)}|${p.lon.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 86_400_000) return jsonReply({ spot: hit.spot }, 200, cors, { "X-Cache": "hit" });
  // one request a second to Nominatim from this isolate
  const wait = last + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  last = Date.now();
  try {
    const r = await fetch(searchUrl(p.q, p.lat, p.lon), { headers: { "User-Agent": UA, "Accept": "application/json" }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return jsonReply({ error: "The map search did not answer" }, 502, cors);
    const rows = await r.json();
    const spot = Array.isArray(rows) ? pickSpot(rows, p.q, p.lat, p.lon) : null;
    if (cache.size > 2000) cache.clear();
    cache.set(key, { at: Date.now(), spot });
    return jsonReply({ spot }, 200, cors, { "Cache-Control": "public, max-age=86400", "X-Cache": "miss" });
  } catch (_) {
    return jsonReply({ error: "The map search did not answer" }, 504, cors);
  }
});
