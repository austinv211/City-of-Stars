# Signed-out callers and SECURITY DEFINER functions

- **Branch:** `fix/anon-definer-grants` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** [0099](../decisions/0099-anon-definer-grants.md)
- **Issue:** #62

## User story

As the app's maintainer, I want signed-out callers unable to run any
function that writes data, and a recorded reason for each one they still
can, so the security advisor's list is understood rather than ignored.

## Requirements

- **R1** — Signed out, `level_up_campaign` and `set_campaign_session` are
  refused for lack of privilege. The DM still runs both.
- **R2** — The rest stay callable signed out, each with its reason recorded
  in decision 0099.

## In scope

- One migration revoking the two grants; tests in `rpc-grants.db.test.ts`.

## Out of scope

- Rewriting row-level security policies that apply to every role, so the
  read-only helpers could also be revoked.

## Constraints

- Migration proven locally; production needs the developer's go-ahead.

## Test plan

| Req | Test                                           | Layer |
| --- | ---------------------------------------------- | ----- |
| R1  | anon gets 42501 from both; the DM's calls work | db    |
