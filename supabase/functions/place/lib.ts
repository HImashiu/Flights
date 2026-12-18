// place: the pure parts. Picks the hotel that a name means from OpenStreetMap's Nominatim answers,
// near the trip's city, and the name to show a taxi driver.

export type Spot = {
  name: string;
  lat: number;
  lon: number;
  address: string | null;
  local: string | null; // the name in Japanese or Chinese, for taxi drivers
  kind: string | null; // hotel, hostel, guest_house, …
  osm: string | null; // node/123, way/456
};

export const NOMINATIM = "https://nominatim.openstreetmap.org/search";
// Nominatim asks every app to name itself and to send at most one request a second
export const UA = "trip-planner-place/1.1 (+https://github.com/HImashiu/Flights)";
export const PHOTON = "https://photon.komoot.io/api/";
const LODGING = /^(hotel|hostel|guest_house|motel|apartment|chalet|resort)$/;
const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;

/** The search for one hotel: its name (and street, when known) within about 40 km of the city. */
export function searchUrl(q: string, lat: number, lon: number, lang = "en"): string {
  const d = 0.35;
  const u = new URL(NOMINATIM);
  u.searchParams.set("q", q);
  u.searchParams.set("format", "jsonv2");
  u.searchParams.set("limit", "8");
  u.searchParams.set("namedetails", "1");
  u.searchParams.set("addressdetails", "1");
  u.searchParams.set("viewbox", [lon - d, lat + d, lon + d, lat - d].map((x) => x.toFixed(4)).join(","));
  u.searchParams.set("bounded", "1");
  u.searchParams.set("accept-language", lang);
  return u.toString();
}

const words = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff]+/g, " ").trim()
    .split(" ").filter((w) => w && !/^(the|hotel|hotels|inn|by|and|de|of)$/.test(w));

/** How well an answer's name matches what was asked: the share of the asked words it has. */
export function nameScore(asked: string, got: string): number {
  const a = words(asked), g = new Set(words(got));
  if (!a.length) return 0;
  return a.filter((w) => g.has(w)).length / a.length;
}

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>;

/** The best answer: a place to stay whose name matches, nearest the city on a tie. Null when none fits. */
export function pickSpot(rows: Row[], asked: string, lat: number, lon: number): Spot | null {
  const d = (r: Row) => Math.hypot(Number(r.lat) - lat, (Number(r.lon) - lon) * Math.cos(lat * Math.PI / 180));
  const scored = rows.filter((r) => Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lon))).map((r) => {
    const nd = r.namedetails || {};
    const names = [r.name, nd.name, nd["name:en"], nd["name:ja"], nd["name:zh"], nd["name:zh-Hans"], nd["name:ja-Latn"]].filter(Boolean);
    const s = Math.max(0, ...names.map((n: string) => nameScore(asked, n)));
    const lodging = (r.category === "tourism" || r.class === "tourism") && LODGING.test(String(r.type));
    return { r, s, lodging };
  }).filter((x) => x.s >= 0.5 && (x.lodging || x.s >= 0.99));
  if (!scored.length) return null;
  scored.sort((a, b) => (b.lodging ? 1 : 0) - (a.lodging ? 1 : 0) || b.s - a.s || d(a.r) - d(b.r));
  const { r } = scored[0];
  const nd = r.namedetails || {};
  const local = [nd["name:ja"], nd["name:zh-Hans"], nd["name:zh"], nd.name].find((n) => n && CJK.test(n)) || null;
  const a = r.address || {};
  const street = [a.house_number, a.road].filter(Boolean).join(" ");
  const address = [street, a.neighbourhood || a.quarter || a.suburb, a.city_district || a.city || a.town].filter(Boolean).join(", ") ||
    String(r.display_name || "").split(", ").slice(0, 3).join(", ") || null;
  return {
    name: String(nd["name:en"] || r.name || nd.name || asked).slice(0, 160),
    lat: Math.round(Number(r.lat) * 1e5) / 1e5,
    lon: Math.round(Number(r.lon) * 1e5) / 1e5,
    address: address ? address.slice(0, 200) : null,
    local: local ? String(local).slice(0, 80) : null,
    kind: r.type ? String(r.type) : null,
    osm: r.osm_type && r.osm_id ? `${r.osm_type}/${r.osm_id}` : null,
  };
}

/** The same search on Photon (komoot's OpenStreetMap search), tried when Nominatim turns the server away. */
export function photonUrl(q: string, lat: number, lon: number): string {
  const d = 0.35;
  const u = new URL(PHOTON);
  u.searchParams.set("q", q);
  u.searchParams.set("lat", lat.toFixed(4));
  u.searchParams.set("lon", lon.toFixed(4));
  u.searchParams.set("limit", "8");
  u.searchParams.set("bbox", [lon - d, lat - d, lon + d, lat + d].map((x) => x.toFixed(4)).join(","));
  return u.toString();
}

/** Photon's GeoJSON answers as rows shaped like Nominatim's, so pickSpot reads both. */
// deno-lint-ignore no-explicit-any
export function photonRows(js: any): Record<string, any>[] {
  const fs = js && Array.isArray(js.features) ? js.features : [];
  // deno-lint-ignore no-explicit-any
  return fs.map((f: any) => {
    const p = f.properties || {}, c = (f.geometry && f.geometry.coordinates) || [];
    const t = { N: "node", W: "way", R: "relation" } as Record<string, string>;
    return {
      name: p.name, lat: c[1], lon: c[0], category: p.osm_key, type: p.osm_value,
      namedetails: {},
      address: { house_number: p.housenumber, road: p.street, suburb: p.district || p.locality, city: p.city },
      osm_type: t[p.osm_type] || null, osm_id: p.osm_id || null,
    };
  });
}

/** Reads ?q=&lat=&lon= and checks them. */
export function readQuery(u: URL): { q: string; lat: number; lon: number } | { error: string } {
  const q = (u.searchParams.get("q") || "").trim().replace(/\s+/g, " ");
  const lat = Number(u.searchParams.get("lat")), lon = Number(u.searchParams.get("lon"));
  if (!q) return { error: "Add ?q=<hotel name>" };
  if (q.length > 160) return { error: "That name is too long" };
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return { error: "Add the city's ?lat= and ?lon=" };
  }
  return { q, lat, lon };
}
