// Made-up people, for trying the film without any history and for testing that different lives give different films.
const DAY = 864e5;
export const PEOPLE = {
  maya: { name: 'Maya', from: '2026-03-02', days: 214, rate: .72, sess: [1, 5], hours: [[21, 5], [22, 8], [23, 9], [0, 8], [1, 6], [2, 4], [10, 1], [15, 1]], projects: { 'night-radio': 9, 'synth-lab': 5, 'zine': 3, 'mixtape-app': 2 }, models: { 'claude-opus-5-5': 6, 'claude-sonnet-5-5': 4, 'claude-fable-5-2': 2 }, helpers: .3, size: 4e6, first: 'can you help me build a tiny radio station that only plays at night?', commits: 120, tools: { Bash: 30, Edit: 28, Read: 22, Write: 9, Grep: 6 } },
  tomas: { name: 'Tomás', from: '2026-11-21', days: 13, rate: .9, sess: [1, 3], hours: [[9, 4], [10, 6], [11, 5], [14, 4], [16, 3]], projects: { 'recetas-de-la-abuela': 1 }, models: { 'claude-sonnet-5-5': 1 }, helpers: 0, size: 6e5, first: '¿Cómo hago una página web con las recetas de mi abuela?', commits: 6, tools: { Write: 30, Edit: 26, Read: 14, Bash: 9 } },
  ingrid: { name: 'Ingrid', from: '2026-01-05', days: 300, rate: .97, sess: [2, 7], hours: [[6, 6], [7, 8], [8, 7], [9, 6], [10, 4], [13, 3], [14, 2]], projects: { fjordkart: 30, website: 2 }, models: { 'claude-opus-5-5': 8, 'claude-opus-4-8': 5, 'claude-haiku-5-5': 1 }, helpers: .5, size: 9e6, first: 'Hjälp mig rita en karta över alla fyrar längs kusten.', commits: 900, tools: { Edit: 40, Bash: 30, Read: 25, Grep: 12, Write: 6 } },
  kenji: { name: 'Kenji', from: '2026-05-11', days: 170, rate: .6, sess: [1, 9], hours: [[12, 4], [13, 5], [17, 6], [18, 7], [19, 6], [20, 4], [9, 2]], projects: Object.fromEntries(['tea-timer', 'garden-bot', 'haiku-printer', 'train-map', 'budget', 'robot-arm', 'birdsong', 'moon-clock', 'letterpress', 'recipe-box', 'weather-lamp', 'chess-coach', 'photo-wall', 'kite-sim', 'trail-log', 'tide-chart', 'puzzle-box', 'sound-map'].map((p, i) => [p, 9 / (i + 1.6)])), models: { 'claude-sonnet-5-5': 5, 'claude-haiku-5-5': 4, 'claude-opus-5-5': 3 }, helpers: .4, size: 2e6, first: 'Make me a lamp that shows tomorrow\'s weather.', commits: 60, tools: { Write: 20, Bash: 26, Edit: 22, WebFetch: 12, WebSearch: 10, Read: 12 } },
};
export function person(id) {
  const P = PEOPLE[id]; if (!P) return null;
  let s = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296), pick = o => { const e = Array.isArray(o) ? o : Object.entries(o); let x = r() * e.reduce((a, b) => a + b[1], 0); for (const [k, v] of e) if ((x -= v) < 0) return k; return e[0][0]; };
  const R = { msgs: [], sess: {}, subs: {}, tools: {}, prompts: [], facts: { right: id === 'tomas' ? 0 : 3 + Math.floor(r() * 9), please: Math.floor(P.days * .8), thanks: 12, lines: Math.round(P.commits * 140), pages: P.tools.WebFetch ? 900 : 60, commits: P.commits } }, t0 = +new Date(P.from + 'T00:00:00'); let n = 0;
  for (let d = 0; d < P.days; d++) {
    if (d && r() > P.rate) continue; const peak = d === Math.floor(P.days * .83), k = Math.round((P.sess[0] + r() * (P.sess[1] - P.sess[0])) * (.6 + .8 * d / P.days) * (peak ? 3.5 : 1)) || 1;
    for (let i = 0; i < k; i++) {
      const sid = 's' + n++, date = new Date(t0); date.setDate(date.getDate() + d); let t = +date + (+pick(P.hours) + r()) * 36e5; const proj = pick(P.projects), model = pick(P.models), turns = 4 + Math.floor(r() * r() * 60 * (peak ? 2 : 1)); let ctx = 2e4;
      R.sess[sid] = { cwd: '/home/demo/code/' + proj, t0: t, title: `${proj}: ${pick({ 'first draft': 3, 'fix the layout': 3, 'small cleanup': 2, 'new idea': 2, tests: 1 })}`, first: 'Next step', prompts: 1 };
      for (let m = 0; m < turns; m++) { const out = 200 + r() * 2500; ctx = Math.min(4e5, ctx + r() * 2e4); R.msgs.push([t, sid, model, 4, Math.round(out), Math.round(ctx * .06), Math.round(ctx * P.size / 4e6 * 2), 0]); if (m % 5 === 0) R.prompts.push(t); for (let q = 0; q < 2; q++) { const tool = pick(P.tools); R.tools[tool] = (R.tools[tool] || 0) + 1; } t += 2e4 + r() * 16e4; }
      const h = r() < P.helpers ? Math.ceil(r() * 3) : 0; if (h) R.subs[sid] = h;
    }
  }
  Object.values(R.sess).sort((a, b) => a.t0 - b.t0)[0].first = P.first;
  R.msgs.sort((a, b) => a[0] - b[0]); R.prompts.sort((a, b) => a - b); return R;
}
