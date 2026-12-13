# 0024 — An Edit button pinned where the edit bar goes

- **Status:** Accepted
- **Date:** 2026-12-12
- **Plan:** [choices-follow-ups](../plans/choices-follow-ups.md)

## Context

The edit bar (0017) keeps Save and Done Editing in reach, but starting an
edit still means scrolling back to the top.

## Decision

While an owner views their own sheet without editing, the edit bar's slot
(bottom on phones, top on desktop) holds an Edit button. On phones the bar
fits one line: Changes is icon-only with an accessible name.

## Consequences

The bar is visible to owners at all times; viewers and the DM's read-only
view don't get it.
