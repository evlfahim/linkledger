#!/usr/bin/env node
import { scanVault } from './core/scan.js';
import { diagnose } from './core/diagnose.js';
import { proposeFixes } from './core/fixes.js';
import { applyFixes } from './core/apply.js';
import { buildReport } from './core/report.js';

const USAGE = `LinkLedger — local-first link ledger

Usage:
  linkledger scan <vault>    Scan a vault and print a summary
  linkledger report <vault>  Print a full diagnosis report
  linkledger fix <vault>     Propose one-click fixes
  linkledger apply <vault>   Apply fixes (dry-run by default; --apply to write)
  linkledger report <vault> --json   Emit machine-readable JSON report
`;

function fail(msg: string): never {
  console.error(`Error: ${msg}\n\n${USAGE}`);
  process.exit(1);
}

async function main() {
  const [cmd, vault, ...rest] = process.argv.slice(2);
  if (!cmd || !vault) fail('expected <command> <vault> [--apply]');
  const applyFlag = rest.includes('--apply');
  const jsonFlag = rest.includes('--json');
  const extra = rest.filter((r) => r !== '--apply' && r !== '--json');
  if (extra.length > 0) fail('expected <command> <vault> [--apply|--json]');
  if (!['scan', 'report', 'fix', 'apply'].includes(cmd)) fail(`unknown command "${cmd}"`);

  const scan = await scanVault(vault);
  const diagnosis = diagnose(scan);

  if (cmd === 'scan') {
    console.log(`Scanned ${scan.files.length} files in "${vault}"`);
    console.log(`Links found: ${diagnosis.summary.totalLinks}`);
    console.log(`  healthy: ${diagnosis.summary.healthy}  broken: ${diagnosis.summary.broken}  ambiguous: ${diagnosis.summary.ambiguous}  stale: ${diagnosis.summary.stale}`);
    console.log(`Unlinked files: ${diagnosis.summary.unlinkedFiles}`);
    return;
  }

  if (cmd === 'report' && jsonFlag) {
    const fixes = proposeFixes(scan, diagnosis);
    console.log(JSON.stringify(buildReport(scan, diagnosis, fixes), null, 2));
    return;
  }

  if (cmd === 'report') {
    console.log(`LinkLedger report — ${vault}`);
    console.log(`Files: ${scan.files.length}   Links: ${diagnosis.summary.totalLinks}`);
    console.log(`Healthy: ${diagnosis.summary.healthy}  Broken: ${diagnosis.summary.broken}  Ambiguous: ${diagnosis.summary.ambiguous}  Stale: ${diagnosis.summary.stale}  Unlinked files: ${diagnosis.summary.unlinkedFiles}`);
    console.log('');
    for (const d of diagnosis.links) {
      if (d.status === 'healthy') continue;
      console.log(`[${d.status.toUpperCase()}] ${d.link.sourcePath}:${d.link.line}  ${d.link.raw}`);
      console.log(`    ${d.reason}`);
    }
    for (const f of diagnosis.files) {
      if (f.status === 'unlinked') console.log(`[UNLINKED] ${f.path}`);
    }
    return;
  }

  if (cmd === 'apply') {
    const fixes = proposeFixes(scan, diagnosis);
    const result = await applyFixes(scan, fixes, { dryRun: !applyFlag });
    console.log(applyFlag ? 'Applied fixes:' : 'Dry-run (no files changed; pass --apply to write):');
    for (const a of result.applied) {
      console.log(`\n[${a.fix.kind}] ${a.fix.description} — ${a.status}`);
      if (a.diff) console.log(a.diff);
    }
    if (result.diff) console.log(`\n--- combined diff ---\n${result.diff}`);
    return;
  }

  // fix
  const fixes = proposeFixes(scan, diagnosis);
  if (fixes.length === 0) {
    console.log('No fixes proposed.');
    return;
  }
  console.log(`Proposed ${fixes.length} fix(es):`);
  for (const f of fixes) {
    console.log(`\n[${f.kind}] ${f.description}`);
    console.log(`  confidence: ${f.confidence.toFixed(2)}  reason: ${f.reason}`);
  }
}

function friendlyError(err: unknown): string {
  const e = err as NodeJS.ErrnoException;
  if (e && e.code === 'ENOENT') return `path not found: ${e.path ?? '(unknown)'}`;
  if (e && e.code === 'ENOTDIR') return `not a directory: ${e.path ?? '(unknown)'}`;
  if (e && e.code === 'EACCES') return `permission denied: ${e.path ?? '(unknown)'}`;
  return err instanceof Error ? err.message : String(err);
}

main().catch((err) => {
  console.error(`Error: ${friendlyError(err)}`);
  process.exit(1);
});
