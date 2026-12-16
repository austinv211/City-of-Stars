# 0055 — Stage 3 ships as four stacked PRs

- **Status:** Accepted; the 3c row is superseded by [0062](0062-split-3c.md)
- **Date:** 2026-12-15
- **Plan:** [wild-forms-addon](../plans/wild-forms-addon.md)

## Context

Stage 3 holds a core rules change, eight add-on requirements and four
demos: too much for one review.

## Decision

Stacked PRs, as in stage 1 (decision 0043), chosen by the developer. Each
branch starts from the one before; each PR is reviewed against its base.

| PR  | Branch                         | Requirements                          |
| --- | ------------------------------ | ------------------------------------- |
| 3a  | `feature/wild-forms-core`      | R1, transformation state (0053, 0054) |
| 3b  | `feature/wild-forms-scene`     | R2, R3, R9 (demos 1 and 2)            |
| 3c  | `feature/wild-forms-ultimate`  | R4, R5, R6 (demo 3)                   |
| 3d  | `feature/wild-forms-polymorph` | R7, R8 (demo 4)                       |

3a has no demo and starts now; each later PR starts after its demo is
picked.

## Consequences

3a changes Wild Shape for every Druid and can ship alone. Stacked PRs need
CI started by hand (`gh workflow run ci.yml --ref <branch>`).
