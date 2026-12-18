# 0096 — Screens wait for their data before they claim a state

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** [Add-on gallery and encounter polish](../plans/addon-encounter-polish.md)

## Context

Follow-ups #55, #56 and #58 share a cause: a screen showed a state ("off",
the old setting, "Not started") before its data arrived. #59 is a lint
config gap.

## Decision

Taken while the developer was away, as each issue proposed:

- The gallery's switches are disabled while `useCurrentAddOns().loading`.
- A successful settings save calls the gallery's `reload`.
- `deriveStage` reports `started` (the encounter has a current turn). The
  turn bar shows "Not started" only when it isn't; started with the
  combatant not loaded yet, it shows a quiet placeholder.
- `artifacts/**` joins the ESLint ignores.

## Consequences

None beyond the four fixes.
