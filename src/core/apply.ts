import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { Fix } from './fixes.js';
import type { ScanResult } from './scan.js';
import type { LinkRef } from './types.js';

export interface AppliedFix {
  fix: Fix;
  status: 'applied' | 'dry-run' | 'skipped';
  /** Unified-ish diff lines (prefixed with +/-/space) */
  diff?: string;
}

export interface ApplyResult {
  applied: AppliedFix[];
  /** Combined diff text for all changes */
  diff: string;
}

function replaceTargetInLine(line: string, link: LinkRef, newTarget: string): string {
  if (link.kind === 'wikilink') {
    return line.replace(/\[\[([^\]|]+)/, `[[${newTarget}`);
  }
  if (link.kind === 'markdown') {
    return line.replace(/\]\(([^)]+)\)/, `](${newTarget})`);
  }
  // code span: replace the path-like token
  return line.replace(link.raw.replace(/^`+|`+$/g, ''), newTarget);
}

export async function applyFixes(
  scan: ScanResult,
  fixes: Fix[],
  opts: { dryRun?: boolean } = {}
): Promise<ApplyResult> {
  const dryRun = opts.dryRun !== false;
  const applied: AppliedFix[] = [];
  const diffs: string[] = [];
  const fileByPath = new Map(scan.files.map((f) => [f.path, f]));

  for (const fix of fixes) {
    if (fix.kind === 'create-stub' && fix.patch?.type === 'create-file') {
      const rel = fix.patch.path!;
      const content = fix.patch.content ?? '';
      const diff = content.split('\n').filter((l) => l.length > 0).map((l) => `+ ${l}`).join('\n');
      if (!dryRun) {
        const full = path.join(scan.root, rel);
        await mkdir(path.dirname(full), { recursive: true });
        await writeFile(full, content, 'utf8');
      }
      applied.push({ fix, status: dryRun ? 'dry-run' : 'applied', diff: `--- /dev/null\n+++ ${rel}\n${diff}` });
      diffs.push(`--- /dev/null\n+++ ${rel}\n${diff}`);
      continue;
    }

    if (fix.kind === 'disambiguate' && fix.patch?.type === 'replace-link-target') {
      const link = scan.files.flatMap((f) => f.links).find((l) => l.id === fix.patch!.linkId);
      if (!link) {
        applied.push({ fix, status: 'skipped' });
        continue;
      }
      const src = fileByPath.get(link.sourcePath);
      if (!src) {
        applied.push({ fix, status: 'skipped' });
        continue;
      }
      const lines = src.content.split('\n');
      const idx = link.line - 1;
      if (idx < 0 || idx >= lines.length) {
        applied.push({ fix, status: 'skipped' });
        continue;
      }
      const oldLine = lines[idx];
      const newLine = replaceTargetInLine(oldLine, link, fix.patch.newTarget!);
      const diff = `--- a/${link.sourcePath}\n+++ b/${link.sourcePath}\n- ${oldLine}\n+ ${newLine}`;
      if (!dryRun) {
        lines[idx] = newLine;
        await writeFile(path.join(scan.root, link.sourcePath), lines.join('\n'), 'utf8');
      }
      applied.push({ fix, status: dryRun ? 'dry-run' : 'applied', diff });
      diffs.push(diff);
      continue;
    }

    // insert-link / review-stale: no automatic file change
    applied.push({ fix, status: 'skipped' });
  }

  return { applied, diff: diffs.join('\n\n') };
}
