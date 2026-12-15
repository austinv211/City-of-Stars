# 0026 — Campaign mechanics: meters, abilities and simple triggers

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

The Void is hard-coded. DMs need to build their own party meters,
character meters and abilities, say how they affect each other, who may
change them and how they work in encounters.

## Options

- **Links between meters:** simple triggers picked from menus, or
  formulas the DM writes. Formulas are more flexible but harder to build,
  explain and test.
- **Who changes values:** players manage their own meters, or only the DM.
- **Abilities in encounters:** always free, or a slot the DM sets.

## Decision

- Meters (party or character) and abilities are campaign data.
- Links are **triggers**: when an ability is used, a meter reaches a
  value, or a short or long rest happens, add or subtract a fixed amount
  or dice, reset, or notify the DM. No formulas.
- **Only the DM** changes values and edits mechanics, enforced by RLS.
  Players see theirs and **request** an ability; the DM approves or
  declines, and approval applies the cost and triggers.
- Each ability has an encounter slot set by the DM: Action, Bonus Action,
  Reaction, Free or none. An approved use spends it.
- The DM turns each meter and ability on or off live.

## Consequences

- Players lose the ability they have today to change their own Will of
  the Void; they ask instead.
- A request table and realtime channel are needed.
- Add-ons (stage 2) reuse this format for their mechanics.
