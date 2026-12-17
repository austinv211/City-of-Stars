# 0092 — Polymorph the DM casts is a save whose failure sets the form

- **Status:** Accepted
- **Date:** 2026-12-17
- **Plan:** [Polymorph the DM casts](../plans/polymorph-dm-cast.md)

## Context

Decision [0069](0069-polymorph-engine.md) lets the DM cast Polymorph from
any sheet as that character, spending their slot and concentration. The
developer wants the DM's Polymorph to be what an enemy casts on a player:
the player saves, and the form applies on a failure. Decision
[0081](0081-frenzy-engine.md) already lets a roll request carry what
a failure does, applied by the database with the answer.

## Decision

Chosen by the developer:

- **The DM's button** on a character's sheet is "An enemy casts
  Polymorph", and only that: the DM no longer casts as the character.
  It's also in the encounter, in the character's quick view.
- **The player saves**: the DM picks the Beast (CR at most the target's
  level) and a DC; the player gets a Wisdom saving throw request, answered
  in the roll pop-up (decision 0091).
- **It ends** when its Temporary Hit Points reach 0, when the DM returns
  the character to normal, or on a Long Rest. No caster's concentration is
  linked.
- **A player's own cast** stays as 0069 says, with DM approval and no save
  for an ally, who is taken as willing.

Engine, decided by the agent:

- **A fail effect can be a form**: `on_fail` may be
  `{ "transformation": { "kind": "polymorph", "form", "hp" } }`, besides
  0081's meter. `request_roll` checks the kind, the form's length and HP
  1–999. On a failed answer `answer_roll_request` sets the target's
  transformation (no `caster`, `by` the DM who asked) and Temporary HP.
- **Any Polymorph that ends takes its Temporary HP**, with or without a
  caster (0069 only did this for a form with a caster).

## Consequences

One migration replaces `request_roll`, `answer_roll_request` and
`end_cast_form`. A request's form is only applied while the character
exists; it ignores Wild Forms being switched off later, as the DM chose to
send it.
