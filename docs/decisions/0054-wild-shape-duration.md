# 0054 — Wild Shape's duration without a game clock

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [wild-forms-addon](../plans/wild-forms-addon.md)

## Context

2024 Wild Shape lasts up to half the Druid level in hours (rounded down).
The app has no in-game clock, so it can't count those hours.

## Options

- **A: show it, end on events.** No timer; the form ends on the events the
  app can see.
- **B: real-time timer.** Simple, but table time rarely matches game time.
- **C: DM-tracked hours.** Accurate, but needs a campaign clock outside
  this plan.

## Decision

A, chosen by the developer. The sheet shows "Lasts up to N hours". The
form ends:

- when the player (or the DM) ends it; in an encounter, ending it spends
  the Bonus Action, as the rules say;
- when the character shape-shifts again;
- on a long rest;
- when the character has the Incapacitated condition, or a condition that
  includes it (Paralyzed, Petrified, Stunned, Unconscious), or drops to
  0 HP. A database trigger does this, so it happens whichever screen
  changed the character.

## Consequences

A form can outlast its hours if no one ends it; the shown limit is the
reminder. A campaign clock can replace this later with a new decision.
