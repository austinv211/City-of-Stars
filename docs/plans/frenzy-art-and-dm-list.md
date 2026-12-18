# Frenzy art, the DM's character list, and no blank screens

- **Branch:** `fix/frenzy-art-and-dm-list` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** [0095](../decisions/0095-frenzy-art-dm-list-page-boundary.md)

## User story

As a DM and player, I want a frenzy picture to replace the portrait, the
DM's character list to show which characters are active and which are
drafts, and a failure on a page to leave me in the app rather than a blank
screen.

## Requirements

- **R1** — A frenzied character's own picture covers the portrait fully:
  nothing of the regular portrait shows through or around it.
- **R2** — The DM's Characters page lists each player's characters under
  Active, Drafts and Backups headings, as players see their own.
- **R3** — If a page fails to draw, the app shows its error screen inside
  the app's frame (nav still there), with the error's message, and going to
  another page clears it. The error is logged to the console.

## In scope

- The frenzy face in Crimson Thirst's portrait slot.
- `DmCharactersPage`.
- A boundary round AppShell's page outlet.

## Out of scope

- The cause of the reported blank screen after uploading a frenzy picture,
  which didn't reproduce locally (see decision 0095); R3 makes any such
  failure recoverable and shows its message.

## Constraints

- No migration.

## Test plan

| Req | Test                                                               | Layer     |
| --- | ------------------------------------------------------------------ | --------- |
| R1  | the frenzy picture has an opaque backing                           | component |
| R2  | each player's characters are split under the three headings        | component |
| R3  | a page that throws shows the error screen; another route clears it | component |

## Manual testing

1. Set a frenzy picture with a transparent background on a frenzied
   vampire: only the frenzy picture shows.
