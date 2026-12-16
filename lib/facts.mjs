// Turns raw history into the facts a film can be made of.
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const PRICES = JSON.parse(fs.readFileSync(new URL('./prices.json', import.meta.url), 'utf8')).match;
const DAY = 864e5, GAP = 6e5;
const at0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
// Days are counted on the calendar, so a clock change in spring or autumn never shifts them.
const dayNo = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
const minOfDay = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
const rank = o => Object.entries(o).sort((a, b) => b[1] - a[1]);

export const modelName = id => { const p = id.replace(/^.*claude-/, '').replace(/[-@]\d{8}.*$/, '').replace(/\[.*/, '').split('-'); if (/^\d/.test(p[0])) { const i = p.findIndex(x => /^[a-z]/.test(x)); p.unshift(...p.splice(i, 1)); } return p[0][0].toUpperCase() + p[0].slice(1) + ' ' + p.slice(1).filter(x => /^\d+$/.test(x)).join('.'); };
export function projectName(cwd) {
  if (!cwd) return 'Other';
  const root = cwd.split(/[\\/]\.claude([\\/]|$)/)[0].replace(/[\\/]+$/, ''), home = os.homedir().replace(/[\\/]+$/, '');
  if (root.toLowerCase() === home.toLowerCase()) return 'Home';
  if (/[\\/](te?mp|scratchpad)([\\/]|$)/i.test(root)) return 'Other';
  return path.win32.basename(root) || 'Other';
}
/** "my-great_app" reads better as "My great app". Names that already have spaces or capitals are left alone. */
const pretty = n => (/[ A-Z]/.test(n) || n === '*' ? n : (n = n.replace(/[-_]+/g, ' ').trim()) && n[0].toUpperCase() + n.slice(1));
/** Renames projects. Keys match the start of a name, so { "Acme": "Secret Project" } covers "Acme website" too. */
export const masker = hide => { const k = Object.entries(hide || {}).map(([a, b]) => [a.toLowerCase(), b]); return n => k.find(([a]) => n.toLowerCase().startsWith(a) || pretty(n).toLowerCase().startsWith(a))?.[1] ?? pretty(n); };

export function facts(R, { hide, share = false, show = [], only } = {}) {
  let msgs = R.msgs; if (only) msgs = msgs.filter(m => m[0] >= only[0] && m[0] < only[1]);
  if (!msgs.length) return null;
  const mask = masker(hide), T0 = at0(msgs[0][0]), D0 = dayNo(T0), mins = t => (dayNo(t) - D0) * 1440 + minOfDay(t);
  let sessions = Object.entries(R.sess).map(([id, s]) => ({ id, ...s })).filter(s => s.t0 >= T0 && (!only || s.t0 < only[1])).sort((a, b) => a.t0 - b.t0);
  const index = new Map(sessions.map((s, i) => [s.id, i]));
  const projOf = new Map(sessions.map(s => [s.id, mask(projectName(s.cwd))]));
  const tok = {}, pTok = {}, mTok = {}, dTok = {}, dCost = {}, hTok = new Array(24).fill(0), wTok = new Array(7).fill(0), act = new Map(); let total = 0, written = 0;
  for (const [t, sid, model, i, o, w, r, h] of msgs) {
    const n = i + o + w + r, d = dayNo(t), dt = new Date(t); total += n; written += o;
    add(tok, sid, n); add(pTok, projOf.get(sid) || 'Other', n); add(mTok, modelName(model), n); add(dTok, d, n); hTok[dt.getHours()] += n; wTok[dt.getDay()] += n;
    const p = PRICES.find(x => model.includes(x[0])); if (p) add(dCost, d, (i * p[1] + (w - h) * p[2] + h * p[3] + r * p[4] + o * p[5]) / 1e6);
    if (!act.has(sid)) act.set(sid, []); act.get(sid).push(t);
  }
  // when each session was working: a pause of more than ten minutes ends a stretch
  const spans = []; for (const [sid, ts] of act) { let a = ts[0], b = a; for (const t of ts) { if (t - b > GAP) { spans.push([a, b, sid]); a = t; } b = t; } spans.push([a, b, sid]); }
  const ev = spans.flatMap(([a, b]) => [[a, 1], [b + 3e4, -1]]).sort((x, y) => x[0] - y[0] || x[1] - y[1]); let c = 0, peak = 0;
  for (const [, d] of ev) { c += d; if (c > peak) peak = c; }
  // hours with Claude: wall-clock time with at least one session going, counting up to ten minutes of reading after each stretch
  let busy = 0, end = 0; for (const [a, b] of spans.slice().sort((x, y) => x[0] - y[0])) { const e = b + GAP; if (e > end) { busy += e - Math.max(a, end); end = e; } }
  const days = Object.keys(dTok).map(Number).sort((a, b) => a - b); let run = 0, streak = 0, gap = 0; days.forEach((d, i) => { run = i && d - days[i - 1] === 1 ? run + 1 : 1; streak = Math.max(streak, run); if (i) gap = Math.max(gap, d - days[i - 1] - 1); });
  const big = Number(rank(dTok)[0][0]), bigStart = sessions.filter(s => dayNo(s.t0) === big), costs = Object.values(dCost).sort((a, b) => a - b), typical = costs.length ? costs[costs.length >> 1] : 0;
  // Anthropic: about $13 per developer per active day on average, under $30 for 90% of business users. A log-normal through those two points.
  const z = typical ? Math.log(typical / 8.33) : -9, erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
  const above = 50 * (1 - erf(z / Math.SQRT2)), top = [1, 2, 5, 10, 25].find(x => above <= x) || null;
  // one light = a round number of tokens, so that there are 20,000 to 60,000 lights
  let unit = 1, best = 0; for (const m of [1, 2, 5]) for (let e = 0; e < 12; e++) { const u = m * 10 ** e, n = total / u; if (n < 60000 && n > best) { best = n; unit = u; } } if (unit === 1 && total > 6e4) unit = Math.ceil(total / 5e4);
  const projects = rank(pTok).filter(([n]) => n !== 'Other' || Object.keys(pTok).length === 1), named = projects.filter(([, v]) => v > total * .004).slice(0, 10), rest = projects.length > named.length;
  let proj = named.map(([n]) => n); if (rest || pTok.Other) proj.push('*');
  const pShare = proj.map(n => (n === '*' ? total - named.reduce((a, x) => a + x[1], 0) : pTok[n]) / total);
  const models = rank(mTok).filter(([, v]) => v > total * 1e-6), tools = rank(R.tools), toolN = tools.reduce((a, t) => a + t[1], 0);
  const pi = sid => { const i = proj.indexOf(projOf.get(sid)); return i < 0 ? proj.length - 1 : i; }, mi = new Map(models.map(([n], i) => [n, i]));
  const pts = []; let acc = 0; for (const [t, sid, model, i, o, w, r] of msgs) { acc += i + o + w + r; while (acc >= unit) { acc -= unit; pts.push([Math.max(0, Math.round(mins(t))), index.get(sid) ?? 65535, mi.get(modelName(model)) ?? 0, pi(sid)]); } }
  // the biggest day, as lanes: one per session started that day (or per stretch of work when there were only a few)
  let laneOf = bigStart.map(s => s.id), bars = [], strikes = bigStart.map(s => minOfDay(s.t0) / 1440);
  const inBig = spans.filter(([a, b]) => dayNo(a) <= big && dayNo(b) >= big).map(([a, b, s]) => [dayNo(a) < big ? 0 : minOfDay(a) / 1440, dayNo(b) > big ? 1 : minOfDay(b) / 1440, s]);
  const few = laneOf.length < 12; if (few) { const cut = []; for (const [a, b, s] of inBig) for (let u = a; u <= b; u += 1 / 72) cut.push([u, Math.min(b, u + 1 / 72), s]); bars = cut.map(([a, b], i) => [i % 48, a, Math.max(b, a + .004)]); if (strikes.length < 12) strikes = cut.map(x => x[0]); }
  else bars = inBig.filter(x => laneOf.includes(x[2])).map(([a, b, s]) => [laneOf.indexOf(s), a, b]);
  // only the hours that were worked, so the flight through the day is never through an empty night
  const ends = [...bars.map(b => b[1]), ...bars.map(b => b[2]), ...strikes]; let w0 = Math.floor(Math.min(...ends) * 24 - .4) / 24, w1 = Math.ceil(Math.max(...ends) * 24 + .1) / 24; w0 = Math.max(0, w0); w1 = Math.min(1, w1); if (w1 - w0 < .25) { w0 = Math.max(0, Math.min(.75, (w0 + w1) / 2 - .125)); w1 = w0 + .25; }
  const win = u => +Math.max(0, Math.min(1, (u - w0) / (w1 - w0))).toFixed(4);
  const alias = {}; let k = 0; const label = n => n === '*' ? '*' : !share || show.includes(n) || Object.values(hide || {}).includes(n) ? n : (alias[n] ||= 'Project ' + String.fromCharCode(65 + k++));
  const first = sessions.find(s => s.first), span = days.at(-1) - days[0] + 1, night = hTok.reduce((a, v, h) => a + (h >= 21 || h < 4 ? v : 0), 0) / total;
  return {
    start: T0, span, active: days.length, streak, gap, sessions: sessions.length, prompts: R.prompts.filter(t => t >= T0).length, helpers: sessions.reduce((a, s) => a + (R.subs[s.id] || 0), 0), hours: Math.round(busy / 36e5), peak,
    total, written, unit, lights: pts.length, projects: projects.length, proj: proj.map(label), pShare, models: models.map(([n, v]) => [n, v / total]), tools: tools.slice(0, 8).map(([n, v]) => [n, v / toolN]), toolKinds: tools.length, moves: toolN,
    hour: hTok.indexOf(Math.max(...hTok)), emptyHours: hTok.filter(v => !v).length, night, morning: hTok.slice(5, 10).reduce((a, b) => a + b, 0) / total, weekend: (wTok[0] + wTok[6]) / total,
    big: { day: big - D0, at: T0 + (big - D0) * DAY + DAY / 2, tokens: dTok[big], sessions: bigStart.length, from: w0 * 24, to: w1 * 24, bars: bars.map(([l, a, b]) => [l, win(a), win(b)]), lanes: few ? null : laneOf.map(s => index.get(s)), nl: few ? 48 : laneOf.length, strikes: strikes.map(win).sort((a, b) => a - b) },
    typical, top, firstAt: first?.t0 || T0, first: first?.first || null, ...R.facts,
    sess: sessions.map(s => [Math.max(0, Math.round(mins(s.t0))), pi(s.id), R.subs[s.id] || 0, Math.round((tok[s.id] || 0) / unit * 10) / 10, share ? '' : s.title || (s.first || '').slice(0, 80)]), pts, dayOf: t => dayNo(t) - D0,
  };
}
/** What kind of history this is. It sets the title, the colours and the music. */
export function archetype(f) {
  const s = {
    newcomer: f.span <= 21 || f.sessions < 15 ? 3 : 0,
    director: Math.min(1.6, f.helpers / Math.max(1, f.sessions) / 1.6) + Math.min(.6, f.peak / 20),
    owl: f.night > .34 ? f.night * 3.4 : 0,
    devotee: f.pShare[0] > .6 ? f.pShare[0] * 1.7 : 0,
    explorer: f.projects >= 8 ? Math.min(1.5, f.projects / 18) * (1 - f.pShare[0] * .6) : 0,
    maker: Math.min(1.3, f.commits / Math.max(1, f.active) / 5) + Math.min(.4, f.lines / 5e5), };
  return Object.entries(s).sort((a, b) => b[1] - a[1])[0][0];
}
