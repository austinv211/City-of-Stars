# 0012 — No outside rules lookups

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [ruleset-2024-data](../plans/ruleset-2024-data.md)

## Context

Weapon, item, spell, language and monster searches called dnd5eapi.co,
which serves the 2014 rules. Some 2024 stats differ (Trident d8, not d6),
the app depended on an outside site, and the rest of the app reads 2024
content from `ruleset_content`.

## Options

- **Keep the API for search only** — least work; still 2014 and online-only.
- **Separate SRD tables** — like `srd_armor`; a second pipeline.
- **Extend the ruleset content** — one pipeline, one source of truth.

## Decision

Every lookup reads `ruleset_content`. The SRD importer generates weapon
stats and new `armor`, `gear` and `monster` kinds from `docs/rules/`.
`dnd5eApi.ts`'s outside client is deleted; its database helpers stay.
`srd_armor` is no longer read.

## Consequences

No outside requests; content changes reach players through the content
migration. The DM's monster list is the SRD's, not the 2014 API's.
