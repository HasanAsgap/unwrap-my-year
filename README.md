# Unwrap My Year — Netlify Unwrapped Track 2

**Status:** LIVE di https://unwrap-my-year.netlify.app/ sejak 8 Des 2026
(tim HASAN ASGAP, slug aldyfitry67, Free, AI Gateway aktif; "Try Maya's
year" 12 kartu <15 dtk terverifikasi). Belum submit — submit 14 Des,
deadline 15 Des 14:59 WIB, pemenang 18 Des. Poles 13 Des.
**Entrant:** HASAN ASGAP — aldyfitry67@gmail.com — solo. Budget $0 (Netlify free plan).

## The concept (one line)

**Spotify Wrapped knows your music. GitHub Wrapped knows your commits.
Unwrap My Year knows your actual year — because you tell it.**

Paste your year's moments — bullets, notes, journal lines, anything — and an
AI agent ("The Unwrapper") reads them and retells your year as a tap-through
story: a headline, 5 defining moments, themes, 3 funny-but-true awards, a mood
arc, and 3 quests for 2027. No login. No storage. One click to try with sample
data. Shareable story link + downloadable 1080×1920 story card.

## Why this one

- **Creativity:** the only wrapped app that works for *everyone*, not just
  developers. Free-text input — your year, whatever it was made of.
- **Use of primitive:** literally nothing happens without the Netlify AI
  Gateway. Every word of the story is generated through it in one structured
  call. No gateway, no app.
- **Polish:** Wrapped-style story cards, instant sample, zero signup friction,
  share card drawn on canvas.
- **1-day buildable:** 1 Netlify Function + static frontend + sample data.

## Track & primitive

- **Track 2 — Year in review.** Primitive: **Netlify AI Gateway** (core).
- Submit by **14 Des 23:59 PT = 15 Des 14:59 WIB**. Winners **18 Des**.
- Prizes: grand $3.000 / $1.500 / $1.000; Track 2 top 3 $1.000 / $750 / $500.
  Total cash $10.000. Judges: Netlify CEO Matt Biilmann + CPO Wade Wegner —
  creativity / use of primitive / polish, equal weight.

## Use of Netlify Primitives

Only what is actually live in production — nothing claimed that the app
does not run on:

- **Netlify AI Gateway (core primitive).** Every word of every story is
  written through the gateway: one structured call to a Gemini model
  (`gemini-3.1-flash-lite`) returns the headline, 5 defining moments,
  3 themes, 3 awards, the mood arc, and 3 quests. No provider keys in the
  repo — Netlify injects the credentials at runtime. Remove the gateway
  and there is no app; there is no other data source.
- **Netlify Functions.** `netlify/functions/unwrap.js` is the only place
  the gateway is called from: it validates input, rate-limits per IP
  (20 wraps/hour), builds the prompt, parses/normalizes the model's JSON,
  and fails gracefully to an honest offline draft if the gateway is
  unreachable — never a dead screen.
- **Netlify static hosting + CDN.** The whole frontend (`public/`) is
  served from Netlify's CDN: landing, 12-card story player, canvas share
  card, and the 1200×630 `og.png`. Shared story links carry the story in
  the URL hash, so reopening one costs zero AI calls and zero storage.
- **Git-based continuous deployment.** Push to `main` on GitHub
  auto-deploys production on Netlify (verified live ~30s after push);
  `netlify.toml` carries the publish dir, functions dir, and security
  headers as code.
- **Deliberately NOT used: Netlify Database / Blobs.** "Never stored" is
  the product promise — the user's year is sent once to the gateway and
  kept nowhere. The share link lives in the URL, not in a database.

## Files

- `docs/RESEARCH.md` — rules (verified), field + GitHub findings, primitive docs
- `docs/CONCEPT.md` — full concept, UX, AI agent design, scoring, risks
- `docs/PLAN.md` — hour-by-hour build plan for 8 Dec + freeze/submit plan
- `docs/sample-year.md` — the sample year judges try in one click
- `netlify.toml` — site config
- `package.json` — deps (`@google/genai` for the gateway call)
- `index.html`, `styles.css`, `app.js` — frontend skeleton
- `netlify/functions/unwrap.js` — the AI Gateway function (prompt included)

## What this is NOT (yet)

No submission yet, no X post, no money spent. Deployed live 8 Des 2026.
Repo: https://github.com/HasanAsgap/unwrap-my-year
Catatan: scaffold lokal bisa tertinggal dari repo/live (live berisi OG tags
commit 72d70ce) — sinkronkan dari repo sebelum deploy apa pun.

## v1 build notes (8 Des 2026 — rival sweep)

- **Rival terkuat:** `kingsyakur/year-wrapped` (live https://year-wrapped.netlify.app/,
  AI Gateway + Database, 6 prompt, community wall, view count, rate limit,
  offline fallback, smoke test) dan `h05meiherlianto/yearbook` + `lookback`
  (Database, lengkap + test). Showcase masih 12 placeholder (8 Des 01:46 WIB).
- **Perbaikan v1 vs skeleton:** sample Maya/Dani/Sari terisi (sebelumnya string
  kosong → "Try Maya's year" 400); kartu cerita lengkap 12 kartu (headline,
  5 momen, tema, 3 award, mood arc, 3 quest + first step); prev/next +
  progress bar + keyboard; copy-link; PNG card 1080×1920 via canvas;
  render XSS-safe (textContent); offline draft ekstraktif bila gateway gagal;
  rate limit 20/IP/jam; `publish` dipindah ke `public/` (docs + source
  function tidak lagi tersaji publik); model diperbarui ke
  `gemini-3.1-flash-lite` — `gemini-2.5-flash` SUDAH TIDAK ADA di gateway
  (cek endpoint live 8 Des).
- **Verifikasi:** `npm test` 9/9 lolos; `netlify dev --offline` smoke: index
  200, app.js 200, vendor 200, GET /api/unwrap 405, POST pendek 400,
  POST valid 502 (tanpa kredensial gateway, graceful), /docs/* 404.
- **Belum terverifikasi (butuh akun aktif + deploy):** 1 panggilan AI gateway
  end-to-end, waktu unwrap <15 dtk, share link tanpa AI call, PNG unduhan.
