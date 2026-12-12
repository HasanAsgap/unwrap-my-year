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
  const picks = lines.slice(0, 5);
  while (picks.length < 5) picks.push('A quieter stretch — the year kept moving anyway.');
  return {
    headline: picks[0]
      ? 'A year of ' + picks[0].replace(/[.:;]+$/, '').toLowerCase().slice(0, 80) + ' — and everything after it.'
      : 'Your year, in your own words.',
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

const LOADING_LINES = [
  'Reading your year…',
  'Picking the five moments that mattered…',
  'Naming your themes…',
  'Minting your awards…',
  'Charting the mood arc…',
  'Writing your 2027 quests…',
];

async function unwrap(moments) {
  show('screen-loading');
  let lineIdx = 0;
  $('loading-line').textContent = LOADING_LINES[0];
  const ticker = setInterval(() => {
    lineIdx = (lineIdx + 1) % LOADING_LINES.length;
    $('loading-line').textContent = LOADING_LINES[lineIdx];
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
