# 0069 — Polymorph: a targeted, slotted, concentration ability

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [Wild Forms add-on](../plans/wild-forms-addon.md)

## Context

R7 adds Polymorph. Decision [0066](0066-polymorph-and-disguise.md) has the
DM approve each cast, and decision [0060](0060-evolution-on-mechanics.md)
said Polymorph would reuse transforming abilities. Those change the user's
own character, take no slot and know nothing of concentration. The
developer answered the open questions after demo 4.

## Decision

Chosen by the developer:

- **Who casts:** a "Cast Polymorph" button only on sheets of characters
  with Polymorph in their spells. The DM can cast it from any sheet.
- **Targets:** any character in the campaign, the caster included.
  Monsters and NPCs stay with the DM, by hand.
- **On approval**, in one transaction: spend the caster's lowest free slot
  of level 4 or higher (refused if none); mark the caster concentrating on
  Polymorph; set the target's transformation to the Beast, with the
  caster's id; give the target Temporary Hit Points equal to the Beast's HP.
- **It ends** when those Temporary Hit Points reach 0, when the caster
  stops concentrating (or concentrates on something else), on a Long
  Rest, or by Return to normal. When it ends, its Temporary Hit Points
  go, and the caster's concentration on Polymorph ends.
- **Stats:** the Beast's stat block replaces all six ability scores, AC,
  speeds and size; the target can't cast spells.

Engine additions, generic like 0060's:

| Column                                | Meaning                                                             |
| ------------------------------------- | ------------------------------------------------------------------- |
| `campaign_abilities.targets_others`   | Details may name a `target` character in the campaign               |
| `campaign_abilities.spell_slot`       | Spends one of the user's slots of at least this level               |
| `campaign_abilities.concentration`    | The user concentrates on the ability; ending it ends its transformation |

Details: `{ "transformation": { "kind": "polymorph", "form", "hp" },
"target" }`. The Beast's CR (at most the target's level) is checked by
the picker; the DM's approval is the gate, as for unlocks.
`sync_addon_bundle` also adds a bundle's abilities that are missing by
key, so campaigns that switched Wild Forms on earlier get Polymorph.

## Consequences

One migration. The DM sees the Beast and its HP in the request before
approving.
