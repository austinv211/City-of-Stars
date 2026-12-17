# DM powers only on DM routes

- **Branch:** `fix/dm-powers-on-dm-routes` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** [0093](../decisions/0093-dm-powers-on-dm-routes.md)

## User story

As a DM who also plays a character, I want my character's player pages to
show only what a player sees, and my own character's roll requests to
reach me, so that I can play my character like anyone else and do DM work
from the DM view.

## Requirements

- **R1** — On a player route (anything outside `/dm`), the campaign's DM
  sees no DM-only controls on a character: no Turn into a vampire, Cure,
  frenzy check, Hunger setting, enemy Polymorph, Ultimate unlocks or DM
  Return to normal. The DM view of the same character (`/dm/characters/:id`)
  keeps them all.
- **R2** — A roll the DM asks of a character the DM owns opens the roll
  pop-up for them, on any page, like for any player. Rolls asked of other
  players' characters never do.

## In scope

- One core hook, `useDmView`, behind the add-on SDK's `useIsDM` and the
  Wild Shape banner.
- The roll feed keeps the targets whose character the user owns.

## Out of scope

- The requests badge's DM inbox, the nav and the route guards, which are
  about the user's role, not the page.
- The schedule page, which the DM's own nav links to for setting sessions.
- The turning and curing scenes (next release, after a demo).

## Constraints

- No migration: RLS already lets the DM read every target, and the answer
  function already checks the character's owner.

## Open questions

All answered by the developer (decision 0093).

## Test plan

| Req    | Test                                                                                              | Layer       |
| ------ | ------------------------------------------------------------------------------------------------- | ----------- |
| R1     | `useDmView` is true only for the DM on a `/dm` route                                              | unit (hook) |
| R2     | the pop-up opens for the DM's own character, not another player's                                 | component   |
| R1, R2 | a DM's own character: no Turn on its player page, Turn in the DM view; a roll asked of it pops up | e2e         |

## Manual testing

1. As a DM who owns a character, open it from Characters, then from DM
   Tools > Characters: DM controls appear only in the second.
