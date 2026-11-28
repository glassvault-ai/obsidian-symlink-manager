---
status: implemented
created_at: 2026-11-28T17:30:00Z
updated_at: 2026-11-28T17:32:25.158912Z
---

# Plan: macOS and Linux only

**Date:** 2026-11-28
**Project:** Symlink Manager (`obsidian-symlink-plugin`)
**Branch:** `fix/mac-linux-only` (from main `f329bc3`, the untagged 1.0.4 metadata)
**Tags:** plan
**Result:** Shipped in 1.0.4 (tag `1.0.4` → `e1f4752`, 2026-11-28): the Windows refusal, its host test and the Linux and macOS candidate matrix; no native Windows or Obsidian GUI run.

## Purpose

Symlink Manager supports macOS and Linux, as the original community submission described it. Windows was never a supported target: its junction path is implemented but has had no GUI validation, and its CI recovery tests have just proved flaky on a newer runner image. Make the plugin refuse to act on Windows rather than run an unsupported link engine there.

## What users will see

- **macOS and Linux:** no change. Same commands, settings, recovery and link behaviour as 1.0.3.
- **Windows:** the plugin loads and shows one notice per load: Symlink Manager supports macOS and Linux only, so on Windows it makes no changes and leaves existing links as they are. Nothing else happens. No settings tab, ribbon icon or commands are registered. The plugin never creates, changes or removes a link, never reconciles saved preferences, and never reads or writes its recovery snapshots, initialization marker or legacy `data.json`.
- **A current Windows user updating from 1.0.3:** after the update, the notice appears at startup and the plugin's settings tab and commands are gone. 1.0.4 leaves existing junctions in the vault untouched. Saved mappings and recovery files stay untouched on disk. To stop the notice, disable or uninstall the plugin. Uninstalling removes the plugin folder (including its recovery files) but not the links. Removing a link itself follows the README's Windows section: confirm the vault-side junction first, then remove only that link, never its contents.

**Edge cases:**
- Windows with saved enabled mappings whose junctions are missing → nothing is recreated.
- Windows with pending recovery intent from 1.0.3 → not replayed and not modified.
- Windows unload → no-op, no errors.
- Mobile/non-filesystem vaults → the existing desktop-only check is unchanged (the manifest stays `isDesktopOnly`).

## How we'll know it works

- **Tests:** a host test with the platform set to `win32`, using a vault that holds enabled legacy mappings, pending snapshot intent and an existing junction-style pointer. It asserts: one notice; no setting tab, ribbon or commands; no filesystem mutation (the pointer, sentinels, snapshots, marker and `data.json` are byte-identical before and after); unload is clean. All existing tests pass unchanged on macOS and Linux.
- **CI:** `candidate.yml` validates on `ubuntu-latest` and `macos-latest` only.
- **Running it:** typecheck, lint, test, `release:check` and `check:clean-build` pass.
- **Failure case:** the Windows test fails if the gate is removed or moved after any storage or link call. Show this with a mutation run.

## Checks this build adds

| Risk | Check |
|---|---|
| A future change runs storage or link code on Windows | the `win32` refusal test (snapshot, marker, `data.json` and pointer bytes unchanged; no commands or tab) |
| Docs claim Windows support again | docs review only; no automated check |

**Judgment-only risks:** whether Windows users read the notice. The listing and README also state the platform scope.

## Design

- Gate at the very start of `onload`, before any adapter, storage or coordinator work, using the platform signal the code already uses (`process.platform === "win32"`). Introduce no new Obsidian API, so the 1.2.3 floor holds.
- Leave the existing junction code paths in place: they are unreachable on supported platforms, and removing them would only grow the change. The Windows-only native test remains skipped elsewhere.
- **Docs:** README, VALIDATION and CHANGELOG say macOS and Linux only. README covers the Windows notice and how to remove a link safely. VALIDATION drops Windows from the forward-looking coverage list and keeps the historical 1.0.3 Windows CI record as history. The manifest `description` adds "(macOS and Linux)".
- **Version: ship as 1.0.4.** 1.0.4 was never tagged or published, and main already carries its metadata. Skipping to 1.0.5 would leave a version that never existed. Consequences:
  - `main.js` changes, so the CHANGELOG's "no runtime change; bytes identical to 1.0.3" claim is rewritten.
  - The reviewed and attested candidate for `f329bc3` (Actions run 46166608829, never published) is superseded. A new candidate run with new hashes and attestations is required before tagging.
  - The build-tooling and lint changes already on main ship unchanged in the same 1.0.4.

**Does not touch:** link, recovery or storage logic for macOS and Linux; the API floor; the build scripts; tags and releases.

## Phases

### Phase 1: Windows refusal, CI matrix, docs

All of the above in one phase.
