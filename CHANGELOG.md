# Changelog

## 0.1.0

Initial release.

- Scan a folder of notes/tasks/code and parse wikilinks, markdown links, and code references
- Classify links as healthy, broken, unlinked, ambiguous, or stale
- Propose one-click fixes (create-stub, rename target, insert missing link, remove dead reference) with confidence and reason
- One-click apply with dry-run and diff output
- JSON report plus terminal summary for automation
- Local web UI served by a tiny dependency-free Node server
- CLI with scan / report / fix / apply commands
- Obsidian plugin skeleton (pure core, bundled to plugin/dist/main.js)
- Local-first: no accounts, no network, files stay on disk
