// Films the page frame by frame with the Chrome on this computer, then joins picture and sound with ffmpeg.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { openPage } from './chrome.mjs';
export const SHAPES = { wide: [1920, 1080], post: [1080, 1350], square: [1080, 1080], story: [1080, 1920] };
export async function record(page, out, { shape = 'post', fps = 60, from = 0, to = 184, workers = Math.min(5, Math.max(1, os.cpus().length >> 2)), crf = 20, log = () => {} } = {}) {
  if (spawnSync('ffmpeg', ['-version']).status !== 0) throw new Error('Making a video needs ffmpeg. Install it from https://ffmpeg.org and try again.');
  const [w, h] = SHAPES[shape] || String(shape).split('x').map(Number); if (!w || !h || w % 2 || h % 2) throw new Error(`Unknown video shape "${shape}". Use ${Object.keys(SHAPES).join(', ')} or a size such as 1280x720.`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'everylight-video-')), N = Math.round((to - from) * fps), per = Math.ceil(N / workers), wav = path.join(tmp, 'sound.wav'); let done = 0, pct = 0;
  try {
    const parts = await Promise.all(Array.from({ length: workers }, async (_, k) => {
      const a = k * per, b = Math.min(N, a + per); if (a >= b) return null;
      const seg = path.join(tmp, k + '.mp4'), p = await openPage(page, w, h);
      try {
        if (!k) { await p.run('sound'); const f = fs.openSync(wav, 'w'); for (let i = 0; ; i++) { const s = await p.run(`wavPart(${i})`); if (!s) break; fs.writeSync(f, Buffer.from(s, 'base64')); } fs.closeSync(f); }
        const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '' + fps, '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '' + crf, '-maxrate', '14M', '-bufsize', '28M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', '' + fps, '-g', '' + fps * 2, seg], { stdio: ['pipe', 'ignore', 'inherit'] });
        const end = new Promise((ok, no) => ff.on('close', c => (c ? no(new Error('ffmpeg stopped with code ' + c)) : ok())));
        for (let i = Math.max(0, a - 45); i < a; i++) await p.run(`frame(${from + i / fps})`); // lets the light trails build up before the first frame that counts
        for (let i = a; i < b; i++) { await p.run(`frame(${from + i / fps})`); if (!ff.stdin.write(Buffer.from(await p.shot(), 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); const q = Math.floor(++done / N * 20) * 5; if (q > pct) log(`  ${pct = q}%`); }
        ff.stdin.end(); await end; return seg;
      } finally { p.close(); }
    }));
    fs.writeFileSync(path.join(tmp, 'list.txt'), parts.filter(Boolean).map(s => `file '${s.replace(/\\/g, '/')}'`).join('\n'));
    const sound = fs.existsSync(wav) && fs.statSync(wav).size > 1000 ? ['-ss', '' + from, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-t', '' + (to - from)] : [];
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), ...sound, '-c:v', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg could not join the video.');
    return { out, mb: fs.statSync(out).size / 1e6, sound: !!sound.length };
  } finally { await new Promise(r => setTimeout(r, 800)); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} }
}
