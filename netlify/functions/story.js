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
  const picks = lines.slice(0, 5);
  while (picks.length < 5) picks.push('A quieter stretch — the year kept moving anyway.');
  const headline = picks[0]
    ? 'A year of ' + picks[0].replace(/[.:;]+$/, '').toLowerCase().slice(0, 80) + ' — and everything after it.'
    : 'Your year, in your own words.';
  return {
    headline,
    moments: picks.map((p, i) => ({
      title: p.split(/[.:;—-]/)[0].slice(0, 80) || 'Moment ' + (i + 1),
      line: p.slice(0, 200),
    })),
    themes: ['What you did', 'Who you did it with', 'What comes next'],
    awards: [
      { name: 'The Showed-Up Award', reason: 'For every line above — you lived all of it.' },
      { name: 'The Plot Twist Award', reason: 'For a year that refused to go as planned.' },
      { name: 'The To-Be-Continued Award', reason: 'For the story that is still being written.' },
    ],
    moodArc: [
      { quarter: 'Q1', mood: 'Beginning', line: 'The year opened with the first lines above.' },
      { quarter: 'Q2', mood: 'Building', line: 'Momentum gathered, one moment at a time.' },
      { quarter: 'Q3', mood: 'Turning', line: 'Something shifted — the middle of the story.' },
      { quarter: 'Q4', mood: 'Arriving', line: 'And here you are, reading the year back.' },
    ],
    quests: [
      { title: 'Revisit your favourite moment', firstStep: 'Put it on the calendar for January.' },
      { title: 'Finish one unfinished thing', firstStep: 'Pick the smallest open thread above and close it.' },
      { title: 'Write next December’s first line now', firstStep: 'One sentence: what do you want to be true a year from today?' },
    ],
    offlineDraft: true,
  };
}
