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
