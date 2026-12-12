# 0016 — Any pick can be changed from the sheet

- **Status:** Accepted
- **Date:** 2026-12-12
- **Plan:** [feature-choices](../plans/feature-choices.md)

## Context

Until now the sheet only filled picks nobody had made. Changing a pick went
through Rebuild (decision 0011).

## Options

- **Only where 2024 allows a swap:** matches the rules, but means a rule
  table for every swap.
- **Any pick, any time:** one simple rule. The table and the DM decide
  what's fair.
- **Unmade picks only:** the smallest change, but players can't fix a
  mistake.

## Decision

Any pick the build holds can be changed from its feature row. Saving a
change works out what the build gives before and after:

- Grants only the old pick gave are removed from the sheet: skills,
  expertise, proficiencies, languages, resistances, spells, feature rows,
  resources, and a picked feat with everything it gave. Grants that another
  build source still gives stay.
- Ability scores change by the difference in build bonuses, still capped at
  20 (30 for Epic Boons). A score never drops below 1.
- Max HP and current HP change by the difference in Constitution modifier
  and per-level HP, times the character's level. Current HP never drops
  below 0.
- Senses and speeds are recomputed from the new build, and only lowered when
  the old pick was what raised them.

Rows the player added by hand (source "custom") are never removed.

## Consequences

- The sync gains a removal plan next to its add plan.
- If a score was capped when the old pick applied, reversing that pick can
  lower the score more than the cap let it rise. This is rare, and the
  preview (R4) shows the result before saving.
- Rebuild stays the way to change class, species or background.
