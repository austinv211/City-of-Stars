# 0079 — Contract additions: rest limits, creator choices, badges in fights

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Crimson Thirst add-on](../plans/crimson-thirst-addon.md)

## Context

4a needs three things the add-on contract lacks: stopping a rest from
healing (R8), a creator choice that reaches the new character (R1;
developer: in 4a), and the Hunger meter on encounter rows (decision 0075).

## Decision

- **Hook `restLimit({ campaignId, characterId })`** returns a reason, or
  null. If any add-on gives one, the rest restores no HP and no Hit Dice:
  a Long Rest leaves them, a Short Rest spends none, and the rest dialog
  shows the reason. Slots, features and campaign triggers still reset.
- **Creator choices.** The `creatorStep` slot gets `choice` and
  `setChoice(value)`, kept per add-on by the wizard. After the character
  is inserted, hook `onCharacterCreated({ campaignId, characterId, choice })`
  runs on each add-on with its own choice.
- **`characterBadge` in encounter rows**: rendered for character
  participants beside their name, as on cards.

## Consequences

Contract version stays 1: every addition is optional.
