import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { parseContent } from './parser.js';
import type { ParsedFile } from './types.js';

export interface ScannedFile extends ParsedFile {
  size: number;
  mtimeMs: number;
}

export interface ScanResult {
  root: string;
  files: ScannedFile[];
  /** Map of normalized basename (without extension) -> file paths */
  byBasename: Map<string, string[]>;
  /** Map of normalized relative path (without extension) -> file path */
  byPath: Map<string, string>;
}

const IGNORED = new Set(['node_modules', '.git', 'dist', 'build', 'out']);

function isExcludedDir(name: string): boolean {
  if (IGNORED.has(name)) return true;
  if (name.startsWith('.')) return true; // hidden directories (e.g. .vaultproof-backup)
  if (/backup/i.test(name)) return true; // backup directories
  return false;
}
const TEXT_EXT = new Set(['.md', '.markdown', '.txt', '.ts', '.js', '.json', '.yaml', '.yml', '.toml', '.csv']);

async function walk(dir: string, root: string, out: string[]): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (isExcludedDir(e.name)) continue;
      await walk(full, root, out);
    } else if (e.isFile()) {
      const rel = path.relative(root, full).split(path.sep).join('/');
      if (TEXT_EXT.has(path.extname(e.name).toLowerCase())) out.push(rel);
    }
  }
}

export function normalizeTarget(t: string): string {
  return t.trim().replace(/\\/g, '/').replace(/\.(md|markdown|txt|ts|js|json|yaml|yml|toml|csv)$/i, '').replace(/^\.\//, '').toLowerCase();
}

export async function scanVault(root: string): Promise<ScanResult> {
  const relFiles: string[] = [];
  await walk(root, root, relFiles);
  relFiles.sort();
  const files: ScannedFile[] = [];
  for (const rel of relFiles) {
    const full = path.join(root, rel);
    const content = await readFile(full, 'utf8');
    const st = await stat(full);
    const parsed = parseContent(rel, content);
    files.push({ ...parsed, size: st.size, mtimeMs: st.mtimeMs });
  }
  const byBasename = new Map<string, string[]>();
  const byPath = new Map<string, string>();
  for (const f of files) {
    const base = path.basename(f.path, path.extname(f.path)).toLowerCase();
    if (!byBasename.has(base)) byBasename.set(base, []);
    byBasename.get(base)!.push(f.path);
    byPath.set(normalizeTarget(f.path), f.path);
  }
  return { root, files, byBasename, byPath };
}
