# 0060 — Evolution runs on campaign mechanics; approving a request applies the form

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [wild-forms-addon](../plans/wild-forms-addon.md)

## Context

R5 gives each character an Evolution meter, 0–10, filled by encounters
and the DM, and lets the DM unlock an ultimate form when it's full. Each
use needs the DM's approval and empties the meter (decision 0037, demo 3).
Decision 0036 says values change only through the ability-use functions.
Stage 1's engine has no "needs a full meter" check, no "encounter ended"
event, and an approved request can't say which form was asked for.

## Options

- **Add-on SQL**: a Wild Forms function that checks, empties and
  transforms. Quick, but the engine learns nothing and Polymorph (3d)
  would need its own.
- **Generic engine additions**: the same behaviour as mechanics data any
  campaign or add-on can use.

## Decision

Generic engine additions, in one migration:

- **Keys:** `campaign_meters.addon_key` and `campaign_abilities.addon_key`
  keep the bundle's `key`, so an add-on finds its own rows.
- **A required value:** `campaign_abilities.requires_meter_id` and
  `requires_value`. `use_ability` refuses below it, and so does
  `answer_ability_request` at approval, as the value may have changed.
- **Transforming abilities:** `campaign_abilities.transforms`. Such an
  ability takes `details` `{ "transformation": { "kind", "form" } }`
  (`kind` `ultimate` or `polymorph`), stored on the request
  (`ability_requests.details`). Applying the ability (directly, or on
  approval) sets the character's `transformation` in the same transaction
  as its cost and triggers. Core's generic ability list hides transforming
  abilities; their add-on draws the button.
- **An encounter event:** trigger `event_kind` `encounter_ended`, fired
  for each character in an encounter that goes from active to completed,
  with an optional `event_condition` `wild_shape` (only a character still
  in Wild Shape). The developer chose this reading of "a shape-shift that
  lasts a whole encounter": in Wild Shape when it ends, whenever they
  shifted. The DM can edit or turn it off on the Mechanics page.

Wild Forms' bundle:

| Row     | What                                                                              |
| ------- | --------------------------------------------------------------------------------- |
| Meter   | `evolution`: Evolution, character, 0–10, gold                                     |
| Ability | `ultimate`: Ultimate form, approval, Bonus Action, needs Evolution 10, transforms |
| Trigger | `encounter_ended` while in Wild Shape → Evolution +1                              |
| Trigger | `ultimate` used → Evolution to its minimum                                        |

**Unlocks** are the add-on's character data, `unlocked: string[]` of preset
ids, set by the DM from the sheet's Wild Forms panel. They stay unlocked
after use. A player who edits their own data only gains a button; every
use still goes through the DM's approval, which is the real gate.

## Consequences

Polymorph (3d) reuses transforming abilities. The bundle installs once
(stage 2), so a campaign that switched Wild Forms on before 3c ships
gets no Evolution rows; 3b and 3c ship in the same release, and none has.
Approving with a meter below the requirement is refused, not clamped.
