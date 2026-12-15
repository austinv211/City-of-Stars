# 0042 — DMs request rolls; players answer in the app

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

The developer wants the DM to ask players for a roll and the players to
get a prompt they can answer. Stage 1 already builds requests the other
way (a player asks to use an ability), with a badge and realtime. The app
already has a roll log (`dice_rolls`), sheet quick rolls and a dice
roller.

## Options

- **Notifying:** in the app only; in the app plus system notifications
  while it's open; or push notifications even when it's closed (needs a
  push provider and a server function).
- **DC:** chosen per request, always hidden, or always shown.
- **Answering:** an app roll or table dice; or app rolls only.

## Decision

- In the app only: a prompt card and the same badge as ability requests,
  live. A request waits until it's answered or cancelled, so a player who
  opens the app later still sees it.
- The DC is optional; the DM decides per request whether players see it.
  The DM always sees pass or fail. When the DC is hidden, players see only
  their total.
- A player answers with one tap, rolled by the app's dice roller with the
  sheet's own modifier, or by entering the face from table dice; the app
  adds the modifier. Each answer is marked "rolled in app" or "table
  dice" and goes into the roll log, linked to the request.
- Stored in `roll_requests` (who asked, what roll, DC, whether it's shown,
  advantage, message, open or closed) and `roll_request_targets` (one row
  per character: waiting or answered, total, how it was rolled, the log
  entry). Answers go through `answer_roll_request`, which allows only the
  character's owner, once, while the request is open.

## Consequences

The prompt and badge are shared with ability requests, so one pattern
serves both directions. System and push notifications stay out of scope;
the tables leave room to add them. Later stages reuse it: the Void's "loses
control, then a WIS check" notice and the vampire's frenzy check become
roll requests.
