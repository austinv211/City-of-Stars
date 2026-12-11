# 0003 — Grants and choices model

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [character-creator](../plans/character-creator.md)

## Context

Species, backgrounds, classes, subclasses and feats all do the same two
things: give you something fixed, or ask you to pick. Today each is handled
ad hoc, or not at all: lineages, Skillful, expertise and mastery have no
picker.

## Decision

- Every content entry has `grants: Grant[]`, and each grant has an optional
  `level` (default 1).
  - **Fixed grant**: `{ type, value }`, where `type` is one of
    `ability`, `skill`, `expertise`, `save`, `tool`, `armor`, `weapon`,
    `language`, `feat`, `spell`, `feature`, `speed`, `size`, `sense`,
    `resistance`, `equipment`, `resource`, `hp`.
  - **Choice**: `{ id, type, count, from }`. `from` is an explicit list or a
    filter (e.g. `{ skills: "any" }`, `{ spells: { list: "wizard", level: 0 } }`,
    `{ feats: { category: "origin" } }`). A choice may hold `options` that
    carry their own grants (e.g. an Elven Lineage option grants spells at
    levels 1, 3 and 5).
- A pure engine, `buildCharacter(selection, decisions, level)` in
  `src/frontend/lib/ruleset/engine.ts`, returns the derived character (all
  proficiencies, features, spells, stats, each with its source) plus
  `pending: Choice[]`. It has no I/O.
- A character's picks are stored in a new table,
  `character_choices(character_id, choice_id, value jsonb, level)`.
  Creation, level-up and the sheet prompt all just add decisions.
- The existing tables (`character_proficiencies`, `character_features`,
  `character_spells`, columns on `characters`) are written from the engine's
  output, so the sheet, the encounter screen and the other readers keep
  working.

## Consequences

- One code path answers "what does this character have, and what's left to
  pick" for creation, level-up and old characters.
- Every rule is testable without a database.
- Writers must go through the engine. Hand edits on the sheet stay possible,
  but they're recorded as `custom` and the engine never overwrites them.
