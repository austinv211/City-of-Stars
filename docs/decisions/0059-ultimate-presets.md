# 0059 — Ultimate forms: three SRD presets, a gold crest and a gold burst

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [wild-forms-addon](../plans/wild-forms-addon.md)

## Context

R6 asks for ultimate forms that stay within D&D, chosen in a concept demo
(demo 3, boards 3a and 3b). The demo proposed six SRD-based candidates
and an art direction.

## Options

- **Young dragon, giant spider hybrid, owlbear**: a flier with a breath
  weapon, a hybrid that keeps the character, and a brute on the ground.
- **Griffon** or **eagle wings**: a second flier, overlapping the dragon.
- **Earth elemental**: the strongest, only from level 10.

## Decision

Chosen by the developer from demo 3:

| Preset       | Kind      | Stat block                                                                      |
| ------------ | --------- | ------------------------------------------------------------------------------- |
| Young dragon | Full form | `green-dragon-wyrmling` (CR 2); `young-green-dragon` (CR 8) from Druid level 11 |
| Giant spider | Hybrid    | `giant-spider` (CR 1): its climb speed, Spider Climb, Web Walker, Bite, Web     |
| Owlbear      | Full form | `owlbear` (CR 3)                                                                |

- The stat blocks come from the ruleset; nothing is copied into the
  add-on. A full form's key is resolved when it's asked for, so a level 11
  Druid asks for the young dragon.
- **Look:** a full form wears a gold crest (a double ring with three
  sparks) around an emblem from the app's icon set: flame for the dragon,
  owl for the owlbear. A hybrid keeps the character's portrait, ringed in
  the creature's colour, with its sigil (spider) in a gold badge. A
  player's own picture for an ultimate form sits inside the crest.
- **Scene:** the leaf burst of decision 0056, with gold leaves mixed in
  and a gold ring that flares once; 1.4 s, still skippable and a plain
  fade with reduced motion.

## Consequences

No dragon icon exists in lucide or Lucide Lab, so the dragon is a flame
emblem until a player sets a picture. More presets are data: a key, a
kind and an emblem.
