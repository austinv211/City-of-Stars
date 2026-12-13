# 0020 — Wild Shape forms are a pick, and the sheet transforms

- **Status:** Accepted
- **Date:** 2026-12-12
- **Plan:** [choices-follow-ups](../plans/choices-follow-ups.md)

## Context

Known Beast forms are a real build choice (the SRD audit marked it the one
gap). The developer also wants shape-shifting to change the sheet, not just
list forms.

## Options

- **Pick + stat block** — small; the player reads the block and does the maths.
- **Pick + transform** — the sheet and encounter screen show the form's numbers.

## Decision

Pick + transform. Known forms are a build choice in the Wild Shape row,
filtered from the SRD Beasts by the Beast Shapes table. The current form is
stored as a monster key in `characters.wild_shape` (null when not
shape-shifted). Shape-shifting spends a Wild Shape use and sets Temporary HP
to the Druid level; the sheet's AC, speeds, size, STR/DEX/CON and attacks
come from the form, everything the 2024 rules say the Druid keeps stays.
Returning clears the column.

## Consequences

One nullable column and a migration. The sheet maths reads one more input.
Other shape-changers (Polymorph) can reuse the column later.
