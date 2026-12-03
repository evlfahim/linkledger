#!/usr/bin/env node
import { scanVault } from './core/scan.js';
import { diagnose } from './core/diagnose.js';
import { proposeFixes } from './core/fixes.js';

const USAGE = `LinkLedger — local-first link ledger

Usage:
  linkledger scan <vault>    Scan a vault and print a summary
  linkledger report <vault>  Print a full diagnosis report
  linkledger fix <vault>     Propose one-click fixes
`;

function fail(msg: string): never {
  console.error(`Error: ${msg}\n\n${USAGE}`);
  process.exit(1);
}

async function main() {
  const [cmd, vault, ...rest] = process.argv.slice(2);
  if (!cmd || !vault || rest.length > 0) fail('expected <command> <vault>');
  if (!['scan', 'report', 'fix'].includes(cmd)) fail(`unknown command "${cmd}"`);

  const scan = await scanVault(vault);
  const diagnosis = diagnose(scan);

  if (cmd === 'scan') {
    console.log(`Scanned ${scan.files.length} files in "${vault}"`);
    console.log(`Links found: ${diagnosis.summary.totalLinks}`);
    console.log(`  healthy: ${diagnosis.summary.healthy}  broken: ${diagnosis.summary.broken}  ambiguous: ${diagnosis.summary.ambiguous}  stale: ${diagnosis.summary.stale}`);
    console.log(`Unlinked files: ${diagnosis.summary.unlinkedFiles}`);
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

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
