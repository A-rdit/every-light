#!/usr/bin/env node
// One question: your history with Claude Code as a three-minute film. Everything happens on this computer.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { scan } from '../lib/scan.mjs'; import { facts, archetype } from '../lib/facts.mjs'; import { tell, STYLES } from '../lib/story.mjs'; import { build, moods } from '../lib/build.mjs'; import { person, PEOPLE } from '../lib/demo.mjs';

const HELP = `One question: your history with Claude Code as a three-minute film.

  one-question                        make the film and open it
  one-question facts                  show what the film could be about (for you or for Claude)

  --lang sv                 language: ${langs().join(', ')}, or the path to a translated copy of lang/en.json
  --name Alex               the name at the end of the film
  --journey journey.json    your own journey: title, words, moments, hidden names (see README)
  --style owl               ${Object.keys(STYLES).join(', ')}; chosen from your history if left out
  --mood midnight           soundtrack: ${moods().join(', ')}
  --hide "Acme=Secret Project"   rename a project; can be repeated
  --share                   safe to post: project names become Project A, B, C, and session titles and the first words are left out
  --show "Garden bot"       with --share: a project name that may be seen; can be repeated
  --first "Hi Claude"       other first words, or: --first off
  --from 2026-01-01  --to 2026-12-31
  --video post              also make an MP4: post (4:5), wide (16:9), square, story (9:16) or 1280x720. Needs Chrome, ffmpeg and Node 22
  --out folder              where to put it (default: ~/one-question)
  --demo maya               try it with a made-up person: ${Object.keys(PEOPLE).join(', ')}
  --fresh                   read the history again instead of using the copy from the last hour
  --no-open                 do not open the browser`;
function langs() { return fs.readdirSync(new URL('../lang', import.meta.url)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort((a, b) => (b === 'en') - (a === 'en') || a.localeCompare(b)); }
const die = m => { console.error('\n' + m); process.exit(1); }, log = m => console.error(m);
const FLAG = new Set(['share', 'fresh', 'no-open', 'help']), MANY = new Set(['hide', 'show']), KNOWN = new Set([...FLAG, ...MANY, 'lang', 'name', 'journey', 'style', 'mood', 'first', 'from', 'to', 'video', 'out', 'demo']);
const argv = process.argv.slice(2), o = { hide: [], show: [] }; let verb = 'film';
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '-h') { o.help = true; continue; } if (!argv[i].startsWith('--')) { if (argv[i] === 'facts') verb = 'facts'; else die(`I don't know "${argv[i]}". Try --help.`); continue; }
  const k = argv[i].slice(2); if (!KNOWN.has(k)) die(`I don't know --${k}. Try --help.`);
  if (FLAG.has(k)) o[k] = true; else { const v = argv[++i]; if (v === undefined || v.startsWith('--')) die(`--${k} needs a value.`); MANY.has(k) ? o[k].push(v) : (o[k] = v); }
}
if (o.help) { console.log(HELP); process.exit(0); }

// the journey file holds the same choices, and more; what is typed on the command line wins
let J = {}; if (o.journey) { try { J = JSON.parse(fs.readFileSync(o.journey, 'utf8')); } catch (e) { die(`I could not read the journey file ${o.journey}: ${e.message}`); } }
const ok = ['language', 'name', 'title', 'style', 'mood', 'accent', 'hide', 'share', 'show', 'first', 'from', 'to', 'moments', 'chapters', 'lines', 'video']; for (const k of Object.keys(J)) if (!ok.includes(k)) log(`Note: the journey file has "${k}", which I don't use. I know: ${ok.join(', ')}.`);
const day = (s, what) => { if (s === undefined) return; const d = new Date(s + 'T00:00:00'); if (!/^\d{4}-\d\d-\d\d$/.test(s) || isNaN(d)) die(`${what} must be a date such as 2026-12-31, not "${s}".`); return +d; };
for (const m of J.moments || []) { day(m.date, 'Every moment\'s date'); if (!m.text) die(`The moment on ${m.date} has no text.`); }
const hide = { ...(J.hide || {}) }; for (const h of o.hide) { const [a, ...b] = h.split('='); hide[a.trim()] = b.join('=').trim() || 'Secret Project'; }
const style = o.style || J.style; if (style && !STYLES[style]) die(`There is no style "${style}". Choose from ${Object.keys(STYLES).join(', ')}.`);
const mood = o.mood || J.mood; if (mood && !moods().includes(mood)) die(`There is no mood "${mood}". Choose from ${moods().join(', ')}.`);

const out = path.resolve(o.out || path.join(os.homedir(), 'one-question')); fs.mkdirSync(out, { recursive: true });
let R; const cache = path.join(out, '.history.json');
if (o.demo) { R = person(o.demo); if (!R) die(`There is no made-up person "${o.demo}". Choose from ${Object.keys(PEOPLE).join(', ')}.`); }
else if (!o.fresh && fs.existsSync(cache) && Date.now() - fs.statSync(cache).mtimeMs < 36e5) R = JSON.parse(fs.readFileSync(cache, 'utf8'));
else { R = await scan({ log }); if (!R?.msgs.length) die('I found no Claude Code history on this computer. Use Claude Code for a few days, or look at a made-up person: --demo maya'); fs.writeFileSync(cache, JSON.stringify(R), { mode: 0o600 }); }

const a = day(o.from || J.from, '--from') ?? 0, b = day(o.to || J.to, '--to'), only = o.from || o.to || J.from || J.to ? [a, b ? b + 864e5 : Infinity] : undefined, share = o.share || J.share || false;
const f = facts(R, { hide, share, show: [...(J.show || []), ...o.show], only }); if (!f) die('There is no history between those dates.');
if (f.lights < 200) die('There is too little history for a film yet. Come back after a few sessions, or look at a made-up person: --demo maya');

if (verb === 'facts') {
  // what a film could be about: enough for a person, or for Claude, to choose the moments that mattered
  const at = d => { const x = new Date(f.start); x.setDate(x.getDate() + d); return x.toLocaleDateString('sv'); }, per = new Map(); for (const [t, s, , p] of f.pts) { const d = Math.floor(t / 1440), x = per.get(d) || per.set(d, { n: 0, p: {}, s: {} }).get(d); x.n++; x.p[p] = (x.p[p] || 0) + 1; if (f.sess[s]?.[4]) x.s[s] = (x.s[s] || 0) + 1; }
  const most = q => Object.entries(q).sort((x, y) => y[1] - x[1]), nm = i => (f.proj[i] === '*' ? 'Other projects' : f.proj[i]);
  const seen = {}; for (const [t, , , p] of f.pts) { const d = Math.floor(t / 1440); (seen[p] ||= [d, d])[1] = d; }
  console.log(JSON.stringify({ first_words: f.first, from: at(0), to: at(f.span - 1), suggested_style: archetype(f), days: f.span, active_days: f.active, longest_streak: f.streak, longest_break: f.gap, sessions: f.sessions, messages: f.prompts, hours: f.hours, helpers: f.helpers, sessions_at_once: f.peak, tokens: f.total, busiest_hour: f.hour, share_at_night: +f.night.toFixed(2), share_at_weekends: +f.weekend.toFixed(2), commits: f.commits, lines_written: f.lines, models: f.models.slice(0, 5).map(([n, v]) => [n, +v.toFixed(3)]),
    projects: f.proj.map((n, i) => ({ name: nm(i), share: +f.pShare[i].toFixed(3), first_day: seen[i] && at(seen[i][0]), last_day: seen[i] && at(seen[i][1]) })),
    biggest_days: [...per].sort((x, y) => y[1].n - x[1].n).slice(0, 8).map(([d, x]) => ({ date: at(d), mostly: nm(most(x.p)[0][0]), sessions: most(x.s).slice(0, 4).map(([s]) => f.sess[s][4]) })) }, null, 1));
  process.exit(0);
}

let lang = o.lang || J.language || (Intl.DateTimeFormat().resolvedOptions().locale || 'en').slice(0, 2); const file = /\.json$/.test(lang) ? path.resolve(lang) : null;
if (!file && !langs().includes(lang)) { if (o.lang || J.language) die(`"${lang}" is not translated yet. I have ${langs().join(', ')}. For another language, copy lang/en.json, translate it, and pass its path: --lang my-language.json`); lang = 'en'; }
let L; try { const en = JSON.parse(fs.readFileSync(new URL('../lang/en.json', import.meta.url), 'utf8')), x = JSON.parse(fs.readFileSync(file || new URL(`../lang/${lang}.json`, import.meta.url), 'utf8')); L = { ...en, ...x, title: { ...en.title, ...x.title }, views: { ...en.views, ...x.views } }; new Intl.NumberFormat(L._locale); } catch (e) { die(`I could not use the language file: ${e.message}`); }
let name = o.name ?? J.name; if (name === undefined) { if (o.demo) name = PEOPLE[o.demo].name; else { try { name = execSync('git config --global user.name', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split(/\s+/)[0]; } catch {} name ||= os.userInfo().username; name = name[0].toUpperCase() + name.slice(1); } }
const said = o.first ?? J.first, first = said === 'off' || said === false ? false : said || (share ? false : undefined);
const story = tell(f, L, { ...J, name, style, first }), slug = (story.title + (o.demo ? ' ' + o.demo : '')).toLocaleLowerCase(L._locale).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'film';
const r = build(story, f.pts, path.join(out, slug + '.html'), { mood });
log(`\n"${story.title}", for ${name}: ${f.sessions.toLocaleString('en')} sessions over ${f.span} days as ${f.lights.toLocaleString('en')} lights. Style ${story.who}, music ${r.mood}.`);
if (!share && !o.demo) log('This film shows your project names and, when you fly around in it, your session titles. Add --share for one that is safe to post.');
console.log(r.out);
const shape = o.video || J.video; if (shape) { const { record } = await import('../lib/record.mjs'); log('\nFilming it. This takes a few minutes.'); try { const v = await record(r.out, path.join(out, `${slug}-${shape}.mp4`), { shape, log }); console.log(v.out); } catch (e) { die(e.message); } }
else if (!o['no-open']) { const [c, ...x] = process.platform === 'win32' ? ['cmd', '/c', 'start', '', r.out] : process.platform === 'darwin' ? ['open', r.out] : ['xdg-open', r.out]; spawn(c, x, { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); }
