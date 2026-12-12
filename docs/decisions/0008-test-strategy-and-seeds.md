# 0008 — Test strategy and seeds

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [character-creator](../plans/character-creator.md)

## Context

"Every combination" is about 1,900 level-1 builds (species × background ×
class), times 20 levels and every subclass. Running that through the
browser isn't feasible. The developer allowed reading production backups
for e2e seeds.

## Decision

- **Exhaustive coverage is in unit tests** on the pure engine: every
  combination at level 1, and every class/subclass at levels 1–20. They
  assert no missing or unpickable choice, and they check counts against the
  class tables.
- **E2E covers representative flows**: one build per tricky mechanic
  (lineage, ancestry, Skillful/Versatile, expertise, mastery, fighting
  style, Magic Initiate, subclass at 3, a feat at 4), plus the legacy-prompt
  flow.
- **Seeds from production** come from a read-only query, done once, then
  anonymized before commit. Species, class, background, level and stored
  choices are kept. Names, backstory, notes, portraits, art and owner ids
  are replaced with fixtures, and campaign ids are remapped to the seeded
  test campaign. The extraction script lives in `scripts/` and runs through
  `npm run guard` for its write side (local only).

## Consequences

- Fast, thorough rules coverage. E2E stays focused on UI flows.
- Seeds include real "broken legacy" characters, which test decision 0006.
