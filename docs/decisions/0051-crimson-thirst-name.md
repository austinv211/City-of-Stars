# 0051 — The vampire add-on is called Crimson Thirst

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [crimson-thirst-addon](../plans/crimson-thirst-addon.md)

## Context

Stage 4's add-on was planned under the working name "Vampire". In the
gallery it sits next to Wild Forms. The developer asked for a better name.

## Options

- **Crimson Thirst:** two words like Wild Forms, and names the core loop of
  Hunger and feeding.
- **Bloodbound:** one word, hints at the turning ritual (decision
  [0033](0033-becoming-a-vampire.md)).
- **The Long Night:** atmospheric, but says less about what it does.
- **Blood & Hunger:** plain and literal.

## Decision

The add-on is **Crimson Thirst**, with the id `crimson-thirst`, the module
`src/frontend/addons/crimson-thirst/` and the branch
`feature/crimson-thirst-addon`. Its gallery tagline is "Hunger, frenzy and
the price of blood."

Inside the add-on's rules and UI, the creature is still a **vampire**: a
character "becomes a vampire", and the sheet shows Hunger and Frenzy as
before. Earlier decisions (0025, 0033, 0038) keep their wording; read
"the Vampire add-on" there as Crimson Thirst.

## Consequences

- The plan file is now `docs/plans/crimson-thirst-addon.md`.
- Stage 2's coming-soon card and the notices text use the new name.
