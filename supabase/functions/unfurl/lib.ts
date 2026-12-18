// Logic for the unfurl function (see index.ts). Kept apart so tests can import it
// without starting a server.

export const CACHE_MS = 6 * 60 * 60 * 1000;
export const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 6;
const MAX_HTML_BYTES = 1_500_000;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 trip-planner-unfurl/1.0";

export type Card = {
  title: string | null;
  image: string | null;
  author: string | null;
  caption: string | null;
  provider: string;
  url: string;
  embed: string | null;
  hotel?: Hotel | null;
};

/** A hotel page's own schema.org "Hotel" data, when it has one. */
export type Hotel = {
  name: string | null;
  address: string | null;
  rating: number | null;
  best: number | null;
  reviews: number | null;
  price: { text: string; v: number | null; cur: string | null } | null;
  photos: string[];
  /** where the page puts the hotel: schema.org geo, or the centre of its map link */
  lat?: number | null;
  lon?: number | null;
};

const cache = new Map<string, { at: number; card: Card }>();
export function cacheGet(key: string): Card | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_MS) {
    cache.delete(key);
    return null;
  }
  return hit.card;
}
export function cachePut(key: string, card: Card) {
  if (cache.size >= 500) cache.delete(cache.keys().next().value!); // oldest first
  cache.set(key, { at: Date.now(), card });
}

// ---------- SSRF guard ----------

export class Blocked extends Error {}

function ipv4Private(ip: string): boolean {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true; // odd forms: refuse
  const [a, b] = p;
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local, cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && p[2] === 0) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

function ipv6Private(ip: string): boolean {
  const s = ip.toLowerCase().replace(/^\[|\]$/g, "");
  if (s === "::" || s === "::1") return true;
  const mapped = s.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return ipv4Private(mapped[1]);
  if (/^::ffff:[0-9a-f]+:[0-9a-f]+$/.test(s)) return true; // hex-form mapped v4: refuse
  const first = parseInt(s.split(":")[0] || "0", 16);
  return (
    (first & 0xfe00) === 0xfc00 || // fc00::/7 unique local
    (first & 0xffc0) === 0xfe80 || // fe80::/10 link-local
    (first & 0xff00) === 0xff00 || // multicast
    s.startsWith("64:ff9b:") || // NAT64 can reach v4 private space
    s.startsWith("2002:") // 6to4 embeds a v4 address
  );
}

export function isPrivateIp(ip: string): boolean {
  return ip.includes(":") ? ipv6Private(ip) : ipv4Private(ip);
}

/** Throws Blocked unless the URL is http(s) on a public host. */
export async function assertPublic(u: URL): Promise<void> {
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Blocked("Only http and https links");
  if (u.username || u.password) throw new Blocked("Links with a login in them are not fetched");
  if (u.port && !["80", "443", "8080", "8443"].includes(u.port)) throw new Blocked("That port is not fetched");
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    !host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Blocked("Private address");
  }
  if (/^[\d.]+$/.test(host) || host.includes(":")) {
    if (isPrivateIp(host)) throw new Blocked("Private address");
    return;
  }
  if (!host.includes(".")) throw new Blocked("Private address");
  // Resolve the name and refuse it if any answer is private. Where the runtime has
  // no DNS API the name checks above still apply.
  let addrs: string[] = [];
  try {
    const [a, aaaa] = await Promise.allSettled([Deno.resolveDns(host, "A"), Deno.resolveDns(host, "AAAA")]);
    if (a.status === "fulfilled") addrs = addrs.concat(a.value);
    if (aaaa.status === "fulfilled") addrs = addrs.concat(aaaa.value);
  } catch (_) {
    return;
  }
  if (addrs.some(isPrivateIp)) throw new Blocked("Private address");
}

/** fetch that follows redirects itself, checking every hop. */
async function safeFetch(start: string, signal: AbortSignal, accept: string): Promise<{ res: Response; url: string }> {
  let url = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const u = new URL(url);
    await assertPublic(u);
    const res = await fetch(u, {
      redirect: "manual",
      signal,
      headers: { "User-Agent": UA, "Accept": accept, "Accept-Language": "en-US,en;q=0.9" },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      await res.body?.cancel();
      url = new URL(res.headers.get("location")!, u).toString();
      continue;
    }
    return { res, url };
  }
  throw new Blocked("Too many redirects");
}

async function readText(res: Response, limit: number): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < limit) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  await reader.cancel().catch(() => {});
  const buf = new Uint8Array(Math.min(size, limit));
  let off = 0;
  for (const c of chunks) {
    const take = Math.min(c.length, buf.length - off);
    buf.set(c.subarray(0, take), off);
    off += take;
    if (off >= buf.length) break;
  }
  const charset = (res.headers.get("content-type") || "").match(/charset=([\w-]+)/i)?.[1] || "utf-8";
  try {
    return new TextDecoder(charset).decode(buf);
  } catch (_) {
    return new TextDecoder().decode(buf);
  }
}

// ---------- meta tags ----------

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => safeChar(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => safeChar(parseInt(d, 10)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}
function safeChar(n: number): string {
  try {
    return String.fromCodePoint(n);
  } catch (_) {
    return "";
  }
}

export function parseMeta(html: string): Record<string, string> {
  const head = html.slice(0, 600_000);
  const out: Record<string, string> = {};
  for (const tag of head.match(/<meta\b[^>]*>/gi) || []) {
    const attrs: Record<string, string> = {};
    for (const m of tag.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
      attrs[m[1].toLowerCase()] = m[3] ?? m[4] ?? m[5] ?? "";
    }
    const key = (attrs.property || attrs.name || attrs.itemprop || "").toLowerCase();
    if (key && attrs.content !== undefined && !(key in out)) out[key] = decodeEntities(attrs.content).trim();
  }
  const t = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (t) out["<title>"] = decodeEntities(t[1]).replace(/\s+/g, " ").trim();
  return out;
}

function absUrl(v: string | undefined | null, base: string): string | null {
  if (!v) return null;
  try {
    const u = new URL(v, base);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch (_) {
    return null;
  }
}

const clip = (s: string | null | undefined, n: number) => {
  if (!s) return null;
  const t = s.replace(/\s+/g, " ").trim();
  return !t ? null : t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
};

// ---------- hotels ----------

/** Trip.com hotel links, in any form, as the hotel's public page. robots.txt keeps servers off
 * /hotels/detail/?hotelId= and the /m/ pages, and lets them read /hotels/<city>-hotel-detail-<id>/. */
export function tripHotelUrl(u: URL): string | null {
  if (!/(^|\.)trip\.com$/i.test(u.hostname)) return null;
  const id = u.pathname.match(/hotel-detail-(\d+)/i)?.[1] || u.searchParams.get("hotelId") ||
    u.searchParams.get("hotelid");
  if (!id || !/^\d{1,12}$/.test(id)) return null;
  const city = (u.searchParams.get("cityEnName") || u.pathname.match(/\/hotels\/([a-z-]+)-hotel-detail-/i)?.[1] || "hotel")
    .toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") || "hotel";
  return `https://www.trip.com/hotels/${city}-hotel-detail-${id}/`;
}

/** A Trip.com short link (trip.com/w/…): its redirects are followed only as far as the hotel id, so no
 * page robots.txt keeps servers off is ever read. */
async function tripShort(start: URL, signal: AbortSignal): Promise<string | null> {
  let url = start.toString();
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const u = new URL(url);
    const page = tripHotelUrl(u);
    if (page) return page;
    if (!/(^|\.)trip\.com$/i.test(u.hostname) || (hop === 0 && !/^\/w\//i.test(u.pathname))) return null;
    if (/^\/(m\/|webapp\/|hotels\/detail)/i.test(u.pathname)) return null; // robots.txt: not for servers
    await assertPublic(u);
    const res = await fetch(u, { redirect: "manual", signal, headers: { "User-Agent": UA } });
    await res.body?.cancel();
    const loc = res.headers.get("location");
    if (!(res.status >= 300 && res.status < 400 && loc)) return null;
    url = new URL(loc, u).toString();
  }
  return null;
}

const CUR: [RegExp, string][] = [[/US\$|USD|^\$/i, "USD"], [/CN¥|RMB|CNY|元/i, "CNY"], [/JP¥|JPY|円/i, "JPY"], [/€|EUR/i, "EUR"], [/COP/i, "COP"]];
export function parsePrice(text: string): { text: string; v: number | null; cur: string | null } | null {
  const t = text.replace(/\s+/g, " ").trim();
  const m = t.match(/((?:[A-Z]{2,3})?\s?[$¥€£₩]|[A-Z]{3})\s?([\d.,]+)/);
  if (!m) return t ? { text: t, v: null, cur: null } : null;
  const v = Number(m[2].replace(/,/g, ""));
  const sym = m[1].trim();
  const cur = CUR.find(([r]) => r.test(sym))?.[1] ?? (sym === "¥" ? "CNY" : null);
  return { text: t, v: Number.isFinite(v) ? v : null, cur };
}

/** The first schema.org Hotel (or LodgingBusiness) in the page's JSON-LD, and its photos. */
export function parseHotel(html: string, pageUrl: string): Hotel | null {
  let h: Record<string, unknown> | null = null;
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let j: unknown;
    try {
      j = JSON.parse(m[1]);
    } catch (_) {
      continue;
    }
    const all = (Array.isArray(j) ? j : [j, ...((j as Record<string, unknown>)?.["@graph"] as unknown[] || [])]) as Record<
      string,
      unknown
    >[];
    h = all.find((x) => x && /^(Hotel|LodgingBusiness|Resort|Hostel|BedAndBreakfast|Motel)$/.test(String(x["@type"]))) ||
      null;
    if (h) break;
  }
  if (!h) return null;
  const adr = h.address as Record<string, string> | string | undefined;
  const address = typeof adr === "string" ? adr : adr?.streetAddress || [adr?.addressLocality, adr?.addressRegion].filter(Boolean).join(", ") || null;
  const ar = (h.aggregateRating || {}) as Record<string, string>;
  const num = (v: unknown) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
  const offer = (h.offers || {}) as Record<string, unknown>;
  const priceText = String(h.priceRange || (offer.price != null ? `${offer.priceCurrency || ""} ${offer.price}` : "")).trim();
  const imgs: string[] = [];
  const add = (v: unknown) => {
    for (const x of Array.isArray(v) ? v : [v]) {
      const s = typeof x === "string" ? x : (x as Record<string, string>)?.url || (x as Record<string, string>)?.contentUrl;
      const a = absUrl(s, pageUrl);
      if (a && !imgs.includes(a)) imgs.push(a);
    }
  };
  add(h.image);
  add(h.photo);
  // Trip.com: the gallery is the large photos at the top of the page, before the other hotels it suggests
  if (/(^|\.)trip\.com$/i.test(new URL(pageUrl).hostname)) {
    for (const m of html.matchAll(/https:\/\/ak-d\.tripcdn\.com\/images\/[\w/]+?_Z_1280_853[\w]*\.(?:jpg|webp)/g)) {
      if (!imgs.includes(m[0])) imgs.push(m[0]);
      if (imgs.length >= 8) break;
    }
  }
  const price = priceText ? parsePrice(priceText.replace(/^from\s*/i, "")) : null;
  const geo = hotelGeo(h);
  if (price && /^from/i.test(priceText)) price.text = priceText;
  return {
    name: clip(String(h.name || ""), 160),
    address: clip(address, 200),
    rating: num(ar.ratingValue),
    best: num(ar.bestRating),
    reviews: num(ar.reviewCount),
    price,
    photos: imgs.slice(0, 8),
    lat: geo ? geo[0] : null,
    lon: geo ? geo[1] : null,
  };
}

/** The hotel's place from its schema.org data: geo (GeoCoordinates), latitude/longitude, or a map link's centre. */
export function hotelGeo(h: Record<string, unknown>): [number, number] | null {
  const ok = (a: unknown, b: unknown): [number, number] | null => {
    const la = Number(a), lo = Number(b);
    return a != null && b != null && a !== "" && b !== "" && Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 &&
        Math.abs(lo) <= 180 && !(la === 0 && lo === 0)
      ? [Math.round(la * 1e5) / 1e5, Math.round(lo * 1e5) / 1e5]
      : null;
  };
  const g = (Array.isArray(h.geo) ? h.geo[0] : h.geo) as Record<string, unknown> | undefined;
  const fromGeo = g && ok(g.latitude, g.longitude);
  if (fromGeo) return fromGeo;
  const direct = ok(h.latitude, h.longitude);
  if (direct) return direct;
  const map = String(h.hasMap || "");
  const m = map.match(/[?&](?:center|ll|q)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  return m ? ok(m[1], m[2]) : null;
}

// ---------- providers ----------

type Provider = "youtube" | "tiktok" | "instagram" | "xiaohongshu" | "web";

export function providerOf(host: string): Provider {
  const h = host.toLowerCase().replace(/^www\.|^m\./, "");
  if (/(^|\.)youtube\.com$|^youtu\.be$|(^|\.)youtube-nocookie\.com$/.test(h)) return "youtube";
  if (/(^|\.)tiktok\.com$/.test(h)) return "tiktok";
  if (/(^|\.)instagram\.com$|^instagr\.am$/.test(h)) return "instagram";
  if (/(^|\.)xiaohongshu\.com$|(^|\.)xhslink\.com$|(^|\.)rednote\.com$/.test(h)) return "xiaohongshu";
  return "web";
}

export function youtubeId(u: URL): string | null {
  const h = u.hostname.replace(/^www\.|^m\./, "");
  if (h === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
  if (u.searchParams.get("v")) return u.searchParams.get("v");
  const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{6,})/);
  return m ? m[1] : null;
}

export function embedFor(p: Provider, u: URL): string | null {
  if (p === "youtube") {
    const id = youtubeId(u);
    return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (p === "tiktok") {
    const m = u.pathname.match(/\/video\/(\d+)/);
    return m ? `https://www.tiktok.com/player/v1/${m[1]}` : null;
  }
  if (p === "instagram") {
    const m = u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)/);
    return m ? `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/embed` : null;
  }
  return null; // Xiaohongshu has no public embed player
}

const PROVIDER_NAME: Record<Provider, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  xiaohongshu: "Xiaohongshu",
  web: "",
};

type OEmbed = { title?: string; author_name?: string; thumbnail_url?: string; provider_name?: string };

async function oembed(p: Provider, url: string, signal: AbortSignal): Promise<OEmbed | null> {
  const ep = p === "youtube"
    ? "https://www.youtube.com/oembed?format=json&url="
    : p === "tiktok"
    ? "https://www.tiktok.com/oembed?url="
    : null;
  if (!ep) return null;
  try {
    const { res } = await safeFetch(ep + encodeURIComponent(url), signal, "application/json");
    if (!res.ok) {
      await res.body?.cancel();
      return null;
    }
    return JSON.parse(await readText(res, 200_000)) as OEmbed;
  } catch (e) {
    if (e instanceof Blocked) throw e;
    return null;
  }
}

const WALL_PATH = /^\/(404|login|website-login|accounts\/login|challenge|captcha)\b/i;
const GENERIC_TITLE =
  /^(Instagram|Login • Instagram|TikTok|TikTok - Make Your Day|小红书|小红书 - 你的生活指南|rednote.*|.*global lifestyle hub.*)$/i;

export async function unfurl(input: string, signal: AbortSignal): Promise<Card> {
  // 0. A Trip.com hotel link is read from the hotel's public page.
  const iu = new URL(input);
  const trip = tripHotelUrl(iu) || (/(^|\.)trip\.com$/i.test(iu.hostname) ? await tripShort(iu, signal) : null);
  if (/(^|\.)trip\.com$/i.test(iu.hostname) && !trip && /^\/(m\/|w\/|webapp\/|hotels\/detail)/i.test(iu.pathname)) {
    throw new Blocked("Trip.com does not let servers read that page: open the hotel and share it again");
  }
  // 1. Follow redirects to the real page (short links), checking every hop.
  const { res, url: finalUrl } = await safeFetch(trip || input, signal, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5");
  const final = new URL(finalUrl);
  const p = providerOf(final.hostname);
  const type = res.headers.get("content-type") || "";
  let meta: Record<string, string> = {};
  let hotel: Hotel | null = null;
  if (res.ok && /html|xml/i.test(type)) {
    const html = await readText(res, MAX_HTML_BYTES);
    meta = parseMeta(html);
    hotel = parseHotel(html, finalUrl);
  } else await res.body?.cancel();
  // Login walls and error pages say nothing about the post: drop what they say and
  // keep the link as it was pasted.
  const walled = p !== "web" &&
    (WALL_PATH.test(final.pathname) || GENERIC_TITLE.test(meta["og:title"] || meta["<title>"] || ""));
  if (walled) meta = {};

  // A link straight to a picture: show the picture.
  if (res.ok && /^image\//i.test(type)) {
    return {
      title: null,
      image: finalUrl,
      author: null,
      caption: null,
      provider: final.hostname,
      url: finalUrl,
      embed: null,
    };
  }

  // 2. oEmbed where the provider offers it without a key.
  const oe = await oembed(p, finalUrl, signal);

  const ogTitle = meta["og:title"] || meta["twitter:title"] || meta["<title>"];
  const ogDesc = meta["og:description"] || meta["twitter:description"] || meta["description"];
  const ogImage = meta["og:image"] || meta["og:image:url"] || meta["og:image:secure_url"] || meta["twitter:image"] ||
    meta["twitter:image:src"];
  const ogAuthor = meta["author"] || meta["article:author"] || meta["twitter:creator"] || meta["og:article:author"];
  const canonical = absUrl(meta["og:url"], finalUrl);

  let title = oe?.title || ogTitle || null;
  let caption = ogDesc || null;
  let author = oe?.author_name || ogAuthor || null;

  if (p === "tiktok" && oe?.title) {
    // TikTok's oEmbed "title" is the caption.
    caption = oe.title;
    title = oe.author_name ? `${oe.author_name} on TikTok` : "TikTok";
  }
  if (p === "instagram") {
    // og:title looks like "Name on Instagram: "caption…""; og:description carries likes + caption.
    const m = (ogTitle || "").match(/^(.*?) on Instagram: ["“]([\s\S]*)["”]\s*$/);
    if (m) {
      author = author || m[1];
      caption = m[2];
      title = `${m[1]} on Instagram`;
    }
  }
  if (p === "xiaohongshu") {
    title = (title || "").replace(/\s*-\s*(小红书|Xiaohongshu|RED|rednote).*$/i, "") || title;
  }

  return {
    title: clip(title, 200),
    image: absUrl(oe?.thumbnail_url || ogImage, finalUrl),
    author: clip(author, 100),
    caption: clip(caption, 600),
    provider: PROVIDER_NAME[p] || oe?.provider_name || meta["og:site_name"] || final.hostname.replace(/^www\./, ""),
    url: walled ? input : p === "web" && canonical ? canonical : finalUrl,
    embed: embedFor(p, final) ?? embedFor(providerOf(new URL(input).hostname), new URL(input)),
    hotel,
  };
}
