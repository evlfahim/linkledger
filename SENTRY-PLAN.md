# LinkLedger

> A local-first link ledger that scans notes, tasks, and code, finds broken or unlinked references, and ends in one-click fixes instead of a static graph.

Task: LinkLedger: local-first link ledger for notes/tasks/code that finds broken or unlinked references and proposes one-click fixes; better than graph views by ending in actions, later an Obsidian plugin #obsidian #web _(idea from Jarvis)_

## Why it is better than what exists
- Graph views that show connections but never act on them
- Link checkers that report errors without proposing repairs
- Note apps that treat links as decoration rather than a maintained ledger
- Cloud-only link tools that require accounts and network access

## Features
- Scan a folder of notes/tasks/code and parse wikilinks, markdown links, and code references
- Classify links as healthy, broken, unlinked, ambiguous, or stale
- Propose concrete fixes: create stub, rename target, insert missing link, remove dead reference
- One-click apply with dry-run and backup/diff output
- JSON report plus terminal summary for automation
- Local-first: no accounts, no network, files stay on disk
- Core logic separated from UI so it can be wrapped as an Obsidian plugin

## Stack
TypeScript/Node core library with Vitest, a small CLI, and a plain local web UI; no paid services

## Becoming a plugin
Obsidian plugin later: keep src/core pure TypeScript with no DOM/Obsidian imports, expose scan/propose/apply as functions, then wrap with an Obsidian plugin that calls the bundled core and renders a ribbon/sidebar panel

## Steps
- [x] 1. Set up the project: npm init -y, install typescript/vitest/tsx, add npm test; run npm test
- [x] 2. Create src/core/types.ts and src/core/parser.ts for link extraction; add a parser test; run npx vitest run
- [x] 3. Add src/core/scan.ts to walk a fixture folder and index files; add a scan test; run npx vitest run
- [x] 4. Add src/core/diagnose.ts to classify broken/unlinked/ambiguous references; add a diagnosis test; run npx vitest run
- [x] 5. Add src/core/fixes.ts to propose one-click fixes with confidence and reason; add a fixes test; run npx vitest run
- [x] 6. Add src/cli.ts with scan/report/fix commands; run npx tsx src/cli.ts scan fixtures/vault
- [x] 7. Add dry-run apply with diff output; add an apply test; run npx vitest run
- [x] 8. Add JSON report output; run npx tsx src/cli.ts report fixtures/vault --json
- [x] 9. Add a local web UI served by a tiny Node server; run npm run dev and open the local URL
- [x] 10. Add Obsidian plugin skeleton under plugin/ that imports only src/core; run npm run build:plugin
- [x] 11. Write README.md with install, run, test, CLI/web usage, and how to turn the core into an Obsidian plugin; run npm test
- [ ] 12. Add friendly error handling to CLI and server (catch ENOENT/EADDRINUSE, print clean message, exit 1) and report the actual bound port when PORT=0
- [ ] 13. Validate/sanitize the vault query param in /api/report and return a clean error page for missing vaults
- [ ] 14. Exclude backup/hidden directories (e.g. .vaultproof-backup) from scanning
- [ ] 15. Flatten plugin build output to plugin/dist/main.js and derive create-stub paths relative to the broken reference's folder
