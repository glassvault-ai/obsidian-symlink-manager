---
note_id: 20261128-1617-dd8a65be
type: note
status: active
tags:
- symlink
- lint
- scorecard
- typescript
scope: project
created_at: 2026-11-28T16:17:50.551992Z
created_by: ai-agent
updated_at: 2026-11-28T16:18:14.041113Z
---

The community scorecard's 267 typescript-eslint `no-unsafe-*` warnings on Symlink Manager's Node `fs`, `path` and `crypto` calls come from TypeScript 6. TypeScript 6 no longer loads `@types/*` packages implicitly, which is the same as defaulting `types` to `[]`. With our `tsconfig.json`, which sets no `types`, `@types/node` never enters the program. Every value from `fs`, `path` or `crypto`, and everything derived from it, is then an error type that the rules treat as `any`.

Reproduced on a `git archive` copy of the 1.0.4 branch. After a clean `npm ci` with typescript 6.0.3 swapped in and the tsconfig unchanged, `eslint src/` reports exactly the scorecard's per-rule counts: member-access 126, call 90, assignment 36, argument 10, return 5. Its 84 unsafe lines are the same 84 lines the scorecard links to. With the locked typescript 5.9.3 the same tree reports 0. `tsc --explainFiles` shows why: 5.9.3 loads 57 files from `@types/node` as an "implicit type library", and 6.0.3 loads none. Removing `@types/node`, or setting `types: []` under 5.9.3, gives the identical 267. Linting with no `node_modules` gives 477 and also flags Obsidian API calls, so the scanner does install our dependencies. Only the TypeScript version differs from our local lint.

Plugins that import Node modules pass the same scan only because some package they import has types that start with `/// <reference types="node" />`. Examples are `@types/temp` in obsidian-pandoc and `@types/express-serve-static-core` in obsidian-local-rest-api. Symlink Manager imports only `obsidian`, whose types do not reference Node.

A fix has to name Node types explicitly. `tsconfig.json` now sets `"types": ["node"]`, and keeping that entry keeps the warnings away under TypeScript 6. The alternative is `/// <reference types="node" />` in a source file. Under typescript 6.0.3 either one takes the count to 0. Under the locked 5.9.3 neither changes lint or typecheck, and the built `main.js` stays byte-identical. Our own scan cannot show whether the directory reads our tsconfig. Only a preview scan can confirm the tsconfig fix.

TypeScript 6 also makes `tsc` fail on this tsconfig, with TS5101 for `baseUrl` and TS5107 for `moduleResolution` node10. That matters only if a build runs TypeScript 6 instead of the locked version.

Related:
[[Obsidian's scorecard build verification runs npm run build without a git checkout, so Symlink Manager's git-dependent build fails]]
[[eslint-plugin-obsidianmd flat config requires tseslint.config() wrapper and globals]]
- {extends}[[eslint-plugin-obsidianmd flat config requires tseslint.config() wrapper and globals]]: typed lint under the scanner's TypeScript 6 needs Node types named explicitly
