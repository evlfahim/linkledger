import { describe, it, expect } from 'vitest';
import { scanVault } from '../src/core/scan.js';
import { diagnose } from '../src/core/diagnose.js';
import { proposeFixes } from '../src/core/fixes.js';
import { buildReport } from '../src/core/report.js';

describe('buildReport', () => {
  it('produces a JSON-serializable report with summary, links, files, fixes', async () => {
    const scan = await scanVault('fixtures/vault');
    const diagnosis = diagnose(scan);
    const fixes = proposeFixes(scan, diagnosis);
    const report = buildReport(scan, diagnosis, fixes);
    expect(report.summary.files).toBe(scan.files.length);
    expect(report.summary.totalLinks).toBe(diagnosis.summary.totalLinks);
    expect(report.summary.fixes).toBe(fixes.length);
    expect(report.links).toHaveLength(diagnosis.links.length);
    expect(report.files).toHaveLength(scan.files.length);
    expect(report.fixes).toHaveLength(fixes.length);
    expect(() => JSON.stringify(report)).not.toThrow();
    expect(report.files.every((f) => typeof f.outgoing === 'number')).toBe(true);
  });
});
