# Known issues

- Settings search (Obsidian 1.13): the settings tab does not implement `getSettingDefinitions()`, so its settings do not appear in settings search. Lint warning `obsidianmd/settings-tab/prefer-setting-definitions` in `src/settings.ts`; deferred because the API floor stays 1.2.3.
- `setWarning` → `setDestructive` (Obsidian 1.13): the confirmation modal's destructive button still uses `setWarning`. Lint warning `@typescript-eslint/no-deprecated` in `src/modals.ts`; deferred because the API floor stays 1.2.3.
- Community scorecard `no-unsafe-*` warnings: fixed locally, pending a directory preview scan. The scanner type-checks with TypeScript 6, which no longer includes `@types/node` implicitly, so 267 typescript-eslint `no-unsafe-*` warnings appeared on Node `fs`/`path`/`crypto` values. `tsconfig.json` now names `"types": ["node"]`; under TypeScript 6.0.3 lint reports 0 of them.
- TypeScript 6 `tsc` option deprecations: TypeScript 6 rejects `baseUrl` (TS5101) and `moduleResolution: node` (TS5107) in `tsconfig.json`. Builds use the locked TypeScript 5.9.3, so this matters only if a build runs TypeScript 6.
- Pre-existing (review round 1, R1-06): an older tracked plan and archived gardener review notes under `memory/` contain a local path and private coordination details. Not changed on the 1.0.4 branch; pending maintainer review.
- convert-to-check (review round 1, R1-03): no check stops internal workflow text (local paths, agent or session coordination) from landing in tracked docs or `memory/` in this public repo.
