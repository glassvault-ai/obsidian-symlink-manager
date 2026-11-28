# Symlink Manager

Link an external directory into an Obsidian desktop vault and manage its pointer from settings. Edits to linked notes change the original files. Disabling or removing a managed link removes its pointer, not its source contents.

Symlink Manager supports macOS and Linux. From version **1.0.4** it makes no changes on Windows; see [Windows](#windows). On macOS and Linux, 1.0.4 keeps the link and recovery behavior of 1.0.3, which fixed reliability and modal failures in 1.0.2, and changes build tooling and documentation. See [CHANGELOG.md](CHANGELOG.md) for changes and upgrade cautions. Install it from Obsidian's community plugin browser.

## Requirements and limits

- API minimum: Obsidian **1.2.3**, established from the APIs used, including the settings controls. Native UI behavior on that minimum version remains untested; bounded macOS native smoke passed on runtime 1.14.5. The imperative dashboard does not yet integrate with the settings search introduced in 1.13.
- Desktop only, on macOS and Linux. The plugin uses directory symlinks. Windows is not supported; see [Windows](#windows). Native validation status is recorded in [VALIDATION.md](VALIDATION.md).
- Sources must be accessible directories, disjoint from the vault and other configured sources. Canonical aliases and overlapping source roots are rejected. A destination must be a real folder beneath the vault's canonical root; placing links inside an existing linked folder is rejected.
- Portable names exclude dot/dot-dot, separators, reserved device names, trailing periods/spaces and control characters. Destination names are reserved case-insensitively for portability; source identity does not blindly lowercase paths.
- Arbitrary nested unmanaged symlinks inside source trees are not recursively scanned. Another program changing paths concurrently can invalidate filesystem observations; checks are not an atomic cross-process lock. Run only one manager for a given vault at a time.
- Symlinks are not a synchronization mechanism. Do not synchronize the manager's machine-local settings/recovery files between computers. A copied vault or changed path may require reviewing and recreating mappings.
- Obsidian has additional [symlink limitations](https://obsidian.md/help/symlinks), including cross-device moves and sync interactions. Do not assume that every file-manager move, link update or sync workflow works through a link. Keep backups of the original data.

## Use

Run **Link external folder**, or use the ribbon link icon, to choose a source and destination. In the destination picker, `/` means the top level of the current vault; it is not the operating-system root. A new vault without subfolders shows only that option. Settings provide:

- **Enabled preference:** the desired state, separate from the displayed filesystem health.
- **Refresh:** check sources and retry saved preferences. An unavailable source retains its entry and enabled preference; startup and Refresh retry when it returns. There is no background polling.
- **Rename:** enter a new name and leave the field. The same safety checks apply even to disabled entries. A failed rename attempts to restore its old link; failed recovery is shown explicitly.
- **Remove:** confirm removal of a verified managed pointer and its entry. A conflicting file, real directory or foreign link is preserved.
- **Forget:** explicitly remove metadata only when a conflict needs to be abandoned. All existing pointers remain untouched. This is also available for pending operations; review both names before forgetting an interrupted rename.
- **Keep disabled:** cancel recoverable pending intent and retain a disabled mapping when the observed paths are unambiguous.

Commands also enable/disable all entries, select an entry to toggle, and refresh health. The toggle picker applies the inverse of the enabled label shown when it opened. If another action already reached that state while the picker remained open, selecting it keeps that state. Bulk results report successes and failures. Disabling the plugin leaves existing links in place; pending work already durably admitted may finish or be recovered at the next load. Late picker responses cannot start new work after unload.

## Recovery and migration

On the first 1.0.3 load, valid legacy `data.json` entries are imported without changing that file. Invalid records are retained for review rather than acted upon. Thereafter the plugin uses two checksummed metadata generations in its own `symlink-manager-state` directory, with a separate `symlink-manager-state.initialized` marker beside it. Intent is committed before any link mutation. If final persistence fails, further mutations stop until Refresh can reconcile the pending operation.

A missing, unreadable, corrupt or unsupported recovery snapshot or initialization marker makes the manager read-only. When snapshots remain readable, their saved entries and observed health stay visible for recovery review; displaying them does not authorize replay or repair. It does **not** import old settings again or silently replay an older generation. Preserve the original legacy file, initialization marker, both snapshots and any temporary metadata evidence before attempting repair. Work from copies in a disposable vault and report the error without publishing private source paths. The marker prevents an entirely missing recovery directory from looking like first installation. Do not delete all recovery metadata while retaining stale legacy settings: loss of every initialization artifact is indistinguishable from a fresh install and can recreate a previously removed pointer from stale legacy data. Removing only the marker stays read-only; removing the remaining recovery directory afterward crosses this full-wipe limit. Do not reset a vault by deleting recovery files; use a new disposable vault for tests. File flushes and POSIX directory flushes are used, but real power-loss behavior on specific volumes has not been certified. Read-only recovery currently requires reviewed restoration of the metadata files; there is no automatic corruption-repair button.

An interrupted rename with one expected pointer can be reconciled. If neither pointer exists, use Keep disabled to preserve a safe mapping, or Forget and relink after reviewing the source. Ambiguous or foreign paths are left alone. Reverting to 1.0.2 can replay its stale `data.json`; do not downgrade with old active mappings without reviewing them first.

## Candidate development and verification

```sh
npm ci --ignore-scripts
npm run typecheck
npm run lint
npm test
npm run build
npm run candidate
npm run check:clean-build
```

`npm run build` type-checks, then writes a production `main.js` to the checkout root, the standard Obsidian plugin layout. It does not need git, so it also works on an extracted source copy. It overwrites any existing root `main.js`: do not run it in a checkout whose root `main.js` is linked into a vault as a development installation.

`npm run candidate` builds the release candidate into a fresh directory under the operating system's temporary directory and prints its path. It records the source commit and whether the tree was dirty, so it requires a git checkout and fails without one. It never writes checkout-root `main.js` or `data.json`. `npm run check:clean-build` archives `HEAD` without git metadata, runs `npm ci --ignore-scripts` and `npm run build` there, checks that the root `main.js` is byte-identical to the candidate built from the same clean commit, and checks that the candidate refuses to run without git. Commit changes before running it.

Tests create disposable sources/vaults with sentinels; they do not load an installed plugin or real vault settings. `npm run dev` watches only its newly allocated temporary output directory.

Version 1.0.4 maps to Obsidian 1.2.3 in `versions.json`; historical mappings remain unchanged. Run `npm run release:check` before preparing a new tag. The manual candidate workflow requires the reviewed commit and SHA-256 values for all three assets; it rejects mismatches before any attestation/upload. Workflow execution, build attestations and directory eligibility are separate checks; local build equality alone supplies neither.

## Upgrade from 1.0.2

1. Back up this vault's existing plugin assets and `data.json` before enabling 1.0.3 or later. Keep that backup outside the active plugin directory. Do not import another vault's settings or use old development mappings as installation data.
2. Replace only `main.js`, `manifest.json` and `styles.css` from the same approved release. Retain this vault's own settings. An empty legacy mapping list starts empty; valid existing mappings retain their enabled preference. Startup may create or remove verified pointers to match those saved preferences, so review the backup before upgrading a vault with mappings.
3. On first load, inspect the settings rows and recovery messages before making changes. Unavailable sources stay listed. Conflicts are preserved for review. Preserve the new initialization marker and both recovery snapshots alongside future backups; do not delete them as a reset or blindly downgrade with stale 1.0.2 settings.

The known full-metadata-wipe limitation above remains in 1.0.3 and 1.0.4. For 1.0.3, native smoke passed on macOS with Obsidian runtime 1.14.5; it is not minimum-version, second-Mac, Windows or Linux Obsidian GUI acceptance. The 1.0.3 OS CI validation jobs and all three 1.0.3 release-asset attestations passed; see the [release ledger](VALIDATION.md#published-release-and-installed-behavior). 1.0.4 adds the Windows refusal; on macOS and Linux its link and recovery behavior is unchanged. Its [release record](VALIDATION.md#104-published-release) shows the directory's release scan reproduced the release `main.js` byte-for-byte; no native Obsidian GUI run of 1.0.4 was made.

## Windows

Symlink Manager supports macOS and Linux only. On Windows, version 1.0.4 and later loads and shows one notice saying so, then does nothing else. It registers no settings tab, ribbon icon or commands. It never creates, changes or removes a link, never reconciles saved preferences, and never reads or writes its recovery snapshots, initialization marker or legacy `data.json`.

If you used 1.0.3 on Windows, after updating the notice appears at startup and the plugin's settings tab and commands are gone. 1.0.4 leaves existing junctions in the vault untouched. Saved mappings and recovery files stay on disk, untouched. To stop the notice, disable or uninstall the plugin. Uninstalling removes the plugin folder, including its recovery files, but not the links.

To remove a link itself, delete only the vault-side link, never its contents or the source folder:

1. In Command Prompt, open the link's parent folder inside the vault and run `dir /a:l`. It lists reparse points such as junctions. Confirm the entry is the expected junction and points at the expected source.
2. Run `rmdir "C:\path\to\vault\junction"` with the vault-side path, without `/s`. `/s` deletes a directory tree with all its files.

If you are unsure that the entry is the expected junction, stop and do not delete anything. See Microsoft's [`dir`](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/dir) and [`rmdir`](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/rmdir) command references.

## Installation

Use only an approved published release for normal installation. Install from Obsidian's community plugin browser. A manual release installation uses `main.js`, `manifest.json` and `styles.css` from that exact release in its own plugin directory. Never copy another vault's `data.json` or recovery snapshots as an installation step. Candidate UI testing belongs in a disposable vault; it does not authorize replacing an existing installation.

## License

[MIT](LICENSE)
