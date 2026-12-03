import type { ScanResult } from './scan.js';
import type { Diagnosis } from './diagnose.js';
import type { Fix } from './fixes.js';

export interface JsonReport {
  vault: string;
  generatedAt: string;
  summary: {
    files: number;
    totalLinks: number;
    healthy: number;
    broken: number;
    ambiguous: number;
    stale: number;
    unlinkedFiles: number;
    fixes: number;
  };
  links: Array<{
    id: string;
    sourcePath: string;
    line: number;
    col: number;
    kind: string;
    raw: string;
    target: string;
    status: string;
    matches: string[];
    reason: string;
  }>;
  files: Array<{ path: string; status: string; incoming: number; outgoing: number }>;
  fixes: Array<{
    id: string;
    kind: string;
    description: string;
    confidence: number;
    reason: string;
    linkId?: string;
    filePath?: string;
  }>;
}

export function buildReport(scan: ScanResult, diagnosis: Diagnosis, fixes: Fix[]): JsonReport {
  const outgoing = new Map<string, number>();
  for (const f of scan.files) outgoing.set(f.path, f.links.length);
  return {
    vault: scan.root,
    generatedAt: new Date().toISOString(),
    summary: {
      files: scan.files.length,
      totalLinks: diagnosis.summary.totalLinks,
      healthy: diagnosis.summary.healthy,
      broken: diagnosis.summary.broken,
      ambiguous: diagnosis.summary.ambiguous,
      stale: diagnosis.summary.stale,
      unlinkedFiles: diagnosis.summary.unlinkedFiles,
      fixes: fixes.length,
    },
    links: diagnosis.links.map((d) => ({
      id: d.link.id,
      sourcePath: d.link.sourcePath,
      line: d.link.line,
      col: d.link.col,
      kind: d.link.kind,
      raw: d.link.raw,
      target: d.link.target,
      status: d.status,
      matches: d.matches,
      reason: d.reason,
    })),
    files: diagnosis.files.map((f) => ({
      path: f.path,
      status: f.status,
      incoming: f.incoming,
      outgoing: outgoing.get(f.path) ?? 0,
    })),
    fixes: fixes.map((f) => ({
      id: f.id,
      kind: f.kind,
      description: f.description,
      confidence: f.confidence,
      reason: f.reason,
      linkId: f.linkId,
      filePath: f.filePath,
    })),
  };
}
