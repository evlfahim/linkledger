/**
 * LinkLedger Obsidian plugin skeleton.
 * Imports only src/core (pure TypeScript, no DOM/Obsidian imports).
 * The real Obsidian `Plugin` base class can be wired in once the plugin
 * is bundled with the obsidian API available.
 */
import {
  scanVault,
  diagnose,
  proposeFixes,
  buildReport,
  applyFixes,
  type JsonReport,
  type Fix,
} from '../src/core/index.js';

export interface VaultLike {
  /** Absolute path of the vault root */
  root: string;
}

export interface LinkLedgerPlugin {
  name: string;
  run(vault: VaultLike): Promise<JsonReport>;
  fixes(vault: VaultLike): Promise<Fix[]>;
  apply(vault: VaultLike, opts?: { dryRun?: boolean }): Promise<{ applied: number; diff: string }>;
}

export function createLinkLedgerPlugin(): LinkLedgerPlugin {
  return {
    name: 'linkledger',
    async run(vault) {
      const scan = await scanVault(vault.root);
      const diagnosis = diagnose(scan);
      const fixes = proposeFixes(scan, diagnosis);
      return buildReport(scan, diagnosis, fixes);
    },
    async fixes(vault) {
      const scan = await scanVault(vault.root);
      return proposeFixes(scan, diagnose(scan));
    },
    async apply(vault, opts = {}) {
      const scan = await scanVault(vault.root);
      const fixes = proposeFixes(scan, diagnose(scan));
      const result = await applyFixes(scan, fixes, opts);
      return {
        applied: result.applied.filter((a) => a.status === 'applied').length,
        diff: result.diff,
      };
    },
  };
}
