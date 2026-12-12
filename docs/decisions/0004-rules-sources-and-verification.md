# 0004 — Rules sources and verification

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [character-creator](../plans/character-creator.md)

## Context

The SRD 5.2.1 (CC-BY-4.0, in `docs/rules/`) covers only part of the 2024
Player's Handbook. The rest has to come from somewhere citable, and has to
be right.

## Decision

Sources, in order of authority:

1. **SRD 5.2.1** (`docs/rules/`): authoritative for everything it contains.
   SRD entries are checked against it by test.
2. **Publisher or licensed pages** for PHB-only mechanics: D&D Beyond
   (Wizards of the Coast) and Roll20's official D&D 2024 pages, e.g.
   <https://pages.roll20.net/dnd/2024-backgrounds> and
   <https://www.dndbeyond.com/posts/1785-the-backgrounds-and-origin-feats-in-the-2024>.

Rules:

- Every entry's `source` records the book, the section and the URL(s) it was
  checked against.
- When two sources cover a fact and disagree, the more authoritative one
  wins, and the conflict is noted in the entry's `source.notes`.
- Non-SRD entries carry mechanics only: names, numbers, lists, and a short
  summary in our own words. No PHB prose is copied.
- Agent judgement decides between parsed and online data (developer's
  call). Anything only one source supports is marked
  `source.confidence: "single"` so it can be found later.

## Consequences

- Correctness is reviewable per entry.
- Descriptions of non-SRD options are brief by design.
