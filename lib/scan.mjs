// Reads the Claude Code history on this computer. Read-only, no network.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

const ASSIST = Buffer.from('"type":"assistant"'), USAGE = Buffer.from('"usage"'), USER = Buffer.from('"type":"user"'),
  RESULT = Buffer.from('"tool_result"'), TITLE = [Buffer.from('"type":"custom-title"'), Buffer.from('"type":"ai-title"'), Buffer.from('"type":"summary"')];
const CHUNK = 1 << 22;

/** Calls fn(line) with every line of a file as a Buffer. */
export function eachLine(file, fn) {
  let fd; try { fd = fs.openSync(file, 'r'); } catch { return; }
  const buf = Buffer.allocUnsafe(CHUNK); let carry = null;
  try {
    for (;;) {
      const n = fs.readSync(fd, buf, 0, CHUNK, null); if (n <= 0) break;
      let d = buf.subarray(0, n); if (carry) { d = Buffer.concat([carry, d]); carry = null; }
      let a = 0; for (;;) { const b = d.indexOf(10, a); if (b < 0) { if (a < d.length) carry = Buffer.from(d.subarray(a)); break; } if (b > a) fn(d.subarray(a, b)); a = b + 1; }
    }
    if (carry) fn(carry);
  } finally { fs.closeSync(fd); }
}

const NOISE = /^(<|\[Request interrupted|Caveat:|This session is being continued|\[SYSTEM)/;
/** The text a person typed, or null for tool results and system messages. */
export function humanText(j) {
  if (j.isMeta || j.isCompactSummary || j.isSidechain) return null;
  const c = j.message?.content; let t = null;
  if (typeof c === 'string') t = c;
  else if (Array.isArray(c)) { if (c.some(b => b?.type === 'tool_result')) return null; t = c.filter(b => b?.type === 'text' && !/^\s*<system-reminder>/.test(b.text || '')).map(b => b.text).join('\n'); }
  t = t?.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim();
  return t && !NOISE.test(t) ? t : null;
}

function scanFile({ file, sid, top }, out) {
  const S = top ? (out.sess[sid] ||= { cwd: null, t0: 0, title: null, first: null, prompts: 0 }) : null;
  const f = out.facts; let titleRank = 9;
  eachLine(file, l => {
    if (top && l.length < 4000) for (let i = 0; i < 3; i++) if (l.indexOf(TITLE[i]) > 0 && i <= titleRank) { try { const j = JSON.parse(l), t = j.customTitle || j.aiTitle || j.summary; if (t) { S.title = String(t).slice(0, 120); titleRank = i; } } catch {} return; }
    if (l.indexOf(ASSIST) > 0 && l.indexOf(USAGE) > 0) {
      let j; try { j = JSON.parse(l); } catch { return; }
      const m = j.message, ts = Date.parse(j.timestamp); if (j.type !== 'assistant' || !m?.model || m.model === '<synthetic>' || !ts) return;
      if (S) { S.cwd ||= j.cwd || null; if (!S.t0 || ts < S.t0) S.t0 = ts; }
      const u = m.usage || {}, w = u.cache_creation_input_tokens || 0, h = Math.min(w, u.cache_creation?.ephemeral_1h_input_tokens || 0);
      out.msgs.push([m.id || j.uuid, ts, sid, m.model, u.input_tokens || 0, u.output_tokens || 0, w, u.cache_read_input_tokens || 0, h]);
      for (const b of Array.isArray(m.content) ? m.content : []) {
        if (b?.type === 'text') { if (/(^|[^"“‘\x27])you[’\x27]re absolutely right/i.test(b.text || '')) f.right++; }
        else if (b?.type === 'tool_use') {
          const n = String(b.name || '?'), k = n.startsWith('mcp__') ? 'MCP' : n, i = b.input || {}; out.tools[k] = (out.tools[k] || 0) + 1;
          if (n === 'Write' && typeof i.content === 'string') f.lines += i.content.split('\n').length;
          if (n === 'Edit' && typeof i.new_string === 'string') f.lines += i.new_string.split('\n').length;
          if (n === 'WebFetch') f.pages++;
          if (n === 'Bash' && /\bgit\b[^\n]*\bcommit\b/.test(i.command || '')) f.commits++;
        }
      }
    } else if (top && l.indexOf(USER) > 0) {
      if (l.indexOf(RESULT) > 0) return;
      let j; try { j = JSON.parse(l); } catch { return; } if (j.type !== 'user') return;
      const ts = Date.parse(j.timestamp), t = humanText(j); if (!t || !ts) return;
      S.cwd ||= j.cwd || null; if (!S.t0 || ts < S.t0) S.t0 = ts; S.prompts++;
      if (!S.first) S.first = t.replace(/\s+/g, ' ').slice(0, 240);
      out.prompts.push([j.uuid || ts, ts]);
      if (/\b(please|pls|por favor|bitte|s'il (vous|te) pla[iî]t|snälla)\b/i.test(t)) f.please++;
      if (/\b(thanks|thank you|thx|tack|gracias|danke|merci|faleminderit)\b/i.test(t)) f.thanks++;
    }
  });
}

const blank = () => ({ msgs: [], sess: {}, tools: {}, prompts: [], facts: { right: 0, please: 0, thanks: 0, lines: 0, pages: 0, commits: 0 } });
if (!isMainThread && workerData?.oneQuestionScan) {
  const out = blank();
  for (const f of workerData.oneQuestionScan) { try { scanFile(f, out); } catch {} parentPort.postMessage(1); }
  parentPort.postMessage(out);
}

/** Scans ~/.claude/projects and returns { msgs, sess, subs, tools, prompts, facts }. */
export async function scan({ dir = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects'), log = () => {} } = {}) {
  const files = [], subs = {};
  for (const p of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) {
    if (!p.isDirectory()) continue;
    const base = path.join(dir, p.name);
    for (const r of fs.readdirSync(base, { recursive: true })) {
      if (!String(r).endsWith('.jsonl')) continue;
      const parts = String(r).split(/[\\/]/), top = parts.length === 1, sid = top ? parts[0].slice(0, -6) : parts[0];
      if (!top) subs[sid] = (subs[sid] || 0) + 1;
      const file = path.join(base, String(r)); let size = 0; try { size = fs.statSync(file).size; } catch { continue; }
      files.push({ file, sid, top, size });
    }
  }
  if (!files.length) return null;
  const n = Math.max(1, Math.min(8, os.cpus().length - 1, files.length)), lots = Array.from({ length: n }, () => ({ s: 0, f: [] }));
  for (const f of files.sort((a, b) => b.size - a.size)) { const l = lots.reduce((a, b) => (b.s < a.s ? b : a)); l.f.push(f); l.s += f.size; }
  log(`Reading ${files.length.toLocaleString('en')} session files (${(files.reduce((a, f) => a + f.size, 0) / 1e9).toFixed(1)} GB) on this computer`);
  let done = 0, pct = 0;
  const parts = await Promise.all(lots.filter(l => l.f.length).map(l => new Promise((ok, no) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { oneQuestionScan: l.f.map(({ file, sid, top }) => ({ file, sid, top })) }, resourceLimits: { maxOldGenerationSizeMb: 4096 } });
    w.on('message', m => { if (m === 1) { const p = Math.floor(++done / files.length * 4) * 25; if (p > pct) log(`  ${pct = p}%`); } else ok(m); }); w.on('error', no);
  })));
  // One reply is logged on several lines and copied into forked sessions: count each id once, at its earliest time and fullest count.
  const M = new Map(), P = new Map(), R = blank();
  for (const o of parts) {
    for (const m of o.msgs) { const x = M.get(m[0]); if (!x) M.set(m[0], m.slice()); else { if (m[5] > x[5]) for (let i = 4; i < 9; i++) x[i] = m[i]; if (m[1] < x[1]) { x[1] = m[1]; x[2] = m[2]; } } }
    for (const p of o.prompts) P.set(p[0], p[1]);
    for (const [k, s] of Object.entries(o.sess)) if (s.t0) R.sess[k] = s;
    for (const [k, v] of Object.entries(o.tools)) R.tools[k] = (R.tools[k] || 0) + v;
    for (const k in R.facts) R.facts[k] += o.facts[k];
  }
  R.msgs = [...M.values()].map(m => m.slice(1)).sort((a, b) => a[0] - b[0]); R.prompts = [...P.values()].sort((a, b) => a - b); R.subs = subs;
  return R;
}
