# 0062 — 3c splits: ultimate forms first, the custom-form editor after

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [wild-forms-addon](../plans/wild-forms-addon.md)

## Context

3c holds R4 (custom forms), R5 (evolution) and R6 (ultimate forms). R4
needs core to read stat blocks the add-on stores, a contract change of its
own. Demo 3 also settled custom-form questions.

## Decision

Chosen by the developer: two PRs.

| PR  | Branch                        | Requirements |
| --- | ----------------------------- | ------------ |
| 3c  | `feature/wild-forms-ultimate` | R5, R6       |
| 3c2 | `feature/wild-forms-custom`   | R4           |

For 3c2, from demo 3: the DM starts from an SRD Beast or a blank stat
block; a form the DM grants a Druid is known at once, on top of the
Druid's own picks; breaking a Wild Shape limit (CR, flying before level 8)
warns but saves.

## Consequences

Supersedes 0055's 3c row. 3d stacks on 3c2.
