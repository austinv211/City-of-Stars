# 0081 — Frenzy is a meter a failed roll request sets

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Crimson Thirst add-on](../plans/crimson-thirst-addon.md)

## Context

R3 asks for a DC 15 Wisdom save at the start of each turn at Hunger 5, as
a roll request, with the app applying the result; R4 keeps the frenzy
until the vampire feeds or the DM ends it. Two facts of the code shape it:
only the DM can send a roll request, while a player can end their own
turn (so `onTurnStart` may run on a player's device); and the answer comes
from the player's device, which can't be trusted to set its own frenzy.

## Options

- **A** — the answering client sets frenzy: trusts the player's device,
  and the DM can't set a meter from it anyway.
- **B** — the DM's screen watches answers and applies them: lost if the DM
  closes the app first.
- **C** — the request carries its effect, and the database applies it
  with the answer: one place, atomic, no client to trust.

## Decision

C, decided by the agent:

- **Frenzy is a character meter**, `frenzy` 0 to 1, start 0, members only
  (decision 0077), drawn by the add-on (`drawsMeters`). 1 is frenzied.
  The DM ends it by setting 0; feeding ends it in 4c.
- **A roll request can carry a fail effect**: `p_on_fail` `{meter_id,
  value}`, a character meter of the request's campaign. When a target's
  total is under the DC, `answer_roll_request` sets that meter for the
  target's character in the same transaction. A request with no DC can't
  carry one.
- **A roll request can carry a key**: `p_key`, unique per campaign. Asking
  again with a key already used returns that request and sends nothing, so
  several DM screens never send the check twice.
- **The turn-start check runs on the DM's screens**: a new hook,
  `onTurnStartDM`, runs on every DM screen showing the encounter when its
  current turn changes (including a player's End Turn). Crimson Thirst
  sends the check there, keyed by encounter, round and participant, only
  at Hunger 5 and not already frenzied.
- **The DM calls for one any time** from the vampire's sheet (R3), keyed
  by the moment, through the same function.
- **The scene needs no signal**: every screen already hears meter changes,
  so each portrait plays the scene when it sees frenzy go from 0 to 1 live
  (never on load).
- **The crimson border** (0076): a `characterBadge` may mark itself with
  `data-addon-accent="danger"`; cards and encounter rows that hold such a
  badge draw their border in the danger colour (CSS `:has`).
- **Frenzy art** lives in the add-on's character data, uploaded with
  `uploadCharacterImage`.

## Consequences

Roll requests grow two optional columns, usable by any add-on. If no DM
screen is on the encounter, no turn-start check goes out; the DM can call
for one from the sheet.
