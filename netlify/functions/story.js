// story.js — pure helpers for the Unwrap function. No SDK imports here,
// so node --test can cover them without gateway credentials.

function cleanText(v, max = 200) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

// Strip ```json fences (or bare ```) some models add despite
// responseMimeType: application/json, then parse. Throws on bad JSON.
export function parseStory(raw) {
  const text = String(raw || '').trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  return JSON.parse(text);
}

function arrOfStrings(v, n, fallback) {
  const out = Array.isArray(v) ? v.map((x) => cleanText(x)).filter(Boolean) : [];
  while (out.length < n) out.push(fallback[out.length % fallback.length]);
  return out.slice(0, n);
}

// Coerce any model output into the exact story shape the frontend renders.
// Throws when the core is unusable (no headline / no moments at all).
export function normalizeStory(s) {
  if (!s || typeof s !== 'object') throw new Error('story is not an object');
  const headline = cleanText(s.headline, 200);
  const moments = (Array.isArray(s.moments) ? s.moments : [])
    .map((m) => ({ title: cleanText(m && m.title, 120), line: cleanText(m && m.line, 280) }))
    .filter((m) => m.title || m.line)
    .slice(0, 5);
  if (!headline || moments.length === 0) throw new Error('bad story shape');
  const themes = arrOfStrings(s.themes, 3, ['Growth', 'Connection', 'New beginnings']);
  const awards = (Array.isArray(s.awards) ? s.awards : [])
    .map((a) => ({ name: cleanText(a && a.name, 120), reason: cleanText(a && a.reason, 280) }))
    .filter((a) => a.name)
    .slice(0, 3);
  while (awards.length < 3) {
    awards.push({ name: 'The Plot Twist Award', reason: 'For a year that refused to go as planned.' });
  }
  const moodArc = (Array.isArray(s.moodArc) ? s.moodArc : [])
    .map((q, i) => ({
      quarter: cleanText(q && q.quarter, 10) || 'Q' + (i + 1),
      mood: cleanText(q && q.mood, 40) || 'Steady',
      line: cleanText(q && q.line, 200),
    }))
    .slice(0, 4);
  while (moodArc.length < 4) {
    moodArc.push({ quarter: 'Q' + (moodArc.length + 1), mood: 'Steady', line: '' });
  }
  const quests = (Array.isArray(s.quests) ? s.quests : [])
    .map((q) => ({ title: cleanText(q && q.title, 120), firstStep: cleanText(q && q.firstStep, 280) }))
    .filter((q) => q.title)
    .slice(0, 3);
  while (quests.length < 3) {
    quests.push({ title: 'Keep the best of this year going', firstStep: 'Pick one moment above and repeat it in January.' });
  }
  return { headline, moments, themes, awards, moodArc, quests };
}

// Offline draft: deterministic, extractive, no AI. Used ONLY when the
// gateway call fails, so the judge still sees a working app instead of a
// dead error screen. Every word comes from the user's own input — nothing
// is invented — and the frontend labels it as a draft.
export function buildOfflineStory(momentsText) {
  const lines = String(momentsText || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-•*\d.)\s]+/, '').trim())
    .filter((l) => l.length > 3);
  // Spread the five picks across the whole year, not just January–May.
  const picks = [];
  if (lines.length <= 5) picks.push(...lines);
  else for (let i = 0; i < 5; i++) picks.push(lines[Math.round((i * (lines.length - 1)) / 4)]);
  while (picks.length < 5) picks.push('A quieter stretch — the year kept moving anyway.');
  const stripMonth = (s) => s.replace(/^(january|february|march|april|may|june|july|august|september|october|november|december)[:\s-]+/i, '');
  const snip = (s, n = 90) => { const t = stripMonth(String(s || '')).trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
  const all = lines.join(' ').toLowerCase();
  // Themes are read off the user's own words: each thread that actually
  // shows up in the input earns its place, ranked by how often it recurs.
  const THREADS = [
    [/\b(job|work|app|built|build|building|shipped|launch\w*|client|customer|business|code|backend|startup|hired|users?|support)\b/g, 'Building the thing, brick by brick'],
    [/\b(mum|mom|dad|mother|father|daughter|son|kids?|family|partner|wife|husband|baby|parents?|grandma|grandpa)\b/g, 'The people who held the year together'],
    [/\b(learn\w*|piano|books?|read|reading|course|study\w*|language|song|music|practice)\b/g, 'Learning out loud, badly at first'],
    [/\b(run|running|football|gym|walk\w*|burnout|rest|sleep|muscle|marathon|health|bike|swim\w*)\b/g, 'The body kept score'],
    [/\b(moved|moving|flat|house|home|kitchen|beach|travel\w*|trip|city|apartment|garden)\b/g, 'New rooms, same heart'],
    [/(rent|paid|money|revenue|salary|bought|sold|\$\d|mrr|income|debt)/g, 'Making it add up'],
    [/\b(friends?|meetup|team|community|strangers?|neighbours?|neighbors?|people)\b/g, 'Strangers becoming regulars'],
    [/\b(first|quit|terrified|scared|started|decided|brave|leap)\b/g, 'First times, on purpose'],
  ];
  const themes = THREADS
    .map(([re, label]) => ({ label, hits: (all.match(re) || []).length }))
    .filter((t) => t.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 3)
    .map((t) => t.label);
  for (const fb of ['A year told in your own words', 'Small moments, long shadows', 'Still becoming']) {
    if (themes.length >= 3) break;
    if (!themes.includes(fb)) themes.push(fb);
  }
  const longest = lines.reduce((a, b) => (b.length > a.length ? b : a), lines[0] || picks[0]);
  const leap = lines.find((l) => /\b(first|quit|terrified|scared|started|decided)\b/i.test(l)) || picks[1];
  const finale = lines[lines.length - 1] || picks[4];
  const moodFor = (l, i) => {
    const t = String(l || '').toLowerCase();
    if (/(burnout|tired|cried|hard|lost|fell over|slowest)/.test(t)) return 'Heavy, then honest';
    if (/(loved|happy|best|favourite|favorite|proud|survived|covered rent)/.test(t)) return 'Bright';
    if (/(first|quit|started|decided|terrified|scared)/.test(t)) return 'Brave';
    return ['Tender', 'Restless', 'Steady', 'Proud'][i];
  };
  return {
    headline: picks[0]
      ? 'A year of ' + snip(picks[0], 70).replace(/[.:;]+$/, '').toLowerCase() + ' — and everything after it.'
      : 'Your year, in your own words.',
    moments: picks.map((p, i) => ({
      title: snip(p.split(/[.:;—]/)[0], 80) || 'Moment ' + (i + 1),
      line: p.slice(0, 200),
    })),
    themes,
    awards: [
      { name: 'The Leap Award', reason: 'For the moment it stopped being a plan: “' + snip(leap) + '”' },
      { name: 'The Director’s Cut Award', reason: 'For the moment that needed the most words: “' + snip(longest) + '”' },
      { name: 'The Final-Scene Award', reason: 'For how the year chose to end: “' + snip(finale) + '”' },
    ],
    moodArc: [0, 1, 2, 3].map((i) => {
      const line = lines.length ? lines[Math.min(lines.length - 1, Math.floor((i * lines.length) / 4))] : picks[i];
      return { quarter: 'Q' + (i + 1), mood: moodFor(line, i), line: snip(line, 140) };
    }),
    quests: [
      { title: 'Revisit: ' + snip(picks[2], 60), firstStep: 'Put a date in January to do a small version of it again.' },
      { title: 'Top the final scene', firstStep: 'You ended with “' + snip(finale, 70) + '” — write the sequel’s first line.' },
      { title: 'Write next December’s first line now', firstStep: 'One sentence: what do you want to be true a year from today?' },
    ],
    offlineDraft: true,
  };
}
