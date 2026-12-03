# LinkLedger Obsidian plugin (skeleton)

Imports only `src/core` (pure TypeScript, no DOM/Obsidian imports).

- `main.ts` exposes `createLinkLedgerPlugin()` with `run`, `fixes`, and `apply`.
- `manifest.json` is the Obsidian plugin manifest.
- Build with `npm run build:plugin` (bundles to `plugin/dist/main.js` via esbuild).

To wire into Obsidian: add the `obsidian` package as a dev dependency, extend
the plugin class with `Plugin`, and register a ribbon icon + sidebar view that
calls `createLinkLedgerPlugin()`.
