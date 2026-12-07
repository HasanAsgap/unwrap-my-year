// Tests for the Unwrap function + story helpers.
// AI path is NOT tested here (needs live gateway credentials): valid input
// without credentials must fail gracefully with 502, never crash.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/unwrap.js';
import { parseStory, normalizeStory, buildOfflineStory } from '../netlify/functions/story.js';

const req = (method, body, headers = {}) => new Request('http://localhost/api/unwrap', {
  method,
  headers: { 'Content-Type': 'application/json', ...headers },
  body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
});

test('GET returns 405', async () => {
  const res = await handler(req('GET'));
  assert.equal(res.status, 405);
});

test('POST with bad JSON returns 400', async () => {
  const res = await handler(req('POST', '{not json'));
  assert.equal(res.status, 400);
});

test('POST with empty moments returns 400', async () => {
  const res = await handler(req('POST', { moments: 'hi' }));
  assert.equal(res.status, 400);
  const j = await res.json();
  assert.match(j.error, /little more/);
});

test('POST with >8000 chars returns 400', async () => {
  const res = await handler(req('POST', { moments: 'x'.repeat(8001) }));
  assert.equal(res.status, 400);
});

test('POST valid input without gateway credentials returns 502, not a crash', async () => {
  const res = await handler(req('POST', { moments: 'January: quit my job. February: first user signed up.' }));
  assert.equal(res.status, 502);
  const j = await res.json();
  assert.match(j.error, /wrapping paper tore/);
});

test('parseStory strips ```json fences', () => {
  const s = parseStory('```json\n{"headline":"Hi","moments":[]}\n```');
  assert.equal(s.headline, 'Hi');
});

test('parseStory throws on garbage', () => {
  assert.throws(() => parseStory('not json at all'));
});

test('normalizeStory keeps a full story and fills gaps in a thin one', () => {
  const full = normalizeStory({
    headline: 'A year of building',
    moments: [{ title: 'Quit', line: 'Left the job.' }],
    themes: ['A', 'B', 'C'],
    awards: [{ name: 'X', reason: 'Y' }],
    moodArc: [{ quarter: 'Q1', mood: 'Brave', line: 'Started.' }],
    quests: [{ title: 'Ship', firstStep: 'Open the editor.' }],
  });
  assert.equal(full.headline, 'A year of building');
  assert.equal(full.moments.length, 1);
  assert.equal(full.themes.length, 3);
  assert.equal(full.awards.length, 3); // padded to 3
  assert.equal(full.moodArc.length, 4); // padded to 4
  assert.equal(full.quests.length, 3); // padded to 3
  assert.throws(() => normalizeStory({ headline: '' }), /bad story shape/);
  assert.throws(() => normalizeStory({ headline: 'x', moments: [] }), /bad story shape/);
});

test('buildOfflineStory is extractive: every moment line comes from the input', () => {
  const input = 'January: quit my job to build an app.\nFebruary: first user signed up, it was my mum.';
  const story = buildOfflineStory(input);
  assert.equal(story.offlineDraft, true);
  assert.equal(story.moments.length, 5);
  assert.match(story.moments[0].line, /quit my job/);
  assert.match(story.moments[1].line, /first user signed up/);
  assert.equal(story.moodArc.length, 4);
  assert.equal(story.quests.length, 3);
});
