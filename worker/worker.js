// Cloudflare Worker: relays one-way flight searches from the planner to
// SerpApi's Google Flights engine, so the SerpApi key never appears in the page.
//
// Setup (Cloudflare dashboard): Workers & Pages → Create → Worker → paste this
// file → Deploy. Then Settings → Variables and Secrets → add a Secret named
// SERPAPI_KEY with your SerpApi key. Copy the worker's URL into the planner.
//
// Request:  GET <worker-url>?from=BOG&to=PEK&date=2027-03-12&currency=COP
// Response: { flights: [...], currency, search_url } or { error }

const ALLOWED_ORIGINS = ['https://himashiu.github.io'];
const CACHE_SECONDS = 6 * 60 * 60; // repeat searches within 6 hours don't use quota

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin',
    };
    const reply = (body, status = 200, extra = {}) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', ...cors, ...extra },
      });

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET') return reply({ error: 'Use GET' }, 405);
    if (!ALLOWED_ORIGINS.includes(origin)) return reply({ error: 'This relay only answers the trip planner page.' }, 403);
    if (!env.SERPAPI_KEY) return reply({ error: 'The relay has no SERPAPI_KEY secret yet.' }, 500);

    const q = new URL(request.url).searchParams;
    const from = (q.get('from') || '').toUpperCase();
    const to = (q.get('to') || '').toUpperCase();
    const date = q.get('date') || '';
    const currency = (q.get('currency') || 'USD').toUpperCase();
    if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) return reply({ error: 'from and to must be 3-letter airport codes' }, 400);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return reply({ error: 'date must be YYYY-MM-DD' }, 400);
    if (!/^[A-Z]{3}$/.test(currency)) return reply({ error: 'currency must be a 3-letter code' }, 400);

    const cache = caches.default;
    const cacheKey = new Request(`https://flight-cache.invalid/${from}-${to}-${date}-${currency}`);
    const cached = await cache.match(cacheKey);
    if (cached) {
      const body = await cached.json();
      return reply({ ...body, cached: true });
    }

    const api = new URL('https://serpapi.com/search.json');
    api.search = new URLSearchParams({
      engine: 'google_flights',
      departure_id: from,
      arrival_id: to,
      outbound_date: date,
      type: '2', // one way
      currency,
      hl: 'en',
      api_key: env.SERPAPI_KEY,
    }).toString();

    let data;
    try {
      const r = await fetch(api.toString());
      data = await r.json();
    } catch (e) {
      return reply({ error: 'Could not reach SerpApi' }, 502);
    }
    if (data.error) return reply({ error: data.error }, 502);

    const all = [...(data.best_flights || []), ...(data.other_flights || [])];
    const flights = all.slice(0, 15).map((o) => ({
      price: o.price ?? null,
      total_duration: o.total_duration ?? null,
      flights: (o.flights || []).map((f) => ({
        from: f.departure_airport?.id, from_name: f.departure_airport?.name, dep: f.departure_airport?.time,
        to: f.arrival_airport?.id, to_name: f.arrival_airport?.name, arr: f.arrival_airport?.time,
        airline: f.airline, logo: f.airline_logo, number: f.flight_number, duration: f.duration,
      })),
      layovers: (o.layovers || []).map((l) => ({ id: l.id, name: l.name, duration: l.duration, overnight: !!l.overnight })),
    }));
    const body = { flights, currency, search_url: data.search_metadata?.google_flights_url || null };

    const toCache = new Response(JSON.stringify(body), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${CACHE_SECONDS}` },
    });
    ctx.waitUntil(cache.put(cacheKey, toCache));
    return reply(body);
  },
};
