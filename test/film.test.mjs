import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { scan } from '../lib/scan.mjs'; import { facts, archetype, modelName } from '../lib/facts.mjs'; import { tell, shorten, STYLES } from '../lib/story.mjs'; import { person, PEOPLE } from '../lib/demo.mjs'; import { moods } from '../lib/build.mjs';

const dir = new URL('../lang/', import.meta.url), L = Object.fromEntries(fs.readdirSync(dir).map(f => [f.slice(0, -5), JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'))])), holes = v => (JSON.stringify(v).match(/\{\w+\}/g) || []).sort().join();
const bin = fileURLToPath(new URL('../bin/every-light.mjs', import.meta.url)), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'everylight-test-')); test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const run = (...a) => spawnSync(process.execPath, [bin, ...a, '--no-open'], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: path.join(tmp, 'claude') } });

test('every language has every text, with the same blanks to fill in', () => {
  for (const [k, l] of Object.entries(L)) { assert.deepEqual(Object.keys(l).sort(), Object.keys(L.en).sort(), k); for (const [key, v] of Object.entries(L.en)) if (key[0] !== '_') assert.equal(holes(l[key]), holes(v), `${k}.${key}`); }
});
test('every made-up person gets a complete film in every language', () => {
  const told = new Set();
  for (const id of Object.keys(PEOPLE)) { const f = facts(person(id)); told.add(archetype(f)); assert.ok(f.lights >= 2000 && f.lights < 60000, id + ' ' + f.lights);
    for (const l of Object.values(L)) { const s = tell(f, l, { name: PEOPLE[id].name }); assert.equal(s.forms.length, 10); assert.ok(moods().includes(s.style.mood)); for (const [a, b, , h] of s.cue) { assert.ok(a < b && b <= 169, `${id} ${a}-${b}`); assert.doesNotMatch(h, /undefined|NaN|\{\w+\}/); } assert.doesNotMatch(JSON.stringify(s.ui).replace(/"tip_\w+":"[^"]*"/g, ''), /undefined|NaN|\{\w+\}/); } }
  assert.ok(told.size >= 3, 'different people should get different films, got ' + [...told]);
});
test('a journey can set title, style, words and moments', () => {
  const f = facts(person('ingrid')), s = tell(f, L.en, { name: 'Ingrid', title: 'Lights on the coast', style: 'owl', lines: { started: ['A map', 'of lighthouses.'] }, moments: [{ date: '2026-06-20', text: 'We sailed <all> the way' }, { date: '1999-01-01', text: 'before the film' }] });
  assert.equal(s.title, 'Lights on the coast'); assert.equal(s.style.accent, STYLES.owl.accent); assert.equal(s.forms[7], 'moments'); assert.equal(s.moments.length, 1); const h = s.cue.map(c => c[3]).join(); assert.match(h, /of lighthouses\./); assert.match(h, /&lt;all&gt;/); assert.doesNotMatch(h, /<all>/);
});
test('--hide renames and merges projects; --share shows no names, titles or first words', () => {
  const R = person('kenji'), h = facts(R, { hide: { garden: 'Secret Project', 'Tea timer': 'Secret Project' } }); assert.equal(h.proj.filter(p => p === 'Secret Project').length, 1); assert.ok(!h.proj.some(p => /garden|tea/i.test(p)));
  const r = run('--demo', 'kenji', '--share', '--out', tmp); assert.equal(r.status, 0, r.stderr); const html = fs.readFileSync(r.stdout.trim().split('\n')[0], 'utf8'), data = html.slice(html.indexOf('const D='), html.indexOf('PTS=')); assert.ok(data.length > 1e4);
  for (const p of Object.keys(PEOPLE.kenji.projects)) for (const n of [p, p.replace(/-/g, ' ')]) assert.ok(!data.toLowerCase().includes(n), n); assert.ok(!data.includes('first draft')); assert.ok(!data.includes('lamp')); assert.match(data, /Project A/);
  const show = facts(R, { share: true, show: ['Tea timer'] }); assert.ok(show.proj.includes('Tea timer'));
});
test('the reader counts each reply once, at its first time, and finds helpers', async () => {
  const p = path.join(tmp, 'claude', 'projects', '-home-me-garden'); fs.mkdirSync(path.join(p, 's1', 'subagents'), { recursive: true });
  const a = (id, t, out, extra = {}) => JSON.stringify({ type: 'assistant', uuid: id + out, cwd: '/home/me/garden', timestamp: t, message: { id, model: 'claude-opus-5-5', content: [{ type: 'text', text: "You're absolutely right!" }], usage: { input_tokens: 10, output_tokens: out, cache_read_input_tokens: 1000, cache_creation_input_tokens: 100 } }, ...extra }), u = (t, text, extra = {}) => JSON.stringify({ type: 'user', uuid: t, cwd: '/home/me/garden', timestamp: t, message: { role: 'user', content: text }, ...extra });
  fs.writeFileSync(path.join(p, 's1.jsonl'), [u('2026-03-01T09:00:00Z', '<command-name>/clear</command-name>'), u('2026-03-01T09:00:01Z', 'noise', { isMeta: true }), u('2026-03-01T09:00:05Z', 'Please water the plants. Then rest.'), a('m1', '2026-03-01T09:00:10Z', 5), a('m1', '2026-03-01T09:00:11Z', 50), '{broken', a('m2', '2026-03-01T09:01:00Z', 7), JSON.stringify({ type: 'ai-title', aiTitle: 'Watering', sessionId: 's1' })].join('\n'));
  fs.writeFileSync(path.join(p, 's2.jsonl'), a('m1', '2026-03-02T09:00:10Z', 50) + '\n' + a('m3', '2026-03-02T09:00:20Z', 9) + '\n'); fs.writeFileSync(path.join(p, 's1', 'subagents', 'agent-1.jsonl'), a('m4', '2026-03-01T09:02:00Z', 3) + '\n');
  const R = await scan({ dir: path.join(tmp, 'claude', 'projects') }); assert.equal(R.msgs.length, 4); const m1 = R.msgs[0]; assert.equal(m1[4], 50); assert.equal(m1[0], Date.parse('2026-03-01T09:00:10Z')); assert.equal(R.subs.s1, 1); assert.equal(R.sess.s1.title, 'Watering'); assert.equal(R.sess.s1.first, 'Please water the plants. Then rest.'); assert.equal(R.prompts.length, 1); assert.equal(R.facts.please, 1);
  const f = facts(R); assert.equal(f.helpers, 1); assert.equal(f.active, 2); assert.equal(f.streak, 2);
});
test('the biggest day keeps its date across a clock change', () => { const f = facts(person('maya')), s = f.start + f.big.day * 864e5, d = new Date(f.big.at); assert.equal(d.getHours() > 9 && d.getHours() < 15, true); const x = new Date(f.start); x.setDate(x.getDate() + f.big.day); assert.equal(d.getDate(), x.getDate()); assert.ok(s); });
test('small things', () => {
  assert.equal(modelName('claude-opus-5-5'), 'Opus 5.5'); assert.equal(modelName('claude-haiku-4-5-20251001'), 'Haiku 4.5'); assert.equal(modelName('claude-3-5-sonnet-20241022'), 'Sonnet 3.5'); assert.equal(modelName('us.anthropic.claude-sonnet-5-v1:0'), 'Sonnet 5');
  assert.equal(shorten('I have a question. Can you help?'), 'I have a question.'); assert.ok(shorten('word '.repeat(60)).length <= 64); assert.equal(shorten('   '), null);
});
test('wrong input gets a clear answer', () => {
  for (const [a, m] of [[['--lang', 'xx', '--demo', 'maya'], /not translated/], [['--wat'], /don't know --wat/], [['--demo', 'bob'], /no made-up person/], [['--from', 'june'], /must be a date/], [['--name'], /needs a value/], [['--style', 'x', '--demo', 'maya'], /no style/]]) { const r = run(...a, '--out', tmp); assert.equal(r.status, 1, a.join(' ')); assert.match(r.stderr, m); }
});
