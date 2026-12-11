# 0006 — Pending choices on the sheet

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [character-creator](../plans/character-creator.md)

## Context

Existing characters were built with missing grants and unmade choices.
Some are wrong enough that their players will start over; others are
close.

## Decision

- The sheet runs the engine (decision 0003) on the character's stored
  selection and decisions. If `pending` isn't empty, it shows a "Choices to
  make" prompt listing each choice with its source. Picking one stores the
  decision and writes its effects.
- Fixed grants the character is missing (e.g. a background's tool) are
  offered as one "Apply missing grants" action, never applied silently.
- No bulk migration of existing character data.
- Subclass is chosen at level 3 (2024 rules), through level-up or this
  prompt. The creator no longer offers it at level 1. Existing level-1–2
  characters keep any subclass they already have.

## Consequences

- Old characters can be fixed in place; players who prefer to start over
  just do.
- The prompt is the same component the level-up wizard uses for its
  choices.
