// Offline checks for the pure parts of both functions.
// Run: deno test supabase/functions/tests/   (no network, no key)

import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1";
import { assertPublic, Blocked, embedFor, isPrivateIp, parseMeta, providerOf } from "../unfurl/lib.ts";
import { readImage, readPlace, tidyAnswer } from "../whatsthis/lib.ts";
import { gate, makeRateLimiter } from "../_shared/http.ts";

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
