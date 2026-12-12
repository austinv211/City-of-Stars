# 0007 — Full PHB 2024 player-option coverage

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [character-creator](../plans/character-creator.md)

## Context

The SRD 5.2.1 has 4 backgrounds, 9 species, 4 origin feats, 1 subclass per
class and part of the spell list. The app's pickers already list all 16
backgrounds, 10 species and 4 subclasses per class, so most picks have no
data behind them.

## Decision

Encode everything a player can pick in the 2024 PHB, in one branch:

- 16 backgrounds, 10 species (adding Aasimar), all origin, general,
  fighting style and epic boon feats.
- 12 classes with every level 1–20 grant and choice, and all 48 subclasses
  with their features and choices.
- The full PHB spell list for the classes, with class lists.

## Consequences

- This is the largest part of the work. It's split into content commits by
  kind, each with its tests.
- Pickers only show options that have content, so nothing in the UI is ever
  empty behind the scenes.
