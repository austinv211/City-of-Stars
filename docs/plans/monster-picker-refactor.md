# Monster picker refactor

- **Branch:** `refactor/encounter-hp-panel` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** none: no behaviour change
- **Issue:** #61 (MonsterPicker part)

## User story

As a developer changing how the DM adds monsters, I want `MonsterPicker`
split into parts, so its search, list and quantities each read on their
own.

## Requirements

- **R1** — Searching, choosing and adding monsters behave as before.
- **R2** — `MonsterPicker`'s over-long function warning is gone.

## Out of scope

- Any behaviour change.

## Test plan

| Req | Test                                                  | Layer          |
| --- | ----------------------------------------------------- | -------------- |
| R1  | existing monster picker tests and encounter e2e specs | component, e2e |
| R2  | `npx eslint`                                          | lint           |
