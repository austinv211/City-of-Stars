# Tech stack

## Project

City of Stars is a companion app for a custom Dungeons & Dragons campaign.
Players import character data and track their character's progress through
the campaign.

- **Tauri** app for Windows, Linux and Android.
- **Supabase** Postgres for data and Supabase Auth for sign-in. Every user
  signs in before using the app.
- **No web backend**: the client talks to Supabase directly, so there's
  nothing extra to host.

## Structure

```
package.json, tsconfig.json, vite.config.ts   # repo root
src/frontend/        # React app
  core/              # shared: components/, pages/, hooks/, lib/
  features/<name>/   # one folder per feature route: components/, pages/
src/tauri/           # Rust shell; tauri.conf.json lives here
supabase/            # migrations, seeds, local stack config
e2e/                 # Playwright specs (see e2e/README.md)
scripts/             # build, seed, verify and guard scripts
site/                # static download / email-landing page
docs/                # plans, decisions, references, campaign lore
dist/                # build output
```

- **Frontend**: latest React and React Router, Vite bundler, Tailwind and
  shadcn components.
- **Tauri** is only a shell for the React client; use it just for
  OS-specific calls. `tauri.conf.json` sits next to `Cargo.toml` in
  `src/tauri/` because `generate_context!()` needs them together. The root
  `Cargo.toml` is a workspace that references `src/tauri`.
- `docs/rules/` is the SRD source (gitignored), parsed into the database by
  `scripts/parse-srd.mjs`.

## Commands

### Linux / macOS (Makefile)

Run `make` (or `make help`) for the full list.

```
make setup              # copy .env.example → .env, npm install, enable git hooks (run first)
make dev                # Vite dev server only (port 1420)
make tauri-dev          # Vite + native Tauri desktop window (local)
make docker-dev         # same, inside Docker with X11/Wayland forwarding
make docker-build-linux # Linux desktop distributable via Docker
make docker-build-android  # Android APK/AAB via Docker
```

Docker named volumes cache `node_modules`, the Cargo registry, and `target/`
between runs. `make docker-clean` wipes them and forces a full reinstall.

### Windows (PowerShell)

`dev.ps1` mirrors the Makefile:

```powershell
.\dev.ps1 setup       # copy .env.example → .env, npm install, enable git hooks (run first)
.\dev.ps1 dev         # Vite dev server only (port 1420)
.\dev.ps1 tauri-dev   # Vite + native Tauri desktop window
.\dev.ps1 build       # type-check and build frontend
.\dev.ps1 clean       # remove dist/ and src\tauri\target\
.\dev.ps1 db-push     # deploy migrations to PRODUCTION Supabase (developer only)
```

If PowerShell blocks the script, run once:
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

### Quality and tests

| Command                       | What it does                                                                                       |
| ----------------------------- | -------------------------------------------------------------------------------------------------- |
| `npm test`                    | Vitest unit + component tests                                                                      |
| `npm run test:db`             | Vitest database tests (local stack)                                                                |
| `npm run e2e:up` / `e2e:down` | Start / stop the local Supabase stack, reset and seed it                                           |
| `npm run e2e`                 | Playwright specs against the local stack                                                           |
| `npm run verify:responsive`   | Screenshot every route at phone, tablet and desktop sizes                                          |
| `npm run verify:android`      | Same on an Android emulator (see below)                                                            |
| `npm run lint`                | ESLint; warning cap in `package.json`, mirrored in `docs/quality-baseline.json`, only ever lowered |
| `npm run dup`                 | jscpd duplication check on `src/frontend`                                                          |
| `npm run knip:strict`         | Unused files and dependencies                                                                      |
| `npm run types:coverage`      | Type coverage at 99.7% or more                                                                     |
| `npm run quality`             | lint, `npm test`, `tsc` (app + e2e), knip, type coverage, dup                                      |
| `npm run ruleset:import`      | Regenerate SRD-derived ruleset content from `docs/rules/` (see `docs/references/ruleset.md`)       |
| `npm run ruleset:sync`        | Write the migration that loads `content/rulesets` into `ruleset_content`                           |
| `npm run ruleset:effects-doc` | Regenerate `docs/references/choice-effects.md` (where each option's effects apply)                 |

### Testing the Android UI

`npm run verify:android` checks every top-level route, upright and sideways,
on an Android emulator, in its Chrome (the engine the Android WebView uses),
signed in as the seeded test users. It needs the local stack
(`npm run e2e:up`) and an Android SDK with an AVD. It boots the first AVD (or
`-- --avd <name>`) if no device is connected, builds the app as the Android
shell lays it out (`VITE_PREVIEW_SHELL=android`: no desktop title bar), serves
it on :1422, and uses `adb reverse` so the phone reaches the app and local
Supabase. It fails on horizontal page scroll, tap areas under 44px, missing
touch styles, or native-looking checkboxes. Screenshots go to
`artifacts/android/portrait` and `/landscape`.

It tests the web UI, not the installed app: the launcher icon and anything
Tauri does natively still need a real APK (`npm run tauri:android:init`, then
`npm run tauri:android:dev`).

## Production data

- `.env` holds the **production** Supabase URL and keys. `.env.e2e` holds the
  local stack's.
- `scripts/assert-not-production.mjs` (`npm run guard`) refuses any target
  that isn't loopback or an explicitly declared ephemeral branch, matches the
  `.env` project ref, or carries the production service-role key. `db:reset`
  runs it first; anything new that writes to a database must too.
- Test databases carry a `_cos_test_marker` table, created only by
  `supabase db reset`.
- The Supabase MCP server in `.mcp.json` is connected to production.
- `dev.ps1 db-push` is the only sanctioned way to migrate production, and only
  the developer runs it.
