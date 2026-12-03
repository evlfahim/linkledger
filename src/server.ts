#!/usr/bin/env node
import http from 'node:http';
import path from 'node:path';
import { scanVault } from './core/scan.js';
import { diagnose } from './core/diagnose.js';
import { proposeFixes } from './core/fixes.js';
import { buildReport } from './core/report.js';

const PORT = Number(process.env.PORT ?? 4173);
const DEFAULT_VAULT = process.env.VAULT ?? 'fixtures/vault';

const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LinkLedger</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; background: #0f1115; color: #e6e8ee; }
  header { padding: 20px 28px; border-bottom: 1px solid #232733; display: flex; align-items: center; gap: 16px; }
  header h1 { font-size: 20px; margin: 0; letter-spacing: 0.5px; }
  header .tag { color: #8b93a7; font-size: 12px; }
  main { padding: 24px 28px; max-width: 1100px; margin: 0 auto; }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; margin-bottom: 24px; }
  .card { background: #171a21; border: 1px solid #232733; border-radius: 10px; padding: 14px; }
  .card .n { font-size: 26px; font-weight: 700; }
  .card .l { color: #8b93a7; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; margin-top: 4px; }
  .healthy { color: #4ade80; } .broken { color: #f87171; } .ambiguous { color: #fbbf24; } .stale { color: #60a5fa; }
  section { margin-bottom: 28px; }
  h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 1.5px; color: #8b93a7; border-bottom: 1px solid #232733; padding-bottom: 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #1d212b; vertical-align: top; }
  th { color: #8b93a7; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; }
  tr:hover td { background: #14171e; }
  .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; }
  .pill.healthy { background: #14301f; color: #4ade80; }
  .pill.broken { background: #331a1a; color: #f87171; }
  .pill.ambiguous { background: #33270f; color: #fbbf24; }
  .pill.stale { background: #152238; color: #60a5fa; }
  .pill.unlinked { background: #26202e; color: #c084fc; }
  .pill.linked { background: #14301f; color: #4ade80; }
  code { background: #1d212b; padding: 1px 5px; border-radius: 4px; font-size: 12px; }
  .conf { font-variant-numeric: tabular-nums; color: #8b93a7; }
  .muted { color: #8b93a7; }
  #err { color: #f87171; }
</style>
</head>
<body>
<header>
  <h1>LinkLedger</h1>
  <span class="tag">local-first link ledger</span>
  <span class="muted" id="vault"></span>
</header>
<main>
  <div id="err"></div>
  <div class="cards" id="cards"></div>
  <section>
    <h2>Links needing attention</h2>
    <table><thead><tr><th>Status</th><th>Source</th><th>Link</th><th>Reason</th></tr></thead><tbody id="links"></tbody></table>
  </section>
  <section>
    <h2>Unlinked files</h2>
    <table><thead><tr><th>Path</th><th>Incoming</th><th>Outgoing</th></tr></thead><tbody id="files"></tbody></table>
  </section>
  <section>
    <h2>Proposed fixes</h2>
    <table><thead><tr><th>Kind</th><th>Description</th><th>Confidence</th></tr></thead><tbody id="fixes"></tbody></table>
  </section>
</main>
<script>
async function load() {
  const err = document.getElementById('err');
  try {
    const res = await fetch('/api/report');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const r = await res.json();
    document.getElementById('vault').textContent = r.vault;
    const s = r.summary;
    const cards = [
      ['Files', s.files, ''], ['Links', s.totalLinks, ''], ['Healthy', s.healthy, 'healthy'],
      ['Broken', s.broken, 'broken'], ['Ambiguous', s.ambiguous, 'ambiguous'],
      ['Stale', s.stale, 'stale'], ['Unlinked', s.unlinkedFiles, ''], ['Fixes', s.fixes, ''],
    ];
    document.getElementById('cards').innerHTML = cards.map(([l, n, c]) =>
      '<div class="card"><div class="n ' + c + '">' + n + '</div><div class="l">' + l + '</div></div>').join('');
    const links = r.links.filter(l => l.status !== 'healthy');
    document.getElementById('links').innerHTML = links.length ? links.map(l =>
      '<tr><td><span class="pill ' + l.status + '">' + l.status + '</span></td><td><code>' + esc(l.sourcePath) + ':' + l.line + '</code></td><td><code>' + esc(l.raw) + '</code></td><td class="muted">' + esc(l.reason) + '</td></tr>').join('')
      : '<tr><td colspan="4" class="muted">All links healthy.</td></tr>';
    const unlinked = r.files.filter(f => f.status === 'unlinked');
    document.getElementById('files').innerHTML = unlinked.length ? unlinked.map(f =>
      '<tr><td><code>' + esc(f.path) + '</code></td><td>' + f.incoming + '</td><td>' + f.outgoing + '</td></tr>').join('')
      : '<tr><td colspan="3" class="muted">Every file is linked.</td></tr>';
    document.getElementById('fixes').innerHTML = r.fixes.length ? r.fixes.map(f =>
      '<tr><td><span class="pill ' + (f.kind === 'create-stub' ? 'healthy' : f.kind === 'disambiguate' ? 'ambiguous' : f.kind === 'review-stale' ? 'stale' : 'unlinked') + '">' + esc(f.kind) + '</span></td><td>' + esc(f.description) + '</td><td class="conf">' + f.confidence.toFixed(2) + '</td></tr>').join('')
      : '<tr><td colspan="3" class="muted">No fixes proposed.</td></tr>';
  } catch (e) {
    err.textContent = 'Failed to load report: ' + e.message;
  }
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
load();
</script>
</body>
</html>`;

function send(res: http.ServerResponse, status: number, body: string, type: string) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

function errorPage(title: string, message: string, status: number): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)} — LinkLedger</title>
<style>body{margin:0;font-family:ui-sans-serif,system-ui,sans-serif;background:#0f1115;color:#e6e8ee;display:flex;align-items:center;justify-content:center;min-height:100vh}.box{max-width:520px;padding:32px;background:#171a21;border:1px solid #232733;border-radius:12px}h1{font-size:18px;margin:0 0 12px}p{color:#8b93a7;line-height:1.5}code{background:#1d212b;padding:1px 5px;border-radius:4px}a{color:#60a5fa}</style>
</head>
<body><div class="box"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><p><a href="/">Back to LinkLedger</a></p></div></body>
</html>`;
}

/** Validate and normalize a vault path from the query string. Returns null if invalid. */
function sanitizeVaultParam(raw: string | null, fallback: string): { path?: string; error?: string } {
  const v = (raw ?? fallback).trim();
  if (!v) return { error: 'Vault path is empty' };
  if (v.includes('\0')) return { error: 'Vault path contains invalid characters' };
  // Reject NUL and control chars; allow absolute or relative paths
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x1f]/.test(v)) return { error: 'Vault path contains invalid characters' };
  return { path: v };
}

export function createServer(vault = DEFAULT_VAULT): http.Server {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (url.pathname === '/' || url.pathname === '/index.html') {
        return send(res, 200, HTML, 'text/html; charset=utf-8');
      }
      if (url.pathname === '/api/report') {
        const raw = url.searchParams.get('vault');
        const san = sanitizeVaultParam(raw, vault);
        if (san.error) {
          return send(res, 400, errorPage('Invalid vault', san.error, 400), 'text/html; charset=utf-8');
        }
        const v = san.path!;
        try {
          const scan = await scanVault(v);
          const diagnosis = diagnose(scan);
          const fixes = proposeFixes(scan, diagnosis);
          return send(res, 200, JSON.stringify(buildReport(scan, diagnosis, fixes)), 'application/json');
        } catch (err) {
          const code = (err as NodeJS.ErrnoException)?.code;
          if (code === 'ENOENT' || code === 'ENOTDIR') {
            return send(res, 404, errorPage('Vault not found', `The vault "${v}" could not be found. Check the path and try again.`, 404), 'text/html; charset=utf-8');
          }
          throw err;
        }
      }
      return send(res, 404, errorPage('Not found', 'The requested page does not exist.', 404), 'text/html; charset=utf-8');
    } catch (err) {
      return send(res, 500, errorPage('Server error', String(err instanceof Error ? err.message : err), 500), 'text/html; charset=utf-8');
    }
  });
}

// Run only when executed directly
const isMain = process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href;
if (isMain) {
  const server = createServer();
  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Error: port ${PORT} is already in use. Set PORT to a free port (e.g. PORT=0).`);
    } else {
      console.error(`Error: ${err.message}`);
    }
    process.exit(1);
  });
  server.listen(PORT, () => {
    const addr = server.address();
    const bound = addr && typeof addr === 'object' ? addr.port : PORT;
    console.log(`LinkLedger web UI on http://localhost:${bound}`);
    console.log(`Vault: ${path.resolve(DEFAULT_VAULT)}`);
  });
}
