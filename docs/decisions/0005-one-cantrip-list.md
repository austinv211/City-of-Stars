# 0005 — One cantrip list

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [character-creator](../plans/character-creator.md)

## Context

Cantrips can be added in two places: the Attacks panel's "Damage Cantrips"
tab and the Spells list. Many cantrips are both utility and damage, so
players don't know where to put them.

## Decision

- Cantrips live only in the Spells list.
- Attacks shows a read-only, derived row for every known cantrip that makes
  a spell attack or forces a save and has damage dice. The row's attack
  bonus or save DC and its damage (including cantrip scaling at levels 5,
  11 and 17) come from the character.
- The "Damage Cantrips" tab and its search are removed.
- Existing attack rows with `is_spell = true` that duplicate a known
  cantrip are hidden in favour of the derived row; they aren't deleted.

## Consequences

- One place to add a cantrip; damage ones are rollable automatically.
- Custom spell attacks the player typed by hand stay as they are.
