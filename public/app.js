// Unwrap My Year — frontend (complete).
// Flow: input -> POST /api/unwrap -> story cards -> share link (URL hash)
// -> PNG card (canvas 1080x1920). Story views never call the AI again:
// the story JSON is compressed into the URL hash.
// If the gateway call fails, an offline draft is built from the user's own
// words (extractive only, labelled as a draft) so the app never shows a
// dead screen. All rendering is XSS-safe: AI text goes through textContent,
// never innerHTML.

// Sample years (from docs/sample-year.md).
const SAMPLES = {
  maya: `January: quit my job to build an app full-time. Terrified and thrilled.
February: first user signed up. It was my mum. Then a stranger from Brazil.
March: rewrote the whole backend at 3am because the first version fell over at 40 users.
April: got my first paying customer, $9 a month. Cried a little.
May: spoke at a local meetup. 12 people came. 3 asked real questions.
June: burnout. Didn't open the laptop for two weeks. Walked a lot.
July: came back, deleted half the features, kept the ones people actually used.
August: a YouTuber reviewed the app. 2,000 signups in a weekend. Server survived.
September: hired my first contractor for design. Learned to let go.
October: revenue covered rent for the first time.
November: shipped the feature I was scared to build. Users loved it.
December: 1,400 users, $1,100 MRR, and I still answer every support email myself.`,
  dani: `January: decided to learn piano. Couldn't read music.
March: first full song, played badly, for my partner. They clapped anyway.
May: joined a weekend football team. Pulled a muscle in week two.
July: finished a 10k run. Slowest in my group, finished anyway.
September: read 24 books. Favourite was a novel about lighthouse keepers.
November: taught my dad to video call. He calls every Sunday now.
December: I can play three songs all the way through.`,
  sari: `February: my daughter took her first steps in the kitchen.
April: we moved to a smaller flat near my parents. Best decision of the year.
June: my son learned to ride a bike. I ran behind him for an hour.
August: a week at the beach. No phones at dinner, all week.
October: my mother turned 60. We cooked her favourite meal, all of us.
December: the kids made paper snowflakes for the window. The flat looks ridiculous. I love it.`,
};

const $ = (id) => document.getElementById(id);
const LZ = window.LZString;

let currentStory = null;
let cardIndex = 0;
let cardCount = 0;

const GRADIENTS = [
  'linear-gradient(135deg,#ff5c39,#ff9a3d)',
  'linear-gradient(135deg,#7c5cff,#b04dff)',
  'linear-gradient(135deg,#00b39a,#00d4a6)',
  'linear-gradient(135deg,#ff3d81,#ff7a3d)',
  'linear-gradient(135deg,#2b6cff,#00c2ff)',
  'linear-gradient(135deg,#ff8a00,#ffc93d)',
];

function show(screenId) {
  for (const id of ['screen-input', 'screen-loading', 'screen-story', 'screen-error']) {
    $(id).classList.toggle('hidden', id !== screenId);
  }
}

// Offline draft: mirrors netlify/functions/story.js buildOfflineStory.
// Extractive only — every word comes from the user's own input.
function buildOfflineStory(momentsText) {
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

const LOADING_LINES = [
  'Reading your year…',
  'Picking the five moments that mattered…',
  'Naming your themes…',
  'Minting your awards…',
  'Charting the mood arc…',
  'Writing your 2027 quests…',
];

function setLoadingStep(i) {
  $('loading-line').textContent = LOADING_LINES[i % LOADING_LINES.length];
  $('loading-fill').style.width = ((i + 1) / LOADING_LINES.length) * 100 + '%';
  [...$('loading-steps').children].forEach((d, j) => d.classList.toggle('on', j <= i));
}

async function unwrap(moments) {
  show('screen-loading');
  let lineIdx = 0;
  setLoadingStep(0);
  const ticker = setInterval(() => {
    lineIdx = Math.min(lineIdx + 1, LOADING_LINES.length - 1);
    setLoadingStep(lineIdx);
  }, 2200);
  try {
    const res = await fetch('/api/unwrap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moments }),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) throw new Error('unwrap failed: ' + res.status);
    const story = await res.json();
    renderStory(story, false);
  } catch (err) {
    // Gateway unreachable / out of credits: show an honest offline draft
    // instead of a dead error screen.
    console.warn('AI unwrap failed, showing offline draft:', err.message);
    renderStory(buildOfflineStory(moments), true);
  } finally {
    clearInterval(ticker);
  }
}

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function buildCards(story) {
  const cards = [];
  cards.push({ kicker: 'Your 2026 in one line', title: story.headline, body: '' });
  (story.moments || []).forEach((m) => {
    cards.push({ kicker: 'Defining moment', title: m.title, body: m.line });
  });
  cards.push({ kicker: 'The threads that ran through it', title: (story.themes || []).join(' · '), body: '' });
  (story.awards || []).forEach((a) => {
    cards.push({ kicker: 'Award', title: a.name, body: a.reason });
  });
  const mood = (story.moodArc || [])
    .map((q) => `${q.quarter}: ${q.mood}${q.line ? ' — ' + q.line : ''}`)
    .join('\n');
  cards.push({ kicker: 'Your mood arc', title: 'How the year felt', body: mood, pre: true });
  const questLines = (story.quests || [])
    .map((q) => `• ${q.title} — first step: ${q.firstStep}`)
    .join('\n');
  cards.push({ kicker: 'Your 2027 quests', title: 'Three quests for next year', body: questLines, pre: true });
  return cards;
}

function renderStory(story, isDraft) {
  currentStory = story;
  const cards = buildCards(story);
  const wrap = $('cards');
  wrap.innerHTML = '';
  cards.forEach((c, i) => {
    const article = el('article', null, 'card');
    article.style.background = GRADIENTS[i % GRADIENTS.length];
    article.style.display = i === 0 ? 'block' : 'none';
    article.appendChild(el('p', c.kicker, 'kicker'));
    article.appendChild(el('h2', c.title));
    if (c.body) {
      const bodyEl = el('p', c.body, 'card-body');
      if (c.pre) bodyEl.style.whiteSpace = 'pre-line';
      article.appendChild(bodyEl);
    }
    article.addEventListener('click', () => nextCard());
    wrap.appendChild(article);
  });
  cardCount = cards.length;
  cardIndex = 0;
  updateProgress();
  $('draft-banner').classList.toggle('hidden', !isDraft);
  // Share link: story state in the URL hash — opening it renders the
  // story with zero AI calls.
  history.replaceState(null, '', '#s=' + LZ.compressToEncodedURIComponent(JSON.stringify(story)));
  show('screen-story');
}

function updateProgress() {
  const bar = $('progress');
  bar.innerHTML = '';
  const fill = el('div');
  fill.style.width = ((cardIndex + 1) / Math.max(cardCount, 1)) * 100 + '%';
  bar.appendChild(fill);
  const dots = $('progress-dots');
  dots.innerHTML = '';
  for (let i = 0; i < cardCount; i++) {
    const d = el('button', null, 'dot' + (i === cardIndex ? ' on' : i < cardIndex ? ' done' : ''));
    d.type = 'button';
    d.setAttribute('aria-label', 'Go to card ' + (i + 1) + ' of ' + cardCount);
    if (i === cardIndex) d.setAttribute('aria-current', 'true');
    d.addEventListener('click', () => { cardIndex = i; updateProgress(); });
    dots.appendChild(d);
  }
  $('card-counter').textContent = 'Card ' + (cardIndex + 1) + ' of ' + cardCount;
  const cards = $('cards').children;
  for (let i = 0; i < cards.length; i++) {
    cards[i].style.display = i === cardIndex ? 'block' : 'none';
    cards[i].classList.remove('active');
  }
  if (cards[cardIndex]) {
    void cards[cardIndex].offsetWidth; // restart enter animation
    cards[cardIndex].classList.add('active');
  }
  $('prev-card').disabled = cardIndex === 0;
  $('next-card').textContent = cardIndex === cardCount - 1 ? 'Finish' : 'Next →';
}

function nextCard() {
  if (cardIndex < cardCount - 1) { cardIndex++; updateProgress(); }
}
function prevCard() {
  if (cardIndex > 0) { cardIndex--; updateProgress(); }
}

function downloadCard() {
  if (!currentStory) return;
  const W = 1080, H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#ff5c39'); grad.addColorStop(1, '#7c5cff');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  const wrap = (text, x, y, maxW, lineH, font) => {
    ctx.font = font;
    const words = String(text).split(/\s+/);
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y); y += lineH; line = w;
      } else line = test;
    }
    if (line) { ctx.fillText(line, x, y); y += lineH; }
    return y;
  };
  let y = 150;
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText('UNWRAP MY YEAR · 2026', 80, y); y += 105;
  y = wrap(currentStory.headline, 80, y, W - 160, 84, 'bold 66px system-ui, sans-serif');
  y += 36;
  if ((currentStory.themes || []).length) {
    y = wrap(currentStory.themes.join('  ·  '), 80, y, W - 160, 48, 'bold 36px system-ui, sans-serif');
    y += 28;
  }
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('FIVE DEFINING MOMENTS', 80, y); y += 58;
  (currentStory.moments || []).slice(0, 5).forEach((m, i) => {
    y = wrap((i + 1) + '. ' + m.title, 80, y, W - 160, 50, 'bold 38px system-ui, sans-serif');
    y += 8;
  });
  y += 24;
  (currentStory.awards || []).slice(0, 2).forEach((a) => {
    y = wrap('🏆 ' + a.name, 80, y, W - 160, 50, 'bold 38px system-ui, sans-serif');
    y += 6;
  });
  if ((currentStory.moodArc || []).length) {
    y += 20;
    y = wrap('Mood arc: ' + currentStory.moodArc.map((q) => q.mood).join(' → '), 80, y, W - 160, 48, '36px system-ui, sans-serif');
  }
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText('unwrap-my-year.netlify.app', 80, H - 90);
  ctx.font = '30px system-ui, sans-serif';
  ctx.fillText('Powered by the Netlify AI Gateway', 80, H - 42);
  const a = document.createElement('a');
  a.download = 'my-2026-unwrapped.png';
  a.href = canvas.toDataURL('image/png');
  a.click();
}

$('unwrap-btn').addEventListener('click', () => {
  const moments = $('moments').value.trim();
  if (moments.length < 40) {
    // Nudge, don't block: thin input still works, but richer is better.
    if (!confirm('That looks a little thin — add a few more moments for a better story? (OK = unwrap anyway)')) return;
  }
  unwrap(moments);
});

$('try-sample-btn').addEventListener('click', () => unwrap(SAMPLES.maya));

document.querySelectorAll('.chips button').forEach((b) => {
  b.addEventListener('click', () => { $('moments').value = SAMPLES[b.dataset.sample] || ''; });
});

$('retry-btn').addEventListener('click', () => show('screen-input'));
$('again').addEventListener('click', () => { history.replaceState(null, '', location.pathname); show('screen-input'); });
$('prev-card').addEventListener('click', (e) => { e.stopPropagation(); prevCard(); });
$('next-card').addEventListener('click', (e) => { e.stopPropagation(); nextCard(); });
$('copy-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $('copy-link').textContent = 'Copied!';
    setTimeout(() => { $('copy-link').textContent = 'Copy story link'; }, 2000);
  } catch {
    prompt('Copy your story link:', location.href);
  }
});
$('download-card').addEventListener('click', downloadCard);
$('retry-ai').addEventListener('click', () => unwrap($('moments').value.trim() || SAMPLES.maya));
document.addEventListener('keydown', (e) => {
  if ($('screen-story').classList.contains('hidden')) return;
  if (e.key === 'ArrowRight') nextCard();
  if (e.key === 'ArrowLeft') prevCard();
});

// Deep link: open a shared story with no AI call.
if (location.hash.startsWith('#s=')) {
  try {
    const story = JSON.parse(LZ.decompressFromEncodedURIComponent(location.hash.slice(3)));
    if (story && story.headline) renderStory(story, !!story.offlineDraft);
  } catch { /* ignore bad links, fall through to input */ }
}
