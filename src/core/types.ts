export type LinkKind = 'wikilink' | 'markdown' | 'code';

export interface LinkRef {
  /** Unique id within a file: `${path}#${line}:${col}` */
  id: string;
  /** Path of the file containing the link (relative to vault root) */
  sourcePath: string;
  /** Raw matched text */
  raw: string;
  /** Normalized target (without alias) */
  target: string;
  /** Alias / display text if present */
  alias?: string;
  kind: LinkKind;
  line: number;
  col: number;
}

export interface ParsedFile {
  path: string;
  content: string;
  links: LinkRef[];
}
