import { describe, it, expect } from 'vitest';
import { parseContent } from '../src/core/parser.js';

describe('parser', () => {
  it('extracts wikilinks with alias', () => {
    const p = parseContent('a.md', 'See [[Note One|the one]] and [[Note Two]].');
    const wl = p.links.filter(l => l.kind === 'wikilink');
    expect(wl).toHaveLength(2);
    expect(wl[0].target).toBe('Note One');
    expect(wl[0].alias).toBe('the one');
    expect(wl[1].target).toBe('Note Two');
  });

  it('extracts markdown links, skipping external/anchor', () => {
    const p = parseContent('b.md', '[local](./other.md) [web](https://x.com) [anchor](#sec)');
    const md = p.links.filter(l => l.kind === 'markdown');
    expect(md).toHaveLength(1);
    expect(md[0].target).toBe('./other.md');
    expect(md[0].alias).toBe('local');
  });

  it('extracts path-like code spans', () => {
    const p = parseContent('c.md', 'see `src/core/scan.ts` and `not a path`');
    const code = p.links.filter(l => l.kind === 'code');
    expect(code).toHaveLength(1);
    expect(code[0].target).toBe('src/core/scan.ts');
  });

  it('reports line and col', () => {
    const p = parseContent('d.md', 'line one\nline two [[Target]]');
    const wl = p.links.find(l => l.kind === 'wikilink')!;
    expect(wl.line).toBe(2);
    expect(wl.col).toBe(10);
  });
});
