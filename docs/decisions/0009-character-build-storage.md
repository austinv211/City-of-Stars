# 0009 — Where a character's build is stored

- **Status:** Accepted
- **Date:** 2026-12-10
- **Plan:** [character-creator](../plans/character-creator.md)

## Context

Decision 0006 has the sheet rerun the engine on a character's stored
selection and decisions. They need a home, and the app has to tell a
character built by the engine from a legacy one.

## Options

- **A `character_choices` table**, one row per decision: its own RLS,
  realtime and audit setup, and every read is a join.
- **A `build jsonb` column on `characters`**: inherits the table's RLS,
  realtime, locking and audit log, and is read with the character.

## Decision

- `characters.build jsonb`, nullable. Its shape is
  `{ ruleset, selection, decisions }`, parsed by the zod schema `Build`
  (`src/frontend/lib/ruleset/build.ts`).
- `null` means a legacy character. The sheet then derives a best-effort
  selection from the stored class, species, background, subclass and level,
  and offers the pending choices (decision 0006).
- The engine's output is still written to the existing columns and child
  tables (proficiencies, features, spells, attacks), so every other screen
  keeps working unchanged. `build` is the source the sheet rebuilds from.
- `ruleset_content` is readable by any signed-in user and writable only by
  migrations.

## Consequences

- No new policies to get wrong; a character's build moves with it.
- Writing a decision is one update of the character row.
