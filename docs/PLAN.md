# PLAN — 1-day build, 8 Dec 2026 (WIB)

**Build day: Monday 8 Dec 2026.** (Also QNX push day — the build is a builder
agent's job; parent coordinates.) **Freeze: 14 Dec ~10:00 WIB. Submit: 14 Dec
~11:00 WIB.** Deadline: 14 Dec 23:59 PT = **15 Dec 14:59 WIB**.

All times WIB. Budget $0 — Netlify free (credit-based) plan only.

## Preconditions (check first, 08:00)

1. **Netlify account:** does AL have one under aldyfitry67@gmail.com? If not,
   create it (email sign-up, never Google — account must be email-based).
   Account creation may need an email OTP → parent handles via Gmail.
2. **Team type:** the team used must be on a **credit-based free plan**. If
   AL's team is legacy (non-credit-based), do NOT switch it (switching is
   permanent) — create a **new free team** instead. Confirm with parent if
   unsure.
3. **Model:** resolve a current Gemini model from the live providers
   endpoint (`https://api.netlify.com/api/v1/ai-gateway/providers/detailed`)
   — do NOT hardcode a model list. Default expectation: a `gemini-2.5-flash`
   class model; confirm on the day.

## Hour by hour — 8 Dec

| Time | Task | Done when |
|---|---|---|
| 08:00–09:00 | Create Netlify site `unwrap-my-year` (new team if needed). **First production deploy** of the shell (empty page) — this activates the AI Gateway. Verify gateway env vars exist in a test function. | Site live at `https://unwrap-my-year.netlify.app`, gateway responds |
| 09:00–11:00 | `netlify/functions/unwrap.js`: Gemini via `@google/genai` (no-arg instantiation), structured JSON output, prompt v1 from scaffold. Test with `docs/sample-year.md` (3 sample personas). Fix JSON parsing + errors. | 3/3 samples return valid stories, <15 s each |
| 11:00–13:00 | Frontend: input screen (textarea + 3 sample chips + "Try Maya's year" + privacy note), "unwrapping" loading animation. | Input → loading works end-to-end |
| 13:00–15:00 | Story cards UI (tap/scroll, progress bar, per-card color/motion). Share link (LZ-compressed story JSON in URL hash). PNG card 1080×1920 via canvas. | Full story renders; link opens the same story with no AI call; PNG downloads |
| 15:00–17:00 | Polish pass: mobile-first, fonts, colors, empty states, error + retry states, rate-limit message, privacy line. Test on a phone viewport. | No layout breaks; every state reachable and clean |
| 17:00–18:00 | End-to-end test in a fresh browser: sample input, custom thin input, empty input, bad input. Fix. **Production deploy #2** (the real v1). | v1 live, all paths verified live |
| 18:00–19:00 | Write submission copy (one-line pitch + how the primitive is used + what to try). Screenshot the story for the record. Report to parent. | Copy ready; v1 link verified |

## 9–13 Dec — polish window (preview deploys only)

- Small fixes only, tested on **deploy previews** — do NOT push new
  production deploys casually (each prod deploy is fine before the deadline,
  but keep the count low and deliberate).
- Re-check free-plan credit balance daily; if gateway credit is low, shorten
  output further (drop mood arc detail first).
- **13 Dec:** final polish. **14 Dec ~10:00 WIB: final production deploy
  (freeze). 14 Dec ~11:00 WIB: submit** at netlify.com/unwrapped/submit with
  live URL, track "Year in review", primitive "Netlify AI Gateway", team slug.
  **No production deploys after submitting until winners are announced
  (18 Dec).**

## Verification checklist (before submit)

- [ ] Site live, free to use, no login required
- [ ] "Try Maya's year" produces a full story in <15 s
- [ ] Custom paste produces a full story in <15 s
- [ ] Share link opens the same story with no AI call (check network)
- [ ] PNG card downloads at 1080×1920
- [ ] Empty input + thin input handled gracefully
- [ ] App created on/after 1 Dec 2026 (site created 8 Dec ✓)
- [ ] Privacy line visible ("Your words are sent once to the AI to write
      your story, and never stored.")
- [ ] No production deploy after the submit
- [ ] Submission copy: pitch line + primitive use + test credentials
      (none needed — no login)

## Risks on the day

- Gateway not active → deploy shell first, verify before building on it.
- Model ID changed → resolve from live endpoint that morning.
- Credit exhaustion → keep one call per wrap, short output; check balance.
- Free-plan site pause (credit exhaustion) → rules say a pause from credits
  alone does not disqualify; judging uses last prod deploy before deadline.
