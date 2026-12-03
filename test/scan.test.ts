import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { scanVault, normalizeTarget } from '../src/core/scan.js';

const FIXTURE = path.resolve(__dirname, '../fixtures/vault');

describe('scanVault', () => {
  it('walks the fixture folder and indexes files', async () => {
    const result = await scanVault(FIXTURE);
    expect(result.files.length).toBe(4);
    const paths = result.files.map(f => f.path).sort();
    expect(paths).toContain('notes/home.md');
    expect(paths).toContain('notes/projects/alpha.md');
    expect(paths).toContain('code/main.ts');
    expect(paths).toContain('tasks.md');
  });

  it('parses links and builds basename/path indexes', async () => {
    const result = await scanVault(FIXTURE);
    const home = result.files.find(f => f.path === 'notes/home.md')!;
    expect(home.links.length).toBeGreaterThanOrEqual(2);
    expect(result.byBasename.get('home')).toContain('notes/home.md');
    expect(result.byPath.get('notes/home')).toBe('notes/home.md');
  });

  it('normalizes targets', () => {
    expect(normalizeTarget('./notes/home.md')).toBe('notes/home');
    expect(normalizeTarget('projects/alpha.md')).toBe('projects/alpha');
  });
});

describe('scanVault exclusions', () => {
  it('excludes hidden and backup directories', async () => {
    const fs = await import('node:fs/promises');
    const os = await import('node:os');
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'll-scan-'));
    await fs.mkdir(path.join(tmp, '.vaultproof-backup'), { recursive: true });
    await fs.mkdir(path.join(tmp, 'backup-2024'), { recursive: true });
    await fs.mkdir(path.join(tmp, 'notes'), { recursive: true });
    await fs.writeFile(path.join(tmp, '.vaultproof-backup', 'old.md'), '# old');
    await fs.writeFile(path.join(tmp, 'backup-2024', 'older.md'), '# older');
    await fs.writeFile(path.join(tmp, 'notes', 'keep.md'), '# keep');
    const result = await scanVault(tmp);
    expect(result.files.map(f => f.path)).toEqual(['notes/keep.md']);
    await fs.rm(tmp, { recursive: true, force: true });
  });
});
