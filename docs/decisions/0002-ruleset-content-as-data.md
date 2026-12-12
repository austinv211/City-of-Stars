# 0002 — Ruleset content as data

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [character-creator](../plans/character-creator.md)

## Context

Rules content is spread across hardcoded TypeScript constants
(`dnd2024.constants.ts`, `speciesTraits.ts`) and `srd_*` tables parsed from
the SRD. The SRD has only 4 of the 16 backgrounds, so most backgrounds
grant nothing. There's no single shape for "what an option gives you", and
no way to add another ruleset without new code.

## Options

- **DB only**: author content in Supabase. No review trail, and no sources
  in git.
- **Repo JSON → DB**: typed files in git, validated, loaded by one loader.

## Decision

- Content lives in `content/rulesets/<ruleset>/<kind>/*.json`, e.g.
  `content/rulesets/dnd-2024/backgrounds/acolyte.json`. Kinds: `species`,
  `backgrounds`, `feats`, `classes`, `subclasses`, `spells`, plus shared
  lookups (`tools`, `languages`, `weapons`).
- One schema (zod, `src/frontend/lib/ruleset/schema.ts`) defines every kind.
  It's used both to validate the files in tests and to parse rows read from
  the database at runtime.
- `scripts/sync-ruleset.mjs` validates the files and writes an idempotent
  SQL migration that upserts them into one table,
  `ruleset_content(ruleset, kind, key, data jsonb, source jsonb)`. It's
  applied like any other migration (local `db:reset` first, then
  `dev.ps1 db-push` by the developer).
- The `srd_*` tables stay for lookups such as rule text and search. Character
  building reads `ruleset_content` only.
- A future ruleset is a new folder with the same kinds. The engine
  (decision 0003) doesn't change.

## Consequences

- Content changes are reviewable diffs with sources.
- The hardcoded `CLASSES`, `BACKGROUNDS`, `SPECIES_DATA` and
  `SPECIES_TRAITS` are replaced by content reads. Their exports go away once
  callers move.
- A content change needs a new migration (generated, never hand-edited).
