# 0098 — Turn-start saves come from the database, as triggers

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** [Frenzy save from the database](../plans/frenzy-save-from-database.md)
- **Supersedes:** the turn-start part of 0081 for Crimson Thirst

## Context

#57: the frenzy save went out from the DM's encounter screen
(`onTurnStartDM`), so with no DM screen open no save was sent.

## Decision

Taken while the developer was away, as the issue proposed ("start the save
from the database when the turn advances"), built on the trigger system
rather than as Crimson Thirst code in the database:

- **Event `turn_started`.** An `after update` trigger on `encounters` fires
  it when an active encounter's combatant or round changes, for the
  combatant's character. `event_meter` and `event_value` mean "while that
  meter is at least this", and the meter must apply to the character.
- **Effect `request_save`.** New columns `save_ability` and `save_dc`; the
  target meter is set to `amount` on a fail, through the roll request's
  existing `on_fail`. Skipped when the target is already at `amount`. The
  request is created as the campaign's DM.
- **Key.** `<addon_key or trigger id>:<encounter>:<round>:<combatant>`.
  Crimson Thirst's trigger key is `frenzy`, matching what v0.17.x DM
  screens send, so mixed versions ask once.
- **Keyed add-on triggers.** `mechanic_triggers.addon_key`; install and
  sync both go through one `install_bundle_trigger`, and sync adds missing
  keys, as it does for meters and abilities.
- Crimson Thirst drops its `onTurnStartDM`; the hook stays in the contract.

## Consequences

- Any add-on can declare turn-start saves without a DM screen open.
- A campaign gets the frenzy trigger at the DM's next bundle sync, so
  until a DM screen opens once after the update, no save goes out. Older
  apps send it as before.
