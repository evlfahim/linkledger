import { normalizeTarget, type ScanResult } from './scan.js';
import type { LinkRef } from './types.js';

export type LinkStatus = 'healthy' | 'broken' | 'ambiguous' | 'stale';

export interface LinkDiagnosis {
  link: LinkRef;
  status: LinkStatus;
  /** Candidate file paths the target resolved to (or could resolve to) */
  matches: string[];
  reason: string;
}

export interface FileDiagnosis {
  path: string;
  status: 'linked' | 'unlinked';
  incoming: number;
}

export interface Diagnosis {
  links: LinkDiagnosis[];
  files: FileDiagnosis[];
  summary: {
    totalLinks: number;
    healthy: number;
    broken: number;
    ambiguous: number;
    stale: number;
    unlinkedFiles: number;
  };
}

function resolveTarget(scan: ScanResult, target: string): string[] {
  const norm = normalizeTarget(target);
  const exact = scan.byPath.get(norm);
  if (exact) return [exact];
  // try basename match
  const base = norm.split('/').pop()!;
  return scan.byBasename.get(base) ?? [];
}

export function diagnose(scan: ScanResult): Diagnosis {
  const fileByPath = new Map(scan.files.map((f) => [f.path, f]));
  const incoming = new Map<string, number>();
  for (const f of scan.files) incoming.set(f.path, 0);

  const links: LinkDiagnosis[] = scan.files.flatMap((f) =>
    f.links.map((link) => {
      const matches = resolveTarget(scan, link.target);
      let status: LinkStatus;
      let reason: string;
      if (matches.length === 0) {
        status = 'broken';
        reason = `Target "${link.target}" does not exist in the vault`;
      } else if (matches.length > 1) {
        status = 'ambiguous';
        reason = `Target "${link.target}" matches ${matches.length} files: ${matches.join(', ')}`;
      } else {
        const targetFile = fileByPath.get(matches[0]);
        const srcFile = fileByPath.get(link.sourcePath);
        if (targetFile && srcFile && srcFile.mtimeMs > targetFile.mtimeMs) {
          status = 'stale';
          reason = `Source "${link.sourcePath}" was modified after target "${matches[0]}"`;
        } else {
          status = 'healthy';
          reason = 'Target exists';
        }
      }
      if (matches.length === 1) {
        incoming.set(matches[0], (incoming.get(matches[0]) ?? 0) + 1);
      }
      return { link, status, matches, reason };
    })
  );

  const files: FileDiagnosis[] = scan.files.map((f) => ({
    path: f.path,
    status: (incoming.get(f.path) ?? 0) > 0 ? 'linked' : 'unlinked',
    incoming: incoming.get(f.path) ?? 0,
  }));

  const summary = {
    totalLinks: links.length,
    healthy: links.filter((l) => l.status === 'healthy').length,
    broken: links.filter((l) => l.status === 'broken').length,
    ambiguous: links.filter((l) => l.status === 'ambiguous').length,
    stale: links.filter((l) => l.status === 'stale').length,
    unlinkedFiles: files.filter((f) => f.status === 'unlinked').length,
  };

  return { links, files, summary };
}
