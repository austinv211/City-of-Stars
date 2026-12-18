# 0099 — Which SECURITY DEFINER functions signed-out callers may run

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** [Signed-out callers and SECURITY DEFINER functions](../plans/anon-definer-grants.md)

## Context

#62: the security advisor lists nine SECURITY DEFINER functions the `anon`
role can execute. The local database shows 18 row-level security policies
that apply to every role (no `to authenticated`) and call
`is_campaign_dm`, `is_campaign_member`, `is_app_admin` or
`get_campaign_current_session`. Postgres runs a policy's functions with
the caller's privileges, so revoking `anon` from those would turn a
signed-out read into an error instead of an empty result.

## Decision

- **Revoke from `anon`:** `level_up_campaign` and `set_campaign_session`.
  Both write data. Each already refuses anyone but the DM, so this is
  defense in depth.
- **Keep, signed out:**
  - `is_email_allowed`: the login page checks the email before sign-in.
  - `is_campaign_dm`, `is_campaign_member`, `is_app_admin`,
    `get_campaign_current_session`: called by policies that apply to every
    role. The first three read `auth.uid()` and answer false signed out.
    The last returns one campaign's session number to whoever knows the
    campaign's id.
  - `get_my_app_role`, `get_my_app_roles`: read `auth.uid()`; signed out
    they return nothing.

## Consequences

The advisor keeps listing the seven kept functions; this record says why.
Moving the policies to `to authenticated` would let the helpers be revoked
too, and is a separate change.
