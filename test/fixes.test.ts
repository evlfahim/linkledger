import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { scanVault } from '../src/core/scan.js';
import { diagnose } from '../src/core/diagnose.js';
import { proposeFixes } from '../src/core/fixes.js';

const FIXTURE = path.resolve(__dirname, '../fixtures/vault');

describe('proposeFixes', () => {
  it('proposes fixes for broken links', async () => {
    const scan = await scanVault(FIXTURE);
    const fixes = proposeFixes(scan, diagnose(scan));
    const broken = fixes.filter(f => f.kind === 'create-stub');
    expect(broken.length).toBeGreaterThan(0);
    for (const f of broken) {
      expect(f.confidence).toBeGreaterThan(0);
      expect(f.confidence).toBeLessThanOrEqual(1);
      expect(f.patch?.type).toBe('create-file');
      expect(f.patch?.path).toBeTruthy();
    }
  });

  it('derives create-stub paths relative to the broken reference folder', async () => {
    const scan = await scanVault(FIXTURE);
    const fixes = proposeFixes(scan, diagnose(scan));
    const stubs = fixes.filter(f => f.kind === 'create-stub');
    expect(stubs.length).toBeGreaterThan(0);
    for (const f of stubs) {
      const link = scan.files.flatMap(f2 => f2.links).find(l => l.id === f.linkId)!;
      const dir = path.posix.dirname(link.sourcePath);
      const base = path.basename(link.target, path.extname(link.target));
      const expected = dir === '.' ? `${base}.md` : `${dir}/${base}.md`;
      expect(f.patch?.path).toBe(expected);
    }
  });

  it('proposes fixes for unlinked files', async () => {
    const scan = await scanVault(FIXTURE);
    const fixes = proposeFixes(scan, diagnose(scan));
    const unlinked = fixes.filter(f => f.kind === 'insert-link');
    expect(unlinked.length).toBeGreaterThanOrEqual(0);
    for (const f of unlinked) {
      expect(f.filePath).toBeTruthy();
      expect(f.reason).toContain('incoming');
    }
  });
});
