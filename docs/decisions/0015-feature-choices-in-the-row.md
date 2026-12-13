# 0015 — Feature choices are picked in the feature row

- **Status:** Accepted
- **Date:** 2026-12-12
- **Plan:** [feature-choices](../plans/feature-choices.md)

## Context

Features in the Class Features & Traits panel had a free-text "choice /
notes" box that nothing read. The rules engine already models these choices,
but players only met them in the creator, the level-up wizard and the
"Choices to make" prompt.

## Options

- **Inline in the row:** the picker sits with the feature it belongs to.
- **Only in the prompt:** less new UI, but picking happens away from the
  feature.
- **Both, independently:** two places to keep in step.

## Decision

In edit mode, each feature row that has a choice shows that choice's picker:
the options from the 2024 content, what each one gives, and the current
picks. Outside edit mode the row shows the picks. The "Choices to make"
prompt and the rows share one draft. The prompt keeps listing unmade
choices, and each one jumps to its row.

A choice belongs to a row when its granting source and its label match the
feature's source and name. A choice can also name its feature in the
content (`feature`) when its label differs, such as "Thieves' Cant extra
language". Choices with no feature, such as starting skills, show in a
"Starting picks" group in the same panel. A content test fails if a choice
has no home.

## Consequences

- One picker component for the creator, the level-up wizard, the prompt and
  the rows.
- Content needs `feature` on the few choices whose label doesn't match.
