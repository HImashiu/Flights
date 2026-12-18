// place: finds a hotel on the map from its name and the city it is in.
//
//   GET /functions/v1/place?q=<hotel name>&lat=<city lat>&lon=<city lon>
//   200 { spot: { name, lat, lon, address, local, kind, osm } }   or   200 { spot: null } when nothing fits
//   4xx/5xx { error }
//
// It asks OpenStreetMap's Nominatim (and Photon when Nominatim turns it away), named as this app and at most once a second, as its usage policy asks,
// and keeps answers for a day. The app calls it for a stay that has no place of its own yet. No key is needed.

import { gate, jsonReply, makeRateLimiter } from "../_shared/http.ts";
import { photonRows, photonUrl, pickSpot, readQuery, searchUrl, type Spot, UA } from "./lib.ts";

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
  const ask = (u: string) => fetch(u, { headers: { "User-Agent": UA, "Accept": "application/json" }, signal: AbortSignal.timeout(8000) });
  let spot: Spot | null = null, answered = false;
  try {
    const r = await ask(searchUrl(p.q, p.lat, p.lon));
    if (r.ok) {
      const rows = await r.json();
      spot = Array.isArray(rows) ? pickSpot(rows, p.q, p.lat, p.lon) : null;
      answered = true;
    } else console.log(`nominatim answered ${r.status}`);
  } catch (e) {
    console.log(`nominatim failed: ${(e as Error).name}`);
  }
  // Nominatim may turn away servers like this one; Photon reads the same OpenStreetMap data
  if (!spot) {
    try {
      const r = await ask(photonUrl(p.q, p.lat, p.lon));
      if (r.ok) {
        spot = pickSpot(photonRows(await r.json()), p.q, p.lat, p.lon);
        answered = true;
      } else console.log(`photon answered ${r.status}`);
    } catch (e) {
      console.log(`photon failed: ${(e as Error).name}`);
    }
  }
  if (!answered) return jsonReply({ error: "The map search did not answer" }, 502, cors);
  if (cache.size > 2000) cache.clear();
  cache.set(key, { at: Date.now(), spot });
  return jsonReply({ spot }, 200, cors, { "Cache-Control": "public, max-age=86400", "X-Cache": "miss" });
});
