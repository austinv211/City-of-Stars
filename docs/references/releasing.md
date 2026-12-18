# CI and releasing

- **CI** (`ci.yml`, CodeQL) runs on pull requests into master, and on demand.
  Pushes don't run it.
- **Release by label:** merge a PR labelled `release:patch`, `release:minor` or
  `release:major`. `release-on-merge.yml` bumps the version, commits
  "Release vX.Y.Z" to master, tags it and runs `release.yml`.
  Label **before** merging: the workflow runs once, on close, with the labels
  the PR had then. A label added after the merge, or a rerun, releases
  nothing; ship that release with the next labelled PR.
- **Release by hand:** `npm run version:bump -- minor` (or `patch`, `major`,
  `x.y.z`), commit, then push a `vX.Y.Z` tag. A tag push runs only
  `release.yml`, which first checks the tag matches the app version.

`scripts/bump-version.mjs` sets the version in package.json,
package-lock.json, src/tauri/tauri.conf.json, src/tauri/Cargo.toml and
Cargo.lock. The release builds every platform and publishes a GitHub Release
with a `latest.json` manifest.

## Updates

- Windows and Linux AppImage installs update themselves through
  `tauri-plugin-updater`, which reads
  `releases/latest/download/latest.json`. Android and .deb installs can't, so
  the app compares against the GitHub latest-release API and links to the new
  APK or .deb instead. The logic lives in `src/frontend/core/lib/updates.ts`
  and `core/hooks/useUpdateCheck.ts`.
- Updater artifacts are signed. CI needs the `TAURI_SIGNING_PRIVATE_KEY` and
  `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` secrets. The matching public key is
  `plugins.updater.pubkey` in `tauri.conf.json`. Losing the private key means
  installed copies can't accept updates.
- Signing is switched on only in CI, through `src/tauri/tauri.updater.conf.json`
  (`--config`), so local `tauri build` works without the key.
- Prerelease tags (`v1.2.3-beta`) never become "latest", so they don't reach
  players.
