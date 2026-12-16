# 0071 — Crimson Thirst ships as four PRs

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Crimson Thirst add-on](../plans/crimson-thirst-addon.md)

## Context

The plan has twelve requirements across a meter, two saving-throw flows,
a feeding flow with another creature, and two scenes. One PR would be too
large to review well.

## Options

- **A** — four PRs, like Wild Forms: smaller reviews, each with its demo.
- **B** — two PRs: fewer reviews, larger diffs.
- **C** — one PR.

## Decision

Chosen by the developer: A. Each PR gets its concept demo first and merges
before the next starts.

| PR  | Branch                          | Requirements                    | Demo |
| --- | ------------------------------- | ------------------------------- | ---- |
| 4a  | `feature/crimson-thirst-hunger` | R1, R2, R8, R11, R12            | 1    |
| 4b  | `feature/crimson-thirst-frenzy` | R3, R4, R9                      | 2    |
| 4c  | `feature/crimson-thirst-feed`   | R5, R6, R7                      | 3    |
| 4d  | `feature/crimson-thirst-rest`   | R10                             | 4    |

R12 (short, non-graphic text) holds in every PR.

## Consequences

Replaces the plan's single branch. 4a lays the add-on, its bundle and the
Hunger meter that the others build on.
