// unfurl: turns a pasted link into a small card for the trip planner.
//
//   GET /functions/v1/unfurl?url=<link>
//   200 { title, image, author, caption, provider, url, embed, hotel }
//   4xx/5xx { error }
//
// YouTube and TikTok are read through their public oEmbed endpoints; Instagram,
// Xiaohongshu and every other page through OpenGraph / Twitter meta tags. Short
// links (vm.tiktok.com, xhslink.com, youtu.be, ...) are followed hop by hop, and
// every hop is checked so the function never fetches a private or loopback address.
// A hotel page's own schema.org data (name, address, rating, "from" price, photos) comes
// back as `hotel`. Trip.com hotel links, short or long, are read from the hotel's public page,
// the one its robots.txt lets servers read.
// No key is needed.

import { gate, jsonReply, makeRateLimiter } from "../_shared/http.ts";
import { Blocked, cacheGet, cachePut, TIMEOUT_MS, unfurl } from "./lib.ts";

const limited = makeRateLimiter(30);

Deno.serve(async (req) => {
  const { stop, cors } = gate(req, "GET", limited);
  if (stop) return stop;

  const raw = new URL(req.url).searchParams.get("url")?.trim() || "";
  if (!raw) return jsonReply({ error: "Add ?url=<link>" }, 400, cors);
  if (raw.length > 2048) return jsonReply({ error: "That link is too long" }, 400, cors);
  let input: URL;
  try {
    input = new URL(/^[a-z][\w+.-]*:/i.test(raw) ? raw : `https://${raw}`);
  } catch (_) {
    return jsonReply({ error: "That is not a link" }, 400, cors);
  }
  if (input.protocol !== "http:" && input.protocol !== "https:") {
    return jsonReply({ error: "Only http and https links" }, 400, cors);
  }
  input.hash = "";
  const key = input.toString();
  const cacheHeaders = { "Cache-Control": "public, max-age=21600" };

  const hit = cacheGet(key);
  if (hit) return jsonReply(hit, 200, cors, { ...cacheHeaders, "X-Cache": "hit" });

  try {
    const card = await unfurl(key, AbortSignal.timeout(TIMEOUT_MS));
    cachePut(key, card);
    return jsonReply(card, 200, cors, { ...cacheHeaders, "X-Cache": "miss" });
  } catch (e) {
    if (e instanceof Blocked) return jsonReply({ error: e.message }, 400, cors);
    if (e instanceof DOMException && (e.name === "TimeoutError" || e.name === "AbortError")) {
      return jsonReply({ error: "The page took too long to answer" }, 504, cors);
    }
    return jsonReply({ error: "Could not read that page" }, 502, cors);
  }
});
