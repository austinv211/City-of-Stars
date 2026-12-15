# 0030 — Add-ons are first-party modules built on campaign mechanics

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [addons-base](../plans/addons-base.md)

## Context

Add-ons bring homebrew rules, UI and flows to a campaign, switched on by
the DM. They need to survive app updates without constant upkeep. The app
is a Tauri client that talks straight to Supabase, with no backend.

## Options

- **Data-only (JSON):** safe and moddable, but can't express frenzy
  checks, transformation scenes or custom flows.
- **First-party code plus data:** TypeScript modules shipped with the app
  behind a typed contract; data says what's on per campaign.
- **Runtime-loaded plugins:** opens modding now, but needs sandboxing,
  versioning and review; a large security surface in a Tauri app.
- **Relation to campaign mechanics:** a separate system, or a bundle of
  mechanics plus code.

## Decision

First-party modules in `src/frontend/addons/<id>/`, each exporting one
object that meets the versioned `AddOn` contract: mechanics it brings (the
stage 1 format), components for named slots, typed hooks, and a settings
schema. Core code reaches add-ons only through the registry, enforced by
lint; add-ons import only the public SDK. A campaign row records which
add-ons are on, their settings and data.

## Consequences

- A new add-on needs an app release; no third-party add-ons yet. The
  contract is the seam for that later.
- Meters and abilities are built once and shared by DM mechanics and
  add-ons.
