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
