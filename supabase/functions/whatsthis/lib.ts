// Logic for the whatsthis function (see index.ts). Kept apart so tests can import
// it without starting a server.

export const MAX_IMAGE_BYTES = 1_500_000;
export const MODEL = "claude-opus-5-5";

export type ImageType = "image/jpeg" | "image/png" | "image/webp";

/** Accepts bare base64 or a data: URL. Returns the base64 and the sniffed type, or an error. */
export function readImage(input: unknown): { data: string; type: ImageType } | { error: string } {
  if (typeof input !== "string" || !input) return { error: "Send the photo as base64 in `image`" };
  const data = input.replace(/^data:image\/[\w.+-]+;base64,/i, "").replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return { error: "`image` is not base64" };
  const bytes = Math.floor((data.length * 3) / 4) - (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0);
  if (bytes > MAX_IMAGE_BYTES) return { error: "The photo is over 1.5 MB; shrink it first" };
  if (bytes < 100) return { error: "That photo is empty" };
  let head: Uint8Array;
  try {
    head = Uint8Array.from(atob(data.slice(0, 16)), (c) => c.charCodeAt(0));
  } catch (_) {
    return { error: "`image` is not base64" };
  }
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return { data, type: "image/jpeg" };
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return { data, type: "image/png" };
  if (
    head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 &&
    head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50
  ) return { data, type: "image/webp" };
  return { error: "Send a JPEG (PNG and WebP also work)" };
}

/** Optional coordinates: both valid numbers in range, or none. */
export function readPlace(lat: unknown, lon: unknown): { lat: number; lon: number } | null {
  const a = typeof lat === "string" ? Number(lat) : lat;
  const o = typeof lon === "string" ? Number(lon) : lon;
  if (typeof a !== "number" || typeof o !== "number" || !Number.isFinite(a) || !Number.isFinite(o)) return null;
  if (a < -90 || a > 90 || o < -180 || o > 180) return null;
  return { lat: Math.round(a * 1e4) / 1e4, lon: Math.round(o * 1e4) / 1e4 };
}

export const SYSTEM = `You help three friends on a trip through China and Japan understand what they are looking at.
They send one phone photo, sometimes with the place it was taken. It may show a building, temple, shrine, statue,
street, dish, drink, snack, sign, menu, product, plant, animal or anything else.

Identify the main subject as specifically as the photo allows. Fill the fields:
- name: what it is, in plain English (a specific name when you are sure, otherwise a careful general one).
- local_name: its name in the local script (Chinese or Japanese, or another language if the photo is elsewhere),
  followed by a romanised reading in parentheses, e.g. "天坛 (Tiāntán)" or "たこ焼き (takoyaki)". Empty string if none.
- what: one sentence on what it is.
- why_it_matters: up to three short lines, each under 90 characters, separated by "\\n": history, meaning,
  how to eat or use it, or a tip worth knowing on the spot.
- confidence: "high" when you recognise it with certainty, "medium" when it is a well-supported guess,
  "low" when the photo is unclear or you are mostly guessing. Say so honestly; never invent a specific name.

If coordinates are given, use them to narrow down which place it is, but trust the photo if they disagree.
If a sign or menu is the subject, translate the key words in "what".`;

/** The JSON schema the model's answer must follow (structured outputs). */
export const ANSWER_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    local_name: { type: "string" },
    what: { type: "string" },
    why_it_matters: { type: "string" },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
  },
  required: ["name", "local_name", "what", "why_it_matters", "confidence"],
  additionalProperties: false,
} as const;

export type Answer = {
  name: string;
  local_name: string;
  what: string;
  why_it_matters: string;
  confidence: "high" | "medium" | "low";
};

/** Parses and tidies the model's JSON text. Returns null when it is not a usable answer. */
export function tidyAnswer(text: string): Answer | null {
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(text);
  } catch (_) {
    return null;
  }
  if (!o || typeof o !== "object" || typeof o.name !== "string" || !o.name.trim()) return null;
  const s = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const lines = s(o.why_it_matters, 600).split(/\n+/).map((l) => l.trim()).filter(Boolean).slice(0, 3);
  const c = o.confidence;
  return {
    name: s(o.name, 120),
    local_name: s(o.local_name, 120),
    what: s(o.what, 400),
    why_it_matters: lines.join("\n"),
    confidence: c === "high" || c === "medium" || c === "low" ? c : "low",
  };
}
