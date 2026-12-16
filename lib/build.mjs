// Puts the story, the engine, the font and the music into one HTML file.
import fs from 'node:fs';
const here = p => new URL('../' + p, import.meta.url), text = p => fs.readFileSync(here(p), 'utf8'), b64 = p => fs.readFileSync(here(p)).toString('base64');
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return (h % 99991) + 1; };
const json = x => JSON.stringify(x).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
export const moods = () => fs.readdirSync(here('film/music')).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4));
export function build(story, pts, out, { mood } = {}) {
  mood = moods().includes(mood) ? mood : story.style.mood;
  const b = Buffer.alloc(pts.length * 8); pts.forEach(([t, s, m, p], i) => { b.writeUInt32LE(t, i * 8); b.writeUInt16LE(Math.min(65535, s), i * 8 + 4); b[i * 8 + 6] = m; b[i * 8 + 7] = p; });
  const { who, ...data } = story; data.seed = hash(story.name + story.start + story.title);
  const put = { __LANG__: story.locale, __CSS__: text('film/film.css').replace('#ff5a26/*accent*/', story.style.accent), __MARK__: text('film/contingo.svg').trim(), __JS__: text('film/engine.js'), __DATA__: json(data), __PTS__: b.toString('base64'), __SCORE__: text(`film/music/${mood}.json`).trim(), __FONT__: b64('film/fonts/archivo.woff2'), __MP3__: b64(`film/music/${mood}.mp3`) };
  let h = text('film/shell.html'); for (const [k, v] of Object.entries(put)) h = h.split(k).join(v);
  fs.writeFileSync(out, h); return { out, mood, mb: h.length / 1e6 };
}
