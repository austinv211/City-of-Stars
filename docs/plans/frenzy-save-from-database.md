# Frenzy save from the database

- **Branch:** `feature/frenzy-save-from-database` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** [0098](../decisions/0098-turn-start-saves.md)
- **Issue:** #57

## User story

As a DM running a fight with a vampire at Hunger 5, I want the frenzy save
to go out at the start of their turn whether or not my encounter screen is
open, so a turn moved by a player's End Turn, or with my screen closed,
still calls for the save.

## Requirements

- **R1** — When an active encounter's turn passes to a character, the
  database fires that campaign's `turn_started` triggers for the character.
  A trigger with a meter and value fires only when the character's value of
  that meter is at least the value.
- **R2** — A trigger's new `request_save` effect asks that character for a
  saving throw (ability, DC, message), setting its target meter to its
  amount on a fail. It isn't sent when the target is already there.
- **R3** — Each turn asks once: a key per trigger, encounter, round and
  combatant. Crimson Thirst's key matches the one older apps send, so a
  DM still on v0.17.x can't add a second save.
- **R4** — Add-on triggers carry a key. Turning an add-on on installs them,
  and bundle sync adds new keyed ones to campaigns that already have it on.
- **R5** — Crimson Thirst declares its frenzy save as such a trigger and
  stops sending it from the DM's screen. The DM's Mechanics page reads it
  back as a sentence.
- **R6** — The Mechanics page offers no Edit for a trigger its editor can't
  change (`turn_started` or `request_save`): saving one would clear fields
  the database requires. Found while checking R5's screenshot.

## In scope

- Migration: columns, checks, the encounter trigger, the save helper, and
  bundle install and sync.
- The contract's `BundleTrigger`, `triggerSentence`, Crimson Thirst.

## Out of scope

- Letting DMs build `turn_started` or `request_save` triggers in the
  editor (add-ons only for now).
- Removing the `onTurnStartDM` hook from the contract (other add-ons may
  use it).

## Constraints

- Migration proven locally; production needs the developer's go-ahead.
- `CONTRACT_VERSION` unchanged: the new trigger fields are optional.

## Test plan

| Req    | Test                                                                                                          | Layer           |
| ------ | ------------------------------------------------------------------------------------------------------------- | --------------- |
| R1-R3  | a turn at Hunger 5 asks once; frenzied or Hunger 4 or not a member asks nothing; a player's End Turn asks too | db              |
| R4     | sync adds the keyed trigger to a campaign installed without it                                                | db              |
| R5     | the sentence reads back; the add-on has no turn hook                                                          | unit            |
| R6     | such a row has no Edit; the rule says which                                                                   | unit, component |
| R1, R5 | the vampire's turn starts with no DM screen open and the save pops up                                         | e2e             |
