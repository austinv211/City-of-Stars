# Roll requests as a pop-up

- **Branch:** `feature/roll-request-popup` (from `origin/master`)
- **Status:** Agreed (2026-12-17)
- **Decisions:** [0091](../decisions/0091-roll-requests-pop-up.md)
- **Release:** its own release, labelled when the developer says so

## User story

As a player, I want to answer the DM's roll request wherever I am in the
app, in a pop-up, so that I don't have to go to my sheet, and my sheet's
top stays on my HP and stats.

## Requirements

- **R1** — When the DM asks one of my characters for a roll, a pop-up
  opens on whatever page I'm on, with what the sheet's prompt shows today:
  the roll, the character, the DM's message, the DC if shown, advantage.
- **R2** — In the pop-up I roll in the app (the character's own modifier,
  from the same rules as the sheet) or type the table dice face; the answer
  goes to the DM and the roll log as today, and the pop-up shows the
  result, then closes.
- **R3** — "Later" closes it; a slim banner and the request badge keep it
  until I answer, and either reopens the pop-up. With several requests, it
  shows them one after another.
- **R4** — The character sheet no longer shows roll requests.
- **R5** — Add-ons' own saves that use the roll prompt keep working (the
  vampire's stop-feeding save) and can open the same pop-up later
  (Polymorph's save).

## In scope

- A pop-up host in the app shell for the signed-in player's waiting rolls.
- A hook that works out a character's check modifiers off the sheet.
- Removing `SheetRollRequests` from the sheet; the banner's "Answer" opens
  the pop-up instead of linking to the sheet.

## Out of scope

- The DM's side (asking, reading answers): unchanged.
- Moving Quick Rolls or other sheet sections (the developer kept them).

## Constraints

- Phone: the pop-up is a bottom sheet (`ResponsiveDialog`); 44 px targets.
- Reduced motion: no animation needed for it to read.
- No migration.

## Open questions

- [x] How it reaches the player: opens on its own (demo 6, option A).
- [x] What else leaves the sheet's top: only roll requests.

## Test plan

| Req       | Test                                                          | Layer                            |
| --------- | ------------------------------------------------------------- | -------------------------------- |
| R1        | the pop-up opens for a waiting roll, with label, message, DC  | component                        |
| R2        | rolling answers with the character's modifier; table dice too | component                        |
| R3        | Later closes it; the banner reopens it; two requests in turn  | component                        |
| R4, R1-R3 | the DM asks; the player answers from the campaign page        | e2e (`roll-requests.spec.ts`)    |
| R5        | feeding's stop save still answers                             | existing e2e (`vampire.spec.ts`) |

## Manual testing

1. On the Android app, with the screen on the campaign page, have the DM
   ask for a save: the bottom sheet rises; roll; it closes.
