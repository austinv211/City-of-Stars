# 0078 — An ability can heal its user

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Crimson Thirst add-on](../plans/crimson-thirst-addon.md)

## Context

R8: a vampire heals by raising Hunger by 1, regaining one Hit Die + CON
modifier in HP. Abilities could only change meters.

## Decision

- `campaign_abilities` gains `heals boolean default false`. Such an ability
  takes details `{ "heal": n }`, n from 1 to 999, and applying it sets the
  user's `hp_current` to `least(hp_max, hp_current + n)` in the same
  transaction as its cost.
- The client rolls the amount (the character's Hit Die + CON modifier, at
  least 1) and shows it. The owner can already set their own HP, so the
  server checks only the range.
- The Hit Die is rolled, not spent: a vampire's rests restore none.

## Consequences

Costs are clamped at the meter's maximum, but a healing ability whose cost
would pass it is refused, so a vampire at Hunger 5 can't heal (they must
feed first).
