// Shared bits for the trip planner's Edge Functions: origin allow-list (CORS),
// a small per-IP rate limit, and JSON replies. Nothing here holds a key.

export const ALLOWED_ORIGINS = ["https://himashiu.github.io", "http://localhost:8765"];

export function corsHeaders(origin: string, methods: string): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Methods": `${methods}, OPTIONS`,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

export function jsonReply(
  body: unknown,
  status: number,
  cors: Record<string, string>,
  extra: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...cors, ...extra },
  });
}

/** The caller's IP as Supabase's edge passes it on (first hop of x-forwarded-for). */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || "unknown";
}

/**
 * Fixed one-minute window per IP, kept in this isolate's memory. Supabase may run
 * several isolates, so the real ceiling is a little looser; that is fine for three
 * friends and a few stray bots.
 */
export function makeRateLimiter(perMinute: number) {
  const hits = new Map<string, { start: number; n: number }>();
  return function limited(ip: string): number {
    const now = Date.now();
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (now - v.start > 60_000) hits.delete(k);
    }
    const h = hits.get(ip);
    if (!h || now - h.start > 60_000) {
      hits.set(ip, { start: now, n: 1 });
      return 0;
    }
    h.n++;
    // seconds until the window resets, or 0 when the call may go ahead
    return h.n > perMinute ? Math.ceil((h.start + 60_000 - now) / 1000) : 0;
  };
}

/**
 * Common front door: answers preflight, refuses other origins with 403, enforces the
 * method and the rate limit. Returns a Response to send back, or null to carry on.
 */
export function gate(
  req: Request,
  method: "GET" | "POST",
  limited: (ip: string) => number,
): { stop: Response | null; cors: Record<string, string> } {
  const origin = req.headers.get("Origin") || "";
  const cors = corsHeaders(origin, method);
  const allowed = ALLOWED_ORIGINS.includes(origin);
  if (req.method === "OPTIONS") {
    return { stop: new Response(null, { status: allowed ? 204 : 403, headers: cors }), cors };
  }
  if (!allowed) {
    return { stop: jsonReply({ error: "This function only answers the trip planner page." }, 403, cors), cors };
  }
  if (req.method !== method) return { stop: jsonReply({ error: `Use ${method}` }, 405, cors), cors };
  const wait = limited(clientIp(req));
  if (wait) {
    return {
      stop: jsonReply({ error: "Too many requests, try again in a minute." }, 429, cors, {
        "Retry-After": String(wait),
      }),
      cors,
    };
  }
  return { stop: null, cors };
}
