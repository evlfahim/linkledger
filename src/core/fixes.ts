import path from 'node:path';
import type { Diagnosis } from './diagnose.js';
import type { ScanResult } from './scan.js';

export type FixKind = 'create-stub' | 'disambiguate' | 'insert-link' | 'review-stale';

export interface FixPatch {
  type: 'create-file' | 'replace-link-target';
  path?: string;
  content?: string;
  linkId?: string;
  newTarget?: string;
}

export interface Fix {
  id: string;
  kind: FixKind;
  description: string;
  /** 0..1 confidence that applying this fix is correct */
  confidence: number;
  reason: string;
  linkId?: string;
  filePath?: string;
  patch?: FixPatch;
}

export function proposeFixes(scan: ScanResult, diagnosis: Diagnosis): Fix[] {
  const fixes: Fix[] = [];
  const fileByPath = new Map(scan.files.map((f) => [f.path, f]));

  for (const d of diagnosis.links) {
    const { link, status, matches } = d;
    if (status === 'broken') {
      const base = path.basename(link.target, path.extname(link.target));
      const dir = path.posix.dirname(link.sourcePath);
      const stubPath = dir === '.' ? `${base}.md` : `${dir}/${base}.md`;
      fixes.push({
        id: `fix-${link.id}`,
        kind: 'create-stub',
        description: `Create stub note "${stubPath}" for broken link`,
        confidence: 0.75,
        reason: d.reason,
        linkId: link.id,
        patch: {
          type: 'create-file',
          path: stubPath,
          content: `# ${base}\n\nStub created by LinkLedger.\n`,
        },
      });
    } else if (status === 'ambiguous') {
      const best = matches[0];
      fixes.push({
        id: `fix-${link.id}`,
        kind: 'disambiguate',
        description: `Point link at "${best}" instead of ambiguous target "${link.target}"`,
        confidence: 0.6,
        reason: d.reason,
        linkId: link.id,
        patch: { type: 'replace-link-target', linkId: link.id, newTarget: best.replace(/\.[^.]+$/, '') },
      });
    } else if (status === 'stale') {
      fixes.push({
        id: `fix-${link.id}`,
        kind: 'review-stale',
        description: `Review stale link: source changed after target`,
        confidence: 0.5,
        reason: d.reason,
        linkId: link.id,
      });
    }
  }

  for (const f of diagnosis.files) {
    if (f.status === 'unlinked') {
      const scanned = fileByPath.get(f.path);
      const base = path.basename(f.path, path.extname(f.path));
      fixes.push({
        id: `fix-unlinked-${f.path}`,
        kind: 'insert-link',
        description: `Add a link to "${f.path}" from a related note`,
        confidence: 0.4,
        reason: `File "${f.path}" has no incoming links${scanned ? ` (${scanned.links.length} outgoing)` : ''}`,
        filePath: f.path,
      });
    }
  }

  return fixes;
}
