# 0090 — Add-on play state sits right above Skills

- **Status:** Accepted
- **Date:** 2026-12-17
- **Plan:** [Sheet and add-on polish](../plans/sheet-addon-polish.md)
- **Supersedes:** the placement in [0086](0086-addon-play-state-at-top.md)

## Context

v0.14.1 put the `sheetTop` slot (the Vampire panel, Ultimate forms) under
the header, above the vitals. The developer found that position odd: the
panels pushed the sheet's own numbers (Hit Points, Ability Scores) down
and sat apart from the rest of the play details.

## Decision

- The slot renders inside the sheet's abilities section, after the Ability
  Scores card and before the Skills card, as the developer asked.
- The slot's name and props are unchanged (`sheetTop`), so no add-on
  changes; only `CharacterSheet` and `SheetAbilities` move it.
- Everything else in 0086 stands (what goes in the slot, shared data).

## Consequences

The panels are still near the top of the play details, between the
character's scores and the skills they modify.
