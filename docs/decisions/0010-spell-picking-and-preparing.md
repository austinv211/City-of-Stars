# 0010 — Spell picking and preparing

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [character-creator](../plans/character-creator.md)

## Context

Screenshots of the creator and level-up showed three problems with spell
choices (R2, R4):

- Each spell option printed its whole description, so picking six
  spellbook spells on a phone meant scrolling past dozens of paragraphs.
- Descriptions are Markdown, and the plain-text hints showed `**` and `_`.
- A Wizard picks spellbook spells but never which of them to prepare, so a
  new Wizard starts with none of the four prepared.

## Options

- **Prepare on the sheet only.** No engine change, but the creator and
  level-up never ask, and a new Wizard is wrong until the player finds the
  toggle.
- **A UI-only "prepare" step.** Not stored in the build, so level-up can't
  tell which spells were prepared, and the sheet prompt can't ask about it.
- **A rules choice.** The class says how many spells it prepares at each
  level; that's a choice over the spellbook, like any other.

## Decision

- A new choice type, `prepared-spell`, with `from: { picked: "<choice id
prefix>" }`. Its options are the spells this source's choices with that id
  prefix picked (for the Wizard: `spells-*`, the spellbook). Picks are
  prepared; one spell can't be prepared twice across `prepare-*` choices.
- Spellbook classes get `prepare-<level>` choices from the class table's
  Prepared Spells column, after the spellbook choice for that level.
- A level-up marks held spells the new level prepares (`SyncPlan.prepare`).
  Creating a character prepares new rows directly. "Apply missing grants"
  never re-prepares held spells, so the player's own toggles stand.
- Characters made before builds infer `prepared-spell` picks from the spells
  their sheet has prepared.
- Spell choices (`spell`, `prepared-spell`) use their own picker: compact
  rows with level, school, casting time, range, damage, and Concentration
  and Ritual badges; a tray of picked spells; level filters and search; the
  description on request, rendered as Markdown. Options carry these facts
  as `ChoiceOption.spell`.
- Other pickers' hints are plain text, clamped to two lines.

## Consequences

- Prepared picks in the build record the first preparation. Players still
  swap prepared spells on the sheet after a Long Rest, and the build doesn't
  track that.
- Other prepared casters (Cleric, Druid…) are unchanged: their prepared
  spells are picked directly from the class list.
