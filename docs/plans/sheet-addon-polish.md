# Sheet and add-on polish (v0.14.1)

- **Branch:** `feature/sheet-addon-polish` (from `origin/master`)
- **Status:** Agreed (2026-12-16)
- **Decisions:** [0086](../decisions/0086-addon-play-state-at-top.md),
  [0087](../decisions/0087-ultimate-forms-druids-only.md),
  [0088](../decisions/0088-sheet-rolls-show-the-dice.md),
  [0089](../decisions/0089-rest-scene-covers-the-portrait.md),
  [0090](../decisions/0090-addon-panels-above-skills.md) (follow-up: the
  panels move to right above Skills, branch `fix/addon-panels-above-skills`)
- **Release:** `release:patch` (v0.14.1)

## User story

As a player, I want what my add-ons do to my character at the top of my
sheet, only the add-on parts that fit my character, every roll I make on
the sheet thrown where I can see it, and rest scenes that look finished, so
that the add-ons feel part of the sheet rather than tacked on.

## Requirements

- **R1** — An add-on can show its character's play state at the top of the
  sheet, under the header and the Choices prompt and above the stats:
  Crimson Thirst's Vampire panel and Wild Forms' Ultimate forms (with
  Evolution). Form art, the rest scene, Polymorph and Disguise stay at the
  bottom (0086).
- **R2** — Two parts of one add-on on the sheet never overwrite each other's
  saved data (0086).
- **R3** — Ultimate forms and the Evolution meter show only for Druids: on
  the sheet and on the campaign page's character cards, for the player and
  the DM. Nothing stored is removed (0087).
- **R4** — A vampire's Heal, the sheet's Hit Die button and a Short Rest's
  Hit Dice roll through the dice roller: the dice show, the roll goes to the
  campaign's roll log, and each die heals its face + CON, at least 1 (0088).
- **R5** — A rest scene covers the portrait fully while it plays, and looks
  finished (0089, after the demo).

## In scope

- A new optional add-on slot, `sheetTop`, and a new optional hook,
  `showsMeter`; `CONTRACT_VERSION` stays 1.
- One Hit Dice roll helper shared by core and the SDK.
- The Wild Forms rest scene and the Crimson Thirst coffin look.

## Out of scope

- Moving the campaign's own meters and abilities (they stay at the bottom).
- Multiclassing (the app has one class per character).
- Level-up HP and ability-score rolls in the creator.
- Server-side dice in triggers (rest triggers' "1d4").

## Constraints

- No migration.
- Reduced motion keeps working: scenes drawn still (0084, #50).
- Add-ons import only `@/addons/sdk` and their own folder.

## Test plan

| Req | Test | Layer |
| --- | ---- | ----- |
| R1 | `sheetTop` renders above the stats; Vampire panel and Ultimate forms render there, not in `sheetPanel` | component |
| R2 | two users of `useCharacterAddOnData` for one character see each other's saves and don't overwrite them | component |
| R3 | Ultimate forms hidden for a Fighter, shown for a Druid; Evolution hidden on a Fighter's card and sheet | unit + component |
| R4 | Heal, Hit Die and Short Rest call the dice roller with the right dice and heal by each face + CON, min 1 | unit + component |
| R1, R4 | a vampire's sheet shows the Vampire panel first; Heal shows the dice | e2e |
| R5 | scene covers the portrait (opaque at hold); reduced motion still shows it | component + screenshots |

## Manual testing

1. On Android, open a vampire Druid's sheet: Vampire panel and Ultimate
   forms are at the top; Heal throws a die.
2. Long and short rest: the scene and the coffin cover the portrait.
