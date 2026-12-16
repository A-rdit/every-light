// node tools/stills.mjs <page.html> <sheet.jpg> <WxH> <columns> <seconds...>   a contact sheet of a built film, for checking
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { openPage } from '../lib/chrome.mjs';
const [page, out, size, cols, ...ts] = process.argv.slice(2), [w, h] = size.split('x').map(Number), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stills-'));
const b = await openPage(page, w, h); let i = 0;
for (const t of ts) { const s = parseFloat(t); for (let k = 40; k >= 0; k--) await b.run(`frame(${Math.max(0, s - k / 60)})`); fs.writeFileSync(path.join(tmp, String(i++).padStart(3, '0') + '.png'), Buffer.from(await b.shot('png'), 'base64')); }
if (b.errors.length) console.log('page errors:', b.errors);
b.close();
spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, '%03d.png'), '-vf', `scale=${Math.floor(1800 / cols / 2) * 2}:-2,tile=${cols}x${Math.ceil(ts.length / cols)}:padding=6:color=gray`, '-frames:v', '1', '-q:v', '3', out], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true }); process.exit(0);
