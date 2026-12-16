# 0053 — One transformation state per character

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [wild-forms-addon](../plans/wild-forms-addon.md)

## Context

Wild Shape stores its form in `characters.wild_shape`, a beast key
(decision 0020). Wild Forms adds Polymorph, disguises and ultimate forms
(R6, R7), which also change what a character is. The plan's tech-lead
review asked for the column's shape to be settled before code.

## Options

- **A: one `transformation` column.** One place for every change of form;
  the sheet reads one thing, and two changes can't conflict.
- **B: keep `wild_shape`, add polymorph and disguise columns.** Less
  migration, but the sheet checks three places and they can disagree.
- **C: keep polymorph and disguises in add-on data,** with a contract hook
  that overrides sheet stats. Keeps core small, but rules maths moves into
  add-on code.

## Decision

A, chosen by the developer.

- `characters.transformation jsonb`, null when the character is itself:
  `{ kind, form, started_at, by }`.
  - `kind`: `wild_shape`, `polymorph`, `disguise` or `ultimate`.
  - `form`: a monster key from the ruleset, a campaign form id (stage 3c)
    or, for a disguise, `{ name, art }`.
  - `by`: the user who applied it.
- Core sheet maths (`inForm`) reads `transformation` for `wild_shape`,
  `polymorph` and full `ultimate` forms; a `disguise` changes only the
  shown name and portrait.
- Only one transformation at a time. Starting a new one replaces the old,
  which matches the rules: using Wild Shape again ends the current form.
- **Older apps keep working for one release:** `wild_shape` stays, and a
  trigger keeps it in step with `transformation` both ways (a
  `wild_shape` kind only). A later release drops `wild_shape`.
- Polymorph applied to another player's character goes through a
  function that checks who may (stage 3d, decision 0036).

## Consequences

Wild Shape's code moves from `wild_shape` to `transformation` in stage 3a.
Stages 3b–3d add kinds, not columns. The sync trigger is temporary and
named for removal.
