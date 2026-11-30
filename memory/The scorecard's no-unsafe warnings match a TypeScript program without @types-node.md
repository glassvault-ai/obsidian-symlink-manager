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

The community scorecard's typescript-eslint `no-unsafe-*` warnings on Symlink Manager's Node `fs`, `path` and `crypto` calls match a TypeScript program that does not contain `@types/node`. In such a program every value from `fs`, `path` or `crypto`, and everything derived from it, is an error type that the rules treat as `any`. Which TypeScript version the scanner runs is unknown. TypeScript 6 is one explanation consistent with the scorecard: it no longer loads `@types/*` packages implicitly, and our `tsconfig.json` set no `types`.

Reproduced on a `git archive` copy of the 1.0.4 branch. After a clean `npm ci` with typescript 6.0.3 swapped in and the tsconfig unchanged, `eslint src/` reports exactly the 1.0.3 scorecard's per-rule counts: member-access 126, call 90, assignment 36, argument 10, return 5, for 267 in total. Its 84 unsafe lines are the same 84 lines the scorecard links to. With the locked typescript 5.9.3 the same tree reports 0. `tsc --explainFiles` shows why: 5.9.3 loads 57 files from `@types/node` as an "implicit type library", and 6.0.3 loads none. Removing `@types/node`, or setting `types: []` under 5.9.3, gives the identical 267, so the version alone is not established. Linting with no `node_modules` gives 477 and also flags Obsidian API calls, which suggests the scanner does install our dependencies.

Two passing plugins that import Node modules show one way Node types get loaded: a package they import has types that start with `/// <reference types="node" />`. The packages are `@types/temp` in obsidian-pandoc and `@types/express-serve-static-core` in obsidian-local-rest-api. That is not necessarily the only reason they pass. In the tested TypeScript 6 program, none of Symlink Manager's imported declarations pulled in `@types/node`. Those are `obsidian` and the local `src/electron.d.ts`.

A fix has to name Node types explicitly. `tsconfig.json` now sets `"types": ["node"]`, and keeping that entry keeps the warnings away under TypeScript 6.0.3. The alternative is `/// <reference types="node" />` in a source file. Under typescript 6.0.3 either one takes the count to 0. Under the locked 5.9.3 neither changes lint or typecheck, and the built `main.js` stays byte-identical. The community directory's release scan of 1.0.4 (2026-11-28) confirmed it: the `no-unsafe-*` warnings are no longer listed.

TypeScript 6 also makes `tsc` fail on this tsconfig, with TS5101 for `baseUrl` and TS5107 for `moduleResolution` node10. That matters only if a build runs TypeScript 6 instead of the locked version.

The scorecard page's rendered data can be read with plain `curl`: its React payload holds the per-rule counts and the file:line links, so the counts above can be checked without a browser (found 2026-11-26).

Related:
[[Obsidian's scorecard build verification runs npm run build without a git checkout, so Symlink Manager's git-dependent build fails]]
[[eslint-plugin-obsidianmd flat config requires tseslint.config() wrapper and globals]]
- {extends}[[eslint-plugin-obsidianmd flat config requires tseslint.config() wrapper and globals]]: typed lint needs Node types named explicitly when the program does not load them implicitly
