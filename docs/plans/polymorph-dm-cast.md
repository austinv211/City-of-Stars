# Polymorph the DM casts

- **Branch:** `feature/polymorph-dm-cast` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** [0092](../decisions/0092-polymorph-the-dm-casts.md)

## User story

As a DM, I want to polymorph a player's character when an enemy casts the
spell, with the player rolling their Wisdom save, so that the spell works
the way it does at the table. As a player who knows Polymorph, I want to
cast it from my own sheet, on myself or an ally, with the DM's approval.

## Requirements

- **R1** — On a character's sheet, the DM sees "An enemy casts Polymorph"
  and not "Cast Polymorph". The DM picks a Beast (CR at most the
  character's level) and a DC, and the player is asked for a Wisdom saving
  throw.
- **R2** — On a failed save the character becomes the Beast, with
  Temporary Hit Points equal to its HP, applied by the database with the
  answer. On a success nothing changes.
- **R3** — No one's spell slot or concentration is spent by the DM's cast.
- **R4** — The DM's form ends when its Temporary Hit Points reach 0, when
  the DM returns the character to normal, or on a Long Rest; its
  Temporary Hit Points go with it.
- **R5** — In the encounter, the DM can do the same from a character's
  quick view.
- **R6** — A player whose character knows Polymorph still casts it from
  their own sheet, on themselves or an ally, with the DM's approval and no
  save, as decision 0069 describes.

## In scope

- A roll request's fail effect that sets a Polymorph form.
- The DM's dialog on the sheet and in the encounter quick view.
- The player's sheet keeps its own Cast Polymorph.

## Out of scope

- The spell's 1-hour duration in game time.
- Polymorphing monsters or NPCs (the DM does that by hand).
- A save for a willing ally.

## Constraints

- One migration, proven locally before it reaches production.
- The fail effect is checked by the database: a client can't send a form
  that isn't a Polymorph, or HP out of range.

## Open questions

All answered by the developer (decision 0092).

## Test plan

| Req    | Test                                                                                                                             | Layer     |
| ------ | -------------------------------------------------------------------------------------------------------------------------------- | --------- |
| R1, R6 | the DM sees only the enemy button; a player who knows the spell sees Cast Polymorph                                              | component |
| R1     | the dialog sends a Wisdom save with the DC and the form as its fail effect                                                       | component |
| R2, R3 | a failed answer sets the form and Temporary HP, spends no slot or concentration; a pass changes nothing; a bad effect is refused | db        |
| R4     | returning to normal, or the form's end, takes its Temporary HP                                                                   | db        |
| R5     | the quick view shows the button to the DM only                                                                                   | component |
| R1, R2 | the DM casts, the player fails in the pop-up and becomes the Beast                                                               | e2e       |

## Manual testing

1. On the Android app, as a player, have the DM polymorph you from the
   encounter: the pop-up asks for the save; fail it with table dice; the
   portrait and sheet show the Beast.
