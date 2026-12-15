# 0038 — Vampire rules: frenzy, feeding, siring and healing

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [vampire-addon](../plans/vampire-addon.md)

## Context

The Vampire add-on is homebrew, and the draft left the numbers open.

## Decision

- **Frenzy check:** at Hunger 5, a DC 15 Wisdom saving throw at the start
  of each of the vampire's turns in an encounter, or when the DM calls for
  one. On a failure the vampire frenzies until they feed or the DM ends
  it.
- **Feeding**, by the victim's size: Tiny or Small, light feed only, 1
  Hunger; Medium, up to 2; Large or bigger, up to 3. A light feed removes 1
  Hunger and gives the victim 1 Exhaustion level. A deep feed removes the
  rest and drops the victim to 0 HP (dying, not dead).
- **Stopping:** before a light feed becomes deep, a Wisdom saving throw
  against DC 10 + Hunger; disadvantage below half HP; impossible in
  frenzy.
- **Siring:** while a victim is at 0 HP from a deep feed, the vampire can
  give them their blood. If the victim then dies, they rise as a vampire:
  a player character is turned (decision 0033); for anyone else the DM is
  told.
- **Healing:** each use raises Hunger by 1 and heals one of the
  character's Hit Dice + CON modifier. Rests restore no HP and no Hit
  Dice for a vampire; spell slots and features still reset.
- **Who acts:** the player starts feeding, siring and healing; feeding and
  siring need the DM's approval, since another creature is involved
  (decision 0036).

## Consequences

The encounter screen needs a victim picker and prompts for three saving
throws. A turned player character keeps their sheet and gains the add-on
UI.
