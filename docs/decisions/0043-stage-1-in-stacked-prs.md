# 0043 — Stage 1 lands as stacked pull requests

- **Status:** Accepted (2026-12-15)
- **Date:** 2026-12-15
- **Plan:** [Campaign mechanics and currency](../plans/campaign-mechanics-and-currency.md)

## Context

Stage 1 is one release (decision 0025) but four separate pieces of work:
money, campaign setup, mechanics and roll requests. One pull request for
all of it would be too big to review well in one sitting, and the developer
reviews in morning batches.

## Options

- **A** — one branch and one PR for the whole stage, as the plan first said.
  One review, but a very large one.
- **B** — one PR per piece, each branched from the one before it
  (stacked), merged in order. The release is still cut once, after the
  last one merges.

## Decision

B. `feature/generalization` holds the plans, the decisions and money
(R12–R16, and the database half of R19). Then, each from the previous one:
`feature/generalization-setup` (R17–R19), `feature/generalization-mechanics`
(R1–R11) and `feature/generalization-rolls` (R20–R24). Each PR says which
PR it builds on. No release is labelled until the last one merges.

## Consequences

Smaller reviews, and money can be checked before the rest is built on it.
A change asked for in an earlier PR has to be merged forward into the later
branches. Stacked PRs need a close and reopen to start CI once their base
merges (seen in #21–#23).
