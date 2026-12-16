# 0066 — Polymorph needs the DM; a disguise is marked, not hidden

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [Wild Forms add-on](../plans/wild-forms-addon.md)

## Context

R7 adds Polymorph (another creature's stats) and disguises (looks only).
Polymorph changes another player's character, so someone must agree
(decision [0053](0053-transformation-state.md)). Demo 4b asked who, and
what other players see of a disguise.

## Options

- **Polymorph:** the DM approves each cast; the target's player accepts;
  only the DM applies it.
- **Disguise:** others see the disguise; or the real name, marked.

## Decision

Chosen by the developer:

- **Polymorph:** the caster asks and **the DM approves** in Requests, as
  for an ultimate form; then the form applies with Temporary Hit Points
  equal to the Beast's HP. The Beast's CR is at most the target's level.
- **Disguise:** everyone sees the **real name, marked** "Disguised as …",
  with the disguise's picture. Numbers never change.

## Consequences

Polymorph reuses the approval engine (decision 0060). A disguise needs no
approval: the player or DM sets and drops it.
