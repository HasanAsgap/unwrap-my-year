// Unwrap My Year — the AI Gateway function.
// One POST, one structured call. The gateway injects the provider credentials
// at runtime: instantiate the SDK with NO args. Never call the gateway from
// the browser or from build scripts — this Function is the only place.
//
// Model (verified 8 Dec 2026 against the live providers endpoint
// https://api.netlify.com/api/v1/ai-gateway/providers/detailed):
// gemini-2.5-flash is GONE from the gateway. Current cheapest flash-class
// Gemini text model is gemini-3.1-flash-lite ($0.25 in / $1.50 out per 1M
// tokens). Override with env UNWRAP_MODEL if the gateway list changes again.

import { GoogleGenAI } from '@google/genai';
import { parseStory, normalizeStory } from './story.js';

const MODEL = process.env.UNWRAP_MODEL || 'gemini-3.1-flash-lite';

// Best-effort per-IP rate limit (module-scope, per warm instance): protects
// the free-plan gateway credits from a refresh loop. 20 wraps / IP / hour.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 20;
const hits = new Map(); // ip -> [timestamps]
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) return true;
  list.push(now);
  hits.set(ip, list);
  return false;
}

const SYSTEM_PROMPT = `You are The Unwrapper, an agent whose one job is to read
someone's year and retell it as a short, warm, witty story. Rules:
- Use ONLY facts present in the input. Never invent events, names, numbers or
  achievements that are not in the input. If the input is thin, say so in a
  kind way inside the story, do not pad it with inventions.
- Pick the 5 defining moments: variety over chronology. Each gets a short
  title and one vivid line.
- Name 3 themes that genuinely run through the input.
- Write 3 awards that are specific to this input (funny-but-true). Never
  generic awards like "Best Person" or "Hard Worker".
- Draw a mood arc: one word per quarter (Q1..Q4) plus one line explaining it.
- Turn resolutions in the input into quests. If the input has no resolutions,
  propose 3 quests that follow from the themes, each with a concrete first step.
- Tone: warm, witty, specific. No horoscope-speak, no clichés, no mentioning
  that you are an AI.
- Reply with JSON ONLY, matching this exact shape:
{"headline": string,
 "moments": [{"title": string, "line": string}] x5,
 "themes": [string] x3,
 "awards": [{"name": string, "reason": string}] x3,
 "moodArc": [{"quarter": "Q1", "mood": string, "line": string}] x4,
 "quests": [{"title": string, "firstStep": string}] x3}`;

export default async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Bad JSON' }, { status: 400 });
  }
  const moments = (body.moments || '').toString().trim();
  if (!moments || moments.length < 10) {
    return Response.json({ error: 'Tell me a little more about your year first.' }, { status: 400 });
  }
  if (moments.length > 8000) {
    return Response.json({ error: 'That is a big year — keep it under 8000 characters.' }, { status: 400 });
  }
  const ip = req.headers.get('x-nf-client-connection-ip')
    || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown';
  if (rateLimited(ip)) {
    return Response.json({ error: 'Too many unwraps from this address — please try again in an hour.' }, { status: 429 });
  }

  try {
    // No-arg instantiation: the AI Gateway injects GEMINI_API_KEY and
    // GOOGLE_GEMINI_BASE_URL at runtime. Do not set your own keys.
    const ai = new GoogleGenAI({});
    const res = await ai.models.generateContent({
      model: MODEL,
      contents: [
        { role: 'user', parts: [{ text: SYSTEM_PROMPT + '\n\nHere is the year:\n' + moments }] },
      ],
      config: { responseMimeType: 'application/json', maxOutputTokens: 1200, temperature: 0.9 },
    });
    const story = normalizeStory(parseStory(res.text || ''));
    return Response.json(story, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('unwrap failed:', err.message);
    return Response.json({ error: 'The wrapping paper tore. Please try again.' }, { status: 502 });
  }
};

export const config = { path: '/api/unwrap' };
