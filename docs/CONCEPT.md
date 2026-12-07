# CONCEPT — "Unwrap My Year"

## Name

**Unwrap My Year** — https://unwrap-my-year.netlify.app (target subdomain)

## One-line pitch (for the submission form)

> Spotify Wrapped knows your music. GitHub Wrapped knows your commits.
> Unwrap My Year knows your actual year — because you tell it.

## What it is

A year-in-review app for **everyone, not just developers**. The user pastes
their year's moments — bullets, journal lines, notes, chat snippets, anything
— into one box (or taps a sample year). An AI agent, "The Unwrapper", reads
them and retells the year as a tap-through story:

1. **Headline** — your year in one sentence.
2. **5 defining moments** — the moments that mattered, each with a title +
   one line.
3. **Themes** — 3 threads that ran through the year.
4. **3 awards** — funny-but-true ("Night Owl Supreme", "Comeback of the
   Year"), generated from the input, never generic.
5. **Mood arc** — the year's emotional shape, month by month.
6. **3 quests for 2027** — resolutions reframed as quests, with a first step
   each.

Then: **share the story** (link encodes the story in the URL hash — anyone
opening it sees it, zero AI cost) and **download a 1080×1920 story card**
(drawn on canvas in the browser, no upload).

No login. No storage. No account. One AI call per wrap.

## UX flow (60 seconds, judge-proof)

1. Land → one box, one question: "What happened this year?" + 3 sample chips
   ("A year of building", "A year of learning", "A year of family") that fill
   the box with rich sample text. A "Try Maya's year →" button unwraps
   instantly with zero typing.
2. Tap **Unwrap my year** → "unwrapping" animation (~5–15 s) while the
   function calls the gateway.
3. Story cards, tap/scroll through, progress bar on top. Each card has its
   own color + motion.
4. Last card: **Copy story link** + **Download card (PNG)** + **Unwrap
   another year**.

Empty/thin input is handled: if the user pastes under ~5 bullets, the UI
suggests "add a few more moments — the richer your year, the better the
story" (but still works). Error state: friendly retry, never a stack trace.

## The AI agent ("The Unwrapper")

One Netlify Function, one structured JSON call through the AI Gateway
(Google Gemini via `@google/genai`, instantiated with no args — gateway
injects credentials). The prompt casts the model as an agent with a job:

- Read the moments. Don't invent facts not in the input.
- Pick the 5 defining moments (variety, not just the first 5).
- Name 3 themes. Write awards that are specific to the input.
- Draw the mood arc from the input's emotional beats.
- Turn resolutions (if any) into quests; if none, propose quests from the
  themes.
- Tone: warm, witty, specific. Never generic horoscope-speak. Never
  mention being an AI.

Output: strict JSON matching a schema (headline, moments[], themes[],
awards[], moodArc[], quests[]). Output budget ~700–900 tokens so the call
stays fast and cheap on free-plan credits.

Full prompt lives in `netlify/functions/unwrap.js`.

## Why it wins (vs the 3 judging criteria, equal weight)

| Criterion | How this scores |
|---|---|
| **Creativity** | The only wrapped app for everyone. Free-text input is a new interaction for the genre; the "agent retells your year" framing + awards + quests is original. The showcase archetypes and the CLI wrapped wave are all dev-data based — this is the opposite lane. |
| **Use of primitive** | Maximum: literally nothing happens without the AI Gateway. Every word of the story is generated through it. The app is a thin, beautiful shell around one gateway call. A judge can see the primitive is the product, not a garnish. |
| **Polish** | Wrapped-style story cards (a format judges already love), instant sample (zero friction), no login, share link + PNG card, mobile-first, one clear action per screen. |

## Honest limits

- **Wrapped genre is crowded** (see RESEARCH.md §4). Differentiation is the
  free-text + everyone angle — the submission copy must say so in one line.
- **Output quality follows input quality.** Mitigated by rich samples +
  guided chips + minimum-input nudge.
- **Free-plan gateway credits are finite.** One short call per wrap; story
  views cost nothing (URL state). If credits run out near the deadline the
  site would fail — mitigate by keeping generations short and testing the
  credit balance on Dec 8.
- **Gateway needs 1 production deploy to activate** — first task on Dec 8
  morning, before any function testing.
- **60-second function timeout** — one short call is well inside it; client
  timeout 25 s + retry button.

## What it is NOT

- Not a GitHub wrapped (derivative + rate-limit risk).
- Not a log reader (no install, no local files).
- Not a social app (no accounts, no public feed, no moderation problem).
- No Database — sharing is URL state, not stored rows.
