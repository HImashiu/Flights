// Offline checks for the pure parts of both functions.
// Run: deno test supabase/functions/tests/   (no network, no key)

import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1";
import { assertPublic, Blocked, embedFor, hotelGeo, isPrivateIp, parseHotel, parseMeta, parsePrice, providerOf, tripHotelUrl } from "../unfurl/lib.ts";
import { readImage, readPlace, tidyAnswer } from "../whatsthis/lib.ts";
import { gate, makeRateLimiter } from "../_shared/http.ts";
import { nameScore, pickSpot, readQuery, searchUrl } from "../place/lib.ts";

Deno.test("private and loopback addresses are refused", () => {
  for (
    const ip of [
      "127.0.0.1",
      "10.1.2.3",
      "192.168.0.1",
      "172.20.0.1",
      "169.254.169.254",
      "0.0.0.0",
      "100.64.0.1",
      "::1",
      "::",
      "fd00::1",
      "fe80::1",
      "::ffff:127.0.0.1",
    ]
  ) {
    assert(isPrivateIp(ip), ip);
  }
  for (const ip of ["8.8.8.8", "142.250.72.14", "2606:4700::1111"]) assert(!isPrivateIp(ip), ip);
});

Deno.test("assertPublic blocks bad links without touching DNS", async () => {
  for (
    const u of [
      "http://localhost/",
      "http://127.0.0.1/",
      "http://[::1]/",
      "file:///etc/passwd",
      "ftp://x.com/",
      "http://intranet/",
      "http://user:pw@example.com/",
      "http://example.com:22/",
      "http://169.254.169.254/latest/meta-data/",
      "http://2130706433/",
    ]
  ) {
    await assertRejects(() => assertPublic(new URL(u)), Blocked, undefined, u);
  }
});

Deno.test("providers and embeds", () => {
  assertEquals(providerOf("www.youtube.com"), "youtube");
  assertEquals(providerOf("youtu.be"), "youtube");
  assertEquals(providerOf("vm.tiktok.com"), "tiktok");
  assertEquals(providerOf("www.instagram.com"), "instagram");
  assertEquals(providerOf("xhslink.com"), "xiaohongshu");
  assertEquals(providerOf("www.xiaohongshu.com"), "xiaohongshu");
  assertEquals(providerOf("example.org"), "web");
  assertEquals(
    embedFor("youtube", new URL("https://youtu.be/dQw4w9WgXcQ?t=3")),
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
  );
  assertEquals(
    embedFor("youtube", new URL("https://www.youtube.com/shorts/abcDEF12345")),
    "https://www.youtube-nocookie.com/embed/abcDEF12345",
  );
  assertEquals(
    embedFor("tiktok", new URL("https://www.tiktok.com/@a.b/video/7301234567890123456")),
    "https://www.tiktok.com/player/v1/7301234567890123456",
  );
  assertEquals(
    embedFor("instagram", new URL("https://www.instagram.com/reel/Cx1y2Z3/?igsh=1")),
    "https://www.instagram.com/reel/Cx1y2Z3/embed",
  );
  assertEquals(embedFor("xiaohongshu", new URL("https://www.xiaohongshu.com/explore/65a1")), null);
});

Deno.test("meta tags in any attribute order, entities decoded", () => {
  const m = parseMeta(`<html><head><title> Hi &amp; bye </title>
    <meta content="Tom &quot;T&quot; &#x5929;" property="og:title">
    <meta name='description' content='plain'>
    <meta property="og:image" content="/a.jpg" /></head></html>`);
  assertEquals(m["og:title"], 'Tom "T" 天');
  assertEquals(m["description"], "plain");
  assertEquals(m["og:image"], "/a.jpg");
  assertEquals(m["<title>"], "Hi & bye");
});

const JPEG = btoa(String.fromCharCode(0xff, 0xd8, 0xff, 0xe0, ...new Array(200).fill(0)));

Deno.test("photo input", () => {
  assertEquals((readImage(JPEG) as { type: string }).type, "image/jpeg");
  assertEquals((readImage("data:image/jpeg;base64," + JPEG) as { type: string }).type, "image/jpeg");
  assert("error" in readImage(""));
  assert("error" in readImage("not base64!"));
  assert("error" in readImage(btoa("GIF89a" + "x".repeat(200))));
  assert("error" in readImage("A".repeat(2_100_000)));
  assertEquals(readPlace(39.88228, 116.40661), { lat: 39.8823, lon: 116.4066 });
  assertEquals(readPlace("35.0", "135.7"), { lat: 35, lon: 135.7 });
  assertEquals(readPlace(99, 0), null);
  assertEquals(readPlace(undefined, 1), null);
});

Deno.test("answers are tidied to three lines", () => {
  const a = tidyAnswer(
    JSON.stringify({
      name: " Temple of Heaven ",
      local_name: "天坛 (Tiāntán)",
      what: "x",
      why_it_matters: "a\nb\n\nc\nd",
      confidence: "sure",
    }),
  )!;
  assertEquals(a.name, "Temple of Heaven");
  assertEquals(a.why_it_matters, "a\nb\nc");
  assertEquals(a.confidence, "low");
  assertEquals(tidyAnswer("nope"), null);
  assertEquals(tidyAnswer(JSON.stringify({ name: "" })), null);
});

Deno.test("gate: origins, method, rate limit", () => {
  const lim = makeRateLimiter(2);
  const req = (origin: string | null, method = "GET") =>
    new Request("http://x/", { method, headers: origin ? { Origin: origin, "x-forwarded-for": "1.2.3.4" } : {} });
  assertEquals(gate(req("https://evil.example"), "GET", lim).stop?.status, 403);
  assertEquals(gate(req(null), "GET", lim).stop?.status, 403);
  assertEquals(gate(req("https://himashiu.github.io", "OPTIONS"), "GET", lim).stop?.status, 204);
  assertEquals(gate(req("http://localhost:8765", "POST"), "GET", lim).stop?.status, 405);
  assertEquals(gate(req("https://himashiu.github.io"), "GET", lim).stop, null);
  assertEquals(gate(req("https://himashiu.github.io"), "GET", lim).stop, null);
  assertEquals(gate(req("https://himashiu.github.io"), "GET", lim).stop?.status, 429);
});

Deno.test("Trip.com hotel links become the hotel's public page", () => {
  assertEquals(
    tripHotelUrl(new URL("https://us.trip.com/hotels/detail/?cityEnName=Shanghai&hotelId=425378&checkIn=2027-06-20")),
    "https://www.trip.com/hotels/shanghai-hotel-detail-425378/",
  );
  assertEquals(
    tripHotelUrl(new URL("https://www.trip.com/hotels/shanghai-hotel-detail-7270168/w-shanghai-the-bund/")),
    "https://www.trip.com/hotels/shanghai-hotel-detail-7270168/",
  );
  assertEquals(tripHotelUrl(new URL("https://www.trip.com/m/hotels/detail?hotelId=7270168")), "https://www.trip.com/hotels/hotel-hotel-detail-7270168/");
  assertEquals(tripHotelUrl(new URL("https://www.trip.com/flights/")), null);
  assertEquals(tripHotelUrl(new URL("https://example.com/hotels/detail/?hotelId=1")), null);
});

Deno.test("prices and a page's Hotel data", () => {
  assertEquals(parsePrice("US$171"), { text: "US$171", v: 171, cur: "USD" });
  assertEquals(parsePrice("CN¥1,234")?.cur, "CNY");
  assertEquals(parsePrice("JPY 23,000")?.v, 23000);
  const html = `<script type="application/ld+json">{"@type":"Hotel","name":"W Shanghai - The Bund",
    "address":{"streetAddress":"No. 66 Lvshun Road, Shanghai"},"image":"https://ak-d.tripcdn.com/images/a_R_960_660_R5_D.jpg",
    "aggregateRating":{"bestRating":10,"reviewCount":"2983","ratingValue":"9.2"},"priceRange":"From US$323"}</script>
    <img src="https://ak-d.tripcdn.com/images/b_Z_1280_853_R50_Q90.jpg">`;
  const h = parseHotel(html, "https://www.trip.com/hotels/shanghai-hotel-detail-7270168/")!;
  assertEquals(h.name, "W Shanghai - The Bund");
  assertEquals(h.rating, 9.2);
  assertEquals(h.reviews, 2983);
  assertEquals(h.price, { text: "From US$323", v: 323, cur: "USD" });
  assertEquals(h.photos.length, 2);
  assertEquals(parseHotel("<p>no data</p>", "https://example.com/"), null);
});

Deno.test("a hotel page's own place: geo, latitude/longitude, or its map link", () => {
  assertEquals(hotelGeo({ geo: { "@type": "GeoCoordinates", latitude: "35.7303", longitude: 139.7122 } }), [35.7303, 139.7122]);
  assertEquals(hotelGeo({ latitude: 31.2304, longitude: 121.4737 }), [31.2304, 121.4737]);
  assertEquals(hotelGeo({ hasMap: "https://maps.example.com/?center=39.9042,116.4074&zoom=15" }), [39.9042, 116.4074]);
  assertEquals(hotelGeo({ geo: { latitude: 0, longitude: 0 } }), null);
  assertEquals(hotelGeo({ name: "No place" }), null);
});

Deno.test("place: the hotel that the name means, near the city", () => {
  const rows = [
    { lat: "35.70", lon: "139.75", name: "Sakura Cafe", category: "amenity", type: "cafe", namedetails: { name: "サクラカフェ" } },
    {
      lat: "35.72718",
      lon: "139.71061",
      name: "Sakura Hotel Ikebukuro",
      category: "tourism",
      type: "hotel",
      osm_type: "node",
      osm_id: 42,
      namedetails: { name: "サクラホテル池袋", "name:en": "Sakura Hotel Ikebukuro" },
      address: { house_number: "2-40-7", road: "Ikebukuro", suburb: "Toshima", city: "Tokyo" },
    },
  ];
  const s = pickSpot(rows, "Sakura Hotel Ikebukuro", 35.68, 139.76)!;
  assertEquals(s.lat, 35.72718);
  assertEquals(s.local, "サクラホテル池袋");
  assertEquals(s.osm, "node/42");
  assert(s.address!.includes("Toshima"));
  assertEquals(pickSpot(rows, "Park Hyatt", 35.68, 139.76), null);
  assert(nameScore("Hotel Sakura Ikebukuro", "Sakura Hotel Ikebukuro") === 1);
  assert(searchUrl("Sakura Hotel", 35.68, 139.76).includes("bounded=1"));
  assert("error" in readQuery(new URL("https://x/place?q=&lat=1&lon=2")));
});
