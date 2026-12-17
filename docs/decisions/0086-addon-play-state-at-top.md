# 0086 — Add-on play state goes at the top of the sheet

- **Status:** Accepted; placement superseded by [0090](0090-addon-panels-above-skills.md)
- **Date:** 2026-12-16
- **Plan:** [Sheet and add-on polish](../plans/sheet-addon-polish.md)

## Context

Add-on panels render in `sheetPanel`, after Personality at the bottom of
the sheet. A vampire's Hunger and a Druid's Ultimate forms are what a
player looks at during play, so they were the hardest things to find.

## Options

- **Play state at the top, setup at the bottom** (the developer's pick).
- **Every add-on panel at the top.** Form art and the rest scene picker are
  set once; they would push the stats down.
- **Add-ons and the campaign's meters at the top.**

## Decision

- A new optional slot, `sheetTop` (same props as `sheetPanel`), renders in
  `CharacterSheet` after the Choices prompt and before the vitals.
  `CONTRACT_VERSION` stays 1.
- Crimson Thirst's Vampire panel moves from `sheetPanel` to `sheetTop`.
- Wild Forms puts Ultimate forms in `sheetTop`; Polymorph, Disguise, Form
  art and the rest scene stay in `sheetPanel`.
- `useCharacterAddOnData` shares one copy of a character's add-on data
  between every component that reads it, so a save in one slot updates the
  other and never overwrites it with a stale copy.

## Consequences

An add-on's sheet UI can now be in two places; both read the same data.
