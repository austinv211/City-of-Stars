# 0050 — Add-on gallery placement, coming-soon cards and notices

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [addons-base](../plans/addons-base.md)
- **Amends:** R3 and R4 wording

## Context

Walking through the stage 2 plan left three questions: where the DM opens
the gallery, what the gallery shows before any real add-on ships (stages 3
and 4), and how players learn that an add-on was switched on or off.

## Options

- **Where the gallery lives:** its own DM nav item at `/dm/addons`; a tab
  on the Mechanics page; or a section in campaign settings.
- **Before real add-ons ship:** Wild Forms and Crimson Thirst as "Coming soon"
  cards that can't be switched on; hide the page until stage 3; or show
  the test add-on as a switchable example.
- **Player notice:** an entry in stage 1's notices feed and badge; a toast
  for players online at that moment; or both.

## Decision

- **Add-ons** is its own DM nav item, next to Mechanics, at `/dm/addons`.
- In release builds, the gallery shows Wild Forms and Crimson Thirst as
  **Coming soon** cards with art, name, tagline and description. Their
  switch is replaced by a "Coming soon" label. The test add-on is only
  registered in dev and e2e builds.
- Switching an add-on on or off adds a short entry to the campaign's
  notices feed (stage 1's notices and badge), such as "The DM turned on
  Crimson Thirst." Players who were offline see it next time they open the app.
  No toast.

## Consequences

- The registry must hold listings with no module yet: a coming-soon entry
  is identity and art only, with no mechanics, slots or hooks.
- Wild Forms and Crimson Thirst need gallery art in stage 2, so demo 1 covers
  their cards.
- ~~The notice reuses stage 1's feed, so it needs no new realtime channel.~~
  Amended by [0052](0052-addon-base-build-choices.md): that feed is
  DM-only, so players get their own `addon_notices` in the same inbox.
