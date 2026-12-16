// Drives the Chrome that is already installed, to turn the film into a video. No extra packages.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const findChrome = () => [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => p && fs.existsSync(p));
export async function openPage(page, w, h) {
  if (typeof WebSocket === 'undefined') throw new Error('Making a video needs Node 22 or newer.');
  const exe = findChrome(); if (!exe) throw new Error('Making a video needs Google Chrome or Edge. Set CHROME to its path if it is somewhere unusual.');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everylight-')), errors = [];
  const p = spawn(exe, ['--headless=new', '--user-data-dir=' + dir, '--remote-debugging-port=0', '--no-first-run', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--force-device-scale-factor=1', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  const f = path.join(dir, 'DevToolsActivePort'); for (let i = 0; !fs.existsSync(f); i++) { if (i > 200) throw new Error('Chrome did not start.'); await sleep(100); } await sleep(200);
  const port = fs.readFileSync(f, 'utf8').split('\n')[0]; let tab; while (!tab) { try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} await sleep(100); }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => (ws.onopen = r)); let id = 0; const wait = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait[d.id]) { wait[d.id](d); delete wait[d.id]; } if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
  const send = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const run = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
  await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(path.resolve(page)).href + '?rec' });
  for (let i = 0; ; i++) { await sleep(150); try { if (await run('window.ready===1')) break; } catch {} if (i > 300) throw new Error('The film never became ready. ' + errors.join('\n')); }
  return { run, send, errors, shot: async (format = 'jpeg') => (await send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality: 97 } : {}) })).result.data, close: () => { try { ws.close(); } catch {} p.kill(); setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }, 600).unref?.(); } };
}
