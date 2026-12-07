# RESEARCH — Netlify Unwrapped Track 2

All facts verified 5 Des 2026. Sources named inline; nothing from AI memory
alone.

## 1. Official rules (re-read 5 Des 2026)

Source: https://www.netlify.com/unwrapped/rules/

- **Track 2:** Dec 8, 12:00am PT – Dec 14, 11:59pm PT. Judging Dec 15–17.
  Winners announced Fri Dec 18 (finale livestream). All times PT.
- **Themes:** work tools OR year in review. **Primitive:** Netlify AI Gateway
  OR Netlify Database — must power a **core feature**, not just appear in code.
- **App must:** be new (created on or after Dec 1, 2026); be deployed on
  Netlify, publicly accessible and free to use through Dec 31, 2026, without
  judges paying/installing anything (if login needed, include test
  credentials); follow Netlify Terms of Use.
- **Free plan is fine.** Primitives are available within plan limits on
  credit-based plans, including the free credit-based plan. Legacy
  (non-credit-based) teams must switch to a credit-based team — switching is
  **permanent**. Never need to buy a paid plan.
- **Entry:** solo or team of max 2, 18+. Excluded residents: Belarus, Brazil,
  China, Crimea, Cuba, Donetsk, Hong Kong, Iran, North Korea, Luhansk, Quebec,
  Russia, Syria, Venezuela + any region under comprehensive US sanctions.
  **Indonesia is NOT on the list → eligible.**
- **Limits:** 1 app per theme, up to 2 apps per track, 4 total. Each app a
  separate project, substantially different.
- **Deadlines:** late entries not judged. Site judged as of its last production
  deploy before the track deadline. **No new production deploys after the
  deadline until winners are announced** (or they may judge deploy history /
  disqualify).
- **Judging (§7):** pass/fail screen (theme fit, meaningful primitive use,
  rules) by Netlify marketing/product teams. Then CEO **Matt Biilmann** + CPO
  **Wade Wegner** score each app on **creativity / use of the Netlify
  primitive / polish — equal weight**. Tie-break: creativity → primitive →
  polish. Grand 3 picked from all apps across both tracks; then each track's
  top 3 from the rest.
- **Prizes (§8):** grand $3,000 / $1,500 / $1,000 + 10k credits each;
  per-track top 3 $1,000 / $750 / $500 + 10k / 5k / 3k credits.
  **Total cash $10,000.** One prize per person. Cash in USD via a rewards
  platform, ~60 days after verification. Winners reply within 10 business
  days with eligibility proof + tax forms (W-8BEN for non-US). US tax up to
  **30% may be withheld** from prizes paid outside the US unless a treaty
  lowers it. Netlify may hold a prize until tax forms arrive.
- **AI-assisted apps count as your own work** if you came up with the idea and
  design and directed/reviewed the build, even if AI wrote some/all code.
- Starter kits, templates, open source code all fine under their licenses.
- Entries are not confidential — don't include confidential info.

## 2. The showcase tells you what everyone else will build

Source: https://www.netlify.com/unwrapped/ + http://netlify.com/unwrapped/showcase/
(12 apps listed at time of check — Netlify's own example/placeholder entries.)

| Example | Theme | Primitive |
|---|---|---|
| Morning Brief | Work tools | AI Gateway |
| Commit Wrapped | Year in review | Database |
| Bookshelf 2026 | Year in review | AI Gateway |
| Out of Office | Work tools | Database |
| Retro Board | Work tools | Database |
| Highlight Reel | Year in review | AI Gateway |

**Lesson:** morning briefs, commit wrappeds, retro boards, bookshelves and
highlight reels are the *demonstrated* archetypes. Most real entrants will
build one of these. **Do not build any of them.** The winning lane is an
idea that is none of the above.

## 3. What wins Netlify hackathons (field)

Source: Netlify x Hashnode Hackathon winners, 2022 (townhall.hashnode.com):
150+ projects in 4 weeks; judged on **product thinking, UI/UX, code quality,
best practices** — winners were polished, immediately usable, original apps
(Wordable/Worlde twist, Dev Care, Hyperdocs, Desma design-system manager,
WebQL). Pattern: **polish + usefulness + originality**, judged manually one
by one. Same pattern applies here — two executive judges will open the app
and try it for ~60 seconds. Instant delight, zero friction, no signup.

## 4. The "wrapped" genre is crowded — Dec 2026 (GitHub + web)

Verified via search, 5 Des 2026:

| Project | What it is | Why it matters |
|---|---|---|
| tokenwrapped.com | AI Wrapped 2026 for Claude Code / Codex / Cursor — reads local agent logs | Launched ~2 days ago |
| ai-recap (PyPI) | Year of AI coding, wrapped — reads local agent logs, tap-through story + poster | Launched ~2 days ago |
| Claude Wrapped | Claude Code year in review, CLI, local transcripts | Nov 2026 |
| gitsquashed.com | GitHub Wrapped 2026 — username → story + card, no sign-in | Live |
| HA Wrapped | Home Assistant year in review, scrolling story | Dec 2026 |

**Lesson:** GitHub-wrapped and agent-log-wrapped are *derivative right now* —
a dozen people shipped them this month. Any entry that reads GitHub activity
or agent logs will look like a copy. **The open lane is free-text wrapped:**
no GitHub, no logs, no install — anyone, any year. Nothing found doing that.

## 5. Netlify AI Gateway — how it really works

Sources: https://docs.netlify.com/build/ai-gateway/overview + Netlify's own
AI Gateway skill docs (skills.yangsir.net / claudeskills.info).

- Available on **credit-based plans only, including Free**. No API keys: the
  gateway injects provider env vars automatically; instantiate the official
  SDK with **no args** inside a Netlify Function / Edge Function
  (e.g. `new GoogleGenAI({})`, `new OpenAI()`, `new Anthropic()`).
- **Not browser-callable** — calls belong in Functions/Edge Functions only.
- **Runtime-only credentials** — never call from build scripts, prerender/SSG
  or build plugins; they get no credentials and fail. Do AI work at request
  time.
- **60-second sync timeout** — stream long generations or keep them short.
- **Requires one production deploy** — the gateway does not activate until a
  project has had at least one production deploy.
- **Credit-metered** — usage draws down Netlify credits; errors once exhausted.
- Providers: OpenAI, Anthropic, Google Gemini, OpenRouter, TypeSafe. Image
  generation via Gemini image models.
- **Don't hardcode model lists** — check the live providers endpoint
  (`https://api.netlify.com/api/v1/ai-gateway/providers/detailed`) at build
  time and pick a current model.
- Canonical example: Netlify's TanStack Start chat template
  (github.com/netlify-templates/tanstack-template) — Claude via gateway, no
  key, streaming. Use it as the reference implementation pattern.

## 6. Netlify Database — how it really works (for the record)

Sources: skillmd.com/skills/bg-szy/netlify-database, netlify.com/blog
(Netlify DB), happycapy.ai/skills/netlify-db.

- Managed Neon Postgres, zero-config. Modern client `@netlify/database`
  (`getDatabase()`, `db.sql\`...\``); legacy `@netlify/neon` is superseded.
- Migrations under `netlify/database/migrations/`; `npx netlify db init`
  provisions + optionally adds Drizzle. Queryable from Functions, Edge
  Functions, Builds, Agent Runners.
- Dev databases work 7 days before you must connect a Neon account.
- **Decision: NOT used.** The chosen concept needs no persistence — sharing
  works via URL-encoded state (zero gateway cost on views). Database would add
  a Neon-account step and moderation risk (public user content) for no gain.
  AI Gateway is the single star primitive, which also keeps the submission
  story clean ("the featured primitive you used" is singular in the form).

## 7. Competitor summary (what to beat)

- The 6 showcase archetypes (morning brief / commit wrapped / bookshelf /
  out-of-office / retro board / highlight reel) — expect many copies.
- The wrapped-CLI wave (tokenwrapped, ai-recap, Claude Wrapped, gitsquashed)
  — all dev-only, install/CLI-based, GitHub-or-logs input.
- **Our gap:** a wrapped app for *everyone*, web-native, no install, no
  sign-in, free-text input, agent persona, shareable story. Nothing found in
  that exact lane.
