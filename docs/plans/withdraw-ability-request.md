# Withdraw an ability request

- **Branch:** `feature/withdraw-ability-request` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** [0097](../decisions/0097-withdraw-ability-request.md)
- **Issue:** #60

## User story

As a player who asked the DM to approve an ability (a feed, a Polymorph,
an Ultimate form), I want to take the request back while it's still
waiting, so a mistake or a change of plan doesn't need the DM to decline it.

## Requirements

- **R1** — The character's owner can withdraw their open ability request.
  It's marked withdrawn, applies nothing, and leaves the DM's inbox.
- **R2** — Nobody else can withdraw it, and an answered request can't be
  withdrawn.
- **R3** — Every "waiting for the DM" on the sheet offers Withdraw: the
  Abilities list, Feed, Polymorph and Ultimate form.

## In scope

- Migration: a `withdrawn` status and `withdraw_ability_request`.
- Core `withdrawAbilityRequest`, the SDK's `withdraw`, and the four
  waiting states.

## Out of scope

- Withdrawing roll requests (the DM's to close).

## Constraints

- Migration proven locally; production needs the developer's go-ahead.

## Test plan

| Req    | Test                                                             | Layer     |
| ------ | ---------------------------------------------------------------- | --------- |
| R1, R2 | owner withdraws; DM, other players and answered requests refused | db        |
| R3     | Withdraw shows while waiting and calls withdraw                  | component |
| R1, R3 | a player withdraws a feed; the DM's inbox empties                | e2e       |
