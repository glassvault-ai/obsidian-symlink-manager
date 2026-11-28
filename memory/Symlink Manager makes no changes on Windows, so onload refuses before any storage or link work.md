---
note_id: 20261128-1706-b3eaec7e
type: decision
status: implemented
tags:
- symlink
- platform
- windows
scope: project
created_at: 2026-11-28T17:06:34.290158Z
created_by: ai-agent
updated_at: 2026-11-28T17:06:34.997501Z
---

From 1.0.4, Symlink Manager supports macOS and Linux only. On Windows, `onload` in `src/main.ts` shows one notice and returns before it touches the adapter, `LinkFiles`, `SnapshotStore` or the `Coordinator`. Nothing else may run on win32 first: no settings tab, ribbon icon or commands, no link creation, change or removal, no reconciliation of saved preferences or pending intent, and no read or write of the recovery snapshots, the initialization marker or legacy `data.json`.

Why: Windows was never a supported target. The junction path had no Obsidian GUI validation, and its CI recovery tests proved flaky on a newer runner image. Refusing is safer than running an unvalidated link engine. It also leaves a 1.0.3 Windows user's junctions and recovery files exactly as they were, so a later decision can still read them.

The gate uses `process.platform === "win32"`, the same signal `files.ts` and `store.ts` already use, so it adds no Obsidian API and the 1.2.3 floor holds. The junction branches in `files.ts` and `store.ts` stay. They are unreachable on supported platforms, and removing them would only grow the change. Any new code in `onload` must go after the gate.

`candidate.yml` validates on ubuntu-latest and macos-latest only. The README's Windows section tells users how to stop the notice and how to remove a link without deleting its contents.

Enforced by: tests/windows.test.cjs. It loads a vault with real state under a win32 host and requires a byte-identical tree, then loads the same vault natively, which must change it. The test also requires that the vault adapter and `loadData` are never reached. Moving the gate after the storage open, or calling `loadData` before it, fails the test.

Related:
[[Platform Detection Symlinks vs Windows Junctions]]
[[Incomplete recovery generations must never trigger legacy replay]]
- {constrains}[[Platform Detection Symlinks vs Windows Junctions]]: the junction branch is unreachable from 1.0.4 because onload refuses on win32
