# 0088 — Healing rolls on the sheet go through the dice roller

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Sheet and add-on polish](../plans/sheet-addon-polish.md)

## Context

A vampire's Heal, the sheet's Hit Die button and a Short Rest rolled with
`Math.random`: no dice showed, nothing reached the roll log, and others at
the table never saw it. Every other sheet roll goes through `useDice`.

## Options

- **Add-on and Hit Dice rolls** (the developer's pick).
- **Add-on rolls only.**

## Decision

- One helper, `useHitDiceRoll`, throws N Hit Dice in one roll through the
  dice roller (shown, broadcast and logged as "Hit Dice" or the caller's
  label) and resolves to the HP healed: each die's face + CON, at least 1.
- `rollPool` takes an optional `totalOf(faces)`, so the per-die minimum stays
  exact and the logged total is the HP healed. (Planned as a twin,
  `rollFaces`; one option on the existing call was smaller.)
- Vampire Heal (through the SDK), `HPPanel`'s Hit Die and `useRest`'s
  Short Rest use it.

## Consequences

A Short Rest waits for the dice to land before it saves. Level-up and
ability-score rolls are unchanged.
