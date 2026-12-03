import type { LinkRef, ParsedFile } from './types.js';

const WIKILINK_RE = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
const MD_LINK_RE = /(?<!!)\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const CODE_SPAN_RE = /`([^`\n]+)`/g;
const PATH_LIKE_RE = /^(?:\.{1,2}\/|[\w.-]+\/)[\w./-]+$/;

function lineCol(content: string, index: number): { line: number; col: number } {
  let line = 1;
  let last = 0;
  for (let i = 0; i < index; i++) {
    if (content[i] === '\n') { line++; last = i + 1; }
  }
  return { line, col: index - last + 1 };
}

export function parseContent(path: string, content: string): ParsedFile {
  const links: LinkRef[] = [];
  const push = (raw: string, target: string, alias: string | undefined, kind: LinkRef['kind'], index: number) => {
    const { line, col } = lineCol(content, index);
    links.push({
      id: `${path}#${line}:${col}`,
      sourcePath: path,
      raw,
      target: target.trim(),
      alias: alias?.trim() || undefined,
      kind,
      line,
      col,
    });
  };

  for (const m of content.matchAll(WIKILINK_RE)) {
    push(m[0], m[1], m[2], 'wikilink', m.index!);
  }
  for (const m of content.matchAll(MD_LINK_RE)) {
    const target = m[2];
    if (/^(https?:|mailto:|#)/.test(target)) continue; // external/anchor links are not ledger links
    push(m[0], target, m[1], 'markdown', m.index!);
  }
  for (const m of content.matchAll(CODE_SPAN_RE)) {
    const token = m[1].trim();
    if (PATH_LIKE_RE.test(token) && !token.startsWith('http')) {
      push(m[0], token, undefined, 'code', m.index!);
    }
  }

  links.sort((a, b) => a.line - b.line || a.col - b.col);
  return { path, content, links };
}

export function parseFile(path: string, content: string): ParsedFile {
  return parseContent(path, content);
}
