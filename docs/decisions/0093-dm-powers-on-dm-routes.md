# 0093 — DM powers show only on DM routes

- **Status:** Accepted
- **Date:** 2026-12-17
- **Plan:** [DM powers only on DM routes](../plans/dm-powers-on-dm-routes.md)

## Context

A DM may also play a character. The core sheet already decides "DM" by the
page (`viewer: "dm"` only on `/dm/characters/:id`), but add-ons ask the
SDK's `useIsDM()`, which returned the campaign role. So on their own
character's player page a DM saw Turn into a vampire, Cure and the frenzy
check. And the roll feed skipped the DM entirely, so a roll they asked of
their own character never reached them.

## Decision

Chosen by the developer: player pages and DM routes are separate across
the app. On any route outside `/dm` the DM acts as a player.

- `useDmView()` (core): the campaign's DM, on a `/dm` route. The SDK's
  `useIsDM()` and the Wild Shape banner use it.
- Role checks stay role checks: navigation, route guards, the requests
  badge's inbox, add-on bundle syncing, and the schedule page that the DM
  nav links to.
- The roll pop-up and waiting rolls show targets whose character the user
  owns, for the DM too, on any page (the developer's pick: "everywhere").
- The DM's Request a roll lists the DM's own characters too. Decision 0042's
  build left them out, as rolled at the table; the developer asked for their
  own character's check to reach them.

## Consequences

An add-on's DM controls in the encounter quick view still show on the DM's
encounter (`/dm/encounters/active`) and not on `/encounter`, which is
already the player's view.
