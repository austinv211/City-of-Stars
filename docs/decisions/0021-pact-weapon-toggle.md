# 0021 — The pact weapon is a switch on one inventory weapon

- **Status:** Accepted
- **Date:** 2026-12-12
- **Plan:** [choices-follow-ups](../plans/choices-follow-ups.md)

## Context

Pact of the Blade, Lifedrinker and Thirsting Blade change one weapon, which
the app can't infer.

## Options

- **Toggle on a weapon** — exact; one column.
- **Notes on every melee row** — no schema change, but noisy and wrong for most rows.

## Decision

`character_inventory.is_pact_weapon` (boolean, default false). A Warlock
with Pact of the Blade sees a "Pact weapon" switch on melee weapons; setting
it clears it on the others. That row is proficient, uses CHA for attack and
damage when higher, and carries the damage-type, Lifedrinker and Thirsting
Blade notes.

## Consequences

One column and a migration. Losing Pact of the Blade leaves the flag set but
ignored.
