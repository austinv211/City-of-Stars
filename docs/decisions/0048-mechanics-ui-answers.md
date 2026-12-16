# 0048 — Mechanics UI stays as built

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

Review of #31 and #33 asked four UI questions (issue #32 and the setup
demo's q4). Each had a built answer and an alternative.

## Options

- **Meter notes:** only the DM edits them, or players edit their own
  character's too (as the old Void panel allowed; needs a
  `set_meter_notes` function).
- **Encounter ability requests:** the slot is used when the player asks, or
  only when the DM approves.
- **Show-to-players control:** a square On/Off text switch, or a sliding
  switch.
- **Next steps card edge:** green, or gold as in the demo.

## Decision

All four stay as built:

- Only the DM edits meter notes; they are the DM's record of what
  happened.
- Asking for an ability in an encounter uses its slot at once, since
  announcing it is the action. The DM can reset the slot if they decline.
- The Mechanics page uses the square On/Off text switch, which says what
  it is on a phone and fits the square look.
- The Next steps card has a green top edge: gold means money, green means
  something to do.

## Consequences

- No new database function for meter notes.
- A declined encounter request costs the player their slot unless the DM
  resets it; the request list makes that easy to see.
