# 0082 — Feeding flow: stop only to stop, size caps the whole feed

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Crimson Thirst add-on](../plans/crimson-thirst-addon.md)

## Context

Demo 3 walked through feeding on a phone (R5–R7) and left five questions:
when the stopping save is rolled, how much a deep feed takes, how the app
learns a sired victim died, where Feed lives, and where a monster's size
comes from, since encounter combatants don't store one.

## Options

- **Stopping save:** A, rolled only when the player chooses to stop; B,
  rolled after every light feed.
- **Deep feed:** the size's limit is the total for the feed; or a deep
  feed empties Hunger.
- **Sired victim's death:** the DM says, and a player character also turns
  on their third failed death save; or the DM always says.
- **Feed button:** on the Vampire panel and in the encounter quick
  reference; or the panel only.
- **Monster size:** stored on combatants from the stat block; or always
  picked by the player.

## Decision

Chosen by the developer, each the recommended option:

- After the light feed the player picks **Drink deep** or **Stop**. Only
  Stop needs the Wisdom save (DC 10 + Hunger, with disadvantage below half
  HP); a failed save means they drink deep. A frenzied vampire has no Stop.
- A feed takes at most the size's limit in total: Tiny or Small 1, Medium
  2, Large or bigger 3, never below Hunger 0. Light takes 1; deep takes
  the rest of the limit.
- The DM marks a sired victim **They died** or **They lived**. A sired
  player character also turns on their third failed death save.
- **Feed** is on the Vampire panel of the sheet and in the encounter quick
  reference; both open the same flow.
- Combatants gain a size, filled from the stat block when the DM adds a
  monster. A combatant without one (older encounters, hand-made NPCs)
  takes the size the player picks, which the DM sees when approving.

## Consequences

One approval covers a whole feed, light and deep; giving blood is a second
approval. Any feed ends a frenzy.
