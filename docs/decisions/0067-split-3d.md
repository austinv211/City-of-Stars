# 0067 — Split 3d: rest scenes first, then Polymorph and disguises

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [Wild Forms add-on](../plans/wild-forms-addon.md)

## Context

Decision [0055](0055-stage-3-stacked-prs.md) put R7 (Polymorph and
disguises) and R8 (rest scenes) in one PR. They share nothing but the
portrait slot, and R7 needs engine work R8 doesn't.

## Decision

Two PRs, as 3c was split (decision [0062](0062-split-3c.md)):

| PR  | Branch                         | Requirements |
| --- | ------------------------------ | ------------ |
| 3d  | `feature/wild-forms-rest`      | R8           |
| 3d2 | `feature/wild-forms-polymorph` | R7           |

## Consequences

Supersedes 0055's 3d row. Smaller reviews; rest scenes ship first.
