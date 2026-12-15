# 0027 — The Void becomes City of Stars' campaign mechanics

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

Void Alignment, Will of the Void and the Powers of the Void move into
campaign mechanics. Two details needed a call: the app resets Will to 0 on
a long rest and ignores short rests, while the campaign rules say long
rest −1d6 and short rest −1d4; and what happens to the old columns.

## Options

- **Rests:** keep the app's reset to 0, or follow the rules document.
- **Old columns:** drop them in the same migration, or keep them unread for
  a release.

## Decision

- A migration creates the Void meters, the ten powers and their triggers
  for the City of Stars campaign (found by id), copying current values and
  notes.
- Rests follow the rules document: long rest −1d6 Will, short rest −1d4.
  The developer left this to us; the dice keep some Will between rests, so
  using powers carries risk across a session, and a short rest becomes
  worth taking. It's a trigger, so the DM can change it.
- `characters.will_of_void`, `will_of_void_notes` and
  `party_stats.void_alignment` stay, unread, for one release, then a later
  migration drops them.

## Consequences

Other campaigns stop showing Void UI. Rollback is a code revert, since the
old values are still there (changes made after the release are not copied
back).
