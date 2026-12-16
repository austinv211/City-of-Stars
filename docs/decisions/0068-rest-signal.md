# 0068 — A rest reaches other screens as a broadcast

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [Wild Forms add-on](../plans/wild-forms-addon.md)

## Context

A character rests from their own sheet; only that device knows. Rest
scenes (decision [0065](0065-rest-scenes.md)) play on every screen that
shows the character.

## Options

- **Store the rest** (a column or add-on data) and send it over realtime:
  a migration for a moment that needs no history, and a page opened later
  would replay an old rest.
- **A realtime broadcast** on the campaign's channel: no table, nothing
  stored, only screens open at the time hear it.

## Decision

A broadcast. Core offers add-ons `sendCampaignSignal(campaignId, name,
payload)` and `useCampaignSignal(campaignId, name, onSignal)`, one shared
channel per campaign, which also hears its own sends. Wild Forms' `onRest`
hook sends `rest` with `{ characterId, kind }`; its portrait plays the
scene for that character. The scene each character picked is in their
Wild Forms character data, `restScene`.

## Consequences

No migration. A forged signal can only play an animation. A screen that
was closed during the rest doesn't play it later, which is what we want.
