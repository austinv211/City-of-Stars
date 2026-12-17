# Turned and cured scenes

- **Branch:** `feature/turned-cured-scenes` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** [0094](../decisions/0094-turned-and-cured-scenes.md)

## User story

As a player whose character the DM turns into a vampire, or cures, I want
the change to land as a clear moment on the portrait, so the whole table
feels it happen.

## Requirements

- **R1** — When the DM turns a character, every screen showing its
  portrait plays the turning scene once: the portrait drains to grey,
  crimson floods in, a crimson glow rises, and "Turned" shows on the sheet.
- **R2** — While a character is a vampire, its portrait keeps a soft
  crimson cast.
- **R3** — When the DM cures a character, every screen plays the cure
  scene once: a band of warm light sweeps down and the crimson lifts.
- **R4** — Neither scene plays when a page opens or reloads, while the
  campaign's mechanics load, or when the DM switches the add-on off.
- **R5** — With reduced motion each scene is a 150 ms fade, and the change
  is announced to screen readers on the sheet.

## In scope

- A turn scene in Crimson Thirst's `portrait` slot, beside the frenzy
  scene and the coffin.

## Out of scope

- Sound; changes to the frenzy scene or the turning controls.

## Constraints

- No migration: players already read every enabled meter live, so a
  change in who the meters apply to reaches every screen.

## Test plan

| Req            | Test                                                                           | Layer     |
| -------------- | ------------------------------------------------------------------------------ | --------- |
| R1, R3, R4, R5 | scene plays on a live change only, for the set time, faded with reduced motion | component |
| R2             | a vampire's portrait has the cast; a human's doesn't                           | component |
| R1, R3         | the DM turns and cures; the player's open sheet plays each scene               | e2e       |

## Demos

- Demo 7 (design canvas): turned A colour drains (picked), B blood moon,
  C blood veil; the cure's dawn wash.

## Manual testing

1. Open a character's sheet as its player on one device and turn it from
   the DM view on another: the scene plays on the player's screen.
