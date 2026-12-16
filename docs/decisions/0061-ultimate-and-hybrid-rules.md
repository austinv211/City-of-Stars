# 0061 — How ultimate and hybrid forms play

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [wild-forms-addon](../plans/wild-forms-addon.md)

## Context

Demo 3 said ultimate forms follow Wild Shape's rules. Hybrids are new:
the character keeps their own stats and gains a creature's movement and
attacks. The developer chose that hybrids can't cast spells.

## Decision

- **Stored** as `transformation` with `kind` `ultimate` (decision 0053).
  A full form's `form` is a ruleset monster key; a hybrid's is
  `hybrid:<preset>`, e.g. `hybrid:giant-spider`.
- **Full form:** the sheet shows the stat block as in Wild Shape
  (`inForm`, `formAttacks`), read-only, no spellcasting. It gives no
  temporary HP: the form's own power is the reward.
- **Hybrid:** the sheet keeps the character's own numbers, read-only, no
  spellcasting. The add-on's panel lists what the limbs add, worked out
  from the character: the giant spider gives a climb speed equal to the
  walking speed, Spider Climb, Web Walker, a Bite (Wisdom + proficiency
  to hit, 1d8 + Wisdom piercing plus 2d6 poison) and Web (recharge 5–6,
  Dexterity save against 8 + proficiency + Wisdom).
- **Ending:** the same as Wild Shape (Return to normal, a Long Rest,
  Incapacitated or 0 HP); the end trigger covers `ultimate` too. Leaving
  is the player's or the DM's, as for Wild Shape.
- **Turns:** using one is the ability's Bonus Action. Approval may arrive
  off-turn, so it isn't held to the Druid's turn.
- **From Wild Shape:** an ultimate form replaces a Wild Shape form, as any
  new form replaces the old (decision 0053). While in an ultimate form,
  another can't be asked for.

## Consequences

Core learns that `ultimate` behaves like `wild_shape`, and that a form key
may not be a Beast. Hybrid attacks show in the add-on's panel, not the
sheet's attack list, for now.
