# LinkLedger

A local-first link ledger for notes, tasks, and code — it scans a folder, finds broken or unlinked references, and ends in one-click fixes instead of a static graph.

![Desktop UI](docs/screenshots/desktop.png)
![Mobile UI](docs/screenshots/mobile.png)

No accounts, no network, files stay on disk.

## Why LinkLedger?

| Alternative | What it does | What it misses |
| --- | --- | --- |
| Graph views (Obsidian graph, etc.) | Show connections | Never act on them |
| Link checkers | Report errors | Don't propose repairs |
| Note apps | Treat links as decoration | Don't maintain the ledger |
| Cloud link tools | Need accounts/network | Don't keep files local |

LinkLedger combines the three: it scans, classifies, and **proposes fixes you can apply in one click** — with dry-run and diff output.

## Features

- Scan a folder of notes/tasks/code and parse wikilinks, markdown links, and code references
- Classify links as healthy, broken, unlinked, ambiguous, or stale
- Propose concrete fixes: create stub, rename target, insert missing link, remove dead reference
- One-click apply with dry-run and backup/diff output
- JSON report plus terminal summary for automation
- Local-first: no accounts, no network, files stay on disk
- Core logic separated from UI so it can be wrapped as an Obsidian plugin

## Install

```sh
npm install
```

Requires Node.js 20+.

## Run

```sh
# Scan a vault and print a summary
npx tsx src/cli.ts scan fixtures/vault

# Full diagnosis report
npx tsx src/cli.ts report fixtures/vault

# Machine-readable JSON report
npx tsx src/cli.ts report fixtures/vault --json

# Propose one-click fixes (confidence + reason)
npx tsx src/cli.ts fix fixtures/vault

# Dry-run apply (prints a diff, writes nothing)
npx tsx src/cli.ts apply fixtures/vault

# Apply fixes for real
npx tsx src/cli.ts apply fixtures/vault --apply
```

## Web UI

```sh
npm run dev
```

Then open the local URL printed by the server (default `http://localhost:4173`).
Set `VAULT` to point at a different folder and `PORT` to change the port.
The UI shows summary cards, non-healthy links, unlinked files, and proposed
fixes; `/api/report` serves the same data as JSON.

## Tests

```sh
npm test
```

## How it works

- `src/core/parser.ts` — extracts wikilinks, markdown links, and code references
- `src/core/scan.ts` — walks a vault and indexes files (skips hidden/backup dirs)
- `src/core/diagnose.ts` — classifies links (healthy / broken / ambiguous / stale) and finds unlinked files
- `src/core/fixes.ts` — proposes one-click fixes (create-stub, disambiguate, review-stale, insert-link) with confidence and reason
- `src/core/apply.ts` — applies fixes with dry-run and diff output
- `src/core/report.ts` — builds a JSON-serializable report
- `src/cli.ts` — terminal interface (scan / report / fix / apply)
- `src/server.ts` — tiny dependency-free local web UI

## Turning the core into an Obsidian plugin

The core in `src/core/` is pure TypeScript with no DOM or Obsidian imports.
`src/core/index.ts` exports the public API (`scanVault`, `diagnose`,
`proposeFixes`, `applyFixes`, `buildReport`).

1. Build the plugin skeleton: `npm run build:plugin` (bundles to `plugin/dist/main.js`).
2. In the Obsidian plugin, import the bundled core and call
   `createLinkLedgerPlugin()` from `plugin/main.ts`, which exposes `run`,
   `fixes`, and `apply` over the core.
3. Register a ribbon icon and a sidebar view that calls the plugin API and
   renders the report/fixes.

See `plugin/README.md` for details.

## Project layout

```
src/core/    pure TypeScript core (no DOM/Obsidian imports)
src/cli.ts   terminal CLI
src/server.ts  local web UI
plugin/      Obsidian plugin skeleton
fixtures/    example vault
test/        Vitest tests
```
