// Picks the story: which scene fills each part of the film, and what it says.
// The music has a fixed arc (quiet, build, arrival, tension, arrival, quiet, build, daylight). What happens in it depends on the person.
import { archetype } from './facts.mjs';

export const STYLES = {
  director: { accent: '#ff5a26', mood: 'dawn',     tint: [1, .5, .2],   ring: [.45, .75, 1],  hue: ['#ff4420', '#4cc3ff', '#ffc23a', '#41e8a6', '#f3e9d6', '#b9f03c', '#4d74ff', '#ff6fa8', '#e0a062', '#9d7bff', '#8197ad'], sky: [[.985, .955, .9], [1, .74, .47]] },
  owl:      { accent: '#6fb7ff', mood: 'midnight', tint: [.32, .55, 1], ring: [.8, .6, 1],    hue: ['#4d8dff', '#b18cff', '#5fe0ff', '#ff7ab8', '#e9eeff', '#7dffcf', '#ffd27a', '#8f9bff', '#ff9a7a', '#4ad0c0', '#8593b8'], sky: [[.94, .95, .99], [1, .78, .72]] },
  devotee:  { accent: '#f2b632', mood: 'open',     tint: [1, .72, .25], ring: [.6, .95, .6],  hue: ['#ffc234', '#7ddc7a', '#ff8d4a', '#5cc8e8', '#fff0cf', '#d0ec5a', '#e78bb4', '#9ab8ff', '#c99a5b', '#66d9b0', '#a3a08c'], sky: [[.98, .97, .9], [.98, .83, .5]] },
  explorer: { accent: '#ff5c93', mood: 'dawn',     tint: [.25, .9, .7], ring: [1, .6, .75],   hue: ['#ff4d7e', '#2fd6c3', '#ffb52e', '#6a7dff', '#fff2e2', '#a8e83a', '#ff8647', '#42b4ff', '#e58cff', '#f2d24a', '#93a0a8'], sky: [[.96, .97, .94], [1, .76, .7]] },
  maker:    { accent: '#ff8a1f', mood: 'midnight', tint: [1, .42, .12], ring: [1, .75, .4],   hue: ['#ff7a1a', '#9fc4dc', '#ffd04d', '#5b8fb0', '#f5ead8', '#d9582f', '#7fd0b5', '#c7a56a', '#6f9bff', '#e8e27a', '#8d98a0'], sky: [[.97, .95, .91], [.98, .74, .42]] },
  newcomer: { accent: '#ff9d6b', mood: 'open',     tint: [1, .62, .4],  ring: [.65, .85, 1],  hue: ['#ff9a6b', '#8ad0ff', '#ffe08a', '#9be8b0', '#fff3e6', '#ff8fa8', '#b7a6ff', '#7fe0d8', '#e8c08a', '#c8ec7a', '#a9b0ba'], sky: [[.99, .97, .94], [1, .84, .68]] },
};
const CITY = ['range', 'clock', 'wall', 'gal', 'planet', 'fleet'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function tell(f, L, opt = {}) {
  const who = opt.style && STYLES[opt.style] ? opt.style : archetype(f), style = { ...STYLES[who], ...(opt.accent ? { accent: opt.accent } : {}) }, loc = L._locale;
  const S = { ...L, ...(opt.lines || {}) }, name = opt.name || '', title = opt.title || S.title[who];
  const num = n => Math.round(n).toLocaleString(loc), compact = n => new Intl.NumberFormat(loc, { notation: 'compact', compactDisplay: 'long', maximumSignificantDigits: n < 1e10 ? 2 : 3 }).format(n).replace(/^1,0 |^1\.0 /, '1 ');
  const tok = n => (n >= 1e6 ? S.tokens_de : S.tokens).replace('{n}', compact(n)), hour = h => new Date(2026, 0, 5, h).toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit' }), date = (t, o) => new Date(t).toLocaleDateString(loc, o || { day: 'numeric', month: 'long' });
  const other = n => (n === '*' ? S.everything : n);
  const fill = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  // pieces of a caption: lines that slide up, a number that counts, a small line under it
  const lines = (x, v) => (Array.isArray(x) ? x : [x]).map(l => `<span class="l"><span>${esc(fill(l, v))}</span></span>`).join('');
  const count = (a, b, n, suf = '') => `<div class="xl num" data-f="count" data-a="${a}" data-b="${b}" data-n="${n}" data-s="${esc(suf)}"></div>`;
  const under = (x, v) => `<div class="md">${esc(fill(Array.isArray(x) ? x.join(' ') : x, v))}</div>`;
  const cue = [], put = (a, b, c, h) => cue.push([a, b, c, h]), want = opt.chapters || {};
  const pct = x => num(x * 100) + (/^(sv|de|fr|es|sq)/.test(loc) ? ' %' : '%');

  // 1. the first words
  const ask = opt.first === false ? null : shorten(opt.first || f.first);
  put(1.2, 9.95, 'mid', `<p class="sm" style="margin-bottom:1em">${esc(date(f.firstAt, { day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + new Date(f.firstAt).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }))}</p><p id="ask"></p>`);
  put(11.4, 15.4, 'bl lg', lines(S.started));
  // 2. the days
  put(16.9, 21.6, 'tl lg', lines(S.another)); put(17, 31.3, 'bl', '<div class="md num" data-f="date"></div>'); put(17, 31.3, 'br', `<div class="xl num" data-f="sess"></div><div class="md">${esc(S.sessions)}</div>`);
  put(26.4, 31.2, 'tl lg', lines(S.days, { n: num(f.span) }));
  // 3. the rhythm: a clock, or the calendar when a streak says more
  const c9 = want.place || (f.top && f.top <= 10 ? 'rank' : 'calendar'), led = f.helpers >= 25 && f.helpers >= f.sessions * .8;
  const c3 = want.rhythm || (c9 === 'rank' && f.streak >= 21 && f.night < .3 && f.emptyHours ? 'calendar' : 'clock');
  if (c3 === 'calendar') { put(33.4, 39.4, 'bl', count(33.4, 36.4, f.streak) + under(S.streak)); put(40, 46.8, 'bl lg', lines(f.weekend > .3 ? S.streak2 : S.wall2)); }
  else {
    put(33.4, 39.4, 'bl', count(33.4, 36.4, f.hours) + under(S.hours)); put(42, 46.8, 'tl md', esc(fill(S.busiest, { h: hour(f.hour) })));
    put(40, 46.8, 'bl lg', lines(f.night > .4 ? S.hours_night : f.morning > .3 ? S.hours_morning : f.emptyHours === 0 ? S.hours_none : S.hours_busy, { h: hour(f.hour) }));
  }
  // 4. the work
  const topP = other(f.proj[0]); if (f.projects > 1) { put(48.3, 53.6, 'bl xl', lines(S.projects, { n: num(f.projects) })); put(55.6, 63.2, 'bl lg', lines(f.pShare[0] > .75 ? S.project_one2 : S.project_top, { project: topP, t: tok(f.total * f.pShare[0]) })); }
  else { put(48.3, 53.6, 'bl xl', lines(S.project_one)); put(55.6, 63.2, 'bl lg', lines(topP)); }
  // 5. what did it: the models, or Claude's tools when there was only one model
  const c5 = want.orbit || (f.models.length >= 3 && f.models[0][1] < .97 ? 'models' : 'tools'), G = c5 === 'models' ? f.models : f.tools, rest = (c5 === 'models' ? f.models.length : f.toolKinds) - 1;
  const gname = n => (n === 'MCP' ? 'Connectors' : n);
  if (G.length) put(65.4, 71.4, 'bl', count(65.4, 67.8, G[0][1] * 100, /^(sv|de|fr|es|sq)/.test(loc) ? ' %' : '%') + under(c5 === 'models' ? S.model : S.tool, { model: G[0][0], tool: gname(G[0][0]) }));
  if (rest > 1) put(72.4, 78.9, 'bl lg', lines(c5 === 'models' ? S.others : S.tools_rest, { n: num(rest) })); else if (rest === 1) put(72.4, 78.9, 'bl lg', lines(S.others_one, { model: gname(G[1][0]) }));
  // 6. the biggest day
  put(80.4, 86.4, 'tl lg', lines(S.bigday, { date: cap(date(f.big.at)) })); put(88.4, 94.4, 'tl lg', lines(S.bigday2, { t: tok(f.big.tokens) })); put(81, 94.5, 'bl', '<div class="md num" data-f="clock"></div>');
  if (f.big.sessions > 2) put(81, 94.5, 'br', `<div class="xl num" data-f="strikes"></div><div class="md">${esc(S.bigsessions)}</div>`);
  // 7. the arrival: a fleet of helpers, or one person who kept asking
  if (led) { put(96.5, 100.2, 'bl xl', lines(S.stop)); put(100.4, 104.4, 'bl xl', lines(S.direct)); put(104.6, f.peak > 3 ? 108.2 : 111.8, 'bl', count(104.6, 107, f.helpers) + under(S.helpers)); if (f.peak > 3) put(108.4, 111.8, 'bl', count(108.4, 110, f.peak) + under(S.peak)); }
  else { put(96.5, 100.2, 'bl xl', lines(S.solo)); put(100.4, 104.4, 'bl xl', lines(S.solo2)); put(104.6, 108.2, 'bl', count(104.6, 107, f.prompts) + under(S.prompts)); put(108.4, 111.8, 'bl', count(108.4, 110.6, f.moves) + under(S.moves)); }
  // 8. the quiet part: moments the person told us about, or what all those tokens were
  const moments = (opt.moments || []).map(m => ({ day: f.dayOf(new Date(m.date + 'T12:00:00')), text: m.text, at: m.date })).filter(m => m.day >= 0 && m.day < f.span && m.text).sort((a, b) => a.day - b.day).slice(0, 3);
  const c8 = moments.length ? 'moments' : 'cube', keep = Math.max(1, Math.round(f.written / f.unit)), novels = Math.round(f.written * .75 / 9e4);
  if (c8 === 'moments') { const w = 13.8 / moments.length; moments.forEach((m, i) => { m.from = 113.7 + i * w; m.to = m.from + w - .35; put(m.from, m.to, 'bl', `<div class="md">${esc(cap(date(m.at + 'T12:00:00')))}</div><div class="lg" style="margin-top:.12em">${lines(wrap(m.text))}</div>`); }); }
  else { put(113.6, 119.2, 'bl', `<div class="xl num">${esc(fill(S.lights, { n: num(f.lights) }))}</div>` + under(S.each, { t: tok(f.unit) })); put(121, novels > 1 ? 124.1 : 127.6, 'bl lg', lines(S.words, { n: num(keep) })); if (novels > 1) put(124.3, 127.6, 'bl lg', lines(S.novels, { n: num(novels > 20 ? Math.round(novels / 10 ** (String(novels).length - 1)) * 10 ** (String(novels).length - 1) : novels) })); }
  // 9. where that leaves them: ahead of the crowd, or simply faithful
  if (c9 === 'rank' && f.top) { put(130, 134.6, 'tl lg', lines(S.most)); put(136.2, 142.8, 'tr lg', lines(S.here)); put(138, 142.8, 'br', `<div class="lg">${esc(fill(S.top, { n: f.top }))}</div><div class="sm note">${esc(fill(S.topnote, { d: num(f.typical) }))}</div>`); }
  else { put(130, 135.6, 'tl lg', lines(S.wall, { n: num(f.active), m: num(f.span) })); if (f.streak >= 21) put(136.6, 142.8, 'bl', count(136.6, 139, f.streak) + under(S.streak)); else put(136.6, 142.8, 'tl lg', lines(S.wall2)); }
  // 10. daylight
  const C = [], add = (on, w, h) => on && C.push([w, h]), q = esc(S.cut_right);
  add(f.streak >= 7 && c3 !== 'calendar' && !(c9 === 'calendar' && f.streak >= 21), 3 + f.streak / 30, esc(fill(S.cut_streak, { n: num(f.streak) }))); add(f.lines >= 5000, 2.5 + f.lines / 1e6, esc(fill(S.cut_lines, { n: f.lines >= 1e6 ? compact(f.lines) + (/^(es|fr)/.test(loc) ? ' de' : '') : num(f.lines) }))); add(f.pages >= 200, 2 + f.pages / 3e4, esc(fill(S.cut_pages, { n: num(f.pages) })));
  add(f.commits >= 40, 2 + f.commits / 2e3, esc(fill(S.cut_commits, { n: num(f.commits) }))); add(f.please >= 10, 1.5 + f.please / 1e3, esc(fill(S.cut_please, { n: num(f.please) }))); add(f.gap >= 5, 1 + f.gap / 20, esc(fill(S.cut_gap, { n: num(f.gap) }))); add(led, 1, esc(fill(S.cut_prompts, { n: num(f.prompts) })));
  const last = f.right ? q + `<div class="md" style="margin-top:.4em">${esc(f.right === 1 ? S.cut_right1 : fill(S.cut_rightn, { n: num(f.right) }))}</div>` : null, cuts = [...C.sort((a, b) => b[0] - a[0]).slice(0, last ? 3 : 4).map(x => x[1]), ...(last ? [last] : [])], t0 = 168 - cuts.length * 2;
  cuts.forEach((h, i) => put(t0 + i * 2, i === cuts.length - 1 ? 167.9 : t0 + i * 2 + 2, 'bl lg cut', h));

  // dates and numbers are written here, because a browser may not know every language
  const G1 = new Intl.NumberFormat(loc, { useGrouping: 'always' }).formatToParts(1234567).find(p => p.type === 'group') || {}, dayAt = i => { const d = new Date(f.start); d.setDate(d.getDate() + i); return d; }, each = fn => Array.from({ length: f.span }, (_, i) => fn(i));
  const months = () => { const r = []; if (f.span < 45) { const k = Math.max(1, Math.ceil(f.span / 7)); for (let i = 0; i < f.span; i += k) r.push([i, date(dayAt(i), { day: 'numeric', month: 'short' })]); return r; } for (let i = 0; i < f.span; i++) { const d = dayAt(i); if (d.getDate() === 1 || (!i && d.getDate() < 24)) r.push([i, date(d, { month: 'long' })]); } const k = Math.ceil(r.length / 9); return r.filter((_, i) => i % k === 0); };
  const year = new Date(f.start + f.span * 864e5).getFullYear(), grid = [[num(f.active), S.end_days], [num(f.hours), S.end_hours], led ? [num(f.helpers), S.end_helpers] : [num(f.prompts), S.end_prompts], [compact(f.total), S.end_tokens]];
  return {
    who, style, locale: loc, title, name, cue, ask: ask || null, redacted: !ask, keep, unit: f.unit, moments,
    forms: ['seed', 'range', c3 === 'calendar' ? 'wall' : 'clock', 'gal', 'planet', 'tunnel', 'fleet', c8, c9 === 'rank' && f.top ? 'rank' : 'wall2', 'name'], groups: G.map(([n, v]) => [gname(n), v, (v * 100).toLocaleString(loc, { maximumFractionDigits: 1 }) + '%']), byModel: c5 === 'models',
    group: G1.value || '', groupFrom: (1234).toLocaleString(loc).length > 4 ? 4 : 5, dayShort: each(i => date(dayAt(i), { day: 'numeric', month: 'short' })), dayLong: each(i => date(dayAt(i))), months: months(),
    proj: f.proj.map(other), more: f.proj.at(-1) === '*', pShare: f.pShare, pText: f.pShare.map(x => compact(x * f.total)), clock: [S.midnight, hour(6), S.noon, hour(18)], stop90: S.stop90, weekdays: [1, 2, 3, 4, 5, 6, 0].map(d => new Date(2026, 1, 1 + d).toLocaleDateString(loc, { weekday: 'short' })),
    start: f.start, span: f.span, big: f.big, sess: f.sess,
    ui: { intro: fill(S.intro, { name }).replace(/^, /, ''), play: S.play, hint: S.hint, again: S.again, fly: S.fly, poster: S.poster, back: S.back, untitled: S.untitled, tip_tokens: S.tip_tokens, tip_helpers: S.tip_helpers, views: CITY.map(k => [S.views[k], k]), end1: /[.?!]$/.test(title) ? title : title + '.', end2: fill(S.end_sessions, { n: num(f.sessions) }), grid, posterline: fill(S.posterline, { year }), made: S.made },
  };
  function cap(s) { return s[0].toLocaleUpperCase(loc) + s.slice(1); }
}
/** The first sentence of the first message, short enough to type out in six seconds. */
export function shorten(s) {
  if (!s) return null; s = s.replace(/https?:\/\/\S+/g, '').replace(/[`*#_>]+/g, '').replace(/\s+/g, ' ').trim(); if (!s) return null;
  const m = s.match(/^.{6,}?[.?!](?=\s|$)/); if (m) s = m[0]; if (s.length <= 64) return s;
  const c = s.slice(0, 62).replace(/[\s,;:]+\S*$/, ''); return c + '…';
}
function wrap(t) { if (Array.isArray(t)) return t; t = String(t).trim(); if (t.length < 24) return [t]; const w = t.split(' '); let a = '', i = 0; while (i < w.length && (a + w[i]).length <= t.length / 2 + 2) a += w[i++] + ' '; return [a.trim(), w.slice(i).join(' ')].filter(Boolean); }
