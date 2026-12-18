# 0097 — Players withdraw their own open ability requests

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** [Withdraw an ability request](../plans/withdraw-ability-request.md)

## Context

#60: once sent, a request needing the DM's approval could only be
declined by the DM.

## Decision

As the issue proposed:

- A new status, `withdrawn`, rather than deleting the row: the history
  stays, and realtime delivers an update the DM's inbox already reloads on.
- `withdraw_ability_request(p_request_id)` (security definer): the
  character's owner only, only while `open`. It sets `withdrawn`,
  `answered_at` and `answered_by`, and applies nothing.
- Each "waiting for the DM" line gets a quiet Withdraw button.

## Consequences

Code reading request statuses must expect `withdrawn`; everything today
reads only `open`.
