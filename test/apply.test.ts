import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readFile, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { scanVault } from '../src/core/scan.js';
import { diagnose } from '../src/core/diagnose.js';
import { proposeFixes } from '../src/core/fixes.js';
import { applyFixes } from '../src/core/apply.js';

describe('applyFixes', () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'linkledger-apply-'));
    await mkdir(path.join(dir, 'notes'), { recursive: true });
    await writeFile(path.join(dir, 'notes', 'a.md'), '# A\n\nSee [[missing]] and [[b]].\n');
    await writeFile(path.join(dir, 'notes', 'b.md'), '# B\n');
  });
  afterEach(async () => { await rm(dir, { recursive: true, force: true }); });

  it('dry-run does not write files and returns a diff', async () => {
    const scan = await scanVault(dir);
    const fixes = proposeFixes(scan, diagnose(scan));
    const result = await applyFixes(scan, fixes, { dryRun: true });
    expect(result.applied.length).toBe(fixes.length);
    expect(result.diff).toContain('missing.md');
    const a = await readFile(path.join(dir, 'notes', 'a.md'), 'utf8');
    expect(a).toContain('[[missing]]');
    await expect(readFile(path.join(dir, 'notes', 'missing.md'), 'utf8')).rejects.toThrow();
  });

  it('applies create-stub fixes by writing the file', async () => {
    const scan = await scanVault(dir);
    const fixes = proposeFixes(scan, diagnose(scan));
    const result = await applyFixes(scan, fixes, { dryRun: false });
    const stub = path.join(dir, 'notes', 'missing.md');
    const content = await readFile(stub, 'utf8');
    expect(content).toContain('# missing');
    expect(result.applied.some((a) => a.status === 'applied')).toBe(true);
  });
});
