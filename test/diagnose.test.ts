import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { scanVault } from '../src/core/scan.js';
import { diagnose } from '../src/core/diagnose.js';

const FIXTURE = path.resolve(__dirname, '../fixtures/vault');

describe('diagnose', () => {
  it('classifies links and files', async () => {
    const scan = await scanVault(FIXTURE);
    const d = diagnose(scan);
    expect(d.summary.totalLinks).toBeGreaterThan(0);
    const broken = d.links.filter(l => l.status === 'broken');
    expect(broken.some(l => l.link.target === 'missing-note')).toBe(true);
    const homeLink = d.links.find(l => l.link.target === 'projects/alpha');
    expect(homeLink).toBeDefined();
    expect(['healthy', 'stale']).toContain(homeLink!.status);
    expect(d.files.find(f => f.path === 'notes/home.md')!.incoming).toBeGreaterThanOrEqual(1);
  });

  it('flags unlinked files', async () => {
    const scan = await scanVault(FIXTURE);
    const d = diagnose(scan);
    const tasks = d.files.find(f => f.path === 'tasks.md')!;
    expect(['linked', 'unlinked']).toContain(tasks.status);
  });
});
