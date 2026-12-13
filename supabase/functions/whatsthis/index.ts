// whatsthis: "what am I looking at?" for a phone photo taken on the trip.
//
//   POST /functions/v1/whatsthis   { image: <base64 JPEG, at most 1.5 MB>, lat?, lon? }
//   200 { name, local_name, what, why_it_matters, confidence, model }
//   503 { error: 'needs the AI key' } until ANTHROPIC_API_KEY is set in Supabase secrets
//   4xx/5xx { error }
//
// The photo goes to Anthropic's Messages API with the key from this function's
// environment; the key never reaches the page. Photos are not stored.

import Anthropic from "npm:@anthropic-ai/sdk@0.137";
import { gate, jsonReply, makeRateLimiter } from "../_shared/http.ts";
import { ANSWER_SCHEMA, MODEL, readImage, readPlace, SYSTEM, tidyAnswer } from "./lib.ts";

const limited = makeRateLimiter(10);
const MAX_BODY = 2_200_000; // 1.5 MB of photo is ~2 MB of base64, plus a little JSON

let client: Anthropic | null = null;

Deno.serve(async (req) => {
  const { stop, cors } = gate(req, "POST", limited);
  if (stop) return stop;

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return jsonReply({ error: "needs the AI key" }, 503, cors);

  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_BODY) return jsonReply({ error: "The photo is over 1.5 MB; shrink it first" }, 413, cors);
  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return jsonReply({ error: "The photo is over 1.5 MB; shrink it first" }, 413, cors);
    body = JSON.parse(text);
  } catch (_) {
    return jsonReply({ error: "Send JSON: { image, lat?, lon? }" }, 400, cors);
  }
  const img = readImage(body?.image);
  if ("error" in img) return jsonReply({ error: img.error }, 400, cors);
  const place = readPlace(body.lat, body.lon);

  client ??= new Anthropic({ apiKey: key, timeout: 45_000, maxRetries: 1 });
  try {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      // On a policy decline the API retries on a suitable fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      // Thinking is always on for this model; low effort keeps the answer quick.
      output_config: { effort: "low", format: { type: "json_schema", schema: ANSWER_SCHEMA } },
      system: SYSTEM,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: img.type, data: img.data } },
          {
            type: "text",
            text: place ? `Taken near latitude ${place.lat}, longitude ${place.lon}. What is this?` : "What is this?",
          },
        ],
      }],
    });

    if (res.stop_reason === "refusal") {
      return jsonReply({ error: "The AI would not describe this photo" }, 422, cors);
    }
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const answer = tidyAnswer(text);
    if (!answer) return jsonReply({ error: "The AI gave no usable answer, try another photo" }, 502, cors);
    return jsonReply({ ...answer, model: res.model }, 200, cors, { "Cache-Control": "no-store" });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      return jsonReply({ error: "The AI key was refused" }, 503, cors);
    }
    if (e instanceof Anthropic.RateLimitError) {
      return jsonReply({ error: "The AI is busy, try again in a minute" }, 503, cors, { "Retry-After": "60" });
    }
    if (e instanceof Anthropic.BadRequestError) {
      console.error("whatsthis bad request", e.message);
      return jsonReply({ error: "The AI could not read that photo" }, 400, cors);
    }
    if (e instanceof Anthropic.APIConnectionTimeoutError) {
      return jsonReply({ error: "The AI took too long, try again" }, 504, cors);
    }
    console.error("whatsthis failed", e instanceof Error ? e.message : e);
    return jsonReply({ error: "Could not reach the AI" }, 502, cors);
  }
});
